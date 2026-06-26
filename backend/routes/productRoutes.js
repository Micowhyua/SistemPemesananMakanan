import express from 'express';
const router = express.Router();

// 1. Pastikan 'deleteProduct' sudah ikut diimport di baris atas ✨
import { getAllProducts, createProduct, updateProduct, deleteProduct } from '../controller/productControllers.js';
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js';

router.get('/', getAllProducts);
router.post('/', verifyToken, isAdmin, createProduct);
router.put('/:id', verifyToken, isAdmin, updateProduct);

// ✨ 2. TAMBAHKAN BARIS INI: Untuk mengizinkan admin menghapus produk berdasarkan ID
router.delete('/:id', verifyToken, isAdmin, deleteProduct);

export default router;