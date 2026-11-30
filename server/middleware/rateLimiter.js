/**
 * Simple in-memory IP-based rate limiter for /api/generate
 * Protects against accidental spam and API quota exhaustion without external dependencies.
 */
const rateLimitStore = new Map();

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 15; // 15 generations per minute per IP

// Periodically clean up expired entries to prevent memory leaks
setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateLimitStore.entries()) {
        if (now > record.resetTime) {
            rateLimitStore.delete(ip);
        }
    }
}, WINDOW_MS).unref();

function rateLimiter(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();

    let record = rateLimitStore.get(ip);

    if (!record || now > record.resetTime) {
        record = {
            count: 1,
            resetTime: now + WINDOW_MS,
        };
        rateLimitStore.set(ip, record);
        return next();
    }

    if (record.count >= MAX_REQUESTS_PER_WINDOW) {
        const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
        res.set('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({
            success: false,
            error: `Too many requests. Please wait ${retryAfterSeconds} seconds before generating again.`,
        });
    }

    record.count += 1;
    return next();
}

module.exports = rateLimiter;