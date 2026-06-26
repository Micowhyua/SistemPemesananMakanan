import express from 'express';
import { createServer } from 'http'; // 🚀 Diperlukan untuk Socket.io
import { Server } from 'socket.io';   // 🚀 Diperlukan untuk Socket.io
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

// ES Modules fix untuk __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import Rute Lama Kamu
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js'; 
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import homeRoutes from './routes/homeRoutes.js'; 
import superadminRoutes from './routes/superadminRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import liveRoutes from './routes/liveRoutes.js'
import { initChatSocket } from './sockets/chatSocket.js';

const app = express();

// Konfigurasi CORS
app.use(cors({
    origin: 'http://localhost:3000', 
    credentials: true
}));
app.use(express.json());

// PENTING: Buka akses folder 'uploads' agar URL gambar/video chat bisa diakses frontend Next.js
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── JALUR API KAMU ──────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes); 
app.use('/api/categories', categoryRoutes); 
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/user', homeRoutes); 
app.use('/api/superadmin', superadminRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/live',liveRoutes)
// ─── KONFIGURASI SERVER REAL-TIME GABUNGAN ───────────────────────────
const httpServer = createServer(app); // Satukan express ke server HTTP
const io = new Server(httpServer, {
    cors: {
        origin: 'http://localhost:3000',
        methods: ['GET', 'POST']
    }
});

// Jalankan Modular Logika Socket.io 🚀
initChatSocket(io);

// ─── JALANKAN SERVER ─────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
// PENTING: Menggunakan httpServer.listen, BUKAN app.listen lagi agar WebSocket aktif!
httpServer.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Server berjalan rapi di http://localhost:${PORT}`);
    console.log(`💬 Fitur Chat Real-time & Multimedia Terintegrasi.`);
    console.log(`====================================================`);
});