(() => {
    'use strict';

    const LOCAL_STORAGE_KEY = 'promptcraft_ai_history_v1';
    const AUTH_TOKEN_KEY = 'promptcraft_auth_token';
    const AUTH_USER_KEY = 'promptcraft_auth_user';
    const MAX_HISTORY_ITEMS = 50;
    const MAX_CHARS = 4000;

    // ── DOM Elements ──
    const ideaInput = document.getElementById('ideaInput');
    const charCount = document.getElementById('charCount');
    const generateBtn = document.getElementById('generateBtn');
    const generateBtnText = document.getElementById('generateBtnText');
    const btnSpinner = generateBtn.querySelector('.spinner');
    const btnIconDefault = generateBtn.querySelector('.btn-icon-default');

    const clearAllBtn = document.getElementById('clearAllBtn');
    const errorAlert = document.getElementById('errorAlert');
    const errorMessage = document.getElementById('errorMessage');

    const loadingCard = document.getElementById('loadingCard');
    const emptyResultState = document.getElementById('emptyResultState');
    const resultCard = document.getElementById('resultCard');
    const promptOutput = document.getElementById('promptOutput');
    const copyBtn = document.getElementById('copyBtn');
    const copyBtnText = document.getElementById('copyBtnText');
    const regenerateBtn = document.getElementById('regenerateBtn');

    // History Modal Elements
    const historyBtn = document.getElementById('historyBtn');
    const historyBadge = document.getElementById('historyBadge');
    const historyModal = document.getElementById('historyModal');
    const closeHistoryBtn = document.getElementById('closeHistoryBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const historyBody = document.getElementById('historyBody');

    // Auth Elements
    const authGuestActions = document.getElementById('authGuestActions');
    const authUserActions = document.getElementById('authUserActions');
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userAvatar = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    const userDropdown = document.getElementById('userDropdown');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownEmail = document.getElementById('dropdownEmail');
    const logoutBtn = document.getElementById('logoutBtn');

    // Auth Modal
    const authModal = document.getElementById('authModal');
    const authModalTitle = document.getElementById('authModalTitle');
    const closeAuthBtn = document.getElementById('closeAuthBtn');
    const authError = document.getElementById('authError');
    const authErrorMessage = document.getElementById('authErrorMessage');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const authToggleText = document.getElementById('authToggleText');
    const authToggleBtn = document.getElementById('authToggleBtn');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const registerSubmitBtn = document.getElementById('registerSubmitBtn');

    // Application State
    let isGenerating = false;
    let lastSubmittedIdea = '';
    let currentGeneratedPrompt = '';
    let authMode = 'login'; // 'login' or 'register'

    // ── Utility ──
    function refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    function adjustTextareaHeight() {
        ideaInput.style.height = 'auto';
        const nextHeight = Math.min(Math.max(ideaInput.scrollHeight, 124), 360);
        ideaInput.style.height = `${nextHeight}px`;
    }

    function updateInputState() {
        const rawValue = ideaInput.value;
        charCount.textContent = `${rawValue.length} / ${MAX_CHARS}`;
        generateBtn.disabled = isGenerating || rawValue.trim().length === 0;
        adjustTextareaHeight();
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorAlert.classList.remove('hidden');
        refreshIcons();
    }

    function hideError() {
        errorAlert.classList.add('hidden');
        errorMessage.textContent = '';
    }

    function setLoadingState(loading) {
        isGenerating = loading;
        generateBtn.disabled = loading || ideaInput.value.trim().length === 0;
        regenerateBtn.disabled = loading;

        if (loading) {
            hideError();
            emptyResultState.classList.add('hidden');
            resultCard.classList.add('hidden');
            loadingCard.classList.remove('hidden');
            btnIconDefault.classList.add('hidden');
            btnSpinner.classList.remove('hidden');
            generateBtnText.textContent = 'Crafting your prompt...';
        } else {
            loadingCard.classList.add('hidden');
            btnSpinner.classList.add('hidden');
            btnIconDefault.classList.remove('hidden');
            generateBtnText.textContent = 'Generate Prompt';
        }
    }

    function renderGeneratedPrompt(promptText) {
        currentGeneratedPrompt = promptText;
        promptOutput.textContent = promptText;
        emptyResultState.classList.add('hidden');
        loadingCard.classList.add('hidden');
        resultCard.classList.remove('hidden');
        refreshIcons();
    }

    // ── Auth State Management ──
    function getAuthToken() {
        return localStorage.getItem(AUTH_TOKEN_KEY);
    }

    function getAuthUser() {
        try {
            const raw = localStorage.getItem(AUTH_USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function setAuth(token, user) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
        updateAuthUI();
    }

    function clearAuth() {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
        updateAuthUI();
    }

    function isLoggedIn() {
        return !!getAuthToken() && !!getAuthUser();
    }

    function getInitials(name) {
        if (!name) return '?';
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name.trim()[0].toUpperCase();
    }

    function updateAuthUI() {
        const user = getAuthUser();
        const loggedIn = isLoggedIn();

        if (loggedIn && user) {
            authGuestActions.classList.add('hidden');
            authUserActions.classList.remove('hidden');
            userAvatar.textContent = getInitials(user.name);
            userName.textContent = user.name;
            dropdownName.textContent = user.name;
            dropdownEmail.textContent = user.email;
        } else {
            authGuestActions.classList.remove('hidden');
            authUserActions.classList.add('hidden');
            userDropdown.classList.add('hidden');
        }

        refreshIcons();
        updateHistoryBadge();
    }

    function authHeaders() {
        const token = getAuthToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
    }

    // ── Auth Modal ──
    function showAuthModal(mode) {
        authMode = mode;
        authError.classList.add('hidden');

        if (mode === 'login') {
            authModalTitle.textContent = 'Log In';
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            authToggleText.textContent = "Don't have an account?";
            authToggleBtn.textContent = 'Sign Up';
        } else {
            authModalTitle.textContent = 'Create Account';
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            authToggleText.textContent = 'Already have an account?';
            authToggleBtn.textContent = 'Log In';
        }

        authModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        refreshIcons();

        // Focus first input
        setTimeout(() => {
            const firstInput = authModal.querySelector('form:not(.hidden) input');
            if (firstInput) firstInput.focus();
        }, 100);
    }

    function closeAuthModal() {
        authModal.classList.add('hidden');
        document.body.style.overflow = '';
        authError.classList.add('hidden');
        loginForm.reset();
        registerForm.reset();
    }

    function showAuthError(message) {
        authErrorMessage.textContent = message;
        authError.classList.remove('hidden');
        refreshIcons();
    }

    // ── History: Server-side (logged in) or LocalStorage (guest) ──
    function loadLocalHistory() {
        try {
            const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveLocalHistory(items) {
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
        } catch { /* storage quota */ }
        updateHistoryBadge();
    }

    function addLocalHistoryEntry(idea, generatedPrompt) {
        const items = loadLocalHistory();
        const newEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            idea,
            generatedPrompt,
            createdAt: new Date().toISOString(),
        };
        items.unshift(newEntry);
        saveLocalHistory(items);
    }

    async function loadServerHistory() {
        try {
            const resp = await fetch('/api/history', {
                headers: { ...authHeaders() },
            });
            const data = await resp.json();
            if (data.success) return data.history || [];
        } catch { /* ignore */ }
        return [];
    }

    async function deleteServerHistoryEntry(entryId) {
        try {
            await fetch(`/api/history/${entryId}`, {
                method: 'DELETE',
                headers: { ...authHeaders() },
            });
        } catch { /* ignore */ }
    }

    async function clearServerHistory() {
        try {
            await fetch('/api/history', {
                method: 'DELETE',
                headers: { ...authHeaders() },
            });
        } catch { /* ignore */ }
    }

    async function updateHistoryBadge() {
        let count = 0;
        if (isLoggedIn()) {
            const items = await loadServerHistory();
            count = items.length;
        } else {
            count = loadLocalHistory().length;
        }

        if (count > 0) {
            historyBadge.textContent = String(count);
            historyBadge.classList.remove('hidden');
        } else {
            historyBadge.classList.add('hidden');
        }
    }

    function formatDate(isoString) {
        try {
            const date = new Date(isoString);
            return date.toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        } catch {
            return '';
        }
    }

    // ── Clipboard Copy ──
    async function copyTextToClipboard(text, triggerButton, labelElement) {
        if (!text) return;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const tempArea = document.createElement('textarea');
                tempArea.value = text;
                tempArea.style.position = 'fixed';
                tempArea.style.opacity = '0';
                document.body.appendChild(tempArea);
                tempArea.select();
                document.execCommand('copy');
                document.body.removeChild(tempArea);
            }

            if (triggerButton && labelElement) {
                const originalText = labelElement.textContent;
                triggerButton.classList.add('copied');
                labelElement.textContent = 'Copied successfully!';
                setTimeout(() => {
                    triggerButton.classList.remove('copied');
                    labelElement.textContent = originalText;
                }, 2000);
            }
        } catch {
            showError('Unable to copy to clipboard. Please select the text and copy manually.');
        }
    }

    // ── Core API Call ──
    async function requestPromptGeneration(ideaText) {
        const trimmedIdea = ideaText.trim();
        if (!trimmedIdea || isGenerating) return;

        lastSubmittedIdea = trimmedIdea;
        setLoadingState(true);

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeaders(),
                },
                body: JSON.stringify({ idea: trimmedIdea }),
            });

            let data = {};
            try {
                data = await response.json();
            } catch {
                throw new Error('Received an invalid response from the server.');
            }

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Failed to generate prompt. Please try again.');
            }

            if (!data.generatedPrompt || typeof data.generatedPrompt !== 'string') {
                throw new Error('The AI returned an empty prompt. Please try again.');
            }

            renderGeneratedPrompt(data.generatedPrompt);

            // Save history: server-side if logged in, localStorage if guest
            if (isLoggedIn()) {
                // Server already saved it in the generate endpoint
                updateHistoryBadge();
            } else {
                addLocalHistoryEntry(trimmedIdea, data.generatedPrompt);
            }
        } catch (err) {
            const message =
                err.name === 'TypeError'
                    ? 'Network error: Could not connect to the PromptCraft server.'
                    : err.message || 'An unexpected error occurred.';
            showError(message);

            if (currentGeneratedPrompt) {
                resultCard.classList.remove('hidden');
            } else {
                emptyResultState.classList.remove('hidden');
            }
        } finally {
            setLoadingState(false);
        }
    }

    // ── Render History Panel ──
    async function renderHistoryList() {
        historyBody.innerHTML = '<div class="history-loading"><div class="loading-spinner-lg"></div></div>';

        let items;
        if (isLoggedIn()) {
            items = await loadServerHistory();
        } else {
            items = loadLocalHistory();
        }

        historyBody.innerHTML = '';

        if (items.length === 0) {
            clearHistoryBtn.classList.add('hidden');
            historyBody.innerHTML = `
                <div class="history-empty">
                    <i data-lucide="inbox"></i>
                    <h3>No prompt history yet</h3>
                    <p>${isLoggedIn()
                        ? 'Your generated prompts will be saved to your account for access on any device.'
                        : 'Sign in to save history to your account, or generate prompts to see local history here.'
                    }</p>
                </div>
            `;
            refreshIcons();
            return;
        }

        clearHistoryBtn.classList.remove('hidden');

        items.forEach((item) => {
            const card = document.createElement('article');
            card.className = 'history-item';

            const topRow = document.createElement('div');
            topRow.className = 'history-item-top';

            const ideaEl = document.createElement('div');
            ideaEl.className = 'history-idea';
            ideaEl.textContent = item.idea;

            const dateEl = document.createElement('span');
            dateEl.className = 'history-date';
            dateEl.textContent = formatDate(item.createdAt);

            topRow.append(ideaEl, dateEl);

            const previewEl = document.createElement('div');
            previewEl.className = 'history-preview';
            previewEl.textContent = item.generatedPrompt;

            const actionsEl = document.createElement('div');
            actionsEl.className = 'history-actions';

            // 1. View Prompt
            const viewBtn = document.createElement('button');
            viewBtn.type = 'button';
            viewBtn.className = 'history-action-btn';
            viewBtn.innerHTML = '<i data-lucide="eye"></i><span>View</span>';
            viewBtn.addEventListener('click', () => {
                lastSubmittedIdea = item.idea;
                hideError();
                renderGeneratedPrompt(item.generatedPrompt);
                closeHistoryModal();
            });

            // 2. Copy Prompt
            const itemCopyBtn = document.createElement('button');
            itemCopyBtn.type = 'button';
            itemCopyBtn.className = 'history-action-btn';
            itemCopyBtn.innerHTML = '<i data-lucide="copy"></i><span>Copy</span>';
            const itemCopyLabel = itemCopyBtn.querySelector('span');
            itemCopyBtn.addEventListener('click', () => {
                copyTextToClipboard(item.generatedPrompt, itemCopyBtn, itemCopyLabel);
            });

            // 3. Load Original Input
            const loadInputBtn = document.createElement('button');
            loadInputBtn.type = 'button';
            loadInputBtn.className = 'history-action-btn';
            loadInputBtn.innerHTML = '<i data-lucide="corner-up-left"></i><span>Load Idea</span>';
            loadInputBtn.addEventListener('click', () => {
                ideaInput.value = item.idea;
                updateInputState();
                closeHistoryModal();
                ideaInput.focus();
            });

            // 4. Delete Individual Item
            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'history-action-btn delete';
            deleteBtn.innerHTML = '<i data-lucide="trash-2"></i><span>Delete</span>';
            deleteBtn.addEventListener('click', async () => {
                if (isLoggedIn()) {
                    await deleteServerHistoryEntry(item.id);
                } else {
                    const updated = loadLocalHistory().filter((entry) => entry.id !== item.id);
                    saveLocalHistory(updated);
                }
                renderHistoryList();
            });

            actionsEl.append(viewBtn, itemCopyBtn, loadInputBtn, deleteBtn);
            card.append(topRow, previewEl, actionsEl);
            historyBody.appendChild(card);
        });

        refreshIcons();
    }

    function openHistoryModal() {
        renderHistoryList();
        historyModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeHistoryModal() {
        historyModal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    // ── Auth API Calls ──
    async function handleLogin(email, password) {
        const resp = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        return resp.json();
    }

    async function handleRegister(name, email, password) {
        const resp = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
        });
        return resp.json();
    }

    // ── Event Listeners ──

    // Input
    ideaInput.addEventListener('input', updateInputState);
    ideaInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !generateBtn.disabled) {
            e.preventDefault();
            requestPromptGeneration(ideaInput.value);
        }
    });

    generateBtn.addEventListener('click', () => {
        requestPromptGeneration(ideaInput.value);
    });

    regenerateBtn.addEventListener('click', () => {
        const ideaToUse = lastSubmittedIdea || ideaInput.value.trim();
        if (ideaToUse) {
            requestPromptGeneration(ideaToUse);
        }
    });

    copyBtn.addEventListener('click', () => {
        copyTextToClipboard(currentGeneratedPrompt, copyBtn, copyBtnText);
    });

    clearAllBtn.addEventListener('click', () => {
        ideaInput.value = '';
        lastSubmittedIdea = '';
        currentGeneratedPrompt = '';
        promptOutput.textContent = '';
        hideError();
        resultCard.classList.add('hidden');
        loadingCard.classList.add('hidden');
        emptyResultState.classList.remove('hidden');
        updateInputState();
        ideaInput.focus();
    });

    // History modal
    historyBtn.addEventListener('click', openHistoryModal);
    closeHistoryBtn.addEventListener('click', closeHistoryModal);

    historyModal.addEventListener('click', (e) => {
        if (e.target === historyModal) closeHistoryModal();
    });

    clearHistoryBtn.addEventListener('click', async () => {
        const confirmed = window.confirm(
            'Are you sure you want to delete all saved prompt history? This action cannot be undone.'
        );
        if (confirmed) {
            if (isLoggedIn()) {
                await clearServerHistory();
            } else {
                saveLocalHistory([]);
            }
            renderHistoryList();
        }
    });

    // Auth header buttons
    loginBtn.addEventListener('click', () => showAuthModal('login'));
    registerBtn.addEventListener('click', () => showAuthModal('register'));
    closeAuthBtn.addEventListener('click', closeAuthModal);

    authModal.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });

    authToggleBtn.addEventListener('click', () => {
        showAuthModal(authMode === 'login' ? 'register' : 'login');
    });

    // User menu dropdown
    userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown.classList.toggle('hidden');
        refreshIcons();
    });

    document.addEventListener('click', (e) => {
        if (!userDropdown.classList.contains('hidden') && !userMenuBtn.contains(e.target)) {
            userDropdown.classList.add('hidden');
        }
    });

    logoutBtn.addEventListener('click', () => {
        clearAuth();
        userDropdown.classList.add('hidden');
        updateHistoryBadge();
    });

    // Login form submission
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authError.classList.add('hidden');

        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;

        if (!email || !password) {
            showAuthError('Please fill in all fields.');
            return;
        }

        const submitText = document.getElementById('loginSubmitText');
        const spinner = loginSubmitBtn.querySelector('.spinner');
        loginSubmitBtn.disabled = true;
        submitText.textContent = 'Logging in...';
        spinner.classList.remove('hidden');

        try {
            const data = await handleLogin(email, password);
            if (data.success) {
                setAuth(data.token, data.user);
                closeAuthModal();
                updateHistoryBadge();
            } else {
                showAuthError(data.error || 'Login failed.');
            }
        } catch {
            showAuthError('Network error. Please try again.');
        } finally {
            loginSubmitBtn.disabled = false;
            submitText.textContent = 'Log In';
            spinner.classList.add('hidden');
        }
    });

    // Register form submission
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authError.classList.add('hidden');

        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = document.getElementById('registerPassword').value;

        if (!name || !email || !password) {
            showAuthError('Please fill in all fields.');
            return;
        }

        if (password.length < 6) {
            showAuthError('Password must be at least 6 characters.');
            return;
        }

        const submitText = document.getElementById('registerSubmitText');
        const spinner = registerSubmitBtn.querySelector('.spinner');
        registerSubmitBtn.disabled = true;
        submitText.textContent = 'Creating account...';
        spinner.classList.remove('hidden');

        try {
            const data = await handleRegister(name, email, password);
            if (data.success) {
                setAuth(data.token, data.user);
                closeAuthModal();
                updateHistoryBadge();
            } else {
                showAuthError(data.error || 'Registration failed.');
            }
        } catch {
            showAuthError('Network error. Please try again.');
        } finally {
            registerSubmitBtn.disabled = false;
            submitText.textContent = 'Create Account';
            spinner.classList.add('hidden');
        }
    });

    // ESC key closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!historyModal.classList.contains('hidden')) closeHistoryModal();
            if (!authModal.classList.contains('hidden')) closeAuthModal();
        }
    });

    // ── Token Verification on Load ──
    async function verifyExistingToken() {
        const token = getAuthToken();
        if (!token) return;

        try {
            const resp = await fetch('/api/auth/me', {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await resp.json();
            if (!data.success) {
                clearAuth();
            }
        } catch {
            // Offline — keep the token for now
        }
    }

    // ── Initial Setup ──
    updateInputState();
    updateAuthUI();
    verifyExistingToken();
    refreshIcons();
})();
