let chatListenersReady = false;

const ChatHub = {
    isOpen: false,
    activeTab: 'global',
    friendTabs: [],
    MAX_FRIEND_TABS: 3,
    closeTransitionTimer: null,
    scrollSupportReady: false,
    mobileFriendCache: [],
    mobileFriendsLoading: false,
    mobileOutsideClickBound: false,
    mobileTabPendingRemoval: null,

    // helpers
    get hub() { return document.getElementById('chat-hub'); },
    get tabBar() { return document.getElementById('chat-hub-tabs'); },
    get panes() { return document.getElementById('chat-hub-panes'); },
    get input() { return document.getElementById('chat-hub-input'); },
    get mobileGlobalTab() { return document.getElementById('mobile-chat-global-tab'); },
    get mobileAddFriendButton() { return document.getElementById('mobile-chat-add-friend'); },
    get mobileFriendTabs() { return document.getElementById('mobile-chat-friend-tabs'); },
    get mobileFriendPopup() { return document.getElementById('mobile-chat-friend-popup'); },
    get mobileFriendList() { return document.getElementById('mobile-chat-friend-list'); },

    // open / close
    toggle() { this.isOpen ? this.close() : this.open(); },

    open(tabName) {
        if (!this.hub || !this.tabBar || !this.panes) {
            console.error('CHAT ERROR: Chat Hub DOM is missing.');
            return;
        }
        this.closeNativePanelsBehindChat();
        if (this.closeTransitionTimer) {
            window.clearTimeout(this.closeTransitionTimer);
            this.closeTransitionTimer = null;
        }
        this.isOpen = true;
        this.hub.classList.remove('hidden');
        this.hub.classList.remove('closing');
        if (this.isIosNativeLayout()) {
            requestAnimationFrame(() => {
                if (!this.hub) return;
                this.hub.classList.add('open');
            });
        } else {
            this.hub.classList.add('open');
        }
        this.switchTab(tabName || this.activeTab);
        this.ensureSocketListeners();
        this.ensureScrollSupport();
        this.closeMobileFriendPopup();
        if (this.input && !this.isNativeLayout()) this.input.focus();
    },

    close() {
        this.isOpen = false;
        if (this.hub) {
            if (this.closeTransitionTimer) {
                window.clearTimeout(this.closeTransitionTimer);
                this.closeTransitionTimer = null;
            }

            if (this.isIosNativeLayout()) {
                this.hub.classList.remove('open');
                this.hub.classList.add('closing');
                this.closeTransitionTimer = window.setTimeout(() => {
                    if (!this.hub) return;
                    this.hub.classList.add('hidden');
                    this.hub.classList.remove('closing');
                    this.closeTransitionTimer = null;
                }, 320);
            } else {
                this.hub.classList.add('hidden');
                this.hub.classList.remove('open');
            }
        }
        this.clearMobileTabRemovalState();
        this.closeMobileFriendPopup();
        this.setKeyboardMode(false);
    },

    setKeyboardMode(active) {
        if (!document.body) return;
        document.body.classList.toggle('chat-keyboard-open', Boolean(active && this.isOpen));
    },

    isNativeLayout() {
        return Boolean(document.body && document.body.classList.contains('is-native'));
    },

    isIosNativeLayout() {
        return Boolean(
            document.body &&
            document.body.classList.contains('is-native') &&
            document.body.classList.contains('is-ios')
        );
    },

    closeNativePanelsBehindChat() {
        if (!this.isNativeLayout()) return;

        [
            'side-menu',
            'friends-panel',
            'statistics-panel',
            'leaderboard-panel',
            'achievements-panel'
        ].forEach(panelId => {
            const panel = document.getElementById(panelId);
            if (!panel) return;
            panel.classList.remove('open');
            panel.classList.remove('add-friend-open');
        });
    },

    // tab management
    switchTab(name) {
        if (!this.tabBar || !this.panes) return;
        if (this.mobileTabPendingRemoval && this.mobileTabPendingRemoval !== name) {
            this.clearMobileTabRemovalState();
        }
        this.activeTab = name;
        this.tabBar.querySelectorAll('.chat-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === name);
        });
        this.panes.querySelectorAll('.chat-pane').forEach(pane => {
            pane.classList.toggle('active', pane.dataset.pane === name);
        });
        this.syncMobileHeader();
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

        this.bindMobileControls();
    },

    bindMobileControls() {
        const mobileGlobalTab = this.mobileGlobalTab;
        if (mobileGlobalTab && mobileGlobalTab.dataset.chatHubBound !== 'true') {
            mobileGlobalTab.addEventListener('click', () => {
                this.clearMobileTabRemovalState();
                this.switchTab('global');
                this.closeMobileFriendPopup();
            });
            mobileGlobalTab.dataset.chatHubBound = 'true';
        }

        const mobileAddFriendButton = this.mobileAddFriendButton;
        if (mobileAddFriendButton && mobileAddFriendButton.dataset.chatHubBound !== 'true') {
            mobileAddFriendButton.addEventListener('click', (event) => {
                event.stopPropagation();
                this.toggleMobileFriendPopup();
            });
            mobileAddFriendButton.dataset.chatHubBound = 'true';
        }

        if (!this.mobileOutsideClickBound) {
            document.addEventListener('click', (event) => {
                if (!this.isOpen || !this.isNativeLayout()) return;
                const popup = this.mobileFriendPopup;
                if (!popup || popup.classList.contains('hidden')) return;
                if (event.target.closest('#mobile-chat-friend-popup')) return;
                if (event.target.closest('#mobile-chat-add-friend')) return;
                this.closeMobileFriendPopup();
            });
            this.mobileOutsideClickBound = true;
        }
    },

    syncMobileHeader() {
        if (!this.isNativeLayout()) return;

        const globalTab = this.mobileGlobalTab;
        if (globalTab) {
            globalTab.classList.toggle('active', this.activeTab === 'global');
            globalTab.setAttribute('aria-pressed', this.activeTab === 'global' ? 'true' : 'false');
        }

        const mobileTabs = this.mobileFriendTabs;
        if (!mobileTabs) return;

        mobileTabs.innerHTML = '';
        this.friendTabs.forEach(username => {
            const tab = document.createElement('button');
            tab.type = 'button';
            tab.className = 'mobile-chat-friend-tab';
            tab.dataset.tab = username;
            tab.classList.toggle('pending-removal', this.mobileTabPendingRemoval === username);
            tab.classList.toggle('active', this.activeTab === username);
            tab.setAttribute('aria-pressed', this.activeTab === username ? 'true' : 'false');
            tab.setAttribute('aria-label', this.mobileTabPendingRemoval === username ? `Remove chat with ${username}` : `Open chat with ${username}`);

            const label = document.createElement('span');
            label.className = 'mobile-chat-friend-tab-label';
            label.textContent = username;

            const removeBadge = document.createElement('span');
            removeBadge.className = 'mobile-chat-friend-tab-remove';
            removeBadge.textContent = 'X';
            removeBadge.setAttribute('aria-hidden', 'true');

            tab.appendChild(label);
            tab.appendChild(removeBadge);
            tab.addEventListener('click', () => {
                if (this.mobileTabPendingRemoval === username) {
                    this.destroyTab(username);
                    return;
                }

                if (this.activeTab === username) {
                    this.armMobileTabRemoval(username);
                    return;
                }

                this.clearMobileTabRemovalState();
                this.switchTab(username);
                this.closeMobileFriendPopup();
            });
            mobileTabs.appendChild(tab);
        });
    },

    armMobileTabRemoval(username) {
        if (!this.isNativeLayout()) return;
        this.mobileTabPendingRemoval = username;
        this.syncMobileHeader();
    },

    clearMobileTabRemovalState() {
        if (!this.mobileTabPendingRemoval) return;
        this.mobileTabPendingRemoval = null;
        if (this.isNativeLayout()) this.syncMobileHeader();
    },

    toggleMobileFriendPopup() {
        if (!this.isNativeLayout()) return;

        const popup = this.mobileFriendPopup;
        if (!popup) return;

        if (popup.classList.contains('hidden')) {
            this.openMobileFriendPopup();
        } else {
            this.closeMobileFriendPopup();
        }
    },

    async openMobileFriendPopup() {
        if (!this.isNativeLayout()) return;

        const popup = this.mobileFriendPopup;
        if (!popup) return;

        popup.classList.remove('hidden');
        popup.setAttribute('aria-hidden', 'false');
        await this.loadMobileFriends();
    },

    closeMobileFriendPopup() {
        const popup = this.mobileFriendPopup;
        if (!popup) return;

        popup.classList.add('hidden');
        popup.setAttribute('aria-hidden', 'true');
    },

    async loadMobileFriends() {
        const list = this.mobileFriendList;
        if (!list) return [];

        if (!window.currentAccessToken) {
            this.mobileFriendCache = [];
            this.renderMobileFriendList([], 'Log in to chat with friends.');
            return [];
        }

        if (typeof SocialAPI === 'undefined' || typeof SocialAPI.getFriends !== 'function') {
            this.mobileFriendCache = [];
            this.renderMobileFriendList([], 'Friends are unavailable.');
            return [];
        }

        if (this.mobileFriendsLoading) {
            return this.mobileFriendCache;
        }

        this.mobileFriendsLoading = true;
        this.renderMobileFriendList([], 'Loading friends...');

        try {
            const friends = await SocialAPI.getFriends();
            this.mobileFriendCache = Array.isArray(friends) ? friends : [];
            this.renderMobileFriendList(this.mobileFriendCache);
            return this.mobileFriendCache;
        } catch (error) {
            console.error('CHAT ERROR: Could not load friends for mobile chat.', error);
            this.mobileFriendCache = [];
            this.renderMobileFriendList([], 'Could not load friends.');
            return [];
        } finally {
            this.mobileFriendsLoading = false;
        }
    },

    renderMobileFriendList(friends, message) {
        const list = this.mobileFriendList;
        if (!list) return;

        list.innerHTML = '';

        if (message) {
            const empty = document.createElement('div');
            empty.className = 'mobile-chat-friend-empty';
            empty.textContent = message;
            list.appendChild(empty);
            return;
        }

        const friendList = Array.isArray(friends) ? friends : this.mobileFriendCache;
        if (!friendList.length) {
            const empty = document.createElement('div');
            empty.className = 'mobile-chat-friend-empty';
            empty.textContent = 'No friends yet';
            list.appendChild(empty);
            return;
        }

        friendList.forEach(friend => {
            if (!friend || !friend.username) return;

            const option = document.createElement('button');
            option.type = 'button';
            option.className = 'mobile-chat-friend-option';
            option.dataset.username = friend.username;

            const name = document.createElement('span');
            name.className = 'mobile-chat-friend-name';
            name.textContent = friend.username;

            const status = document.createElement('span');
            status.className = `mobile-chat-friend-status ${friend.online ? 'online' : 'offline'}`;
            status.textContent = friend.online ? 'Online' : 'Offline';

            option.appendChild(name);
            option.appendChild(status);
            option.addEventListener('click', () => {
                this.openFriendTab(friend.username, friend.playerId);
                this.closeMobileFriendPopup();
            });

            list.appendChild(option);
        });
    },

    openFriendTab(username, playerId) {
        this.clearMobileTabRemovalState();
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
        if (this.mobileTabPendingRemoval === username) {
            this.mobileTabPendingRemoval = null;
        }
        if (this.activeTab === username) this.switchTab('global');
        this.syncMobileHeader();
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
