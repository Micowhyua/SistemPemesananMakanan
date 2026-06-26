import express from 'express';
import {
  getLiveSession,
  saveLiveSession,
  updateLiveStatus,
  getLiveHistory,
  getLiveComments,
  postLiveComment,
  deleteLiveComment,
} from '../controller/liveControllers.js';
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// ─── LIVE SESSION ─────────────────────────────────────────────────────────────

// Public — customer & guest bisa lihat info sesi
router.get('/session/:liveId', getLiveSession);

// Admin only
router.post('/session',        verifyToken, isAdmin, saveLiveSession);
router.put('/status',          verifyToken, isAdmin, updateLiveStatus);
router.get('/history',         verifyToken, isAdmin, getLiveHistory);

// ─── LIVE COMMENTS ────────────────────────────────────────────────────────────

// Public — siapapun bisa lihat komentar (sesi sudah berakhir pun bisa dibaca)
router.get('/session/:liveId/comments', getLiveComments);

// Login wajib — customer & admin boleh komentar
router.post('/session/:liveId/comments', verifyToken, postLiveComment);

// Login wajib — owner komentar atau admin bisa hapus (dicek di controller)
router.delete('/comments/:commentId', verifyToken, deleteLiveComment);

export default router;