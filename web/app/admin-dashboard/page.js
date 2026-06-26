  'use client';

  import { useState, useEffect, useCallback, useRef } from 'react';
  import { motion, AnimatePresence } from 'framer-motion';
  import { io } from 'socket.io-client';
  import {
    Menu, LayoutDashboard, FolderTree, ShoppingBag, Package,
    Plus, Pencil, Trash2, X, Search, LogOut, Check, AlertTriangle,
    ChevronDown, Star, Eye, RefreshCw, Receipt, DollarSign, Printer,
    FolderOpen, Image as ImageIcon, Coffee,
    MessageSquare, Send, ShieldCheck, User, Truck, CheckCircle2,
    Clock, CreditCard, AlertCircle, RefreshCcw,
  } from 'lucide-react';

  // ─── CONFIG ───────────────────────────────────────────────────────────────────
  const API_BASE  = process.env.NEXT_PUBLIC_API_URL    || 'http://localhost:5000/api';
  const SOCK_URL  = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
  const chatSocket = io(SOCK_URL);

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

  function formatPrice(n) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
  }
  function formatDate(str) {
    if (!str) return '—';
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(str));
  }
  function formatDateShort(str) {
    if (!str) return '';
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(new Date(str));
  }
  function formatChatTime(str) {
    if (!str) return '';
    const d = new Date(str);
    const diffH = (new Date() - d) / 3600000;
    if (diffH < 24) return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
  }

  // ─── TOAST ────────────────────────────────────────────────────────────────────
  function useToast() {
    const [toasts, setToasts] = useState([]);
    const show = useCallback((msg, type = 'success') => {
      const id = Date.now();
      setToasts(t => [...t, { id, msg, type }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
    }, []);
    return { toasts, show };
  }

  function ToastContainer({ toasts }) {
    return (
      <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id} layout
              initial={{ opacity: 0, x: 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className={`toast-item toast-${t.type}`}
            >
              {t.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
              <span>{t.msg}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    );
  }

  // ─── CONFIRM DIALOG ───────────────────────────────────────────────────────────
  function ConfirmDialog({ open, title, message, onConfirm, onCancel, loading }) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div className="modal-overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onCancel}
          >
            <motion.div className="confirm-box"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="confirm-icon-wrap"><AlertTriangle size={24} /></div>
              <h3 className="confirm-title">{title}</h3>
              <p className="confirm-msg">{message}</p>
              <div className="confirm-actions">
                <button className="btn-ghost" onClick={onCancel} disabled={loading}>Batal</button>
                <button className="btn-danger" onClick={onConfirm} disabled={loading}>
                  {loading ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  // ─── REVENUE CHART ─────────────────────────────────────────────────────────────
  function RevenueChart({ data }) {
    if (!data || data.length === 0) return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 160, color: '#9AA0A6', fontSize: 13 }}>
        Belum ada data pendapatan
      </div>
    );
    const W = 600, H = 160, PAD = { top: 16, right: 16, bottom: 32, left: 64 };
    const chartW = W - PAD.left - PAD.right;
    const chartH = H - PAD.top - PAD.bottom;
    const maxVal = Math.max(...data.map(d => d.revenue), 1);
    const pts = data.map((d, i) => ({
      x: PAD.left + (i / Math.max(data.length - 1, 1)) * chartW,
      y: PAD.top + chartH - (d.revenue / maxVal) * chartH, ...d,
    }));
    const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
    const area = [`M ${pts[0].x},${PAD.top + chartH}`, ...pts.map(p => `L ${p.x},${p.y}`), `L ${pts[pts.length - 1].x},${PAD.top + chartH}`, 'Z'].join(' ');
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map(f => ({ y: PAD.top + chartH - f * chartH, val: maxVal * f }));
    return (
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 300, display: 'block' }}>
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {yTicks.map((t, i) => (
            <g key={i}>
              <line x1={PAD.left} y1={t.y} x2={W - PAD.right} y2={t.y} stroke="#f3f4f6" strokeWidth="1" />
              <text x={PAD.left - 6} y={t.y + 4} textAnchor="end" fontSize="9" fill="#9AA0A6">
                {t.val >= 1000000 ? `${(t.val / 1000000).toFixed(1)}jt` : t.val >= 1000 ? `${(t.val / 1000).toFixed(0)}rb` : t.val.toFixed(0)}
              </text>
            </g>
          ))}
          <path d={area} fill="url(#areaGrad)" />
          <motion.polyline points={polyline} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }} />
          {pts.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" stroke="#fff" strokeWidth="2" />
              {(pts.length <= 14 || i % Math.ceil(pts.length / 10) === 0) && (
                <text x={p.x} y={H - 4} textAnchor="middle" fontSize="9" fill="#9AA0A6">{formatDateShort(p.date)}</text>
              )}
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // ─── PRINT RECEIPT ─────────────────────────────────────────────────────────────
  function printReceipt(order) {
    const items = (order.items || []).map(item => `
      <tr>
        <td style="padding:4px 0">${item.product_name || item.name}${item.size ? ` (${item.size})` : ''}</td>
        <td style="text-align:center;padding:4px 8px">x${item.quantity}</td>
        <td style="text-align:right;padding:4px 0">${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(item.subtotal)}</td>
      </tr>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Struk #${order.invoice_number}</title>
      <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Courier New',monospace;font-size:12px;color:#111;padding:20px;max-width:320px;margin:0 auto;}
      .logo{text-align:center;font-size:20px;font-weight:900;letter-spacing:1px;margin-bottom:2px;}.tagline{text-align:center;font-size:10px;color:#666;margin-bottom:12px;}
      .divider{border:none;border-top:1px dashed #ccc;margin:10px 0;}.label{font-size:10px;color:#888;}.invoice{text-align:center;font-weight:700;font-size:13px;margin:6px 0;}
      table{width:100%;border-collapse:collapse;}.total-row td{font-weight:900;font-size:14px;padding-top:8px;}.total-row td:last-child{color:#2563eb;}
      .footer{text-align:center;font-size:10px;color:#888;margin-top:14px;line-height:1.7;}.thanks{text-align:center;font-size:13px;font-weight:700;margin-top:10px;}
      @media print{body{padding:0;}.no-print{display:none;}}</style></head><body>
      <div class="logo">🍔 Foodzzy</div><div class="tagline">Restoran & Kafe</div><hr class="divider"/>
      <div class="invoice">${order.invoice_number}</div>
      <div style="display:flex;justify-content:space-between;margin:4px 0"><span class="label">Pelanggan</span><span>${order.customer_name || order.user_name || '—'}</span></div>
      <div style="display:flex;justify-content:space-between;margin:4px 0"><span class="label">Tanggal</span><span>${new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(order.created_at))}</span></div>
      <div style="display:flex;justify-content:space-between;margin:4px 0"><span class="label">Metode Bayar</span><span>${order.payment_method || '—'}</span></div>
      <hr class="divider"/><table><tbody>${items}</tbody><tfoot><tr><td colspan="3"><hr class="divider" style="margin:6px 0"/></td></tr>
      <tr class="total-row"><td colspan="2">TOTAL</td><td style="text-align:right">${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(order.total_price)}</td></tr></tfoot></table>
      <hr class="divider"/><div class="thanks">Terima kasih! 🙏</div>
      <div class="footer">Simpan struk ini sebagai bukti pembayaran<br/>Status: <strong>LUNAS ✓</strong></div>
      <div class="no-print" style="text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:8px 24px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;font-weight:700">🖨️ Cetak Struk</button></div>
      </body></html>`;
    const win = window.open('', '_blank', 'width=380,height=600');
    win.document.write(html); win.document.close(); win.focus();
  }

  // ─── MODAL SHELL ──────────────────────────────────────────────────────────────
  function ModalShell({ open, onClose, className = '', children }) {
    return (
      <AnimatePresence>
        {open && (
          <motion.div className="modal-overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div className={`modal-card ${className}`}
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={e => e.stopPropagation()}
            >
              {children}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  // ─── CATEGORY MODAL ───────────────────────────────────────────────────────────
  function CategoryModal({ open, mode, initial, onClose, onSaved, toast }) {
    const [name, setName] = useState('');
    const [desc, setDesc] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
      if (open) { setName(initial?.name || ''); setDesc(initial?.description || ''); }
    }, [open, initial]);

    async function handleSubmit(e) {
      e.preventDefault();
      if (!name.trim()) { toast('Nama kategori wajib diisi!', 'error'); return; }
      setLoading(true);
      try {
        if (mode === 'edit') {
          await apiFetch(`/categories/${initial.id}`, { method: 'PUT', body: JSON.stringify({ name, description: desc }) });
          toast('Kategori berhasil diperbarui!');
        } else {
          await apiFetch('/categories', { method: 'POST', body: JSON.stringify({ name, description: desc }) });
          toast('Kategori berhasil ditambahkan!');
        }
        onSaved(); onClose();
      } catch (err) { toast(err.message, 'error'); }
      finally { setLoading(false); }
    }

    return (
      <ModalShell open={open} onClose={onClose}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon-wrap blue"><FolderTree size={18} /></div>
            <h2 className="modal-title">{mode === 'edit' ? 'Edit Kategori' : 'Tambah Kategori'}</h2>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label">Nama Kategori <span className="required">*</span></label>
            <input className="field-input" value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Burger, Minuman, Snack..." />
          </div>
          <div className="field-group">
            <label className="field-label">Deskripsi <span style={{ color: '#9AA0A6', fontWeight: 400 }}>(opsional)</span></label>
            <textarea className="field-input field-textarea" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Deskripsi singkat kategori..." rows={3} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Kategori'}
            </button>
          </div>
        </form>
      </ModalShell>
    );
  }

  // ─── PRODUCT MODAL ─────────────────────────────────────────────────────────────
  function ProductModal({ open, mode, initial, categories, onClose, onSaved, toast }) {
    const empty = { category_id: '', name: '', description: '', price: '', stock: '', image: '', is_popular: false, sizes: [] };
    const [form, setForm] = useState(empty);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
      if (open) {
        if (mode === 'edit' && initial) {
          setForm({
            category_id: initial.category_id || '',
            name: initial.name || '',
            description: initial.description || '',
            price: initial.base_price || '',
            stock: initial.stock ?? '',
            image: initial.image || '',
            is_popular: initial.is_popular || false,
            sizes: (initial.sizes || []).map((s, idx) => ({ ...s, id: s.id || `saved-${idx}-${crypto.randomUUID()}` })),
          });
        } else { setForm({ ...empty, sizes: [] }); }
      }
    }, [open, initial, mode]);

    function setField(k, v) { setForm(f => ({ ...f, [k]: v })); }

    function handleFileChange(e) {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { toast('Ukuran gambar terlalu besar! Maksimal 2MB.', 'error'); return; }
      const reader = new FileReader();
      reader.onloadend = () => setField('image', reader.result);
      reader.readAsDataURL(file);
    }

    function addSize() { setForm(f => ({ ...f, sizes: [...f.sizes, { id: `new-${crypto.randomUUID()}`, size: '', additional_price: '' }] })); }
    function updateSize(id, k, v) { setForm(f => ({ ...f, sizes: f.sizes.map(s => s.id === id ? { ...s, [k]: v } : s) })); }
    function removeSize(id) { setForm(f => ({ ...f, sizes: f.sizes.filter(s => s.id !== id) })); }

    async function handleSubmit(e) {
      e.preventDefault();
      if (!form.name.trim() || !form.price) { toast('Nama dan harga wajib diisi!', 'error'); return; }
      setLoading(true);
      const payload = {
        category_id: form.category_id || null, name: form.name, description: form.description,
        price: Number(form.price), stock: Number(form.stock) || 0,
        image: form.image, is_popular: form.is_popular,
        sizes: form.sizes.filter(s => s.size).map(s => ({ size: s.size, additional_price: Number(s.additional_price) || 0 })),
      };
      try {
        if (mode === 'edit') {
          await apiFetch(`/admin/products/${initial.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          toast('Produk berhasil diperbarui!');
        } else {
          await apiFetch('/admin/products', { method: 'POST', body: JSON.stringify(payload) });
          toast('Produk berhasil ditambahkan!');
        }
        onSaved(); onClose();
      } catch (err) { toast(err.message, 'error'); }
      finally { setLoading(false); }
    }

    return (
      <ModalShell open={open} onClose={onClose} className="modal-card-lg">
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon-wrap blue"><ShoppingBag size={18} /></div>
            <h2 className="modal-title">{mode === 'edit' ? 'Edit Produk' : 'Tambah Produk'}</h2>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', maxHeight: 'calc(90vh - 130px)', padding: '0 24px 24px' }}>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label">Nama Produk <span className="required">*</span></label>
              <input className="field-input" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Nama menu..." />
            </div>
            <div className="field-group">
              <label className="field-label">Kategori</label>
              <div className="select-wrap">
                <select className="field-input field-select" value={form.category_id} onChange={e => setField('category_id', e.target.value)}>
                  <option value="">Pilih Kategori</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown size={16} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Harga Dasar (IDR) <span className="required">*</span></label>
              <input className="field-input" type="number" min="0" value={form.price} onChange={e => setField('price', e.target.value)} placeholder="25000" />
            </div>
            <div className="field-group">
              <label className="field-label">Stok</label>
              <input className="field-input" type="number" min="0" value={form.stock} onChange={e => setField('stock', e.target.value)} placeholder="100" />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Deskripsi</label>
            <textarea className="field-input field-textarea" value={form.description} onChange={e => setField('description', e.target.value)} placeholder="Deskripsi produk..." rows={3} />
          </div>
          <div className="field-group">
            <label className="field-label">Gambar Produk</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />
              <button type="button" className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px' }} onClick={() => fileInputRef.current.click()}>
                <ImageIcon size={15} /> Pilih Gambar dari Komputer
              </button>
              {form.image && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <img src={form.image} alt="Preview" style={{ width: 50, height: 50, borderRadius: 8, objectFit: 'cover' }} />
                  <button type="button" className="btn-outline-sm" style={{ color: '#ef4444', borderColor: '#ef4444', padding: '4px 8px', fontSize: 11 }} onClick={() => setField('image', '')}>Hapus</button>
                </div>
              )}
            </div>
          </div>
          <div className="field-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <div className={`toggle ${form.is_popular ? 'on' : ''}`} onClick={() => setField('is_popular', !form.is_popular)}>
                <div className="toggle-knob" />
              </div>
              <span className="field-label" style={{ margin: 0 }}>Tandai sebagai populer</span>
            </label>
          </div>
          <div className="sizes-section">
            <div className="sizes-header">
              <div>
                <p className="field-label" style={{ margin: 0 }}>Varian Ukuran</p>
                <p style={{ fontSize: 11, color: '#9AA0A6', marginTop: 2 }}>Tambahkan harga tambahan per ukuran (opsional)</p>
              </div>
              <button type="button" className="btn-outline-sm" onClick={addSize}><Plus size={13} /> Tambah Ukuran</button>
            </div>
            {form.sizes.length === 0 && <div className="sizes-empty">Belum ada varian ukuran</div>}
            <AnimatePresence initial={false}>
              {form.sizes.map(s => (
                <motion.div key={s.id} className="size-row"
                  initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginBottom: 10 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <input className="field-input" value={s.size} onChange={e => updateSize(s.id, 'size', e.target.value)} placeholder="S / M / L / XL..." style={{ flex: 1 }} />
                  <input className="field-input" type="number" min="0" value={s.additional_price} onChange={e => updateSize(s.id, 'additional_price', e.target.value)} placeholder="Harga tambahan..." style={{ flex: 1 }} />
                  <button type="button" className="icon-btn danger" onClick={() => removeSize(s.id)}><Trash2 size={15} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="modal-footer" style={{ margin: '0', padding: '16px 0 0', borderTop: '1.5px solid #f3f4f6' }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Tambah Produk'}
            </button>
          </div>
        </form>
      </ModalShell>
    );
  }

  // ─── ORDER STATUS META ─────────────────────────────────────────────────────────
  const ORDER_STATUSES = ['Pending', 'Paid', 'Processing', 'Shipped', 'Completed', 'Cancelled'];
  const STATUS_META = {
    Pending:    { color: '#ca8a04', bg: '#fefce8', label: 'Pending' },
    Paid:       { color: '#2563eb', bg: '#eff6ff', label: 'Dibayar' },
    Processing: { color: '#7c3aed', bg: '#f5f3ff', label: 'Diproses' },
    Shipped: { color: '#0284c7', bg: '#e0f2fe', label: 'Dikirim' },
    Completed:  { color: '#16a34a', bg: '#f0fdf4', label: 'Selesai' },
    Cancelled:  { color: '#dc2626', bg: '#fef2f2', label: 'Dibatalkan' },
  };

  function StatusBadge({ status }) {
    const m = STATUS_META[status] || { color: '#9AA0A6', bg: '#f5f5f5', label: status };
    return (
      <span style={{ background: m.bg, color: m.color, borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
        {m.label}
      </span>
    );
  }

  // ─── ORDER DETAIL MODAL ───────────────────────────────────────────────────────
  function OrderDetailModal({ open, order, onClose, onStatusChanged, toast }) {
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => { if (open && order) setStatus(order.status); }, [open, order]);
    if (!order) return null;

    async function handleUpdateStatus() {
      if (status === order.status) { onClose(); return; }
      setLoading(true);
      try {
      await apiFetch(`/orders/admin/orders/${order.id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
        toast(`Status pesanan diperbarui ke "${status}"!`);
        onStatusChanged(); onClose();
      } catch (err) { toast(err.message, 'error'); }
      finally { setLoading(false); }
    }

    const steps = ['Pending', 'Paid', 'Processing','Shipped', 'Completed'];
    const currentStep = steps.indexOf(order.status);
    const isCompleted = order.status === 'Completed';

    return (
      <ModalShell open={open} onClose={onClose} className="modal-card-lg">
        <div style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
          <div className="modal-header">
            <div className="modal-title-group">
              <div className="modal-icon-wrap blue"><Receipt size={18} /></div>
              <div>
                <h2 className="modal-title">Detail Pesanan</h2>
                <p style={{ fontSize: 12, color: '#2563eb', fontWeight: 700, marginTop: 1 }}>{order.invoice_number}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {isCompleted && (
                <button className="btn-outline-sm" onClick={() => printReceipt(order)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Printer size={13} /> Cetak Struk
                </button>
              )}
              <button className="icon-btn" onClick={onClose}><X size={18} /></button>
            </div>
          </div>
          <div style={{ overflowY: 'auto', flex: 1, padding: '20px 24px' }}>
            {order.status !== 'Cancelled' && (
              <div className="order-progress">
                {steps.map((s, i) => (
                  <div key={s} className="order-step-wrap">
                    <motion.div className={`order-step-dot ${i <= currentStep ? 'done' : ''} ${i === currentStep ? 'active' : ''}`}
                      initial={false} animate={i <= currentStep ? { scale: [0.9, 1.08, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
                      {i < currentStep ? <Check size={14} /> : <span>{i + 1}</span>}
                    </motion.div>
                    <p className={`order-step-label ${i === currentStep ? 'active' : ''}`}>{STATUS_META[s]?.label}</p>
                    {i < steps.length - 1 && <div className={`order-step-line ${i < currentStep ? 'done' : ''}`} />}
                  </div>
                ))}
              </div>
            )}
            <div className="order-info-grid">
              {[
                { label: 'Pelanggan', val: order.customer_name || order.user_name || '—' },
                { label: 'Tanggal', val: formatDate(order.created_at) },
                { label: 'Metode Bayar', val: order.payment_method || '—' },
                { label: 'Status Sekarang', val: <StatusBadge status={order.status} /> },
              ].map(({ label, val }) => (
                <div key={label} className="order-info-item">
                  <p className="order-info-label">{label}</p>
                  <p className="order-info-value">{val}</p>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 20 }}>
              <p className="field-label" style={{ marginBottom: 10 }}>Item Pesanan</p>
              <div className="order-items-list">
                {(order.items || []).map((item, i) => (
                  <div key={i} className="order-item-row">
                    {item.image
                      ? <img src={item.image} alt={item.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                      : <div style={{ width: 40, height: 40, borderRadius: 8, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#2563eb' }}><Coffee size={18} /></div>
                    }
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, fontSize: 13, color: '#111' }}>{item.product_name || item.name}</p>
                      {item.size && <p style={{ fontSize: 11, color: '#9AA0A6' }}>Ukuran: {item.size}</p>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: 12, color: '#9AA0A6' }}>x{item.quantity}</p>
                      <p style={{ fontWeight: 800, fontSize: 13, color: '#2563eb' }}>{formatPrice(item.subtotal)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="order-total-row">
              <span style={{ fontWeight: 700, color: '#374151' }}>Total Tagihan</span>
              <span style={{ fontWeight: 900, fontSize: 18, color: '#2563eb' }}>{formatPrice(order.total_price)}</span>
            </div>
            <div style={{ marginTop: 20 }}>
              <p className="field-label" style={{ marginBottom: 8 }}>Ubah Status Pesanan</p>
              <div className="status-btn-group">
                {ORDER_STATUSES.map(s => (
                  <motion.button key={s} whileTap={{ scale: 0.95 }}
                    className={`status-choice-btn ${status === s ? 'selected' : ''} status-choice-${s.toLowerCase()}`}
                    onClick={() => setStatus(s)}>
                    {STATUS_META[s]?.label}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn-ghost" onClick={onClose}>Tutup</button>
            <button className="btn-primary" onClick={handleUpdateStatus} disabled={loading || status === order.status}>
              {loading ? 'Menyimpan...' : 'Simpan Status'}
            </button>
          </div>
        </div>
      </ModalShell>
    );
  }

  // ─── PAGE FADE & MOTION ROW ────────────────────────────────────────────────────
  function PageFade({ children, keyName }) {
    return (
      <AnimatePresence mode="wait">
        <motion.div key={keyName}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}>
          {children}
        </motion.div>
      </AnimatePresence>
    );
  }

  function MotionRow({ index, children, ...props }) {
    return (
      <motion.tr initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index, 10) * 0.025, duration: 0.25 }} {...props}>
        {children}
      </motion.tr>
    );
  }

  // ─── CHAT STATUS CONFIG ────────────────────────────────────────────────────────
  const CHAT_STATUS_CONFIG = {
    Pending:    { label: 'Pending',    color: '#ca8a04', bg: '#fefce8', border: '#fde047', Icon: Clock        },
    Paid:       { label: 'Dibayar',    color: '#0369a1', bg: '#f0f9ff', border: '#7dd3fc', Icon: CreditCard   },
    Processing: { label: 'Diproses',   color: '#6d28d9', bg: '#f5f3ff', border: '#c4b5fd', Icon: Package      },
    Shipped:    { label: 'Diantar',    color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc', Icon: Truck        },
    Completed:  { label: 'Selesai',    color: '#0f766e', bg: '#f0fdfa', border: '#5eead4', Icon: CheckCircle2 },
    Cancelled:  { label: 'Dibatalkan', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5', Icon: AlertCircle  },
  };
  const ALL_CHAT_STATUSES = ['All', ...Object.keys(CHAT_STATUS_CONFIG)];

  // ─── CHAT WINDOW ──────────────────────────────────────────────────────────────
  function ChatWindow({ order, adminId, onNewMessage }) {
    const [messages, setMessages]     = useState([]);
    const [input, setInput]           = useState('');
    const [uploading, setUploading]   = useState(false);
    const [loadingChat, setLoadingChat] = useState(true);
    const endRef  = useRef(null);
    const fileRef = useRef(null);

    useEffect(() => {
      if (!order?.id) return;
      chatSocket.emit('join_room', order.id);

      const fetchHistory = async () => {
        try {
          setLoadingChat(true);
          const res = await apiFetch(`/chats/history/${order.id}`);
          if (res.success) setMessages(res.data);
        } catch (e) { console.error('Gagal muat riwayat chat:', e); }
        finally { setLoadingChat(false); }
      };
      fetchHistory();

      const handler = (msg) => {
        setMessages(prev => [...prev, msg]);
        onNewMessage?.(order.id, msg);
      };
      chatSocket.on('receive_message', handler);
      return () => chatSocket.off('receive_message', handler);
    }, [order?.id]);

    useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const send = (e) => {
      e.preventDefault();
      if (!input.trim()) return;
      chatSocket.emit('send_message', { orderId: order.id, senderId: adminId, message: input, messageType: 'text' });
      setInput('');
    };

    const handleFile = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      setUploading(true);
     const form = new FormData();
      form.append('chatmedia', file); // Kunci 'chatmedia' sudah sinkron dengan backend

      try {
        setUploading(true);
        const token = getToken();
        
        const res = await fetch(`${SOCK_URL}/api/chats/upload`, {
          method: 'POST', 
          headers: { 
            ...(token ? { Authorization: `Bearer ${token}` } : {}) 
            // CATATAN: 'Content-Type' sengaja dikosongkan agar browser otomatis 
            // menyusun boundary multipart/form-data dengan benar.
          }, 
          body: form,
        });

        const result = await res.json();

        // 1. Cek jika server mengembalikan error (seperti kode 400 atau 500)
        if (!res.ok) {
          alert(`Gagal upload: ${result.message}`);
          console.error('Error dari server:', result.message);
          return; // Hentikan proses jika gagal
        }

        // 2. Jika respons server sukses (status 200)
        if (result.success) {
          // Mengambil data url & tipe media sesuai dengan struktur chatControllers.js
          const mediaUrl = result.data.url;
          const mediaType = result.data.message_type;

          // 3. Pemicu socket disesuaikan menggunakan 'senderId' (bukan adminId) agar sinkron dengan backend
          chatSocket.emit('send_message', { 
            orderId: order.id, 
            senderId: adminId, // Mengirim data adminId ke dalam properti senderId
            message: mediaUrl, 
            messageType: mediaType 
          });
        }
      } catch (err) { 
        console.error('Upload gagal total:', err); 
        alert('Terjadi kesalahan koneksi saat mengunggah file.');
      } finally { 
        setUploading(false); 
      }
    };

    const sc = CHAT_STATUS_CONFIG[order?.status] || CHAT_STATUS_CONFIG.Pending;
    const StatusIcon = sc.Icon;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#fff' }}>
        {/* Header */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12, background: '#f8fafc', flexShrink: 0 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: sc.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <StatusIcon size={16} color="#fff" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontWeight: 800, fontSize: 14, color: '#1e293b', margin: 0 }}>
              Order <span style={{ fontFamily: 'monospace' }}>#{order.invoice_number || order.id}</span>
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
              <span style={{ borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700, color: sc.color, background: sc.bg, border: `1px solid ${sc.border}` }}>
                {sc.label}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#64748b' }}>
                <User size={10} /> {order.customer_name || order.user_name || 'Customer'}
              </span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12, background: '#f8fafc' }}>
          {loadingChat && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 12 }}>
              <div className="spinner" style={{ width: 28, height: 28 }} />
              <p style={{ color: '#64748b', fontSize: 13 }}>Memuat percakapan...</p>
            </div>
          )}
          {!loadingChat && messages.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, textAlign: 'center', padding: 40 }}>
              <MessageSquare size={36} color="#cbd5e1" />
              <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 10 }}>Belum ada pesan untuk pesanan ini</p>
            </div>
          )}
          {!loadingChat && messages.map((msg, i) => {
            const isMe    = msg.sender_id === adminId;
            const isAdmin = msg.sender_role === 'admin' || msg.sender_role === 'super_admin';
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                {!isMe && (
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: isAdmin ? '#7c3aed' : '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {isAdmin ? <ShieldCheck size={12} color="#fff" /> : <User size={12} color="#fff" />}
                  </div>
                )}
                <div style={{
                  maxWidth: '70%', padding: '10px 14px', borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 4,
                  ...(isMe ? { background: '#2563eb', borderBottomRightRadius: 4 } : { background: '#fff', border: '1px solid #e2e8f0', borderBottomLeftRadius: 4 }),
                }}>
                  {!isMe && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', marginBottom: 2 }}>
                      {msg.sender_name} · {isAdmin ? 'Admin' : 'Customer'}
                    </span>
                  )}
                  {msg.message_type === 'image'
                    ? <img src={msg.message} alt="img" style={{ maxWidth: '100%', borderRadius: 10, maxHeight: 200, objectFit: 'cover' }} />
                    : msg.message_type === 'video'
                    ? <video src={msg.message} controls style={{ maxWidth: '100%', borderRadius: 10, maxHeight: 200 }} />
                    : <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap', color: isMe ? '#fff' : '#1e293b' }}>{msg.message}</p>
                  }
                  <span style={{ fontSize: 9, alignSelf: 'flex-end', marginTop: 2, color: isMe ? 'rgba(255,255,255,0.55)' : '#94a3b8' }}>
                    {formatChatTime(msg.created_at)}
                  </span>
                </div>
                {isMe && (
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#4338ca', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShieldCheck size={12} color="#fff" />
                  </div>
                )}
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Footer */}
        <div style={{ padding: '10px 14px', borderTop: '1px solid #e2e8f0', background: '#fff', flexShrink: 0 }}>
          {uploading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: '#f0f9ff', borderRadius: 8, marginBottom: 8 }}>
              <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
              <span style={{ fontSize: 12, color: '#64748b' }}>Mengunggah media...</span>
            </div>
          )}
          <form onSubmit={send} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="file" ref={fileRef} onChange={handleFile} accept="image/*,video/*" style={{ display: 'none' }} />
            <button type="button" onClick={() => fileRef.current.click()} disabled={uploading}
              style={{ background: '#f1f5f9', border: 'none', color: '#475569', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
              <ImageIcon size={15} />
            </button>
            <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Balas pesan customer..."
              disabled={uploading}
              style={{ flex: 1, padding: '9px 14px', borderRadius: 20, border: '1.5px solid #e2e8f0', outline: 'none', fontSize: 13, color: '#1e293b', background: '#f8fafc' }}
            />
            <button type="submit" disabled={!input.trim() || uploading}
              style={{ background: '#2563eb', border: 'none', color: '#fff', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, opacity: (!input.trim() || uploading) ? 0.5 : 1 }}>
              <Send size={13} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── CHAT PAGE ─────────────────────────────────────────────────────────────────
  function ChatPage({ toast }) {
    const [orders, setOrders]               = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [search, setSearch]               = useState('');
    const [filterStatus, setFilterStatus]   = useState('All');
    const [unread, setUnread]               = useState({});
    const [adminId, setAdminId]             = useState(null);

    useEffect(() => {
      try {
        const raw = localStorage.getItem('user');
        if (raw) { const u = JSON.parse(raw); setAdminId(u.id); }
      } catch {}
    }, []);

    const fetchOrders = useCallback(async () => {
      try {
        setLoadingOrders(true);
        const res = await apiFetch(`/chats/history/${order.id}`);
        if (res.success) setOrders(res.data);
      } catch {
        try {
          const res2 = await apiFetch('/orders/admin/orders');
          setOrders(res2.data || []);
        } catch (e2) { toast(e2.message, 'error'); }
      } finally { setLoadingOrders(false); }
    }, [toast]);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    useEffect(() => {
      const handler = (msg) => {
        const oid = msg.order_id || msg.orderId;
        if (!oid || selectedOrder?.id === oid) return;
        setUnread(prev => ({ ...prev, [oid]: (prev[oid] || 0) + 1 }));
        setOrders(prev => prev.map(o => o.id === oid ? { ...o, last_message: msg.message, last_message_time: msg.created_at } : o));
      };
      chatSocket.on('receive_message', handler);
      return () => chatSocket.off('receive_message', handler);
    }, [selectedOrder]);

    const handleSelect = (order) => {
      setSelectedOrder(order);
      setUnread(prev => ({ ...prev, [order.id]: 0 }));
      chatSocket.emit('join_room', order.id);
    };

    const handleNewMessage = (orderId, msg) => {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, last_message: msg.message, last_message_time: msg.created_at } : o));
    };

    const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

    const visible = orders.filter(o => {
      const matchStatus = filterStatus === 'All' || o.status === filterStatus;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        (o.invoice_number || '').toLowerCase().includes(q) ||
        (o.customer_name || o.user_name || '').toLowerCase().includes(q) ||
        String(o.id).includes(q);
      return matchStatus && matchSearch;
    });

    return (
      <div style={{ display: 'flex', height: 'calc(100vh - 0px)', overflow: 'hidden' }}>
        {/* ── SIDEBAR KIRI ── */}
        <div style={{ width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column', borderRight: '1px solid #e2e8f0', background: '#fff', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ padding: '16px 16px 10px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
                <MessageSquare size={17} color="#2563eb" />
                Chat Pesanan
                {totalUnread > 0 && (
                  <span style={{ background: '#dc2626', color: '#fff', borderRadius: 999, padding: '1px 7px', fontSize: 11, fontWeight: 800 }}>
                    {totalUnread}
                  </span>
                )}
              </div>
              <button onClick={fetchOrders}
                style={{ background: '#f1f5f9', border: 'none', color: '#475569', width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <RefreshCcw size={13} />
              </button>
            </div>
            {/* Search */}
            <div style={{ position: 'relative' }}>
              <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input type="text" placeholder="Cari invoice atau nama..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '8px 10px 8px 30px', borderRadius: 10, border: '1.5px solid #e2e8f0', outline: 'none', fontSize: 12, color: '#0f172a', background: '#f8fafc', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div style={{ display: 'flex', gap: 4, padding: '8px 12px', overflowX: 'auto', flexShrink: 0, borderBottom: '1px solid #f1f5f9' }}>
            {ALL_CHAT_STATUSES.map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                style={{ padding: '4px 10px', borderRadius: 8, border: 'none', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s',
                  background: filterStatus === s ? '#2563eb' : 'transparent',
                  color:      filterStatus === s ? '#fff'    : '#64748b',
                }}>
                {s === 'All' ? 'Semua' : (CHAT_STATUS_CONFIG[s]?.label || s)}
              </button>
            ))}
          </div>

          {/* Order List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px 12px' }}>
            {loadingOrders ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 40, gap: 8 }}>
                <div className="spinner" style={{ width: 24, height: 24 }} />
                <p style={{ color: '#94a3b8', fontSize: 12 }}>Memuat...</p>
              </div>
            ) : visible.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 40, gap: 8, textAlign: 'center' }}>
                <MessageSquare size={28} color="#cbd5e1" />
                <p style={{ color: '#94a3b8', fontSize: 12 }}>
                  {search || filterStatus !== 'All' ? 'Tidak ada hasil' : 'Belum ada chat aktif'}
                </p>
              </div>
            ) : visible.map(order => {
              const sc = CHAT_STATUS_CONFIG[order.status] || CHAT_STATUS_CONFIG.Pending;
              const SIcon = sc.Icon;
              const isActive = selectedOrder?.id === order.id;
              const badge = unread[order.id] || 0;
              return (
                <button key={order.id} onClick={() => handleSelect(order)}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 10px', borderRadius: 12, border: `1.5px solid ${isActive ? '#bfdbfe' : '#f1f5f9'}`, cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.15s', background: isActive ? '#eff6ff' : '#fff', marginBottom: 4 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: sc.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <SIcon size={13} color="#fff" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                      <span style={{ fontWeight: 700, fontSize: 12, color: '#1e293b', fontFamily: 'monospace' }}>
                        #{order.invoice_number || order.id}
                      </span>
                      <span style={{ fontSize: 10, color: '#94a3b8' }}>{formatChatTime(order.last_message_time || order.updated_at)}</span>
                    </div>
                    <p style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 2 }}>
                      {order.customer_name || order.user_name || 'Customer'}
                    </p>
                    <p style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {order.last_message ? (order.last_message.length > 38 ? order.last_message.slice(0, 38) + '…' : order.last_message) : '—'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flexShrink: 0 }}>
                    <span style={{ borderRadius: 6, padding: '2px 7px', fontSize: 10, fontWeight: 700, color: sc.color, background: sc.bg, border: `1px solid ${sc.border}` }}>
                      {sc.label}
                    </span>
                    {badge > 0 && (
                      <span style={{ background: '#dc2626', color: '#fff', borderRadius: 999, padding: '1px 6px', fontSize: 10, fontWeight: 800 }}>
                        {badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── AREA CHAT KANAN ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {!selectedOrder ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: 40, textAlign: 'center', background: '#f8fafc' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <MessageSquare size={36} color="#94a3b8" />
              </div>
              <h3 style={{ fontWeight: 800, fontSize: 18, color: '#1e293b', marginBottom: 8 }}>Pilih Percakapan</h3>
              <p style={{ color: '#64748b', fontSize: 14, maxWidth: 320, lineHeight: 1.6 }}>
                Pilih pesanan di sebelah kiri untuk membaca dan membalas pesan dari customer atau kurir.
              </p>
              <div style={{ display: 'flex', gap: 20, marginTop: 32 }}>
                {[
                  { num: orders.length, label: 'Total Chat' },
                  { num: orders.filter(o => o.status === 'Shipped').length, label: 'Sedang Diantar' },
                  { num: totalUnread, label: 'Belum Dibaca', red: totalUnread > 0 },
                ].map(({ num, label, red }) => (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 14, padding: '16px 22px', gap: 4 }}>
                    <span style={{ fontWeight: 900, fontSize: 24, color: red ? '#dc2626' : '#2563eb' }}>{num}</span>
                    <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <ChatWindow order={selectedOrder} adminId={adminId} onNewMessage={handleNewMessage} />
          )}
        </div>
      </div>
    );
  }

  // ─── ORDER PAGE ────────────────────────────────────────────────────────────────
  function OrderPage({ toast }) {
    const [orders, setOrders]           = useState([]);
    const [loading, setLoading]         = useState(true);
    const [search, setSearch]           = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailOpen, setDetailOpen]   = useState(false);

    const load = useCallback(async () => {
      setLoading(true);
      try { const data = await apiFetch('/orders/admin/orders'); setOrders(data.data || []); }
      catch (e) { toast(e.message, 'error'); }
      finally { setLoading(false); }
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    const filtered = orders.filter(o => {
      const matchSearch = (o.invoice_number || '').toLowerCase().includes(search.toLowerCase()) ||
        (o.customer_name || o.user_name || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = !filterStatus || o.status === filterStatus;
      return matchSearch && matchStatus;
    });

    const statusCounts = ORDER_STATUSES.reduce((acc, s) => {
      acc[s] = orders.filter(o => o.status === s).length; return acc;
    }, {});

    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manajemen Pesanan</h1>
            <p className="page-sub">Pantau & perbarui status pesanan pelanggan</p>
          </div>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} className="btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={load}>
            <motion.span animate={loading ? { rotate: 360 } : { rotate: 0 }} transition={loading ? { repeat: Infinity, duration: 0.8, ease: 'linear' } : {}} style={{ display: 'flex' }}>
              <RefreshCw size={15} />
            </motion.span>
            Refresh
          </motion.button>
        </div>

        <div className="order-status-chips">
          <motion.button whileTap={{ scale: 0.95 }} className={`status-chip ${filterStatus === '' ? 'active' : ''}`} onClick={() => setFilterStatus('')}>
            Semua <span className="chip-count">{orders.length}</span>
          </motion.button>
          {ORDER_STATUSES.map(s => (
            <motion.button key={s} whileTap={{ scale: 0.95 }}
              className={`status-chip ${filterStatus === s ? 'active' : ''}`}
              onClick={() => setFilterStatus(filterStatus === s ? '' : s)}
              style={filterStatus === s ? { background: STATUS_META[s]?.bg, color: STATUS_META[s]?.color, borderColor: STATUS_META[s]?.color } : {}}>
              {STATUS_META[s]?.label} <span className="chip-count">{statusCounts[s]}</span>
            </motion.button>
          ))}
        </div>

        <div className="table-card">
          <div className="table-toolbar">
            <div className="search-box">
              <Search size={15} color="#9AA0A6" />
              <input placeholder="Cari invoice / nama pelanggan..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <span className="badge-count">{filtered.length} pesanan</span>
          </div>
          {loading ? <div className="table-loading"><div className="spinner" /></div>
            : filtered.length === 0 ? <div className="table-empty"><Package size={32} /><p>Belum ada pesanan</p></div>
            : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>#</th><th>No. Invoice</th><th>Pelanggan</th>
                      <th>Total</th><th>Metode Bayar</th><th>Tanggal</th><th>Status</th><th style={{ width: 80 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((o, i) => (
                      <MotionRow key={o.id} index={i} whileHover={{ backgroundColor: '#fafafa' }}>
                        <td className="cell-num">{i + 1}</td>
                        <td><span style={{ fontWeight: 700, color: '#2563eb', fontSize: 12, fontFamily: 'monospace' }}>{o.invoice_number}</span></td>
                        <td>
                          <div className="cell-name">
                            <div className="cell-avatar blue" style={{ fontSize: 11 }}>{(o.customer_name || o.user_name || '?')[0].toUpperCase()}</div>
                            <span className="fw-600">{o.customer_name || o.user_name || 'Pelanggan'}</span>
                          </div>
                        </td>
                        <td className="cell-price">{formatPrice(o.total_price)}</td>
                        <td className="cell-muted">{o.payment_method || '—'}</td>
                        <td className="cell-muted" style={{ fontSize: 11 }}>{formatDate(o.created_at)}</td>
                        <td><StatusBadge status={o.status} /></td>
                        <td>
                          <div className="cell-actions">
                            <button className="icon-btn edit" onClick={() => { setSelectedOrder(o); setDetailOpen(true); }} title="Lihat & Ubah Status">
                              <Eye size={15} />
                            </button>
                            {o.status === 'Completed' && (
                              <button className="icon-btn" onClick={() => printReceipt(o)} title="Cetak Struk" style={{ color: '#2563eb' }}>
                                <Printer size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </MotionRow>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
        <OrderDetailModal open={detailOpen} order={selectedOrder} onClose={() => setDetailOpen(false)} onStatusChanged={load} toast={toast} />
      </div>
    );
  }

  // ─── CATEGORY PAGE ─────────────────────────────────────────────────────────────
  function CategoryPage({ toast }) {
    const [items, setItems]           = useState([]);
    const [loading, setLoading]       = useState(true);
    const [search, setSearch]         = useState('');
    const [modalOpen, setModalOpen]   = useState(false);
    const [modalMode, setModalMode]   = useState('add');
    const [editTarget, setEditTarget] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting]     = useState(false);

    const load = useCallback(async () => {
      setLoading(true);
      try { const data = await apiFetch('/categories'); setItems(data.data || []); }
      catch (e) { toast(e.message, 'error'); }
      finally { setLoading(false); }
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    async function handleDelete() {
      setDeleting(true);
      try {
        await apiFetch(`/categories/${deleteTarget.id}`, { method: 'DELETE' });
        toast('Kategori berhasil dihapus!'); setDeleteTarget(null); load();
      } catch (e) { toast(e.message, 'error'); }
      finally { setDeleting(false); }
    }

    const filtered = items.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manajemen Kategori</h1>
            <p className="page-sub">Kelola kategori menu restoran kamu</p>
          </div>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} className="btn-primary"
            onClick={() => { setModalMode('add'); setEditTarget(null); setModalOpen(true); }}>
            <Plus size={15} /> Tambah Kategori
          </motion.button>
        </div>
        <div className="table-card">
          <div className="table-toolbar">
            <div className="search-box">
              <Search size={15} color="#9AA0A6" />
              <input placeholder="Cari kategori..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <span className="badge-count">{filtered.length} kategori</span>
          </div>
          {loading ? <div className="table-loading"><div className="spinner" /></div>
            : filtered.length === 0 ? <div className="table-empty"><FolderOpen size={32} /><p>Belum ada kategori</p></div>
            : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th style={{ width: 50 }}>#</th><th>Nama Kategori</th><th>Deskripsi</th><th style={{ width: 120 }}>Aksi</th></tr></thead>
                  <tbody>
                    {filtered.map((c, i) => (
                      <MotionRow key={c.id} index={i} whileHover={{ backgroundColor: '#fafafa' }}>
                        <td className="cell-num">{i + 1}</td>
                        <td>
                          <div className="cell-name">
                            <div className="cell-avatar blue">{c.name[0]}</div>
                            <span className="fw-600">{c.name}</span>
                          </div>
                        </td>
                        <td className="cell-muted">{c.description || '—'}</td>
                        <td>
                          <div className="cell-actions">
                            <button className="icon-btn edit" onClick={() => { setModalMode('edit'); setEditTarget(c); setModalOpen(true); }}><Pencil size={15} /></button>
                            <button className="icon-btn danger" onClick={() => setDeleteTarget(c)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </MotionRow>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
        <CategoryModal open={modalOpen} mode={modalMode} initial={editTarget} onClose={() => setModalOpen(false)} onSaved={load} toast={toast} />
        <ConfirmDialog open={!!deleteTarget} title="Hapus Kategori"
          message={`Yakin ingin menghapus kategori "${deleteTarget?.name}"? Pastikan tidak ada produk yang terhubung.`}
          onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
      </div>
    );
  }

  // ─── PRODUCT PAGE ──────────────────────────────────────────────────────────────
  function ProductPage({ toast }) {
    const [items, setItems]               = useState([]);
    const [categories, setCategories]     = useState([]);
    const [loading, setLoading]           = useState(true);
    const [search, setSearch]             = useState('');
    const [filterCat, setFilterCat]       = useState('');
    const [modalOpen, setModalOpen]       = useState(false);
    const [modalMode, setModalMode]       = useState('add');
    const [editTarget, setEditTarget]     = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting]         = useState(false);

    const load = useCallback(async () => {
      setLoading(true);
      try {
        const [prod, cat] = await Promise.all([apiFetch('/products'), apiFetch('/categories')]);
        setItems(prod.data || []); setCategories(cat.data || []);
      } catch (e) { toast(e.message, 'error'); }
      finally { setLoading(false); }
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    async function handleDelete() {
      setDeleting(true);
      try {
        await apiFetch(`/admin/products/${deleteTarget.id}`, { method: 'DELETE' });
        toast('Produk berhasil dihapus!'); setDeleteTarget(null); load();
      } catch (e) { toast(e.message, 'error'); }
      finally { setDeleting(false); }
    }

    const filtered = items.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = !filterCat || p.category === filterCat;
      return matchSearch && matchCat;
    });

    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Manajemen Produk</h1>
            <p className="page-sub">Kelola seluruh menu dan varian produk</p>
          </div>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} className="btn-primary"
            onClick={() => { setModalMode('add'); setEditTarget(null); setModalOpen(true); }}>
            <Plus size={15} /> Tambah Produk
          </motion.button>
        </div>
        <div className="table-card">
          <div className="table-toolbar">
            <div className="search-box">
              <Search size={15} color="#9AA0A6" />
              <input placeholder="Cari produk..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="select-wrap sm">
              <select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="field-input sm">
                <option value="">Semua Kategori</option>
                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <ChevronDown size={16} />
            </div>
            <span className="badge-count">{filtered.length} produk</span>
          </div>
          {loading ? <div className="table-loading"><div className="spinner" /></div>
            : filtered.length === 0 ? <div className="table-empty"><Package size={32} /><p>Belum ada produk</p></div>
            : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 50 }}>#</th><th>Produk</th><th>Kategori</th>
                      <th>Harga Dasar</th><th>Stok</th><th>Varian</th><th style={{ width: 120 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p, i) => (
                      <MotionRow key={p.id} index={i} whileHover={{ backgroundColor: '#fafafa' }}>
                        <td className="cell-num">{i + 1}</td>
                        <td>
                          <div className="cell-product">
                            {p.image ? <img src={p.image} alt={p.name} className="product-thumb" /> : <div className="product-thumb-fallback"><Coffee size={16} /></div>}
                            <div>
                              <p className="fw-600">{p.name}</p>
                              {p.is_popular && <span className="tag-popular"><Star size={10} fill="#ca8a04" stroke="#ca8a04" /> Populer</span>}
                            </div>
                          </div>
                        </td>
                        <td>{p.category ? <span className="badge-cat">{p.category}</span> : <span className="cell-muted">—</span>}</td>
                        <td className="cell-price">{formatPrice(p.base_price)}</td>
                        <td>
                          <span className={`badge-stock ${p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : 'ok'}`}>
                            {p.stock === 0 ? 'Habis' : p.stock}
                          </span>
                        </td>
                        <td className="cell-muted">{p.sizes?.length > 0 ? p.sizes.map(s => s.size).join(', ') : '—'}</td>
                        <td>
                          <div className="cell-actions">
                            <button className="icon-btn edit" onClick={() => { setModalMode('edit'); setEditTarget(p); setModalOpen(true); }}><Pencil size={15} /></button>
                            <button className="icon-btn danger" onClick={() => setDeleteTarget(p)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </MotionRow>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
        <ProductModal open={modalOpen} mode={modalMode} initial={editTarget} categories={categories} onClose={() => setModalOpen(false)} onSaved={load} toast={toast} />
        <ConfirmDialog open={!!deleteTarget} title="Hapus Produk"
          message={`Yakin ingin menghapus produk "${deleteTarget?.name}"?`}
          onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
      </div>
    );
  }

  // ─── OVERVIEW PAGE ─────────────────────────────────────────────────────────────
  function OverviewPage({ toast }) {
    const [stats, setStats]         = useState(null);
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading]     = useState(true);
    const [chartRange, setChartRange] = useState(7);

    useEffect(() => {
      async function load() {
        try {
          const [prod, cat, ord] = await Promise.all([apiFetch('/products'), apiFetch('/categories'), apiFetch('/orders/admin/orders')]);
          const products = prod.data || [];
          const orders   = ord.data  || [];
          const completedOrders = orders.filter(o => o.status === 'Completed');
          const totalRevenue    = completedOrders.reduce((sum, o) => sum + Number(o.total_price), 0);
          const revenueMap = {};
          completedOrders.forEach(o => {
            const day = o.created_at?.slice(0, 10);
            if (day) revenueMap[day] = (revenueMap[day] || 0) + Number(o.total_price);
          });
          const days = [];
          for (let i = 29; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const key = d.toISOString().slice(0, 10);
            days.push({ date: key, revenue: revenueMap[key] || 0 });
          }
          setChartData(days);
          setStats({
            totalProducts: products.length, totalCategories: (cat.data || []).length,
            outOfStock: products.filter(p => p.stock === 0).length,
            pendingOrders: orders.filter(o => o.status === 'Pending').length,
            totalOrders: orders.length, completedOrders: completedOrders.length,
            totalRevenue, recentOrders: orders.slice(0, 5),
          });
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
      }
      load();
    }, [toast]);

    if (loading || !stats) return <div className="page-content"><div className="table-loading"><div className="spinner" /></div></div>;

    const displayChart = chartData.slice(chartRange === 7 ? -7 : -30);
    const statCards = [
      { label: 'Total Pendapatan', value: formatPrice(stats.totalRevenue), icon: <DollarSign size={20} />, color: 'green', sub: 'dari pesanan selesai' },
      { label: 'Total Pesanan',    value: stats.totalOrders,               icon: <Package size={20} />,    color: 'blue',  sub: `${stats.completedOrders} selesai` },
      { label: 'Pesanan Pending',  value: stats.pendingOrders,             icon: <AlertTriangle size={20} />, color: 'yellow', sub: 'menunggu diproses' },
      { label: 'Stok Habis',       value: stats.outOfStock,                icon: <ShoppingBag size={20} />, color: 'red',   sub: 'perlu restock' },
    ];

    return (
      <div className="page-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-sub">Ringkasan data & pendapatan restoran kamu</p>
          </div>
        </div>
        <div className="stat-grid">
          {statCards.map((s, i) => (
            <motion.div key={s.label} className={`stat-card stat-${s.color}`}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: 'easeOut' }}
              whileHover={{ y: -3, boxShadow: '0 12px 28px rgba(37,99,235,0.12)' }}>
              <div className="stat-icon-wrap">{s.icon}</div>
              <div className="stat-body">
                <p className="stat-value" style={{ fontSize: s.color === 'green' ? 20 : 28 }}>{s.value}</p>
                <p className="stat-label">{s.label}</p>
                <p className="stat-sub">{s.sub}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="table-card" style={{ padding: '20px 24px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h2 className="section-title">Grafik Pendapatan</h2>
              <p style={{ fontSize: 12, color: '#9AA0A6', marginTop: 2 }}>
                Total dari pesanan berstatus <span style={{ color: '#16a34a', fontWeight: 700 }}>Selesai</span>
              </p>
            </div>
            <div className="chart-range-btns">
              <button className={`range-btn ${chartRange === 7 ? 'active' : ''}`} onClick={() => setChartRange(7)}>7 Hari</button>
              <button className={`range-btn ${chartRange === 30 ? 'active' : ''}`} onClick={() => setChartRange(30)}>30 Hari</button>
            </div>
          </div>
          <RevenueChart data={displayChart} />
        </div>
        <div className="table-card">
          <div className="table-toolbar" style={{ marginBottom: 0 }}>
            <h2 className="section-title">Pesanan Terbaru</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Pelanggan</th><th>Total</th><th>Status</th><th>Waktu</th></tr></thead>
              <tbody>
                {stats.recentOrders.map((o, i) => (
                  <MotionRow key={`${o.id}-${i}`} index={i} whileHover={{ backgroundColor: '#fafafa' }}>
                    <td><span style={{ fontWeight: 700, color: '#2563eb', fontSize: 12, fontFamily: 'monospace' }}>{o.invoice_number}</span></td>
                    <td className="fw-600">{o.customer_name || o.user_name || '—'}</td>
                    <td className="cell-price">{formatPrice(o.total_price)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="cell-muted" style={{ fontSize: 11 }}>{formatDate(o.created_at)}</td>
                  </MotionRow>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ─── SIDEBAR ──────────────────────────────────────────────────────────────────
  const NAV = [
    { key: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'orders',   label: 'Pesanan',   Icon: Package },
    { key: 'chat',     label: 'Chat',      Icon: MessageSquare },
    { key: 'category', label: 'Kategori',  Icon: FolderTree },
    { key: 'product',  label: 'Produk',    Icon: ShoppingBag },
  ];

  function Sidebar({ active, setActive, collapsed, setCollapsed, unreadChat = 0 }) {
    return (
      <motion.aside className="sidebar"
        animate={{ width: collapsed ? 68 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}>
        <div className="sidebar-brand">
          <div className="brand-logo">🍔</div>
          {!collapsed && (
            <div className="brand-text">
              <span className="brand-name">Foodzzy</span>
              <span className="brand-tagline">Admin Panel</span>
            </div>
          )}
          <button className="sidebar-toggle" onClick={() => setCollapsed(c => !c)}>
            <Menu size={18} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(({ key, label, Icon }) => {
            const isActive = active === key;
            return (
              <motion.button key={key}
                whileHover={{ x: isActive ? 0 : 2 }} whileTap={{ scale: 0.97 }}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActive(key)}
                title={collapsed ? label : undefined}>
                <span className="nav-icon"><Icon size={18} /></span>
                {!collapsed && <span className="nav-label">{label}</span>}
                {/* Badge unread hanya untuk Chat */}
                {key === 'chat' && unreadChat > 0 && (
                  <span style={{ marginLeft: 'auto', background: '#dc2626', color: '#fff', borderRadius: 999, padding: '1px 6px', fontSize: 10, fontWeight: 800, lineHeight: 1.4 }}>
                    {unreadChat}
                  </span>
                )}
                {isActive && <motion.span layoutId="navIndicator" className="nav-indicator" />}
              </motion.button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item" onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }} title={collapsed ? 'Keluar' : undefined}>
            <span className="nav-icon"><LogOut size={18} /></span>
            {!collapsed && <span className="nav-label">Keluar</span>}
          </button>
        </div>
      </motion.aside>
    );
  }

  // ─── ROOT ──────────────────────────────────────────────────────────────────────
  export default function AdminDashboard() {
    const [page, setPage]           = useState('overview');
    const [collapsed, setCollapsed] = useState(false);
    const [unreadChat, setUnreadChat] = useState(0);
    const { toasts, show: toast }   = useToast();

    // Global socket listener untuk badge unread di sidebar
    useEffect(() => {
      const handler = (msg) => {
        if (page !== 'chat') {
          setUnreadChat(prev => prev + 1);
        }
      };
      chatSocket.on('receive_message', handler);
      return () => chatSocket.off('receive_message', handler);
    }, [page]);

    // Reset unread saat masuk ke halaman chat
    useEffect(() => {
      if (page === 'chat') setUnreadChat(0);
    }, [page]);

    // Chat page butuh full height tanpa padding
    const isChatPage = page === 'chat';

    const pages = {
      overview: <OverviewPage toast={toast} />,
      orders:   <OrderPage toast={toast} />,
      chat:     <ChatPage toast={toast} />,
      category: <CategoryPage toast={toast} />,
      product:  <ProductPage toast={toast} />,
    };

    return (
      <>
        <style>{CSS}</style>
        <div className="admin-root">
          <Sidebar active={page} setActive={setPage} collapsed={collapsed} setCollapsed={setCollapsed} unreadChat={unreadChat} />
          <div className={`admin-body ${collapsed ? 'collapsed' : ''} ${isChatPage ? 'chat-mode' : ''}`}>
            <PageFade keyName={page}>{pages[page]}</PageFade>
          </div>
        </div>
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  // ─── STYLES ───────────────────────────────────────────────────────────────────
  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }
    body { font-family:'Inter', -apple-system, sans-serif; background:#F5F7FA; color:#0f172a; -webkit-font-smoothing:antialiased; }
    button { cursor:pointer; border:none; background:none; font-family:inherit; }
    input, select, textarea { font-family:inherit; }

    .admin-root { display:flex; min-height:100vh; }
    .admin-body { flex:1; margin-left:240px; min-height:100vh; transition:margin-left 0.25s ease; background:#F5F7FA; }
    .admin-body.collapsed { margin-left:68px; }
    /* Chat page: full height, no scroll padding */
    .admin-body.chat-mode { display:flex; flex-direction:column; height:100vh; overflow:hidden; }
    .admin-body.chat-mode > div { flex:1; overflow:hidden; }

    .sidebar { position:fixed; left:0; top:0; bottom:0; width:240px; z-index:50; background:#ffffff; border-right:1px solid #e2e8f0; display:flex; flex-direction:column; overflow:hidden; }
    .sidebar-brand { display:flex; align-items:center; gap:10px; padding:18px 16px; border-bottom:1px solid #e2e8f0; min-height:68px; }
    .brand-logo { width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#2563eb,#60a5fa); display:flex; align-items:center; justify-content:center; font-size:18px; flex-shrink:0; }
    .brand-text { flex:1; overflow:hidden; }
    .brand-name { display:block; font-size:15px; font-weight:800; color:#0f172a; white-space:nowrap; }
    .brand-tagline { display:block; font-size:10px; color:#2563eb; text-transform:uppercase; letter-spacing:0.8px; font-weight:600; }
    .sidebar-toggle { flex-shrink:0; width:28px; height:28px; border-radius:8px; color:#94a3b8; display:flex; align-items:center; justify-content:center; transition:all 0.15s; margin-left:auto; }
    .sidebar-toggle:hover { background:#eff6ff; color:#2563eb; }
    .sidebar-nav { flex:1; padding:12px 10px; display:flex; flex-direction:column; gap:2px; overflow:hidden; }
    .sidebar-footer { padding:12px 10px; border-top:1px solid #e2e8f0; }
    .nav-item { position:relative; display:flex; align-items:center; gap:12px; padding:10px 10px; border-radius:10px; width:100%; color:#64748b; font-size:14px; font-weight:600; transition:all 0.15s; white-space:nowrap; overflow:hidden; }
    .nav-item:hover { background:#f1f5f9; color:#0f172a; }
    .nav-item.active { background:#eff6ff; color:#2563eb; }
    .nav-icon { flex-shrink:0; display:flex; width:20px; justify-content:center; }
    .nav-label { overflow:hidden; text-overflow:ellipsis; }
    .nav-indicator { position:absolute; left:0; top:50%; transform:translateY(-50%); width:3px; height:20px; border-radius:0 2px 2px 0; background:#2563eb; }

    .page-content { padding:28px 32px; max-width:1200px; }
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; margin-bottom:28px; }
    .page-title { font-size:24px; font-weight:900; color:#0f172a; letter-spacing:-0.4px; }
    .page-sub { font-size:13px; color:#94a3b8; margin-top:3px; font-weight:500; }

    .stat-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:24px; }
    .stat-card { background:#FFFFFF; border-radius:16px; padding:20px; border:1.5px solid #e2e8f0; display:flex; gap:14px; align-items:flex-start; }
    .stat-icon-wrap { width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .stat-blue   .stat-icon-wrap { background:#eff6ff; color:#2563eb; }
    .stat-red    .stat-icon-wrap { background:#fef2f2; color:#ef4444; }
    .stat-yellow .stat-icon-wrap { background:#fefce8; color:#eab308; }
    .stat-green  .stat-icon-wrap { background:#f0fdf4; color:#16a34a; }
    .stat-body { flex:1; min-width:0; }
    .stat-value { font-size:28px; font-weight:900; color:#0f172a; line-height:1; }
    .stat-label { font-size:13px; font-weight:700; color:#374151; margin-top:4px; }
    .stat-sub   { font-size:11px; color:#94a3b8; margin-top:2px; }

    .chart-range-btns { display:flex; gap:4px; background:#f1f5f9; border-radius:8px; padding:3px; }
    .range-btn { padding:5px 14px; border-radius:6px; font-size:12px; font-weight:700; color:#94a3b8; transition:all 0.15s; }
    .range-btn.active { background:#fff; color:#2563eb; box-shadow:0 1px 4px rgba(37,99,235,0.15); }

    .table-card { background:#FFFFFF; border-radius:16px; border:1.5px solid #e2e8f0; overflow:hidden; margin-bottom:24px; }
    .table-toolbar { display:flex; align-items:center; gap:12px; padding:16px 20px; border-bottom:1px solid #e2e8f0; flex-wrap:wrap; }
    .search-box { display:flex; align-items:center; gap:8px; background:#f8fafc; border-radius:10px; padding:0 12px; height:38px; color:#94a3b8; flex:1; max-width:300px; border:1.5px solid transparent; transition:border-color 0.15s; }
    .search-box:focus-within { border-color:#2563eb; background:#fff; }
    .search-box input { flex:1; border:none; background:none; outline:none; font-size:13px; color:#0f172a; }
    .search-box input::placeholder { color:#94a3b8; }
    .badge-count { font-size:12px; font-weight:700; color:#94a3b8; background:#f1f5f9; border-radius:999px; padding:4px 12px; margin-left:auto; }
    .section-title { font-size:16px; font-weight:800; color:#0f172a; }
    .table-wrap { overflow-x:auto; }
    .data-table { width:100%; border-collapse:collapse; font-size:13px; }
    .data-table thead th { text-align:left; padding:11px 16px; font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.6px; background:#f8fafc; border-bottom:1px solid #e2e8f0; }
    .data-table tbody tr { border-bottom:1px solid #f1f5f9; transition:background 0.1s; }
    .data-table tbody tr:last-child { border-bottom:none; }
    .data-table td { padding:13px 16px; vertical-align:middle; }
    .cell-num { color:#94a3b8; font-weight:600; font-size:12px; }
    .cell-muted { color:#94a3b8; font-size:12px; }
    .cell-price { font-weight:800; color:#2563eb; font-size:13px; }
    .fw-600 { font-weight:700; color:#0f172a; }
    .cell-name { display:flex; align-items:center; gap:10px; }
    .cell-avatar { width:32px; height:32px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; color:#fff; flex-shrink:0; }
    .cell-avatar.blue { background:linear-gradient(135deg,#2563eb,#60a5fa); }
    .cell-product { display:flex; align-items:center; gap:10px; }
    .product-thumb { width:36px; height:36px; border-radius:8px; object-fit:cover; flex-shrink:0; border:1px solid #e2e8f0; }
    .product-thumb-fallback { width:36px; height:36px; border-radius:8px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .cell-actions { display:flex; gap:6px; }
    .table-loading { display:flex; align-items:center; justify-content:center; padding:48px; }
    .table-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; padding:56px; color:#94a3b8; }
    .table-empty p { font-size:14px; font-weight:600; }
    .badge-cat { background:#eff6ff; color:#2563eb; border-radius:6px; padding:3px 9px; font-size:11px; font-weight:700; }
    .badge-stock { border-radius:6px; padding:3px 9px; font-size:11px; font-weight:700; }
    .badge-stock.ok  { background:#f0fdf4; color:#16a34a; }
    .badge-stock.low { background:#fefce8; color:#ca8a04; }
    .badge-stock.out { background:#fef2f2; color:#dc2626; }
    .tag-popular { display:inline-flex; align-items:center; gap:3px; font-size:10px; background:#fefce8; color:#ca8a04; border-radius:4px; padding:1px 6px; font-weight:700; margin-top:2px; }

    .order-status-chips { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:20px; }
    .status-chip { display:inline-flex; align-items:center; gap:6px; padding:7px 14px; border-radius:999px; font-size:12px; font-weight:700; border:1.5px solid #e2e8f0; color:#374151; background:#fff; transition:all 0.15s; }
    .status-chip:hover { border-color:#2563eb; color:#2563eb; }
    .status-chip.active { background:#2563eb; color:#fff; border-color:#2563eb; }
    .chip-count { background:rgba(0,0,0,0.08); border-radius:999px; padding:1px 7px; font-size:10px; }
    .status-chip.active .chip-count { background:rgba(255,255,255,0.25); }

    .order-progress { display:flex; align-items:flex-start; justify-content:center; gap:0; margin-bottom:24px; padding:20px; background:#f8fafc; border-radius:12px; border:1.5px solid #e2e8f0; position:relative; }
    .order-step-wrap { display:flex; flex-direction:column; align-items:center; gap:6px; position:relative; flex:1; }
    .order-step-dot { width:32px; height:32px; border-radius:50%; border:2px solid #e2e8f0; background:#fff; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; color:#94a3b8; position:relative; z-index:2; transition:all 0.2s; }
    .order-step-dot.done { background:#2563eb; border-color:#2563eb; color:#fff; }
    .order-step-dot.active { background:#fff; border-color:#2563eb; color:#2563eb; box-shadow:0 0 0 4px rgba(37,99,235,0.15); }
    .order-step-label { font-size:10px; font-weight:700; color:#94a3b8; text-align:center; }
    .order-step-label.active { color:#2563eb; }
    .order-step-line { position:absolute; top:15px; left:calc(50% + 16px); right:calc(-50% + 16px); height:2px; background:#e2e8f0; z-index:1; }
    .order-step-line.done { background:#2563eb; }
    .order-info-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:20px; }
    .order-info-item { background:#f8fafc; border-radius:10px; padding:12px 14px; border:1px solid #e2e8f0; }
    .order-info-label { font-size:10px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px; }
    .order-info-value { font-size:13px; font-weight:700; color:#0f172a; }
    .order-items-list { border:1.5px solid #e2e8f0; border-radius:12px; overflow:hidden; }
    .order-item-row { display:flex; align-items:center; gap:12px; padding:12px 14px; border-bottom:1px solid #f1f5f9; }
    .order-item-row:last-child { border-bottom:none; }
    .order-total-row { display:flex; align-items:center; justify-content:space-between; padding:16px; background:#eff6ff; border-radius:12px; border:1.5px solid #bfdbfe; }
    .status-btn-group { display:flex; gap:8px; flex-wrap:wrap; }
    .status-choice-btn { padding:8px 16px; border-radius:8px; font-size:12px; font-weight:700; border:1.5px solid #e2e8f0; color:#374151; transition:all 0.15s; }
    .status-choice-btn:hover { border-color:#94a3b8; }
    .status-choice-btn.selected.status-choice-pending    { background:#fefce8; color:#ca8a04; border-color:#ca8a04; }
    .status-choice-btn.selected.status-choice-paid       { background:#eff6ff; color:#2563eb; border-color:#2563eb; }
    .status-choice-btn.selected.status-choice-processing { background:#f5f3ff; color:#7c3aed; border-color:#7c3aed; }
    .status-choice-btn.selected.status-choice-completed  { background:#f0fdf4; color:#16a34a; border-color:#16a34a; }
    .status-choice-btn.selected.status-choice-cancelled  { background:#fef2f2; color:#dc2626; border-color:#dc2626; }
    .status-choice-btn.selected.status-choice-shipped    { background:#e0f2fe; color:#0284c7; border-color:#0284c7; 
}
    .btn-primary { display:inline-flex; align-items:center; gap:7px; padding:10px 20px; border-radius:10px; background:#2563eb; color:#fff; font-size:13px; font-weight:700; transition:all 0.15s; white-space:nowrap; box-shadow:0 2px 12px rgba(37,99,235,0.3); }
    .btn-primary:hover { background:#1d4ed8; }
    .btn-primary:disabled { background:#e2e8f0; color:#94a3b8; box-shadow:none; cursor:not-allowed; }
    .btn-ghost { padding:10px 20px; border-radius:10px; border:1.5px solid #e2e8f0; color:#374151; font-size:13px; font-weight:600; transition:all 0.15s; }
    .btn-ghost:hover { background:#f8fafc; border-color:#cbd5e1; }
    .btn-ghost:disabled { opacity:0.5; cursor:not-allowed; }
    .btn-danger { padding:10px 20px; border-radius:10px; background:#ef4444; color:#fff; font-size:13px; font-weight:700; transition:all 0.15s; }
    .btn-danger:hover { background:#dc2626; }
    .btn-danger:disabled { opacity:0.5; cursor:not-allowed; }
    .btn-outline-sm { display:inline-flex; align-items:center; gap:5px; padding:6px 13px; border-radius:8px; font-size:12px; font-weight:700; border:1.5px solid #2563eb; color:#2563eb; transition:all 0.15s; }
    .btn-outline-sm:hover { background:#eff6ff; }
    .icon-btn { width:32px; height:32px; border-radius:8px; display:flex; align-items:center; justify-content:center; color:#94a3b8; transition:all 0.15s; }
    .icon-btn:hover { background:#f1f5f9; color:#374151; }
    .icon-btn.edit:hover { background:#eff6ff; color:#2563eb; }
    .icon-btn.danger:hover { background:#fef2f2; color:#ef4444; }

    .modal-overlay { position:fixed; inset:0; z-index:200; background:rgba(15,23,42,0.45); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:24px; }
    .modal-card { background:#FFFFFF; border-radius:20px; width:100%; max-width:480px; max-height:90vh; box-shadow:0 24px 64px rgba(15,23,42,0.18); overflow:hidden; }
    .modal-card-lg { max-width:680px; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:20px 24px; border-bottom:1px solid #f1f5f9; }
    .modal-title-group { display:flex; align-items:center; gap:10px; }
    .modal-icon-wrap { width:36px; height:36px; border-radius:10px; display:flex; align-items:center; justify-content:center; }
    .modal-icon-wrap.blue { background:#eff6ff; color:#2563eb; }
    .modal-title { font-size:17px; font-weight:800; color:#0f172a; }
    .modal-footer { display:flex; align-items:center; justify-content:flex-end; gap:10px; padding:16px 24px; border-top:1px solid #f1f5f9; flex-shrink:0; }
    .modal-card form > .field-group,
    .modal-card form > .form-grid-2,
    .modal-card form > .sizes-section { padding:0 24px; }
    .modal-card form > .field-group:first-of-type,
    .modal-card form > .form-grid-2:first-child { margin-top:20px; }

    .field-group { margin-bottom:16px; }
    .field-label { display:block; font-size:12px; font-weight:700; color:#374151; margin-bottom:7px; text-transform:uppercase; letter-spacing:0.5px; }
    .required { color:#2563eb; }
    .field-input { width:100%; padding:10px 14px; border-radius:10px; border:1.5px solid #e2e8f0; font-size:13px; color:#0f172a; background:#FFFFFF; outline:none; transition:border-color 0.15s, box-shadow 0.15s; appearance:none; -webkit-appearance:none; }
    .field-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,0.1); }
    .field-input::placeholder { color:#94a3b8; }
    .field-textarea { resize:vertical; min-height:80px; }
    .field-select { padding-right:36px; cursor:pointer; }
    .field-input.sm { height:38px; padding:0 12px; font-size:13px; }
    .select-wrap { position:relative; }
    .select-wrap > svg { position:absolute; right:12px; top:50%; transform:translateY(-50%); color:#94a3b8; pointer-events:none; }
    .form-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    .toggle { width:40px; height:22px; border-radius:999px; background:#e2e8f0; position:relative; cursor:pointer; transition:background 0.2s; flex-shrink:0; }
    .toggle.on { background:#2563eb; }
    .toggle-knob { position:absolute; top:3px; left:3px; width:16px; height:16px; border-radius:50%; background:#fff; transition:transform 0.2s; box-shadow:0 1px 4px rgba(0,0,0,0.2); }
    .toggle.on .toggle-knob { transform:translateX(18px); }
    .sizes-section { background:#f8fafc; border-radius:12px; padding:16px; border:1.5px solid #e2e8f0; margin-bottom:16px; }
    .sizes-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
    .sizes-empty { text-align:center; color:#94a3b8; font-size:12px; padding:12px 0; }
    .size-row { display:flex; align-items:center; gap:10px; overflow:hidden; }

    .confirm-box { background:#fff; border-radius:20px; padding:32px 28px; max-width:380px; width:100%; text-align:center; box-shadow:0 24px 64px rgba(15,23,42,0.18); }
    .confirm-icon-wrap { width:52px; height:52px; border-radius:50%; background:#fef2f2; color:#ef4444; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; }
    .confirm-title { font-size:18px; font-weight:800; color:#0f172a; margin-bottom:8px; }
    .confirm-msg { font-size:13px; color:#64748b; line-height:1.6; margin-bottom:24px; }
    .confirm-actions { display:flex; gap:10px; justify-content:center; }

    .toast-item { display:flex; align-items:center; gap:9px; padding:12px 18px; border-radius:12px; font-size:13px; font-weight:600; box-shadow:0 12px 30px rgba(37,99,235,0.12); }
    .toast-success { background:#fff; color:#0f172a; border-left:4px solid #2563eb; }
    .toast-error { background:#fff; color:#0f172a; border-left:4px solid #ef4444; }
    .toast-success svg { color:#2563eb; }
    .toast-error svg { color:#ef4444; }

    .spinner { width:36px; height:36px; border-radius:50%; border:3px solid #e2e8f0; border-top-color:#2563eb; animation:spin 0.8s linear infinite; }
    @keyframes spin { to{transform:rotate(360deg)} }

    /* Scrollbar */
    ::-webkit-scrollbar { width:4px; }
    ::-webkit-scrollbar-track { background:transparent; }
    ::-webkit-scrollbar-thumb { background:#e2e8f0; border-radius:4px; }
    ::-webkit-scrollbar-thumb:hover { background:#cbd5e1; }

    @media (max-width: 1100px) { .stat-grid { grid-template-columns:repeat(2,1fr); } }
    @media (max-width: 768px) {
      .sidebar { width:68px; }
      .sidebar .brand-text, .sidebar .nav-label { display:none; }
      .admin-body { margin-left:68px; }
      .admin-body.collapsed { margin-left:68px; }
      .page-content { padding:20px 16px; }
      .form-grid-2 { grid-template-columns:1fr; }
      .stat-grid { grid-template-columns:repeat(2,1fr); gap:10px; }
      .modal-overlay { padding:0; align-items:flex-end; }
      .modal-card { border-radius:20px 20px 0 0; max-width:100%; max-height:95vh; }
      .order-info-grid { grid-template-columns:1fr; }
    }
    @media (max-width: 480px) {
      .stat-grid { grid-template-columns:1fr; }
      .page-header { flex-direction:column; gap:12px; }
    }
  `;