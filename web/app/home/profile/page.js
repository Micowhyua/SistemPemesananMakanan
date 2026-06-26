"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence, animate } from "framer-motion";
import confetti from "canvas-confetti";
import {
  User,
  Package,
  Heart,
  Shield,
  LogOut,
  Star,
  Pencil,
  X,
  Check,
  Loader2,
  ShoppingBag,
  Wallet,
  MessageSquareText,
  AlertCircle,
  Trash2,
  ChevronDown,
  Search,
  Printer,
  Paperclip,
  Clock,
  CreditCard,
  ChefHat,
  Truck,
  CheckCircle2,
  XCircle,
  PlayCircle,
} from "lucide-react";

// ───────────────────────────────────────────────────────────────────────────
// Dependencies required for this file — install before using:
//   npm install framer-motion canvas-confetti
// ───────────────────────────────────────────────────────────────────────────

// CONFIG
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
// File statis (gambar produk, foto profil, media ulasan) biasanya di-serve
// dari root server, bukan di bawah /api — sesuaikan kalau strukturmu beda.
const STATIC_BASE = API_BASE.replace(/\/api\/?$/, "");

// NOTE: endpoint yang sudah DIKONFIRMASI cocok dengan controller kamu:
//   GET  /orders/history          → getOrderHistory / getMyOrders
//   GET  /orders/:id              → getOrderById
//   GET  /reviews/can-review/:id  → canReviewProduct
//   POST /reviews (multipart)     → addReview
//   GET  /reviews/wishlist/all    → getUserWishlist
// Endpoint di bawah ini masih DITEBAK, tolong dicek lagi path-nya:
//   PUT  /profile/password        → changePassword
//   GET  /profile/reviews         → getUserReviews
//   POST /reviews/wishlist/toggle → toggleWishlist
const ENDPOINTS = {
  profile: "/profile",
  updateProfile: "/profile",
  stats: "/profile/stats",
  changePassword: "/profile/password",
  orderHistory: "/orders/history",
  orderDetail: (id) => `/orders/${id}`,
  wishlist: "/reviews/wishlist/all",
  wishlistToggle: "/reviews/wishlist/toggle",
  reviews: "/profile/reviews",
  canReview: (productId) => `/reviews/can-review/${productId}`,
  addReview: "/reviews",
};

// ───────────────────────────────────────────────────────────────────────────
// HELPERS

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.message || "Permintaan gagal.");
  }
  return data;
}

function resolveMedia(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${STATIC_BASE}/${path.replace(/^\/+/, "")}`;
}

function formatPrice(price) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price || 0);
}

function formatDate(str, withTime = false) {
  if (!str) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(str));
}

function getInitials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function fireConfetti() {
  confetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 32,
    scalar: 0.85,
    origin: { y: 0.7 },
    colors: ["#1D4E89", "#3B82F6", "#93C5FD", "#FFFFFF"],
  });
}

// ─── MOTION PRESETS ──────────────────────────────────────────────────────────
const spring = { type: "spring", stiffness: 380, damping: 32 };
const fadeUp = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };
const staggerContainer = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const tapHover = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.96 } };

// ─── STATUS CONFIG (warna tetap mengikuti makna status, tema utama biru) ────
const STATUS_META = {
  Pending: { label: "Menunggu", icon: Clock, classes: "bg-amber-50 text-amber-700 border-amber-200" },
  Paid: { label: "Dibayar", icon: CreditCard, classes: "bg-blue-50 text-blue-700 border-blue-200" },
  Processing: { label: "Diproses", icon: ChefHat, classes: "bg-violet-50 text-violet-700 border-violet-200" },
  Shipped: { label: "Dikirim", icon: Truck, classes: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  Completed: { label: "Selesai", icon: CheckCircle2, classes: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  Cancelled: { label: "Dibatalkan", icon: XCircle, classes: "bg-red-50 text-red-700 border-red-200" },
};
function statusMeta(status) {
  return STATUS_META[status] || { label: status || "-", icon: Clock, classes: "bg-slate-50 text-slate-700 border-slate-200" };
}
const FILTER_TABS = [{ key: "all", label: "Semua" }, ...Object.keys(STATUS_META).map((k) => ({ key: k, label: STATUS_META[k].label }))];

// ─── CETAK STRUK ─────────────────────────────────────────────────────────────
function printReceipt(order) {
  const items = (order.items || [])
    .map(
      (item) => `
    <tr>
      <td style="padding:5px 0;border-bottom:1px dashed #eee">${item.product_name || item.name}${item.size ? ` (${item.size})` : ""}</td>
      <td style="text-align:center;padding:5px 8px;border-bottom:1px dashed #eee">x${item.quantity}</td>
      <td style="text-align:right;padding:5px 0;border-bottom:1px dashed #eee">${formatPrice(item.subtotal)}</td>
    </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Struk #${order.invoice_number}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Courier New',monospace;font-size:12px;color:#111;padding:20px;max-width:320px;margin:0 auto}
    .logo{text-align:center;font-size:22px;font-weight:900;margin-bottom:2px}
    .tagline{text-align:center;font-size:10px;color:#666;margin-bottom:14px}
    .divider{border:none;border-top:1px dashed #ccc;margin:10px 0}
    .invoice{text-align:center;font-weight:700;font-size:14px;margin:6px 0;background:#eff6ff;padding:6px;border-radius:4px}
    .info-row{display:flex;justify-content:space-between;margin:5px 0;font-size:11px}
    .label{color:#888}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    .total-row td{font-weight:900;font-size:15px;padding-top:10px}
    .total-row td:last-child{color:#1D4E89}
    .footer{text-align:center;font-size:10px;color:#888;margin-top:14px;line-height:1.8}
    .thanks{text-align:center;font-size:14px;font-weight:700;margin-top:12px}
    @media print{.print-btn{display:none}}
  </style></head><body>
  <div class="logo">Foodzzy</div>
  <div class="tagline">Restoran &amp; Kafe</div>
  <hr class="divider"/>
  <div class="invoice">${order.invoice_number}</div>
  <div class="info-row"><span class="label">Pelanggan</span><span>${order.customer_name || order.user_name || "—"}</span></div>
  <div class="info-row"><span class="label">Tanggal</span><span>${formatDate(order.created_at, true)}</span></div>
  <div class="info-row"><span class="label">Metode Bayar</span><span>${order.payment_method || "—"}</span></div>
  <hr class="divider"/>
  <table><tbody>${items}</tbody>
  <tfoot>
    <tr><td colspan="3"><hr class="divider" style="margin:8px 0"/></td></tr>
    <tr class="total-row">
      <td colspan="2">TOTAL BAYAR</td>
      <td style="text-align:right">${formatPrice(order.total_price)}</td>
    </tr>
  </tfoot></table>
  <hr class="divider"/>
  <div class="thanks">Terima kasih telah memesan!</div>
  <div class="footer">Simpan struk ini sebagai bukti pembayaran<br/><strong>Status: ${order.status}</strong></div>
  <div class="print-btn" style="text-align:center"><button onclick="window.print()" style="margin-top:14px;padding:9px 28px;background:#1D4E89;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:700">Cetak Struk</button></div>
  </body></html>`;

  const win = window.open("", "_blank", "width=400,height=650");
  win.document.write(html);
  win.document.close();
  win.focus();
}

// ───────────────────────────────────────────────────────────────────────────
// AMBIENT BACKGROUND — dekorasi halus, bukan distraksi

function AmbientBackground() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <motion.div
        className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-blue-200/40 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/3 -right-32 w-[24rem] h-[24rem] rounded-full bg-sky-200/40 blur-3xl"
        animate={{ x: [0, -30, 0], y: [0, -40, 0] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[-6rem] left-1/3 w-[22rem] h-[22rem] rounded-full bg-indigo-100/50 blur-3xl"
        animate={{ x: [0, 25, 0], y: [0, -20, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

// ─── ANIMATED NUMBER ─────────────────────────────────────────────────────────
function AnimatedNumber({ value, formatter }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(0, Number(value) || 0, {
      duration: 1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [value]);
  return <>{formatter ? formatter(display) : Math.round(display)}</>;
}

// ───────────────────────────────────────────────────────────────────────────
// SMALL UI PRIMITIVES

function Toast({ toast, onClose }) {
  const isError = toast?.type === "error";
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, x: 60, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 60, scale: 0.95 }}
          transition={spring}
          className={`fixed top-5 right-5 z-[200] flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg max-w-sm ${
            isError ? "bg-red-50 border-red-200 text-red-700" : "bg-blue-50 border-blue-200 text-blue-700"
          }`}
        >
          {isError ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <Check size={18} className="mt-0.5 shrink-0" />}
          <p className="text-sm font-medium leading-snug">{toast.message}</p>
          <button onClick={onClose} className="ml-auto shrink-0 opacity-60 hover:opacity-100">
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center text-center py-16 px-6"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center mb-4"
      >
        <Icon size={24} className="text-[#1D4E89]" />
      </motion.div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>
      {action}
    </motion.div>
  );
}

function SectionCard({ children, className = "" }) {
  return <div className={`bg-white rounded-3xl shadow-sm border border-slate-100 ${className}`}>{children}</div>;
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-500 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 rounded-2xl bg-slate-50 animate-pulse" />
      ))}
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-56 rounded-2xl bg-slate-50 animate-pulse" />
      ))}
    </div>
  );
}

function StatChip({ icon: Icon, label, value, formatter }) {
  return (
    <motion.div
      variants={fadeUp}
      className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 px-4 py-3.5 flex-1 min-w-[140px]"
    >
      <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4E89] shrink-0">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="font-bold text-slate-800 text-sm sm:text-base truncate">
          <AnimatedNumber value={value} formatter={formatter} />
        </p>
        <p className="text-xs text-slate-400">{label}</p>
      </div>
    </motion.div>
  );
}

function StatCard({ icon: Icon, label, value, formatter }) {
  return (
    <motion.div variants={fadeUp} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
      <SectionCard className="p-4 sm:p-5">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4E89] mb-3">
          <Icon size={18} />
        </div>
        <p className="text-slate-400 text-xs">{label}</p>
        <h1 className="font-bold text-[#1D4E89] text-xl sm:text-2xl">
          <AnimatedNumber value={value} formatter={formatter} />
        </h1>
      </SectionCard>
    </motion.div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between border-b border-slate-50 pb-2.5">
      <span className="text-slate-400">{label}</span>
      <span className="font-medium text-slate-700 text-right">{value}</span>
    </div>
  );
}

// ─── PILL TABS (indikator geser ala "magic motion") ──────────────────────────
function PillTabs({ tabs, activeKey, onChange, layoutId, pillClassName = "bg-[#1D4E89]", variant = "block" }) {
  return (
    <>
      {tabs.map((tab) => {
        const active = activeKey === tab.key ?? activeKey === tab.id;
        const key = tab.key ?? tab.id;
        const active2 = activeKey === key;
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`relative ${variant === "block" ? "shrink-0 lg:w-full" : "shrink-0"} text-left`}
          >
            {active2 && (
              <motion.div
                layoutId={layoutId}
                transition={spring}
                className={`absolute inset-0 rounded-xl ${pillClassName}`}
              />
            )}
            <span
              className={`relative z-10 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active2 ? "text-white" : "text-slate-600 hover:bg-blue-50"
              }`}
            >
              {tab.icon && <tab.icon size={16} />}
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`rounded-full px-1.5 text-[10px] ${active2 ? "bg-white/25" : "bg-slate-100 text-slate-500"}`}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// REVIEW MODAL — kasih rating, komentar, dan foto/video bukti

function ReviewModal({ item, onClose, onSuccess, showToast }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const access = await apiFetch(ENDPOINTS.canReview(item.product_id));
        if (!active) return;
        if (access.existingReview) {
          setExistingReview(access.existingReview);
          setRating(access.existingReview.rating);
          setComment(access.existingReview.comment || "");
        }
      } catch {
        /* silent — kalau gagal, anggap belum pernah review */
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [item.product_id]);

  useEffect(() => {
    const urls = files.map((f) => ({ url: URL.createObjectURL(f), isVideo: f.type.startsWith("video") }));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u.url));
  }, [files]);

  function handleFileChange(e) {
    const newFiles = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...newFiles].slice(0, 5));
    e.target.value = "";
  }
  function removeFile(idx) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submit() {
    if (!comment.trim() && files.length === 0) {
      showToast("error", "Tulis komentar atau lampirkan foto/video ulasanmu!");
      return;
    }
    setSubmitting(true);
    try {
      const token = getToken();
      const formData = new FormData();
      formData.append("product_id", item.product_id);
      formData.append("rating", rating);
      formData.append("comment", comment);
      files.forEach((f) => formData.append("media", f));

      const res = await fetch(`${API_BASE}${ENDPOINTS.addReview}`, {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Gagal mengirim ulasan");

      showToast("success", existingReview ? "Ulasan berhasil diperbarui!" : "Terima kasih atas ulasanmu!");
      fireConfetti();
      onSuccess?.();
      onClose();
    } catch (e) {
      showToast("error", e.message || "Gagal mengirim ulasan");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[150] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 16 }}
          transition={spring}
          className="bg-white rounded-3xl w-full max-w-md max-h-[85vh] overflow-y-auto relative p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-3 mb-5 pr-8">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center overflow-hidden shrink-0">
              {item.image ? (
                <img src={resolveMedia(item.image)} alt={item.product_name} className="w-full h-full object-cover" />
              ) : (
                <ShoppingBag size={20} className="text-[#1D4E89]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-slate-800 truncate">{item.product_name || item.name}</p>
              {item.size && <p className="text-xs text-slate-400">Varian: {item.size}</p>}
            </div>
          </div>

          {checking ? (
            <div className="py-8 text-center text-sm text-slate-400">Memuat status ulasan...</div>
          ) : (
            <>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                {existingReview ? "Edit Ulasanmu" : "Beri Rating"}
              </p>
              <div className="flex gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <motion.button
                    key={i}
                    onClick={() => setRating(i)}
                    whileTap={{ scale: 0.8 }}
                    animate={{ scale: i <= rating ? 1.08 : 1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className="p-0.5"
                  >
                    <Star size={26} className={i <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />
                  </motion.button>
                ))}
              </div>

              <textarea
                placeholder="Bagaimana pendapatmu tentang menu ini?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                className="w-full border border-slate-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-200 mb-3"
              />

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4E89] bg-blue-50 px-3 py-2 rounded-xl cursor-pointer hover:bg-blue-100">
                <Paperclip size={14} />
                Tambah Foto / Video (maks 5)
                <input type="file" accept="image/*,video/*" multiple onChange={handleFileChange} hidden />
              </label>

              <AnimatePresence>
                {previews.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-4 gap-2 mt-3 overflow-hidden"
                  >
                    {previews.map((p, i) => (
                      <motion.div
                        key={i}
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="relative aspect-square rounded-xl overflow-hidden bg-slate-100"
                      >
                        {p.isVideo ? (
                          <>
                            <video src={p.url} className="w-full h-full object-cover" muted />
                            <PlayCircle size={20} className="absolute inset-0 m-auto text-white drop-shadow" />
                          </>
                        ) : (
                          <img src={p.url} alt="" className="w-full h-full object-cover" />
                        )}
                        <button
                          onClick={() => removeFile(i)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center"
                        >
                          <X size={11} />
                        </button>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                {...tapHover}
                onClick={submit}
                disabled={submitting}
                className="w-full mt-5 flex items-center justify-center gap-2 bg-[#1D4E89] text-white py-3 rounded-xl text-sm font-semibold hover:bg-[#173f6f] disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {submitting ? "Mengirim..." : existingReview ? "Perbarui Ulasan" : "Kirim Ulasan"}
              </motion.button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// ORDER CARD — expand untuk lihat item, cetak struk, kasih ulasan per item

function OrderCard({ order, onReview }) {
  const [expanded, setExpanded] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [items, setItems] = useState(order.items || null);
  const [printing, setPrinting] = useState(false);

  const meta = statusMeta(order.status);
  const StatusIcon = meta.icon;
  const isCompleted = order.status === "Completed";

  const handleExpand = async () => {
    if (!expanded && !items) {
      setItemsLoading(true);
      try {
        const data = await apiFetch(ENDPOINTS.orderDetail(order.id));
        setItems((data.data || data.order || data).items || []);
      } catch {
        setItems([]);
      } finally {
        setItemsLoading(false);
      }
    }
    setExpanded((e) => !e);
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      let fullOrder = order;
      if (!items) {
        const data = await apiFetch(ENDPOINTS.orderDetail(order.id));
        fullOrder = data.data || data.order || data;
      } else {
        fullOrder = { ...order, items };
      }
      printReceipt(fullOrder);
    } catch {
      printReceipt(order);
    } finally {
      setPrinting(false);
    }
  };

  return (
    <motion.div
      variants={fadeUp}
      layout
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="border border-slate-100 rounded-2xl overflow-hidden hover:border-blue-100 hover:shadow-md"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold shrink-0 ${meta.classes}`}
          >
            <StatusIcon size={13} />
            {meta.label}
          </span>
          <div>
            <p className="font-mono text-sm font-semibold text-slate-800">{order.invoice_number}</p>
            <p className="text-xs text-slate-400 mt-0.5">{formatDate(order.created_at, true)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          <p className="font-bold text-[#1D4E89]">{formatPrice(order.total_price)}</p>
          <p className="text-xs text-slate-400 uppercase">{order.payment_method || "—"}</p>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="px-4 sm:px-5 overflow-hidden"
          >
            <div className="border-t border-dashed border-slate-200 pt-3 pb-2">
              {itemsLoading ? (
                <div className="flex items-center gap-2 py-2 text-sm text-slate-400">
                  <Loader2 size={15} className="animate-spin" />
                  Memuat item...
                </div>
              ) : (items || []).length === 0 ? (
                <p className="text-sm text-slate-400 py-2">Tidak ada item ditemukan.</p>
              ) : (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-2">
                  {(items || []).map((item, i) => (
                    <motion.div
                      key={i}
                      variants={fadeUp}
                      className="flex flex-wrap items-center gap-3 bg-slate-50 rounded-xl p-3"
                    >
                      <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center overflow-hidden shrink-0">
                        {item.image ? (
                          <img src={resolveMedia(item.image)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <ShoppingBag size={16} className="text-[#1D4E89]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{item.product_name || item.name}</p>
                        <p className="text-xs text-slate-400">
                          {item.size ? `${item.size} · ` : ""}x{item.quantity}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-[#1D4E89] shrink-0">{formatPrice(item.subtotal)}</p>
                      {isCompleted && item.product_id && (
                        <motion.button
                          {...tapHover}
                          onClick={() => onReview(item)}
                          className="w-full sm:w-auto flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1D4E89] bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100"
                        >
                          <Star size={12} />
                          Beri Ulasan
                        </motion.button>
                      )}
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-slate-50 bg-slate-50/60">
        <button
          onClick={handleExpand}
          className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          {expanded ? "Sembunyikan" : "Lihat Item"}
          <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={15} />
          </motion.span>
        </button>
        {isCompleted && (
          <motion.button
            {...tapHover}
            onClick={handlePrint}
            disabled={printing}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 border border-slate-200 bg-white px-3 py-1.5 rounded-lg hover:bg-slate-50 disabled:opacity-60"
          >
            {printing ? <Loader2 size={13} className="animate-spin" /> : <Printer size={13} />}
            Cetak Struk
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// TAB PANELS

function DashboardPanel({ profile, setProfile, stats, showToast }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    name: profile.name || "",
    phone: profile.phone || "",
    address: profile.address || "",
    profile_image: profile.profile_image || "",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast("error", "Nama tidak boleh kosong.");
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch(ENDPOINTS.updateProfile, { method: "PUT", body: JSON.stringify(form) });
      setProfile((prev) => ({ ...prev, ...res.data }));
      setIsEditing(false);
      showToast("success", "Profil berhasil diperbarui.");
    } catch (err) {
      showToast("error", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Package} label="Total Pesanan" value={stats?.orders?.total_orders || 0} />
        <StatCard icon={Heart} label="Wishlist" value={stats?.wishlist?.total_wishlist || 0} />
        <StatCard icon={MessageSquareText} label="Ulasan" value={stats?.reviews?.total_reviews || 0} />
        <StatCard icon={Wallet} label="Total Belanja" value={stats?.orders?.total_spent || 0} formatter={formatPrice} />
      </motion.div>

      <SectionCard className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-800">Informasi Profil</h2>
          {!isEditing && (
            <motion.button
              {...tapHover}
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 text-sm font-medium text-[#1D4E89] hover:text-[#173f6f]"
            >
              <Pencil size={15} />
              Edit
            </motion.button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!isEditing ? (
            <motion.div
              key="view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-3 text-sm"
            >
              <InfoRow label="Nama" value={profile.name} />
              <InfoRow label="Email" value={profile.email} />
              <InfoRow label="No Telepon" value={profile.phone || "-"} />
              <InfoRow label="Alamat" value={profile.address || "-"} />
            </motion.div>
          ) : (
            <motion.form
              key="edit"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              onSubmit={handleSave}
              className="space-y-4"
            >
              <Field label="Nama">
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </Field>
              <Field label="No Telepon">
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </Field>
              <Field label="Alamat">
                <textarea
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </Field>
              <Field label="URL Foto Profil (opsional)">
                <input
                  value={form.profile_image}
                  onChange={(e) => setForm((p) => ({ ...p, profile_image: e.target.value }))}
                  placeholder="https://..."
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </Field>
              <div className="flex gap-2 pt-1">
                <motion.button
                  {...tapHover}
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-[#1D4E89] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#173f6f] disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  Simpan
                </motion.button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setForm({
                      name: profile.name || "",
                      phone: profile.phone || "",
                      address: profile.address || "",
                      profile_image: profile.profile_image || "",
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-500 hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </SectionCard>
    </div>
  );
}

function OrdersPanel({ showToast }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [reviewItem, setReviewItem] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(ENDPOINTS.orderHistory);
      const list = data.data || data.orders || [];
      setOrders(Array.isArray(list) ? list : []);
      setError("");
    } catch (e) {
      setError(e.message || "Gagal memuat riwayat pesanan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filtered = orders.filter((o) => {
    const matchStatus = activeFilter === "all" || o.status === activeFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || (o.invoice_number || "").toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const totalSpent = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((s, o) => s + parseFloat(o.total_price || 0), 0);
  const completedCount = orders.filter((o) => o.status === "Completed").length;

  return (
    <SectionCard className="p-5 sm:p-6">
      <h1 className="text-lg font-bold text-slate-800 mb-5">Riwayat Pesanan</h1>

      {!loading && !error && orders.length > 0 && (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="flex flex-wrap gap-3 mb-5">
          <StatChip icon={Package} label="Total Pesanan" value={orders.length} />
          <StatChip icon={CheckCircle2} label="Selesai" value={completedCount} />
          <StatChip icon={Wallet} label="Total Pengeluaran" value={totalSpent} formatter={formatPrice} />
        </motion.div>
      )}

      {!loading && !error && orders.length > 0 && (
        <>
          <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3.5 py-2.5 mb-4 text-slate-400 focus-within:ring-2 focus-within:ring-blue-200">
            <Search size={16} />
            <input
              placeholder="Cari nomor invoice..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 outline-none text-sm text-slate-700 bg-transparent"
            />
          </div>

          <div className="relative flex gap-2 overflow-x-auto pb-1 mb-5">
            <PillTabs
              tabs={FILTER_TABS.map((t) => ({
                key: t.key,
                label: t.label,
                count: t.key === "all" ? orders.length : orders.filter((o) => o.status === t.key).length,
              }))}
              activeKey={activeFilter}
              onChange={setActiveFilter}
              layoutId="order-filter-pill"
              variant="pill"
            />
          </div>
        </>
      )}

      {loading ? (
        <LoadingRows />
      ) : error ? (
        <EmptyState
          icon={AlertCircle}
          title="Gagal memuat"
          description={error}
          action={
            <motion.button
              {...tapHover}
              onClick={fetchOrders}
              className="mt-4 bg-[#1D4E89] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#173f6f]"
            >
              Coba Lagi
            </motion.button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={orders.length === 0 ? "Belum Ada Pesanan" : "Tidak Ada Hasil"}
          description={
            orders.length === 0
              ? "Kamu belum pernah memesan. Yuk, mulai pesan sekarang!"
              : "Tidak ada pesanan yang cocok dengan filter atau pencarianmu."
          }
        />
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" layout className="space-y-3">
          <motion.p variants={fadeUp} className="text-xs text-slate-400">
            Menampilkan <strong className="text-slate-600">{filtered.length}</strong> pesanan
          </motion.p>
          <AnimatePresence mode="popLayout">
            {filtered.map((order) => (
              <OrderCard key={order.id} order={order} onReview={setReviewItem} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <AnimatePresence>
        {reviewItem && (
          <ReviewModal item={reviewItem} onClose={() => setReviewItem(null)} showToast={showToast} />
        )}
      </AnimatePresence>
    </SectionCard>
  );
}

function WishlistPanel({ showToast }) {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(ENDPOINTS.wishlist);
      setWishlist(res.data || []);
    } catch {
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const handleRemove = async (productId, wishlistId) => {
    setWishlist((prev) => prev.filter((w) => w.wishlist_id !== wishlistId));
    try {
      await apiFetch(ENDPOINTS.wishlistToggle, { method: "POST", body: JSON.stringify({ product_id: productId }) });
      showToast("success", "Dihapus dari wishlist.");
    } catch {
      showToast("error", "Gagal menghapus dari wishlist.");
      fetchWishlist();
    }
  };

  return (
    <SectionCard className="p-6">
      <h1 className="text-lg font-bold text-slate-800 mb-5">Wishlist Saya</h1>

      {loading ? (
        <LoadingGrid />
      ) : wishlist.length === 0 ? (
        <EmptyState icon={Heart} title="Wishlist masih kosong" description="Simpan produk favoritmu agar mudah ditemukan lagi nanti." />
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {wishlist.map((item) => (
              <motion.div
                key={item.wishlist_id}
                variants={fadeUp}
                layout
                exit={{ opacity: 0, scale: 0.85 }}
                whileHover={{ y: -3 }}
                className="border border-slate-100 rounded-2xl p-4 relative hover:shadow-md hover:border-blue-100"
              >
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleRemove(item.product_id, item.wishlist_id)}
                  title="Hapus dari wishlist"
                  className="absolute top-3 right-3 z-10 bg-white/90 p-2 rounded-full text-slate-400 hover:text-red-500 hover:bg-white shadow-sm"
                >
                  <Trash2 size={15} />
                </motion.button>
                {item.image ? (
                  <img src={resolveMedia(item.image)} alt={item.name} className="w-full h-44 object-cover rounded-xl" />
                ) : (
                  <div className="w-full h-44 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4E89]">
                    <ShoppingBag size={28} />
                  </div>
                )}
                <h2 className="mt-3 font-semibold text-slate-800 text-sm line-clamp-1">{item.name}</h2>
                <p className="text-[#1D4E89] font-semibold text-sm mt-0.5">{formatPrice(item.price)}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </SectionCard>
  );
}

function ReviewsPanel() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(ENDPOINTS.reviews)
      .then((res) => setReviews(res.data || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SectionCard className="p-6">
      <h1 className="text-lg font-bold text-slate-800 mb-5">Ulasan Saya</h1>

      {loading ? (
        <LoadingRows />
      ) : reviews.length === 0 ? (
        <EmptyState icon={MessageSquareText} title="Belum ada ulasan" description="Ulasan yang kamu tulis untuk produk akan tampil di sini." />
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-3">
          {reviews.map((review) => (
            <motion.div
              key={review.review_id}
              variants={fadeUp}
              whileHover={{ y: -2 }}
              className="border border-slate-100 rounded-2xl p-4 sm:p-5 flex gap-4 hover:shadow-md hover:border-blue-100"
            >
              {review.product_image ? (
                <img src={resolveMedia(review.product_image)} alt={review.product_name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4E89] shrink-0">
                  <ShoppingBag size={20} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-slate-800 text-sm truncate">{review.product_name}</h2>
                  <span className="text-xs text-slate-400 shrink-0">{formatDate(review.created_at)}</span>
                </div>
                <div className="flex items-center gap-0.5 mt-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} className={i < review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />
                  ))}
                </div>
                {review.comment && <p className="text-sm text-slate-600 mt-1.5">{review.comment}</p>}

                {Array.isArray(review.media) && review.media.length > 0 && (
                  <div className="flex gap-2 mt-2.5 overflow-x-auto">
                    {review.media.map((m, i) => (
                      <motion.a
                        key={i}
                        whileHover={{ scale: 1.06 }}
                        href={resolveMedia(m.media_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100"
                      >
                        {m.media_type === "video" ? (
                          <>
                            <video src={resolveMedia(m.media_url)} className="w-full h-full object-cover" muted />
                            <PlayCircle size={18} className="absolute inset-0 m-auto text-white drop-shadow" />
                          </>
                        ) : (
                          <img src={resolveMedia(m.media_url)} alt="" className="w-full h-full object-cover" />
                        )}
                      </motion.a>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </SectionCard>
  );
}

function SecurityPanel({ showToast }) {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { current_password, new_password, confirm_password } = form;
    if (!current_password || !new_password || !confirm_password) {
      showToast("error", "Semua kolom password wajib diisi.");
      return;
    }
    if (new_password.length < 6) {
      showToast("error", "Password baru minimal 6 karakter.");
      return;
    }
    if (new_password !== confirm_password) {
      showToast("error", "Konfirmasi password baru tidak cocok.");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(ENDPOINTS.changePassword, { method: "PUT", body: JSON.stringify(form) });
      setForm({ current_password: "", new_password: "", confirm_password: "" });
      showToast("success", "Password berhasil diubah.");
    } catch (err) {
      showToast("error", err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SectionCard className="p-6 max-w-md">
      <h1 className="text-lg font-bold text-slate-800 mb-5">Keamanan Akun</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Password lama">
          <input
            type="password"
            value={form.current_password}
            onChange={(e) => setForm((p) => ({ ...p, current_password: e.target.value }))}
            className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </Field>
        <Field label="Password baru">
          <input
            type="password"
            value={form.new_password}
            onChange={(e) => setForm((p) => ({ ...p, new_password: e.target.value }))}
            className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </Field>
        <Field label="Konfirmasi password baru">
          <input
            type="password"
            value={form.confirm_password}
            onChange={(e) => setForm((p) => ({ ...p, confirm_password: e.target.value }))}
            className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </Field>
        <motion.button
          {...tapHover}
          type="submit"
          disabled={submitting}
          className="flex items-center gap-2 bg-[#1D4E89] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#173f6f] disabled:opacity-60"
        >
          {submitting && <Loader2 size={15} className="animate-spin" />}
          Ubah Password
        </motion.button>
      </form>
    </SectionCard>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [toast, setToast] = useState(null);

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadProfile = useCallback(async () => {
    setPageLoading(true);
    setPageError(null);
    try {
      const [profileRes, statsRes] = await Promise.all([
        apiFetch(ENDPOINTS.profile),
        apiFetch(ENDPOINTS.stats),
      ]);
      setProfile(profileRes.data);
      setStats(statsRes.data);
    } catch (err) {
      setPageError(err.message || "Gagal memuat profil.");
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setPageLoading(false);
      setPageError("NO_TOKEN");
      return;
    }
    loadProfile();
  }, [loadProfile]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  // ── RENDER STATES ────────────────────────────────────────────────────────
  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FB]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-3 text-[#1D4E89]"
        >
          <Loader2 className="animate-spin" size={32} />
          <p className="text-sm font-medium text-slate-500">Memuat profil...</p>
        </motion.div>
      </div>
    );
  }

  if (pageError === "NO_TOKEN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FB] px-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <SectionCard className="p-8 max-w-sm text-center">
            <Shield size={28} className="text-[#1D4E89] mx-auto mb-3" />
            <h2 className="font-semibold text-slate-800">Kamu belum login</h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">Silakan login untuk melihat halaman profil.</p>
            <motion.a
              {...tapHover}
              href="/login"
              className="inline-block bg-[#1D4E89] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#173f6f]"
            >
              Ke halaman login
            </motion.a>
          </SectionCard>
        </motion.div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FB] px-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <SectionCard className="p-8 max-w-sm text-center">
            <AlertCircle size={28} className="text-red-500 mx-auto mb-3" />
            <h2 className="font-semibold text-slate-800">Gagal memuat profil</h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">{pageError}</p>
            <motion.button
              {...tapHover}
              onClick={loadProfile}
              className="bg-[#1D4E89] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#173f6f]"
            >
              Coba lagi
            </motion.button>
          </SectionCard>
        </motion.div>
      </div>
    );
  }

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: User },
    { id: "orders", label: "Pesanan Saya", icon: Package },
    { id: "wishlist", label: "Wishlist", icon: Heart },
    { id: "reviews", label: "Ulasan Saya", icon: MessageSquareText },
    { id: "security", label: "Keamanan", icon: Shield },
  ];

  return (
    <div className="relative min-h-screen bg-[#F4F8FB] p-4 sm:p-6">
      <AmbientBackground />
      <Toast toast={toast} onClose={() => setToast(null)} />

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
        className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row gap-5"
      >
        {/* ── SIDEBAR ────────────────────────────────────────────────── */}
        <motion.div
          variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}
          className="w-full lg:w-72 shrink-0"
        >
          <SectionCard className="p-5 lg:sticky lg:top-6">
            <div className="flex flex-col items-center border-b border-slate-100 pb-5">
              {resolveMedia(profile.profile_image) ? (
                <motion.img
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  transition={spring}
                  src={resolveMedia(profile.profile_image)}
                  alt={`Foto profil ${profile.name}`}
                  className="w-24 h-24 rounded-full object-cover ring-4 ring-blue-50"
                />
              ) : (
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  transition={spring}
                  className="w-24 h-24 rounded-full bg-[#1D4E89] text-white flex items-center justify-center text-2xl font-semibold ring-4 ring-blue-50"
                >
                  {getInitials(profile.name)}
                </motion.div>
              )}
              <h1 className="mt-4 text-lg font-bold text-slate-800 text-center">{profile.name}</h1>
              <p className="text-slate-400 text-sm">{profile.email}</p>
            </div>

            <nav className="relative flex lg:flex-col gap-1.5 mt-4 overflow-x-auto lg:overflow-visible -mx-1 px-1">
              <PillTabs tabs={tabs} activeKey={activeTab} onChange={setActiveTab} layoutId="sidebar-active-pill" />
              <motion.button
                {...tapHover}
                onClick={handleLogout}
                className="shrink-0 lg:w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 mt-1 lg:mt-2"
              >
                <LogOut size={18} />
                Logout
              </motion.button>
            </nav>
          </SectionCard>
        </motion.div>

        {/* ── CONTENT ────────────────────────────────────────────────── */}
        <motion.div
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
          className="flex-1 min-w-0"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {activeTab === "dashboard" && (
                <DashboardPanel profile={profile} setProfile={setProfile} stats={stats} showToast={showToast} />
              )}
              {activeTab === "orders" && <OrdersPanel showToast={showToast} />}
              {activeTab === "wishlist" && <WishlistPanel showToast={showToast} />}
              {activeTab === "reviews" && <ReviewsPanel />}
              {activeTab === "security" && <SecurityPanel showToast={showToast} />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}