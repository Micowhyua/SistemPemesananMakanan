import db from '../config/db.js';

// ==========================================
// 1. TAMBAH / UPDATE RATING & ULASAN (Customer)
// ==========================================
// addReview - versi multi-media + validasi pembelian
export const addReview = async (req, res) => {
    const { product_id, rating, comment } = req.body;
    const user_id = req.user.id;

    if (!product_id || !rating) {
        return res.status(400).json({ success: false, message: "Product ID dan Rating wajib diisi!" });
    }
    if (rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, message: "Rating harus berada di antara angka 1 sampai 5!" });
    }

    try {
        const [product] = await db.query('SELECT id FROM products WHERE id = ?', [product_id]);
        if (product.length === 0) return res.status(404).json({ success: false, message: "Produk tidak ditemukan!" });

        // ✅ Validasi: user wajib sudah membeli & order selesai
        const [purchase] = await db.query(
            `SELECT oi.id 
             FROM order_items oi
             JOIN orders o ON oi.order_id = o.id
             WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'completed'
             LIMIT 1`,
            [user_id, product_id]
        );
        if (purchase.length === 0) {
            return res.status(403).json({ success: false, message: "Kamu hanya bisa memberi ulasan untuk produk yang sudah dibeli." });
        }

        const [existingReview] = await db.query(
            'SELECT id FROM reviews WHERE user_id = ? AND product_id = ?',
            [user_id, product_id]
        );

        // req.files berasal dari multer.array('media', 5) → bisa banyak file
        const files = req.files || [];

        let reviewId;
        if (existingReview.length > 0) {
            reviewId = existingReview[0].id;
            await db.query(
                'UPDATE reviews SET rating = ?, comment = ? WHERE id = ?',
                [rating, comment, reviewId]
            );
            // Hapus media lama biar diganti dengan media baru
            await db.query('DELETE FROM review_media WHERE review_id = ?', [reviewId]);
        } else {
            const [result] = await db.query(
                'INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)',
                [user_id, product_id, rating, comment]
            );
            reviewId = result.insertId;
        }

        // Simpan setiap file ke review_media
        for (const file of files) {
            const mediaType = file.mimetype.startsWith('video') ? 'video' : 'image';
            await db.query(
                'INSERT INTO review_media (review_id, media_url, media_type) VALUES (?, ?, ?)',
                [reviewId, file.path, mediaType]
            );
        }

        return res.status(existingReview.length > 0 ? 200 : 201).json({
            success: true,
            message: existingReview.length > 0 ? "Ulasan berhasil diperbarui!" : "Terima kasih! Ulasan berhasil ditambahkan."
        });
    } catch (error) {
        console.error("Add Review Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 2. AMBIL ULASAN BERDASARKAN ID PRODUK (Customer/Detail Produk)
// ==========================================
// getProductReviews - sertakan array media per review
export const getProductReviews = async (req, res) => {
    const { productId } = req.params;
    try {
        const [reviews] = await db.query(
            `SELECT r.id, r.rating, r.comment, r.created_at, u.name as user_name, u.profile_image 
             FROM reviews r 
             JOIN users u ON r.user_id = u.id 
             WHERE r.product_id = ? 
             ORDER BY r.created_at DESC`,
            [productId]
        );

        // Ambil semua media untuk review-review di atas
        if (reviews.length > 0) {
            const reviewIds = reviews.map(r => r.id);
            const [media] = await db.query(
                `SELECT review_id, media_url, media_type FROM review_media WHERE review_id IN (?)`,
                [reviewIds]
            );
            for (const r of reviews) {
                r.media = media.filter(m => m.review_id === r.id);
            }
        } else {
            reviews.forEach(r => r.media = []);
        }

        const [stats] = await db.query(
            'SELECT AVG(rating) as average_rating, COUNT(id) as total_reviews FROM reviews WHERE product_id = ?',
            [productId]
        );

        return res.status(200).json({
            success: true,
            stats: {
                average_rating: parseFloat(stats[0].average_rating || 0).toFixed(1),
                total_reviews: stats[0].total_reviews
            },
            reviews
        });
    } catch (error) {
        console.error("Get Reviews Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 3. HAPUS ULASAN (Bisa oleh User pemilik / Admin / Super Admin)
// ==========================================
export const deleteReview = async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.id;
    const user_role = req.user.role;

    try {
        const [review] = await db.query('SELECT * FROM reviews WHERE id = ?', [id]);
        if (review.length === 0) return res.status(404).json({ success: false, message: "Ulasan tidak ditemukan!" });

        const isOwner = review[0].user_id === user_id;
        
        // Disesuaikan dengan enum database kamu yang menggunakan 'admin' dan 'super_admin'
        const isAdmin = user_role === 'admin' || user_role === 'super_admin';

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ success: false, message: "Anda tidak memiliki akses!" });
        }

        await db.query('DELETE FROM reviews WHERE id = ?', [id]);
        return res.status(200).json({ success: true, message: "Ulasan berhasil dihapus!" });
    } catch (error) {
        console.error("Delete Review Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 4. TOGGLE WISHLIST (Customer)
// ==========================================
export const toggleWishlist = async (req, res) => {
    const { product_id } = req.body;
    const user_id = req.user.id;

    if (!product_id) return res.status(400).json({ success: false, message: "Product ID wajib diisi!" });

    try {
        const [product] = await db.query('SELECT id FROM products WHERE id = ?', [product_id]);
        if (product.length === 0) return res.status(404).json({ success: false, message: "Produk tidak ditemukan!" });

        const [wishlistExist] = await db.query(
            'SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?',
            [user_id, product_id]
        );

        if (wishlistExist.length > 0) {
            await db.query('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [user_id, product_id]);
            return res.status(200).json({ success: true, isWishlist: false, message: "Dihapus dari wishlist." });
        } else {
            await db.query('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)', [user_id, product_id]);
            return res.status(201).json({ success: true, isWishlist: true, message: "Berhasil ditambahkan ke wishlist." });
        }
    } catch (error) {
        console.error("Toggle Wishlist Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 5. AMBIL SEMUA DAFTAR WISHLIST USER (Customer)
// ==========================================
export const getUserWishlist = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [wishlists] = await db.query(
            `SELECT w.id as wishlist_id, p.id as product_id, p.name, p.price, p.image, p.description 
             FROM wishlists w
             JOIN products p ON w.product_id = p.id
             WHERE w.user_id = ? 
             ORDER BY w.created_at DESC`,
            [user_id]
        );
        return res.status(200).json({ success: true, data: wishlists });
    } catch (error) {
        console.error("Get Wishlist Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 6. 👑 AMBIL SEMUA REVIEWS (Untuk Dashboard Superadmin)
// ==========================================
export const getAllReviews = async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT r.*, u.name as user_name, p.name as product_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            JOIN products p ON r.product_id = p.id
            ORDER BY r.created_at DESC
        `);
        return res.status(200).json({ success: true, data: reviews });
    } catch (error) {
        console.error("Get All Reviews Admin Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ==========================================
// 7. 👑 STATISTIK PRODUK PALING BANYAK DI-WISHLIST (Untuk Dashboard Superadmin)
// ==========================================
export const getWishlistStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT p.name, COUNT(w.id) as total_wishlist 
            FROM wishlists w 
            JOIN products p ON p.id = w.product_id 
            GROUP BY p.id 
            ORDER BY total_wishlist DESC
        `);
        return res.status(200).json({ success: true, data: stats });
    } catch (error) {
        console.error("Get Wishlist Stats Admin Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const canReviewProduct = async (req, res) => {
    const { productId } = req.params;
    const user_id = req.user.id;

    try {
        // Cek apakah user pernah membeli produk ini dengan order yang sudah selesai
        const [purchase] = await db.query(
            `SELECT oi.id 
             FROM order_items oi
             JOIN orders o ON oi.order_id = o.id
             WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'completed'
             LIMIT 1`,
            [user_id, productId]
        );

        const hasPurchased = purchase.length > 0;

        // Cek apakah user sudah pernah review (untuk tau ini "tambah" atau "edit")
        const [existingReview] = await db.query(
            'SELECT id, rating, comment FROM reviews WHERE user_id = ? AND product_id = ?',
            [user_id, productId]
        );

        return res.status(200).json({
            success: true,
            canReview: hasPurchased,
            existingReview: existingReview[0] || null
        });
    } catch (error) {
        console.error("Can Review Check Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};