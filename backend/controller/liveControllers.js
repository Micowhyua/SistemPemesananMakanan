import db from '../config/db.js';

// ─── LIVE SESSION ────────────────────────────────────────────────────────────

export const getLiveSession = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT ls.*, u.name AS admin_name,
        COUNT(lc.id) AS total_comments
      FROM live_sessions ls
      JOIN users u ON ls.created_by = u.id
      LEFT JOIN live_comments lc ON lc.live_id = ls.live_id
      WHERE ls.live_id = ?
      GROUP BY ls.id
    `, [req.params.liveId]);

    if (rows.length === 0) {
      return res.json({ success: true, data: null });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const saveLiveSession = async (req, res) => {
  const { live_id, title, description, thumbnail } = req.body;
  const adminId = req.user.id;

  if (!live_id?.trim()) {
    return res.status(400).json({ success: false, message: 'live_id wajib diisi' });
  }
  if (!title?.trim()) {
    return res.status(400).json({ success: false, message: 'Judul wajib diisi' });
  }

  try {
    const [existing] = await db.query(
      'SELECT id, created_by FROM live_sessions WHERE live_id = ?', [live_id]
    );

    if (existing.length > 0) {
      // Hanya admin pembuat atau super_admin yang boleh edit
      if (existing[0].created_by !== adminId && req.user.role !== 'super_admin') {
        return res.status(403).json({ success: false, message: 'Tidak punya akses mengubah sesi ini' });
      }
      await db.query(`
        UPDATE live_sessions
        SET title = ?, description = ?, thumbnail = ?, updated_at = NOW()
        WHERE live_id = ?
      `, [title, description || null, thumbnail || null, live_id]);
    } else {
      await db.query(`
        INSERT INTO live_sessions (live_id, title, description, thumbnail, created_by)
        VALUES (?, ?, ?, ?, ?)
      `, [live_id, title, description || null, thumbnail || null, adminId]);
    }

    res.json({ success: true, message: 'Setting live berhasil disimpan' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateLiveStatus = async (req, res) => {
  const { live_id, status } = req.body;

  if (!['idle', 'live', 'ended'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status tidak valid' });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, created_by FROM live_sessions WHERE live_id = ?', [live_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    }

    // Hanya admin pembuat atau super_admin yang boleh ubah status
    if (rows[0].created_by !== req.user.id && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Tidak punya akses mengubah status sesi ini' });
    }

    const updateMap = {
      live:  'SET status = "live",  started_at = NOW(), updated_at = NOW()',
      ended: 'SET status = "ended", ended_at   = NOW(), updated_at = NOW()',
      idle:  'SET status = "idle",  updated_at = NOW()',
    };

    await db.query(
  `UPDATE live_sessions ${updateMap[status]} WHERE live_id = ?`, [live_id]
);

// Hapus histori komentar ketika siaran diakhiri
if (status === 'ended') {
  await db.query('DELETE FROM live_comments WHERE live_id = ?', [live_id]);
}

res.json({ success: true, message: `Status berhasil diubah ke "${status}"` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getLiveHistory = async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit)  || 20, 50);
    const offset = parseInt(req.query.offset) || 0;

    const [rows] = await db.query(`
      SELECT ls.*, u.name AS admin_name,
        COUNT(lc.id) AS total_comments
      FROM live_sessions ls
      JOIN users u ON ls.created_by = u.id
      LEFT JOIN live_comments lc ON lc.live_id = ls.live_id
      GROUP BY ls.id
      ORDER BY ls.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── LIVE COMMENTS ───────────────────────────────────────────────────────────

// GET — ambil komentar berdasarkan live_id (dengan pagination)
export const getLiveComments = async (req, res) => {
  const { liveId } = req.params;
  const limit  = Math.min(parseInt(req.query.limit)  || 50, 100);
  const offset = parseInt(req.query.offset) || 0;

  try {
    // Pastikan sesi ini memang ada
    const [session] = await db.query(
      'SELECT id FROM live_sessions WHERE live_id = ?', [liveId]
    );
    if (session.length === 0) {
      return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    }

    const [rows] = await db.query(`
      SELECT lc.id, lc.comment_text, lc.created_at,
        u.id   AS user_id,
        u.name AS user_name,
        u.profile_image
      FROM live_comments lc
      JOIN users u ON u.id = lc.user_id
      WHERE lc.live_id = ?
      ORDER BY lc.created_at ASC
      LIMIT ? OFFSET ?
    `, [liveId, limit, offset]);

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST — kirim komentar ke sesi live
export const postLiveComment = async (req, res) => {
  const { liveId }       = req.params;
  const { comment_text } = req.body;
  const userId           = req.user.id;

  if (!comment_text?.trim()) {
    return res.status(400).json({ success: false, message: 'Komentar tidak boleh kosong' });
  }
  if (comment_text.length > 500) {
    return res.status(400).json({ success: false, message: 'Komentar maksimal 500 karakter' });
  }

  try {
    // Hanya boleh komentar saat sesi sedang live
    const [session] = await db.query(
      'SELECT id, status FROM live_sessions WHERE live_id = ?', [liveId]
    );
    if (session.length === 0) {
      return res.status(404).json({ success: false, message: 'Sesi tidak ditemukan' });
    }
    if (session[0].status !== 'live') {
      return res.status(400).json({ success: false, message: 'Sesi sedang tidak live' });
    }

    const [result] = await db.query(`
      INSERT INTO live_comments (live_id, user_id, comment_text)
      VALUES (?, ?, ?)
    `, [liveId, userId, comment_text.trim()]);

    // Kembalikan data lengkap agar frontend bisa langsung render
    const [newComment] = await db.query(`
      SELECT lc.id, lc.comment_text, lc.created_at,
        u.id   AS user_id,
        u.name AS user_name,
        u.profile_image
      FROM live_comments lc
      JOIN users u ON u.id = lc.user_id
      WHERE lc.id = ?
    `, [result.insertId]);

    res.status(201).json({ success: true, data: newComment[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE — hapus komentar (oleh pemilik komentar atau admin)
export const deleteLiveComment = async (req, res) => {
  const { commentId } = req.params;
  const userId        = req.user.id;
  const userRole      = req.user.role;

  try {
    const [rows] = await db.query(
      'SELECT id, user_id FROM live_comments WHERE id = ?', [commentId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Komentar tidak ditemukan' });
    }

    const isOwner = rows[0].user_id === userId;
    const isAdmin = ['admin', 'super_admin'].includes(userRole);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Tidak punya akses menghapus komentar ini' });
    }

    await db.query('DELETE FROM live_comments WHERE id = ?', [commentId]);
    res.json({ success: true, message: 'Komentar berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};