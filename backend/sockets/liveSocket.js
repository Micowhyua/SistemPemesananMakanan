import db from '../config/db.js';

const adminSockets = {};

export const handleLiveSocket = (io, socket) => {

  socket.on('join_live_room', async (liveId) => {
    socket.join(`live_room_${liveId}`);
    try {
      const [rows] = await db.query(`
  SELECT lc.id, lc.user_id, lc.comment_text, lc.created_at, u.name AS user_name, u.profile_image
FROM live_comments lc
JOIN users u ON lc.user_id = u.id
WHERE lc.live_id = ?
ORDER BY lc.id DESC LIMIT 30
`, [liveId]);
      socket.emit('live_chat_history', rows.reverse());
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('request_stream', (liveId) => {
    socket.to(`live_room_${liveId}`).emit('request_stream', socket.id);
  });

  socket.on('admin_ready', (liveId) => {
    adminSockets[liveId] = socket.id;
    console.log(`✅ Admin ready room ${liveId}: ${socket.id}`);
    socket.to(`live_room_${liveId}`).emit('admin_ready');
  });

  socket.on('live_ended', (liveId) => {
  console.log(`🔴 Live ${liveId} diakhiri, broadcast clear chat`);
  socket.to(`live_room_${liveId}`).emit('live_ended');
});
  // ✅ Sertakan adminSocketId agar customer tahu harus reply ke siapa
  socket.on('webrtc_offer', (data) => {
    io.to(data.to).emit('webrtc_offer', {
      offerDescription: data.offerDescription,
      adminSocketId: socket.id  // ← kirim socket ID admin ke customer
    });
  });

  socket.on('webrtc_answer', (data) => {
    io.to(data.to).emit('webrtc_answer', {
      from: socket.id,
      answerDescription: data.answerDescription
    });
  });

  socket.on('webrtc_ice_candidate', (data) => {
    const target = data.to ?? adminSockets[data.liveId];
    console.log(`🧊 ICE ${socket.id} → ${target}`);
    if (target) {
      io.to(target).emit('webrtc_ice_candidate', {
        from: socket.id,
        candidate: data.candidate
      });
    }
  });

  socket.on('disconnect', () => {
    for (const [liveId, socketId] of Object.entries(adminSockets)) {
      if (socketId === socket.id) {
        delete adminSockets[liveId];
        console.log(`❌ Admin disconnect dari room ${liveId}`);
      }
    }
  });

socket.on('send_live_comment', async (data) => {
  const { liveId, userId, userName, userImage, commentText } = data;
  console.log('📩 Komentar masuk:', data);
  if (!commentText?.trim()) return;

  try {
    // ✅ Insert dulu biar dapat id-nya
    const [result] = await db.query(
      'INSERT INTO live_comments (live_id, user_id, comment_text) VALUES (?, ?, ?)',
      [liveId, userId, commentText]
    );

    // ✅ Baru emit dengan id dari database
   io.to(`live_room_${liveId}`).emit('new_live_comment', {
  id: result.insertId,
  user_id: userId,      // ← tambah ini
  user_name: userName,
  profile_image: userImage,
  comment_text: commentText,
  created_at: new Date()
});

    console.log('✅ Komentar tersimpan, id:', result.insertId);
  } catch (err) {
    console.error('❌ DB Error:', err);
  }
});
};