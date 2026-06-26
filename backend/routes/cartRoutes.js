import express from 'express';
const router = express.Router();
// ✨ Pastikan fungsi checkout sudah di-import dari controller kamu di sini:
import { addToCart, getCart, updateCartItem, deleteCartItem, checkout } from '../controller/cartControllers.js';
import { verifyToken } from '../middleware/authMiddleware.js';

// Semua rute keranjang wajib login (verifyToken)
router.post('/', verifyToken, addToCart);           // Create
router.get('/', verifyToken, getCart);             // Read
router.put('/', verifyToken, updateCartItem);       // Update
router.delete('/:id', verifyToken, deleteCartItem); // Delete (id dikirim via URL)

// ✨ TAMBAHKAN RUTE INI JANGAN SAMPAI LEWAT:
router.post('/checkout', verifyToken, checkout);    // Proses Checkout & Midtrans Snap Token

export default router;