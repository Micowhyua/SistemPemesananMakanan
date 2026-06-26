import express from 'express';
import { getUserHomeData } from '../controller/homeControllers.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Endpoint untuk halaman utama (membutuhkan autentikasi agar bisa ambil nama user)
router.get('/home', verifyToken, getUserHomeData);

export default router;