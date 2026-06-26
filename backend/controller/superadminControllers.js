import db from '../config/db.js';

// ==========================================
// 📊 DASHBOARD & LAPORAN
// ==========================================
const getDashboardStats = async (req, res) => {
    try {
        const [customers] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'customer'");
        const [admins] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
        const [products] = await db.query("SELECT COUNT(*) AS total FROM products");
        const [orders] = await db.query("SELECT COUNT(*) AS total FROM orders");
        const [revenue] = await db.query("SELECT SUM(total_price) AS total FROM orders WHERE status = 'Completed'");
        const [reviews] = await db.query("SELECT COUNT(*) AS total FROM reviews");

        return res.status(200).json({
            success: true,
            data: {
                totalCustomer: customers[0].total,
                totalAdmin: admins[0].total,
                totalProduk: products[0].total,
                totalPesanan: orders[0].total,
                totalPendapatan: revenue[0].total || 0,
                totalReview: reviews[0].total
            }
        });
    } catch (error) {
        console.error("Dashboard Stats Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

const getSalesReport = async (req, res) => {
    try {
        const [daily] = await db.query("SELECT DATE(created_at) as date, SUM(total_price) as revenue, COUNT(id) as total_orders FROM orders WHERE status = 'Completed' GROUP BY DATE(created_at)");
        const [monthly] = await db.query("SELECT DATE_FORMAT(created_at, '%Y-%m') as month, SUM(total_price) as revenue FROM orders WHERE status = 'Completed' GROUP BY month");
        const [topProducts] = await db.query(`
            SELECT p.name, SUM(oi.quantity) as total_sold 
            FROM order_items oi 
            JOIN products p ON oi.product_id = p.id 
            GROUP BY p.id ORDER BY total_sold DESC LIMIT 5
        `);
        const [customerCount] = await db.query("SELECT COUNT(DISTINCT user_id) as total_customers FROM orders");

        return res.status(200).json({
            success: true,
            data: { dailyRevenue: daily, monthlyRevenue: monthly, topProducts, totalUniqueCustomers: customerCount[0].total_customers }
        });
    } catch (error) {
        console.error("Sales Report Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
    }
};

// ==========================================
// 👥 MANAJEMEN USER
// ==========================================
const getAllUsers = async (req, res) => {
    try {
        const { role } = req.query; 
        
        // TAMBAHKAN WHERE is_active = 1
        let sql = "SELECT id, name, email, phone, role, is_verified, created_at FROM users WHERE is_active = 1";
        let params = [];
        
        if (role) {
            sql += " AND role = ?"; // Ubah dari WHERE menjadi AND
            params.push(role);
        }
        
        const [users] = await db.query(sql, params);
        return res.status(200).json({ success: true, data: users });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getUserById = async (req, res) => {
    try {
        const [user] = await db.query("SELECT id, name, email, phone, address, profile_image, role, is_verified FROM users WHERE id = ?", [req.params.id]);
        if (user.length === 0) return res.status(404).json({ success: false, message: "User tidak ditemukan" });
        return res.status(200).json({ success: true, data: user[0] });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        await db.query("UPDATE users SET role = ? WHERE id = ?", [role, req.params.id]);
        return res.status(200).json({ success: true, message: "Role user berhasil diperbarui" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Ubah status is_active menjadi 0 (dianggap terhapus/nonaktif)
        const [result] = await db.query("UPDATE users SET is_active = 0 WHERE id = ?", [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "User tidak ditemukan" });
        }

        return res.status(200).json({ success: true, message: "User berhasil dinonaktifkan (dihapus dari sistem)" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ==========================================
// 🍵 MANAJEMEN PRODUK & VARIASI SIZE
// ==========================================
const getAllProducts = async (req, res) => {
    try {
        const [products] = await db.query(`
            SELECT p.*, c.name as category_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.id DESC
        `);
        return res.status(200).json({ success: true, data: products });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const createProduct = async (req, res) => {
    try {
        const { category_id, name, description, price, stock, image, is_popular } = req.body;
        const [result] = await db.query(
            "INSERT INTO products (category_id, name, description, price, stock, image, is_popular) VALUES (?, ?, ?, ?, ?, ?, ?)", 
            [category_id, name, description, price, stock, image, is_popular || false]
        );
        return res.status(201).json({ success: true, id: result.insertId, message: "Produk berhasil ditambahkan" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { category_id, name, description, price, stock, image, is_popular } = req.body;
        await db.query(
            "UPDATE products SET category_id=?, name=?, description=?, price=?, stock=?, image=?, is_popular=? WHERE id=?", 
            [category_id, name, description, price, stock, image, is_popular, req.params.id]
        );
        return res.status(200).json({ success: true, message: "Produk berhasil diperbarui" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const deleteProduct = async (req, res) => {
    try {
        await db.query("DELETE FROM products WHERE id = ?", [req.params.id]);
        return res.status(200).json({ success: true, message: "Produk berhasil dihapus" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const addProductSize = async (req, res) => {
    try {
        const { product_id, size, additional_price } = req.body;
        await db.query("INSERT INTO product_sizes (product_id, size, additional_price) VALUES (?, ?, ?)", [product_id, size, additional_price]);
        return res.status(201).json({ success: true, message: "Size produk berhasil ditambahkan" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateProductSize = async (req, res) => {
    try {
        const { size, additional_price } = req.body;
        await db.query("UPDATE product_sizes SET size=?, additional_price=? WHERE id=?", [size, additional_price, req.params.id]);
        return res.status(200).json({ success: true, message: "Size produk berhasil diubah" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const deleteProductSize = async (req, res) => {
    try {
        await db.query("DELETE FROM product_sizes WHERE id = ?", [req.params.id]);
        return res.status(200).json({ success: true, message: "Size produk berhasil dihapus" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// ==========================================
// 📂 MANAJEMEN KATEGORI
// ==========================================
const getAllCategories = async (req, res) => {
    try {
        const [categories] = await db.query("SELECT * FROM categories ORDER BY id DESC");
        return res.status(200).json({ success: true, data: categories });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;
        await db.query("INSERT INTO categories (name, description) VALUES (?, ?)", [name, description]);
        return res.status(201).json({ success: true, message: "Kategori berhasil ditambahkan" });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

const updateCategory = async (req, res) => {
    try {
        const { name, description } = req.body;
        await db.query("UPDATE categories SET name=?, description=? WHERE id=?", [name, description, req.params.id]);
        return res.status(200).json({ success: true, message: "Kategori berhasil diubah" });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

const deleteCategory = async (req, res) => {
    try {
        await db.query("DELETE FROM categories WHERE id = ?", [req.params.id]);
        return res.status(200).json({ success: true, message: "Kategori berhasil dihapus" });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

// ==========================================
// 📦 MANAJEMEN PESANAN
// ==========================================
const getAllOrders = async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT o.*, u.name as customer_name 
            FROM orders o 
            JOIN users u ON o.user_id = u.id 
            ORDER BY o.created_at DESC
        `);
        return res.status(200).json({ success: true, data: orders });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

const getOrderById = async (req, res) => {
    try {
        const [order] = await db.query("SELECT * FROM orders WHERE id = ?", [req.params.id]);
        if (order.length === 0) return res.status(404).json({ success: false, message: "Pesanan tidak ditemukan" });

        const [items] = await db.query(`
            SELECT oi.*, p.name as product_name, ps.size 
            FROM order_items oi 
            JOIN products p ON oi.product_id = p.id 
            LEFT JOIN product_sizes ps ON oi.size_id = ps.id 
            WHERE oi.order_id = ?
        `, [req.params.id]);

        const [history] = await db.query("SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC", [req.params.id]);

        return res.status(200).json({ success: true, data: { order: order[0], items, history } });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body; 
        await db.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id]);
        await db.query("INSERT INTO order_status_history (order_id, status) VALUES (?, ?)", [req.params.id, status]);
        return res.status(200).json({ success: true, message: `Status pesanan diubah ke ${status}` });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

// ==========================================
// ⭐ MANAJEMEN REVIEW & RATING
// ==========================================
const getAllReviews = async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT r.*, u.name as user_name, p.name as product_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            JOIN products p ON r.product_id = p.id
            ORDER BY r.created_at DESC
        `);
        return res.status(200).json({ success: true, data: reviews });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

const deleteReview = async (req, res) => {
    try {
        await db.query("DELETE FROM reviews WHERE id = ?", [req.params.id]);
        return res.status(200).json({ success: true, message: "Review berhasil dihapus" });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

// ==========================================
// ❤️ STATISTIK WISHLIST
// ==========================================
const getWishlistStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT p.name, COUNT(w.id) as total_wishlist 
            FROM wishlists w 
            JOIN products p ON p.id = w.product_id 
            GROUP BY p.id 
            ORDER BY total_wishlist DESC
        `);
        return res.status(200).json({ success: true, data: stats });
    } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

// EXPORT SINKRON TANPA FITUR KURIR
export { 
    getDashboardStats, getSalesReport, getAllUsers, getUserById, 
    updateUserRole, deleteUser, 
    getAllProducts,   
    createProduct, updateProduct, 
    deleteProduct, addProductSize, updateProductSize, deleteProductSize, 
    getAllCategories, 
    createCategory, updateCategory, deleteCategory, getAllOrders, 
    getOrderById, updateOrderStatus, 
    getAllReviews, deleteReview, getWishlistStats 
};