import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import { sendSuccess, sendError } from '../utils/response.js';

// ─── 1. GET PROFILE ───────────────────────────────────────────────────────────
// Mengambil informasi data diri kustomer yang aktif
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT 
        id, name, email, phone, address, profile_image,
        role, is_verified, is_active, created_at, updated_at
       FROM users
       WHERE id = ? AND is_active = 1`,
      [userId]
    );

    if (!rows.length) {
      return sendError(res, 'User tidak ditemukan atau akun dinonaktifkan.', 404);
    }

    return sendSuccess(res, 'Profil berhasil diambil.', rows[0]);
  } catch (err) {
    console.error('[getProfile]', err);
    return sendError(res, 'Gagal mengambil data profil.');
  }
};

// ─── 2. UPDATE PROFILE ────────────────────────────────────────────────────────
// Memperbarui nama, nomor telepon, alamat, dan teks URL gambar jika ada
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone, address, profile_image } = req.body;

    // Validasi input wajib
    if (!name || !name.trim()) {
      return sendError(res, 'Nama tidak boleh kosong.', 400);
    }

    // Ambil data profil lama untuk mengamankan data gambar jika tidak dikirim dari frontend
    const [existing] = await pool.query(
      'SELECT profile_image FROM users WHERE id = ?',
      [userId]
    );
    
    const finalImage = profile_image !== undefined ? profile_image : (existing[0]?.profile_image ?? null);

    await pool.query(
      `UPDATE users 
       SET name = ?, phone = ?, address = ?, profile_image = ?, updated_at = NOW()
       WHERE id = ?`,
      [name.trim(), phone || null, address || null, finalImage, userId]
    );

    // Ambil data terbaru untuk dikembalikan ke frontend
    const [updated] = await pool.query(
      `SELECT id, name, email, phone, address, profile_image, role, is_verified, updated_at
       FROM users WHERE id = ?`,
      [userId]
    );

    return sendSuccess(res, 'Profil berhasil diperbarui.', updated[0]);
  } catch (err) {
    console.error('[updateProfile]', err);
    return sendError(res, 'Gagal memperbarui profil.');
  }
};

// ─── 3. CHANGE PASSWORD ───────────────────────────────────────────────────────
// Mengubah password kustomer dengan validasi password lama
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { current_password, new_password, confirm_password } = req.body;

    if (!current_password || !new_password || !confirm_password) {
      return sendError(res, 'Semua kolom password wajib diisi.', 400);
    }

    if (new_password.length < 6) {
      return sendError(res, 'Password baru minimal berjumlah 6 karakter.', 400);
    }

    if (new_password !== confirm_password) {
      return sendError(res, 'Konfirmasi password baru tidak cocok.', 400);
    }

    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [userId]);

    if (!rows.length) {
      return sendError(res, 'User tidak ditemukan.', 404);
    }

    const isMatch = await bcrypt.compare(current_password, rows[0].password);
    if (!isMatch) {
      return sendError(res, 'Password lama yang Anda masukkan salah.', 400);
    }

    const hashedNew = await bcrypt.hash(new_password, 10);

    await pool.query(
      'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
      [hashedNew, userId]
    );

    return sendSuccess(res, 'Password Anda berhasil diubah.');
  } catch (err) {
    console.error('[changePassword]', err);
    return sendError(res, 'Gagal mengubah password.');
  }
};

// ─── 4. GET PROFILE STATS ─────────────────────────────────────────────────────
// Mengambil ringkasan data kuantitas pesanan, total belanja, dan jumlah wishlist
const getProfileStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Total orders & per-status count
    const [orderStats] = await pool.query(
      `SELECT 
        COUNT(*) AS total_orders,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'Pending'   THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN status = 'Processing' THEN 1 ELSE 0 END) AS processing,
        SUM(CASE WHEN status NOT IN ('Cancelled') THEN total_price ELSE 0 END) AS total_spent
       FROM orders
       WHERE user_id = ?`,
      [userId]
    );

    // Total ulasan ditulis
    const [reviewStats] = await pool.query(
      `SELECT COUNT(*) AS total_reviews FROM reviews WHERE user_id = ?`,
      [userId]
    );

    // Total wishlist
    const [wishlistStats] = await pool.query(
      `SELECT COUNT(*) AS total_wishlist FROM wishlists WHERE user_id = ?`,
      [userId]
    );

    // Pesanan terbaru (3 transaksi terakhir)
    const [recentOrders] = await pool.query(
      `SELECT id, invoice_number, total_price, status, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 3`,
      [userId]
    );

    return sendSuccess(res, 'Statistik profil berhasil dimuat.', {
      orders: orderStats[0] || { total_orders: 0, completed: 0, pending: 0, cancelled: 0, processing: 0, total_spent: 0 },
      reviews: reviewStats[0] || { total_reviews: 0 },
      wishlist: wishlistStats[0] || { total_wishlist: 0 },
      recent_orders: recentOrders,
    });
  } catch (err) {
    console.error('[getProfileStats]', err);
    return sendError(res, 'Gagal mengambil statistik profil.');
  }
};

// ─── 5. GET ORDER HISTORY ─────────────────────────────────────────────────────
// Menampilkan semua daftar riwayat pesanan kustomer secara lengkap
const getOrderHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const [orders] = await pool.query(
      `SELECT id, invoice_number, total_price, payment_method, status, created_at, delivered_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );

    return sendSuccess(res, 'Seluruh riwayat pesanan berhasil diambil.', orders);
  } catch (err) {
    console.error('[getOrderHistory]', err);
    return sendError(res, 'Gagal memuat riwayat pesanan.');
  }
};

// ─── 6. GET WISHLIST ──────────────────────────────────────────────────────────
// Menampilkan daftar produk kopi kegemaran kustomer yang telah disimpan
const getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const [wishlist] = await pool.query(
      `SELECT 
        w.id AS wishlist_id, 
        p.id AS product_id, 
        p.name AS product_name, 
        p.description,
        p.price, 
        p.image AS product_image, 
        w.created_at
       FROM wishlists w
       JOIN products p ON w.product_id = p.id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`,
      [userId]
    );

    return sendSuccess(res, 'Daftar produk wishlist berhasil diambil.', wishlist);
  } catch (err) {
    console.error('[getWishlist]', err);
    return sendError(res, 'Gagal memuat daftar wishlist.');
  }
};

// ─── 7. GET USER REVIEWS ──────────────────────────────────────────────────────
// Menampilkan ulasan-ulasan yang pernah dibuat kustomer terhadap produk kopi
// ✅ FIX: sebelumnya endpoint ini tidak menyertakan foto/video yang sudah
// diupload user saat membuat ulasan (tabel review_media tidak pernah di-join),
// jadi di frontend ulasan selalu tampil tanpa gambar. Sekarang setiap ulasan
// disertai array `media`, sama seperti yang dilakukan getProductReviews.
const getUserReviews = async (req, res) => {
  try {
    const userId = req.user.id;

    const [reviews] = await pool.query(
      `SELECT 
        r.id AS review_id, 
        p.id AS product_id,
        p.name AS product_name, 
        p.image AS product_image,
        r.rating, 
        r.comment, 
        r.created_at
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [userId]
    );

    if (reviews.length > 0) {
      const reviewIds = reviews.map((r) => r.review_id);
      const [media] = await pool.query(
        `SELECT review_id, media_url, media_type FROM review_media WHERE review_id IN (?)`,
        [reviewIds]
      );
      for (const r of reviews) {
        r.media = media.filter((m) => m.review_id === r.review_id);
      }
    }

    return sendSuccess(res, 'Daftar ulasan produk berhasil diambil.', reviews);
  } catch (err) {
    console.error('[getUserReviews]', err);
    return sendError(res, 'Gagal memuat ulasan kustomer.');
  }
};

export {
  getProfile,
  updateProfile,
  changePassword,
  getProfileStats,
  getOrderHistory,
  getWishlist,
  getUserReviews
};