import express from 'express';
const router = express.Router();

// 1. Pastikan 'updateCategory' dan 'deleteCategory' ikut diimpor di sini ✨
import { 
    getAllCategories, 
    createCategory, 
    updateCategory, 
    deleteCategory 
} from '../controller/categoryControllers.js';
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js';

// Ambil semua kategori (Bisa diakses siapa saja)
router.get('/', getAllCategories);

// Tambah kategori baru (Wajib Admin)
router.post('/', verifyToken, isAdmin, createCategory);

// 2. TAMBAHKAN BARIS INI: Untuk mengizinkan Edit Kategori berdasarkan ID ✨
router.put('/:id', verifyToken, isAdmin, updateCategory);

// 3. TAMBAHKAN BARIS INI: Untuk mengizinkan Hapus Kategori berdasarkan ID ✨
router.delete('/:id', verifyToken, isAdmin, deleteCategory);

export default router;