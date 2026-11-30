/**
 * Authentication routes: POST /api/auth/register & POST /api/auth/login
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { findUserByEmail, createUser } = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_NAME_LENGTH = 50;

// ── Register ──
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (!name || typeof name !== 'string' || name.trim().length === 0) {
            return res.status(400).json({ success: false, error: 'Name is required.' });
        }
        if (name.trim().length > MAX_NAME_LENGTH) {
            return res.status(400).json({ success: false, error: `Name must be under ${MAX_NAME_LENGTH} characters.` });
        }
        if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
            return res.status(400).json({ success: false, error: 'A valid email address is required.' });
        }
        if (!password || typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
            });
        }

        const existing = findUserByEmail(email);
        if (existing) {
            return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = createUser({ name, email, hashedPassword });

        const token = signToken(user);

        return res.status(201).json({
            success: true,
            token,
            user: { id: user.id, name: user.name, email: user.email },
        });
    } catch (err) {
        console.error('[Auth Register Error]:', err.message);
        return res.status(500).json({ success: false, error: 'Registration failed. Please try again.' });
    }
});

// ── Login ──
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
            return res.status(400).json({ success: false, error: 'A valid email address is required.' });
        }
        if (!password || typeof password !== 'string') {
            return res.status(400).json({ success: false, error: 'Password is required.' });
        }

        const user = findUserByEmail(email);
        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        const token = signToken(user);

        return res.status(200).json({
            success: true,
            token,
            user: { id: user.id, name: user.name, email: user.email },
        });
    } catch (err) {
        console.error('[Auth Login Error]:', err.message);
        return res.status(500).json({ success: false, error: 'Login failed. Please try again.' });
    }
});

// ── Get current user (verify token) ──
router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({ success: true, user: req.user });
});

module.exports = router;
