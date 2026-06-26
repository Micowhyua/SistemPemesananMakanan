import db from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { sendOtpEmail, sendOtpWhatsApp } from '../config/otpService.js';

// ==========================================
// FUNGSI PEMBANTU
// ==========================================
const isEmail = (input) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(input);
};

const formatTo62 = (phone) => {
    let formatted = phone.trim();
    if (formatted.startsWith('0')) {
        formatted = '62' + formatted.slice(1);
    } else if (formatted.startsWith('+')) {
        formatted = formatted.slice(1);
    }
    return formatted;
};

// ==========================================
// 1. REGISTER USER
// ==========================================
const register = async (req, res) => {
    const { name, password, address, identifier } = req.body; 

    if (!name || !password || !identifier) {
        return res.status(400).json({ success: false, message: "Nama, password, dan email/nomor telepon wajib diisi!" });
    }

    try {
        let queryCheck = '';
        let emailValue = null;
        let phoneValue = null;
        let sendVia = 'email';
        let cleanIdentifier = identifier.trim();

        if (isEmail(cleanIdentifier)) {
            queryCheck = 'SELECT id, is_verified FROM users WHERE email = ?';
            emailValue = cleanIdentifier;
            sendVia = 'email';
        } else {
            queryCheck = 'SELECT id, is_verified FROM users WHERE phone = ?';
            phoneValue = formatTo62(cleanIdentifier); // Format ke 62
            cleanIdentifier = phoneValue; // Sinkronkan nilai pencarian
            sendVia = 'whatsapp';
        }

        // FIX: Menggunakan cleanIdentifier agar format pencarian sesuai dengan kolom database
        const [existingUser] = await db.query(queryCheck, [cleanIdentifier]);
        
        if (existingUser.length > 0) {
            if (existingUser[0].is_verified) {
                return res.status(400).json({ success: false, message: "Akun sudah terdaftar dan terverifikasi!" });
            } else {
                await db.query('DELETE FROM users WHERE id = ?', [existingUser[0].id]);
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); 

        await db.query(
            `INSERT INTO users (name, email, password, phone, address, otp_code, otp_expires_at, is_verified) 
             VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)`,
            [name, emailValue, hashedPassword, phoneValue, address, otpCode, expiresAt]
        );

        if (sendVia === 'whatsapp') {
            await sendOtpWhatsApp(phoneValue, otpCode);
        } else {
            await sendOtpEmail(emailValue, otpCode);
        }

        return res.status(201).json({
            success: true,
            message: `Registrasi berhasil! Kode OTP telah dikirimkan melalui ${sendVia}. Silakan lakukan verifikasi.`
        });

    } catch (error) {
        console.error("Register Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server saat registrasi." });
    }
};

// ==========================================
// 2. VERIFIKASI OTP
// ==========================================
const verifyOtp = async (req, res) => {
    const { identifier, otp } = req.body;

    if (!identifier || !otp) {
        return res.status(400).json({ success: false, message: "Email/Nomor telepon dan kode OTP wajib diisi!" });
    }

    try {
        const cleanIdentifier = isEmail(identifier) ? identifier.trim() : formatTo62(identifier);
        
        const queryFind = isEmail(cleanIdentifier) 
            ? 'SELECT * FROM users WHERE email = ?' 
            : 'SELECT * FROM users WHERE phone = ?';

        // FIX: Menggunakan cleanIdentifier hasil pembersihan format
        const [users] = await db.query(queryFind, [cleanIdentifier]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: "Data registrasi tidak ditemukan." });
        }

        const user = users[0];

        if (user.otp_code !== otp) {
            return res.status(400).json({ success: false, message: "Kode OTP salah!" });
        }

        if (new Date() > new Date(user.otp_expires_at)) {
            return res.status(400).json({ success: false, message: "Kode OTP kedaluwarsa! Silakan registrasi ulang." });
        }

        await db.query(
            'UPDATE users SET is_verified = TRUE, otp_code = NULL, otp_expires_at = NULL WHERE id = ?',
            [user.id]
        );

        return res.status(200).json({ success: true, message: "Akun berhasil aktif! Silakan login." });

    } catch (error) {
        console.error("Verify OTP Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server saat verifikasi." });
    }
};

// ==========================================
// 3. LOGIN USER
// ==========================================
const login = async (req, res) => {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
        return res.status(400).json({ success: false, message: "Email/Nomor telepon dan password wajib diisi!" });
    }

    try {
        const cleanIdentifier = isEmail(identifier) ? identifier.trim() : formatTo62(identifier);

        const queryLogin = isEmail(cleanIdentifier) 
            ? 'SELECT * FROM users WHERE email = ?' 
            : 'SELECT * FROM users WHERE phone = ?';

        // FIX: Menggunakan cleanIdentifier hasil pembersihan format
        const [users] = await db.query(queryLogin, [cleanIdentifier]);
        if (users.length === 0) {
            return res.status(401).json({ success: false, message: "Akun tidak ditemukan atau password salah!" });
        }

        const user = users[0];

        if (!user.is_verified) {
            return res.status(403).json({ success: false, message: "Akun Anda belum aktif! Silakan verifikasi OTP terlebih dahulu." });
        }

        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(401).json({ success: false, message: "Akun tidak ditemukan atau password salah!" });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        return res.status(200).json({
            success: true,
            message: "Login berhasil!",
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });

    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server saat login." });
    }
};

// ==========================================
// 4. FORGOT PASSWORD
// ==========================================
const forgotPassword = async (req, res) => {
    const { identifier } = req.body;

    if (!identifier) {
        return res.status(400).json({ success: false, message: "Email atau nomor telepon wajib diisi!" });
    }

    try {
        const cleanIdentifier = isEmail(identifier) ? identifier.trim() : formatTo62(identifier);
        
        const queryFind = isEmail(cleanIdentifier) 
            ? 'SELECT id, email, phone FROM users WHERE email = ? AND is_verified = TRUE' 
            : 'SELECT id, email, phone FROM users WHERE phone = ? AND is_verified = TRUE';

        const [users] = await db.query(queryFind, [cleanIdentifier]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: "Akun tidak ditemukan atau belum terverifikasi!" });
        }

        const user = users[0];
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); 

        await db.query(
            'UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?',
            [otpCode, expiresAt, user.id]
        );

        if (isEmail(cleanIdentifier)) {
            await sendOtpEmail(user.email, otpCode);
            return res.status(200).json({ success: true, message: "Kode OTP reset password telah dikirim ke email Anda." });
        } else {
            await sendOtpWhatsApp(user.phone, otpCode);
            return res.status(200).json({ success: true, message: "Kode OTP reset password telah dikirim ke WhatsApp Anda." });
        }

    } catch (error) {
        console.error("Forgot Password Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server saat meminta reset password." });
    }
};

// ==========================================
// 5. RESET PASSWORD
// ==========================================
const resetPassword = async (req, res) => {
    const { identifier, otp, newPassword } = req.body;

    if (!identifier || !otp || !newPassword) {
        return res.status(400).json({ success: false, message: "Semua kolom (identifier, otp, newPassword) wajib diisi!" });
    }

    try {
        const cleanIdentifier = isEmail(identifier) ? identifier.trim() : formatTo62(identifier);
        
        const queryFind = isEmail(cleanIdentifier) 
            ? 'SELECT * FROM users WHERE email = ?' 
            : 'SELECT * FROM users WHERE phone = ?';

        const [users] = await db.query(queryFind, [cleanIdentifier]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: "Akun tidak ditemukan." });
        }

        const user = users[0];

        if (user.otp_code !== otp) {
            return res.status(400).json({ success: false, message: "Kode OTP salah!" });
        }

        if (new Date() > new Date(user.otp_expires_at)) {
            return res.status(400).json({ success: false, message: "Kode OTP sudah kedaluwarsa! Silakan ajukan ulang." });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.query(
            'UPDATE users SET password = ?, otp_code = NULL, otp_expires_at = NULL WHERE id = ?',
            [hashedPassword, user.id]
        );

        return res.status(200).json({ success: true, message: "Password berhasil diperbarui! Silakan login dengan password baru." });

    } catch (error) {
        console.error("Reset Password Error:", error);
        return res.status(500).json({ success: false, message: "Terjadi kesalahan server saat mereset password." });
    }
};

export { register, login, verifyOtp, forgotPassword, resetPassword };