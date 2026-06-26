import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { X, Send, Image, Film, User, ShieldCheck } from "lucide-react";

// Hubungkan ke server WebSocket backend kamu
const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000");

export default function ChatModal({ orderId, currentAdminId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // 1. Ambil Riwayat Chat dari API dan Gabung Room WebSocket
  useEffect(() => {
    if (!orderId) return;

    // Masuk ke kamar chat khusus berdasarkan ID pesanan
    socket.emit("join_room", orderId);

    // Ambil histori chat lama dari database backend
    const fetchChatHistory = async () => {
      try {
        const token = localStorage.getItem("token"); // Sesuaikan tempat penyimpanan tokenmu
        const res = await fetch(`http://localhost:5000/api/chats/history/${orderId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const result = await res.json();
        if (result.success) {
          setMessages(result.data);
        }
      } catch (error) {
        console.error("Gagal memuat histori chat:", error);
      }
    };

    fetchChatHistory();

    // Dengarkan jika ada pesan real-time masuk (baik dari customer maupun sesama admin)
    socket.on("receive_message", (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    // Bersihkan listener saat modal ditutup
    return () => {
      socket.off("receive_message");
    };
  }, [orderId]);

  // 2. Efek Otomatis Gulir ke Pesan Terbawah
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 3. Fungsi Mengirim Pesan Teks
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const messageData = {
      orderId: orderId,
      senderId: currentAdminId,
      message: inputMessage,
      messageType: "text",
    };

    socket.emit("send_message", messageData);
    setInputMessage("");
  };

  // 4. Fungsi Menangani Unggahan Gambar / Video
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("chatmedia", file);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/api/chats/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await res.json();

      if (result.success) {
        // Kirim info URL media yang sukses diupload ke server WebSocket
        const messageData = {
          orderId: orderId,
          senderId: currentAdminId,
          message: result.data.url,
          messageType: result.data.message_type, // 'image' atau 'video'
        };
        socket.emit("send_message", messageData);
      } else {
        alert(result.message || "Gagal mengunggah file.");
      }
    } catch (error) {
      console.error("Error mengunggah file chat:", error);
      alert("Terjadi kesalahan saat mengunggah file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={styles.backdrop}>
      <div style={styles.modalBox}>
        {/* Header Modal */}
        <header style={styles.header}>
          <div>
            <h3 style={styles.title}>Hubungi Pelanggan</h3>
            <p style={styles.subtitle}>Order ID: #{orderId}</p>
          </div>
          <button onClick={onClose} style={styles.btnClose}>
            <X size={18} />
          </button>
        </header>

        {/* Konten Area Chat */}
        <div style={styles.chatBody}>
          {messages.map((msg, index) => {
            const isMe = msg.sender_id === currentAdminId;
            const isAdmin = msg.sender_role === "admin" || msg.sender_role === "super_admin";

            return (
              <div key={index} style={{ ...styles.msgRow, justifyContent: isMe ? "flex-end" : "flex-start" }}>
                <div style={{ ...styles.bubble, background: isMe ? "#2563eb" : "#f1f5f9", color: isMe ? "#fff" : "#0f172a" }}>
                  
                  {/* Penanda Nama Pengirim */}
                  {!isMe && (
                    <span style={styles.senderName}>
                      {isAdmin ? <ShieldCheck size={11} style={{ display: "inline", marginRight: 2 }} /> : <User size={11} style={{ display: "inline", marginRight: 2 }} />}
                      {msg.sender_name}
                    </span>
                  )}

                  {/* Render Pesan Sesuai Tipe Media */}
                  {msg.message_type === "image" ? (
                    <img src={msg.message} alt="Media Chat" style={styles.mediaImage} />
                  ) : msg.message_type === "video" ? (
                    <video src={msg.message} controls style={styles.mediaVideo} />
                  ) : (
                    <p style={styles.msgText}>{msg.message}</p>
                  )}

                  <span style={{ ...styles.time, color: isMe ? "rgba(255,255,255,0.7)" : "#64748b" }}>
                    {new Date(msg.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer & Input Chat */}
        <footer style={styles.footer}>
          <form onSubmit={handleSendMessage} style={styles.form}>
            {/* Tombol Upload Media Tersembunyi */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="image/*,video/*" 
              style={{ display: "none" }} 
            />
            
            <button 
              type="button" 
              onClick={() => fileInputRef.current.click()} 
              style={styles.btnMedia}
              disabled={uploading}
            >
              <Image size={18} />
            </button>

            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={uploading ? "Sedang mengunggah file..." : "Balas pesan pelanggan..."}
              style={styles.input}
              disabled={uploading}
            />

            <button type="submit" style={styles.btnSend} disabled={uploading}>
              <Send size={16} />
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}

// ─── STYLES TOKENS ────────────────────────────────────────────────────────────
const styles = {
  backdrop: { position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.45)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(2px)" },
  modalBox: { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 480, height: "80vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" },
  header: { padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" },
  title: { margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" },
  subtitle: { margin: "2px 0 0", fontSize: 11, color: "#64748b", fontFamily: "monospace" },
  btnClose: { background: "none", border: "none", color: "#64748b", cursor: "pointer", padding: 4 },
  chatBody: { flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12, background: "#fafafa" },
  msgRow: { display: "flex", width: "100%" },
  bubble: { maxWidth: "75%", padding: "10px 14px", borderRadius: 14, boxShadow: "0 1px 2px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column" },
  senderName: { fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 4, display: "flex", alignItems: "center" },
  msgText: { margin: 0, fontSize: 13.5, lineHeight: 1.4, whiteSpace: "pre-wrap" },
  mediaImage: { maxWidth: "100%", borderRadius: 8, marginTop: 4, maxHeight: 200, objectFit: "cover" },
  mediaVideo: { maxWidth: "100%", borderRadius: 8, marginTop: 4, maxHeight: 200 },
  time: { fontSize: 9, textAlign: "right", marginTop: 4, alignSelf: "flex-end" },
  footer: { padding: "14px 16px", borderTop: "1px solid #e2e8f0", background: "#fff" },
  form: { display: "flex", alignItems: "center", gap: 10 },
  input: { flex: 1, padding: "10px 14px", borderRadius: 20, border: "1px solid #cbd5e1", outline: "none", fontSize: 13 },
  btnMedia: { background: "#f1f5f9", border: "none", color: "#475569", padding: 8, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center" },
  btnSend: { background: "#2563eb", border: "none", color: "#fff", padding: "10px 14px", borderRadius: 20, cursor: "pointer", display: "flex", alignItems: "center" }
};