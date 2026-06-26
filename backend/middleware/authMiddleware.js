import jwt from 'jsonwebtoken';

// Middleware 1: Memverifikasi apakah user sudah login (punya token valid)
export const verifyToken = (req, res, next) => {
    // Mengambil token dari header 'Authorization' (Format: Bearer <token>)
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: "Akses ditolak! Token tidak ditemukan." });
    }

    try {
        // Verifikasi token menggunakan secret key di .env
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified; // Menyimpan data user (id, email, role) ke dalam object request
        next(); // Lanjut ke fungsi/controller berikutnya
    } catch (error) {
        res.status(403).json({ success: false, message: "Token tidak valid atau sudah kadaluwarsa." });
    }
};

// Middleware 2: Memverifikasi apakah role user adalah Admin atau Super Admin
export const isAdmin = (req, res, next) => {
    // req.user didapatkan dari middleware verifyToken yang dijalankan sebelumnya
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
        return res.status(403).json({ success: false, message: "Akses ditolak! Hanya untuk Admin." });
    }
    next();
};