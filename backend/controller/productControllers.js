import db from '../config/db.js';

// 1. Ambil semua produk beserta ukuran dan kategorinya
export const getAllProducts = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                p.id AS product_id, p.name AS product_name, p.price AS base_price, p.stock, p.image,
                c.name AS category_name,
                ps.size, ps.additional_price
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN product_sizes ps ON p.id = ps.product_id
        `);

        const products = [];
        rows.forEach(row => {
            let product = products.find(p => p.id === row.product_id);
            if (!product) {
                product = {
                    id: row.product_id,
                    name: row.product_name,
                    category: row.category_name,
                    base_price: row.base_price,
                    stock: row.stock,
                    image: row.image,
                    sizes: []
                };
                products.push(product);
            }
            if (row.size) {
                product.sizes.push({
                    size: row.size,
                    additional_price: row.additional_price
                });
            }
        });

        res.status(200).json({ success: true, data: products });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal mengambil data produk" });
    }
};

// 2. Tambah produk baru beserta ukuran (Sudah diamankan)
export const createProduct = async (req, res) => {
    const { category_id, name, description, price, stock, image, is_popular, sizes } = req.body;

    if (!name || !price) {
        return res.status(400).json({ success: false, message: "Nama dan harga produk wajib diisi!" });
    }

    let connection = null;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [productResult] = await connection.query(
            'INSERT INTO products (category_id, name, description, price, stock, image, is_popular) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [category_id || null, name, description || null, price, stock || 0, image || null, is_popular || false]
        );

        const newProductId = productResult.insertId;

        if (sizes && sizes.length > 0) {
            for (let item of sizes) {
                if (item.size) {
                    await connection.query(
                        'INSERT INTO product_sizes (product_id, size, additional_price) VALUES (?, ?, ?)',
                        [newProductId, item.size, item.additional_price || 0]
                    );
                }
            }
        }

        await connection.commit();
        res.status(201).json({ 
            success: true, 
            message: "Produk kopi dan varian ukurannya berhasil ditambahkan!",
            productId: newProductId
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error("DETAIL ERROR BACKEND (CREATE):", error.message);
        res.status(500).json({ success: false, message: "Gagal menambahkan produk dan ukuran", error: error.message });
    } finally {
        if (connection) connection.release();
    }
};

// 3. EDIT / UPDATE PRODUK BESERTA UKURAN (Tambahan Baru ✨)
export const updateProduct = async (req, res) => {
    const { id } = req.params; // Mengambil ID produk dari URL
    const { category_id, name, description, price, stock, image, is_popular, sizes } = req.body;

    if (!name || !price) {
        return res.status(400).json({ success: false, message: "Nama dan harga produk wajib diisi!" });
    }

    let connection = null;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // A. Update data utama produk di tabel `products`
        await connection.query(
            `UPDATE products 
             SET category_id = ?, name = ?, description = ?, price = ?, stock = ?, image = ?, is_popular = ? 
             WHERE id = ?`,
            [category_id || null, name, description || null, price, stock || 0, image || null, is_popular || false, id]
        );

        // B. Hapus varian ukuran lama terlebih dahulu agar tidak menumpuk/duplikat
        await connection.query('DELETE FROM product_sizes WHERE product_id = ?', [id]);

        // C. Masukkan varian ukuran yang baru jika ada
        if (sizes && sizes.length > 0) {
            for (let item of sizes) {
                if (item.size) {
                    await connection.query(
                        'INSERT INTO product_sizes (product_id, size, additional_price) VALUES (?, ?, ?)',
                        [id, item.size, item.additional_price || 0]
                    );
                }
            }
        }

        await connection.commit();
        res.status(200).json({ 
            success: true, 
            message: "Produk dan varian ukurannya berhasil diperbarui!" 
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error("DETAIL ERROR BACKEND (UPDATE):", error.message);
        res.status(500).json({ success: false, message: "Gagal memperbarui data produk", error: error.message });
    } finally {
        if (connection) connection.release();
    }
};

export const deleteProduct = async (req, res) => {
    const { id } = req.params; // Mengambil ID produk dari URL yang akan dihapus

    let connection = null;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // A. Hapus data ukuran yang terikat dengan ID produk ini terlebih dahulu (di tabel product_sizes)
        // Langkah ini wajib agar database tidak memicu error "foreign key constraint"
        await connection.query('DELETE FROM product_sizes WHERE product_id = ?', [id]);

        // B. Baru setelah itu hapus produk utama dari tabel `products`
        const [result] = await connection.query('DELETE FROM products WHERE id = ?', [id]);

        // C. Cek apakah ada baris produk yang benar-benar terhapus
        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Produk tidak ditemukan!" });
        }

        await connection.commit();
        res.status(200).json({ 
            success: true, 
            message: "Produk dan varian ukurannya berhasil dihapus dari sistem!" 
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error("DETAIL ERROR BACKEND (DELETE):", error.message);
        res.status(500).json({ 
            success: false, 
            message: "Gagal menghapus produk", 
            error: error.message 
        });
    } finally {
        if (connection) connection.release();
    }
};