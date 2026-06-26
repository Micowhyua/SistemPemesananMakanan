import express from 'express';
const router = express.Router();

// 🚀 PERBAIKAN: Gunakan kurung kurawal { verifyToken } sesuai dengan named export-nya
import { verifyToken } from '../middleware/authMiddleware.js'; 

import { 
  getProfile, 
  updateProfile, 
  changePassword, 
  getProfileStats, 
  getOrderHistory, 
  getWishlist, 
  getUserReviews 
} from '../controller/profileControllers.js';

// 🚀 PERBAIKAN: Ganti 'auth' menjadi 'verifyToken' pada setiap rute
router.get('/', verifyToken, getProfile);
router.put('/', verifyToken, updateProfile);
router.put('/password', verifyToken, changePassword);
router.get('/stats', verifyToken, getProfileStats);
router.get('/orders', verifyToken, getOrderHistory);
router.get('/wishlist', verifyToken, getWishlist);
router.get('/reviews', verifyToken, getUserReviews);

export default router;