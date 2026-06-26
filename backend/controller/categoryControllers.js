import db from '../config/db.js';

// 1. LIHAT SEMUA KATEGORI (Bisa diakses semua orang)
export const getAllCategories = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM categories');
        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal mengambil kategori" });
    }
};

// 2. TAMBAH KATEGORI BARU (Hanya Admin)
export const createCategory = async (req, res) => {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Nama kategori wajib diisi!" });

    try {
        const [result] = await db.query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
        res.status(201).json({ success: true, message: "Kategori berhasil ditambahkan!", categoryId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal menambahkan kategori" });
    }
};

// 3. UBAH KATEGORI (Hanya Admin)
export const updateCategory = async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;

    try {
        const [result] = await db.query(
            'UPDATE categories SET name = ?, description = ? WHERE id = ?',
            [name, description, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Kategori tidak ditemukan!" });
        }

        res.status(200).json({ success: true, message: "Kategori berhasil diperbarui!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal memperbarui kategori" });
    }
};

// 4. HAPUS KATEGORI (Hanya Admin)
export const deleteCategory = async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await db.query('DELETE FROM categories WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Kategori tidak ditemukan!" });
        }

        res.status(200).json({ success: true, message: "Kategori berhasil dihapus!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ 
            success: false, 
            message: "Gagal menghapus kategori. Pastikan tidak ada produk yang masih terhubung dengan kategori ini!" 
        });
    }
};