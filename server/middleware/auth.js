/**
 * JWT authentication middleware.
 * - `requireAuth`  → blocks unauthenticated requests (401)
 * - `optionalAuth` → attaches req.user when token is present, continues otherwise
 */
const jwt = require('jsonwebtoken');
const { findUserById } = require('../db');

function getSecret() {
    return process.env.JWT_SECRET || 'promptcraft_default_secret_change_me';
}

/**
 * Verifies the Bearer token and attaches req.user = { id, name, email }.
 * Returns null on success, or an error response if invalid.
 */
function verifyToken(req) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;

    try {
        const token = header.split(' ')[1];
        const decoded = jwt.verify(token, getSecret());
        const user = findUserById(decoded.id);
        if (!user) return null;
        return { id: user.id, name: user.name, email: user.email };
    } catch {
        return null;
    }
}

function requireAuth(req, res, next) {
    const user = verifyToken(req);
    if (!user) {
        return res.status(401).json({ success: false, error: 'Authentication required. Please log in.' });
    }
    req.user = user;
    next();
}

function optionalAuth(req, res, next) {
    const user = verifyToken(req);
    req.user = user || null;
    next();
}

/**
 * Generate a JWT for a user object.
 */
function signToken(user) {
    return jwt.sign(
        { id: user.id, email: user.email },
        getSecret(),
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}

module.exports = { requireAuth, optionalAuth, signToken };
