import express from 'express';
const router = express.Router();

// Menggunakan penamaan import sesuai file kontroler yang sudah diperbarui
import { 
    getDashboardStats, getSalesReport, getAllUsers, getUserById, 
    updateUserRole, deleteUser, getAllProducts, createProduct, updateProduct, 
    deleteProduct, addProductSize, updateProductSize, deleteProductSize, 
    getAllCategories, createCategory, updateCategory, deleteCategory, getAllOrders, 
    getOrderById, updateOrderStatus, 
    getAllReviews, deleteReview, getWishlistStats 
} from '../controller/superadminControllers.js';

// 📊 Dashboard & Laporan
router.get('/dashboard/stats', getDashboardStats);
router.get('/dashboard/sales-report', getSalesReport);

// 👥 Manajemen User
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

// 🍵 Manajemen Produk & Sizes
router.get('/products', getAllProducts);
router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);
router.post('/products/sizes', addProductSize);
router.put('/products/sizes/:id', updateProductSize);
router.delete('/products/sizes/:id', deleteProductSize);

// 📂 Manajemen Kategori
router.get('/categories', getAllCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// 📦 Manajemen Pesanan
router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrderById);
router.put('/orders/:id/status', updateOrderStatus);

// ⭐ Manajemen Review
router.get('/reviews', getAllReviews);
router.delete('/reviews/:id', deleteReview);

// ❤️ Statistik Wishlist
router.get('/wishlists/stats', getWishlistStats);

export default router;