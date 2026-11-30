/**
 * History routes: per-user prompt history CRUD.
 * All routes require authentication.
 */
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getUserHistory, deleteHistoryEntry, clearUserHistory } = require('../db');

const router = express.Router();

// All history routes need auth
router.use(requireAuth);

// ── Get user's history ──
router.get('/', (req, res) => {
    const items = getUserHistory(req.user.id);
    return res.status(200).json({ success: true, history: items });
});

// ── Delete a single history entry ──
router.delete('/:entryId', (req, res) => {
    const { entryId } = req.params;
    const deleted = deleteHistoryEntry(req.user.id, entryId);
    if (!deleted) {
        return res.status(404).json({ success: false, error: 'History entry not found.' });
    }
    return res.status(200).json({ success: true });
});

// ── Clear all history ──
router.delete('/', (req, res) => {
    clearUserHistory(req.user.id);
    return res.status(200).json({ success: true });
});

module.exports = router;
