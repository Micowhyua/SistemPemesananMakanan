import db from '../config/db.js';

export const initChatSocket = (io) => {
    io.on('connection', (socket) => {
        console.log('Koneksi WebSocket aktif:', socket.id);

        // Klien (customer/admin) masuk ke grup room berdasarkan order_id
        socket.on('join_room', (orderId) => {
            socket.join(orderId);
            console.log(`User dengan Socket ID ${socket.id} bergabung ke room order: ${orderId}`);
        });

        // Menerima pesan teks maupun media dari klien
        socket.on('send_message', async (data) => {
            const { orderId, senderId, message, messageType } = data;

            try {
                // 1. Simpan pesan ke database MySQL secara permanen
                await db.query(
                    'INSERT INTO chats (order_id, sender_id, message, message_type) VALUES (?, ?, ?, ?)',
                    [orderId, senderId, message, messageType || 'text']
                );

                // 2. Ambil informasi nama pengirim untuk dikirimkan kembali ke room chat
                const [userRows] = await db.query('SELECT name, role FROM users WHERE id = ?', [senderId]);
                const senderInfo = userRows[0];

                // 3. Pancarkan pesan tersebut secara real-time ke semua orang di room tersebut
                io.to(orderId).emit('receive_message', {
                    order_id: orderId,
                    sender_id: senderId,
                    sender_name: senderInfo.name,
                    sender_role: senderInfo.role,
                    message: message,
                    message_type: messageType || 'text',
                    created_at: new Date()
                });

            } catch (error) {
                console.error("Gagal menyimpan atau menyebarkan pesan WebSocket:", error);
            }
        });

        socket.on('disconnect', () => {
            console.log('Koneksi WebSocket terputus:', socket.id);
        });
    });
};