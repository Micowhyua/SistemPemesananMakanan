import db from '../config/db.js';

/**
 * @desc    Mengambil semua data kebutuhan beranda/landing page user dalam satu request
 * @route   GET /api/user/home
 * @access  Private (User Pelanggan)
 */
export const getUserHomeData = async (req, res) => {
    // Ambil userId dari token middleware, aman jika user belum login/guest (optional auth)
    const userId = req.user?.id || null;

    try {
        // 1. DATA PROFIL SINGKAT USER (Sesuai skema: id, name, email, phone, profile_image)
        let userProfile = null;
        if (userId) {
            const [userRows] = await db.query(
                'SELECT id, name, email, phone, profile_image FROM users WHERE id = ? LIMIT 1', 
                [userId]
            );
            if (userRows.length > 0) {
                userProfile = userRows[0];
            }
        }

        // 2. DAFTAR KATEGORI AKTIF (Dari tabel categories)
        const [categories] = await db.query(
            'SELECT id, name, description FROM categories ORDER BY name ASC'
        );

        // 3. MENU POPULER / BANNER PROMOSI (Dari tabel products WHERE is_popular = true)
        // Menghitung rata-rata rating secara realtime dari tabel reviews
        const [popularRows] = await db.query(`
            SELECT 
                p.id, 
                p.name, 
                p.description, 
                p.price AS base_price, 
                p.image, 
                p.stock,
                c.name AS category_name,
                IFNULL(ROUND(AVG(r.rating), 1), 0) AS rating,
                COUNT(r.id) AS total_reviews
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN reviews r ON p.id = r.product_id
            WHERE p.is_popular = 1 AND p.stock > 0
            GROUP BY p.id
            ORDER BY rating DESC, total_reviews DESC
            LIMIT 6
        `);

        // 4. SEMUA PRODUK & VARIAN UKURAN (Join products, categories, product_sizes, dan reviews)
        const [allProductRows] = await db.query(`
            SELECT 
                p.id AS product_id, 
                p.name AS product_name, 
                p.description AS product_desc,
                p.price AS base_price, 
                p.stock, 
                p.image,
                c.name AS category_name,
                ps.id AS size_id, 
                ps.size AS size_name, 
                ps.additional_price,
                IFNULL(ROUND(AVG(r.rating), 1), 0) AS rating,
                COUNT(r.id) AS total_reviews
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN product_sizes ps ON p.id = ps.product_id
            LEFT JOIN reviews r ON p.id = r.product_id
            GROUP BY p.id, ps.id
            ORDER BY p.id DESC
        `);

        // 5. RESTRUKTURISASI DATA ONE-TO-MANY (Mengelompokkan ukuran ke dalam produknya)
        const catalogProducts = [];
        
        allProductRows.forEach(row => {
            let product = catalogProducts.find(p => p.id === row.product_id);
            
            if (!product) {
                product = {
                    id: row.product_id,
                    name: row.product_name,
                    description: row.product_desc,
                    category: row.category_name,
                    base_price: parseFloat(row.base_price),
                    stock: row.stock,
                    image: row.image,
                    rating: parseFloat(row.rating),
                    total_reviews: row.total_reviews,
                    available_sizes: []
                };
                catalogProducts.push(product);
            }
            
            // Jika produk memiliki relasi ukuran di tabel product_sizes, masukkan ke array
            if (row.size_id) {
                product.available_sizes.push({
                    id: row.size_id,
                    size: row.size_name, // Mengambil nilai ENUM('Small','Medium','Large')
                    additional_price: parseFloat(row.additional_price || 0)
                });
            }
        });

        // 6. RESPONSE JSON PROFESIONAL (Standar Industri Enterprise)
        return res.status(200).json({
            success: true,
            message: "Data beranda berhasil dimuat.",
            data: {
                user: userProfile ? {
                    id: userProfile.id,
                    name: userProfile.name,
                    email: userProfile.email,
                    profile_image: userProfile.profile_image
                } : null,
                categories: categories,
                promotions: popularRows.map(item => ({
                    id: item.id,
                    name: item.name,
                    description: item.description,
                    category: item.category_name,
                    price: parseFloat(item.base_price),
                    image: item.image,
                    stock: item.stock,
                    rating: parseFloat(item.rating),
                    total_reviews: item.total_reviews
                })),
                products: catalogProducts
            }
        });

    } catch (error) {
        // Logging detail untuk developer di server console
        console.error("Error pada getUserHomeData controller:", error);
        
        // Response aman untuk client
        return res.status(500).json({
            success: false,
            message: "Gagal memuat data halaman utama. Silakan coba beberapa saat lagi."
        });
    }
};