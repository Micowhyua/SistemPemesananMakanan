"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Coffee,
  FolderTree,
  Package,
  Star,
  Heart,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  X,
  Pencil,
  Trash2,
  Plus,
  Ruler,
  Shield,
  ShieldCheck,
  UserRound,
  DollarSign,
  TrendingUp,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
} from "lucide-react";

// ============================================================
// CONFIG — ganti BASE_URL sesuai backend kamu
// ============================================================
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/superadmin";

const api = {
  get: (path) => fetch(`${BASE_URL}${path}`, { credentials: "include" }).then((r) => r.json()),
  post: (path, body) =>
    fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  put: (path, body) =>
    fetch(`${BASE_URL}${path}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    }).then((r) => r.json()),
  delete: (path) =>
    fetch(`${BASE_URL}${path}`, { method: "DELETE", credentials: "include" }).then((r) => r.json()),
};

// ============================================================
// HELPERS
// ============================================================
const fmtRupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-";

// Status pesanan tetap memakai warna semantik (agar mudah dikenali),
// sementara seluruh chrome UI memakai palet biru & putih.
const STATUS_COLORS = {
  Pending: "#f59e0b",
  Processing: "#2563eb",
  Shipped: "#6366f1",
  Completed: "#16a34a",
  Cancelled: "#ef4444",
};

const ROLE_COLORS = {
  customer: "#2563eb",
  admin: "#0ea5e9",
  superadmin: "#1d4ed8",
};

const ROLE_LABELS = {
  customer: "Customer",
  admin: "Admin",
  superadmin: "Superadmin",
};

// ============================================================
// DESIGN TOKENS — Biru & Putih
// ============================================================
const C = {
  page: "#f4f7fc",
  card: "#ffffff",
  border: "#e2e8f0",
  borderSoft: "#eef2f7",
  primary: "#2563eb",
  primaryDark: "#1d4ed8",
  primarySoft: "#eff6ff",
  text: "#0f172a",
  textMuted: "#64748b",
  textFaint: "#94a3b8",
};

// ============================================================
// TOAST
// ============================================================
function Toast({ toasts }) {
  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        width: 300,
      }}
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            style={{
              background: C.card,
              borderLeft: `4px solid ${t.type === "error" ? "#ef4444" : C.primary}`,
              color: C.text,
              padding: "12px 16px",
              borderRadius: 12,
              fontSize: 13.5,
              fontWeight: 500,
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              boxShadow: "0 12px 30px rgba(37, 99, 235, 0.12)",
            }}
          >
            {t.type === "error" ? (
              <AlertCircle size={18} color="#ef4444" style={{ marginTop: 1, flexShrink: 0 }} />
            ) : (
              <CheckCircle2 size={18} color={C.primary} style={{ marginTop: 1, flexShrink: 0 }} />
            )}
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ============================================================
// MODAL
// ============================================================
function Modal({ title, onClose, children }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.45)",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          backdropFilter: "blur(2px)",
        }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          style={{
            background: C.card,
            borderRadius: 18,
            padding: 28,
            width: "100%",
            maxWidth: 560,
            maxHeight: "85vh",
            overflowY: "auto",
            border: `1px solid ${C.border}`,
            boxShadow: "0 25px 60px rgba(15, 23, 42, 0.16)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <h3 style={{ margin: 0, color: C.text, fontSize: 18, fontWeight: 700 }}>{title}</h3>
            <button
              onClick={onClose}
              style={{
                background: C.primarySoft,
                border: "none",
                borderRadius: 8,
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: C.primary,
              }}
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ============================================================
// FORM FIELD
// ============================================================
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label
        style={{
          display: "block",
          color: C.textMuted,
          fontSize: 12,
          fontWeight: 600,
          marginBottom: 6,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  background: "#f8fafc",
  border: `1px solid ${C.border}`,
  borderRadius: 8,
  color: C.text,
  fontSize: 14,
  boxSizing: "border-box",
  outline: "none",
  transition: "border-color 0.15s, box-shadow 0.15s",
};

const btnStyle = (variant = "primary") => ({
  padding: "10px 20px",
  borderRadius: 8,
  border: variant === "secondary" ? `1px solid ${C.border}` : "none",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: 13,
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  background:
    variant === "primary"
      ? C.primary
      : variant === "danger"
      ? "#ef4444"
      : variant === "outline"
      ? C.primarySoft
      : "#ffffff",
  color: variant === "secondary" ? "#475569" : variant === "outline" ? C.primary : "#fff",
});

// Tombol bermotion (hover & tap)
function Btn({ variant = "primary", onClick, children, style, small }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      style={{ ...btnStyle(variant), ...(small ? { padding: "6px 12px", fontSize: 12 } : {}), ...style }}
    >
      {children}
    </motion.button>
  );
}

// ============================================================
// STAT CARD
// ============================================================
function StatCard({ label, value, icon: Icon, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35, ease: "easeOut" }}
      whileHover={{ y: -4, boxShadow: "0 16px 32px rgba(37, 99, 235, 0.12)" }}
      style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 14,
        padding: "20px 22px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        flex: "1 1 160px",
      }}
    >
      <div
        style={{
          background: C.primarySoft,
          borderRadius: 10,
          padding: 12,
          color: C.primary,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon size={22} />
      </div>
      <div>
        <div
          style={{
            color: C.textMuted,
            fontSize: 12,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          {label}
        </div>
        <div style={{ color: C.text, fontSize: 22, fontWeight: 800, marginTop: 2 }}>{value}</div>
      </div>
    </motion.div>
  );
}

// ============================================================
// TABLE
// ============================================================
function Table({ columns, data, emptyText = "Tidak ada data" }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                style={{
                  padding: "10px 14px",
                  textAlign: "left",
                  background: "#f8fafc",
                  color: C.textMuted,
                  fontWeight: 700,
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  whiteSpace: "nowrap",
                  borderBottom: `1px solid ${C.border}`,
                }}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ padding: 32, textAlign: "center", color: C.textFaint }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <motion.tr
                key={row.id ?? i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 10) * 0.025, duration: 0.25 }}
                whileHover={{ backgroundColor: "#f8fafc" }}
                style={{ borderBottom: `1px solid ${C.borderSoft}` }}
              >
                {columns.map((c) => (
                  <td key={c.key} style={{ padding: "10px 14px", color: "#334155", verticalAlign: "middle" }}>
                    {c.render ? c.render(row, i) : row[c.key] ?? "-"}
                  </td>
                ))}
              </motion.tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ============================================================
// BADGE
// ============================================================
function Badge({ text, color }) {
  return (
    <span
      style={{
        background: (color || C.textMuted) + "1f",
        color: color || C.textMuted,
        padding: "3px 10px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 700,
        textTransform: "capitalize",
      }}
    >
      {text}
    </span>
  );
}

// ============================================================
// SEARCH INPUT
// ============================================================
function SearchInput({ value, onChange, placeholder }) {
  return (
    <div style={{ position: "relative", width: 240 }}>
      <Search size={15} color={C.textFaint} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "Cari..."}
        style={{ ...inputStyle, paddingLeft: 34 }}
      />
    </div>
  );
}

// ============================================================
// SECTION WRAPPER
// ============================================================
function Section({ title, action, children }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
      <div
        style={{
          padding: "16px 20px",
          borderBottom: `1px solid ${C.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <h3 style={{ margin: 0, color: C.text, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
          {title}
        </h3>
        {action}
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  );
}

// Wrapper animasi untuk pergantian halaman/menu
function PageFade({ children, keyName }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={keyName}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// ============================================================
// TABS UNTUK ORDER STATUS
// ============================================================
const ORDER_STATUSES = ["Semua", "Pending", "Processing", "Shipped", "Completed", "Cancelled"];

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function SuperadminDashboard() {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Data states
  const [stats, setStats] = useState(null);
  const [salesReport, setSalesReport] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistStats, setWishlistStats] = useState([]);

  // Loading
  const [loading, setLoading] = useState({});

  // Modals
  const [modal, setModal] = useState(null); // { type, data }

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("Semua");
  const [orderSearch, setOrderSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");

  // Form states
  const [form, setForm] = useState({});

  // ---- Toast helper ----
  const toast = useCallback((message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  // ---- Loading helper ----
  const setLoad = (key, val) => setLoading((prev) => ({ ...prev, [key]: val }));

  // ---- Fetch helpers ----
  const fetchStats = useCallback(async () => {
    setLoad("stats", true);
    const res = await api.get("/dashboard/stats");
    if (res.success) setStats(res.data);
    setLoad("stats", false);
  }, []);

  const fetchSalesReport = useCallback(async () => {
    setLoad("sales", true);
    const res = await api.get("/dashboard/sales-report");
    if (res.success) setSalesReport(res.data);
    setLoad("sales", false);
  }, []);

  const fetchUsers = useCallback(async (role = "") => {
    setLoad("users", true);
    const res = await api.get(`/users${role ? `?role=${role}` : ""}`);
    if (res.success) setUsers(res.data);
    setLoad("users", false);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoad("products", true);
    const res = await api.get("/products");
    if (res.success) setProducts(res.data || []);
    setLoad("products", false);
  }, []);

  const fetchCategories = useCallback(async () => {
    const res = await api.get("/categories");
    if (res.success) setCategories(res.data || []);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoad("orders", true);
    const res = await api.get("/orders");
    if (res.success) setOrders(res.data);
    setLoad("orders", false);
  }, []);

  const fetchReviews = useCallback(async () => {
    setLoad("reviews", true);
    const res = await api.get("/reviews");
    if (res.success) setReviews(res.data);
    setLoad("reviews", false);
  }, []);

  const fetchWishlist = useCallback(async () => {
    setLoad("wishlist", true);
    const res = await api.get("/wishlists/stats");
    if (res.success) setWishlistStats(res.data);
    setLoad("wishlist", false);
  }, []);

  // Initial load
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeMenu === "dashboard") fetchSalesReport();
    if (activeMenu === "users") fetchUsers(userRoleFilter);
    if (activeMenu === "products") {
      fetchProducts();
      fetchCategories();
    }
    if (activeMenu === "categories") fetchCategories();
    if (activeMenu === "orders") fetchOrders();
    if (activeMenu === "reviews") fetchReviews();
    if (activeMenu === "wishlist") fetchWishlist();
  }, [activeMenu]);

  // ---- Refresh tombol (sesuai menu aktif) ----
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStats();
    if (activeMenu === "dashboard") await fetchSalesReport();
    if (activeMenu === "users") await fetchUsers(userRoleFilter);
    if (activeMenu === "products") await fetchProducts();
    if (activeMenu === "categories") await fetchCategories();
    if (activeMenu === "orders") await fetchOrders();
    if (activeMenu === "reviews") await fetchReviews();
    if (activeMenu === "wishlist") await fetchWishlist();
    setRefreshing(false);
    toast("Data berhasil dimuat ulang");
  };

  // ---- Actions ----
  const handleDeleteUser = async (id) => {
    if (!confirm("Hapus user ini?")) return;
    const res = await api.delete(`/users/${id}`);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) fetchUsers(userRoleFilter);
  };

  const handleUpdateRole = async () => {
    // Ambil ID dan pastikan tidak ada karakter aneh/double string
    const userId = String(modal.data.id).split(":")[0]; 

    const res = await api.put(`/users/${userId}/role`, { role: form.role });
    toast(res.message, res.success ? "success" : "error");
    if (res.success) {
      setModal(null);
      fetchUsers(userRoleFilter);
    }
  };

  const handleSaveProduct = async () => {
    const isEdit = !!form.id;
    const res = isEdit ? await api.put(`/products/${form.id}`, form) : await api.post("/products", form);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) {
      setModal(null);
      fetchProducts();
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm("Hapus produk ini?")) return;
    const res = await api.delete(`/products/${id}`);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) fetchProducts();
  };

  const handleSaveCategory = async () => {
    const isEdit = !!form.id;
    const res = isEdit ? await api.put(`/categories/${form.id}`, form) : await api.post("/categories", form);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) {
      setModal(null);
      fetchCategories();
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm("Hapus kategori ini?")) return;
    const res = await api.delete(`/categories/${id}`);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) fetchCategories();
  };

  const handleUpdateOrderStatus = async () => {
    const res = await api.put(`/orders/${modal.data.id}/status`, { status: form.status });
    toast(res.message, res.success ? "success" : "error");
    if (res.success) {
      setModal(null);
      fetchOrders();
    }
  };

  const handleDeleteReview = async (id) => {
    if (!confirm("Hapus review ini?")) return;
    const res = await api.delete(`/reviews/${id}`);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) fetchReviews();
  };

  const handleAddSize = async () => {
    const res = await api.post("/products/sizes", form);
    toast(res.message, res.success ? "success" : "error");
    if (res.success) setModal(null);
  };

  // ---- Filtered data ----
  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.name?.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase());
    return matchSearch;
  });

  const filteredOrders = orders.filter((o) => {
    const matchStatus = orderStatusFilter === "Semua" || o.status === orderStatusFilter;
    const matchSearch = o.customer_name?.toLowerCase().includes(orderSearch.toLowerCase()) || String(o.id).includes(orderSearch);
    return matchStatus && matchSearch;
  });

  const filteredProducts = products.filter((p) => p.name?.toLowerCase().includes(productSearch.toLowerCase()));

  // ---- MENUS ----
  const menus = [
    { key: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { key: "users", icon: Users, label: "Users" },
    { key: "products", icon: Coffee, label: "Produk" },
    { key: "categories", icon: FolderTree, label: "Kategori" },
    { key: "orders", icon: Package, label: "Pesanan" },
    { key: "reviews", icon: Star, label: "Review" },
    { key: "wishlist", icon: Heart, label: "Wishlist" },
  ];

  // ============================================================
  // RENDER PAGES
  // ============================================================

  const renderDashboard = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Stat Cards */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        <StatCard label="Customer" value={stats?.totalCustomer ?? "—"} icon={Users} index={0} />
        <StatCard label="Admin" value={stats?.totalAdmin ?? "—"} icon={ShieldCheck} index={1} />
        <StatCard label="Produk" value={stats?.totalProduk ?? "—"} icon={Coffee} index={2} />
        <StatCard label="Pesanan" value={stats?.totalPesanan ?? "—"} icon={Package} index={3} />
        <StatCard label="Pendapatan" value={fmtRupiah(stats?.totalPendapatan)} icon={DollarSign} index={4} />
        <StatCard label="Review" value={stats?.totalReview ?? "—"} icon={Star} index={5} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Top Products */}
        <Section
          title={
            <>
              <TrendingUp size={18} color={C.primary} /> Produk Terlaris
            </>
          }
        >
          {loading.sales ? (
            <p style={{ color: C.textFaint, textAlign: "center" }}>Memuat...</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(salesReport?.topProducts || []).map((p, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  style={{ display: "flex", alignItems: "center", gap: 12 }}
                >
                  <span
                    style={{
                      background: C.primarySoft,
                      color: C.primary,
                      borderRadius: 6,
                      padding: "2px 8px",
                      fontSize: 12,
                      fontWeight: 800,
                      minWidth: 28,
                      textAlign: "center",
                    }}
                  >
                    #{i + 1}
                  </span>
                  <span style={{ color: "#334155", flex: 1, fontSize: 14 }}>{p.name}</span>
                  <span style={{ color: C.primary, fontWeight: 700, fontSize: 13 }}>{p.total_sold} terjual</span>
                </motion.div>
              ))}
              {!salesReport?.topProducts?.length && <p style={{ color: C.textFaint, fontSize: 13 }}>Belum ada data</p>}
            </div>
          )}
        </Section>

        {/* Monthly Revenue */}
        <Section
          title={
            <>
              <CalendarDays size={18} color={C.primary} /> Pendapatan Bulanan
            </>
          }
        >
          {loading.sales ? (
            <p style={{ color: C.textFaint, textAlign: "center" }}>Memuat...</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(salesReport?.monthlyRevenue || [])
                .slice(-6)
                .reverse()
                .map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: `1px solid ${C.borderSoft}`,
                    }}
                  >
                    <span style={{ color: C.textMuted, fontSize: 13 }}>{m.month}</span>
                    <span style={{ color: C.primary, fontWeight: 700, fontSize: 13 }}>{fmtRupiah(m.revenue)}</span>
                  </motion.div>
                ))}
              {!salesReport?.monthlyRevenue?.length && <p style={{ color: C.textFaint, fontSize: 13 }}>Belum ada data</p>}
            </div>
          )}
        </Section>
      </div>

      {/* Daily Revenue Table */}
      <Section
        title={
          <>
            <TrendingUp size={18} color={C.primary} /> Penjualan Harian (10 Terakhir)
          </>
        }
      >
        <Table
          columns={[
            { key: "date", label: "Tanggal", render: (r) => fmtDate(r.date) },
            { key: "total_orders", label: "Jumlah Order" },
            { key: "revenue", label: "Pendapatan", render: (r) => fmtRupiah(r.revenue) },
          ]}
          data={(salesReport?.dailyRevenue || []).slice(-10).reverse()}
        />
      </Section>
    </div>
  );

  const renderUsers = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <Section
        title={
          <>
            <Users size={18} color={C.primary} /> Manajemen User
          </>
        }
        action={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <SearchInput value={userSearch} onChange={setUserSearch} placeholder="Cari nama / email..." />
            <select
              value={userRoleFilter}
              onChange={(e) => {
                setUserRoleFilter(e.target.value);
                fetchUsers(e.target.value);
              }}
              style={{ ...inputStyle, width: 150 }}
            >
              <option value="">Semua Role</option>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
              <option value="superadmin">Superadmin</option>
            </select>
          </div>
        }
      >
        <Table
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Nama" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Telepon" },
            { key: "role", label: "Role", render: (r) => <Badge text={ROLE_LABELS[r.role] || r.role} color={ROLE_COLORS[r.role]} /> },
            {
              key: "is_verified",
              label: "Verified",
              render: (r) => <Badge text={r.is_verified ? "Ya" : "Tidak"} color={r.is_verified ? "#16a34a" : "#ef4444"} />,
            },
            { key: "created_at", label: "Bergabung", render: (r) => fmtDate(r.created_at) },
            {
              key: "actions",
              label: "Aksi",
              render: (r) => (
                <div style={{ display: "flex", gap: 6 }}>
                  <Btn
                  variant="outline"
                  small
                  onClick={() => {
                    setModal({ type: "editRole", data: r });
                    setForm({ id: r.id, role: r.role }); // <-- TAMBAHKAN id di sini agar state form sinkron
                  }}
                >
                  <Pencil size={13} /> Role
                </Btn>
                  <Btn variant="danger" small onClick={() => handleDeleteUser(r.id)}>
                    <Trash2 size={13} /> Hapus
                  </Btn>
                </div>
              ),
            },
          ]}
          data={filteredUsers}
        />
      </Section>
    </div>
  );

  const renderProducts = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <Section
        title={
          <>
            <Coffee size={18} color={C.primary} /> Manajemen Produk
          </>
        }
        action={
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <SearchInput value={productSearch} onChange={setProductSearch} placeholder="Cari produk..." />
            <Btn
              variant="primary"
              onClick={() => {
                setModal({ type: "editProduct", data: null });
                setForm({});
              }}
            >
              <Plus size={15} /> Tambah Produk
            </Btn>
          </div>
        }
      >
        <Table
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Nama Produk" },
            { key: "price", label: "Harga", render: (r) => fmtRupiah(r.price) },
            { key: "stock", label: "Stok" },
            {
              key: "is_popular",
              label: "Populer",
              render: (r) => <Badge text={r.is_popular ? "Ya" : "Tidak"} color={r.is_popular ? "#16a34a" : "#94a3b8"} />,
            },
            {
              key: "actions",
              label: "Aksi",
              render: (r) => (
                <div style={{ display: "flex", gap: 6 }}>
                  <Btn
                    variant="outline"
                    small
                    onClick={() => {
                      setModal({ type: "editProduct", data: r });
                      setForm({ ...r });
                    }}
                  >
                    <Pencil size={13} /> Edit
                  </Btn>
                  <Btn
                    variant="primary"
                    small
                    onClick={() => {
                      setModal({ type: "addSize", data: r });
                      setForm({ product_id: r.id });
                    }}
                  >
                    <Ruler size={13} /> Size
                  </Btn>
                  <Btn variant="danger" small onClick={() => handleDeleteProduct(r.id)}>
                    <Trash2 size={13} /> Hapus
                  </Btn>
                </div>
              ),
            },
          ]}
          data={filteredProducts}
        />
      </Section>
    </div>
  );

  const renderCategories = () => (
    <Section
      title={
        <>
          <FolderTree size={18} color={C.primary} /> Manajemen Kategori
        </>
      }
      action={
        <Btn
          variant="primary"
          onClick={() => {
            setModal({ type: "editCategory", data: null });
            setForm({});
          }}
        >
          <Plus size={15} /> Tambah Kategori
        </Btn>
      }
    >
      <Table
        columns={[
          { key: "id", label: "ID" },
          { key: "name", label: "Nama Kategori" },
          { key: "description", label: "Deskripsi" },
          {
            key: "actions",
            label: "Aksi",
            render: (r) => (
              <div style={{ display: "flex", gap: 6 }}>
                <Btn
                  variant="outline"
                  small
                  onClick={() => {
                    setModal({ type: "editCategory", data: r });
                    setForm({ ...r });
                  }}
                >
                  <Pencil size={13} /> Edit
                </Btn>
                <Btn variant="danger" small onClick={() => handleDeleteCategory(r.id)}>
                  <Trash2 size={13} /> Hapus
                </Btn>
              </div>
            ),
          },
        ]}
        data={categories}
      />
    </Section>
  );

  const renderOrders = () => (
    <Section
      title={
        <>
          <Package size={18} color={C.primary} /> Manajemen Pesanan
        </>
      }
      action={
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <SearchInput value={orderSearch} onChange={setOrderSearch} placeholder="Cari order / customer..." />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {ORDER_STATUSES.map((s) => {
              const active = orderStatusFilter === s;
              return (
                <motion.button
                  key={s}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setOrderStatusFilter(s)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 20,
                    border: "none",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 600,
                    background: active ? (s === "Semua" ? C.primary : STATUS_COLORS[s]) : C.primarySoft,
                    color: active ? "#fff" : C.primary,
                    transition: "background 0.2s, color 0.2s",
                  }}
                >
                  {s}
                </motion.button>
              );
            })}
          </div>
        </div>
      }
    >
      <Table
        columns={[
          { key: "id", label: "ID" },
          { key: "customer_name", label: "Customer" },
          { key: "total_price", label: "Total", render: (r) => fmtRupiah(r.total_price) },
          { key: "status", label: "Status", render: (r) => <Badge text={r.status} color={STATUS_COLORS[r.status]} /> },
          { key: "created_at", label: "Tanggal", render: (r) => fmtDate(r.created_at) },
          {
            key: "actions",
            label: "Aksi",
            render: (r) => (
              <div style={{ display: "flex", gap: 6 }}>
                <Btn
                  variant="outline"
                  small
                  onClick={() => {
                    setModal({ type: "updateStatus", data: r });
                    setForm({ status: r.status });
                  }}
                >
                  <Pencil size={13} /> Status
                </Btn>
                <Btn
                  variant="primary"
                  small
                  onClick={() => {
                    setModal({ type: "orderDetail", data: r });
                  }}
                >
                  <ClipboardList size={13} /> Detail
                </Btn>
              </div>
            ),
          },
        ]}
        data={filteredOrders}
      />
    </Section>
  );

  const renderReviews = () => (
    <Section
      title={
        <>
          <Star size={18} color={C.primary} /> Manajemen Review
        </>
      }
    >
      <Table
        columns={[
          { key: "id", label: "ID" },
          { key: "user_name", label: "User" },
          { key: "product_name", label: "Produk" },
          {
            key: "rating",
            label: "Rating",
            render: (r) => (
              <span style={{ color: "#f59e0b", fontWeight: 700, display: "inline-flex", gap: 2 }}>
                {Array.from({ length: r.rating || 0 }).map((_, idx) => (
                  <Star key={idx} size={13} fill="#f59e0b" stroke="#f59e0b" />
                ))}
              </span>
            ),
          },
          { key: "comment", label: "Komentar", render: (r) => <span style={{ color: C.textMuted, fontSize: 13 }}>{r.comment || "-"}</span> },
          { key: "created_at", label: "Tanggal", render: (r) => fmtDate(r.created_at) },
          {
            key: "actions",
            label: "Aksi",
            render: (r) => (
              <Btn variant="danger" small onClick={() => handleDeleteReview(r.id)}>
                <Trash2 size={13} /> Hapus
              </Btn>
            ),
          },
        ]}
        data={reviews}
      />
    </Section>
  );

  const renderWishlist = () => (
    <Section
      title={
        <>
          <Heart size={18} color={C.primary} /> Statistik Wishlist Produk
        </>
      }
    >
      <Table
        columns={[
          { key: "rank", label: "#", render: (_, i) => <span style={{ color: C.primary, fontWeight: 700 }}>#{i + 1}</span> },
          { key: "name", label: "Nama Produk" },
          {
            key: "total_wishlist",
            label: "Total Wishlist",
            render: (r) => (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: Math.min(r.total_wishlist * 8, 180) }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  style={{ height: 6, background: C.primary, borderRadius: 3 }}
                />
                <span style={{ color: C.primary, fontWeight: 700 }}>{r.total_wishlist}</span>
              </div>
            ),
          },
        ]}
        data={wishlistStats}
      />
    </Section>
  );

  const renderContent = () => {
    if (loading[activeMenu] && activeMenu !== "dashboard") {
      return (
        <div style={{ color: C.textFaint, textAlign: "center", padding: 60, fontSize: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
            <RefreshCw size={24} color={C.primary} />
          </motion.div>
          Memuat data...
        </div>
      );
    }
    switch (activeMenu) {
      case "dashboard":
        return renderDashboard();
      case "users":
        return renderUsers();
      case "products":
        return renderProducts();
      case "categories":
        return renderCategories();
      case "orders":
        return renderOrders();
      case "reviews":
        return renderReviews();
      case "wishlist":
        return renderWishlist();
      default:
        return null;
    }
  };

  // ============================================================
  // MODALS
  // ============================================================
  const renderModal = () => {
    if (!modal) return null;

    if (modal.type === "editRole") {
      return (
        <Modal title="Edit Role User" onClose={() => setModal(null)}>
          <p style={{ color: C.textMuted, fontSize: 13, marginBottom: 16 }}>
            User: <strong style={{ color: C.text }}>{modal.data.name}</strong> ({modal.data.email})
          </p>
          <Field label="Role">
            <select value={form.role || ""} onChange={(e) => setForm({ ...form, role: e.target.value })} style={inputStyle}>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
              <option value="superadmin">Superadmin</option>
            </select>
          </Field>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={handleUpdateRole}>
              Simpan
            </Btn>
          </div>
        </Modal>
      );
    }

    if (modal.type === "editProduct") {
      const isEdit = !!modal.data;
      return (
        <Modal title={isEdit ? "Edit Produk" : "Tambah Produk"} onClose={() => setModal(null)}>
          <Field label="Nama Produk">
            <input style={inputStyle} value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama produk" />
          </Field>
          <Field label="Kategori">
            <select style={inputStyle} value={form.category_id || ""} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">Pilih Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Deskripsi">
            <textarea
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Deskripsi produk"
            />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Harga">
              <input style={inputStyle} type="number" value={form.price || ""} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0" />
            </Field>
            <Field label="Stok">
              <input style={inputStyle} type="number" value={form.stock || ""} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="0" />
            </Field>
          </div>
          <Field label="URL Gambar">
            <input style={inputStyle} value={form.image || ""} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://..." />
          </Field>
          <Field label="Populer">
            <select style={inputStyle} value={form.is_popular ? "1" : "0"} onChange={(e) => setForm({ ...form, is_popular: e.target.value === "1" })}>
              <option value="0">Tidak</option>
              <option value="1">Ya</option>
            </select>
          </Field>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={handleSaveProduct}>
              Simpan
            </Btn>
          </div>
        </Modal>
      );
    }

    if (modal.type === "addSize") {
      return (
        <Modal title={`Tambah Size — ${modal.data.name}`} onClose={() => setModal(null)}>
          <Field label="Size (S / M / L / XL)">
            <input style={inputStyle} value={form.size || ""} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="Contoh: Large" />
          </Field>
          <Field label="Harga Tambahan (Rp)">
            <input
              style={inputStyle}
              type="number"
              value={form.additional_price || ""}
              onChange={(e) => setForm({ ...form, additional_price: e.target.value })}
              placeholder="0"
            />
          </Field>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={handleAddSize}>
              Simpan
            </Btn>
          </div>
        </Modal>
      );
    }

    if (modal.type === "editCategory") {
      const isEdit = !!modal.data;
      return (
        <Modal title={isEdit ? "Edit Kategori" : "Tambah Kategori"} onClose={() => setModal(null)}>
          <Field label="Nama Kategori">
            <input style={inputStyle} value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama kategori" />
          </Field>
          <Field label="Deskripsi">
            <textarea
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Deskripsi kategori"
            />
          </Field>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={handleSaveCategory}>
              Simpan
            </Btn>
          </div>
        </Modal>
      );
    }

    if (modal.type === "updateStatus") {
      return (
        <Modal title={`Update Status — Order #${modal.data.id}`} onClose={() => setModal(null)}>
          <p style={{ color: C.textMuted, fontSize: 13, marginBottom: 16 }}>
            Customer: <strong style={{ color: C.text }}>{modal.data.customer_name}</strong>
          </p>
          <Field label="Status Pesanan">
            <select style={inputStyle} value={form.status || ""} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {["Pending", "Processing", "Shipped", "Completed", "Cancelled"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Batal
            </Btn>
            <Btn variant="primary" onClick={handleUpdateOrderStatus}>
              Update
            </Btn>
          </div>
        </Modal>
      );
    }

    if (modal.type === "orderDetail") {
      const o = modal.data;
      return (
        <Modal title={`Detail Order #${o.id}`} onClose={() => setModal(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            {[
              ["Customer", o.customer_name],
              ["Total", fmtRupiah(o.total_price)],
              ["Status", <Badge key="s" text={o.status} color={STATUS_COLORS[o.status]} />],
              ["Alamat", o.address || "-"],
              ["Catatan", o.notes || "-"],
              ["Tanggal", fmtDate(o.created_at)],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: 12, borderBottom: `1px solid ${C.borderSoft}`, paddingBottom: 8 }}>
                <span style={{ color: C.textFaint, minWidth: 90 }}>{k}</span>
                <span style={{ color: C.text }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, textAlign: "right" }}>
            <Btn variant="secondary" onClick={() => setModal(null)}>
              Tutup
            </Btn>
          </div>
        </Modal>
      );
    }

    return null;
  };

  // ============================================================
  // LAYOUT
  // ============================================================
  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.page}; font-family: 'Inter', -apple-system, sans-serif; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: ${C.page}; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        input:focus, select:focus, textarea:focus {
          border-color: ${C.primary} !important;
          box-shadow: 0 0 0 3px ${C.primarySoft};
        }
      `}</style>

      <div style={{ display: "flex", minHeight: "100vh", background: C.page }}>
        {/* SIDEBAR */}
        <motion.aside
          animate={{ width: sidebarOpen ? 220 : 64 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          style={{
            background: C.card,
            borderRight: `1px solid ${C.border}`,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {/* Logo */}
          <div style={{ padding: "20px 16px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                background: C.primary,
                color: "#fff",
                width: 36,
                height: 36,
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Coffee size={18} />
            </div>
            {sidebarOpen && (
              <div>
                <div style={{ color: C.text, fontWeight: 800, fontSize: 14, lineHeight: 1 }}>Superadmin</div>
                <div style={{ color: C.textFaint, fontSize: 11, marginTop: 2 }}>Dashboard Panel</div>
              </div>
            )}
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 4 }}>
            {menus.map((m) => {
              const active = activeMenu === m.key;
              const Icon = m.icon;
              return (
                <motion.button
                  key={m.key}
                  whileHover={{ x: active ? 0 : 2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveMenu(m.key)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "none",
                    cursor: "pointer",
                    width: "100%",
                    textAlign: "left",
                    background: active ? C.primarySoft : "transparent",
                    color: active ? C.primary : C.textMuted,
                    fontWeight: active ? 700 : 500,
                    fontSize: 13,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon size={17} style={{ flexShrink: 0 }} />
                  {sidebarOpen && <span>{m.label}</span>}
                  {active && sidebarOpen && (
                    <motion.span
                      layoutId="activeDot"
                      style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: C.primary }}
                    />
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Collapse toggle */}
          <div style={{ padding: "12px 8px", borderTop: `1px solid ${C.border}` }}>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: 8,
                border: "none",
                background: C.primarySoft,
                color: C.primary,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </motion.button>
          </div>
        </motion.aside>

        {/* MAIN */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Header */}
          <header
            style={{
              background: C.card,
              borderBottom: `1px solid ${C.border}`,
              padding: "14px 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {(() => {
                const Icon = menus.find((m) => m.key === activeMenu)?.icon || LayoutDashboard;
                return <Icon size={20} color={C.primary} />;
              })()}
              <h1 style={{ color: C.text, fontSize: 18, fontWeight: 800 }}>{menus.find((m) => m.key === activeMenu)?.label}</h1>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Btn variant="outline" onClick={handleRefresh}>
                <motion.span
                  animate={refreshing ? { rotate: 360 } : { rotate: 0 }}
                  transition={refreshing ? { repeat: Infinity, duration: 0.8, ease: "linear" } : {}}
                  style={{ display: "flex" }}
                >
                  <RefreshCw size={14} />
                </motion.span>
                Refresh
              </Btn>
              <div
                style={{
                  background: C.primary,
                  borderRadius: 8,
                  padding: "6px 14px",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <UserRound size={14} /> Superadmin
              </div>
            </div>
          </header>

          {/* Content */}
          <main style={{ flex: 1, overflowY: "auto", padding: 24 }}>
            <PageFade keyName={activeMenu}>{renderContent()}</PageFade>
          </main>
        </div>
      </div>

      {/* Modals */}
      {renderModal()}

      {/* Toasts */}
      <Toast toasts={toasts} />
    </>
  );
}