import express from 'express';
const router = express.Router();

import {
  checkout,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  getOrderById
} from '../controller/orderControllers.js';

import { verifyToken } from '../middleware/authMiddleware.js';

// 🛒 Route untuk Customer
router.post('/checkout', verifyToken, checkout);
router.get('/history', verifyToken, getMyOrders);

// 📦 Route untuk Admin/Superadmin
router.get('/admin/orders', verifyToken, getAllOrders);
router.put('/admin/orders/:id/status', verifyToken, updateOrderStatus); // ✨ Diubah dari .patch ke .put

// 📝 Route Detail (Selalu taruh di paling bawah agar tidak bentrok)
router.get('/:id', verifyToken, getOrderById);

export default router;