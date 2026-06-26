'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { io } from 'socket.io-client';
import { MessageSquare, X, Send, Image as ImageIcon, User, ShieldCheck, Truck, CheckCircle2, Clock, CreditCard, Package, ChevronLeft, RotateCcw, History, Home, AlertCircle } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000');

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function formatPrice(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(price);
}

function formatDate(str) {
  if (!str) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(str));
}

// ─── STATUS STEPS ─────────────────────────────────────────────────────────────
const STATUS_STEPS = [
  { key: 'Pending',    label: 'Pesanan Masuk',            desc: 'Pesananmu telah diterima sistem',                      Icon: Clock        },
  { key: 'Paid',       label: 'Pembayaran Dikonfirmasi',   desc: 'Pembayaranmu telah diverifikasi',                      Icon: CreditCard   },
  { key: 'Processing', label: 'Sedang Diproses',           desc: 'Pesananmu sedang disiapkan',                           Icon: Package      },
  { key: 'Shipped',    label: 'Sedang Diantar',            desc: 'Pesananmu sedang dalam perjalanan menuju lokasimu',    Icon: Truck        },
  { key: 'Completed',  label: 'Selesai',                   desc: 'Pesanan telah tiba. Selamat menikmati!',               Icon: CheckCircle2 },
];

const STATUS_CANCELLED = { key: 'Cancelled', label: 'Dibatalkan', desc: 'Pesanan ini telah dibatalkan', Icon: AlertCircle };

function getStepIndex(status) {
  return STATUS_STEPS.findIndex(s => s.key === status);
}

// ─── STATUS COLOR THEME (Biru-Putih) ─────────────────────────────────────────
const STEP_META = {
  Pending:    { color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  Paid:       { color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' },
  Processing: { color: '#6d28d9', bg: '#f5f3ff', border: '#ddd6fe' },
  Shipped:    { color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc' },
  Completed:  { color: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' },
  Cancelled:  { color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
};

// ─── CUSTOMER CHAT MODAL ──────────────────────────────────────────────────────
function CustomerChatModal({ orderId, currentUserId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!orderId) return;

    socket.emit('join_room', orderId);
    setIsConnected(true);

    const fetchChatHistory = async () => {
      try {
        const res = await apiFetch(`/chats/history/${orderId}`);
        if (res.success) setMessages(res.data);
      } catch (error) {
        console.error('Gagal memuat riwayat chat:', error);
      }
    };
    fetchChatHistory();

    socket.on('receive_message', (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    return () => {
      socket.off('receive_message');
    };
  }, [orderId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    socket.emit('send_message', {
      orderId,
      senderId: currentUserId,
      message: inputMessage,
      messageType: 'text',
    });
    setInputMessage('');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('chatmedia', file);
    try {
      const token = getToken();
      const res = await fetch(`${process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000'}/api/chats/upload`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const result = await res.json();
      if (result.success) {
        socket.emit('send_message', {
          orderId,
          senderId: currentUserId,
          message: result.data.url,
          messageType: result.data.message_type,
        });
      }
    } catch (error) {
      console.error('Gagal upload media:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={cs.backdrop}>
      <div style={cs.modal}>
        {/* Header */}
        <div style={cs.modalHeader}>
          <div style={cs.modalHeaderLeft}>
            <div style={cs.courierAvatar}>
              <Truck size={18} color="#fff" />
            </div>
            <div>
              <p style={cs.modalTitle}>Admin</p>
              <div style={cs.statusRow}>
                <span style={{ ...cs.dot, background: isConnected ? '#22c55e' : '#94a3b8' }} />
                <span style={cs.statusText}>{isConnected ? 'Terhubung' : 'Menghubungkan...'}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={cs.orderTag}>#{orderId}</span>
            <button onClick={onClose} style={cs.closeBtn}><X size={16} /></button>
          </div>
        </div>

        {/* Messages */}
        <div style={cs.msgBody}>
          {messages.length === 0 && (
            <div style={cs.emptyChat}>
              <MessageSquare size={32} color="#94a3b8" />
              <p style={{ color: '#64748b', fontSize: 13, marginTop: 8 }}>Belum ada pesan</p>
              <p style={{ color: '#94a3b8', fontSize: 12 }}>Kirim pesan ke kurir atau admin untuk konfirmasi pengantaran</p>
            </div>
          )}
          {messages.map((msg, i) => {
            const isMe = msg.sender_id === currentUserId;
            const isAdmin = msg.sender_role === 'admin' || msg.sender_role === 'super_admin';
            return (
              <div key={i} style={{ ...cs.msgRow, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                {!isMe && (
                  <div style={{ ...cs.avatar, background: isAdmin ? '#1d4ed8' : '#0284c7' }}>
                    {isAdmin ? <ShieldCheck size={12} color="#fff" /> : <User size={12} color="#fff" />}
                  </div>
                )}
                <div style={{ ...cs.bubble, ...(isMe ? cs.bubbleMe : cs.bubbleThem) }}>
                  {!isMe && (
                    <span style={cs.senderLabel}>
                      {msg.sender_name} · {isAdmin ? 'Admin' : 'Kurir'}
                    </span>
                  )}
                  {msg.message_type === 'image' ? (
                    <img src={msg.message} alt="img" style={cs.mediaImg} />
                  ) : msg.message_type === 'video' ? (
                    <video src={msg.message} controls style={cs.mediaImg} />
                  ) : (
                    <p style={cs.msgText}>{msg.message}</p>
                  )}
                  <span style={{ ...cs.time, color: isMe ? 'rgba(255,255,255,0.6)' : '#94a3b8' }}>
                    {new Date(msg.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer */}
        <div style={cs.modalFooter}>
          <form onSubmit={handleSendMessage} style={cs.inputRow}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*,video/*"
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current.click()}
              style={cs.iconBtn}
              disabled={uploading}
            >
              <ImageIcon size={16} />
            </button>
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={uploading ? 'Mengunggah media...' : 'Ketik pesan ke kurir atau admin...'}
              style={cs.textInput}
              disabled={uploading}
            />
            <button
              type="submit"
              style={{ ...cs.sendBtn, opacity: (!inputMessage.trim() || uploading) ? 0.5 : 1 }}
              disabled={!inputMessage.trim() || uploading}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function CheckoutSummaryPage() {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const pollingRef = useRef(null);

  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');

  const fetchOrder = useCallback(async (silent = false) => {
    if (!orderId) { setError('ID pesanan tidak ditemukan di URL.'); setLoading(false); return; }
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const data = await apiFetch(`/orders/${orderId}`);
      if (data && (data.data || data.order || data.id)) {
        setOrder(data.data || data.order || data);
        setError('');
      } else {
        throw new Error('Format data pesanan tidak dikenali.');
      }
      setLastRefresh(new Date());
    } catch (e) {
      setError(e.message || 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (orderId) {
      fetchOrder();
      pollingRef.current = setInterval(() => fetchOrder(true), 15000);
    }
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [orderId, fetchOrder]);

  const currentStep = order ? getStepIndex(order.status) : -1;
  const isCancelled = order?.status === 'Cancelled';
  const isCompleted = order?.status === 'Completed';
  const isShipped   = order?.status === 'Shipped';
  const meta = isCancelled
    ? { ...STATUS_CANCELLED, ...STEP_META.Cancelled }
    : { ...(STATUS_STEPS[currentStep] || STATUS_STEPS[0]), ...STEP_META[order?.status || 'Pending'] };

  // ── LOADING ──
  if (loading) return (
    <div style={ps.loadScreen}>
      <div style={ps.spinRing} />
      <p style={{ color: '#64748b', fontSize: 14, fontWeight: 600, marginTop: 16 }}>Memuat detail pesanan...</p>
    </div>
  );

  // ── ERROR ──
  if (error) return (
    <div style={ps.loadScreen}>
      <AlertCircle size={48} color="#ef4444" />
      <p style={{ color: '#1e293b', fontWeight: 700, fontSize: 16, marginTop: 12 }}>Gagal memuat pesanan</p>
      <p style={{ color: '#64748b', fontSize: 13 }}>{error}</p>
      <button style={ps.btnPrimary} onClick={() => fetchOrder()}>Coba Lagi</button>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>
      <div style={ps.page}>

        {/* ── NAVBAR ── */}
        <nav style={ps.nav}>
          <div style={ps.navInner}>
            <button style={ps.navBtn} onClick={() => window.location.href = '/'}>
              <ChevronLeft size={16} />
              <span>Kembali ke Menu</span>
            </button>
            <div style={ps.navBrand}>
              <span style={{ fontSize: 22 }}>🍔</span>
              <span style={ps.brandName}>Foodzzy</span>
            </div>
            <button style={ps.navBtnOutline} onClick={() => window.location.href = '/history'}>
              <History size={14} />
              <span>Riwayat</span>
            </button>
          </div>
        </nav>

        <div style={ps.container}>

          {/* ── STATUS HERO ── */}
          <div style={{ ...ps.hero, background: meta.bg, borderColor: meta.border }}>
            <div style={{ ...ps.heroIcon, background: meta.color }}>
              {meta.Icon && <meta.Icon size={28} color="#fff" strokeWidth={2} />}
            </div>
            <div style={ps.heroText}>
              <p style={{ ...ps.heroTitle, color: meta.color }}>
                {isCancelled ? 'Pesanan Dibatalkan'
                  : isCompleted ? 'Pesanan Selesai! 🎉'
                  : isShipped  ? 'Pesanan Sedang Diantar 🛵'
                  : 'Pesanan Diterima!'}
              </p>
              <p style={ps.heroSub}>{meta.desc}</p>
              {order?.invoice_number && (
                <div style={ps.invoiceBadge}>
                  <span style={{ color: '#94a3b8', fontSize: 10 }}>No. Invoice</span>
                  <span style={{ fontWeight: 800, color: meta.color, fontFamily: 'monospace', fontSize: 13 }}>
                    {order.invoice_number}
                  </span>
                </div>
              )}
            </div>
            <div style={ps.heroRight}>
              <button
                style={{ ...ps.refreshBtn, opacity: refreshing ? 0.6 : 1 }}
                onClick={() => fetchOrder(true)}
                disabled={refreshing}
              >
                <RotateCcw size={13} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
                <span>{refreshing ? 'Memperbarui...' : 'Perbarui'}</span>
              </button>
              {lastRefresh && (
                <span style={{ fontSize: 10, color: '#94a3b8' }}>
                  {lastRefresh.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>
          </div>

          {/* ── LIVE CHAT BANNER — Hanya muncul saat status 'Shipped' ── */}
          {isShipped && (
            <div style={ps.chatBanner}>
              <div style={ps.chatBannerIcon}>
                <Truck size={22} color="#0284c7" />
              </div>
              <div style={{ flex: 1 }}>
                <p style={ps.chatBannerTitle}>Kurirmu sedang dalam perjalanan!</p>
                <p style={ps.chatBannerSub}>
                  Butuh konfirmasi alamat atau estimasi waktu? Chat langsung dengan kurir atau admin sekarang.
                </p>
              </div>
              <button style={ps.chatBannerBtn} onClick={() => setIsChatOpen(true)}>
                <MessageSquare size={15} />
                Chat Sekarang
              </button>
            </div>
          )}

          {/* ── MAIN GRID ── */}
          <div style={ps.grid}>

            {/* ─ LEFT ─ */}
            <div style={ps.col}>

              {/* Status Tracker */}
              {!isCancelled && (
                <div style={ps.card}>
                  <div style={ps.cardHead}>
                    <h2 style={ps.cardTitle}>Lacak Pesanan</h2>
                    <span style={ps.autoTag}>● Live · setiap 15 detik</span>
                  </div>
                  <div style={ps.track}>
                    {STATUS_STEPS.map((step, idx) => {
                      const done    = idx < currentStep;
                      const active  = idx === currentStep;
                      const pending = idx > currentStep;
                      const StepIcon = step.Icon;
                      return (
                        <div key={step.key} style={ps.trackRow}>
                          {/* Line + Dot */}
                          <div style={ps.trackLeft}>
                            <div style={{
                              ...ps.trackDot,
                              background: done ? '#1d4ed8' : active ? '#fff' : '#f1f5f9',
                              border: `2px solid ${done || active ? '#1d4ed8' : '#e2e8f0'}`,
                              boxShadow: active ? '0 0 0 5px rgba(29,78,216,0.12)' : 'none',
                            }}>
                              {done
                                ? <CheckCircle2 size={14} color="#fff" />
                                : <StepIcon size={14} color={active ? '#1d4ed8' : '#94a3b8'} />
                              }
                            </div>
                            {idx < STATUS_STEPS.length - 1 && (
                              <div style={{ ...ps.trackLine, background: done ? '#1d4ed8' : '#e2e8f0' }} />
                            )}
                          </div>
                          {/* Content */}
                          <div style={{ ...ps.trackContent, opacity: pending ? 0.38 : 1 }}>
                            <p style={{
                              fontWeight: active ? 800 : 600,
                              fontSize: 13,
                              color: active ? '#1d4ed8' : done ? '#1e293b' : '#94a3b8',
                            }}>{step.label}</p>
                            <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{step.desc}</p>
                            {active && (
                              <span style={ps.activePill}>
                                <span style={ps.pulseDot} />
                                Sedang Berlangsung
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Cancelled */}
              {isCancelled && (
                <div style={{ ...ps.card, borderColor: '#fecaca' }}>
                  <div style={ps.cancelBox}>
                    <AlertCircle size={48} color="#ef4444" />
                    <h3 style={{ fontWeight: 800, color: '#dc2626', fontSize: 17 }}>Pesanan Dibatalkan</h3>
                    <p style={{ color: '#64748b', fontSize: 13, textAlign: 'center', lineHeight: 1.6 }}>
                      Pesanan ini telah dibatalkan. Silakan buat pesanan baru jika ingin memesan kembali.
                    </p>
                    <button style={ps.btnPrimary} onClick={() => window.location.href = '/'}>
                      Pesan Lagi
                    </button>
                  </div>
                </div>
              )}

              {/* Info Pesanan */}
              <div style={ps.card}>
                <h2 style={ps.cardTitle}>Info Pesanan</h2>
                <div style={ps.infoGrid}>
                  {[
                    { label: 'No. Invoice', val: order?.invoice_number || '—', accent: true, mono: true },
                    { label: 'Tanggal Pesan', val: formatDate(order?.created_at) },
                    { label: 'Metode Pembayaran', val: order?.payment_method || '—' },
                    { label: 'Status', val: meta.label, badge: true, color: meta.color, bg: meta.bg },
                  ].map(({ label, val, accent, mono, badge, color, bg }) => (
                    <div key={label} style={ps.infoCell}>
                      <p style={ps.infoLabel}>{label}</p>
                      {badge
                        ? <span style={{ ...ps.badge, color, background: bg }}>{val}</span>
                        : <p style={{ fontWeight: 700, fontSize: 13, color: accent ? '#1d4ed8' : '#1e293b', fontFamily: mono ? 'monospace' : 'inherit' }}>{val}</p>
                      }
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ─ RIGHT ─ */}
            <div style={ps.col}>
              {/* Order Items */}
              <div style={ps.card}>
                <h2 style={ps.cardTitle}>Ringkasan Pesanan</h2>
                <div style={{ marginTop: 16 }}>
                  {(order?.items || []).map((item, i) => (
                    <div key={i} style={ps.itemRow}>
                      <div style={ps.itemThumb}>
                        {item.image
                          ? <img src={item.image} alt={item.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} />
                          : <span style={{ fontSize: 20 }}>🍽️</span>
                        }
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 700, fontSize: 14, color: '#1e293b' }}>{item.product_name || item.name}</p>
                        {item.size && <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Varian: {item.size}</p>}
                        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>× {item.quantity}</p>
                      </div>
                      <p style={{ fontWeight: 800, color: '#1d4ed8', fontSize: 14, flexShrink: 0 }}>
                        {formatPrice(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div style={ps.totalBox}>
                  <div style={ps.totalRow}>
                    <span style={{ color: '#64748b', fontSize: 13 }}>Subtotal</span>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>{formatPrice((order?.total_price || 0) - 9000)}</span>
                  </div>
                  <div style={ps.totalRow}>
                    <span style={{ color: '#64748b', fontSize: 13 }}>Ongkos Kirim</span>
                    <span style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>{formatPrice(9000)}</span>
                  </div>
                  <div style={{ ...ps.totalRow, borderTop: '1.5px dashed #e2e8f0', paddingTop: 12, marginTop: 4 }}>
                    <span style={{ fontWeight: 800, fontSize: 16, color: '#1e293b' }}>Total Bayar</span>
                    <span style={{ fontWeight: 900, fontSize: 18, color: '#1d4ed8' }}>{formatPrice(order?.total_price || 0)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <button style={ps.btnOutlineFull} onClick={() => window.location.href = '/history'}>
                <History size={14} /> Riwayat Pesanan
              </button>
              <button style={ps.btnPrimaryFull} onClick={() => window.location.href = '/'}>
                <Home size={14} /> Pesan Lagi
              </button>

              {/* Auto-refresh notice */}
              {!isCancelled && !isCompleted && (
                <div style={ps.notice}>
                  <RotateCcw size={16} color="#0284c7" />
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 13, color: '#1e293b' }}>Status diperbarui otomatis</p>
                    <p style={{ fontSize: 12, color: '#64748b', marginTop: 2, lineHeight: 1.5 }}>
                      Halaman ini memperbarui status pesananmu setiap 15 detik secara otomatis.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── CHAT MODAL ─── */}
      {isChatOpen && order && (
        <CustomerChatModal
          orderId={order.id}
          currentUserId={order.user_id}
          onClose={() => setIsChatOpen(false)}
        />
      )}
    </>
  );
}

// ─── CHAT MODAL STYLES ────────────────────────────────────────────────────────
const cs = {
  backdrop: { position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' },
  modal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 460, height: '78vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.18)' },
  modalHeader: { padding: '14px 18px', background: 'linear-gradient(135deg,#1d4ed8,#0284c7)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  modalHeaderLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  courierAvatar: { width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  modalTitle: { color: '#fff', fontWeight: 800, fontSize: 14, margin: 0 },
  statusRow: { display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 },
  dot: { width: 7, height: 7, borderRadius: '50%', flexShrink: 0 },
  statusText: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  orderTag: { background: 'rgba(255,255,255,0.15)', color: '#fff', borderRadius: 6, padding: '3px 8px', fontSize: 11, fontFamily: 'monospace', fontWeight: 700 },
  closeBtn: { background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  msgBody: { flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, background: '#f8fafc' },
  emptyChat: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, textAlign: 'center', padding: '32px 20px' },
  msgRow: { display: 'flex', alignItems: 'flex-end', gap: 6 },
  avatar: { width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bubble: { maxWidth: '72%', padding: '10px 13px', borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 4 },
  bubbleMe: { background: '#1d4ed8', borderBottomRightRadius: 4 },
  bubbleThem: { background: '#fff', border: '1px solid #e2e8f0', borderBottomLeftRadius: 4 },
  senderLabel: { fontSize: 10, fontWeight: 700, color: '#64748b', marginBottom: 2 },
  msgText: { margin: 0, fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap', color: 'inherit' },
  mediaImg: { maxWidth: '100%', borderRadius: 10, maxHeight: 180, objectFit: 'cover' },
  time: { fontSize: 9, alignSelf: 'flex-end' },
  modalFooter: { padding: '10px 14px', borderTop: '1px solid #e2e8f0', background: '#fff' },
  inputRow: { display: 'flex', alignItems: 'center', gap: 8 },
  iconBtn: { background: '#f1f5f9', border: 'none', color: '#475569', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 },
  textInput: { flex: 1, padding: '9px 14px', borderRadius: 20, border: '1.5px solid #e2e8f0', outline: 'none', fontSize: 13, color: '#1e293b', background: '#f8fafc' },
  sendBtn: { background: '#1d4ed8', border: 'none', color: '#fff', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, transition: 'opacity 0.15s' },
};

// ─── PAGE STYLES ──────────────────────────────────────────────────────────────
const ps = {
  page: { minHeight: '100vh', background: '#f1f5f9', fontFamily: "'Inter', -apple-system, sans-serif" },
  loadScreen: { minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: '#f1f5f9', fontFamily: "'Inter', sans-serif" },
  spinRing: { width: 44, height: 44, borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#1d4ed8', animation: 'spin 0.75s linear infinite' },

  // Nav
  nav: { position: 'sticky', top: 0, zIndex: 100, background: 'rgba(255,255,255,0.96)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #e2e8f0', boxShadow: '0 1px 8px rgba(0,0,0,0.04)' },
  navInner: { maxWidth: 1100, margin: '0 auto', padding: '0 32px', height: 62, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  navBrand: { display: 'flex', alignItems: 'center', gap: 8 },
  brandName: { fontWeight: 800, fontSize: 17, color: '#1e293b' },
  navBtn: { display: 'flex', alignItems: 'center', gap: 6, color: '#475569', fontWeight: 600, fontSize: 13, padding: '7px 12px', borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', cursor: 'pointer' },
  navBtnOutline: { display: 'flex', alignItems: 'center', gap: 6, color: '#475569', fontWeight: 600, fontSize: 13, padding: '7px 12px', borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', cursor: 'pointer' },

  container: { maxWidth: 1100, margin: '0 auto', padding: '28px 32px 64px' },

  // Hero
  hero: { borderRadius: 20, border: '1.5px solid', padding: '24px 28px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
  heroIcon: { width: 66, height: 66, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  heroText: { flex: 1 },
  heroTitle: { fontSize: 22, fontWeight: 900, letterSpacing: '-0.3px', marginBottom: 4 },
  heroSub: { fontSize: 14, color: '#64748b' },
  invoiceBadge: { marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 8, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '5px 12px' },
  heroRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 },
  refreshBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 10, background: '#fff', border: '1.5px solid #e2e8f0', color: '#475569', fontSize: 12, fontWeight: 600, cursor: 'pointer' },

  // Chat Banner
  chatBanner: { background: 'linear-gradient(135deg,#eff6ff,#e0f2fe)', border: '1.5px solid #7dd3fc', borderRadius: 16, padding: '18px 22px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  chatBannerIcon: { width: 48, height: 48, background: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 2px 8px rgba(2,132,199,0.12)' },
  chatBannerTitle: { fontWeight: 800, fontSize: 14, color: '#0369a1', margin: 0 },
  chatBannerSub: { fontSize: 12, color: '#0284c7', marginTop: 3, margin: 0, lineHeight: 1.5 },
  chatBannerBtn: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 12, fontSize: 13, fontWeight: 700, cursor: 'pointer', flexShrink: 0, boxShadow: '0 4px 12px rgba(29,78,216,0.25)' },

  // Grid
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, alignItems: 'start' },
  col: { display: 'flex', flexDirection: 'column', gap: 18 },

  // Card
  card: { background: '#fff', borderRadius: 18, padding: 22, border: '1.5px solid #e2e8f0', boxShadow: '0 1px 8px rgba(0,0,0,0.03)' },
  cardHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: 800, color: '#1e293b' },
  autoTag: { fontSize: 10, color: '#22c55e', fontWeight: 700, background: '#f0fdf4', padding: '3px 8px', borderRadius: 999, border: '1px solid #bbf7d0' },

  // Track
  track: { display: 'flex', flexDirection: 'column', gap: 0, marginTop: 20 },
  trackRow: { display: 'flex', gap: 14 },
  trackLeft: { display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 },
  trackDot: { width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s' },
  trackLine: { width: 2, height: 28, marginTop: 2, marginBottom: 2, borderRadius: 2, transition: 'background 0.3s' },
  trackContent: { flex: 1, paddingBottom: 18, paddingTop: 10, transition: 'opacity 0.3s' },
  activePill: { display: 'inline-flex', alignItems: 'center', gap: 5, background: '#eff6ff', color: '#1d4ed8', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700, marginTop: 6, border: '1px solid #bfdbfe' },
  pulseDot: { width: 7, height: 7, borderRadius: '50%', background: '#1d4ed8', animation: 'pulse 1.5s ease-in-out infinite' },

  // Cancelled
  cancelBox: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '16px 0', textAlign: 'center' },

  // Info grid
  infoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 14 },
  infoCell: { background: '#f8fafc', borderRadius: 12, padding: 13, border: '1px solid #e2e8f0' },
  infoLabel: { fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 5 },
  badge: { borderRadius: 6, padding: '3px 9px', fontSize: 11, fontWeight: 700 },

  // Items
  itemRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #f1f5f9' },
  itemThumb: { width: 46, height: 46, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, border: '1px solid #e2e8f0' },

  // Totals
  totalBox: { marginTop: 16, paddingTop: 14, borderTop: '1.5px solid #f1f5f9' },
  totalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },

  // Buttons
  btnPrimary: { padding: '11px 22px', borderRadius: 12, background: '#1d4ed8', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none', boxShadow: '0 4px 14px rgba(29,78,216,0.3)' },
  btnPrimaryFull: { width: '100%', padding: '13px 20px', borderRadius: 12, background: '#1d4ed8', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 14px rgba(29,78,216,0.3)' },
  btnOutlineFull: { width: '100%', padding: '12px 20px', borderRadius: 12, border: '1.5px solid #e2e8f0', background: '#fff', color: '#475569', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 },

  // Notice
  notice: { background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 14, padding: '14px 18px', display: 'flex', gap: 12, alignItems: 'flex-start' },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  button { cursor: pointer; font-family: inherit; }
  img { display: block; max-width: 100%; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.25} }
  @media (max-width: 860px) {
    .summary-grid { grid-template-columns: 1fr !important; }
  }
  @media (max-width: 600px) {
    .container { padding: 14px !important; }
    .nav-inner { padding: 0 14px !important; }
    .hero { flex-direction: column !important; gap: 14px !important; }
    .info-grid { grid-template-columns: 1fr !important; }
  }
`;