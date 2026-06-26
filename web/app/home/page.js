'use client';
import Link from 'next/link';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShoppingBag, Search, X, ChevronRight, ChevronLeft,
  Plus, Minus, Star, LogOut, History, Heart, Truck,
  Shield, Zap, Award, Flame, Clock, MapPin, Bell,
  ChefHat, Coffee, Pizza, Sandwich, IceCream, Soup,
  UtensilsCrossed, Leaf, ShoppingCart, Package, Check,
  ArrowRight, Sparkles, TrendingUp, Users, Filter,
  User, Home, Grid3x3
} from 'lucide-react';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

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

// ─── BANNER DATA ──────────────────────────────────────────────────────────────
const BANNERS = [
  {
    id: 1,
    tag: 'Penawaran Spesial',
    title: 'Nikmati Burger\nSegar Pilihan',
    subtitle: 'Dibuat dari bahan-bahan premium, disiapkan langsung untuk kamu dengan potongan harga hingga 40%.',
    cta: 'Pesan Sekarang',
    badge: '40% OFF',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80',
    gradFrom: '#1a56db',
    gradTo: '#0e3a8a',
  },
  {
    id: 2,
    tag: 'Menu Baru',
    title: 'Pizza Autentik\nItalian Style',
    subtitle: 'Adonan tipis renyah dengan topping segar pilihan, dipanggang dengan sempurna setiap saat.',
    cta: 'Lihat Menu',
    badge: 'NEW',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=700&q=80',
    gradFrom: '#0284c7',
    gradTo: '#075985',
  },
  {
    id: 3,
    tag: 'Best Seller',
    title: 'Ayam Goreng\nKriuk Sempurna',
    subtitle: 'Resep rahasia bumbu rempah pilihan, renyah di luar dan juicy di dalam — favorit semua orang.',
    cta: 'Coba Sekarang',
    badge: '#1 Terlaris',
    image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=700&q=80',
    gradFrom: '#0891b2',
    gradTo: '#0e7490',
  },
];

// ─── CATEGORY ICONS ───────────────────────────────────────────────────────────
function getCategoryIcon(name, size = 18) {
  const n = name?.toLowerCase() || '';
  if (n.includes('burger')) return <Sandwich size={size} />;
  if (n.includes('pizza')) return <Pizza size={size} />;
  if (n.includes('ayam') || n.includes('chicken')) return <ChefHat size={size} />;
  if (n.includes('kopi') || n.includes('coffee')) return <Coffee size={size} />;
  if (n.includes('minum') || n.includes('minuman')) return <Coffee size={size} />;
  if (n.includes('es') || n.includes('ice')) return <IceCream size={size} />;
  if (n.includes('sup') || n.includes('soup') || n.includes('bakso')) return <Soup size={size} />;
  if (n.includes('snack') || n.includes('cemilan')) return <Package size={size} />;
  if (n.includes('sehat') || n.includes('salad')) return <Leaf size={size} />;
  return <UtensilsCrossed size={size} />;
}

function getCategoryEmoji(name) {
  const n = name?.toLowerCase() || '';
  if (n.includes('burger')) return '🍔';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('ayam') || n.includes('chicken')) return '🍗';
  if (n.includes('kopi') || n.includes('coffee')) return '☕';
  if (n.includes('minum')) return '🥤';
  if (n.includes('es') || n.includes('ice')) return '🍦';
  if (n.includes('sup') || n.includes('bakso')) return '🍲';
  if (n.includes('snack') || n.includes('cemilan')) return '🍟';
  if (n.includes('sehat') || n.includes('salad')) return '🥗';
  return '🍽️';
}

// ─── STAR RATING ──────────────────────────────────────────────────────────────
function StarRating({ rating = 0, size = 11 }) {
  return (
    <span style={{ display: 'flex', gap: '1px', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} fill={i <= Math.round(rating) ? '#f59e0b' : 'none'} color={i <= Math.round(rating) ? '#f59e0b' : '#d1d5db'} />
      ))}
    </span>
  );
}

// ─── FLOATING PARTICLES ───────────────────────────────────────────────────────
function FloatingParticles() {
  return (
    <div className="particles-container" aria-hidden="true">
      {[...Array(8)].map((_, i) => (
        <div key={i} className={`particle particle-${i + 1}`} />
      ))}
    </div>
  );
}

// ─── HERO CAROUSEL ────────────────────────────────────────────────────────────
function HeroCarousel({ items }) {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState('next');
  const [animating, setAnimating] = useState(false);
  const timerRef = useRef(null);

  const banners = items.length > 0 ? items.map((item, i) => ({
    ...BANNERS[i % BANNERS.length],
    title: item.name || BANNERS[i % BANNERS.length].title,
    subtitle: item.description || BANNERS[i % BANNERS.length].subtitle,
    image: item.image || item.p_image || BANNERS[i % BANNERS.length].image,
  })) : BANNERS;

  function goTo(idx, dir = 'next') {
    if (animating || idx === active) return;
    setDirection(dir);
    setAnimating(true);
    setActive(idx);
    setTimeout(() => setAnimating(false), 600);
  }

  function prev() { goTo((active - 1 + banners.length) % banners.length, 'prev'); }
  function next() { goTo((active + 1) % banners.length, 'next'); }

  useEffect(() => {
    timerRef.current = setInterval(next, 5000);
    return () => clearInterval(timerRef.current);
  }, [active, banners.length]);

  const b = banners[active];

  return (
    <div className="hero-carousel">
      <FloatingParticles />
      <div
        className={`hero-slide ${animating ? `animating-${direction}` : ''}`}
        style={{ background: `linear-gradient(135deg, ${b.gradFrom} 0%, ${b.gradTo} 100%)` }}
      >
        {/* Decorative circles */}
        <div className="hero-circle hero-circle-1" />
        <div className="hero-circle hero-circle-2" />
        <div className="hero-circle hero-circle-3" />

        <div className="hero-content">
          <div className="hero-tag-wrap">
            <span className="hero-tag-dot" />
            <span className="hero-tag-text">{b.tag}</span>
          </div>
          <h1 className="hero-title">
            {b.title.split('\n').map((line, li) => (
              <span key={li} className="hero-title-line">{line}</span>
            ))}
          </h1>
          <p className="hero-sub">{b.subtitle}</p>
          <div className="hero-actions">
            <button className="hero-cta">
              {b.cta}
              <ArrowRight size={16} />
            </button>
            <span className="hero-badge">{b.badge}</span>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><strong>2.4k+</strong><span>Pelanggan</span></div>
            <div className="hero-stat-divider" />
            <div className="hero-stat"><strong>4.9</strong><span>Rating</span></div>
            <div className="hero-stat-divider" />
            <div className="hero-stat"><strong>30min</strong><span>Pengiriman</span></div>
          </div>
        </div>

        <div className="hero-img-wrap">
          <div className="hero-img-ring hero-img-ring-1" />
          <div className="hero-img-ring hero-img-ring-2" />
          <img src={b.image} alt={b.title} className="hero-img" key={b.id} />
          <div className="hero-img-badge">
            <Flame size={14} color="#f97316" />
            <span>Hot Pick</span>
          </div>
        </div>
      </div>

      <button className="hero-arrow left" onClick={prev} aria-label="Sebelumnya">
        <ChevronLeft size={18} />
      </button>
      <button className="hero-arrow right" onClick={next} aria-label="Berikutnya">
        <ChevronRight size={18} />
      </button>

      <div className="hero-dots">
        {banners.map((_, i) => (
          <button
            key={i}
            className={`hero-dot ${i === active ? 'active' : ''}`}
            onClick={() => goTo(i, i > active ? 'next' : 'prev')}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

// ─── STATS BAR ────────────────────────────────────────────────────────────────
function StatsBar() {
  const stats = [
    { icon: <Zap size={22} color="#2563eb" />, label: 'Pengiriman', value: 'Sangat Cepat', bg: '#eff6ff' },
    { icon: <Star size={22} color="#f59e0b" />, label: 'Kualitas Rasa', value: 'Premium ⭐5', bg: '#fffbeb' },
    { icon: <UtensilsCrossed size={22} color="#10b981" />, label: 'Pilihan Menu', value: '100+ Hidangan', bg: '#f0fdf4' },
    { icon: <Shield size={22} color="#8b5cf6" />, label: 'Higienitas', value: 'Terjamin Segar', bg: '#f5f3ff' },
  ];
  return (
    <div className="stats-bar">
      {stats.map((s, i) => (
        <div key={i} className="stat-item" style={{ '--stat-bg': s.bg }}>
          <div className="stat-icon-wrap">{s.icon}</div>
          <div>
            <p className="stat-value">{s.value}</p>
            <p className="stat-label">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── PROMO BANNER STRIP ───────────────────────────────────────────────────────
function PromoBannerStrip() {
  const promos = [
    { emoji: '🎉', text: 'Gratis ongkir pembelian pertama', color: '#eff6ff', border: '#bfdbfe' },
    { emoji: '⚡', text: 'Flash deal setiap hari jam 12 siang', color: '#fefce8', border: '#fde68a' },
    { emoji: '🎁', text: 'Kumpulkan poin, tukar hadiah menarik', color: '#f0fdf4', border: '#bbf7d0' },
  ];
  return (
    <div className="promo-strip">
      {promos.map((p, i) => (
        <div key={i} className="promo-item" style={{ background: p.color, borderColor: p.border }}>
          <span className="promo-emoji">{p.emoji}</span>
          <span className="promo-text">{p.text}</span>
          <ArrowRight size={13} color="#6b7280" />
        </div>
      ))}
    </div>
  );
}

// ─── PRODUCT CARD ─────────────────────────────────────────────────────────────
function ProductCard({ product, onAddToCart, isWishlisted, onToggleWishlist }) {
  const [imgError, setImgError] = useState(false);
  const displayImage = !imgError && (product.image || product.p_image);
  const emoji = getCategoryEmoji(product.category);

  return (
    <div className="product-card" onClick={() => onAddToCart(product)}>
      <div className="card-img-wrap">
        {displayImage ? (
          <img
            src={displayImage}
            alt={product.name}
            className="card-img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="card-emoji">{emoji}</div>
        )}
        {product.stock === 0 && <div className="card-sold-out">Habis</div>}

        <div className="card-top-row">
          <span className="card-cat-badge">{product.category || 'Menu'}</span>
          {product.is_popular && <span className="card-hot-badge"><Flame size={10} /> Hot</span>}
        </div>

        <button
          className={`card-wishlist-btn ${isWishlisted ? 'active' : ''}`}
          onClick={e => { e.stopPropagation(); onToggleWishlist && onToggleWishlist(product.id); }}
          aria-label="Wishlist"
        >
          <Heart size={14} fill={isWishlisted ? '#ef4444' : 'none'} color={isWishlisted ? '#ef4444' : '#6b7280'} />
        </button>

        <button
          className="card-add-btn"
          disabled={product.stock === 0}
          onClick={e => { e.stopPropagation(); onAddToCart(product); }}
          aria-label="Tambah ke keranjang"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="card-body">
        <h3 className="card-name">{product.name}</h3>
        {product.description && <p className="card-desc">{product.description}</p>}
        <div className="card-footer">
          <div>
            {product.rating > 0 && (
              <div className="card-rating">
                <StarRating rating={product.rating} />
                <span className="card-review-count">({product.total_reviews || 0})</span>
              </div>
            )}
            <span className="card-price">{formatPrice(product.base_price || product.price)}</span>
          </div>
          {product.is_popular && (
            <span className="card-trending">
              <TrendingUp size={11} />
              Populer
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── PRODUCT MODAL ────────────────────────────────────────────────────────────
function ProductModal({ product, onClose, onAddToCart, toast, isWishlisted, onToggleWishlist }) {
  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ average_rating: 0, total_reviews: 0 });
  const [canReview, setCanReview] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [imgError, setImgError] = useState(false);

  const hasSizes = product.sizes && product.sizes.length > 0;
  const priceAdd = selectedSize?.additional_price || 0;
  const basePrice = product.base_price || product.price || 0;
  const total = (basePrice + priceAdd) * qty;
  const displayImage = !imgError && (product.image || product.p_image);

  useEffect(() => {
    async function loadReviewData() {
      try {
        const data = await apiFetch(`/reviews/${product.id}`);
        setReviews(data.reviews || []);
        setReviewStats(data.stats || { average_rating: 0, total_reviews: 0 });
      } catch { }
      try {
        const access = await apiFetch(`/reviews/can-review/${product.id}`);
        setCanReview(access.canReview);
        if (access.existingReview) {
          setExistingReview(access.existingReview);
          setReviewRating(access.existingReview.rating);
          setReviewComment(access.existingReview.comment || '');
        }
      } catch { }
    }
    loadReviewData();
  }, [product.id]);

  async function handleConfirm() {
    if (hasSizes && !selectedSize) { toast('Pilih ukuran terlebih dahulu!', 'error'); return; }
    setLoading(true);
    try {
      await onAddToCart(product.id, selectedSize?.id || null, qty);
      onClose();
    } finally { setLoading(false); }
  }

  async function submitReview() {
    if (!reviewComment.trim() && reviewFiles.length === 0) {
      toast('Tulis komentar atau lampirkan foto!', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const token = getToken();
      const formData = new FormData();
      formData.append('product_id', product.id);
      formData.append('rating', reviewRating);
      formData.append('comment', reviewComment);
      reviewFiles.forEach(f => formData.append('media', f));
      const res = await fetch(`${API_BASE}/reviews`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengirim ulasan');
      toast(existingReview ? 'Ulasan diperbarui! 🎉' : 'Terima kasih atas ulasanmu! 🎉');
      setShowReviewForm(false);
      setReviewFiles([]);
      const refreshed = await apiFetch(`/reviews/${product.id}`);
      setReviews(refreshed.reviews || []);
      setReviewStats(refreshed.stats || reviewStats);
    } catch (e) {
      toast(e.message || 'Gagal mengirim ulasan', 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Tutup">
          <X size={18} />
        </button>
        <button
          className={`modal-wishlist-btn ${isWishlisted ? 'active' : ''}`}
          onClick={() => onToggleWishlist && onToggleWishlist(product.id)}
          aria-label="Wishlist"
        >
          <Heart size={15} fill={isWishlisted ? '#ef4444' : 'none'} color={isWishlisted ? '#ef4444' : '#6b7280'} />
        </button>

        <div className="modal-img-wrap">
          {displayImage ? (
            <img src={displayImage} alt={product.name} className="modal-img" onError={() => setImgError(true)} />
          ) : (
            <div className="modal-emoji">{getCategoryEmoji(product.category)}</div>
          )}
        </div>

        <div className="modal-content">
          <div className="modal-header-row">
            <span className="modal-cat-badge">{product.category || 'Kuliner'}</span>
            {product.is_popular && <span className="modal-hot-badge"><Flame size={11} /> Populer</span>}
          </div>
          <h2 className="modal-title">{product.name}</h2>
          {product.description && <p className="modal-desc">{product.description}</p>}

          {reviewStats.total_reviews > 0 && (
            <div className="modal-rating-row">
              <StarRating rating={reviewStats.average_rating} size={13} />
              <span className="modal-rating-text">{reviewStats.average_rating} · {reviewStats.total_reviews} ulasan</span>
            </div>
          )}

          {hasSizes && (
            <div className="modal-section">
              <p className="modal-label">Pilih Ukuran Varian</p>
              <div className="size-options">
                {product.sizes.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    className={`size-btn ${selectedSize?.size === s.size ? 'active' : ''}`}
                    onClick={() => setSelectedSize(s)}
                  >
                    <span>{s.size}</span>
                    {Number(s.additional_price) > 0 && <span className="size-extra">+{formatPrice(s.additional_price)}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="modal-section">
            <p className="modal-label">Jumlah</p>
            <div className="qty-control">
              <button className="qty-btn" onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Kurang">
                <Minus size={14} />
              </button>
              <span className="qty-num">{qty}</span>
              <button className="qty-btn" onClick={() => setQty(q => q + 1)} aria-label="Tambah">
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Reviews */}
          <div className="modal-section">
            <div className="review-header-row">
              <p className="modal-label" style={{ marginBottom: 0 }}>Ulasan Pembeli</p>
              {canReview && (
                <button className="review-toggle-btn" onClick={() => setShowReviewForm(s => !s)}>
                  {existingReview ? 'Edit Ulasan' : 'Tulis Ulasan'}
                </button>
              )}
            </div>

            {!canReview && (
              <p className="review-hint">Beli produk ini dulu untuk bisa memberi ulasan.</p>
            )}

            {showReviewForm && canReview && (
              <div className="review-form">
                <div className="review-stars-input">
                  {[1, 2, 3, 4, 5].map(i => (
                    <button key={i} onClick={() => setReviewRating(i)} className="star-input-btn" aria-label={`Bintang ${i}`}>
                      <Star size={22} fill={i <= reviewRating ? '#f59e0b' : 'none'} color={i <= reviewRating ? '#f59e0b' : '#d1d5db'} />
                    </button>
                  ))}
                </div>
                <textarea
                  className="review-textarea"
                  placeholder="Bagaimana pendapatmu tentang menu ini?"
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  rows={3}
                />
                <label className="review-upload-btn">
                  📎 Tambah Foto / Video (maks 5)
                  <input type="file" accept="image/*,video/*" multiple onChange={e => {
                    const files = Array.from(e.target.files || []);
                    setReviewFiles(prev => [...prev, ...files].slice(0, 5));
                  }} hidden />
                </label>
                {reviewFiles.length > 0 && (
                  <div className="review-file-preview">
                    {reviewFiles.map((f, i) => (
                      <div key={i} className="review-file-chip">
                        <span>{f.type.startsWith('video') ? '🎬' : '🖼️'} {f.name}</span>
                        <button onClick={() => setReviewFiles(prev => prev.filter((_, idx) => idx !== i))}>
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn-confirm" style={{ marginTop: 10 }} onClick={submitReview} disabled={submittingReview}>
                  {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                </button>
              </div>
            )}

            <div className="review-list">
              {reviews.length === 0 ? (
                <p className="review-empty">Belum ada ulasan untuk menu ini.</p>
              ) : reviews.map(r => (
                <div key={r.id} className="review-item">
                  <div className="review-item-head">
                    <div className="review-avatar">
                      {r.profile_image
                        ? <img src={r.profile_image} alt={r.user_name} />
                        : <span>{r.user_name?.[0]?.toUpperCase()}</span>}
                    </div>
                    <div>
                      <p className="review-user-name">{r.user_name}</p>
                      <StarRating rating={r.rating} />
                    </div>
                  </div>
                  {r.comment && <p className="review-comment">{r.comment}</p>}
                  {r.media?.length > 0 && (
                    <div className="review-media-grid">
                      {r.media.map((m, i) => (
                        m.media_type === 'video'
                          ? <video key={i} src={m.media_url} className="review-media-thumb" controls />
                          : <img key={i} src={m.media_url} className="review-media-thumb" alt="ulasan" />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <div>
              <p className="modal-total-label">Total Harga</p>
              <p className="modal-total">{formatPrice(total)}</p>
            </div>
            <button className="btn-confirm" onClick={handleConfirm} disabled={loading || product.stock === 0}>
              {loading ? 'Menambahkan...' : product.stock === 0 ? 'Stok Habis' : (
                <><ShoppingBag size={15} /> Tambah ke Keranjang</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── CART SIDEBAR ─────────────────────────────────────────────────────────────
function CartSidebar({ open, onClose, cartItems, products, onUpdateQty, onDeleteItem, onCheckout }) {
  const subtotal = cartItems.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0);
  const deliveryFee = subtotal > 0 ? 9000 : 0;

  return (
    <>
      <div className={`cart-backdrop ${open ? 'visible' : ''}`} onClick={onClose} />
      <aside className={`cart-sidebar ${open ? 'open' : ''}`}>
        <div className="cart-header">
          <div className="cart-header-left">
            <ShoppingBag size={20} color="#2563eb" />
            <div>
              <h2 className="cart-title">Keranjang Saya</h2>
              <p className="cart-subtitle">{cartItems.length} item dipilih</p>
            </div>
          </div>
          <button className="cart-close" onClick={onClose} aria-label="Tutup keranjang">
            <X size={18} />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon">
              <ShoppingCart size={48} color="#93c5fd" />
            </div>
            <p className="cart-empty-title">Keranjangmu kosong</p>
            <p className="cart-empty-sub">Yuk isi dengan hidangan lezat kesukaanmu!</p>
          </div>
        ) : (
          <div className="cart-items">
            {cartItems.map(item => {
              const matched = products.find(p => p.name?.toLowerCase() === item.product_name?.toLowerCase());
              const img = matched?.image || matched?.p_image || null;
              const emoji = matched ? getCategoryEmoji(matched.category) : '🍽️';
              return (
                <div key={item.cart_item_id} className="cart-item">
                  <div className="cart-item-thumb-wrap">
                    {img
                      ? <img src={img} alt={item.product_name} className="cart-item-thumb" />
                      : <div className="cart-item-thumb-fallback">{emoji}</div>}
                  </div>
                  <div className="cart-item-info">
                    <p className="cart-item-name">{item.product_name}</p>
                    {item.size && <span className="cart-item-size">Varian: {item.size}</span>}
                    <p className="cart-item-price">{formatPrice(item.subtotal)}</p>
                  </div>
                  <div className="cart-item-ctrl">
                    <button className="qty-btn sm" onClick={() => item.quantity > 1 ? onUpdateQty(item.cart_item_id, item.quantity - 1) : onDeleteItem(item.cart_item_id)}>
                      <Minus size={12} />
                    </button>
                    <span className="qty-num sm">{item.quantity}</span>
                    <button className="qty-btn sm" onClick={() => onUpdateQty(item.cart_item_id, item.quantity + 1)}>
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {cartItems.length > 0 && (
          <div className="cart-footer">
            <div className="cart-delivery-info">
              <Truck size={14} color="#10b981" />
              <span>Estimasi pengiriman 25–35 menit</span>
            </div>
            <div className="cart-summary">
              <div className="summary-row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <div className="summary-row"><span>Ongkos Kirim</span><span>{formatPrice(deliveryFee)}</span></div>
              <div className="summary-row total"><span>Total Bayar</span><span>{formatPrice(subtotal + deliveryFee)}</span></div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-ghost" onClick={onClose}>Lanjut Belanja</button>
              <button className="btn-checkout" onClick={onCheckout}>
                Checkout <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ message, type }) {
  if (!message) return null;
  return (
    <div className={`toast toast-${type}`}>
      {type === 'success' ? <Check size={15} /> : <X size={15} />}
      {message}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [toast, setToast] = useState({ msg: '', type: 'success' });
  const [scrolled, setScrolled] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [navActive, setNavActive] = useState('home');

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3000);
  }

  function toggleWishlist(id) {
    setWishlist(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch('/user/home');
        setHomeData(data.data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const loadCart = useCallback(async () => {
    try {
      const data = await apiFetch('/cart');
      setCartItems(data.data || []);
    } catch { }
  }, []);

  useEffect(() => { loadCart(); }, [loadCart]);

  async function handleAddToCart(productId, sizeId, quantity = 1) {
    try {
      await apiFetch('/cart', { method: 'POST', body: JSON.stringify({ product_id: productId, size_id: sizeId, quantity }) });
      await loadCart();
      showToast('Berhasil ditambahkan ke keranjang! 🎉');
    } catch (e) {
      showToast(e.message || 'Gagal menambahkan ke keranjang', 'error');
      throw e;
    }
  }

  async function handleUpdateQty(cartItemId, qty) {
    try {
      await apiFetch('/cart', { method: 'PUT', body: JSON.stringify({ cart_item_id: cartItemId, quantity: qty }) });
      await loadCart();
    } catch (e) { showToast(e.message, 'error'); }
  }

  async function handleDeleteItem(cartItemId) {
    try {
      await apiFetch(`/cart/${cartItemId}`, { method: 'DELETE' });
      await loadCart();
      showToast('Item dihapus dari keranjang');
    } catch (e) { showToast(e.message, 'error'); }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    window.location.href = '/login';
  }

  const products = homeData?.products || [];
  const categories = ['Semua', ...(homeData?.categories?.map(c => c.name) || [])];

  const filtered = products.filter(p => {
    const matchCat = activeCategory === 'Semua' || p.category === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const user = homeData?.user;
  const popularBanners = products.filter(p => p.is_popular);

  if (loading) return (
    <div className="loading-screen">
      <div className="loader-wrap">
        <div className="loader-plate">🍽️</div>
        <div className="loader-ring" />
      </div>
      <p className="loading-title">Foodzzy</p>
      <p className="loading-text">Menyiapkan hidangan lezat untuk kamu...</p>
    </div>
  );

  if (error) return (
    <div className="loading-screen">
      <span style={{ fontSize: 52 }}>⚠️</span>
      <p style={{ color: '#ef4444', fontWeight: 700, fontSize: 16 }}>Gagal memuat data menu</p>
      <p style={{ color: '#9ca3af', fontSize: 13 }}>{error}</p>
      <button className="btn-confirm" style={{ marginTop: 16, maxWidth: 180 }} onClick={() => window.location.reload()}>
        Coba Lagi
      </button>
    </div>
  );

  return (
    <>
      <style>{CSS}</style>

      {/* ── NAVBAR ── */}
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-inner">
          <div className="nav-brand">
            <div className="brand-logo">
              <ChefHat size={22} color="#fff" />
            </div>
            <div className="brand-text">
              <span className="brand-name">Foodzzy</span>
              <span className="brand-tagline">Fast &amp; Fresh</span>
            </div>
          </div>

          <div className="nav-search-wrap">
            <div className="nav-search">
              <Search size={16} color="#93c5fd" />
              <input
                className="search-input"
                placeholder="Mau makan atau minum apa hari ini?..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{ color: '#9ca3af', display: 'flex' }} aria-label="Hapus pencarian">
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="nav-actions">
            <div className="nav-location">
              <MapPin size={14} color="#60a5fa" />
              <span>Antar ke sini</span>
            </div>

            <button className="nav-cart-btn" onClick={() => setCartOpen(true)}>
              <ShoppingBag size={18} />
              {cartItems.length > 0 && <span className="cart-count">{cartItems.length}</span>}
              <span className="nav-cart-label">Keranjang</span>
            </button>

            <button className="btn-history" onClick={() => window.location.href = '/history'}>
              <History size={16} />
              <span>Riwayat</span>
            </button>

            <div className="nav-divider" />

          <Link href="/home/profile" className="nav-user" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="user-avatar">
              {user?.profile_image
                ? <img src={user.profile_image} alt={user.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                : <User size={16} color="#fff" />}
            </div>
            <div className="user-meta">
              <span className="user-greeting">Halo,</span>
              <span className="user-name">{user?.name || 'Pelanggan'}</span>
            </div>
          </Link>

            <button className="btn-logout" onClick={handleLogout}>
              <LogOut size={15} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="main">
        {/* ── HERO ── */}
        <section className="hero-section">
          <HeroCarousel items={popularBanners} />
        </section>

        {/* ── PROMO STRIP ── */}
        <PromoBannerStrip />

        {/* ── STATS BAR ── */}
        <StatsBar />

        {/* ── PRODUCTS ── */}
        <section className="content-section">
          <div className="section-header">
            <div className="section-title-wrap">
              <div className="section-icon-wrap">
                <UtensilsCrossed size={20} color="#2563eb" />
              </div>
              <div>
                <h2 className="section-title">
                  {search
                    ? <><span className="accent">"{search}"</span></>
                    : activeCategory === 'Semua' ? 'Semua Menu Kami' : activeCategory}
                </h2>
                <p className="section-sub">{filtered.length} hidangan tersedia</p>
              </div>
            </div>

            <div className="cat-scroll">
              {categories.map(cat => (
                <button
                  key={cat}
                  className={`cat-chip ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  <span className="chip-icon">{getCategoryEmoji(cat)}</span>
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <p className="empty-title">Menu tidak ditemukan</p>
              <p className="empty-sub">Coba cari hidangan lain atau reset filter</p>
              <button className="cat-chip active" style={{ marginTop: 16 }} onClick={() => { setSearch(''); setActiveCategory('Semua'); }}>
                Tampilkan semua menu
              </button>
            </div>
          ) : (
            <div className="products-grid">
              {filtered.map((p, idx) => (
                <div key={p.id} className="card-appear" style={{ animationDelay: `${idx * 40}ms` }}>
                  <ProductCard
                    product={p}
                    onAddToCart={setSelectedProduct}
                    isWishlisted={wishlist.includes(p.id)}
                    onToggleWishlist={toggleWishlist}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* ── BOTTOM NAV (Mobile) ── */}
      <nav className="bottom-nav">
        {[
          { id: 'home', icon: <Home size={20} />, label: 'Beranda' },
          { id: 'menu', icon: <Grid3x3 size={20} />, label: 'Menu' },
          { id: 'cart', icon: <ShoppingBag size={20} />, label: 'Keranjang', badge: cartItems.length },
          { id: 'history', icon: <History size={20} />, label: 'Riwayat' },
          { id: 'profile', icon: <User size={20} />, label: 'Profil' },
        ].map(item => (
          <button
            key={item.id}
            className={`bottom-nav-item ${navActive === item.id ? 'active' : ''}`}
            onClick={() => {
              setNavActive(item.id);
              if (item.id === 'cart') setCartOpen(true);
              if (item.id === 'history') window.location.href = '/history';
            }}
          >
            <span className="bottom-nav-icon-wrap">
              {item.icon}
              {item.badge > 0 && <span className="bottom-nav-badge">{item.badge}</span>}
            </span>
            <span className="bottom-nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* ── PRODUCT MODAL ── */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          toast={showToast}
          isWishlisted={wishlist.includes(selectedProduct.id)}
          onToggleWishlist={toggleWishlist}
        />
      )}

      {/* ── CART SIDEBAR ── */}
      <CartSidebar
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        products={products}
        onUpdateQty={handleUpdateQty}
        onDeleteItem={handleDeleteItem}
        onCheckout={() => { setCartOpen(false); window.location.href = '/checkout'; }}
      />

      {/* ── FAB CART (Mobile) ── */}
      {cartItems.length > 0 && !cartOpen && (
        <button className="fab-cart" onClick={() => setCartOpen(true)}>
          <ShoppingBag size={18} />
          <span>Keranjang ({cartItems.length})</span>
          <span className="fab-total">
            {formatPrice(cartItems.reduce((s, i) => s + parseFloat(i.subtotal || 0), 0))}
          </span>
        </button>
      )}

      <Toast message={toast.msg} type={toast.type} />
    </>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #f0f7ff;
    color: #1e293b;
    -webkit-font-smoothing: antialiased;
  }
  button { cursor: pointer; border: none; background: none; font-family: inherit; }
  input, textarea { font-family: inherit; }
  img { max-width: 100%; display: block; }

  /* ── KEYFRAMES ── */
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; } to { opacity: 1; }
  }
  @keyframes slideUp {
    from { transform: translateY(60px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
  @keyframes slideInRight {
    from { transform: translateX(100%); } to { transform: translateX(0); }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.85); }
  }
  @keyframes spin {
    from { transform: rotate(0deg); } to { transform: rotate(360deg); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    33% { transform: translateY(-12px) rotate(120deg); }
    66% { transform: translateY(-6px) rotate(240deg); }
  }
  @keyframes scaleIn {
    from { transform: scale(0.85); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes popIn {
    from { transform: translateX(-50%) scale(0.7); opacity: 0; }
    to { transform: translateX(-50%) scale(1); opacity: 1; }
  }
  @keyframes toastIn {
    from { opacity: 0; transform: translateX(-50%) translateY(12px) scale(0.92); }
    to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
  }
  @keyframes cardAppear {
    from { opacity: 0; transform: translateY(24px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes heroPulseRing {
    0% { transform: scale(0.9); opacity: 0.6; }
    100% { transform: scale(1.3); opacity: 0; }
  }
  @keyframes dotBlink {
    0%, 100% { opacity: 1; } 50% { opacity: 0.3; }
  }
  @keyframes loaderSpin {
    from { transform: rotate(0deg); } to { transform: rotate(360deg); }
  }
  @keyframes plateFloat {
    0%, 100% { transform: translateY(0) rotate(-5deg); }
    50% { transform: translateY(-14px) rotate(5deg); }
  }

  /* ── PARTICLES ── */
  .particles-container {
    position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 0;
  }
  .particle {
    position: absolute; width: 8px; height: 8px; border-radius: 50%;
    background: rgba(255,255,255,0.12);
    animation: float 6s ease-in-out infinite;
  }
  .particle-1 { top: 15%; left: 10%; animation-delay: 0s; width: 6px; height: 6px; }
  .particle-2 { top: 70%; left: 5%; animation-delay: 1s; width: 10px; height: 10px; }
  .particle-3 { top: 30%; left: 30%; animation-delay: 2s; width: 5px; height: 5px; }
  .particle-4 { top: 80%; left: 40%; animation-delay: 0.5s; width: 8px; height: 8px; }
  .particle-5 { top: 10%; left: 60%; animation-delay: 1.5s; width: 12px; height: 12px; }
  .particle-6 { top: 60%; left: 75%; animation-delay: 2.5s; width: 6px; height: 6px; }
  .particle-7 { top: 40%; left: 85%; animation-delay: 3s; width: 9px; height: 9px; }
  .particle-8 { top: 90%; left: 90%; animation-delay: 0.8s; width: 7px; height: 7px; }

  /* ── NAVBAR ── */
  .navbar {
    position: sticky; top: 0; z-index: 100;
    background: rgba(255,255,255,0.96);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid rgba(37,99,235,0.08);
    transition: box-shadow 0.25s, border-color 0.25s;
  }
  .navbar.scrolled {
    box-shadow: 0 4px 24px rgba(37,99,235,0.1);
    border-bottom-color: rgba(37,99,235,0.12);
  }
  .nav-inner {
    max-width: 100%;
    margin: 0 auto;
    display: flex; align-items: center; gap: 16px;
    padding: 0 32px;
    height: 68px;
  }
  .nav-brand { display: flex; align-items: center; gap: 10px; flex-shrink: 0; text-decoration: none; }
  .brand-logo {
    width: 42px; height: 42px; border-radius: 14px;
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 4px 14px rgba(37,99,235,0.35);
    transition: transform 0.2s;
  }
  .brand-logo:hover { transform: rotate(-5deg) scale(1.05); }
  .brand-text { display: flex; flex-direction: column; line-height: 1.1; }
  .brand-name { font-size: 18px; font-weight: 900; color: #1e3a8a; letter-spacing: -0.5px; }
  .brand-tagline { font-size: 10px; font-weight: 700; color: #2563eb; text-transform: uppercase; letter-spacing: 1px; }

  .nav-search-wrap { flex: 1; max-width: 480px; }
  .nav-search {
    display: flex; align-items: center; gap: 10px;
    background: #f0f7ff; border-radius: 14px;
    padding: 0 14px; height: 44px;
    border: 1.5px solid #bfdbfe;
    transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
  }
  .nav-search:focus-within {
    border-color: #2563eb;
    background: #fff;
    box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
  }
  .search-input { flex: 1; border: none; background: none; outline: none; font-size: 14px; color: #1e293b; }
  .search-input::placeholder { color: #93c5fd; }

  .nav-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; flex-shrink: 0; }

  .nav-location {
    display: none; align-items: center; gap: 5px;
    font-size: 12px; color: #60a5fa; font-weight: 600;
    background: #eff6ff; padding: 6px 12px; border-radius: 20px;
    border: 1px solid #bfdbfe;
  }
  @media (min-width: 1100px) { .nav-location { display: flex; } }

  .nav-cart-btn {
    position: relative;
    display: flex; align-items: center; gap: 7px;
    padding: 9px 16px; border-radius: 12px;
    background: #2563eb; color: #fff;
    font-size: 13px; font-weight: 700;
    transition: all 0.2s;
    box-shadow: 0 4px 14px rgba(37,99,235,0.35);
  }
  .nav-cart-btn:hover { background: #1d4ed8; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(37,99,235,0.45); }
  .nav-cart-btn:active { transform: translateY(0); }
  .cart-count {
    position: absolute; top: -6px; right: -6px;
    background: #ef4444; color: #fff; border-radius: 999px;
    font-size: 10px; font-weight: 800; min-width: 18px; height: 18px;
    display: flex; align-items: center; justify-content: center; padding: 0 4px;
    border: 2px solid #fff;
    animation: scaleIn 0.3s cubic-bezier(0.34,1.56,0.64,1);
  }
  .nav-cart-label { display: none; }
  @media (min-width: 900px) { .nav-cart-label { display: inline; } }

  .btn-history {
    display: flex; align-items: center; gap: 6px;
    font-size: 13px; font-weight: 600; color: #3b82f6;
    padding: 8px 14px; border-radius: 12px;
    border: 1.5px solid #bfdbfe; background: #eff6ff;
    transition: all 0.2s;
  }
  .btn-history:hover { background: #2563eb; color: #fff; border-color: #2563eb; }
  .btn-history span { display: none; }
  @media (min-width: 900px) { .btn-history span { display: inline; } }

  .nav-divider { width: 1px; height: 28px; background: #e2e8f0; }

  .nav-user { display: flex; align-items: center; gap: 10px; }
  .user-avatar {
    width: 38px; height: 38px; border-radius: 50%;
    background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 2px 10px rgba(37,99,235,0.3);
    border: 2px solid #fff;
  }
  .user-meta { display: none; flex-direction: column; line-height: 1.2; }
  @media (min-width: 1100px) { .user-meta { display: flex; } }
  .user-greeting { font-size: 10px; color: #94a3b8; font-weight: 500; }
  .user-name { font-size: 13px; font-weight: 800; color: #1e293b; }

  .btn-logout {
    display: flex; align-items: center; gap: 5px;
    font-size: 12px; font-weight: 600; color: #94a3b8;
    padding: 7px 12px; border-radius: 10px;
    border: 1.5px solid transparent;
    transition: all 0.2s;
  }
  .btn-logout:hover { background: #fef2f2; color: #ef4444; border-color: #fecaca; }
  .btn-logout span { display: none; }
  @media (min-width: 1024px) { .btn-logout span { display: inline; } }

  /* ── MAIN ── */
  .main {
    max-width: 100%;
    margin: 0 auto;
    padding: 0 32px 120px;
  }

  /* ── HERO ── */
  .hero-section { padding: 24px 0 0; }
  .hero-carousel {
    position: relative; border-radius: 28px; overflow: hidden;
    height: 400px;
    box-shadow: 0 20px 60px rgba(37,99,235,0.2);
  }
  .hero-slide {
    position: absolute; inset: 0;
    display: flex; align-items: center;
    padding: 48px 56px;
    opacity: 1;
    transition: opacity 0.6s ease;
  }
  .hero-slide.animating-next { animation: fadeIn 0.6s ease forwards; }
  .hero-slide.animating-prev { animation: fadeIn 0.6s ease forwards; }

  /* Decorative circles */
  .hero-circle {
    position: absolute; border-radius: 50%;
    background: rgba(255,255,255,0.04);
    pointer-events: none;
  }
  .hero-circle-1 { width: 400px; height: 400px; top: -150px; right: -80px; }
  .hero-circle-2 { width: 250px; height: 250px; bottom: -100px; left: -50px; background: rgba(255,255,255,0.06); }
  .hero-circle-3 { width: 150px; height: 150px; top: 40px; left: 35%; background: rgba(255,255,255,0.03); }

  .hero-content { flex: 1; position: relative; z-index: 1; max-width: 520px; animation: fadeInUp 0.6s ease; }
  .hero-tag-wrap {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.25);
    border-radius: 999px; padding: 5px 14px; margin-bottom: 18px;
    backdrop-filter: blur(8px);
  }
  .hero-tag-dot {
    width: 7px; height: 7px; border-radius: 50%; background: #86efac;
    animation: dotBlink 1.5s ease-in-out infinite;
  }
  .hero-tag-text { font-size: 11px; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: 1px; }

  .hero-title {
    display: flex; flex-direction: column;
    font-size: 50px; font-weight: 900; color: #fff;
    line-height: 1.05; letter-spacing: -1.5px; margin-bottom: 16px;
  }
  .hero-title-line { display: block; }
  .hero-sub { font-size: 14px; color: rgba(255,255,255,0.72); line-height: 1.7; margin-bottom: 28px; max-width: 380px; }

  .hero-actions { display: flex; align-items: center; gap: 14px; margin-bottom: 28px; }
  .hero-cta {
    display: flex; align-items: center; gap: 8px;
    padding: 13px 26px; border-radius: 14px;
    background: #fff; color: #1d4ed8;
    font-size: 14px; font-weight: 800;
    transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
  }
  .hero-cta:hover { background: #f0f9ff; transform: translateY(-2px); box-shadow: 0 8px 28px rgba(0,0,0,0.25); }
  .hero-badge {
    padding: 8px 18px; border-radius: 12px;
    background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2);
    color: #fff; font-size: 13px; font-weight: 800; letter-spacing: 0.5px;
    backdrop-filter: blur(8px);
  }

  .hero-stats { display: flex; align-items: center; gap: 16px; }
  .hero-stat { display: flex; flex-direction: column; }
  .hero-stat strong { font-size: 18px; font-weight: 900; color: #fff; line-height: 1; }
  .hero-stat span { font-size: 11px; color: rgba(255,255,255,0.6); margin-top: 2px; }
  .hero-stat-divider { width: 1px; height: 32px; background: rgba(255,255,255,0.2); }

  .hero-img-wrap {
    position: relative; flex-shrink: 0;
    width: 340px; height: 320px;
    display: flex; align-items: center; justify-content: center;
    z-index: 1;
  }
  .hero-img-ring {
    position: absolute; border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,0.15);
    animation: heroPulseRing 3s ease-out infinite;
  }
  .hero-img-ring-1 { width: 100%; height: 100%; }
  .hero-img-ring-2 { width: 80%; height: 80%; animation-delay: 1.5s; }
  .hero-img {
    width: 280px; height: 280px; object-fit: cover;
    border-radius: 24px;
    box-shadow: 0 24px 60px rgba(0,0,0,0.3);
    position: relative; z-index: 1;
    transition: transform 0.5s ease;
    animation: scaleIn 0.6s cubic-bezier(0.34,1.56,0.64,1);
  }
  .hero-img:hover { transform: scale(1.03) rotate(1deg); }
  .hero-img-badge {
    position: absolute; bottom: 16px; right: 0;
    background: #fff; border-radius: 12px;
    padding: 8px 14px; display: flex; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 800; color: #1e293b;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    z-index: 2; animation: fadeInUp 0.8s ease 0.3s both;
  }

  .hero-arrow {
    position: absolute; top: 50%; transform: translateY(-50%); z-index: 10;
    width: 42px; height: 42px; border-radius: 50%;
    background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.2);
    color: #fff; display: flex; align-items: center; justify-content: center;
    transition: all 0.2s; backdrop-filter: blur(8px);
  }
  .hero-arrow:hover { background: rgba(255,255,255,0.9); color: #2563eb; transform: translateY(-50%) scale(1.05); }
  .hero-arrow.left { left: 16px; }
  .hero-arrow.right { right: 16px; }
  .hero-dots {
    position: absolute; bottom: 20px; left: 56px;
    display: flex; gap: 6px; z-index: 10;
  }
  .hero-dot {
    width: 7px; height: 7px; border-radius: 50%;
    background: rgba(255,255,255,0.35);
    transition: all 0.3s; cursor: pointer;
  }
  .hero-dot.active { width: 24px; border-radius: 4px; background: #fff; }

  /* ── PROMO STRIP ── */
  .promo-strip {
    display: flex; gap: 12px; margin: 16px 0;
    overflow-x: auto; scrollbar-width: none;
  }
  .promo-strip::-webkit-scrollbar { display: none; }
  .promo-item {
    flex-shrink: 0; display: flex; align-items: center; gap: 10px;
    padding: 11px 16px; border-radius: 14px; border: 1px solid;
    cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
    animation: fadeInUp 0.5s ease both;
  }
  .promo-item:nth-child(1) { animation-delay: 0s; }
  .promo-item:nth-child(2) { animation-delay: 0.1s; }
  .promo-item:nth-child(3) { animation-delay: 0.2s; }
  .promo-item:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
  .promo-emoji { font-size: 18px; }
  .promo-text { font-size: 13px; font-weight: 600; color: #374151; white-space: nowrap; }

  /* ── STATS BAR ── */
  .stats-bar {
    display: grid; grid-template-columns: repeat(4, 1fr);
    background: #fff; border-radius: 20px; margin: 0 0 20px;
    border: 1px solid #e2e8f0; overflow: hidden;
    box-shadow: 0 4px 24px rgba(0,0,0,0.04);
    animation: fadeInUp 0.5s ease 0.1s both;
  }
  .stat-item {
    display: flex; align-items: center; gap: 14px; padding: 20px 22px;
    border-right: 1px solid #f1f5f9; transition: background 0.2s;
  }
  .stat-item:last-child { border-right: none; }
  .stat-item:hover { background: var(--stat-bg, #f8fafc); }
  .stat-icon-wrap {
    width: 44px; height: 44px; border-radius: 12px;
    background: var(--stat-bg, #f8fafc); border: 1px solid #e2e8f0;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: transform 0.2s;
  }
  .stat-item:hover .stat-icon-wrap { transform: rotate(-5deg) scale(1.05); }
  .stat-value { font-size: 14px; font-weight: 800; color: #1e293b; margin-bottom: 2px; }
  .stat-label { font-size: 11px; color: #94a3b8; font-weight: 500; }

  /* ── CONTENT SECTION ── */
  .content-section {
    background: #fff; border-radius: 24px; padding: 32px;
    border: 1px solid #e2e8f0;
    box-shadow: 0 4px 24px rgba(0,0,0,0.04);
    animation: fadeInUp 0.5s ease 0.2s both;
  }
  .section-header { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
  .section-title-wrap { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
  .section-icon-wrap {
    width: 44px; height: 44px; border-radius: 14px;
    background: #eff6ff; border: 1px solid #bfdbfe;
    display: flex; align-items: center; justify-content: center;
  }
  .section-title { font-size: 22px; font-weight: 900; color: #1e293b; letter-spacing: -0.5px; }
  .section-sub { font-size: 13px; color: #94a3b8; margin-top: 2px; font-weight: 500; }
  .accent { color: #2563eb; }

  /* ── CATEGORIES ── */
  .cat-scroll {
    flex: 1; display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px;
    scrollbar-width: none; justify-content: flex-end;
  }
  .cat-scroll::-webkit-scrollbar { display: none; }
  .cat-chip {
    flex-shrink: 0; display: flex; align-items: center; gap: 6px;
    padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 600;
    background: #f8fafc; color: #475569;
    border: 1.5px solid #e2e8f0;
    transition: all 0.2s; white-space: nowrap;
  }
  .cat-chip:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; transform: translateY(-1px); }
  .cat-chip.active { background: #2563eb; color: #fff; border-color: #2563eb; box-shadow: 0 4px 14px rgba(37,99,235,0.3); }
  .chip-icon { font-size: 15px; }

  /* ── PRODUCTS GRID ── */
  .products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: 20px;
  }

  .card-appear {
    animation: cardAppear 0.5s cubic-bezier(0.34,1.2,0.64,1) both;
  }

  /* ── PRODUCT CARD ── */
  .product-card {
    background: #fff; border-radius: 20px; overflow: hidden;
    border: 1.5px solid #e2e8f0; cursor: pointer;
    transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.25s, border-color 0.25s;
  }
  .product-card:hover {
    transform: translateY(-6px) scale(1.01);
    box-shadow: 0 16px 40px rgba(37,99,235,0.12);
    border-color: #bfdbfe;
  }
  .card-img-wrap { position: relative; height: 165px; background: #f8fafc; overflow: hidden; }
  .card-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s ease; }
  .product-card:hover .card-img { transform: scale(1.06); }
  .card-emoji {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    font-size: 62px;
    background: linear-gradient(135deg, #eff6ff, #dbeafe);
  }
  .card-sold-out {
    position: absolute; inset: 0;
    background: rgba(0,0,0,0.55); color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 800; letter-spacing: 1px;
    backdrop-filter: blur(2px);
  }
  .card-top-row {
    position: absolute; top: 10px; left: 10px; right: 46px;
    display: flex; align-items: center; gap: 6px;
  }
  .card-cat-badge {
    background: rgba(255,255,255,0.92); color: #1e3a8a;
    border-radius: 8px; padding: 3px 9px; font-size: 10px; font-weight: 700;
    backdrop-filter: blur(6px);
    max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .card-hot-badge {
    display: flex; align-items: center; gap: 3px;
    background: rgba(239,68,68,0.9); color: #fff;
    border-radius: 8px; padding: 3px 8px; font-size: 10px; font-weight: 700;
    backdrop-filter: blur(6px);
  }
  .card-wishlist-btn {
    position: absolute; top: 10px; right: 10px;
    width: 32px; height: 32px; border-radius: 10px;
    background: rgba(255,255,255,0.92); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center;
    transition: transform 0.2s, background 0.2s;
    border: 1px solid rgba(0,0,0,0.06);
  }
  .card-wishlist-btn:hover { transform: scale(1.15); background: #fff; }
  .card-wishlist-btn.active { background: #fef2f2; }
  .card-add-btn {
    position: absolute; bottom: 10px; right: 10px;
    width: 34px; height: 34px; border-radius: 10px;
    background: #2563eb; color: #fff;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s;
    box-shadow: 0 4px 14px rgba(37,99,235,0.4);
    opacity: 0; transform: scale(0.8) translateY(4px);
  }
  .product-card:hover .card-add-btn { opacity: 1; transform: scale(1) translateY(0); }
  .card-add-btn:hover { background: #1d4ed8; transform: scale(1.1) !important; }
  .card-add-btn:disabled { background: #e2e8f0; color: #94a3b8; box-shadow: none; cursor: not-allowed; }

  .card-body { padding: 14px 16px 16px; }
  .card-name { font-size: 14px; font-weight: 800; color: #1e293b; margin-bottom: 5px; line-height: 1.3; }
  .card-desc {
    font-size: 11px; color: #94a3b8; margin-bottom: 12px;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    line-height: 1.5;
  }
  .card-footer { display: flex; align-items: flex-end; justify-content: space-between; }
  .card-rating { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
  .card-review-count { font-size: 10px; color: #94a3b8; margin-left: 2px; }
  .card-price { font-size: 16px; font-weight: 900; color: #2563eb; }
  .card-trending {
    display: flex; align-items: center; gap: 4px;
    font-size: 10px; font-weight: 700; color: #10b981;
    background: #f0fdf4; padding: 4px 8px; border-radius: 8px;
    border: 1px solid #bbf7d0;
  }

  /* ── EMPTY STATE ── */
  .empty-state {
    text-align: center; padding: 72px 24px;
    display: flex; flex-direction: column; align-items: center; gap: 8px;
  }
  .empty-icon { font-size: 60px; margin-bottom: 8px; animation: float 3s ease-in-out infinite; }
  .empty-title { font-size: 18px; font-weight: 800; color: #1e293b; }
  .empty-sub { font-size: 13px; color: #94a3b8; }

  /* ── MODAL ── */
  .modal-overlay {
    position: fixed; inset: 0; z-index: 200;
    background: rgba(15,23,42,0.6);
    backdrop-filter: blur(8px);
    display: flex; align-items: flex-end; justify-content: center;
    animation: fadeIn 0.2s ease;
  }
  .modal-box {
    background: #fff; border-radius: 28px 28px 0 0;
    width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto;
    animation: slideUp 0.35s cubic-bezier(0.34,1.3,0.64,1);
    position: relative;
  }
  .modal-close {
    position: absolute; top: 16px; right: 16px; z-index: 1;
    width: 34px; height: 34px; border-radius: 50%;
    background: rgba(0,0,0,0.07);
    display: flex; align-items: center; justify-content: center; color: #475569;
    transition: background 0.2s, transform 0.2s;
  }
  .modal-close:hover { background: rgba(0,0,0,0.12); transform: rotate(90deg); }
  .modal-wishlist-btn {
    position: absolute; top: 16px; left: 16px; z-index: 1;
    width: 34px; height: 34px; border-radius: 50%;
    background: rgba(255,255,255,0.9); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center;
    border: 1px solid rgba(0,0,0,0.08);
    transition: transform 0.2s;
  }
  .modal-wishlist-btn:hover { transform: scale(1.15); }
  .modal-img-wrap { height: 250px; background: #f8fafc; overflow: hidden; }
  .modal-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s; }
  .modal-img:hover { transform: scale(1.03); }
  .modal-emoji {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    font-size: 100px; background: linear-gradient(135deg, #eff6ff, #dbeafe);
  }
  .modal-content { padding: 22px 24px 0; }
  .modal-header-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .modal-cat-badge {
    background: #eff6ff; color: #1d4ed8;
    border-radius: 8px; padding: 4px 12px; font-size: 11px; font-weight: 700;
  }
  .modal-hot-badge {
    display: flex; align-items: center; gap: 4px;
    background: #fef2f2; color: #ef4444;
    border-radius: 8px; padding: 4px 10px; font-size: 11px; font-weight: 700;
  }
  .modal-title { font-size: 24px; font-weight: 900; color: #1e293b; margin-bottom: 8px; letter-spacing: -0.5px; }
  .modal-desc { font-size: 13px; color: #64748b; line-height: 1.7; margin-bottom: 14px; }
  .modal-rating-row { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; }
  .modal-rating-text { font-size: 13px; color: #64748b; font-weight: 500; }

  .modal-section { margin-bottom: 20px; }
  .modal-label {
    font-size: 11px; font-weight: 800; color: #94a3b8;
    text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px;
  }
  .size-options { display: flex; gap: 8px; flex-wrap: wrap; }
  .size-btn {
    padding: 10px 18px; border-radius: 12px; font-size: 13px; font-weight: 700;
    border: 1.5px solid #e2e8f0; color: #475569; transition: all 0.2s;
    display: flex; flex-direction: column; align-items: center; gap: 2px;
  }
  .size-btn:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; }
  .size-btn.active { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
  .size-extra { font-size: 10px; color: #94a3b8; }
  .size-btn.active .size-extra { color: #2563eb; }

  .qty-control { display: flex; align-items: center; gap: 14px; }
  .qty-btn {
    width: 38px; height: 38px; border-radius: 12px;
    border: 1.5px solid #e2e8f0; font-size: 18px; font-weight: 600;
    display: flex; align-items: center; justify-content: center; color: #475569;
    transition: all 0.2s;
  }
  .qty-btn:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff; transform: scale(1.05); }
  .qty-btn.sm { width: 28px; height: 28px; border-radius: 8px; }
  .qty-num { font-size: 18px; font-weight: 900; min-width: 28px; text-align: center; color: #1e293b; }
  .qty-num.sm { font-size: 13px; }

  .review-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .review-hint { font-size: 12px; color: #64748b; background: #f8fafc; padding: 10px 14px; border-radius: 12px; border: 1px solid #e2e8f0; }
  .review-toggle-btn {
    font-size: 12px; font-weight: 700; color: #2563eb;
    background: #eff6ff; padding: 7px 14px; border-radius: 999px;
    border: 1.5px solid #bfdbfe; transition: all 0.2s;
  }
  .review-toggle-btn:hover { background: #2563eb; color: #fff; border-color: #2563eb; }
  .review-form { background: #f8fafc; border-radius: 16px; padding: 16px; margin-bottom: 16px; border: 1px solid #e2e8f0; }
  .review-stars-input { display: flex; gap: 6px; margin-bottom: 12px; }
  .star-input-btn { transition: transform 0.2s; }
  .star-input-btn:hover { transform: scale(1.2); }
  .review-textarea {
    width: 100%; border: 1.5px solid #e2e8f0; border-radius: 12px;
    padding: 12px; font-size: 13px; resize: vertical; outline: none; background: #fff;
    transition: border-color 0.2s;
  }
  .review-textarea:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
  .review-upload-btn {
    display: inline-block; margin-top: 10px; font-size: 12px; font-weight: 700;
    color: #2563eb; background: #eff6ff; padding: 8px 14px; border-radius: 10px;
    cursor: pointer; border: 1.5px solid #bfdbfe; transition: all 0.2s;
  }
  .review-upload-btn:hover { background: #2563eb; color: #fff; }
  .review-file-preview { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
  .review-file-chip {
    display: flex; align-items: center; justify-content: space-between;
    background: #fff; border: 1px solid #e2e8f0; border-radius: 10px;
    padding: 6px 12px; font-size: 11px; color: #475569;
  }
  .review-file-chip button { color: #94a3b8; display: flex; transition: color 0.2s; }
  .review-file-chip button:hover { color: #ef4444; }

  .review-list { display: flex; flex-direction: column; gap: 14px; }
  .review-empty { font-size: 12px; color: #94a3b8; text-align: center; padding: 16px; }
  .review-item { border-bottom: 1px solid #f1f5f9; padding-bottom: 14px; }
  .review-item:last-child { border-bottom: none; padding-bottom: 0; }
  .review-item-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .review-avatar {
    width: 34px; height: 34px; border-radius: 50%; overflow: hidden;
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-weight: 800; font-size: 14px; flex-shrink: 0;
  }
  .review-avatar img { width: 100%; height: 100%; object-fit: cover; }
  .review-user-name { font-size: 13px; font-weight: 700; color: #1e293b; }
  .review-comment { font-size: 13px; color: #475569; line-height: 1.6; }
  .review-media-grid { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .review-media-thumb { width: 88px; height: 88px; object-fit: cover; border-radius: 12px; border: 1px solid #e2e8f0; }

  .modal-footer {
    position: sticky; bottom: 0; background: #fff;
    border-top: 1px solid #f1f5f9; padding: 18px 24px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    margin: 16px -24px 0;
    box-shadow: 0 -4px 20px rgba(0,0,0,0.06);
  }
  .modal-total-label { font-size: 11px; color: #94a3b8; margin-bottom: 3px; font-weight: 500; }
  .modal-total { font-size: 24px; font-weight: 900; color: #2563eb; }
  .btn-confirm {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    flex: 1; padding: 14px 22px; border-radius: 14px;
    background: #2563eb; color: #fff; font-size: 14px; font-weight: 800;
    transition: all 0.2s; white-space: nowrap;
    box-shadow: 0 4px 16px rgba(37,99,235,0.35);
  }
  .btn-confirm:hover { background: #1d4ed8; transform: translateY(-1px); box-shadow: 0 6px 22px rgba(37,99,235,0.45); }
  .btn-confirm:active { transform: translateY(0); }
  .btn-confirm:disabled { background: #e2e8f0; color: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; }

  /* ── CART SIDEBAR ── */
  .cart-backdrop {
    position: fixed; inset: 0; z-index: 150;
    background: rgba(15,23,42,0.5); opacity: 0; pointer-events: none;
    transition: opacity 0.3s;
    backdrop-filter: blur(4px);
  }
  .cart-backdrop.visible { opacity: 1; pointer-events: all; }
  .cart-sidebar {
    position: fixed; right: 0; top: 0; bottom: 0; z-index: 151;
    width: 400px; max-width: 100vw; background: #fff;
    box-shadow: -12px 0 50px rgba(0,0,0,0.12);
    display: flex; flex-direction: column;
    transform: translateX(110%);
    transition: transform 0.35s cubic-bezier(0.4,0,0.2,1);
    border-left: 1px solid #e2e8f0;
  }
  .cart-sidebar.open { transform: translateX(0); }
  .cart-header {
    padding: 22px 20px 18px;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid #f1f5f9;
    background: linear-gradient(to bottom, #eff6ff, #fff);
  }
  .cart-header-left { display: flex; align-items: center; gap: 12px; }
  .cart-title { font-size: 18px; font-weight: 900; color: #1e293b; }
  .cart-subtitle { font-size: 12px; color: #64748b; margin-top: 2px; font-weight: 500; }
  .cart-close {
    width: 34px; height: 34px; border-radius: 50%; background: #f1f5f9;
    display: flex; align-items: center; justify-content: center; color: #475569;
    transition: background 0.2s, transform 0.2s;
  }
  .cart-close:hover { background: #e2e8f0; transform: rotate(90deg); }

  .cart-empty {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 8px;
  }
  .cart-empty-icon { animation: float 3s ease-in-out infinite; margin-bottom: 8px; }
  .cart-empty-title { font-size: 16px; font-weight: 800; color: #1e293b; }
  .cart-empty-sub { font-size: 13px; color: #94a3b8; }

  .cart-items { flex: 1; overflow-y: auto; padding: 12px 20px; }
  .cart-items::-webkit-scrollbar { width: 4px; }
  .cart-items::-webkit-scrollbar-track { background: #f8fafc; border-radius: 2px; }
  .cart-items::-webkit-scrollbar-thumb { background: #bfdbfe; border-radius: 2px; }

  .cart-item {
    display: flex; align-items: center; gap: 14px; padding: 14px 0;
    border-bottom: 1px solid #f8fafc;
    animation: fadeInUp 0.3s ease both;
  }
  .cart-item:last-child { border-bottom: none; }
  .cart-item-thumb-wrap { width: 52px; height: 52px; border-radius: 12px; overflow: hidden; flex-shrink: 0; border: 1px solid #e2e8f0; }
  .cart-item-thumb { width: 100%; height: 100%; object-fit: cover; }
  .cart-item-thumb-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 24px; background: #eff6ff; }
  .cart-item-info { flex: 1; }
  .cart-item-name { font-size: 13px; font-weight: 700; color: #1e293b; margin-bottom: 3px; }
  .cart-item-size { font-size: 11px; color: #94a3b8; margin-bottom: 5px; display: block; }
  .cart-item-price { font-size: 14px; font-weight: 900; color: #2563eb; }
  .cart-item-ctrl { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

  .cart-delivery-info {
    display: flex; align-items: center; gap: 8px;
    font-size: 12px; color: #10b981; font-weight: 600;
    background: #f0fdf4; padding: 8px 14px; border-radius: 10px;
    border: 1px solid #bbf7d0; margin-bottom: 14px;
  }
  .cart-footer { padding: 16px 20px; border-top: 1px solid #f1f5f9; background: #fff; }
  .cart-summary { margin-bottom: 14px; }
  .summary-row {
    display: flex; justify-content: space-between;
    font-size: 13px; color: #64748b; margin-bottom: 8px; font-weight: 500;
  }
  .summary-row.total {
    font-size: 18px; font-weight: 900; color: #1e293b;
    margin-top: 12px; padding-top: 12px;
    border-top: 2px dashed #e2e8f0;
  }
  .btn-ghost {
    padding: 12px 16px; border-radius: 12px; font-size: 13px; font-weight: 700;
    color: #475569; border: 1.5px solid #e2e8f0; transition: all 0.2s;
  }
  .btn-ghost:hover { background: #f8fafc; border-color: #cbd5e1; }
  .btn-checkout {
    flex: 2; padding: 14px; border-radius: 14px;
    background: #2563eb; color: #fff; font-size: 14px; font-weight: 800;
    display: flex; align-items: center; justify-content: center; gap: 4px;
    transition: all 0.2s;
    box-shadow: 0 4px 16px rgba(37,99,235,0.35);
  }
  .btn-checkout:hover { background: #1d4ed8; transform: translateY(-1px); }

  /* ── BOTTOM NAV ── */
  .bottom-nav {
    display: none;
    position: fixed; bottom: 0; left: 0; right: 0; z-index: 90;
    background: rgba(255,255,255,0.97); backdrop-filter: blur(20px);
    border-top: 1px solid #e2e8f0;
    padding: 8px 0 env(safe-area-inset-bottom, 8px);
    box-shadow: 0 -4px 20px rgba(0,0,0,0.08);
  }
  @media (max-width: 768px) { .bottom-nav { display: flex; } }
  .bottom-nav-item {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px;
    padding: 6px 4px; color: #94a3b8;
    transition: color 0.2s, transform 0.2s;
    position: relative;
  }
  .bottom-nav-item.active { color: #2563eb; }
  .bottom-nav-item.active .bottom-nav-icon-wrap { background: #eff6ff; }
  .bottom-nav-item:hover { transform: translateY(-2px); color: #2563eb; }
  .bottom-nav-icon-wrap {
    position: relative; width: 42px; height: 32px;
    display: flex; align-items: center; justify-content: center;
    border-radius: 12px; transition: background 0.2s;
  }
  .bottom-nav-badge {
    position: absolute; top: -4px; right: -2px;
    background: #ef4444; color: #fff; border-radius: 999px;
    font-size: 9px; font-weight: 800; min-width: 16px; height: 16px;
    display: flex; align-items: center; justify-content: center; padding: 0 3px;
    border: 2px solid #fff;
  }
  .bottom-nav-label { font-size: 10px; font-weight: 600; }

  /* ── FAB ── */
  .fab-cart {
    position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%); z-index: 100;
    background: #1e3a8a; color: #fff; border-radius: 999px;
    padding: 14px 24px; font-size: 13px; font-weight: 800;
    box-shadow: 0 8px 32px rgba(30,58,138,0.4);
    display: flex; align-items: center; gap: 8px;
    animation: popIn 0.4s cubic-bezier(0.34,1.56,0.64,1);
    white-space: nowrap;
  }
  @media (min-width: 769px) { .fab-cart { bottom: 28px; } }
  .fab-cart:hover { background: #1d4ed8; transform: translateX(-50%) translateY(-2px); }
  .fab-total {
    margin-left: 4px; padding-left: 12px; border-left: 1px solid rgba(255,255,255,0.25);
    color: #93c5fd; font-weight: 900;
  }

  /* ── TOAST ── */
  .toast {
    position: fixed; bottom: 100px; left: 50%; transform: translateX(-50%);
    z-index: 300; padding: 12px 20px; border-radius: 14px;
    font-size: 13px; font-weight: 700; white-space: nowrap;
    animation: toastIn 0.35s cubic-bezier(0.34,1.56,0.64,1);
    box-shadow: 0 8px 28px rgba(0,0,0,0.15);
    display: flex; align-items: center; gap: 8px;
  }
  .toast-success { background: #1e3a8a; color: #fff; }
  .toast-error { background: #fef2f2; color: #ef4444; border: 1.5px solid #fecaca; }

  /* ── LOADING ── */
  .loading-screen {
    min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 16px;
    background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  }
  .loader-wrap { position: relative; width: 80px; height: 80px; }
  .loader-plate {
    font-size: 36px; position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    animation: plateFloat 2s ease-in-out infinite;
    z-index: 1;
  }
  .loader-ring {
    position: absolute; inset: 0; border-radius: 50%;
    border: 3px solid transparent;
    border-top-color: #2563eb;
    border-right-color: #93c5fd;
    animation: loaderSpin 1s linear infinite;
  }
  .loading-title { font-size: 28px; font-weight: 900; color: #1e3a8a; letter-spacing: -1px; }
  .loading-text { font-size: 14px; font-weight: 500; color: #64748b; }

  /* ── RESPONSIVE ── */
  @media (max-width: 900px) {
    .nav-inner { padding: 0 18px; gap: 10px; }
    .nav-search-wrap { display: none; }
    .main { padding: 0 18px 140px; }
    .hero-carousel { height: 340px; }
    .hero-slide { padding: 32px 28px; }
    .hero-title { font-size: 36px; }
    .hero-img-wrap { width: 240px; height: 240px; }
    .hero-img { width: 220px; height: 220px; }
    .stats-bar { grid-template-columns: repeat(2,1fr); }
    .stat-item:nth-child(2) { border-right: none; }
    .stat-item:nth-child(3) { border-right: 1px solid #f1f5f9; }
    .section-header { flex-direction: column; align-items: flex-start; }
    .cat-scroll { justify-content: flex-start; }
  }
  @media (max-width: 600px) {
    .nav-inner { height: 58px; padding: 0 14px; }
    .brand-tagline { display: none; }
    .main { padding: 0 14px 140px; }
    .hero-carousel { height: auto; min-height: 280px; border-radius: 20px; }
    .hero-slide { flex-direction: column; padding: 28px 24px; gap: 16px; align-items: flex-start; }
    .hero-img-wrap { display: none; }
    .hero-title { font-size: 28px; }
    .hero-sub { font-size: 13px; max-width: 100%; }
    .hero-arrow { display: none; }
    .hero-dots { left: 24px; }
    .stats-bar { grid-template-columns: repeat(2,1fr); border-radius: 16px; margin: 14px 0; }
    .stat-item { padding: 14px 16px; gap: 10px; }
    .stat-icon-wrap { width: 36px; height: 36px; }
    .stat-value { font-size: 12px; }
    .content-section { border-radius: 20px; padding: 18px; }
    .products-grid { grid-template-columns: repeat(2,1fr); gap: 12px; }
    .card-img-wrap { height: 130px; }
    .cart-sidebar { width: 100vw; }
    .promo-strip { margin: 12px 0; }
    .hero-actions { gap: 10px; }
    .hero-cta { padding: 11px 20px; font-size: 13px; }
    .hero-stats { gap: 12px; }
    .hero-stat strong { font-size: 15px; }
    .btn-logout span, .btn-history span { display: none; }
  }
`;