import express from 'express';
const router = express.Router();
import { register, login, verifyOtp, forgotPassword, resetPassword } from '../controller/authControllers.js';

router.post('/register', register);
router.post('/login', login);
router.post('/verify-otp', verifyOtp);
router.post('/forgot-password', forgotPassword); // Baru
router.post('/reset-password', resetPassword);   // Baru

export default router;