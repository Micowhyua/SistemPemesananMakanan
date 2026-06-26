import express from 'express';
import multer from 'multer';
const router = express.Router();

// Mengambil fungsi-fungsi yang sudah diselaraskan dari controller
import { 
    addReview, 
    getProductReviews, 
    deleteReview, 
    toggleWishlist, 
    getUserWishlist,
    // canReviewProduct // Un-comment ini jika fungsinya ada di file controller yang sama
} from '../controller/reviewControllers.js'; 

// Mengambil fungsi palsu/placeholder jika canReviewProduct ada di controller lain (opsional)
import { canReviewProduct } from '../controller/reviewControllers.js'; 

// Mengambil middleware untuk mengecek login token user
import { verifyToken } from '../middleware/authMiddleware.js'; 

// ==========================================
// 📦 KONFIGURASI MULTER (UPLOAD FILES)
// ==========================================
// Menyimpan file ulasan ke dalam folder lokal 'uploads/reviews/'
const upload = multer({ dest: 'uploads/reviews/' });


// ==========================================
// ⭐ ROUTE MANAGEMENT REVIEW & RATING
// ==========================================

// 1. Cek apakah user bisa memberikan ulasan untuk produk ini (Harus login)
// GET: http://localhost:5000/api/reviews/can-review/:productId
router.get('/can-review/:productId', verifyToken, canReviewProduct);

// 2. Tambah atau update ulasan + Upload maksimal 5 file media gambar/video (Harus login)
// POST: http://localhost:5000/api/reviews
// Menggunakan upload.array('media', 5) -> Nama field di FormData frontend harus 'media'
router.post('/', verifyToken, upload.array('media', 5), addReview);

// 3. Lihat ulasan per produk (Publik, tidak perlu login)
// GET: http://localhost:5000/api/reviews/:productId
router.get('/:productId', getProductReviews);

// 4. Hapus ulasan (Harus login - Pemilik / Admin / Superadmin)
// DELETE: http://localhost:5000/api/reviews/delete/:id
router.delete('/delete/:id', verifyToken, deleteReview);


// ==========================================
// ❤️ ROUTE MANAGEMENT WISHLIST
// ==========================================

// 5. Ambil semua daftar wishlist milik user yang sedang login (Harus login)
// GET: http://localhost:5000/api/reviews/wishlist/all
router.get('/wishlist/all', verifyToken, getUserWishlist);

// 6. Tambah atau hapus otomatis produk dari wishlist (Harus login)
// POST: http://localhost:5000/api/reviews/wishlist
router.post('/wishlist', verifyToken, toggleWishlist);

export default router;