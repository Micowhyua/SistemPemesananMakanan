import express from 'express';
import multer from 'multer';
import path from 'path';
import { getChatHistory, uploadChatMedia } from '../controller/chatControllers.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Konfigurasi penyimpanan file Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Folder 'uploads' harus sudah dibuat manual di root backend
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// Filter jenis file yang boleh diupload
const fileFilter = (req, file, cb) => {
    const mimeType = file.mimetype;
    
    if (mimeType.startsWith('image/') || mimeType.startsWith('video/')) {
        return cb(null, true);
    } else {
        return cb(new Error('Hanya file gambar dan video yang diperbolehkan!'), false);
    }
};

const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 20 * 1024 * 1024 } // 20 MB
}).single('chatmedia'); // 'chatmedia' adalah nama key yang wajib dikirim frontend

// Definisikan rute API chat
router.get('/history/:orderId', verifyToken, getChatHistory);

// Rute upload dengan penanganan error 400 & 500 yang rapi
router.post('/upload', verifyToken, (req, res, next) => {
    upload(req, res, function (err) {
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ success: false, message: `Multer Error: ${err.message}` });
        } else if (err) {
            return res.status(400).json({ success: false, message: err.message });
        }

        // Jika file lolos tapi req.file kosong (misal folder uploads tidak ada)
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'File tidak terbaca oleh server. Pastikan folder uploads sudah dibuat.' });
        }

        // Teruskan ke controller utama jika sukses
        uploadChatMedia(req, res, next);
    });
});

export default router;