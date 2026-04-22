let chatListenersReady = false;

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
        if (!this.hub || !this.tabBar || !this.panes) {
            console.error('CHAT ERROR: Chat Hub DOM is missing.');
            return;
        }
        this.isOpen = true;
        this.hub.classList.remove('hidden');
        this.hub.classList.add('open');
        this.switchTab(tabName || this.activeTab);
        this.ensureSocketListeners();
        this.ensureScrollSupport();
        if (this.input) this.input.focus();
    },

    close() {
        this.isOpen = false;
        if (this.hub) {
            this.hub.classList.add('hidden');
            this.hub.classList.remove('open');
        }
        this.setKeyboardMode(false);
    },

    setKeyboardMode(active) {
        if (!document.body) return;
        document.body.classList.toggle('chat-keyboard-open', Boolean(active && this.isOpen));
    },

    // tab management
    switchTab(name) {
        if (!this.tabBar || !this.panes) return;
        this.activeTab = name;
        this.tabBar.querySelectorAll('.chat-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === name);
        });
        this.panes.querySelectorAll('.chat-pane').forEach(pane => {
            pane.classList.toggle('active', pane.dataset.pane === name);
        });
    },

    bindControls() {
        const chatFab = document.getElementById('btn-chat');
        if (chatFab && chatFab.dataset.chatHubBound !== 'true') {
            chatFab.addEventListener('click', () => this.toggle());
            chatFab.dataset.chatHubBound = 'true';
        }

        const closeButton = document.getElementById('btn-close-chat-hub');
        if (closeButton && closeButton.dataset.chatHubBound !== 'true') {
            closeButton.addEventListener('click', () => this.close());
            closeButton.dataset.chatHubBound = 'true';
        }

        const chatInput = document.getElementById('chat-hub-input');
        if (chatInput && chatInput.dataset.chatKeyboardBound !== 'true') {
            chatInput.addEventListener('focus', () => this.setKeyboardMode(true));
            chatInput.addEventListener('blur', () => this.setKeyboardMode(false));
            chatInput.dataset.chatKeyboardBound = 'true';
        }

        const globalTab = document.querySelector('.chat-tab[data-tab="global"]');
        if (globalTab && globalTab.dataset.chatHubBound !== 'true') {
            globalTab.addEventListener('click', () => this.switchTab('global'));
            globalTab.dataset.chatHubBound = 'true';
        }

        const chatForm = document.getElementById('chat-hub-form');
        if (chatForm && chatForm.dataset.chatHubBound !== 'true') {
            chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
            chatForm.dataset.chatHubBound = 'true';
        }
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
        btn.innerHTML = `${username} <span class="chat-tab-close" title="Close">&times;</span>`;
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

// Escape closes hub
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ChatHub.isOpen) ChatHub.close();
    if (e.key === 'Escape') closeSettingsPanel();
    if (e.key === 'Escape') closeStatisticsPanel();
    if (e.key === 'Escape') closeLeaderboardPanel();
});

window.ChatHub = ChatHub;
ChatHub.bindControls();
