require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const rateLimiter = require('./middleware/rateLimiter');
const { optionalAuth } = require('./middleware/auth');
const { generateEnhancedPrompt } = require('./gemini');
const { addHistoryEntry } = require('./db');

const authRoutes = require('./routes/auth');
const historyRoutes = require('./routes/history');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const MAX_INPUT_CHARS = parseInt(process.env.MAX_INPUT_CHARS, 10) || 4000;

// Restrictive CORS Configuration
const allowedOrigins = (process.env.ALLOWED_ORIGINS || `http://localhost:${PORT},http://127.0.0.1:${PORT}`)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            // Allow same-origin requests (no Origin header) or explicitly whitelisted origins
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error('CORS policy: Origin not allowed'));
        },
        methods: ['GET', 'POST', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Body parsing with strict size limit
app.use(express.json({ limit: '16kb' }));

// Basic security headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check endpoint (exposes no secrets or internal config)
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});

// ── Auth & History Routes ──
app.use('/api/auth', authRoutes);
app.use('/api/history', historyRoutes);

// Prompt Generation Endpoint
// Uses optionalAuth so logged-in users get history saved server-side
app.post('/api/generate', rateLimiter, optionalAuth, async (req, res) => {
    try {
        const { idea } = req.body || {};

        if (typeof idea !== 'string' || idea.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Please enter an idea before generating a prompt.',
            });
        }

        const sanitizedIdea = idea.trim();

        if (sanitizedIdea.length > MAX_INPUT_CHARS) {
            return res.status(400).json({
                success: false,
                error: `Input is too long. Please keep your idea under ${MAX_INPUT_CHARS} characters.`,
            });
        }

        const generatedPrompt = await generateEnhancedPrompt(sanitizedIdea);

        // If the user is logged in, save to their server-side history
        if (req.user) {
            try {
                addHistoryEntry(req.user.id, { idea: sanitizedIdea, generatedPrompt });
            } catch (histErr) {
                console.error('[History Save Error]:', histErr.message);
                // Don't fail the whole request if history save fails
            }
        }

        return res.status(200).json({
            success: true,
            generatedPrompt,
        });
    } catch (err) {
        // Log safe error summary without secrets
        console.error(`[API Error] ${new Date().toISOString()} - ${err.message}`);

        const statusCode = err.statusCode || 500;
        const publicMessage =
            err.publicMessage || 'An unexpected server error occurred. Please try again.';

        return res.status(statusCode).json({
            success: false,
            error: publicMessage,
        });
    }
});

// Handle JSON syntax or payload-too-large errors cleanly
app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: 'Request payload is too large.',
        });
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            error: 'Invalid JSON request format.',
        });
    }
    if (err.message && err.message.startsWith('CORS policy')) {
        return res.status(403).json({
            success: false,
            error: 'Cross-origin request blocked.',
        });
    }
    return res.status(500).json({
        success: false,
        error: 'Internal server error.',
    });
});

// Fallback to index.html for root GET requests
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`PromptCraft AI server running at http://localhost:${PORT}`);
});
