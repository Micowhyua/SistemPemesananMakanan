'use client';

import { useState, useEffect, useCallback } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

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

// ─── STATUS CONFIG ─────────────────────────────────────────────────────────────
const STATUS_MAP = {
  Pending:    { label: 'Menunggu',     icon: '📋', color: '#ca8a04', bg: '#fefce8', border: '#fde68a' },
  Paid:       { label: 'Dibayar',      icon: '✅', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
  Processing: { label: 'Diproses',     icon: '👨‍🍳', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
  Completed:  { label: 'Selesai',      icon: '🎉', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
  Cancelled:  { label: 'Dibatalkan',   icon: '❌', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
};

const FILTER_TABS = [
  { key: 'all',        label: 'Semua',     icon: '📦' },
  { key: 'Pending',    label: 'Menunggu',  icon: '📋' },
  { key: 'Paid',       label: 'Dibayar',   icon: '✅' },
  { key: 'Processing', label: 'Diproses',  icon: '👨‍🍳' },
  { key: 'Completed',  label: 'Selesai',   icon: '🎉' },
  { key: 'Cancelled',  label: 'Dibatalkan',icon: '❌' },
];

// ─── ICONS ────────────────────────────────────────────────────────────────────
const ChevronRight = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const ChevronDown = ({ open }) => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"
    style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s' }}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);
const HomeIcon = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);
const SearchIcon = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const EmptyIcon = () => (
  <svg width="80" height="80" fill="none" viewBox="0 0 80 80">
    <circle cx="40" cy="40" r="36" fill="#fff7f0" stroke="#ffe4cc" strokeWidth="2" />
    <text x="40" y="52" textAnchor="middle" fontSize="32">🛍️</text>
  </svg>
);
const PrintIcon = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
);
const StarIcon = ({ filled, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? '#FF6600' : 'none'} stroke="#FF6600" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const CloseIcon = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ─── PRINT RECEIPT ────────────────────────────────────────────────────────────
function printReceipt(order) {
  const items = (order.items || []).map(item => `
    <tr>
      <td style="padding:5px 0;border-bottom:1px dashed #eee">${item.product_name || item.name}${item.size ? ` (${item.size})` : ''}</td>
      <td style="text-align:center;padding:5px 8px;border-bottom:1px dashed #eee">x${item.quantity}</td>
      <td style="text-align:right;padding:5px 0;border-bottom:1px dashed #eee">${new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',minimumFractionDigits:0}).format(item.subtotal)}</td>
    </tr>
  `).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Struk #${order.invoice_number}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Courier New',monospace;font-size:12px;color:#111;padding:20px;max-width:320px;margin:0 auto}
    .logo{text-align:center;font-size:22px;font-weight:900;margin-bottom:2px}
    .tagline{text-align:center;font-size:10px;color:#666;margin-bottom:14px}
    .divider{border:none;border-top:1px dashed #ccc;margin:10px 0}
    .invoice{text-align:center;font-weight:700;font-size:14px;margin:6px 0;background:#f5f5f5;padding:6px;border-radius:4px}
    .info-row{display:flex;justify-content:space-between;margin:5px 0;font-size:11px}
    .label{color:#888}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    .total-row td{font-weight:900;font-size:15px;padding-top:10px}
    .total-row td:last-child{color:#FF6600}
    .footer{text-align:center;font-size:10px;color:#888;margin-top:14px;line-height:1.8}
    .thanks{text-align:center;font-size:14px;font-weight:700;margin-top:12px}
    .print-btn{text-align:center;margin-top:18px}
    @media print{.print-btn{display:none}}
  </style></head><body>
  <div class="logo">🍔 Foodzzy</div>
  <div class="tagline">Restoran & Kafe</div>
  <hr class="divider"/>
  <div class="invoice">${order.invoice_number}</div>
  <div class="info-row"><span class="label">Pelanggan</span><span>${order.customer_name || order.user_name || '—'}</span></div>
  <div class="info-row"><span class="label">Tanggal</span><span>${new Intl.DateTimeFormat('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(order.created_at))}</span></div>
  <div class="info-row"><span class="label">Metode Bayar</span><span>${order.payment_method || '—'}</span></div>
  <hr class="divider"/>
  <table><tbody>${items}</tbody>
  <tfoot>
    <tr><td colspan="3"><hr class="divider" style="margin:8px 0"/></td></tr>
    <tr class="total-row">
      <td colspan="2">TOTAL BAYAR</td>
      <td style="text-align:right">${new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',minimumFractionDigits:0}).format(order.total_price)}</td>
    </tr>
  </tfoot></table>
  <hr class="divider"/>
  <div class="thanks">Terima kasih telah memesan! 🙏</div>
  <div class="footer">Simpan struk ini sebagai bukti pembayaran<br/><strong>Status: LUNAS ✓</strong></div>
  <div class="print-btn"><button onclick="window.print()" style="margin-top:14px;padding:9px 28px;background:#FF6600;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:700">🖨️ Cetak Struk</button></div>
  </body></html>`;

  const win = window.open('', '_blank', 'width=400,height=650');
  win.document.write(html);
  win.document.close();
  win.focus();
}

// ─── REVIEW MODAL ───────────────────────────────────────────────────────────────
function ReviewModal({ item, onClose, onResult }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const access = await apiFetch(`/reviews/can-review/${item.product_id}`);
        if (!active) return;
        if (access.existingReview) {
          setExistingReview(access.existingReview);
          setRating(access.existingReview.rating);
          setComment(access.existingReview.comment || '');
        }
      } catch {
        /* silent */
      } finally {
        if (active) setChecking(false);
      }
    }
    check();
    return () => { active = false; };
  }, [item.product_id]);

  function handleFileChange(e) {
    const newFiles = Array.from(e.target.files || []);
    setFiles(prev => [...prev, ...newFiles].slice(0, 5));
  }
  function removeFile(idx) {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  }

  async function submit() {
    if (!comment.trim() && files.length === 0) {
      onResult('Tulis komentar atau lampirkan foto/video ulasanmu!', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const token = getToken();
      const formData = new FormData();
      formData.append('product_id', item.product_id);
      formData.append('rating', rating);
      formData.append('comment', comment);
      files.forEach(f => formData.append('media', f));

      const res = await fetch(`${API_BASE}/reviews`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengirim ulasan');

      onResult(existingReview ? 'Ulasan berhasil diperbarui! 🎉' : 'Terima kasih atas ulasanmu! 🎉');
      onClose();
    } catch (e) {
      onResult(e.message || 'Gagal mengirim ulasan', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.reviewOverlay} onClick={onClose}>
      <div style={styles.reviewBox} onClick={e => e.stopPropagation()}>
        <button style={styles.reviewCloseBtn} onClick={onClose}><CloseIcon /></button>

        <div style={styles.reviewHeader}>
          <div style={styles.reviewThumb}>
            {item.image
              ? <img src={item.image} alt={item.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} />
              : <span style={{ fontSize: 22 }}>🍽️</span>}
          </div>
          <div>
            <p style={{ fontWeight: 800, fontSize: 15, color: '#111' }}>{item.product_name || item.name}</p>
            {item.size && <p style={{ fontSize: 12, color: '#9AA0A6' }}>Varian: {item.size}</p>}
          </div>
        </div>

        {checking ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: '#9AA0A6', fontSize: 13 }}>
            Memuat status ulasan...
          </div>
        ) : (
          <>
            <p style={styles.reviewLabel}>{existingReview ? 'Edit Ulasanmu' : 'Beri Rating'}</p>
            <div style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(i => (
                <button key={i} style={styles.starBtn} onClick={() => setRating(i)}>
                  <StarIcon filled={i <= rating} size={28} />
                </button>
              ))}
            </div>

            <textarea
              className="review-textarea"
              placeholder="Bagaimana pendapatmu tentang menu ini?"
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={3}
            />

            <label className="review-upload-btn">
              📎 Tambah Foto / Video (maks 5)
              <input type="file" accept="image/*,video/*" multiple onChange={handleFileChange} hidden />
            </label>

            {files.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {files.map((f, i) => (
                  <div key={i} className="review-file-chip">
                    <span>{f.type.startsWith('video') ? '🎬' : '🖼️'} {f.name}</span>
                    <button onClick={() => removeFile(i)}><CloseIcon /></button>
                  </div>
                ))}
              </div>
            )}

            <button style={styles.btnSubmitReview} onClick={submit} disabled={submitting}>
              {submitting ? 'Mengirim...' : existingReview ? 'Perbarui Ulasan' : 'Kirim Ulasan'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── ORDER CARD ────────────────────────────────────────────────────────────────
function OrderCard({ order, onViewDetail, onReview }) {
  const [expanded, setExpanded] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [items, setItems] = useState(order.items || null);

  const meta = STATUS_MAP[order.status] || STATUS_MAP.Pending;
  const isCompleted = order.status === 'Completed';

  const handleExpand = async () => {
    if (!expanded && !items) {
      setItemsLoading(true);
      try {
        const data = await apiFetch(`/orders/${order.id}`);
        setItems((data.data || data.order || data).items || []);
      } catch {
        setItems([]);
      } finally {
        setItemsLoading(false);
      }
    }
    setExpanded(e => !e);
  };

  return (
    <div style={styles.orderCard}>
      {/* Card Header */}
      <div style={styles.cardHeader}>
        <div style={styles.cardHeaderLeft}>
          <div style={{ ...styles.statusBadge, background: meta.bg, color: meta.color, borderColor: meta.border }}>
            <span>{meta.icon}</span>
            <span>{meta.label}</span>
          </div>
          <div>
            <p style={styles.invoiceNum}>{order.invoice_number}</p>
            <p style={styles.dateText}>{formatDate(order.created_at)}</p>
          </div>
        </div>
        <div style={styles.cardHeaderRight}>
          <p style={styles.totalPrice}>{formatPrice(order.total_price)}</p>
          <p style={styles.payMethod}>{order.payment_method?.toUpperCase() || '—'}</p>
        </div>
      </div>

      {/* Expanded Items */}
      {expanded && (
        <div style={styles.expandedSection}>
          <div style={styles.expandDivider} />
          {itemsLoading ? (
            <div style={styles.itemsLoading}>
              <div style={styles.miniSpinner} />
              <span style={{ color: '#9AA0A6', fontSize: 13 }}>Memuat item...</span>
            </div>
          ) : (items || []).length === 0 ? (
            <p style={{ color: '#9AA0A6', fontSize: 13, padding: '8px 0' }}>Tidak ada item ditemukan.</p>
          ) : (
            <div style={styles.itemsGrid}>
              {(items || []).map((item, i) => (
                <div key={i} style={styles.itemChip}>
                  <div style={styles.itemThumb}>
                    {item.image
                      ? <img src={item.image} alt={item.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} />
                      : <span style={{ fontSize: 18 }}>🍽️</span>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: 13, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.product_name || item.name}
                    </p>
                    {item.size && <p style={{ fontSize: 11, color: '#9AA0A6' }}>{item.size}</p>}
                    <p style={{ fontSize: 12, color: '#9AA0A6' }}>× {item.quantity}</p>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#FF6600', flexShrink: 0 }}>
                    {formatPrice(item.subtotal)}
                  </p>
                  {isCompleted && item.product_id && (
                    <button
                      style={styles.btnReviewSmall}
                      onClick={() => onReview(item)}
                    >
                      <StarIcon filled size={13} /> Ulasan
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Card Footer Actions */}
      <div style={styles.cardFooter}>
        <button style={styles.btnExpand} onClick={handleExpand}>
          <span>{expanded ? 'Sembunyikan' : 'Lihat Item'}</span>
          <ChevronDown open={expanded} />
        </button>
        <div style={styles.footerActions}>
          {order.status === 'Completed' && (
            <button
              style={styles.btnPrint}
              onClick={async () => {
                let fullOrder = order;
                if (!items) {
                  try {
                    const data = await apiFetch(`/orders/${order.id}`);
                    fullOrder = data.data || data.order || data;
                  } catch {}
                } else {
                  fullOrder = { ...order, items };
                }
                printReceipt(fullOrder);
              }}
            >
              <PrintIcon /> Cetak Struk
            </button>
          )}
          <button
            style={styles.btnDetail}
            onClick={() => onViewDetail(order.id)}
          >
            <span>Detail</span>
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── STATS BAR ────────────────────────────────────────────────────────────────
function StatsBar({ orders }) {
  const total = orders.length;
  const completed = orders.filter(o => o.status === 'Completed').length;
  const totalSpent = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((s, o) => s + parseFloat(o.total_price || 0), 0);

  return (
    <div style={styles.statsBar}>
      {[
        { label: 'Total Pesanan', val: total, icon: '📦' },
        { label: 'Selesai', val: completed, icon: '🎉' },
        { label: 'Total Pengeluaran', val: formatPrice(totalSpent), icon: '💰', wide: true },
      ].map(({ label, val, icon, wide }) => (
        <div key={label} style={{ ...styles.statCard, flex: wide ? 1.4 : 1 }}>
          <span style={styles.statIcon}>{icon}</span>
          <div>
            <p style={styles.statVal}>{val}</p>
            <p style={styles.statLabel}>{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ message, type }) {
  if (!message) return null;
  return (
    <div style={{
      ...styles.toast,
      background: type === 'error' ? '#fef2f2' : '#0B0B0B',
      color: type === 'error' ? '#ef4444' : '#fff',
      border: type === 'error' ? '1.5px solid #fecaca' : 'none',
    }}>
      {message}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [reviewItem, setReviewItem] = useState(null);
  const [toast, setToast] = useState({ msg: '', type: 'success' });

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3000);
  }

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/orders/history');
      const list = data.data || data.orders || data;
      setOrders(Array.isArray(list) ? list : []);
      setError('');
    } catch (e) {
      setError(e.message || 'Gagal memuat riwayat pesanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const filtered = orders.filter(o => {
    const matchStatus = activeFilter === 'all' || o.status === activeFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || (o.invoice_number || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const handleViewDetail = (id) => {
    window.location.href = `/checkout/summary?order_id=${id}`;
  };

  return (
    <>
      <style>{CSS}</style>
      <div style={styles.page}>
        {/* ── NAVBAR ── */}
        <nav style={styles.navbar}>
          <div style={styles.navInner}>
            <div style={styles.navBrand}>
              <span style={{ fontSize: 22 }}>🍔</span>
              <span style={styles.brandName}>Foodzzy</span>
            </div>
            <h1 style={styles.navTitle}>Riwayat Pesanan</h1>
            <button style={styles.btnHome} onClick={() => window.location.href = '/'}>
              <HomeIcon />
              <span>Menu</span>
            </button>
          </div>
        </nav>

        <div style={styles.container}>
          {/* Stats */}
          {!loading && !error && orders.length > 0 && (
            <StatsBar orders={orders} />
          )}

          {/* Search + Filter */}
          <div style={styles.controlsRow}>
            <div style={styles.searchWrap}>
              <SearchIcon />
              <input
                style={styles.searchInput}
                placeholder="Cari nomor invoice..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div style={styles.filterTabs}>
            {FILTER_TABS.map(tab => {
              const count = tab.key === 'all'
                ? orders.length
                : orders.filter(o => o.status === tab.key).length;
              const active = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  style={{
                    ...styles.filterTab,
                    background: active ? '#FF6600' : '#fff',
                    color: active ? '#fff' : '#6b7280',
                    border: active ? '1.5px solid #FF6600' : '1.5px solid #e5e7eb',
                    boxShadow: active ? '0 4px 14px rgba(255,102,0,0.25)' : 'none',
                  }}
                  onClick={() => setActiveFilter(tab.key)}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span style={{
                      ...styles.filterCount,
                      background: active ? 'rgba(255,255,255,0.25)' : '#f3f4f6',
                      color: active ? '#fff' : '#6b7280',
                    }}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Content */}
          {loading ? (
            <div style={styles.centeredState}>
              <div style={styles.loaderRing} />
              <p style={{ color: '#9AA0A6', fontSize: 14, fontWeight: 600 }}>Memuat pesanan...</p>
            </div>
          ) : error ? (
            <div style={styles.centeredState}>
              <span style={{ fontSize: 48 }}>⚠️</span>
              <p style={{ color: '#FF6600', fontWeight: 700 }}>Gagal memuat</p>
              <p style={{ color: '#9AA0A6', fontSize: 13 }}>{error}</p>
              <button style={styles.btnRetry} onClick={fetchOrders}>Coba Lagi</button>
            </div>
          ) : filtered.length === 0 ? (
            <div style={styles.emptyState}>
              <EmptyIcon />
              <p style={styles.emptyTitle}>
                {orders.length === 0 ? 'Belum Ada Pesanan' : 'Tidak Ada Hasil'}
              </p>
              <p style={styles.emptySub}>
                {orders.length === 0
                  ? 'Kamu belum pernah memesan. Yuk, mulai pesan sekarang!'
                  : 'Tidak ada pesanan yang cocok dengan filter atau pencarianmu.'}
              </p>
              {orders.length === 0 && (
                <button style={styles.btnOrder} onClick={() => window.location.href = '/'}>
                  Pesan Sekarang
                </button>
              )}
            </div>
          ) : (
            <div style={styles.orderList}>
              <p style={styles.resultCount}>
                Menampilkan <strong>{filtered.length}</strong> pesanan
                {activeFilter !== 'all' && ` · ${FILTER_TABS.find(t => t.key === activeFilter)?.label}`}
              </p>
              {filtered.map(order => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onViewDetail={handleViewDetail}
                  onReview={setReviewItem}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── REVIEW MODAL ── */}
      {reviewItem && (
        <ReviewModal
          item={reviewItem}
          onClose={() => setReviewItem(null)}
          onResult={showToast}
        />
      )}

      <Toast message={toast.msg} type={toast.type} />
    </>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = {
  page: { minHeight: '100vh', background: '#F5F5F5', fontFamily: "'Inter', -apple-system, sans-serif" },
  navbar: {
    position: 'sticky', top: 0, zIndex: 100,
    background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(0,0,0,0.06)', boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
  },
  navInner: {
    maxWidth: 900, margin: '0 auto', padding: '0 32px',
    height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  navBrand: { display: 'flex', alignItems: 'center', gap: 8 },
  brandName: { fontWeight: 800, fontSize: 17, color: '#111' },
  navTitle: { fontSize: 16, fontWeight: 800, color: '#111' },
  btnHome: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
    border: '1.5px solid #e5e7eb', background: '#fff',
    color: '#374151', fontSize: 13, fontWeight: 600,
  },
  container: { maxWidth: 900, margin: '0 auto', padding: '28px 32px 60px' },

  // Stats
  statsBar: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  statCard: {
    background: '#fff', borderRadius: 16, padding: '16px 20px',
    border: '1.5px solid #f3f4f6', boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
    display: 'flex', alignItems: 'center', gap: 14,
  },
  statIcon: { fontSize: 28, flexShrink: 0 },
  statVal: { fontWeight: 900, fontSize: 20, color: '#111', lineHeight: 1.2 },
  statLabel: { fontSize: 12, color: '#9AA0A6', fontWeight: 600, marginTop: 2 },

  // Controls
  controlsRow: { display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' },
  searchWrap: {
    flex: 1, display: 'flex', alignItems: 'center', gap: 10,
    background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12,
    padding: '10px 14px', color: '#9AA0A6',
  },
  searchInput: {
    flex: 1, border: 'none', outline: 'none', background: 'transparent',
    fontSize: 14, color: '#111', fontFamily: 'inherit',
  },

  // Filter Tabs
  filterTabs: {
    display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap',
  },
  filterTab: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
    fontSize: 13, fontWeight: 600, transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  },
  filterCount: {
    borderRadius: 999, padding: '1px 7px', fontSize: 11, fontWeight: 700,
  },

  // Result count
  resultCount: { fontSize: 13, color: '#9AA0A6', marginBottom: 14 },

  // Order list
  orderList: { display: 'flex', flexDirection: 'column', gap: 16 },

  // Order card
  orderCard: {
    background: '#fff', borderRadius: 20, overflow: 'hidden',
    border: '1.5px solid #f3f4f6', boxShadow: '0 2px 12px rgba(0,0,0,0.03)',
    transition: 'box-shadow 0.2s',
  },
  cardHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '20px 24px', gap: 16,
  },
  cardHeaderLeft: { display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1 },
  cardHeaderRight: { textAlign: 'right', flexShrink: 0 },
  statusBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700,
    border: '1.5px solid', flexShrink: 0, whiteSpace: 'nowrap',
  },
  invoiceNum: { fontWeight: 800, fontSize: 14, color: '#111', fontFamily: 'monospace' },
  dateText: { fontSize: 12, color: '#9AA0A6', marginTop: 3 },
  totalPrice: { fontWeight: 900, fontSize: 16, color: '#FF6600' },
  payMethod: { fontSize: 11, color: '#9AA0A6', fontWeight: 600, marginTop: 4 },

  // Expanded
  expandedSection: { padding: '0 24px 4px' },
  expandDivider: { borderTop: '1.5px dashed #f3f4f6', marginBottom: 16 },
  itemsLoading: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' },
  miniSpinner: {
    width: 18, height: 18, borderRadius: '50%',
    border: '2px solid #f3f4f6', borderTopColor: '#FF6600',
    animation: 'spin 0.7s linear infinite',
  },
  itemsGrid: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 },
  itemChip: {
    display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
    background: '#fafafa', borderRadius: 12, padding: '10px 14px',
    border: '1px solid #f3f4f6',
  },
  itemThumb: {
    width: 40, height: 40, borderRadius: 8, background: '#fff7f0',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', flexShrink: 0, border: '1px solid #f3f4f6',
  },
  btnReviewSmall: {
    display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0,
    padding: '6px 12px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: '#fff7f0', color: '#FF6600', border: '1.5px solid #ffe4cc',
    width: '100%', justifyContent: 'center', marginTop: 4,
  },

  // Card footer
  cardFooter: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 24px', borderTop: '1px solid #f9fafb', background: '#fafafa',
    gap: 12,
  },
  btnExpand: {
    display: 'flex', alignItems: 'center', gap: 6,
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#6b7280', fontSize: 13, fontWeight: 600, padding: 0,
  },
  footerActions: { display: 'flex', gap: 8, alignItems: 'center' },
  btnPrint: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
    border: '1.5px solid #e5e7eb', background: '#fff',
    color: '#374151', fontSize: 12, fontWeight: 600,
  },
  btnDetail: {
    display: 'flex', alignItems: 'center', gap: 4,
    padding: '8px 16px', borderRadius: 10, cursor: 'pointer',
    background: '#FF6600', border: 'none',
    color: '#fff', fontSize: 13, fontWeight: 700,
    boxShadow: '0 3px 10px rgba(255,102,0,0.25)',
  },

  // States
  centeredState: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 14, padding: '80px 20px', textAlign: 'center',
  },
  loaderRing: {
    width: 44, height: 44, borderRadius: '50%',
    border: '3px solid #f3f4f6', borderTopColor: '#FF6600',
    animation: 'spin 0.8s linear infinite',
  },
  btnRetry: {
    padding: '10px 24px', borderRadius: 12, background: '#FF6600',
    color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none',
    boxShadow: '0 4px 16px rgba(255,102,0,0.3)',
  },
  emptyState: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 14, padding: '80px 20px', textAlign: 'center',
  },
  emptyTitle: { fontSize: 20, fontWeight: 800, color: '#111' },
  emptySub: { fontSize: 14, color: '#9AA0A6', maxWidth: 320, lineHeight: 1.6 },
  btnOrder: {
    padding: '12px 28px', borderRadius: 12, background: '#FF6600',
    color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none',
    boxShadow: '0 4px 16px rgba(255,102,0,0.3)', marginTop: 8,
  },

  // Review Modal
  reviewOverlay: {
    position: 'fixed', inset: 0, zIndex: 200,
    background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
  },
  reviewBox: {
    background: '#fff', borderRadius: 20, width: '100%', maxWidth: 440,
    maxHeight: '85vh', overflowY: 'auto', position: 'relative', padding: 24,
  },
  reviewCloseBtn: {
    position: 'absolute', top: 14, right: 14,
    width: 32, height: 32, borderRadius: '50%', background: '#f3f4f6',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#374151', border: 'none',
  },
  reviewHeader: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, paddingRight: 30 },
  reviewThumb: {
    width: 48, height: 48, borderRadius: 10, background: '#fff7f0',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', flexShrink: 0, border: '1px solid #f3f4f6',
  },
  reviewLabel: {
    fontSize: 11, fontWeight: 700, color: '#9AA0A6',
    textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10,
  },
  starsRow: { display: 'flex', gap: 4, marginBottom: 14 },
  starBtn: { background: 'none', border: 'none', padding: 0 },
  btnSubmitReview: {
    width: '100%', padding: 14, borderRadius: 14, marginTop: 14,
    background: '#FF6600', color: '#fff', fontSize: 14, fontWeight: 700,
    border: 'none', boxShadow: '0 4px 16px rgba(255,102,0,0.35)',
  },

  // Toast
  toast: {
    position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
    zIndex: 300, padding: '13px 22px', borderRadius: 14,
    fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap',
    boxShadow: '0 6px 24px rgba(0,0,0,0.15)', animation: 'toastIn 0.3s ease',
  },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  button { cursor: pointer; font-family: inherit; }
  img { display: block; max-width: 100%; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes toastIn {
    from { opacity: 0; transform: translateX(-50%) translateY(12px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }

  .review-textarea {
    width: 100%; border: 1.5px solid #e5e7eb; border-radius: 10px;
    padding: 10px; font-size: 13px; resize: vertical; outline: none;
    font-family: inherit; margin-bottom: 10px;
  }
  .review-textarea:focus { border-color: #FF6600; }
  .review-upload-btn {
    display: inline-block; font-size: 12px; font-weight: 600;
    color: #FF6600; background: #fff7f0; padding: 8px 12px; border-radius: 10px; cursor: pointer;
  }
  .review-file-chip {
    display: flex; align-items: center; justify-content: space-between;
    background: #fafafa; border: 1px solid #e5e7eb; border-radius: 8px;
    padding: 6px 10px; font-size: 11px;
  }
  .review-file-chip button { color: #9AA0A6; display: flex; border: none; background: none; cursor: pointer; }

  @media (max-width: 640px) {
    .nav-inner { padding: 0 16px !important; }
    .container { padding: 16px 16px 48px !important; }
    .stats-bar { gap: 10px !important; }
    .filter-tabs { gap: 6px !important; }
    .card-header { flex-direction: column !important; gap: 10px !important; }
    .card-header-right { text-align: left !important; }
  }
`;