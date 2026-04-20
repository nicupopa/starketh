//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");

// Select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen'),
    abandonment: document.getElementById('abandonment-screen'),
    settings: document.getElementById('settings-screen'),

};

let chatListenersReady = false;

const TITLE_CATALOG = {
    force_sensitive: {
        id: 'force_sensitive',
        achievementId: 'awakening',
        label: 'Force Sensitive',
        tier: 'Initiate',
        className: 'title-initiate',
        icon: 'lightsaber'
    },
    first_striker: {
        id: 'first_striker',
        achievementId: 'first_strike',
        label: 'First Striker',
        tier: 'Veteran',
        className: 'title-initiate',
        icon: 'bolt'
    },
    the_cantina_patron: {
        id: 'the_cantina_patron',
        achievementId: 'cantina_patron',
        label: 'The Cantina Patron',
        tier: 'Initiate',
        className: 'title-initiate',
        icon: 'glasses'
    },
    rebel_scum: {
        id: 'rebel_scum',
        achievementId: 'rebel_alliance',
        label: 'Rebel Scum',
        tier: 'Veteran',
        className: 'title-veteran',
        icon: 'crest'
    },
    galactic_voice: {
        id: 'galactic_voice',
        achievementId: 'holo_net_broadcaster',
        label: 'Galactic Voice',
        tier: 'Master',
        className: 'title-master',
        icon: 'signal'
    }
};

function getTitleMeta(titleId) {
    return titleId ? TITLE_CATALOG[titleId] || null : null;
}

function createTitleIcon(iconName) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'title-badge-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');

    const createShape = (tag, attrs) => {
        const shape = document.createElementNS(svgNS, tag);
        Object.entries(attrs).forEach(([key, value]) => shape.setAttribute(key, value));
        svg.appendChild(shape);
    };

    switch (iconName) {
        case 'lightsaber':
            createShape('path', { d: 'M14.3 3.1 20.9 1l-2.1 6.6L8.1 18.3l-4.4 2 2-4.4L16.4 5.2z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M6.5 16.8 3.2 20.1', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round' });
            break;
        case 'bolt':
            createShape('path', { d: 'M13.5 1.8 4.5 13h6.3L9.2 22.2 19.7 9.6h-6.2z', fill: 'currentColor' });
            break;
        case 'glasses':
            createShape('path', { d: 'M5 9.5h5l-1 5.8H4.3zM14 9.5h5l.7 5.8H15z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M10 11.5c1.3-.8 2.7-.8 4 0M7 9.5 5.8 6.8M17 9.5l1.2-2.7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' });
            break;
        case 'crest':
            createShape('path', { d: 'M12 2.4 19 5v5.7c0 4.3-2.8 8.1-7 10.9-4.2-2.8-7-6.6-7-10.9V5z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linejoin': 'round' });
            createShape('circle', { cx: '9.2', cy: '10', r: '2', fill: 'currentColor' });
            createShape('circle', { cx: '14.8', cy: '10', r: '2', fill: 'currentColor' });
            createShape('path', { d: 'M7 16c1-2 2.4-3 5-3s4 1 5 3', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' });
            break;
        case 'signal':
            createShape('path', { d: 'M5 18.8h14M8 18.8l2.9-7.7h2.2l2.9 7.7M12 11.1V8.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M8.6 7.7a4.8 4.8 0 0 1 6.8 0M6.1 5.2a8.3 8.3 0 0 1 11.8 0M3.7 2.8a11.7 11.7 0 0 1 16.6 0', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' });
            break;
        default:
            createShape('circle', { cx: '12', cy: '12', r: '7', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' });
            createShape('path', { d: 'M12 7v6l4 2', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
            break;
    }

    return svg;
}

function createTitleBadge(titleId, extraClass = '') {
    const title = getTitleMeta(titleId);
    if (!title) return null;

    const badge = document.createElement('span');
    badge.className = `title-badge ${title.className} ${extraClass}`.trim();
    badge.title = `${title.label} - ${title.tier}`;
    badge.setAttribute('aria-label', badge.title);
    badge.appendChild(createTitleIcon(title.icon));
    return badge;
}

window.TitleUI = {
    catalog: TITLE_CATALOG,
    get: getTitleMeta,
    createBadge: createTitleBadge
};
window.TitleConfig = TITLE_CATALOG;

// communication hub
const ChatHub = {
    isOpen: false,
    activeTab: 'global',
    friendTabs: [],
    MAX_FRIEND_TABS: 3,
    scrollSupportReady: false,

    // helpers
    get hub() { return document.getElementById('chat-hub'); },
    get tabBar() { return document.getElementById('chat-hub-tabs'); },
    get panes() { return document.getElementById('chat-hub-panes'); },
    get input() { return document.getElementById('chat-hub-input'); },

    // open / close
    toggle() { this.isOpen ? this.close() : this.open(); },

    open(tabName) {
        this.isOpen = true;
        this.hub.classList.remove('hidden');
        this.switchTab(tabName || this.activeTab);
        this.ensureSocketListeners();
        this.ensureScrollSupport();
        if (this.input) this.input.focus();
    },

    close() {
        this.isOpen = false;
        this.hub.classList.add('hidden');
    },

    // tab management
    switchTab(name) {
        this.activeTab = name;
        this.tabBar.querySelectorAll('.chat-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === name);
        });
        this.panes.querySelectorAll('.chat-pane').forEach(pane => {
            pane.classList.toggle('active', pane.dataset.pane === name);
        });
    },

    openFriendTab(username, playerId) {
        if (this.friendTabs.includes(username)) {
            this.open(username);
            return;
        }
        if (this.friendTabs.length >= this.MAX_FRIEND_TABS) {
            const oldest = this.friendTabs.shift();
            this.destroyTab(oldest);
        }
        this.friendTabs.push(username);
        this._createTabDOM(username);
        this._createPaneDOM(username);
        this.open(username);

        // load private chat history
        SocketClient.connectChat();
        SocketClient.onConnectToPrivateChat((history) => {
            if (!Array.isArray(history)) return;
            history.slice().reverse().forEach(msg => {
                const author = msg.author || msg.userName || msg.username || 'Unknown';
                const text = msg.text || msg.message || '';
                this.addMessage(username, {
                    userName: author,
                    message: text,
                    createdAt: msg.timestamp || msg.createdAt,
                    equippedTitleId: msg.equippedTitleId || null
                });
            });
        });
        SocketClient.connectPrivateChat(window.currentUser, username);
    },

    destroyTab(username) {
        const btn = this.tabBar.querySelector(`[data-tab="${username}"]`);
        const pane = this.panes.querySelector(`[data-pane="${username}"]`);
        if (btn) btn.remove();
        if (pane) pane.remove();
        this.friendTabs = this.friendTabs.filter(u => u !== username);
        if (this.activeTab === username) this.switchTab('global');
    },

    _createTabDOM(username) {
        const btn = document.createElement('button');
        btn.className = 'chat-tab';
        btn.dataset.tab = username;
        btn.innerHTML = `${username} <span class="chat-tab-close" title="Close">×</span>`;
        btn.addEventListener('click', (e) => {
            if (e.target.classList.contains('chat-tab-close')) {
                e.stopPropagation();
                this.destroyTab(username);
            } else {
                this.switchTab(username);
            }
        });
        this.tabBar.appendChild(btn);
    },

    _createPaneDOM(username) {
        const div = document.createElement('div');
        div.className = 'chat-pane';
        div.dataset.pane = username;
        div.id = `pane-${username}`;
        this.panes.appendChild(div);
    },

    // message rendering
    addMessage(tabName, raw) {
        const pane = this.panes.querySelector(`[data-pane="${tabName}"]`);
        if (!pane) return;

        const userName = raw.userName || raw.username || raw.user || raw.author || 'Unknown';
        const message = raw.message || raw.text || '';
        const equippedTitleId = raw.equippedTitleId || (userName === window.currentUser ? window.currentTitleId : null);
        const ts = raw.createdAt || raw.timestamp || new Date();
        if (!message) return;

        const date = new Date(ts);
        const time = isNaN(date) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const node = document.createElement('div');
        node.className = 'hub-message';
        if (userName === 'System') node.classList.add('system');
        else if (userName === window.currentUser) node.classList.add('mine');

        const authorEl = document.createElement('span');
        authorEl.className = 'hub-author';
        authorEl.textContent = userName;
        const authorTitle = createTitleBadge(equippedTitleId, 'title-badge--chat');
        if (authorTitle) authorEl.appendChild(authorTitle);

        const textEl = document.createElement('span');
        textEl.className = 'hub-text';
        textEl.textContent = message;

        const timeEl = document.createElement('span');
        timeEl.className = 'hub-time';
        timeEl.textContent = time;

        node.appendChild(authorEl);
        node.appendChild(textEl);
        node.appendChild(timeEl);
        pane.appendChild(node);
        pane.scrollTop = pane.scrollHeight;
    },

    // socket wiring
    ensureSocketListeners() {
        if (chatListenersReady) return;
        chatListenersReady = true;

        SocketClient.connectChat();
        SocketClient.requestGlobalChatHistory();

        SocketClient.onConnectGlobalToChat((history) => {
            if (!Array.isArray(history)) return;
            history.slice().reverse().forEach(msg => this.addMessage('global', msg));
        });

        SocketClient.onNewGlobalChat((msg) => this.addMessage('global', msg));

        SocketClient.onNewPrivateMessage((msg) => {
            const from = msg.fromUsername || msg.author || msg.userName || msg.username || '';
            if (from && this.panes.querySelector(`[data-pane="${from}"]`)) {
                this.addMessage(from, msg);
            }
        });
    },

    ensureScrollSupport() {
        if (this.scrollSupportReady || !this.hub || !this.panes) return;
        this.scrollSupportReady = true;

        document.addEventListener('wheel', (event) => {
            if (!this.isOpen) return;
            if (!event.target.closest('#chat-hub')) return;

            const activePane = this.panes.querySelector('.chat-pane.active');
            if (!activePane) return;
            if (activePane.scrollHeight <= activePane.clientHeight) return;

            const maxScrollTop = activePane.scrollHeight - activePane.clientHeight;
            const nextScrollTop = Math.max(0, Math.min(maxScrollTop, activePane.scrollTop + event.deltaY));
            if (nextScrollTop === activePane.scrollTop) return;

            activePane.scrollTop = nextScrollTop;
            event.preventDefault();
        }, { passive: false, capture: true });
    },

    // form submit
    handleSubmit(event) {
        event.preventDefault();
        const input = this.input;
        if (!input) return;
        const message = input.value.trim();
        if (!message) return;

        if (!window.currentAccessToken) {
            this.addMessage('global', { userName: 'System', message: 'Log in to send messages.' });
            input.value = '';
            return;
        }

        try {
            if (this.activeTab === 'global') {
                SocketClient.newGlobalChat(window.currentUser || 'Guest', message);
            } else {
                this.addMessage(this.activeTab, {
                    userName: window.currentUser,
                    message,
                    createdAt: new Date(),
                    equippedTitleId: window.currentTitleId
                });
                SocketClient.newPrivateMessage(window.currentUser, this.activeTab, message);
            }
        } catch (err) {
            this.addMessage(this.activeTab, { userName: 'System', message: 'Chat unavailable.' });
            console.error('CHAT ERROR:', err);
        }
        input.value = '';
    }
};

// wire FAB toggle
const _chatFab = document.getElementById('btn-chat');
if (_chatFab) _chatFab.addEventListener('click', () => ChatHub.toggle());

// wire static Global tab click (friend tabs are wired dynamically in _createTabDOM)
const _globalTab = document.querySelector('.chat-tab[data-tab="global"]');
if (_globalTab) _globalTab.addEventListener('click', () => ChatHub.switchTab('global'));

// wire form submit
const _chatForm = document.getElementById('chat-hub-form');
if (_chatForm) _chatForm.addEventListener('submit', (e) => ChatHub.handleSubmit(e));

// Escape closes hub
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ChatHub.isOpen) ChatHub.close();
    if (e.key === 'Escape') closeSettingsPanel();
    if (e.key === 'Escape') closeStatisticsPanel();
    if (e.key === 'Escape') closeLeaderboardPanel();
});


function addListener(id, action) {
    const element = document.getElementById(id);
    if (element) {
        element.addEventListener('click', action);
    } else {
        console.error(`ERROR: Button with ID '${id}' not found!`);
    }
}

function closeSettingsPanel() {
    const settingsScreen = document.getElementById('settings-screen');
    if (settingsScreen) {
        settingsScreen.classList.add('hidden');
    }
}

function toggleSettingsPanel() {
    const settingsScreen = document.getElementById('settings-screen');
    if (!settingsScreen) return;

    settingsScreen.classList.toggle('hidden');
}

window.LocalAiContext = window.LocalAiContext || {
    enabled: false,
    humanPlayerId: 1,
    aiPlayerId: 2,
    turnStartState: null,
    aiBusy: false,
    startingMatch: false,
};

function cloneGameState(data) {
    return data ? JSON.parse(JSON.stringify(data)) : null;
}

function resetLocalAiContext() {
    window.LocalAiContext.enabled = false;
    window.LocalAiContext.turnStartState = null;
    window.LocalAiContext.aiBusy = false;
}

function engineToSpecCell(x, y) {
    return ((9 - Number(y)) * 10) + Number(x);
}

function findBoardPiecePosition(gameState, predicate) {
    const board = gameState?.game?.board?.board || [];
    for (let y = 0; y < board.length; y += 1) {
        for (let x = 0; x < (board[y] || []).length; x += 1) {
            const piece = board[y]?.[x]?.piece || null;
            if (piece && predicate(piece)) {
                return { x, y, piece };
            }
        }
    }
    return null;
}

function buildAiSetupDictionary(gameState) {
    const sphinx = findBoardPiecePosition(gameState, (piece) => piece.ownerId === 1 && piece.type === 'Sphinx');
    const pharaoh = findBoardPiecePosition(gameState, (piece) => piece.ownerId === 1 && piece.type === 'Pharaoh');
    const scarab = findBoardPiecePosition(gameState, (piece) => piece.ownerId === 1 && piece.type === 'Scarab');

    if (!sphinx || !pharaoh || !scarab) {
        return null;
    }

    return {
        sphinx: engineToSpecCell(sphinx.x, sphinx.y),
        pharaoh: engineToSpecCell(pharaoh.x, pharaoh.y),
        scarab: {
            position: engineToSpecCell(scarab.x, scarab.y),
            orientation: scarab.piece.orientation === 'N' ? 0 : 9,
        },
    };
}

window.startLocalMatch = async function() {
    if (window.LocalAiContext.startingMatch) return;
    window.LocalAiContext.startingMatch = true;

    try {
        resetLocalAiContext();
        const gameState = await API.send('createGame');
        if (!gameState) return;

        clearOnlineMatchContext();
        GameRenderer.render(gameState);
        showScreen('game');
    } finally {
        window.LocalAiContext.startingMatch = false;
    }
};

window.startLocalAiMatch = async function() {
    if (window.LocalAiContext.startingMatch) return null;
    window.LocalAiContext.startingMatch = true;

    try {
        resetLocalAiContext();
        await API.sendTo('ai', 'reset');

        const gameState = await API.send('createGame');
        const setupDictionary = buildAiSetupDictionary(gameState);
        if (!gameState || !setupDictionary) {
            return false;
        }

        const setupResult = await API.sendTo('ai', 'setup', {
            setupDictionnary: JSON.stringify(setupDictionary),
            isFirstPlayer: 'false',
        });

        if (!setupResult || setupResult.ok !== true) {
            return false;
        }

        clearOnlineMatchContext();
        window.LocalAiContext.enabled = true;
        window.LocalAiContext.turnStartState = cloneGameState(gameState);
        GameRenderer.render(gameState);
        showScreen('game');
        return true;
    } finally {
        window.LocalAiContext.startingMatch = false;
    }
};

// Main menu buttons

addListener('btn-local', async () => {
    console.log("Local Game Clicked");
    await window.startLocalMatch();
});

addListener('btn-local-ai', async () => {
    console.log("Local AI Game Clicked");
    const started = await window.startLocalAiMatch();
    if (started === false) {
        alert("Impossible d'initialiser la partie");
    }
});

addListener('btn-cancel-queue', () => {
    SocketClient.cancelMatch();
    clearOnlineMatchContext();
    showScreen('menu');
});

addListener('btn-abandonment-ok', () => {
    showScreen('menu');
});


let currentRoomId = null;
let gameSocketUiListenersReady = false;
const EMOTE_COOLDOWN_MS = 3000;
const EMOTE_CONFIG = {
    respect: { label: 'GG / Respect', codePoint: 0x1F91D },
    taunt: { label: 'Taunt / Waiting', codePoint: 0x1F971 },
    panic: { label: 'Panic / Mistake', codePoint: 0x1F4A6 },
    rage: { label: 'Rage', codePoint: 0x1F4A2 },
    mind_trick: { label: 'Mind Trick', codePoint: 0x1F300 }
};
let emoteCooldownTimer = null;

window.addEventListener("roomIdChanged", (e) => {
    console.log("recu un nouveau rid", e.detail.rId);
    currentRoomId = e.detail.rId;
    syncEmoteTrayState();
    requestAnimationFrame(syncEmoteTrayState);
});

function isOnlineMatchActive() {
    return Boolean(
        currentRoomId &&
        typeof GameRenderer !== 'undefined' &&
        GameRenderer.roomId &&
        GameRenderer.roomId === currentRoomId
    );
}

function getEmoteTray() {
    return document.getElementById('emote-tray');
}

function getEmoteButtons() {
    const tray = getEmoteTray();
    return tray ? Array.from(tray.querySelectorAll('.emote-button')) : [];
}

function resetEmoteCooldown() {
    const tray = getEmoteTray();
    if (emoteCooldownTimer) {
        clearTimeout(emoteCooldownTimer);
        emoteCooldownTimer = null;
    }
    if (tray) tray.classList.remove('is-cooling');
    getEmoteButtons().forEach((button) => {
        button.disabled = false;
    });
}

function syncEmoteTrayState() {
    const tray = getEmoteTray();
    if (!tray) return;

    const shouldShow = isOnlineMatchActive();
    tray.classList.toggle('hidden', !shouldShow);
    tray.classList.toggle('is-visible', shouldShow);
    tray.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');

    getEmoteButtons().forEach((button) => {
        button.disabled = !shouldShow || tray.classList.contains('is-cooling');
    });

    if (!shouldShow) {
        resetEmoteCooldown();
    }
}

function clearOnlineMatchContext() {
    currentRoomId = null;
    if (typeof GameRenderer !== 'undefined') {
        GameRenderer.roomId = null;
        GameRenderer.playerOnlineId = null;
        if (typeof GameRenderer.resetInfoIconPlacement === 'function') {
            GameRenderer.resetInfoIconPlacement();
        }
    }
    syncEmoteTrayState();
}

function startEmoteCooldown() {
    const tray = getEmoteTray();
    if (!tray) return;

    if (emoteCooldownTimer) {
        clearTimeout(emoteCooldownTimer);
    }

    tray.classList.add('is-cooling');
    getEmoteButtons().forEach((button) => {
        button.disabled = true;
    });

    emoteCooldownTimer = setTimeout(() => {
        emoteCooldownTimer = null;
        tray.classList.remove('is-cooling');
        getEmoteButtons().forEach((button) => {
            button.disabled = !isOnlineMatchActive();
        });
    }, EMOTE_COOLDOWN_MS);
}

function sendEmote(emoteId) {
    if (!EMOTE_CONFIG[emoteId] || !isOnlineMatchActive()) return;

    try {
        SocketClient.emitEmote(currentRoomId, emoteId);
        startEmoteCooldown();
    } catch (err) {
        console.warn('[EMOTE] Unable to send emote:', err.message);
    }
}

function getEmoteAnchor(senderPlayerId) {
    const anchorSelector = Number(senderPlayerId) === 1 ? '.player-timer-left' : '.player-timer-right';
    return document.querySelector(anchorSelector);
}

function renderHologramEmote(payload) {
    if (!payload || payload.roomId !== currentRoomId || !isOnlineMatchActive()) return;

    const config = EMOTE_CONFIG[payload.emoteId];
    const anchor = getEmoteAnchor(payload.senderPlayerId);
    if (!config || !anchor) return;

    const emote = document.createElement('span');
    emote.className = `hologram-emote hologram-emote--player-${payload.senderPlayerId}`;
    emote.textContent = String.fromCodePoint(config.codePoint);
    emote.setAttribute('aria-label', `${config.label} emote`);
    emote.setAttribute('role', 'img');

    anchor.appendChild(emote);

    const removeEmote = () => emote.remove();
    emote.addEventListener('animationend', removeEmote, { once: true });
    setTimeout(removeEmote, 1800);
}

function bindEmoteTray() {
    const tray = getEmoteTray();
    if (!tray || tray.dataset.bound === 'true') return;

    tray.dataset.bound = 'true';
    tray.addEventListener('click', (event) => {
        const button = event.target.closest('.emote-button');
        if (!button || button.disabled) return;
        sendEmote(button.dataset.emoteId);
    });

    syncEmoteTrayState();
}

function showAbandonmentPrompt(compensation) {
    currentRoomId = null;
    syncEmoteTrayState();
    const quitModal = document.getElementById('modal-quit');
    if (quitModal) {
        quitModal.classList.add('hidden');
    }

    const message = document.getElementById('abandonment-message');
    if (message) {
        message.innerText = `Your opponent left the match. You have been awarded ${compensation} Elo.`;
    }

    showScreen('abandonment');
}

function getCurrentStats() {
    return window.currentStats || {
        totalMatches: 0,
        wins: 0,
        losses: 0,
        currentWinStreak: 0,
        highestWinStreak: 0
    };
}

function setTextContent(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function renderStatisticsPanel() {
    const stats = getCurrentStats();
    const totalMatches = stats.totalMatches || 0;
    const wins = stats.wins || 0;
    const losses = stats.losses || 0;
    const currentWinStreak = stats.currentWinStreak || 0;
    const highestWinStreak = stats.highestWinStreak || 0;
    const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

    setTextContent('stat-total-matches', totalMatches);
    setTextContent('stat-wins', wins);
    setTextContent('stat-losses', losses);
    setTextContent('stat-win-rate', `${winRate}%`);
    setTextContent('stat-current-streak', currentWinStreak);
    setTextContent('stat-highest-streak', highestWinStreak);
}

function openStatisticsPanel() {
    renderStatisticsPanel();
    const panel = document.getElementById('statistics-panel');
    const sideMenu = document.getElementById('side-menu');
    const friendsPanel = document.getElementById('friends-panel');
    const achievementsPanel = document.getElementById('achievements-panel');
    const leaderboardPanel = document.getElementById('leaderboard-panel');

    if (friendsPanel) friendsPanel.classList.remove('open');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    if (leaderboardPanel) leaderboardPanel.classList.remove('open');
    if (sideMenu) sideMenu.classList.remove('open');
    if (panel) panel.classList.add('open');
}

function closeStatisticsPanel() {
    const panel = document.getElementById('statistics-panel');
    if (panel) panel.classList.remove('open');
}

function backToProfileFromStatistics() {
    const sideMenu = document.getElementById('side-menu');
    closeStatisticsPanel();
    if (sideMenu) sideMenu.classList.add('open');
}

async function fetchLeaderboard() {
    const response = await fetch('/api/auth/leaderboard?limit=50', {
        method: 'GET',
        credentials: 'include'
    });

    if (!response.ok) {
        throw new Error('Unable to load leaderboard');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : (data.players || []);
}

function renderLeaderboard(players) {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    list.innerHTML = '';

    if (!Array.isArray(players) || players.length === 0) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'leaderboard-empty';
        emptyRow.textContent = 'No ranked pilots found yet.';
        list.appendChild(emptyRow);
        return;
    }

    players.forEach((player, index) => {
        const rank = index + 1;
        const elo = player.elo ?? 1000;
        const tier = player.tier || 'Bronze';
        const equippedTitleId = player.equippedTitleId || (player.username === window.currentUser ? window.currentTitleId : null);

        const row = document.createElement('div');
        row.className = 'leaderboard-row';
        if (rank <= 3) row.classList.add(`rank-${rank}`);
        if (player.username === window.currentUser) row.classList.add('leaderboard-me');

        const rankCell = document.createElement('span');
        rankCell.className = 'leaderboard-rank';
        rankCell.textContent = `#${rank}`;

        const identity = document.createElement('div');
        identity.className = 'leaderboard-identity';

        const username = document.createElement('span');
        username.className = 'leaderboard-username';
        const usernameText = document.createElement('span');
        usernameText.className = 'leaderboard-name-text';
        usernameText.textContent = player.username || 'Unknown Pilot';
        username.appendChild(usernameText);
        const titleBadge = createTitleBadge(equippedTitleId, 'title-badge--leaderboard');
        if (titleBadge) username.appendChild(titleBadge);

        const tierLabel = document.createElement('span');
        tierLabel.className = 'leaderboard-tier';
        tierLabel.textContent = tier;

        identity.appendChild(username);
        identity.appendChild(tierLabel);

        const eloCell = document.createElement('span');
        eloCell.className = 'leaderboard-elo';
        eloCell.textContent = `${elo} ELO`;

        row.appendChild(rankCell);
        row.appendChild(identity);
        row.appendChild(eloCell);
        list.appendChild(row);
    });
}

async function openLeaderboardPanel() {
    const panel = document.getElementById('leaderboard-panel');
    const sideMenu = document.getElementById('side-menu');
    const friendsPanel = document.getElementById('friends-panel');
    const achievementsPanel = document.getElementById('achievements-panel');
    const list = document.getElementById('leaderboard-list');

    if (friendsPanel) friendsPanel.classList.remove('open');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    closeStatisticsPanel();
    if (sideMenu) sideMenu.classList.remove('open');
    if (panel) panel.classList.add('open');
    if (list) list.innerHTML = '<div class="leaderboard-empty">Scanning the Holonet...</div>';

    try {
        const players = await fetchLeaderboard();
        renderLeaderboard(players);
    } catch (err) {
        console.error('[LEADERBOARD] Failed to load:', err);
        if (list) list.innerHTML = '<div class="leaderboard-empty leaderboard-error">Leaderboard temporarily unavailable.</div>';
    }
}

function closeLeaderboardPanel() {
    const panel = document.getElementById('leaderboard-panel');
    if (panel) panel.classList.remove('open');
}

function backToProfileFromLeaderboard() {
    const sideMenu = document.getElementById('side-menu');
    closeLeaderboardPanel();
    if (sideMenu) sideMenu.classList.add('open');
}

function ensureGameSocketUIListeners() {
    if (gameSocketUiListenersReady) return;
    gameSocketUiListenersReady = true;

    if (window.SocketClient && typeof SocketClient.connectEngine === 'function') {
        SocketClient.connectEngine();
    }

    SocketClient.onMatchFound(({ gamestate, roomId }) => {
        currentRoomId = roomId;
        GameRenderer.render(gamestate, roomId);
        showScreen('game');
        syncEmoteTrayState();
        requestAnimationFrame(syncEmoteTrayState);
    });

    SocketClient.onMoveDone(({ result }) => {
        GameRenderer.render(result);
    });

    SocketClient.onEndTurn((result) => {
        GameRenderer.render(result);
    });

    SocketClient.onUndoDone((result) => {
        GameRenderer.render(result);
    });

    SocketClient.onEloUpdate((eloPayload) => {
        const { winner, loser, stats } = eloPayload || {};
        const me = window.currentUser;
        const previousElo = Number.isFinite(Number(window.currentElo)) ? Number(window.currentElo) : null;
        const myData = (winner && winner.username === me) ? winner
            : (loser && loser.username === me) ? loser
                : null;

        if (myData) {
            const nextElo = Number(myData.elo);
            window.lastMatchResult = {
                winnerUsername: winner?.username || null,
                loserUsername: loser?.username || null,
                localUsername: me,
                localDelta: previousElo !== null && Number.isFinite(nextElo) ? nextElo - previousElo : null,
                localElo: Number.isFinite(nextElo) ? nextElo : null,
                result: winner?.username === me ? 'victory' : 'defeat'
            };
            window.currentElo = myData.elo;
            window.currentTier = myData.tier;
            if (myData.stats) {
                window.currentStats = myData.stats;
                renderStatisticsPanel();
            }
            Auth.updateUI();
            if (typeof GameRenderer !== 'undefined' && typeof GameRenderer.refreshGameOverElo === 'function') {
                GameRenderer.refreshGameOverElo();
            }
        } else if (stats && stats[me]) {
            window.currentStats = stats[me];
            renderStatisticsPanel();
        }

        clearOnlineMatchContext();
    });

    SocketClient.onMatchAbandoned(({ compensation, eloData }) => {
        const remainingPlayer = eloData && eloData.remainingPlayer ? eloData.remainingPlayer : null;
        if (remainingPlayer && remainingPlayer.username === window.currentUser) {
            window.currentElo = remainingPlayer.elo;
            window.currentTier = remainingPlayer.tier;
            if (remainingPlayer.stats) {
                window.currentStats = remainingPlayer.stats;
                renderStatisticsPanel();
            }
            Auth.updateUI();
        }

        if (window.SocketClient && typeof SocketClient.disconnectEngine === 'function') {
            SocketClient.disconnectEngine();
        }

        currentRoomId = null;
        syncEmoteTrayState();
        showAbandonmentPrompt(compensation || 1);
    });

    SocketClient.onPlayerDisconnect((gameState) => {
        GameRenderer.render(gameState, currentRoomId);
        currentRoomId = null;
        syncEmoteTrayState();
        if (window.SocketClient && typeof SocketClient.disconnectEngine === 'function') {
            SocketClient.disconnectEngine();
        }
        showScreen('menu');
    });

    SocketClient.onPlayerTimerUpdated((timerData) => {
        if (timerData.gameState && (timerData.gameState.end || timerData.gameState.winner)) {
            GameRenderer.render(timerData.gameState, timerData.roomId);
            return;
        }

        GameRenderer.updateTurnDisplay({
            ...timerData,
            player1: timerData.gameState?.game?.player1,
            player2: timerData.gameState?.game?.player2,
        });
    });

    SocketClient.onNotAllow(() => {
        console.warn('Move rejected by engine: not your turn or invalid online state.');
        if (typeof showGameMoveError === 'function') {
            showGameMoveError('Invalid move');
        }
    });

    SocketClient.onEmoteReceived(renderHologramEmote);
}

// Game buttons
// Quit Button
addListener('btn-quit', () => {
    console.log("Quit clicked - opening modal");
    const modal = document.getElementById('modal-quit');
    if (modal) {
        modal.classList.remove('hidden');
    } else {
        console.error("ERROR: modal-quit not found in HTML");
    }
});


// Modal buttons
addListener('btn-confirm-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
    console.log("current r id ", currentRoomId);
    if (currentRoomId) {
        SocketClient.quitOnlineMatch(currentRoomId);
    }
    clearOnlineMatchContext();
    showScreen('menu');


});

addListener('btn-cancel-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
});
//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");


// Navigation Logic
function showScreen(name) {
    Object.values(screens).forEach(screen => {
        if (screen) screen.classList.add('hidden');
    });

    if (name !== 'game' && typeof GameRenderer !== 'undefined') {
        if (typeof GameRenderer.stopLocalTimer === 'function') {
            GameRenderer.stopLocalTimer();
        }
        if (typeof GameRenderer.resetInfoIconPlacement === 'function') {
            GameRenderer.resetInfoIconPlacement();
        }
    }

    if (screens[name]) {
        screens[name].classList.remove('hidden');
    }

    document.body.classList.toggle('is-game-screen', name === 'game');

    const quitButton = document.getElementById('btn-quit');
    if (quitButton) {
        quitButton.classList.toggle('hidden', name !== 'game');
    }

    const topLoginButton = document.getElementById('btn-top-login');
    if (topLoginButton) {
        const shouldShowTopLogin = !window.currentAccessToken && name !== 'game';
        topLoginButton.style.display = shouldShowTopLogin ? 'inline-block' : 'none';
    }

    // auto-close side panels during screen transition
    const friendsPanel = document.getElementById('friends-panel');
    if (friendsPanel) friendsPanel.classList.remove('open');
    const sideMenu = document.getElementById('side-menu');
    if (sideMenu) sideMenu.classList.remove('open');
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    closeStatisticsPanel();
    closeLeaderboardPanel();
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }

    syncEmoteTrayState();
}

function addListener(id, action) {
    const element = document.getElementById(id);
    if (element) {
        element.addEventListener('click', action);
    } else {
        console.error(`ERROR: Button with ID '${id}' not found!`);
    }
}

bindEmoteTray();

// go back to main menu logic
addListener('top-logo', () => {
    const gameWindow = document.getElementById('game-window');
    if (gameWindow && !gameWindow.classList.contains('hidden')) {
        return;
    }

    showScreen('menu');
});

// initialize history state
history.replaceState({ page: 'menu' }, '', window.location.href);

window.addEventListener('popstate', (event) => {
    const authScreen = document.getElementById('auth-screen');
    const gameApp = document.getElementById('game-app');

    if (event.state && event.state.page === 'auth') {
        if (gameApp) gameApp.style.display = 'none';
        if (authScreen) authScreen.style.display = 'flex';
        if (window.Auth && typeof Auth.toggle === 'function') {
            Auth.toggle('login');
        }
        return;
    }

    if (authScreen) authScreen.style.display = 'none';
    if (gameApp) gameApp.style.display = 'block';
    showScreen('menu');
});

// Main menu buttons

addListener('btn-local', async () => {
    console.log("Local Game Clicked");
    await window.startLocalMatch();
});

addListener('btn-local-ai', async () => {
    console.log("Local AI Game Clicked");
    const started = await window.startLocalAiMatch();
    if (started === false) {
        alert("Impossible d'initialiser la partie");
    }
});

// addListener('btn-friends', () => {
//     showScreen('friends');
// });

addListener('btn-settings', () => {
    toggleSettingsPanel();
});

// side menu
addListener('user-profile-pic', () => {
    ChatHub.close();
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    closeStatisticsPanel();
    closeLeaderboardPanel();
    document.getElementById('side-menu').classList.add('open');
});

addListener('btn-close-side-menu', () => {
    document.getElementById('side-menu').classList.remove('open');
});

// friends panel
addListener('btn-open-friends', () => {
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    closeStatisticsPanel();
    closeLeaderboardPanel();
    document.getElementById('friends-panel').classList.add('open');
    document.getElementById('side-menu').classList.remove('open');
    if (window.currentAccessToken) loadSocialData();
});

addListener('btn-close-friends-panel', () => {
    document.getElementById('friends-panel').classList.remove('open');
});

addListener('btn-back-friends', () => {
    document.getElementById('friends-panel').classList.remove('open');
    document.getElementById('side-menu').classList.add('open');
});

addListener('btn-statistics', () => {
    openStatisticsPanel();
});

addListener('btn-close-statistics-panel', () => {
    closeStatisticsPanel();
});

addListener('btn-back-statistics', () => {
    backToProfileFromStatistics();
});

addListener('btn-leaderboard', () => {
    openLeaderboardPanel();
});

addListener('btn-close-leaderboard-panel', () => {
    closeLeaderboardPanel();
});

addListener('btn-back-leaderboard', () => {
    backToProfileFromLeaderboard();
});

addListener('btn-open-achievements', () => {
    closeStatisticsPanel();
    closeLeaderboardPanel();
    document.getElementById('achievements-panel').classList.add('open');
    document.getElementById('side-menu').classList.remove('open');
    if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
        window.AchievementsUI.render();
    }
});

addListener('btn-close-achievements-panel', () => {
    document.getElementById('achievements-panel').classList.remove('open');
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }
});

addListener('btn-back-achievements', () => {
    document.getElementById('achievements-panel').classList.remove('open');
    document.getElementById('side-menu').classList.add('open');
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }
});

// add friends toggle
addListener('btn-toggle-search', () => {
    const searchContainer = document.getElementById('friend-search-container');
    searchContainer.classList.toggle('hidden');
});

addListener('btn-submit-search', async () => {
    const q = document.getElementById('input-friend-search').value.trim();
    const container = document.getElementById('friend-search-results');
    if (!q) { container.innerHTML = ''; return; }
    const results = await SocialAPI.searchUsers(q);
    container.innerHTML = '';
    if (!Array.isArray(results) || results.length === 0) {
        container.innerHTML = '<p style="color:#888; font-size:0.85em;">No users found</p>';
        return;
    }

    // build array of users for shwoing
    results.forEach(user => {
        const div = document.createElement('div');
        div.className = 'search-result-item';

        const username = document.createElement('span');
        username.className = 'search-result-username';
        username.textContent = user.username;

        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'btn-blue-outline search-result-add-btn';
        addButton.textContent = 'Add';
        addButton.addEventListener('click', () => {
            SocialAPI.sendFriendRequest(user.username).then(r => alert(r && r.message ? r.message : 'Request sent!'));
        });

        div.append(username, addButton);
        container.appendChild(div);
    });
});

addListener('btn-online', () => {
    console.log("click online button");
    ensureGameSocketUIListeners();
    Auth.playOnline();
})
// challenge
addListener('btn-accept-challenge', () => {
    const modal = document.getElementById('modal-challenge');
    const fromUsername = modal.dataset.from;
    if (fromUsername) SocialSocket.acceptChallenge(fromUsername);
    modal.classList.add('hidden');
});

addListener('btn-decline-challenge', () => {
    const modal = document.getElementById('modal-challenge');
    const fromUsername = modal.dataset.from;
    if (fromUsername) SocialSocket.declineChallenge(fromUsername);
    modal.classList.add('hidden');
});

// social ui init
let _socialUIInitialized = false;
function initSocialUI() {
    if (_socialUIInitialized) return;
    _socialUIInitialized = true;

    loadSocialData();

    SocialSocket.on('incomingChallenge', (fromUsername) => {
        const modal = document.getElementById('modal-challenge');
        document.getElementById('challenge-from-text').innerText = `${fromUsername} wants to challenge you!`;
        modal.dataset.from = fromUsername;
        modal.classList.remove('hidden');
    });

    SocialSocket.on('challengeReady', () => {
        SocketClient.connectEngine();
        ensureGameSocketUIListeners();
        showScreen('waiting');
    });

    SocialSocket.on('challengeDeclined', (byUsername) => {
        alert(`${byUsername} declined your challenge.`);
    });

    SocialSocket.on('challengeCancelled', (byUsername) => {
        document.getElementById('modal-challenge').classList.add('hidden');
        console.log(`Challenge from ${byUsername} was cancelled.`);
    });

    SocialSocket.on('challengeFailed', ({ reason, toUsername }) => {
        alert(reason === 'offline' ? `${toUsername} is offline.` : `Cannot challenge ${toUsername}.`);
    });

    SocialSocket.on('friendOnline', (username) => updateFriendStatus(username, true));
    SocialSocket.on('friendOffline', (username) => updateFriendStatus(username, false));
    SocialSocket.on('friendRequestAccepted', () => loadSocialData());
    SocialSocket.on('achievementUnlocked', (achievementId) => {
        if (!achievementId) return;

        if (!Array.isArray(window.currentAchievements)) {
            window.currentAchievements = [];
        }

        if (!window.currentAchievements.includes(achievementId)) {
            window.currentAchievements.push(achievementId);
        }

        if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
            window.AchievementsUI.render();
        }
    });
}

function getFriendAvatarColor(username) {
    if (typeof Auth !== 'undefined' && typeof Auth.stringToColor === 'function') {
        return Auth.stringToColor(username);
    }

    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }

    const color = (hash & 0x00FFFFFF).toString(16).toUpperCase();
    return `#${'000000'.substring(0, 6 - color.length)}${color}`;
}

function updateFriendStatus(username, isOnline) {
    const el = document.querySelector(`#friends-list-container [data-username="${username}"]`);
    if (!el) return;

    el.classList.toggle('is-online', isOnline);
    el.classList.toggle('is-offline', !isOnline);

    const dot = el.querySelector('.status-dot');
    if (dot) {
        dot.classList.toggle('online', isOnline);
        dot.classList.toggle('offline', !isOnline);
    }

    const statusLabel = el.querySelector('.friend-status-label');
    if (statusLabel) {
        statusLabel.textContent = isOnline ? 'Online' : 'Offline';
    }

    const btn = el.querySelector('.btn-challenge');
    if (btn) btn.disabled = !isOnline;
}

async function loadSocialData() {
    await Promise.all([loadFriends(), loadPendingRequests()]);
}

async function loadFriends() {
    const friends = await SocialAPI.getFriends();
    const container = document.getElementById('friends-list-container');
    if (!container) return;
    container.innerHTML = '';
    if (!Array.isArray(friends) || friends.length === 0) {
        container.innerHTML = '<li style="color:#888; font-size:0.85em;">No friends yet</li>';
        return;
    }
    friends.forEach(friend => {
        const li = document.createElement('li');
        li.dataset.username = friend.username;
        li.className = `friend-card ${friend.online ? 'is-online' : 'is-offline'}`;

        const statusClass = friend.online ? 'online' : 'offline';
        const avatarInitial = friend.username.charAt(0).toUpperCase();
        const avatarColor = getFriendAvatarColor(friend.username);

        li.innerHTML = `
            <button type="button" class="friend-card-summary" aria-expanded="false">
                <span class="friend-card-avatar" style="background-color: ${avatarColor};">${avatarInitial}</span>
                <span class="friend-card-meta">
                    <span class="friend-card-username"><span class="friend-card-name-text">${friend.username}</span></span>
                    <span class="friend-card-status">
                        <span class="status-dot ${statusClass}"></span>
                        <span class="friend-status-label">${friend.online ? 'Online' : 'Offline'}</span>
                    </span>
                </span>
                <span class="friend-card-chevron" aria-hidden="true">▾</span>
            </button>
            <div class="friend-card-actions" aria-hidden="true">
                <div class="friend-card-actions-inner">
                    <button type="button" class="btn-green-chat">Chat</button>
                    <button type="button" class="btn-challenge btn-blue-outline">Challenge</button>
                    <button type="button" class="btn-red-outline">Remove</button>
                </div>
            </div>
        `;

        const summaryBtn = li.querySelector('.friend-card-summary');
        const chatBtn = li.querySelector('.btn-green-chat');
        const challengeBtn = li.querySelector('.btn-challenge');
        const removeBtn = li.querySelector('.btn-red-outline');
        const actionsPanel = li.querySelector('.friend-card-actions');
        const usernameLabel = li.querySelector('.friend-card-username');
        const friendTitleBadge = createTitleBadge(friend.equippedTitleId, 'title-badge--friend');
        if (usernameLabel && friendTitleBadge) usernameLabel.appendChild(friendTitleBadge);

        if (NotificationFunction.waitingNotificationFrom(friend.username)) {
            console.log("il y a une notification en attente de ", friend.username);
            chatBtn.classList.add("has-notification");
            li.classList.add('has-unread-message');
        }

        if (challengeBtn) {
            challengeBtn.disabled = !friend.online;
        }

        if (summaryBtn) {
            summaryBtn.addEventListener('click', () => {
                const willExpand = !li.classList.contains('is-expanded');
                const expandedCard = container.querySelector('li.friend-card.is-expanded');

                if (expandedCard && expandedCard !== li) {
                    expandedCard.classList.remove('is-expanded');

                    const expandedSummary = expandedCard.querySelector('.friend-card-summary');
                    const expandedActions = expandedCard.querySelector('.friend-card-actions');
                    if (expandedSummary) expandedSummary.setAttribute('aria-expanded', 'false');
                    if (expandedActions) expandedActions.setAttribute('aria-hidden', 'true');
                }

                li.classList.toggle('is-expanded', willExpand);
                summaryBtn.setAttribute('aria-expanded', willExpand ? 'true' : 'false');
                if (actionsPanel) {
                    actionsPanel.setAttribute('aria-hidden', willExpand ? 'false' : 'true');
                }
            });
        }

        if (chatBtn) {
            chatBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // auto-dismiss panels so the hub has a clear view
                document.getElementById('friends-panel').classList.remove('open');
                document.getElementById('side-menu').classList.remove('open');
                ChatHub.openFriendTab(friend.username, friend.playerId);
                // clear unread badge (notification logic preserved)
                if (NotificationFunction.waitingNotificationFrom(friend.username)) {
                    NotificationFunction.readNotificationFrom(friend.username);
                    chatBtn.classList.remove("has-notification");
                    li.classList.remove('has-unread-message');
                }
            });
        }

        if (challengeBtn) {
            challengeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                SocialSocket.sendChallenge(friend.username);
            });
        }

        if (removeBtn) {
            removeBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                await removeFriendUI(friend.playerId);
            });
        }

        container.appendChild(li);
    });
}

async function loadPendingRequests() {
    const requests = await SocialAPI.getPendingRequests();
    const container = document.getElementById('pending-requests-container');
    const section = document.getElementById('pending-requests-section');


    if (!container || !section) return;
    container.innerHTML = '';

    const hasRequests = Array.isArray(requests) && requests.length > 0;
    section.style.display = hasRequests ? 'block' : 'none';
    if (!hasRequests) return;

    requests.forEach(req => {
        const li = document.createElement('li');
        li.className = 'pending-request-item';

        const username = document.createElement('span');
        username.className = 'pending-request-user';
        username.textContent = req.fromUsername;

        const actions = document.createElement('div');
        actions.className = 'pending-request-actions';

        const acceptButton = document.createElement('button');
        acceptButton.className = 'btn-blue-outline';
        acceptButton.type = 'button';
        acceptButton.textContent = 'Accept';
        acceptButton.addEventListener('click', () => {
            SocialAPI.acceptFriendRequest(req.fromPlayerId).then(loadSocialData);
        });

        const rejectButton = document.createElement('button');
        rejectButton.className = 'btn-red-outline';
        rejectButton.type = 'button';
        rejectButton.textContent = 'Reject';
        rejectButton.addEventListener('click', () => {
            SocialAPI.declineFriendRequest(req.fromPlayerId).then(loadSocialData);
        });

        actions.append(acceptButton, rejectButton);
        li.append(username, actions);
        container.appendChild(li);
    });
}

async function removeFriendUI(friendPlayerId) {
    await SocialAPI.removeFriend(friendPlayerId);
    loadFriends();
}
