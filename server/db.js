/**
 * Lightweight JSON-file database for users and per-user history.
 * Data lives in /data/users.json and /data/history.json alongside the project root.
 * No external database dependency required.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

function readJSON(filePath, fallback) {
    try {
        if (!fs.existsSync(filePath)) return fallback;
        const raw = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function writeJSON(filePath, data) {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ── User operations ──

function getUsers() {
    return readJSON(USERS_FILE, []);
}

function saveUsers(users) {
    writeJSON(USERS_FILE, users);
}

function findUserByEmail(email) {
    return getUsers().find((u) => u.email === email.toLowerCase().trim());
}

function findUserById(id) {
    return getUsers().find((u) => u.id === id);
}

function createUser({ name, email, hashedPassword }) {
    const users = getUsers();
    const newUser = {
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveUsers(users);
    return newUser;
}

// ── History operations (per-user) ──

const MAX_HISTORY_PER_USER = 100;

function getAllHistory() {
    return readJSON(HISTORY_FILE, {});
}

function saveAllHistory(historyMap) {
    writeJSON(HISTORY_FILE, historyMap);
}

function getUserHistory(userId) {
    const all = getAllHistory();
    return all[userId] || [];
}

function addHistoryEntry(userId, { idea, generatedPrompt }) {
    const all = getAllHistory();
    if (!all[userId]) all[userId] = [];

    const entry = {
        id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        idea,
        generatedPrompt,
        createdAt: new Date().toISOString(),
    };

    all[userId].unshift(entry);
    all[userId] = all[userId].slice(0, MAX_HISTORY_PER_USER);
    saveAllHistory(all);
    return entry;
}

function deleteHistoryEntry(userId, entryId) {
    const all = getAllHistory();
    if (!all[userId]) return false;
    const before = all[userId].length;
    all[userId] = all[userId].filter((e) => e.id !== entryId);
    if (all[userId].length === before) return false;
    saveAllHistory(all);
    return true;
}

function clearUserHistory(userId) {
    const all = getAllHistory();
    all[userId] = [];
    saveAllHistory(all);
}

module.exports = {
    findUserByEmail,
    findUserById,
    createUser,
    getUserHistory,
    addHistoryEntry,
    deleteHistoryEntry,
    clearUserHistory,
};
