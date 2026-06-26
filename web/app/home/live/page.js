'use client';
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const LIVE_ID = "dapur_utama";

export default function CustomerLivePage() {
  const [comments, setComments] = useState([]);
  const [input, setInput] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [userSession, setUserSession] = useState(null);

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      const parsed = JSON.parse(user);
      setUserSession({
        id: parsed.id,
        name: parsed.name,
        profile_image: parsed.profile_image || null
      });
    }
  }, []);

  const socketRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnection = useRef(null);
  const chatEndRef = useRef(null);
  const adminSocketIdRef = useRef(null);

  const rtcConfig = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  };

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch(`${API_URL}/live/session/${LIVE_ID}`);
        const json = await res.json();
        if (json.success && json.data) setSession(json.data);
      } catch (err) {
        console.error('Gagal fetch session:', err);
      } finally {
        setSessionLoading(false);
      }
    }
    fetchSession();
  }, []);

  const createPeerConnection = (socket) => {
    const pc = new RTCPeerConnection(rtcConfig);
    peerConnection.current = pc;

    pc.ontrack = (event) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
      setIsConnected(true);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc_ice_candidate', { liveId: LIVE_ID, candidate: event.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setIsConnected(false);
      }
    };

    return pc;
  };

  useEffect(() => {
    if (!hasJoined) return;

    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.emit('join_live_room', LIVE_ID);
    socket.emit('request_stream', LIVE_ID);

    // Retry setiap 5 detik jika belum terhubung
    const retryInterval = setInterval(() => {
      if (
        !peerConnection.current ||
        peerConnection.current.connectionState === 'failed' ||
        peerConnection.current.connectionState === 'disconnected' ||
        peerConnection.current.connectionState === 'new'
      ) {
        console.log('Retry request_stream...');
        socket.emit('request_stream', LIVE_ID);
      }
    }, 5000);

    socket.on('live_chat_history', (history) => setComments(history));
    socket.on('new_live_comment', (data) => setComments(prev => [...prev, data]));
    socket.on('live_ended', () => {
  setComments([]);
  setIsConnected(false);
  });
    socket.on('admin_ready', () => {
      console.log('Admin ready, requesting stream...');
      socket.emit('request_stream', LIVE_ID);
    });

    socket.on('webrtc_offer', async ({ offerDescription, adminSocketId }) => {
      adminSocketIdRef.current = adminSocketId;

      // Tutup peer connection lama jika ada
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }

      const pc = createPeerConnection(socket);
      await pc.setRemoteDescription(new RTCSessionDescription(offerDescription));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc_answer', {
        liveId: LIVE_ID,
        to: adminSocketId,
        answerDescription: answer
      });
    });

    socket.on('webrtc_ice_candidate', async (data) => {
      if (peerConnection.current) {
        try {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.error('ICE candidate error:', err);
        }
      }
    });

    return () => {
      clearInterval(retryInterval);
      socket.off('live_chat_history');
      socket.off('new_live_comment');
      socket.off('admin_ready');
      socket.off('webrtc_offer');
      socket.off('webrtc_ice_candidate');
      socket.off('live_ended');
      socket.disconnect();
    };
  }, [hasJoined]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  function handleSendComment(e) {
    e?.preventDefault();
    if (!input.trim() || !socketRef.current || !userSession) return;
    socketRef.current.emit('send_live_comment', {
      liveId: LIVE_ID,
      userId: userSession.id,
      userName: userSession.name,
      userImage: userSession.profile_image,
      commentText: input
    });
    setInput('');
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendComment();
    }
  }

  const isOffline = !sessionLoading && session?.status !== 'live';

  return (
    <>
      <style>{CSS}</style>

      {!hasJoined && (
        <div className="splash-backdrop">
          {session?.thumbnail && (
            <img src={session.thumbnail} alt="" className="splash-bg-img" />
          )}
          <div className="splash-overlay" />
          <div className="splash-card">
            <div className="splash-icon-wrap">
              <span className="splash-icon">☕</span>
              <span className="splash-live-dot" />
            </div>
            {sessionLoading ? (
              <>
                <div className="splash-skel title" />
                <div className="splash-skel sub" />
              </>
            ) : (
              <>
                <h2 className="splash-title">{session?.title || 'Live Dapur Kopi'}</h2>
                {session?.description && (
                  <p className="splash-desc">{session.description}</p>
                )}
              </>
            )}
            <div className="splash-meta">
              {session?.admin_name && (
                <span className="splash-meta-item">👨‍🍳 {session.admin_name}</span>
              )}
              <span className={`splash-status-chip ${isOffline ? 'offline' : 'online'}`}>
                {isOffline ? '⚫ Belum Live' : '🔴 Sedang Live'}
              </span>
            </div>
            <button
              className="splash-btn"
              onClick={() => setHasJoined(true)}
              disabled={sessionLoading}
            >
              📺 Gabung & Tonton Live
            </button>
            <p className="splash-hint">
              {isOffline
                ? 'Siaran belum dimulai, kamu tetap bisa bergabung dan menunggu.'
                : 'Siaran sedang berlangsung — bergabunglah sekarang!'}
            </p>
          </div>
        </div>
      )}

      <div className="cu-root">
        <div className="cu-topbar">
          <div className="cu-topbar-left">
            <div className="cu-topbar-icon">☕</div>
            <div>
              <h1 className="cu-topbar-title">
                {sessionLoading ? <span className="inline-skel" /> : (session?.title || 'Live Dapur Kopi')}
              </h1>
              {session?.description && (
                <p className="cu-topbar-sub">{session.description}</p>
              )}
            </div>
          </div>
          <div className="cu-topbar-right">
            {session?.admin_name && (
              <span className="cu-admin-chip">👨‍🍳 {session.admin_name}</span>
            )}
            <span className={`cu-status-chip ${isOffline ? 'offline' : 'online'}`}>
              {isOffline ? '⚫ Off Air' : '🔴 LIVE'}
            </span>
          </div>
        </div>

        <div className="cu-body">
          <div className="cu-video-col">
            <div className="cu-video-wrap">
              {session?.thumbnail && !isConnected && (
                <img src={session.thumbnail} alt="thumbnail" className="cu-thumb-bg" />
              )}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className={`cu-video ${isConnected ? 'visible' : ''}`}
              />
              {isOffline && (
                <div className="cu-video-overlay">
                  <div className="cu-offline-box">
                    <span className="cu-offline-icon">📡</span>
                    <p className="cu-offline-title">Siaran Belum Dimulai</p>
                    <p className="cu-offline-sub">Admin belum memulai live. Tetap di sini dan kamu akan otomatis terhubung.</p>
                  </div>
                </div>
              )}
              {!isOffline && !isConnected && hasJoined && (
                <div className="cu-video-overlay">
                  <div className="cu-offline-box">
                    <div className="cu-spinner" />
                    <p className="cu-offline-title">Menghubungkan ke siaran…</p>
                    <p className="cu-offline-sub">Mohon tunggu sebentar</p>
                  </div>
                </div>
              )}
              {isConnected && (
                <>
                  <div className="cu-badge-live"><span className="cu-badge-dot" />LIVE</div>
                  <div className="cu-badge-viewers">👥 Menonton</div>
                </>
              )}
            </div>

            <div className="cu-info-row">
              <div className="cu-info-card">
                <p className="cu-info-label">Status</p>
                <p className="cu-info-val">
                  {isConnected
                    ? <span style={{ color: '#2563eb' }}>🔵 Terhubung</span>
                    : <span style={{ color: '#94a3b8' }}>⏳ Menunggu</span>}
                </p>
              </div>
              <div className="cu-info-card">
                <p className="cu-info-label">Siaran</p>
                <p className="cu-info-val">
                  {isOffline
                    ? <span style={{ color: '#94a3b8' }}>Off Air</span>
                    : <span style={{ color: '#2563eb' }}>On Air</span>}
                </p>
              </div>
              <div className="cu-info-card">
                <p className="cu-info-label">Komentar</p>
                <p className="cu-info-val">{comments.length}</p>
              </div>
              <div className="cu-info-card">
                <p className="cu-info-label">Room</p>
                <p className="cu-info-val mono">{LIVE_ID}</p>
              </div>
            </div>
          </div>

          <div className="cu-chat-panel">
            <div className="cu-chat-header">
              <span className="cu-chat-title">💬 Komentar Live</span>
              <span className="cu-chat-badge">{comments.length}</span>
            </div>
            <div className="cu-chat-list">
              {comments.length === 0 ? (
                <div className="cu-chat-empty">
                  <div className="cu-chat-empty-icon">💬</div>
                  <p>Belum ada komentar</p>
                  <span>Jadilah yang pertama berkomentar!</span>
                </div>
              ) : (
                comments.map((c, i) => {
                  const isMine = c.user_id === userSession?.id;
                  return (
                    <div key={i} className={`cu-chat-item ${isMine ? 'mine' : ''}`}>
                      {!isMine && (
                        <div className="cu-chat-avatar">
                          {(c.user_name || '?')[0].toUpperCase()}
                        </div>
                      )}
                      <div className={`cu-chat-bubble ${isMine ? 'mine' : ''}`}>
                        {!isMine && <strong className="cu-chat-name">{c.user_name}</strong>}
                        <p className="cu-chat-text">{c.comment_text}</p>
                        {c.created_at && (
                          <span className="cu-chat-time">
                            {new Date(c.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      {isMine && (
                        <div className="cu-chat-avatar mine">
                          {(userSession.name || '?')[0].toUpperCase()}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="cu-chat-input-wrap">
              <div className="cu-user-tag">
                <div className="cu-user-avatar">{userSession?.name?.[0]?.toUpperCase()}</div>
                <span className="cu-user-name">{userSession?.name}</span>
              </div>
              <div className="cu-input-row">
                <input
                  className="cu-input"
                  type="text"
                  placeholder="Tulis komentar…"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  disabled={!hasJoined}
                />
                <button
                  className="cu-send-btn"
                  onClick={handleSendComment}
                  disabled={!input.trim() || !hasJoined}
                >
                  Kirim
                </button>
              </div>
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
    --white:    #ffffff;
    --gray-50:  #f8fafc;
    --gray-100: #f1f5f9;
    --gray-200: #e2e8f0;
    --gray-400: #94a3b8;
    --gray-600: #475569;
    --gray-900: #0f172a;
    --red-600:  #dc2626;
    --radius-sm: 8px;
    --radius-md: 12px;
    --radius-lg: 16px;
    --shadow-sm: 0 2px 8px rgba(37,99,235,0.08);
    --shadow-md: 0 4px 20px rgba(37,99,235,0.12);
    --shadow-lg: 0 8px 40px rgba(37,99,235,0.18);
  }

  .splash-backdrop {
    position: fixed; inset: 0; z-index: 9999;
    display: flex; align-items: center; justify-content: center;
    padding: 20px; overflow: hidden;
  }
  .splash-bg-img {
    position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; filter: blur(18px) brightness(0.25);
    transform: scale(1.1);
  }
  .splash-overlay {
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(30,58,138,0.85), rgba(15,23,42,0.9));
  }
  .splash-card {
    position: relative; z-index: 1;
    background: rgba(255,255,255,0.06);
    border: 1.5px solid rgba(255,255,255,0.12);
    border-radius: 24px;
    padding: 40px 36px;
    width: 100%; max-width: 420px;
    text-align: center;
    backdrop-filter: blur(16px);
    box-shadow: 0 24px 60px rgba(0,0,0,0.4);
    animation: splashIn 0.4s cubic-bezier(.16,1,.3,1);
  }
  @keyframes splashIn {
    from { opacity:0; transform:translateY(32px) scale(0.96); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  .splash-icon-wrap {
    position: relative; display: inline-flex;
    align-items: center; justify-content: center;
    width: 72px; height: 72px;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-900));
    border-radius: 20px; margin: 0 auto 20px;
    box-shadow: 0 8px 24px rgba(37,99,235,0.45);
  }
  .splash-icon { font-size: 34px; }
  .splash-live-dot {
    position: absolute; top: -4px; right: -4px;
    width: 16px; height: 16px; border-radius: 50%;
    background: var(--red-600);
    border: 2.5px solid rgba(15,23,42,0.8);
    animation: pulseDot 1.2s ease-in-out infinite;
  }
  .splash-title {
    font-size: 22px; font-weight: 900; color: #fff;
    letter-spacing: -0.4px; margin: 0 0 8px; line-height: 1.25;
  }
  .splash-desc {
    font-size: 13px; color: rgba(255,255,255,0.55);
    margin: 0 0 16px; line-height: 1.55;
  }
  .splash-skel {
    border-radius: 8px; margin: 0 auto 10px;
    background: linear-gradient(90deg, rgba(255,255,255,0.08) 25%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0.08) 75%);
    background-size: 200% 100%; animation: shimmer 1.4s infinite;
  }
  .splash-skel.title { width: 70%; height: 24px; }
  .splash-skel.sub   { width: 50%; height: 14px; }
  .splash-meta {
    display: flex; align-items: center; justify-content: center;
    gap: 10px; flex-wrap: wrap; margin-bottom: 24px;
  }
  .splash-meta-item { font-size: 12px; color: rgba(255,255,255,0.6); font-weight: 600; }
  .splash-status-chip { border-radius: 999px; padding: 3px 12px; font-size: 11px; font-weight: 800; }
  .splash-status-chip.online  { background: rgba(220,38,38,0.2); color: #f87171; border: 1px solid rgba(220,38,38,0.3); }
  .splash-status-chip.offline { background: rgba(148,163,184,0.15); color: #94a3b8; border: 1px solid rgba(148,163,184,0.2); }
  .splash-btn {
    width: 100%; padding: 14px 24px;
    border-radius: var(--radius-md); border: none; cursor: pointer;
    background: linear-gradient(135deg, var(--blue-500), var(--blue-700));
    color: #fff; font-size: 15px; font-weight: 800;
    box-shadow: 0 8px 24px rgba(37,99,235,0.4);
    transition: all 0.2s; letter-spacing: -0.2px;
  }
  .splash-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(37,99,235,0.5); }
  .splash-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .splash-hint { font-size: 11px; color: rgba(255,255,255,0.35); margin: 14px 0 0; line-height: 1.5; }

  .cu-root {
    padding: 24px 28px; max-width: 1280px;
    font-family: 'Inter', -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
    background: var(--gray-50); min-height: 100vh;
  }
  .cu-topbar {
    display: flex; align-items: center; justify-content: space-between;
    gap: 14px; margin-bottom: 20px; flex-wrap: wrap;
    background: var(--white); border: 1.5px solid var(--blue-100);
    border-radius: var(--radius-lg); padding: 14px 20px;
    box-shadow: var(--shadow-sm);
  }
  .cu-topbar-left { display: flex; align-items: center; gap: 12px; }
  .cu-topbar-icon {
    width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-900));
    display: flex; align-items: center; justify-content: center;
    font-size: 20px; box-shadow: 0 4px 12px rgba(37,99,235,0.3);
  }
  .cu-topbar-title { font-size: 18px; font-weight: 900; color: var(--gray-900); letter-spacing: -0.3px; margin: 0; }
  .cu-topbar-sub { font-size: 12px; color: var(--gray-400); margin: 3px 0 0; }
  .cu-topbar-right { display: flex; align-items: center; gap: 10px; }
  .cu-admin-chip {
    font-size: 12px; color: var(--blue-600); font-weight: 600;
    background: var(--blue-50); border: 1px solid var(--blue-100);
    border-radius: 999px; padding: 4px 12px;
  }
  .cu-status-chip { border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 800; }
  .cu-status-chip.online  { background: #fef2f2; color: var(--red-600); border: 1.5px solid #fecaca; }
  .cu-status-chip.offline { background: var(--gray-100); color: var(--gray-400); border: 1.5px solid var(--gray-200); }
  .inline-skel {
    display: inline-block; width: 180px; height: 18px; border-radius: 6px;
    background: linear-gradient(90deg, var(--gray-100) 25%, var(--gray-200) 50%, var(--gray-100) 75%);
    background-size: 200% 100%; animation: shimmer 1.4s infinite;
  }

  .cu-body { display: flex; gap: 20px; align-items: flex-start; }
  .cu-video-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; }

  .cu-video-wrap {
    position: relative; background: var(--gray-900);
    border-radius: var(--radius-lg); overflow: hidden;
    aspect-ratio: 16/9;
    border: 1.5px solid var(--blue-100);
    box-shadow: var(--shadow-lg);
  }
  .cu-thumb-bg {
    position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; filter: brightness(0.35);
  }
  .cu-video {
    width: 100%; height: 100%; object-fit: cover;
    display: block; opacity: 0; transition: opacity 0.4s;
    position: relative; z-index: 1;
  }
  .cu-video.visible { opacity: 1; }
  .cu-video-overlay {
    position: absolute; inset: 0; z-index: 2;
    display: flex; align-items: center; justify-content: center;
  }
  .cu-offline-box {
    display: flex; flex-direction: column; align-items: center;
    gap: 10px; text-align: center; padding: 32px;
  }
  .cu-offline-icon { font-size: 48px; opacity: 0.5; }
  .cu-offline-title { font-size: 17px; font-weight: 800; color: #fff; margin: 0; }
  .cu-offline-sub { font-size: 13px; color: #64748b; margin: 0; max-width: 260px; line-height: 1.5; }
  .cu-spinner {
    width: 40px; height: 40px; border-radius: 50%;
    border: 3px solid rgba(255,255,255,0.15);
    border-top-color: var(--blue-400);
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .cu-badge-live {
    position: absolute; top: 14px; left: 14px; z-index: 3;
    display: flex; align-items: center; gap: 7px;
    background: var(--red-600); color: #fff;
    border-radius: var(--radius-sm); padding: 6px 12px;
    font-size: 12px; font-weight: 800; letter-spacing: 1px;
  }
  .cu-badge-dot {
    width: 8px; height: 8px; border-radius: 50%; background: #fff;
    animation: pulseDot 1s ease-in-out infinite;
  }
  .cu-badge-viewers {
    position: absolute; top: 14px; right: 14px; z-index: 3;
    background: rgba(0,0,0,0.55); color: #fff;
    border-radius: var(--radius-sm); padding: 6px 12px;
    font-size: 12px; font-weight: 700; backdrop-filter: blur(6px);
  }
  @keyframes pulseDot {
    0%,100% { opacity:1; transform:scale(1); }
    50%      { opacity:0.5; transform:scale(0.7); }
  }

  .cu-info-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }
  .cu-info-card {
    background: var(--white); border: 1.5px solid var(--blue-100);
    border-radius: var(--radius-md); padding: 13px 15px;
    box-shadow: var(--shadow-sm);
  }
  .cu-info-label { font-size: 10px; font-weight: 700; color: var(--gray-400); text-transform: uppercase; letter-spacing: 0.6px; margin: 0 0 4px; }
  .cu-info-val { font-size: 14px; font-weight: 800; color: var(--gray-900); margin: 0; }
  .cu-info-val.mono { font-family: monospace; font-size: 12px; }

  .cu-chat-panel {
    width: 340px; flex-shrink: 0;
    background: var(--white); border: 1.5px solid var(--blue-100);
    border-radius: var(--radius-lg); display: flex; flex-direction: column;
    height: calc(100vh - 190px); min-height: 480px; max-height: 700px;
    box-shadow: var(--shadow-md);
  }
  .cu-chat-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 18px; flex-shrink: 0;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-700));
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  }
  .cu-chat-title { font-size: 14px; font-weight: 800; color: #fff; }
  .cu-chat-badge {
    background: rgba(255,255,255,0.2); color: #fff;
    border-radius: 999px; padding: 2px 10px;
    font-size: 11px; font-weight: 800;
  }
  .cu-chat-list {
    flex: 1; overflow-y: auto; padding: 14px 12px 0;
    display: flex; flex-direction: column; gap: 8px;
  }
  .cu-chat-list::-webkit-scrollbar { width: 4px; }
  .cu-chat-list::-webkit-scrollbar-thumb { background: var(--blue-100); border-radius: 2px; }
  .cu-chat-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    text-align: center; gap: 6px; padding: 40px 20px; color: var(--gray-400);
  }
  .cu-chat-empty-icon { font-size: 34px; opacity: 0.4; margin-bottom: 4px; }
  .cu-chat-empty p { font-size: 14px; font-weight: 700; color: var(--gray-600); margin: 0; }
  .cu-chat-empty span { font-size: 12px; }
  .cu-chat-item {
    display: flex; gap: 8px; align-items: flex-end;
    animation: fadeInMsg 0.25s ease both;
  }
  .cu-chat-item.mine { flex-direction: row-reverse; }
  @keyframes fadeInMsg {
    from { opacity:0; transform:translateY(6px); }
    to   { opacity:1; transform:translateY(0); }
  }
  .cu-chat-avatar {
    width: 28px; height: 28px; border-radius: 8px; flex-shrink: 0;
    background: linear-gradient(135deg, var(--blue-500), var(--blue-400));
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 11px; font-weight: 800;
  }
  .cu-chat-avatar.mine { background: linear-gradient(135deg, var(--blue-700), var(--blue-900)); }
  .cu-chat-bubble {
    background: var(--blue-50); border: 1px solid var(--blue-100);
    border-radius: 4px 12px 12px 12px;
    padding: 8px 11px; max-width: 75%;
  }
  .cu-chat-bubble.mine {
    background: linear-gradient(135deg, var(--blue-600), var(--blue-700));
    border-color: transparent;
    border-radius: 12px 4px 12px 12px;
  }
  .cu-chat-name { font-size: 10px; color: var(--blue-600); font-weight: 700; display: block; margin-bottom: 3px; }
  .cu-chat-text { font-size: 13px; color: var(--gray-900); margin: 0; line-height: 1.45; word-break: break-word; }
  .cu-chat-bubble.mine .cu-chat-text { color: #fff; }
  .cu-chat-time { font-size: 9px; color: var(--gray-400); display: block; margin-top: 3px; }
  .cu-chat-bubble.mine .cu-chat-time { color: rgba(255,255,255,0.55); text-align: right; }

  .cu-chat-input-wrap {
    padding: 12px 14px; border-top: 1px solid var(--gray-100); flex-shrink: 0;
    display: flex; flex-direction: column; gap: 8px;
    background: var(--gray-50);
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  }
  .cu-user-tag { display: flex; align-items: center; gap: 7px; }
  .cu-user-avatar {
    width: 22px; height: 22px; border-radius: 6px; flex-shrink: 0;
    background: linear-gradient(135deg, var(--blue-600), var(--blue-900));
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 10px; font-weight: 800;
  }
  .cu-user-name { font-size: 11px; font-weight: 700; color: var(--blue-600); }
  .cu-input-row { display: flex; gap: 8px; }
  .cu-input {
    flex: 1; border: 1.5px solid var(--gray-200); border-radius: var(--radius-sm);
    padding: 9px 12px; font-size: 13px; color: var(--gray-900);
    background: var(--white); outline: none; font-family: inherit;
    transition: border-color 0.15s;
  }
  .cu-input:focus { border-color: var(--blue-500); box-shadow: 0 0 0 3px rgba(37,99,235,0.09); }
  .cu-input:disabled { opacity: 0.5; }
  .cu-send-btn {
    padding: 9px 18px; border-radius: var(--radius-sm);
    background: linear-gradient(135deg, var(--blue-600), var(--blue-700));
    color: #fff; font-size: 13px; font-weight: 700;
    border: none; cursor: pointer;
    box-shadow: 0 3px 10px rgba(37,99,235,0.25);
    transition: all 0.18s; white-space: nowrap;
  }
  .cu-send-btn:hover:not(:disabled) { background: linear-gradient(135deg, var(--blue-700), var(--blue-900)); transform: translateY(-1px); }
  .cu-send-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  @keyframes shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  @media (max-width: 1024px) { .cu-info-row { grid-template-columns: repeat(2,1fr); } }
  @media (max-width: 900px) {
    .cu-root { padding: 16px; }
    .cu-body { flex-direction: column; }
    .cu-chat-panel { width: 100%; height: 420px; min-height: 320px; }
  }
  @media (max-width: 600px) {
    .cu-root { padding: 12px; }
    .cu-topbar-title { font-size: 16px; }
    .cu-topbar { padding: 12px 14px; }
  }
`;