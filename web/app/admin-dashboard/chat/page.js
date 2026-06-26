'use client';

/**
 * ADMIN CHAT PANEL — /admin/chats
 * Fitur:
 *  - Lihat semua order yang punya chat aktif
 *  - Filter berdasarkan status order
 *  - Real-time via WebSocket (Socket.IO)
 *  - Kirim pesan teks & media (gambar/video)
 *  - Badge unread per order
 *  - Indikator "sedang mengetik" (opsional)
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  MessageSquare, Send, Image as ImageIcon, Search, X,
  ShieldCheck, User, Truck, Package, CheckCircle2,
  Clock, CreditCard, AlertCircle, RefreshCcw, Filter,
  ChevronRight, Circle,
} from 'lucide-react';

const API_BASE  = process.env.NEXT_PUBLIC_API_URL     || 'http://localhost:5000/api';
const SOCK_URL  = process.env.NEXT_PUBLIC_SOCKET_URL  || 'http://localhost:5000';

const socket = io(SOCK_URL);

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
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price);
}
function formatTime(str) {
  if (!str) return '';
  const d = new Date(str);
  const now = new Date();
  const diffH = (now - d) / 3600000;
  if (diffH < 24) return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

// ─── STATUS CONFIG ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  Pending:    { label: 'Pending',    color: '#ca8a04', bg: '#fefce8', border: '#fde047', Icon: Clock        },
  Paid:       { label: 'Dibayar',    color: '#0369a1', bg: '#f0f9ff', border: '#7dd3fc', Icon: CreditCard   },
  Processing: { label: 'Diproses',   color: '#6d28d9', bg: '#f5f3ff', border: '#c4b5fd', Icon: Package      },
  Shipped:    { label: 'Diantar',    color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc', Icon: Truck        },
  Completed:  { label: 'Selesai',    color: '#0f766e', bg: '#f0fdfa', border: '#5eead4', Icon: CheckCircle2 },
  Cancelled:  { label: 'Dibatalkan', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5', Icon: AlertCircle  },
};

const ALL_STATUSES = ['All', ...Object.keys(STATUS_CONFIG)];

// ─── CHAT WINDOW ──────────────────────────────────────────────────────────────
function ChatWindow({ order, adminId, adminName, onClose, onNewMessage }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading]   = useState(true);
  const endRef   = useRef(null);
  const fileRef  = useRef(null);

  // Join room & fetch history
  useEffect(() => {
    if (!order?.id) return;
    socket.emit('join_room', order.id);

    const fetch = async () => {
      try {
        setLoading(true);
        const res = await apiFetch(`/chats/history/${order.id}`);
        if (res.success) setMessages(res.data);
      } catch (e) {
        console.error('Gagal muat riwayat chat admin:', e);
      } finally {
        setLoading(false);
      }
    };
    fetch();

    const handler = (msg) => {
      setMessages(prev => [...prev, msg]);
      onNewMessage?.(order.id, msg);
    };
    socket.on('receive_message', handler);
    return () => socket.off('receive_message', handler);
  }, [order?.id]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    socket.emit('send_message', {
      orderId:     order.id,
      senderId:    adminId,
      message:     input,
      messageType: 'text',
    });
    setInput('');
  };

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append('chatmedia', file);
    try {
      const token = getToken();
      const res = await fetch(`${SOCK_URL}/api/chats/upload`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: form,
      });
      const result = await res.json();
      if (result.success) {
        socket.emit('send_message', {
          orderId:     order.id,
          senderId:    adminId,
          message:     result.data.url,
          messageType: result.data.message_type,
        });
      }
    } catch (err) {
      console.error('Upload gagal:', err);
    } finally {
      setUploading(false);
    }
  };

  const sc = STATUS_CONFIG[order?.status] || STATUS_CONFIG.Pending;
  const StatusIcon = sc.Icon;

  return (
    <div style={aw.wrap}>
      {/* Header */}
      <div style={aw.header}>
        <div style={aw.headerLeft}>
          <div style={{ ...aw.orderAvatar, background: sc.color }}>
            <StatusIcon size={16} color="#fff" />
          </div>
          <div>
            <p style={aw.headerTitle}>
              Order <span style={{ fontFamily: 'monospace' }}>#{order.invoice_number || order.id}</span>
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
              <span style={{ ...aw.statusChip, color: sc.color, background: sc.bg, border: `1px solid ${sc.border}` }}>
                {sc.label}
              </span>
              <span style={aw.customerName}>
                <User size={10} /> {order.customer_name || order.user?.name || 'Customer'}
              </span>
            </div>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} style={aw.closeBtn}>
            <X size={15} />
          </button>
        )}
      </div>

      {/* Messages */}
      <div style={aw.body}>
        {loading && (
          <div style={aw.center}>
            <div style={aw.spinner} />
            <p style={{ color: '#64748b', fontSize: 13, marginTop: 10 }}>Memuat percakapan...</p>
          </div>
        )}
        {!loading && messages.length === 0 && (
          <div style={aw.center}>
            <MessageSquare size={36} color="#cbd5e1" />
            <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 10 }}>Belum ada pesan untuk pesanan ini</p>
          </div>
        )}
        {!loading && messages.map((msg, i) => {
          const isAdmin = msg.sender_id === adminId ||
                          msg.sender_role === 'admin' ||
                          msg.sender_role === 'super_admin';
          const isMe    = msg.sender_id === adminId;
          return (
            <div key={i} style={{ ...aw.row, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
              {!isMe && (
                <div style={{ ...aw.avatar, background: isAdmin ? '#7c3aed' : '#0284c7' }}>
                  {isAdmin ? <ShieldCheck size={11} color="#fff" /> : <User size={11} color="#fff" />}
                </div>
              )}
              <div style={{ ...aw.bubble, ...(isMe ? aw.bubbleAdmin : aw.bubbleOther) }}>
                {!isMe && (
                  <span style={aw.sender}>
                    {msg.sender_name} · {isAdmin ? 'Admin' : 'Customer'}
                  </span>
                )}
                {msg.message_type === 'image'
                  ? <img src={msg.message} alt="img" style={aw.media} />
                  : msg.message_type === 'video'
                  ? <video src={msg.message} controls style={aw.media} />
                  : <p style={{ ...aw.text, color: isMe ? '#fff' : '#1e293b' }}>{msg.message}</p>
                }
                <span style={{ ...aw.time, color: isMe ? 'rgba(255,255,255,0.55)' : '#94a3b8' }}>
                  {formatTime(msg.created_at)}
                </span>
              </div>
              {isMe && (
                <div style={{ ...aw.avatar, background: '#4338ca' }}>
                  <ShieldCheck size={11} color="#fff" />
                </div>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Footer */}
      <div style={aw.footer}>
        {uploading && (
          <div style={aw.uploadBar}>
            <div style={aw.spinner} />
            <span style={{ fontSize: 12, color: '#64748b' }}>Mengunggah media...</span>
          </div>
        )}
        <form onSubmit={send} style={aw.form}>
          <input type="file" ref={fileRef} onChange={handleFile} accept="image/*,video/*" style={{ display: 'none' }} />
          <button type="button" onClick={() => fileRef.current.click()} style={aw.iconBtn} disabled={uploading}>
            <ImageIcon size={15} />
          </button>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Balas pesan customer..."
            style={aw.inputText}
            disabled={uploading}
          />
          <button
            type="submit"
            style={{ ...aw.sendBtn, opacity: (!input.trim() || uploading) ? 0.5 : 1 }}
            disabled={!input.trim() || uploading}
          >
            <Send size={13} />
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── MAIN ADMIN PAGE ──────────────────────────────────────────────────────────
export default function AdminChatPage() {
  const [orders, setOrders]           = useState([]);           // semua order dengan chat
  const [loading, setLoading]         = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [search, setSearch]           = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [unread, setUnread]           = useState({});           // { orderId: count }
  const [adminInfo, setAdminInfo]     = useState({ id: null, name: 'Admin' });

  // Ambil data admin dari token/localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        setAdminInfo({ id: u.id, name: u.name || 'Admin' });
      }
    } catch {}
  }, []);

  // Fetch semua order yang memiliki chat
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      // Endpoint: GET /api/chats/orders  → list semua order + last_message + unread count
      // Jika belum ada endpoint ini, bisa fallback ke GET /api/orders?has_chat=true
      const res = await apiFetch('/chats/orders');
      if (res.success) setOrders(res.data);
    } catch (e) {
      console.error('Gagal ambil daftar chat:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Global socket listener: update badge unread
  useEffect(() => {
    const handler = (msg) => {
      const oid = msg.order_id || msg.orderId;
      if (!oid) return;
      if (selectedOrder?.id !== oid) {
        setUnread(prev => ({ ...prev, [oid]: (prev[oid] || 0) + 1 }));
      }
      // Update last_message di list
      setOrders(prev => prev.map(o =>
        o.id === oid ? { ...o, last_message: msg.message, last_message_time: msg.created_at } : o
      ));
    };
    socket.on('receive_message', handler);
    return () => socket.off('receive_message', handler);
  }, [selectedOrder]);

  const handleSelectOrder = (order) => {
    setSelectedOrder(order);
    setUnread(prev => ({ ...prev, [order.id]: 0 }));
    // Join room
    socket.emit('join_room', order.id);
  };

  const handleNewMessage = (orderId, msg) => {
    setOrders(prev => prev.map(o =>
      o.id === orderId ? { ...o, last_message: msg.message, last_message_time: msg.created_at } : o
    ));
  };

  // Filter & search
  const visible = orders.filter(o => {
    const matchStatus = filterStatus === 'All' || o.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (o.invoice_number || '').toLowerCase().includes(q) ||
      (o.customer_name  || '').toLowerCase().includes(q) ||
      String(o.id).includes(q);
    return matchStatus && matchSearch;
  });

  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

  return (
    <>
      <style>{ADMIN_CSS}</style>
      <div style={ap.page}>

        {/* ── SIDEBAR ── */}
        <aside style={ap.sidebar}>
          {/* Sidebar Header */}
          <div style={ap.sideHead}>
            <div style={ap.sideTitle}>
              <MessageSquare size={18} color="#1d4ed8" />
              <span>Chat Pesanan</span>
              {totalUnread > 0 && (
                <span style={ap.globalBadge}>{totalUnread}</span>
              )}
            </div>
            <button onClick={fetchOrders} style={ap.refreshBtn} title="Refresh">
              <RefreshCcw size={14} />
            </button>
          </div>

          {/* Search */}
          <div style={ap.searchWrap}>
            <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Cari invoice atau nama..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={ap.searchInput}
            />
            {search && (
              <button onClick={() => setSearch('')} style={ap.clearSearch}><X size={12} /></button>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div style={ap.filterTabs}>
            {ALL_STATUSES.map(s => (
              <button
                key={s}
                style={{
                  ...ap.filterTab,
                  background: filterStatus === s ? '#1d4ed8' : 'transparent',
                  color:      filterStatus === s ? '#fff'    : '#64748b',
                }}
                onClick={() => setFilterStatus(s)}
              >
                {s === 'All' ? 'Semua' : (STATUS_CONFIG[s]?.label || s)}
              </button>
            ))}
          </div>

          {/* Order List */}
          <div style={ap.orderList}>
            {loading && (
              <div style={ap.sideCenter}>
                <div style={ap.spinner} />
                <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 8 }}>Memuat...</p>
              </div>
            )}
            {!loading && visible.length === 0 && (
              <div style={ap.sideCenter}>
                <MessageSquare size={28} color="#cbd5e1" />
                <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 8, textAlign: 'center' }}>
                  {search || filterStatus !== 'All' ? 'Tidak ada hasil' : 'Belum ada chat aktif'}
                </p>
              </div>
            )}
            {!loading && visible.map(order => {
              const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.Pending;
              const SIcon = sc.Icon;
              const isActive = selectedOrder?.id === order.id;
              const badge    = unread[order.id] || 0;
              return (
                <button
                  key={order.id}
                  onClick={() => handleSelectOrder(order)}
                  style={{
                    ...ap.orderCard,
                    background: isActive ? '#eff6ff' : '#fff',
                    borderColor: isActive ? '#bfdbfe' : '#f1f5f9',
                  }}
                >
                  <div style={{ ...ap.orderAvatarSmall, background: sc.color }}>
                    <SIcon size={13} color="#fff" />
                  </div>
                  <div style={ap.orderCardBody}>
                    <div style={ap.orderCardTop}>
                      <span style={ap.orderInvoice}>#{order.invoice_number || order.id}</span>
                      <span style={{ ...ap.orderTime }}>{formatTime(order.last_message_time || order.updated_at)}</span>
                    </div>
                    <p style={ap.orderCustomer}>{order.customer_name || 'Customer'}</p>
                    <p style={ap.orderLastMsg}>
                      {order.last_message
                        ? (order.last_message.length > 40
                            ? order.last_message.slice(0, 40) + '…'
                            : order.last_message)
                        : '—'}
                    </p>
                  </div>
                  <div style={ap.orderCardRight}>
                    <span style={{ ...ap.statusDot, color: sc.color, background: sc.bg, border: `1px solid ${sc.border}` }}>
                      {sc.label}
                    </span>
                    {badge > 0 && <span style={ap.unreadBadge}>{badge}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ── MAIN CHAT AREA ── */}
        <main style={ap.main}>
          {!selectedOrder ? (
            <div style={ap.empty}>
              <div style={ap.emptyIcon}>
                <MessageSquare size={40} color="#94a3b8" />
              </div>
              <h3 style={ap.emptyTitle}>Pilih Percakapan</h3>
              <p style={ap.emptySub}>
                Pilih pesanan di sebelah kiri untuk membaca dan membalas pesan dari customer atau kurir.
              </p>
              <div style={ap.emptyStats}>
                <div style={ap.statBox}>
                  <span style={ap.statNum}>{orders.length}</span>
                  <span style={ap.statLabel}>Total Chat</span>
                </div>
                <div style={ap.statBox}>
                  <span style={ap.statNum}>{orders.filter(o => o.status === 'Shipped').length}</span>
                  <span style={ap.statLabel}>Sedang Diantar</span>
                </div>
                <div style={ap.statBox}>
                  <span style={{ ...ap.statNum, color: totalUnread > 0 ? '#dc2626' : '#1d4ed8' }}>{totalUnread}</span>
                  <span style={ap.statLabel}>Belum Dibaca</span>
                </div>
              </div>
            </div>
          ) : (
            <ChatWindow
              order={selectedOrder}
              adminId={adminInfo.id}
              adminName={adminInfo.name}
              onNewMessage={handleNewMessage}
            />
          )}
        </main>
      </div>
    </>
  );
}

// ─── CHAT WINDOW STYLES ───────────────────────────────────────────────────────
const aw = {
  wrap:        { display: 'flex', flexDirection: 'column', height: '100%', background: '#fff' },
  header:      { padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', flexShrink: 0 },
  headerLeft:  { display: 'flex', alignItems: 'center', gap: 12 },
  orderAvatar: { width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { fontWeight: 800, fontSize: 14, color: '#1e293b', margin: 0 },
  statusChip:  { borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700 },
  customerName:{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#64748b' },
  closeBtn:    { background: '#f1f5f9', border: 'none', color: '#64748b', width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  body:        { flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14, background: '#f8fafc' },
  center:      { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: 40, textAlign: 'center' },
  spinner:     { width: 28, height: 28, borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#1d4ed8', animation: 'spin 0.7s linear infinite' },
  row:         { display: 'flex', alignItems: 'flex-end', gap: 8 },
  avatar:      { width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  bubble:      { maxWidth: '70%', padding: '10px 14px', borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 4 },
  bubbleAdmin: { background: '#1d4ed8', borderBottomRightRadius: 4, color: '#fff' },
  bubbleOther: { background: '#fff', border: '1px solid #e2e8f0', borderBottomLeftRadius: 4 },
  sender:      { fontSize: 10, fontWeight: 700, color: '#64748b', marginBottom: 2 },
  text:        { margin: 0, fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' },
  media:       { maxWidth: '100%', borderRadius: 10, maxHeight: 200, objectFit: 'cover' },
  time:        { fontSize: 9, alignSelf: 'flex-end', marginTop: 2 },
  footer:      { padding: '10px 14px', borderTop: '1px solid #e2e8f0', background: '#fff', flexShrink: 0 },
  uploadBar:   { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: '#f0f9ff', borderRadius: 8, marginBottom: 8 },
  form:        { display: 'flex', alignItems: 'center', gap: 8 },
  iconBtn:     { background: '#f1f5f9', border: 'none', color: '#475569', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 },
  inputText:   { flex: 1, padding: '9px 14px', borderRadius: 20, border: '1.5px solid #e2e8f0', outline: 'none', fontSize: 13, color: '#1e293b', background: '#f8fafc' },
  sendBtn:     { background: '#1d4ed8', border: 'none', color: '#fff', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, transition: 'opacity 0.15s' },
};

// ─── PAGE STYLES ──────────────────────────────────────────────────────────────
const ap = {
  page:            { display: 'flex', height: '100vh', fontFamily: "'Inter', -apple-system, sans-serif", background: '#f1f5f9', overflow: 'hidden' },

  // Sidebar
  sidebar:         { width: 340, flexShrink: 0, display: 'flex', flexDirection: 'column', background: '#fff', borderRight: '1px solid #e2e8f0', height: '100%', overflow: 'hidden' },
  sideHead:        { padding: '18px 16px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9' },
  sideTitle:       { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15, color: '#1e293b' },
  globalBadge:     { background: '#dc2626', color: '#fff', borderRadius: 999, padding: '1px 7px', fontSize: 11, fontWeight: 800 },
  refreshBtn:      { background: '#f1f5f9', border: 'none', color: '#475569', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },

  searchWrap:      { position: 'relative', padding: '10px 12px 6px' },
  searchInput:     { width: '100%', padding: '8px 32px 8px 34px', borderRadius: 10, border: '1.5px solid #e2e8f0', outline: 'none', fontSize: 13, color: '#1e293b', background: '#f8fafc', boxSizing: 'border-box' },
  clearSearch:     { position: 'absolute', right: 22, top: '50%', transform: 'translateY(-15%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 },

  filterTabs:      { display: 'flex', gap: 4, padding: '6px 12px 10px', overflowX: 'auto', flexShrink: 0 },
  filterTab:       { padding: '4px 10px', borderRadius: 8, border: 'none', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' },

  orderList:       { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2, padding: '4px 8px 12px' },
  sideCenter:      { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40 },
  spinner:         { width: 24, height: 24, borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#1d4ed8', animation: 'spin 0.7s linear infinite' },

  orderCard:       { display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 10px', borderRadius: 12, border: '1.5px solid', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.15s', background: '#fff' },
  orderAvatarSmall:{ width: 34, height: 34, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  orderCardBody:   { flex: 1, minWidth: 0 },
  orderCardTop:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  orderInvoice:    { fontWeight: 700, fontSize: 12, color: '#1e293b', fontFamily: 'monospace' },
  orderTime:       { fontSize: 10, color: '#94a3b8' },
  orderCustomer:   { fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 2 },
  orderLastMsg:    { fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  orderCardRight:  { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flexShrink: 0 },
  statusDot:       { borderRadius: 6, padding: '2px 7px', fontSize: 10, fontWeight: 700 },
  unreadBadge:     { background: '#dc2626', color: '#fff', borderRadius: 999, padding: '1px 6px', fontSize: 10, fontWeight: 800 },

  // Main
  main:            { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },

  // Empty state
  empty:           { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: 40, textAlign: 'center', background: '#f8fafc' },
  emptyIcon:       { width: 80, height: 80, borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle:      { fontWeight: 800, fontSize: 18, color: '#1e293b', margin: 0, marginBottom: 8 },
  emptySub:        { color: '#64748b', fontSize: 14, maxWidth: 340, lineHeight: 1.6, margin: 0 },
  emptyStats:      { display: 'flex', gap: 24, marginTop: 32 },
  statBox:         { display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14, padding: '16px 24px', gap: 4 },
  statNum:         { fontWeight: 900, fontSize: 24, color: '#1d4ed8' },
  statLabel:       { fontSize: 12, color: '#64748b', fontWeight: 600 },
};

const ADMIN_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  button { font-family: inherit; cursor: pointer; }
  @keyframes spin { to { transform: rotate(360deg); } }
  
  /* Scrollbar styling */
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

  @media (max-width: 768px) {
    .admin-sidebar { position: fixed; left: 0; top: 0; bottom: 0; z-index: 200; transform: translateX(-100%); transition: transform 0.25s; }
    .admin-sidebar.open { transform: translateX(0); }
  }
`;