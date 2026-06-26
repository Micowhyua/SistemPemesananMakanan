'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const MIDTRANS_CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || 'Mid-client-14zLOd1UWEruLJsh';

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatPrice(price) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(price);
}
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

// ─── ICONS ────────────────────────────────────────────────────────────────────
const ArrowLeft = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const TruckIcon = () => (
  <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7V8z"/>
    <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
  </svg>
);
const StoreIcon = () => (
  <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M3 9l1-5h16l1 5"/><path d="M3 9a2 2 0 004 0 2 2 0 004 0 2 2 0 004 0 2 2 0 004 0"/>
    <path d="M5 9v9a1 1 0 001 1h12a1 1 0 001-1V9"/><path d="M9 21v-5h6v5"/>
  </svg>
);
const CardIcon = () => (
  <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
  </svg>
);
const CashIcon = () => (
  <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>
    <path d="M6 6v.01M18 18v-.01"/>
  </svg>
);
const MapPinIcon = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
  </svg>
);
const CheckCircle = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
  </svg>
);
const ShieldIcon = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

// ─── PAGE ─────────────────────────────────────────────────────────────────────
export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [deliveryMethod, setDeliveryMethod] = useState('delivery');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('midtrans');

  // load cart
  useEffect(() => {
    async function loadCart() {
      try {
        const data = await apiFetch('/cart');
        setCart(data.data || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    loadCart();
  }, []);

  // load midtrans snap.js once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.getElementById('midtrans-snap')) return;
    const script = document.createElement('script');
    script.id = 'midtrans-snap';
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', MIDTRANS_CLIENT_KEY);
    document.body.appendChild(script);
  }, []);

  const subtotal = cart.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
  const deliveryFee = deliveryMethod === 'delivery' ? 9000 : 0;
  const total = subtotal + deliveryFee;

  async function handlePay() {
    setError('');
    if (deliveryMethod === 'delivery' && !address.trim()) {
      setError('Alamat pengantaran wajib diisi.');
      return;
    }
    if (cart.length === 0) {
      setError('Keranjang belanja kosong.');
      return;
    }

        setSubmitting(true);
        try {
        // Ganti dari '/checkout' menjadi '/orders/checkout'
        const res = await apiFetch('/orders/checkout', {
            method: 'POST',
            body: JSON.stringify({
            payment_method: paymentMethod,
            delivery_method: deliveryMethod,
            delivery_address: deliveryMethod === 'delivery' ? address : null,
            note,
            }),
        });
     const order = res.data;

      if (paymentMethod === 'midtrans' && order.snap_token && window.snap) {
        window.snap.pay(order.snap_token, {
          // 🟢 UBAH RUTE KE /checkout/summary
          onSuccess: () => router.push(`/checkout/summary?order_id=${order.order_id}&status=success`),
          onPending: () => router.push(`/checkout/summary?order_id=${order.order_id}&status=pending`),
          onError: () => {
            setError('Pembayaran gagal diproses. Silakan coba lagi.');
            setSubmitting(false);
          },
          onClose: () => {
            setError('Kamu menutup jendela pembayaran. Pesanan tetap tersimpan dan menunggu pembayaran.');
            setSubmitting(false);
          },
        });
      } else {
        // 🟢 UBAH JUGA UNTUK METODE PEMBAYARAN COD (CASH ON DELIVERY)
        router.push(`/checkout/summary?order_id=${order.order_id}&status=cod`);
      }
    } catch (e) {
      setError(e.message || 'Gagal memproses checkout');
      setSubmitting(false);
    }
  }

  if (loading) return (
    <div className="checkout-loading">
      <style>{CSS}</style>
      <div className="loader-ring"><div /><div /><div /><div /></div>
      <p className="loading-text">Menyiapkan halaman checkout...</p>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>

      {/* ── NAVBAR ── */}
      <nav className="ck-navbar">
        <div className="ck-nav-inner">
          <button className="ck-back-btn" onClick={() => router.back()}>
            <ArrowLeft /> Kembali
          </button>
          <h1 className="ck-nav-title">Checkout</h1>
          <div className="ck-steps">
            <span className="ck-step done"><CheckCircle /> Keranjang</span>
            <span className="ck-step-line" />
            <span className="ck-step active">2. Checkout</span>
            <span className="ck-step-line" />
            <span className="ck-step">3. Selesai</span>
          </div>
        </div>
      </nav>

      <main className="ck-main">
        {cart.length === 0 ? (
          <div className="ck-empty">
            <div className="ck-empty-icon">🛒</div>
            <p className="ck-empty-title">Keranjang kamu kosong</p>
            <p className="ck-empty-sub">Yuk pilih menu favoritmu dulu sebelum checkout.</p>
            <button className="ck-pay-btn" style={{ maxWidth: 220 }} onClick={() => router.push('/')}>
              Lihat Menu
            </button>
          </div>
        ) : (
          <div className="ck-grid">
            {/* ── LEFT COLUMN ── */}
            <div className="ck-left">

              {/* Delivery Method */}
              <section className="ck-card">
                <h2 className="ck-card-title">Metode Pengantaran</h2>
                <div className="ck-option-grid">
                  <button
                    className={`ck-option ${deliveryMethod === 'delivery' ? 'active' : ''}`}
                    onClick={() => setDeliveryMethod('delivery')}
                  >
                    <span className="ck-option-icon"><TruckIcon /></span>
                    <span className="ck-option-text">
                      <span className="ck-option-name">Diantar</span>
                      <span className="ck-option-desc">Pesanan diantar ke alamatmu</span>
                    </span>
                    {deliveryMethod === 'delivery' && <span className="ck-option-check"><CheckCircle /></span>}
                  </button>

                  <button
                    className={`ck-option ${deliveryMethod === 'pickup' ? 'active' : ''}`}
                    onClick={() => setDeliveryMethod('pickup')}
                  >
                    <span className="ck-option-icon"><StoreIcon /></span>
                    <span className="ck-option-text">
                      <span className="ck-option-name">Ambil Sendiri</span>
                      <span className="ck-option-desc">Ambil langsung di tempat, gratis</span>
                    </span>
                    {deliveryMethod === 'pickup' && <span className="ck-option-check"><CheckCircle /></span>}
                  </button>
                </div>

                {deliveryMethod === 'delivery' && (
                  <div className="ck-address-box">
                    <label className="ck-label"><MapPinIcon /> Alamat Pengantaran</label>
                    <textarea
                      className="ck-textarea"
                      rows={3}
                      placeholder="Tulis alamat lengkap, nama jalan, nomor rumah, patokan..."
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                    />
                  </div>
                )}
              </section>

              {/* Payment Method */}
              <section className="ck-card">
                <h2 className="ck-card-title">Metode Pembayaran</h2>
                <div className="ck-option-grid">
                  <button
                    className={`ck-option ${paymentMethod === 'midtrans' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('midtrans')}
                  >
                    <span className="ck-option-icon"><CardIcon /></span>
                    <span className="ck-option-text">
                      <span className="ck-option-name">Bayar Online</span>
                      <span className="ck-option-desc">Transfer Bank, E-Wallet, QRIS</span>
                    </span>
                    {paymentMethod === 'midtrans' && <span className="ck-option-check"><CheckCircle /></span>}
                  </button>

                  <button
                    className={`ck-option ${paymentMethod === 'cod' ? 'active' : ''}`}
                    onClick={() => setPaymentMethod('cod')}
                  >
                    <span className="ck-option-icon"><CashIcon /></span>
                    <span className="ck-option-text">
                      <span className="ck-option-name">Bayar di Tempat (COD)</span>
                      <span className="ck-option-desc">Bayar tunai saat pesanan tiba</span>
                    </span>
                    {paymentMethod === 'cod' && <span className="ck-option-check"><CheckCircle /></span>}
                  </button>
                </div>

                {paymentMethod === 'midtrans' && (
                  <div className="ck-payment-logos">
                    <span className="ck-logo-chip">BCA / Mandiri / BNI VA</span>
                    <span className="ck-logo-chip">GoPay</span>
                    <span className="ck-logo-chip">QRIS</span>
                    <span className="ck-logo-chip">ShopeePay</span>
                  </div>
                )}
              </section>

              {/* Note */}
              <section className="ck-card">
                <h2 className="ck-card-title">Catatan untuk Penjual <span className="ck-optional">(opsional)</span></h2>
                <textarea
                  className="ck-textarea"
                  rows={2}
                  placeholder="Contoh: jangan pakai sambal, tolong sediakan sendok..."
                  value={note}
                  onChange={e => setNote(e.target.value)}
                />
              </section>
            </div>

            {/* ── RIGHT COLUMN: SUMMARY ── */}
            <div className="ck-right">
              <section className="ck-card ck-summary-card">
                <h2 className="ck-card-title">Ringkasan Pesanan</h2>

                <div className="ck-item-list">
                  {cart.map(item => (
                    <div key={item.cart_item_id} className="ck-item-row">
                      <span className="ck-item-qty">{item.quantity}x</span>
                      <div className="ck-item-info">
                        <p className="ck-item-name">{item.product_name}</p>
                        {item.size && <span className="ck-item-size">Varian: {item.size}</span>}
                      </div>
                      <span className="ck-item-price">{formatPrice(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="ck-summary-totals">
                  <div className="ck-summary-row">
                    <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="ck-summary-row">
                    <span>Ongkos Kirim</span>
                    <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Gratis'}</span>
                  </div>
                  <div className="ck-summary-row total">
                    <span>Total Pembayaran</span><span>{formatPrice(total)}</span>
                  </div>
                </div>

                {error && <div className="ck-error">{error}</div>}

                <button className="ck-pay-btn" onClick={handlePay} disabled={submitting}>
                  {submitting
                    ? 'Memproses...'
                    : paymentMethod === 'cod'
                      ? `Buat Pesanan • ${formatPrice(total)}`
                      : `Bayar Sekarang • ${formatPrice(total)}`}
                </button>

                <p className="ck-secure-note"><ShieldIcon /> Transaksi aman & terenkripsi</p>
              </section>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #F5F5F5; color: #111111;
    -webkit-font-smoothing: antialiased;
  }
  button { cursor: pointer; border: none; background: none; font-family: inherit; }
  textarea { font-family: inherit; }

  /* ── NAVBAR ── */
  .ck-navbar {
    position: sticky; top: 0; z-index: 100;
    background: rgba(255,255,255,0.95); backdrop-filter: blur(12px);
    border-bottom: 1px solid rgba(0,0,0,0.06);
  }
  .ck-nav-inner {
    max-width: 1100px; margin: 0 auto;
    display: flex; align-items: center; gap: 20px;
    padding: 0 24px; height: 64px;
  }
  .ck-back-btn {
    display: flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 700; color: #374151;
    padding: 8px 14px; border-radius: 10px; background: #F5F5F5;
    transition: all 0.15s; flex-shrink: 0;
  }
  .ck-back-btn:hover { background: #fff7f0; color: #FF6600; }
  .ck-nav-title { font-size: 18px; font-weight: 900; color: #111111; flex-shrink: 0; }

  .ck-steps { display: none; align-items: center; gap: 8px; margin-left: auto; }
  @media (min-width: 720px) { .ck-steps { display: flex; } }
  .ck-step {
    display: flex; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 700; color: #9AA0A6;
  }
  .ck-step.done { color: #16a34a; }
  .ck-step.active { color: #FF6600; }
  .ck-step-line { width: 24px; height: 1.5px; background: #e5e7eb; }

  /* ── MAIN LAYOUT ── */
  .ck-main { max-width: 1100px; margin: 0 auto; padding: 24px 24px 80px; }
  .ck-grid {
    display: grid; grid-template-columns: 1.6fr 1fr; gap: 24px;
    align-items: start;
  }
  @media (max-width: 860px) {
    .ck-grid { grid-template-columns: 1fr; }
  }

  /* ── CARDS ── */
  .ck-card {
    background: #fff; border-radius: 18px; padding: 22px;
    border: 1px solid rgba(0,0,0,0.06); margin-bottom: 18px;
  }
  .ck-card-title { font-size: 15px; font-weight: 800; color: #111111; margin-bottom: 14px; }
  .ck-optional { font-size: 12px; font-weight: 500; color: #9AA0A6; }

  /* ── OPTION CARDS (delivery / payment) ── */
  .ck-option-grid { display: flex; flex-direction: column; gap: 10px; }
  .ck-option {
    display: flex; align-items: center; gap: 14px;
    padding: 14px 16px; border-radius: 14px;
    border: 1.5px solid #e5e7eb; background: #fff;
    transition: all 0.15s; text-align: left; position: relative;
  }
  .ck-option:hover { border-color: #ffd5b3; }
  .ck-option.active { border-color: #FF6600; background: #fff7f0; }
  .ck-option-icon {
    width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    background: #F5F5F5; color: #374151; transition: all 0.15s;
  }
  .ck-option.active .ck-option-icon { background: #FF6600; color: #fff; }
  .ck-option-text { display: flex; flex-direction: column; gap: 2px; flex: 1; }
  .ck-option-name { font-size: 14px; font-weight: 700; color: #111111; }
  .ck-option-desc { font-size: 12px; color: #9AA0A6; }
  .ck-option-check { color: #FF6600; flex-shrink: 0; }

  .ck-payment-logos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .ck-logo-chip {
    font-size: 11px; font-weight: 600; color: #374151;
    background: #F5F5F5; border-radius: 999px; padding: 6px 12px;
  }

  /* ── ADDRESS / NOTE ── */
  .ck-address-box { margin-top: 16px; }
  .ck-label {
    display: flex; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 700; color: #374151; margin-bottom: 8px;
  }
  .ck-textarea {
    width: 100%; border: 1.5px solid #e5e7eb; border-radius: 12px;
    padding: 12px 14px; font-size: 13px; resize: vertical; outline: none;
    color: #111111; line-height: 1.6; transition: border-color 0.15s;
  }
  .ck-textarea:focus { border-color: #FF6600; }
  .ck-textarea::placeholder { color: #9AA0A6; }

  /* ── SUMMARY ── */
  .ck-right { position: sticky; top: 88px; }
  .ck-summary-card { margin-bottom: 0; }
  .ck-item-list {
    display: flex; flex-direction: column; gap: 10px;
    max-height: 260px; overflow-y: auto; margin-bottom: 16px;
    padding-right: 4px;
  }
  .ck-item-row {
    display: flex; align-items: flex-start; gap: 10px;
    padding-bottom: 10px; border-bottom: 1px solid #f9fafb;
  }
  .ck-item-row:last-child { border-bottom: none; padding-bottom: 0; }
  .ck-item-qty {
    font-size: 12px; font-weight: 800; color: #FF6600;
    background: #fff7f0; border-radius: 8px; padding: 2px 8px; flex-shrink: 0;
  }
  .ck-item-info { flex: 1; }
  .ck-item-name { font-size: 13px; font-weight: 700; color: #111111; line-height: 1.3; }
  .ck-item-size { font-size: 11px; color: #9AA0A6; }
  .ck-item-price { font-size: 13px; font-weight: 800; color: #111111; white-space: nowrap; }

  .ck-summary-totals { border-top: 1.5px dashed #e5e7eb; padding-top: 14px; margin-bottom: 16px; }
  .ck-summary-row {
    display: flex; justify-content: space-between;
    font-size: 13px; color: #6b7280; margin-bottom: 8px; font-weight: 500;
  }
  .ck-summary-row.total {
    font-size: 18px; font-weight: 900; color: #111111;
    margin-top: 10px; padding-top: 10px; border-top: 1.5px dashed #e5e7eb;
  }
  .ck-summary-row.total span:last-child { color: #FF6600; }

  .ck-error {
    background: #fef2f2; color: #ef4444; border: 1.5px solid #fecaca;
    border-radius: 10px; padding: 10px 12px; font-size: 12px; font-weight: 600;
    margin-bottom: 14px;
  }

  .ck-pay-btn {
    width: 100%; padding: 16px; border-radius: 14px;
    background: #FF6600; color: #fff; font-size: 15px; font-weight: 800;
    transition: all 0.15s; box-shadow: 0 6px 22px rgba(255,102,0,0.4);
  }
  .ck-pay-btn:hover:not(:disabled) { background: #e55a00; transform: translateY(-1px); }
  .ck-pay-btn:disabled { background: #e5e7eb; color: #9AA0A6; cursor: not-allowed; box-shadow: none; transform: none; }

  .ck-secure-note {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    font-size: 11px; color: #9AA0A6; font-weight: 600; margin-top: 12px;
  }

  /* ── EMPTY STATE ── */
  .ck-empty {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; padding: 100px 24px; gap: 8px;
  }
  .ck-empty-icon { font-size: 60px; margin-bottom: 4px; }
  .ck-empty-title { font-size: 17px; font-weight: 800; color: #111111; }
  .ck-empty-sub { font-size: 13px; color: #9AA0A6; margin-bottom: 16px; }

  /* ── LOADING ── */
  .checkout-loading {
    min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 14px; background: #F5F5F5;
  }
  .loader-ring { display: inline-block; position: relative; width: 48px; height: 48px; }
  .loader-ring div {
    box-sizing: border-box; display: block; position: absolute;
    width: 40px; height: 40px; margin: 4px;
    border: 3px solid transparent; border-radius: 50%;
    animation: ck-spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
    border-top-color: #FF6600;
  }
  .loader-ring div:nth-child(1) { animation-delay: -0.45s; }
  .loader-ring div:nth-child(2) { animation-delay: -0.3s; }
  .loader-ring div:nth-child(3) { animation-delay: -0.15s; }
  @keyframes ck-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  .loading-text { font-size: 14px; font-weight: 600; color: #9AA0A6; }

  /* ── RESPONSIVE ── */
  @media (max-width: 600px) {
    .ck-nav-inner { padding: 0 16px; height: 58px; }
    .ck-nav-title { font-size: 16px; }
    .ck-main { padding: 16px 16px 100px; }
    .ck-card { padding: 16px; border-radius: 14px; }
    .ck-right { position: static; }
  }
`;