import db from '../config/db.js';
import midtransClient from 'midtrans-client';

const snap = new midtransClient.Snap({
    isProduction: false,
    serverKey: process.env.MIDTRANS_SERVER_KEY,
    clientKey: process.env.MIDTRANS_CLIENT_KEY
});

// ==========================================
// 1. PROSES CHECKOUT PESANAN (Customer)
// ==========================================
export const checkout = async (req, res) => {
    const userId = req.user.id;
    const { payment_method, delivery_method, delivery_address, note } = req.body;

    if (!payment_method) {
        return res.status(400).json({ success: false, message: "Metode pembayaran wajib diisi!" });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Ambil item dari keranjang user
        const [cartItems] = await connection.query(`
            SELECT ci.*, p.price, p.stock, p.name, IFNULL(ps.additional_price, 0) AS additional_price
            FROM carts c
            JOIN cart_items ci ON c.id = ci.cart_id
            JOIN products p ON ci.product_id = p.id
            LEFT JOIN product_sizes ps ON ci.size_id = ps.id
            WHERE c.user_id = ?
        `, [userId]);

        if (cartItems.length === 0) {
            return res.status(400).json({ success: false, message: "Keranjang belanja kosong!" });
        }

        // 2. Validasi stok & kalkulasi harga
        let totalPrice = 0;
        const itemDetails = [];

        for (let item of cartItems) {
            if (item.stock < item.quantity) {
                await connection.rollback();
                return res.status(400).json({ 
                    success: false, 
                    message: `Stok untuk "${item.name}" tidak mencukupi!` 
                });
            }
            const currentPrice = parseFloat(item.price) + parseFloat(item.additional_price);
            totalPrice += currentPrice * item.quantity;

            itemDetails.push({
                id: `prod-${item.product_id}`,
                price: currentPrice,
                quantity: item.quantity,
                name: item.name
            });
        }

        // Tambahkan ongkir jika memilih metode delivery
        if (delivery_method === 'delivery') {
            totalPrice += 9000;
            itemDetails.push({
                id: 'delivery-fee',
                price: 9000,
                quantity: 1,
                name: 'Biaya Pengantaran'
            });
        }

        // 3. Generate nomor invoice unik
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const randomStr = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${dateStr}-${randomStr}`;

        // 4. Integrasi Midtrans Online Payment (Hanya jika bukan COD)
        let snapToken = null;
        const initialStatus = 'Pending'; 

        if (payment_method !== 'cod') {
            const [users] = await connection.query('SELECT name, email, phone FROM users WHERE id = ?', [userId]);
            const user = users[0];

            const parameter = {
                transaction_details: {
                    order_id: invoiceNumber,
                    gross_amount: totalPrice
                },
                item_details: itemDetails,
                customer_details: {
                    first_name: user.name,
                    email: user.email || `${userId}@foodzzy.com`,
                    phone: user.phone || ''
                }
            };

            const transaction = await snap.createTransaction(parameter);
            snapToken = transaction.token; 
        }

        // 5. Simpan data pesanan utama ke tabel orders
        const [orderResult] = await connection.query(
            'INSERT INTO orders (user_id, invoice_number, total_price, payment_method, status) VALUES (?, ?, ?, ?, ?)',
            [userId, invoiceNumber, totalPrice, payment_method, initialStatus]
        );
        const orderId = orderResult.insertId;

        // 6. Pindahkan item ke tabel rincian order & potong stok produk fisik
        for (let item of cartItems) {
            const finalPrice = parseFloat(item.price) + parseFloat(item.additional_price);
            const subtotal = finalPrice * item.quantity;

            await connection.query(
                'INSERT INTO order_items (order_id, product_id, size_id, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
                [orderId, item.product_id, item.size_id, item.quantity, finalPrice, subtotal]
            );

            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        // 7. Bersihkan isi keranjang belanja user
        const cartId = cartItems[0].cart_id;
        await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

        // 8. Catat riwayat log status pertama kali
        await connection.query(
            'INSERT INTO order_status_history (order_id, status) VALUES (?, ?)',
            [orderId, initialStatus]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Pesanan berhasil dibuat!",
            data: {
                order_id: orderId,
                invoice_number: invoiceNumber,
                total_price: totalPrice,
                status: initialStatus,
                snap_token: snapToken 
            }
        });

    } catch (error) {
        await connection.rollback();
        console.error("Checkout Error:", error);
        return res.status(500).json({ success: false, message: "Gagal melakukan proses checkout pesanan." });
    } finally {
        connection.release();
    }
};

// ==========================================
// 2. LIHAT RIWAYAT PESANAN (Customer)
// ==========================================
export const getMyOrders = async (req, res) => {
    const userId = req.user.id;
    try {
        const [rows] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Gagal mengambil riwayat pesanan" });
    }
};

// ==========================================
// 3. AMBIL SEMUA PESANAN (Dashboard Admin)
// ==========================================
export const getAllOrders = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT o.*, u.name AS user_name, u.name AS customer_name
            FROM orders o
            JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        `);

        for (let order of rows) {
            const [items] = await db.query(`
                SELECT oi.*, p.name AS product_name, p.image 
                FROM order_items oi
                JOIN products p ON oi.product_id = p.id
                WHERE oi.order_id = ?
            `, [order.id]);
            order.items = items;
        }

        return res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Gagal mengambil data semua pesanan admin" });
    }
};

// ==========================================
// 4. UPDATE STATUS PESANAN (Admin Dashboard)
// ==========================================
export const updateOrderStatus = async (req, res) => {
    const orderId = req.params.id;
    const { status, courier_id } = req.body; 

    if (!status) {
        return res.status(400).json({ success: false, message: "Status wajib diisi!" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        let query = 'UPDATE orders SET status = ?';
        let queryParams = [status];

        // Di sini sudah menggunakan kata baku 'Shipped' (double p) 🚀
        if (status === 'Shipped' && courier_id) {
            query += ', courier_id = ?';
            queryParams.push(courier_id);
        }

        query += ' WHERE id = ?';
        queryParams.push(orderId);

        const [result] = await connection.query(query, queryParams);

        if (result.affectedRows === 0) {
            throw new Error("Pesanan tidak ditemukan!");
        }

        await connection.query(
            'INSERT INTO order_status_history (order_id, status) VALUES (?, ?)',
            [orderId, status]
        );

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: `Status pesanan berhasil diperbarui menjadi ${status}`
        });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        return res.status(500).json({ success: false, message: error.message || "Gagal memperbarui status pesanan" });
    } finally {
        connection.release();
    }
};

// ==========================================
// 5. AMBIL DETAIL DATA ORDER BY ID (Summary/Nota Frontend)
// ==========================================
export const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Ambil data order utama
        const [rows] = await db.query('SELECT * FROM orders WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
        }

        const order = rows[0];

        // 2. Ambil item produk di dalam order ini
        const [items] = await db.query(`
            SELECT oi.*, p.name AS product_name, p.image, ps.size AS size
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            LEFT JOIN product_sizes ps ON oi.size_id = ps.id
            WHERE oi.order_id = ?
        `, [id]);
        
        order.items = items;

        return res.status(200).json({
            success: true,
            data: order
        });
    } catch (error) {
        console.error("Get Order By ID Error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};