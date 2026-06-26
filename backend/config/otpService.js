import nodemailer from 'nodemailer';

// 1. Setup Transporter Nodemailer
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: true, // true untuk port 465
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// 2. Fungsi Kirim OTP via Email
export const sendOtpEmail = async (email, otp) => {
    const mailOptions = {
        from: `"Kopi Miko" <${process.env.SMTP_USER}>`,
        to: email,
        subject: 'Kode OTP Login Kopi Miko',
        html: `<h3>Halo Pelanggan Kopi Miko!</h3>
               <p>Berikut adalah kode OTP rahasia kamu untuk masuk ke aplikasi:</p>
               <h1 style="color: #4A341A; letter-spacing: 5px;">${otp}</h1>
               <p>Kode ini hanya berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.</p>`
    };
    return transporter.sendMail(mailOptions);
};

// 3. Fungsi Kirim OTP via WhatsApp (Fonnte)
export const sendOtpWhatsApp = async (phone, otp) => {
    try {
        const response = await fetch('https://api.fonnte.com/send', {
            method: 'POST',
            headers: {
                'Authorization': process.env.FONNTE_TOKEN,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                target: phone,
               message: `☕ Kopi Miko - Kode Verifikasi OTP

Halo,

Kami menerima permintaan untuk melakukan verifikasi akun Kopi Miko Anda.

Kode OTP kamu adalah: ${otp}

Kode ini bersifat rahasia dan hanya berlaku selama 5 menit. Masukkan kode ini di aplikasi Kopi Miko untuk melanjutkan proses login atau pendaftaran.

⚠️ Demi keamanan akun kamu:
- Jangan pernah membagikan kode ini kepada siapa pun, termasuk pihak yang mengatasnamakan Kopi Miko.
- Kopi Miko tidak akan pernah meminta kode OTP melalui chat, email, atau telepon.
- Jika kamu tidak merasa melakukan permintaan ini, abaikan pesan ini.

Terima kasih telah menggunakan Kopi Miko ☕
Kami selalu menjaga keamanan akun kamu.`
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error("Fonnte Error:", error);
        throw new Error("Gagal mengirim OTP via WhatsApp");
    }
};