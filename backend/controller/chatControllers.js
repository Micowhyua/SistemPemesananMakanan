import db from '../config/db.js';

// ==========================================
// 1. AMBIL RIWAYAT CHAT BERDASARKAN ORDER ID
// ==========================================
export const getChatHistory = async (req, res) => {
    const { orderId } = req.params;

    try {
        // Mengambil chat dan join dengan tabel users untuk tahu nama pengirim
        const [rows] = await db.query(`
            SELECT c.*, u.name AS sender_name, u.role AS sender_role 
            FROM chats c
            JOIN users u ON c.sender_id = u.id
            WHERE c.order_id = ?
            ORDER BY c.created_at ASC
        `, [orderId]);

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error("Get Chat History Error:", error);
        return res.status(500).json({ success: false, message: "Gagal memuat riwayat chat." });
    }
};

// ==========================================
// 2. API UPLOAD MEDIA CHAT (Gambar / Video)
// ==========================================
export const uploadChatMedia = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "File tidak ditemukan atau format salah!" });
        }

        // Membuat URL path file yang bisa diakses publik oleh frontend
        // Contoh hasil: http://localhost:5000/uploads/chat-1712345678.jpg
        const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        
        // Deteksi tipe media berdasarkan mimetype file
        let messageType = 'image';
        if (req.file.mimetype.startsWith('video/')) {
            messageType = 'video';
        }

        return res.status(200).json({
            success: true,
            message: "File berhasil diunggah",
            data: {
                url: fileUrl,
                message_type: messageType
            }
        });
    } catch (error) {
        console.error("Upload Media Error:", error);
        return res.status(500).json({ success: false, message: "Gagal mengunggah berkas media." });
    }
};