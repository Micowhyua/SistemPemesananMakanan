import db from '../config/db.js';
import midtransClient from 'midtrans-client';

// ✨ Inisialisasi Midtrans Snap SDK (Sandbox Mode)
const snap = new midtransClient.Snap({
    isProduction: false,
    serverKey: process.env.MIDTRANS_SERVER_KEY, // Masukkan di file .env backend
    clientKey: process.env.MIDTRANS_CLIENT_KEY 
});

// 1. TAMBAH KE KERANJANG
export const addToCart = async (req, res) => {
    const userId = req.user.id; 
    const { product_id, size_id, quantity } = req.body;
    const qty = quantity || 1;

    if (!product_id) {
        return res.status(400).json({ success: false, message: "Product ID wajib diisi!" });
    }

    try {
        let [cart] = await db.query('SELECT id FROM carts WHERE user_id = ?', [userId]);
        let cartId;

        if (cart.length === 0) {
            const [newCart] = await db.query('INSERT INTO carts (user_id) VALUES (?)', [userId]);
            cartId = newCart.insertId;
        } else {
            cartId = cart[0].id;
        }

        const [product] = await db.query('SELECT price FROM products WHERE id = ?', [product_id]);
        if (product.length === 0) {
            return res.status(404).json({ success: false, message: "Produk tidak ditemukan!" });
        }
        let basePrice = parseFloat(product[0].price);
        let additionalPrice = 0;

        if (size_id) {
            const [size] = await db.query('SELECT additional_price FROM product_sizes WHERE id = ?', [size_id]);
            if (size.length > 0) {
                additionalPrice = parseFloat(size[0].additional_price);
            }
        }

        const itemPrice = basePrice + additionalPrice;

        const [existingItem] = await db.query(
            'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND (size_id = ? OR (size_id IS NULL AND ? IS NULL))',
            [cartId, product_id, size_id, size_id]
        );

        if (existingItem.length > 0) {
            const newQty = existingItem[0].quantity + qty;
            const newSubtotal = itemPrice * newQty;

            await db.query(
                'UPDATE cart_items SET quantity = ?, subtotal = ? WHERE id = ?',
                [newQty, newSubtotal, existingItem[0].id]
            );
        } else {
            const subtotal = itemPrice * qty;
            await db.query(
                'INSERT INTO cart_items (cart_id, product_id, size_id, quantity, subtotal) VALUES (?, ?, ?, ?, ?)',
                [cartId, product_id, size_id, qty, subtotal]
            );
        }

        res.status(200).json({ success: true, message: "Menu hidangan berhasil dimasukkan ke keranjang!" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal memasukkan ke keranjang" });
    }
};

// 2. LIHAT ISI KERANJANG USER
export const getCart = async (req, res) => {
    const userId = req.user.id;

    try {
        const [rows] = await db.query(`
            SELECT 
                ci.id AS cart_item_id,
                p.name AS product_name,
                p.image,
                ps.size,
                p.price AS base_price,
                IFNULL(ps.additional_price, 0) AS additional_price,
                ci.quantity,
                ci.subtotal
            FROM carts c
            JOIN cart_items ci ON c.id = ci.cart_id
            JOIN products p ON ci.product_id = p.id
            LEFT JOIN product_sizes ps ON ci.size_id = ps.id
            WHERE c.user_id = ?
        `, [userId]);

        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal mengambil data keranjang" });
    }
};

// 3. UPDATE JUMLAH ITEM DI KERANJANG
export const updateCartItem = async (req, res) => {
    const { cart_item_id, quantity } = req.body;

    if (!cart_item_id || !quantity || quantity < 1) {
        return res.status(400).json({ success: false, message: "ID item dan jumlah kuantitas minimal 1 harus diisi!" });
    }

    try {
        const [itemData] = await db.query(`
            SELECT ci.product_id, p.price, IFNULL(ps.additional_price, 0) AS additional_price
            FROM cart_items ci
            JOIN products p ON ci.product_id = p.id
            LEFT JOIN product_sizes ps ON ci.size_id = ps.id
            WHERE ci.id = ?
        `, [cart_item_id]);

        if (itemData.length === 0) {
            return res.status(404).json({ success: false, message: "Item di keranjang tidak ditemukan!" });
        }

        const singlePrice = parseFloat(itemData[0].price) + parseFloat(itemData[0].additional_price);
        const newSubtotal = singlePrice * quantity;

        await db.query(
            'UPDATE cart_items SET quantity = ?, subtotal = ? WHERE id = ?',
            [quantity, newSubtotal, cart_item_id]
        );

        res.status(200).json({ success: true, message: "Jumlah item berhasil diperbarui!" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal memperbarui item keranjang" });
    }
};

// 4. HAPUS SATU ITEM DARI KERANJANG
export const deleteCartItem = async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await db.query('DELETE FROM cart_items WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Item tidak ditemukan atau sudah dihapus!" });
        }

        res.status(200).json({ success: true, message: "Menu berhasil dihapus dari keranjang!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Gagal menghapus item dari keranjang" });
    }
};

// ── ✨ 5. FUNGSI BARU: PROSES CHECKOUT & GENERATE MIDTRANS SNAP TOKEN ──
export const checkout = async (req, res) => {
    const userId = req.user.id;
    const { payment_method, delivery_method, delivery_address } = req.body;

    if (!payment_method) {
        return res.status(400).json({ success: false, message: "Metode pembayaran wajib diisi!" });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Ambil semua item di keranjang beserta detail harganya langsung dari database
        const [cartItems] = await connection.query(`
            SELECT ci.*, p.price, p.stock, p.name, IFNULL(ps.additional_price, 0) AS additional_price
            FROM carts c
            JOIN cart_items ci ON c.id = ci.cart_id
            JOIN products p ON ci.product_id = p.id
            LEFT JOIN product_sizes ps ON ci.size_id = ps.id
            WHERE c.user_id = ?
        `, [userId]);

        if (cartItems.length === 0) {
            return res.status(400).json({ success: false, message: "Keranjang belanja kamu masih kosong!" });
        }

        // Ambil profil data pembeli untuk kebutuhan informasi kuitansi Midtrans
        const [users] = await connection.query('SELECT name, email, phone FROM users WHERE id = ?', [userId]);
        const user = users[0];

        let totalPrice = 0;
        const itemDetails = [];

        // Hitung total harga item kuliner & validasi kecukupan stok
        for (let item of cartItems) {
            if (item.stock < item.quantity) {
                throw new Error(`Stok untuk menu "${item.name}" tidak mencukupi! Sisa stok: ${item.stock}`);
            }
            const currentPrice = parseFloat(item.price) + parseFloat(item.additional_price);
            totalPrice += currentPrice * item.quantity;

            // Masukkan data ke array rincian item Midtrans
            itemDetails.push({
                id: `menu-${item.product_id}`,
                price: currentPrice,
                quantity: item.quantity,
                name: item.name
            });
        }

        // Jika opsi pengiriman adalah delivery antaran, tambahkan biaya pengantaran (ongkir) Rp 9.000
        if (delivery_method === 'delivery') {
            totalPrice += 9000;
            itemDetails.push({
                id: 'delivery-fee',
                price: 9000,
                quantity: 1,
                name: 'Biaya Pengantaran'
            });
        }

        // Buat Invoice Number Unik (INV-YYYYMMDD-RANDOM)
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const randomStr = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${dateStr}-${randomStr}`;

        let snapToken = null;

        // Jika memilih pembayaran menggunakan online merchant gateway (Midtrans Snap)
        if (payment_method === 'Midtrans Snap') {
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

            // Request Token transaksi resmi dari Midtrans API
            const transaction = await snap.createTransaction(parameter);
            snapToken = transaction.token;
        }

        // Simpan data utama transaksi ke tabel orders
        const [orderResult] = await connection.query(
            'INSERT INTO orders (user_id, invoice_number, total_price, payment_method, status) VALUES (?, ?, ?, ?, ?)',
            [userId, invoiceNumber, totalPrice, payment_method, 'Pending']
        );
        const orderId = orderResult.insertId;

        // Pindahkan baris data belanja ke order_items & kurangi sisa jumlah stok barang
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

        // Bersihkan seluruh item dari keranjang (cart_items) setelah sukses di-checkout
        const cartId = cartItems[0].cart_id;
        await connection.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

        // Catat entri riwayat status transaksi awal (Pending)
        await connection.query(
            'INSERT INTO order_status_history (order_id, status) VALUES (?, ?)',
            [orderId, 'Pending']
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Pesanan kuliner berhasil dibuat!",
            data: {
                order_id: orderId,
                invoice_number: invoiceNumber,
                total_price: totalPrice,
                status: 'Pending',
                snap_token: snapToken // Token dikirim balik ke Next.js frontend ✨
            }
        });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ success: false, message: error.message || "Gagal memproses transaksi checkout" });
    } finally {
        connection.release();
    }
};