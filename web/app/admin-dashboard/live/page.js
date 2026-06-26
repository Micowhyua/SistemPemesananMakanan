'use client';
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const LIVE_ID = "dapur_utama";

export default function AdminLivePage() {
  const [isLive, setIsLive] = useState(false);
  const [comments, setComments] = useState([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peerCount, setPeerCount] = useState(0);
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [statusError, setStatusError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalDesc, setModalDesc] = useState('');
  const [modalThumb, setModalThumb] = useState(null);
  const [modalThumbPreview, setModalThumbPreview] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [settingSaved, setSettingSaved] = useState(false);

  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const localStream = useRef(null);
  const peerConnections = useRef({});
  const durationRef = useRef(null);
  const chatEndRef = useRef(null);
  const thumbInputRef = useRef(null);

  const rtcConfig = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  };

  function getToken() {
    return localStorage.getItem('token') || '';
  }

  useEffect(() => {
    fetchSession();
    fetchComments();
  }, []);

  async function fetchComments() {
    try {
      const res = await fetch(`${API_URL}/live/session/${LIVE_ID}/comments?limit=50`);
      const json = await res.json();
      if (json.success) setComments(json.data);
    } catch (err) {
      console.error('Gagal fetch komentar:', err);
    }
  }

  async function fetchSession() {
    setSessionLoading(true);
    try {
      const res = await fetch(`${API_URL}/live/session/${LIVE_ID}`);
      const json = await res.json();
      if (json.success && json.data) {
        const s = json.data;
        setSession(s);
        setModalTitle(s.title || '');
        setModalDesc(s.description || '');
        setModalThumbPreview(s.thumbnail || '');
        setSettingSaved(true);
      }
    } catch (err) {
      console.error('Gagal fetch session:', err);
    } finally {
      setSessionLoading(false);
    }
  }

  function openModal() {
    setModalError('');
    setShowModal(true);
  }

  function handleThumbChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalThumb(file);
    const reader = new FileReader();
    reader.onload = (ev) => setModalThumbPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function saveSetting() {
    if (!modalTitle.trim()) {
      setModalError('Judul wajib diisi.');
      return;
    }
    setModalLoading(true);
    setModalError('');
    const thumbnailUrl = modalThumb ? modalThumbPreview : (session?.thumbnail || '');
    try {
      const res = await fetch(`${API_URL}/live/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          live_id: LIVE_ID,
          title: modalTitle,
          description: modalDesc,
          thumbnail: thumbnailUrl
        })
      });
      const json = await res.json();
      if (json.success) {
        setSettingSaved(true);
        setShowModal(false);
        setModalThumb(null);
        await fetchSession();
      } else {
        setModalError(json.message || 'Gagal menyimpan setting.');
      }
    } catch {
      setModalError('Tidak dapat terhubung ke server.');
    } finally {
      setModalLoading(false);
    }
  }

  async function updateStatusBackend(status) {
    try {
      await fetch(`${API_URL}/live/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ live_id: LIVE_ID, status })
      });
    } catch (err) {
      console.error('Gagal update status:', err);
    }
  }

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = socket;
    socket.emit('join_live_room', LIVE_ID);

    socket.on('live_chat_history', (h) => setComments(h));
    socket.on('new_live_comment', (data) => setComments(prev => [...prev, data]));
    socket.on('viewer_count', (count) => setViewerCount(count));

    socket.on('request_stream', async (customerId) => {
      if (!localStream.current) return;

      // Tutup peer connection lama untuk customer ini jika ada
      if (peerConnections.current[customerId]) {
        peerConnections.current[customerId].close();
      }

      const pc = new RTCPeerConnection(rtcConfig);
      peerConnections.current[customerId] = pc;

      // ← PERBAIKAN UTAMA: tambahkan tracks ke peer connection
      localStream.current.getTracks().forEach(track => {
        pc.addTrack(track, localStream.current);
      });

      // ← PERBAIKAN: ICE candidate handler per peer connection
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc_ice_candidate', {
            liveId: LIVE_ID,
            to: customerId,
            candidate: event.candidate
          });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log(`Peer ${customerId} state: ${pc.connectionState}`);
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
          pc.close();
          delete peerConnections.current[customerId];
          setPeerCount(Object.keys(peerConnections.current).length);
          setViewerCount(v => Math.max(0, v - 1));
        }
      };

      setPeerCount(Object.keys(peerConnections.current).length);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc_offer', {
        liveId: LIVE_ID,
        to: customerId,
        offerDescription: offer
      });
    });

    socket.on('webrtc_answer', async (data) => {
      const pc = peerConnections.current[data.from];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(data.answerDescription));
    });

    socket.on('webrtc_ice_candidate', async (data) => {
      const pc = peerConnections.current[data.from];
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.error('ICE error:', err);
        }
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  useEffect(() => {
    if (isLive) {
      durationRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } else {
      clearInterval(durationRef.current);
      setDuration(0);
    }
    return () => clearInterval(durationRef.current);
  }, [isLive]);

  async function startStreaming() {
    if (!settingSaved) { setStatusError('Simpan setting siaran terlebih dahulu.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStream.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setIsLive(true);
      socketRef.current.emit('admin_ready', LIVE_ID);
      await updateStatusBackend('live');
      setStatusError('');
    } catch (err) {
      setStatusError(`Gagal akses kamera: ${err.message}`);
    }
  }

 async function stopStreaming() {
  if (localStream.current) {
    localStream.current.getTracks().forEach(t => t.stop());
    localStream.current = null;
  }
  if (localVideoRef.current) localVideoRef.current.srcObject = null;
  Object.values(peerConnections.current).forEach(pc => pc.close());
  peerConnections.current = {};
  setPeerCount(0);
  setIsLive(false);
  setViewerCount(0);
  setComments([]);                         // ← kosongkan langsung di sisi admin
  socketRef.current?.emit('live_ended', LIVE_ID);  // ← beri tahu semua viewer
  await updateStatusBackend('ended');
  await fetchSession();
}

  function formatDuration(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  const statusMap = {
    live:  { color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', label: '🔵 On Air' },
    ended: { color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0', label: '⚫ Berakhir' },
    idle:  { color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd', label: '🔷 Idle' },
  };

  return (
    <>
      <style>{CSS}</style>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="modal-icon">⚙️</div>
                <div>
                  <h2 className="modal-title">Setting Siaran</h2>
                  <p className="modal-subtitle">Konfigurasi sebelum memulai live</p>
                </div>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-thumb-section">
              <div
                className="thumb-drop"
                onClick={() => thumbInputRef.current?.click()}
                style={modalThumbPreview ? {
                  backgroundImage: `url(${modalThumbPreview})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                } : {}}
              >
                {!modalThumbPreview && (
                  <div className="thumb-drop-inner">
                    <div className="thumb-drop-icon">🖼️</div>
                    <p className="thumb-drop-label">Klik untuk pilih thumbnail</p>
                    <p className="thumb-drop-sub">PNG, JPG, WEBP — maks 5 MB</p>
                  </div>
                )}
                {modalThumbPreview && (
                  <div className="thumb-overlay">
                    <span className="thumb-change-btn">🔄 Ganti Gambar</span>
                  </div>
                )}
              </div>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleThumbChange}
              />
              {modalThumbPreview && (
                <button
                  className="thumb-remove-btn"
                  onClick={() => { setModalThumbPreview(''); setModalThumb(null); }}
                >
                  Hapus thumbnail
                </button>
              )}
            </div>
            <div className="modal-fields">
              <div className="mfield">
                <label className="mfield-label">Judul Siaran <span className="req">*</span></label>
                <input
                  className="mfield-input"
                  type="text"
                  placeholder="Contoh: Dapur Live — Spesial Weekend"
                  value={modalTitle}
                  onChange={e => setModalTitle(e.target.value)}
                />
              </div>
              <div className="mfield">
                <label className="mfield-label">Deskripsi <span className="mfield-opt">opsional</span></label>
                <textarea
                  className="mfield-input mfield-ta"
                  placeholder="Ceritakan apa yang akan ditampilkan..."
                  value={modalDesc}
                  onChange={e => setModalDesc(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            {modalError && <div className="modal-error">⚠️ {modalError}</div>}
            <div className="modal-footer">
              <button className="mbtn-cancel" onClick={() => setShowModal(false)}>Batal</button>
              <button
                className={`mbtn-save ${modalLoading ? 'saving' : ''}`}
                onClick={saveSetting}
                disabled={modalLoading || !modalTitle.trim()}
              >
                {modalLoading ? (
                  <><span className="btn-spinner" /> Menyimpan...</>
                ) : '💾 Simpan Setting'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="live-root">
        <div className="live-header">
          <div className="live-header-left">
            <div className="live-header-icon">📺</div>
            <div>
              <h1 className="live-title">
                {sessionLoading ? <span className="title-skel" /> : (session?.title || 'Ruang Siaran Live')}
              </h1>
              <p className="live-subtitle">
                {session?.description || 'Siaran langsung dapur kepada pelanggan'}
                {session && (
                  <span className="status-pill" style={{
                    color: statusMap[session.status]?.color || '#0ea5e9',
                    background: statusMap[session.status]?.bg || '#f0f9ff',
                    border: `1.5px solid ${statusMap[session.status]?.border || '#bae6fd'}`,
                  }}>
                    {statusMap[session.status]?.label || '🔷 Idle'}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="live-header-right">
            <button className="btn-setting" onClick={openModal}>⚙️ Setting</button>
            {isLive && (
              <>
                <div className="live-stat-chip viewers">
                  <span className="viewers-dot" />
                  <strong>{viewerCount}</strong>
                  <span>Penonton</span>
                </div>
                <div className="live-stat-chip duration">
                  <span>⏱</span>
                  <strong>{formatDuration(duration)}</strong>
                </div>
              </>
            )}
            {isLive
              ? <button className="btn-stop" onClick={stopStreaming}>⏹ Akhiri Siaran</button>
              : <button
                  className="btn-go-live"
                  onClick={startStreaming}
                  disabled={!settingSaved}
                  title={!settingSaved ? 'Simpan setting terlebih dahulu' : ''}
                >🔴 Mulai Siaran</button>
            }
          </div>
        </div>

        {statusError && <div className="error-banner">⚠️ {statusError}</div>}

        <div className="live-body">
          <div className="left-col">
            <div className="video-wrap">
              <video ref={localVideoRef} autoPlay muted playsInline className="video-el" />
              {!isLive && (
                <div className="video-placeholder">
                  {session?.thumbnail && (
                    <img src={session.thumbnail} alt="thumbnail" className="thumb-bg" />
                  )}
                  <div className="placeholder-content">
                    <div className="placeholder-icon">📷</div>
                    <p className="placeholder-title">Kamera belum aktif</p>
                    <p className="placeholder-sub">
                      {settingSaved
                        ? 'Tekan "Mulai Siaran" untuk menyalakan kamera'
                        : 'Atur setting siaran terlebih dahulu'}
                    </p>
                    {!settingSaved && (
                      <button className="btn-setting-inline" onClick={openModal}>⚙️ Atur Setting</button>
                    )}
                    {settingSaved && (
                      <button className="btn-go-live" onClick={startStreaming}>🔴 Mulai Siaran</button>
                    )}
                  </div>
                </div>
              )}
              {isLive && (
                <>
                  <div className="video-badge-live"><span className="badge-dot" />LIVE</div>
                  <div className="video-badge-viewers">👥 {viewerCount} penonton</div>
                  <div className="video-badge-duration">⏱ {formatDuration(duration)}</div>
                </>
              )}
            </div>

            <div className="stream-info-row">
              <div className="stream-info-card">
                <p className="info-label">Room ID</p>
                <p className="info-value mono">{LIVE_ID}</p>
              </div>
              <div className="stream-info-card">
                <p className="info-label">Status DB</p>
                <p className="info-value">
                  {sessionLoading
                    ? <span style={{ color: '#94a3b8' }}>…</span>
                    : session
                      ? <span className={`dbst-${session.status}`}>{session.status}</span>
                      : <span style={{ color: '#94a3b8' }}>—</span>
                  }
                </p>
              </div>
              <div className="stream-info-card">
                <p className="info-label">Komentar</p>
                <p className="info-value">{comments.length}</p>
              </div>
              <div className="stream-info-card">
                <p className="info-label">Koneksi</p>
                <p className="info-value">{peerCount} peer</p>
              </div>
            </div>
          </div>

          <div className="chat-panel">
            <div className="chat-panel-header">
              <span className="chat-panel-title">💬 Komentar Live</span>
              <span className="chat-count-badge">{comments.length}</span>
            </div>
            <div className="chat-list">
              {comments.length === 0 ? (
                <div className="chat-empty">
                  <div className="chat-empty-icon">💬</div>
                  <p>Belum ada komentar</p>
                  <span>Komentar pelanggan akan muncul di sini</span>
                </div>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="chat-item">
                    <div className="chat-avatar">{(c.user_name || '?')[0].toUpperCase()}</div>
                    <div className="chat-bubble">
                      <strong className="chat-name">{c.user_name}</strong>
                      <p className="chat-text">{c.comment_text}</p>
                      {c.created_at && (
                        <span className="chat-time">
                          {new Date(c.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-panel-footer">
              <span className="footer-note">
                {isLive ? '🔵 Live aktif — komentar masuk real-time' : '⚫ Mulai siaran untuk menerima komentar'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const CSS = `
  :root {
    --blue-900: #1e3a8a;
    --blue-700: #1d4ed8;
    --blue-600: #2563eb;
    --blue-500: #3b82f6;
    --blue-400: #60a5fa;
    --blue-100: #dbeafe;
    --blue-50:  #eff6ff;
    --sky-400:  #38bdf8;
    --white:    #ffffff;
    --gray-50:  #f8fafc;
    --gray-100: #f1f5f9;
    --gray-200: #e2e8f0;
    --gray-400: #94a3b8;
    --gray-600: #475569;
    --gray-900: #0f172a;
    --red-600:  #dc2626;
    --red-50:   #fef2f2;
    --red-100:  #fecaca;
    --radius-sm: 8px;
    --radius-md: 12px;
    --radius-lg: 16px;
    --shadow-sm: 0 2px 8px rgba(37,99,235,0.08);
    --shadow-md: 0 4px 20px rgba(37,99,235,0.12);
    --shadow-lg: 0 8px 40px rgba(37,99,235,0.16);
  }

  .live-root {
    padding: 28px 32px; max-width: 1280px;
    font-family: 'Inter', -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
    background: var(--gray-50); min-height: 100vh;
  }
  .live-header {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px; margin-bottom: 20px; flex-wrap: wrap;
    background: var(--white); border: 1.5px solid var(--blue-100);
    border-radius: var(--radius-lg); padding: 16px 22px;
    box-shadow: var(--shadow-sm);
  }
  .live-header-left { display: flex; align-items: center; gap: 14px; }
  .live-header-icon {
    width: 48px; height: 48px; border-radius: 14px;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-900));
    display: flex; align-items: center; justify-content: center;
    font-size: 22px; box-shadow: 0 4px 14px rgba(37,99,235,0.35); flex-shrink: 0;
  }
  .live-title {
    font-size: 20px; font-weight: 900; color: var(--gray-900);
    letter-spacing: -0.4px; margin: 0;
    max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .title-skel {
    display: inline-block; width: 200px; height: 20px; border-radius: 6px;
    background: linear-gradient(90deg, var(--gray-100) 25%, var(--gray-200) 50%, var(--gray-100) 75%);
    background-size: 200% 100%; animation: shimmer 1.4s infinite;
  }
  .live-subtitle {
    font-size: 13px; color: var(--gray-400); margin: 4px 0 0;
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  }
  .status-pill {
    border-radius: 999px; padding: 2px 10px;
    font-size: 11px; font-weight: 700; white-space: nowrap;
  }
  .live-header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .btn-setting {
    padding: 9px 18px; border-radius: var(--radius-sm);
    background: var(--white); color: var(--blue-600);
    font-size: 13px; font-weight: 700;
    border: 1.5px solid #bfdbfe; cursor: pointer; transition: all 0.18s;
  }
  .btn-setting:hover { background: var(--blue-50); border-color: var(--blue-500); }
  .btn-go-live {
    padding: 10px 22px; border-radius: var(--radius-sm);
    background: linear-gradient(135deg, var(--blue-600), var(--blue-700));
    color: var(--white); font-size: 13px; font-weight: 700;
    border: none; cursor: pointer;
    box-shadow: 0 4px 14px rgba(37,99,235,0.35); transition: all 0.2s;
  }
  .btn-go-live:hover:not(:disabled) { background: linear-gradient(135deg, var(--blue-700), var(--blue-900)); transform: translateY(-1px); }
  .btn-go-live:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
  .btn-stop {
    padding: 10px 22px; border-radius: var(--radius-sm);
    background: var(--white); color: var(--red-600);
    font-size: 13px; font-weight: 700;
    border: 1.5px solid var(--red-100); cursor: pointer; transition: all 0.2s;
  }
  .btn-stop:hover { background: var(--red-50); border-color: var(--red-600); }
  .live-stat-chip {
    display: flex; align-items: center; gap: 6px;
    padding: 8px 14px; border-radius: 10px;
    font-size: 13px; border: 1.5px solid;
  }
  .live-stat-chip.viewers { background: var(--red-50); border-color: var(--red-100); color: var(--red-600); }
  .live-stat-chip.duration { background: var(--blue-50); border-color: var(--blue-100); color: var(--blue-600); }
  .live-stat-chip strong { font-weight: 800; }
  .viewers-dot {
    width: 8px; height: 8px; border-radius: 50%; background: var(--red-600);
    animation: pulseDot 1.2s ease-in-out infinite;
  }
  @keyframes pulseDot {
    0%,100% { opacity:1; transform:scale(1); }
    50% { opacity:0.5; transform:scale(0.7); }
  }
  .error-banner {
    background: var(--red-50); border: 1.5px solid var(--red-100); color: var(--red-600);
    border-radius: var(--radius-sm); padding: 11px 16px;
    font-size: 13px; font-weight: 600; margin-bottom: 16px;
  }
  .live-body { display: flex; gap: 20px; align-items: flex-start; }
  .left-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
  .video-wrap {
    position: relative; background: var(--gray-900);
    border-radius: var(--radius-lg); overflow: hidden;
    aspect-ratio: 16/9;
    border: 1.5px solid var(--blue-100);
    box-shadow: var(--shadow-lg);
  }
  .video-el { width:100%; height:100%; object-fit:cover; display:block; }
  .thumb-bg {
    position:absolute; inset:0; width:100%; height:100%; object-fit:cover;
    filter: brightness(0.35);
  }
  .video-placeholder {
    position:absolute; inset:0;
    display:flex; align-items:center; justify-content:center;
  }
  .placeholder-content {
    display:flex; flex-direction:column; align-items:center;
    gap:10px; text-align:center; padding:32px; z-index:1;
  }
  .placeholder-icon { font-size:52px; opacity:0.5; }
  .placeholder-title { font-size:18px; font-weight:800; color:var(--white); margin:0; }
  .placeholder-sub { font-size:13px; color:#94a3b8; margin:0; }
  .btn-setting-inline {
    padding: 10px 22px; border-radius: var(--radius-sm);
    background: rgba(255,255,255,0.12); color: var(--white);
    font-size: 13px; font-weight: 700;
    border: 1.5px solid rgba(255,255,255,0.25); cursor: pointer;
    backdrop-filter: blur(6px); transition: all 0.2s; margin-top: 4px;
  }
  .btn-setting-inline:hover { background: rgba(255,255,255,0.22); }
  .video-badge-live {
    position:absolute; top:14px; left:14px;
    display:flex; align-items:center; gap:7px;
    background: var(--blue-600); color:var(--white);
    border-radius:var(--radius-sm); padding:6px 12px;
    font-size:12px; font-weight:800; letter-spacing:1px;
  }
  .badge-dot {
    width:8px; height:8px; border-radius:50%; background:var(--white);
    animation: pulseDot 1s ease-in-out infinite;
  }
  .video-badge-viewers {
    position:absolute; top:14px; right:14px;
    background:rgba(0,0,0,0.55); color:var(--white);
    border-radius:var(--radius-sm); padding:6px 12px;
    font-size:12px; font-weight:700; backdrop-filter:blur(6px);
  }
  .video-badge-duration {
    position:absolute; bottom:14px; left:14px;
    background:rgba(0,0,0,0.55); color:var(--white);
    border-radius:var(--radius-sm); padding:6px 12px;
    font-size:12px; font-weight:700; font-variant-numeric:tabular-nums;
    backdrop-filter:blur(6px);
  }
  .stream-info-row { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
  .stream-info-card {
    background:var(--white); border:1.5px solid var(--blue-100);
    border-radius:var(--radius-md); padding:14px 16px;
    box-shadow: var(--shadow-sm);
  }
  .info-label { font-size:10px; font-weight:700; color:var(--gray-400); text-transform:uppercase; letter-spacing:0.6px; margin:0 0 4px; }
  .info-value { font-size:15px; font-weight:800; color:var(--gray-900); margin:0; }
  .info-value.mono { font-family:monospace; font-size:13px; }
  .dbst-live  { color: var(--blue-600); }
  .dbst-ended { color: var(--gray-400); }
  .dbst-idle  { color: #0ea5e9; }
  .chat-panel {
    width:340px; flex-shrink:0;
    background:var(--white); border:1.5px solid var(--blue-100);
    border-radius:var(--radius-lg); display:flex; flex-direction:column;
    height:calc(100vh - 200px); min-height:480px; max-height:700px;
    box-shadow: var(--shadow-md);
  }
  .chat-panel-header {
    display:flex; align-items:center; justify-content:space-between;
    padding:16px 18px; border-bottom:1px solid var(--gray-100); flex-shrink:0;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-700));
    border-radius:var(--radius-lg) var(--radius-lg) 0 0;
  }
  .chat-panel-title { font-size:14px; font-weight:800; color:var(--white); }
  .chat-count-badge {
    background:rgba(255,255,255,0.2); color:var(--white);
    border-radius:999px; padding:2px 10px; font-size:11px; font-weight:800;
  }
  .chat-list {
    flex:1; overflow-y:auto; padding:14px 14px 0;
    display:flex; flex-direction:column; gap:10px;
  }
  .chat-list::-webkit-scrollbar { width:4px; }
  .chat-list::-webkit-scrollbar-thumb { background:var(--blue-100); border-radius:2px; }
  .chat-empty {
    flex:1; display:flex; flex-direction:column;
    align-items:center; justify-content:center;
    text-align:center; gap:6px; padding:40px 20px; color:var(--gray-400);
  }
  .chat-empty-icon { font-size:36px; opacity:0.4; margin-bottom:6px; }
  .chat-empty p { font-size:14px; font-weight:700; color:var(--gray-600); margin:0; }
  .chat-empty span { font-size:12px; }
  .chat-item {
    display:flex; gap:10px; align-items:flex-start;
    animation: fadeInMsg 0.3s ease both;
  }
  @keyframes fadeInMsg {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  .chat-avatar {
    width:32px; height:32px; border-radius:10px; flex-shrink:0;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-400));
    display:flex; align-items:center; justify-content:center;
    color:var(--white); font-size:13px; font-weight:800;
  }
  .chat-bubble {
    background:var(--blue-50); border:1px solid var(--blue-100);
    border-radius:0 12px 12px 12px;
    padding:9px 12px; flex:1; min-width:0;
  }
  .chat-name { font-size:11px; color:var(--blue-600); font-weight:700; display:block; margin-bottom:3px; }
  .chat-text { font-size:13px; color:var(--gray-900); margin:0; line-height:1.5; word-break:break-word; }
  .chat-time { font-size:10px; color:var(--gray-400); display:block; margin-top:4px; }
  .chat-panel-footer {
    padding:12px 16px; border-top:1px solid var(--gray-100); flex-shrink:0;
  }
  .footer-note { font-size:11px; color:var(--gray-400); font-weight:500; }

  .modal-backdrop {
    position:fixed; inset:0; z-index:9999;
    background:rgba(15,23,42,0.55); backdrop-filter:blur(4px);
    display:flex; align-items:center; justify-content:center; padding:20px;
    animation: fadeIn 0.18s ease;
  }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
  .modal-box {
    background:var(--white); border-radius:20px;
    width:100%; max-width:480px;
    box-shadow: 0 24px 60px rgba(37,99,235,0.2), 0 4px 16px rgba(0,0,0,0.08);
    animation: slideUp 0.22s cubic-bezier(.16,1,.3,1); overflow:hidden;
  }
  @keyframes slideUp {
    from { opacity:0; transform:translateY(24px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  .modal-header {
    display:flex; align-items:center; justify-content:space-between;
    padding:20px 22px 16px; border-bottom:1px solid var(--blue-50);
    background:linear-gradient(135deg, var(--blue-600), var(--blue-700));
  }
  .modal-header-left { display:flex; align-items:center; gap:12px; }
  .modal-icon {
    width:40px; height:40px; border-radius:12px;
    background:rgba(255,255,255,0.18);
    display:flex; align-items:center; justify-content:center; font-size:20px;
  }
  .modal-title { font-size:17px; font-weight:900; color:var(--white); margin:0; letter-spacing:-0.3px; }
  .modal-subtitle { font-size:12px; color:rgba(255,255,255,0.65); margin:2px 0 0; }
  .modal-close {
    width:32px; height:32px; border-radius:8px;
    background:rgba(255,255,255,0.15); color:var(--white);
    border:none; cursor:pointer; font-size:14px; font-weight:700;
    display:flex; align-items:center; justify-content:center; transition:background 0.15s;
  }
  .modal-close:hover { background:rgba(255,255,255,0.3); }
  .modal-thumb-section { padding:18px 22px 0; }
  .thumb-drop {
    width:100%; height:160px; border-radius:var(--radius-md);
    border:2px dashed #bfdbfe; background:var(--blue-50); cursor:pointer;
    display:flex; align-items:center; justify-content:center;
    position:relative; overflow:hidden; transition:border-color 0.18s, background 0.18s;
  }
  .thumb-drop:hover { border-color:var(--blue-500); background:#dbeafe; }
  .thumb-drop-inner { display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; }
  .thumb-drop-icon { font-size:36px; opacity:0.6; }
  .thumb-drop-label { font-size:13px; font-weight:700; color:var(--blue-600); margin:0; }
  .thumb-drop-sub { font-size:11px; color:var(--gray-400); margin:0; }
  .thumb-overlay {
    position:absolute; inset:0; background:rgba(15,23,42,0.45);
    display:flex; align-items:center; justify-content:center;
    opacity:0; transition:opacity 0.18s;
  }
  .thumb-drop:hover .thumb-overlay { opacity:1; }
  .thumb-change-btn {
    background:rgba(255,255,255,0.2); color:var(--white);
    border-radius:8px; padding:8px 16px; font-size:13px; font-weight:700;
    backdrop-filter:blur(4px); border:1.5px solid rgba(255,255,255,0.3);
  }
  .thumb-remove-btn {
    margin-top:8px; background:none; border:none;
    color:var(--gray-400); font-size:12px; cursor:pointer;
    text-decoration:underline; padding:0;
  }
  .thumb-remove-btn:hover { color:var(--red-600); }
  .modal-fields { padding:16px 22px; display:flex; flex-direction:column; gap:14px; }
  .mfield { display:flex; flex-direction:column; gap:6px; }
  .mfield-label { font-size:11px; font-weight:700; color:var(--gray-600); text-transform:uppercase; letter-spacing:0.5px; }
  .mfield-label .req { color:var(--red-600); }
  .mfield-opt { font-weight:400; color:var(--gray-400); text-transform:none; letter-spacing:0; }
  .mfield-input {
    border:1.5px solid var(--gray-200); border-radius:var(--radius-sm);
    padding:10px 13px; font-size:13px; color:var(--gray-900);
    background:var(--white); outline:none; transition:border-color 0.15s;
    font-family:inherit; resize:none;
  }
  .mfield-input:focus { border-color:var(--blue-500); box-shadow:0 0 0 3px rgba(37,99,235,0.1); }
  .mfield-ta { min-height:68px; line-height:1.55; }
  .modal-error {
    margin:0 22px; padding:10px 14px;
    background:var(--red-50); border:1px solid var(--red-100); color:var(--red-600);
    border-radius:var(--radius-sm); font-size:12px; font-weight:600;
  }
  .modal-footer {
    display:flex; justify-content:flex-end; gap:10px;
    padding:16px 22px; border-top:1px solid var(--gray-100); background:var(--gray-50);
  }
  .mbtn-cancel {
    padding:10px 20px; border-radius:var(--radius-sm);
    background:var(--white); color:var(--gray-600);
    border:1.5px solid var(--gray-200); font-size:13px; font-weight:700;
    cursor:pointer; transition:all 0.15s;
  }
  .mbtn-cancel:hover { background:var(--gray-100); }
  .mbtn-save {
    padding:10px 22px; border-radius:var(--radius-sm);
    background:linear-gradient(135deg, var(--blue-600), var(--blue-700));
    color:var(--white); border:none; font-size:13px; font-weight:700;
    cursor:pointer; box-shadow:0 4px 14px rgba(37,99,235,0.3);
    transition:all 0.18s; display:flex; align-items:center; gap:8px;
  }
  .mbtn-save:hover:not(:disabled) { background:linear-gradient(135deg,var(--blue-700),var(--blue-900)); transform:translateY(-1px); }
  .mbtn-save:disabled { opacity:0.45; cursor:not-allowed; transform:none; }
  .btn-spinner {
    width:13px; height:13px; border-radius:50%;
    border:2px solid rgba(255,255,255,0.3); border-top-color:#fff;
    animation: spin 0.7s linear infinite; display:inline-block;
  }
  @keyframes spin { to { transform:rotate(360deg); } }
  @keyframes shimmer {
    0% { background-position:200% 0; }
    100% { background-position:-200% 0; }
  }

  @media (max-width:1024px) { .stream-info-row { grid-template-columns:repeat(2,1fr); } }
  @media (max-width:900px) {
    .live-root { padding:18px; }
    .live-body { flex-direction:column; }
    .chat-panel { width:100%; height:380px; min-height:300px; }
  }
  @media (max-width:600px) {
    .live-root { padding:14px; }
    .live-title { font-size:17px; }
    .live-header { padding:14px 16px; }
    .stream-info-row { grid-template-columns:repeat(2,1fr); }
  }
`;