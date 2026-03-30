//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");

// Select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen')
};

const chatElements = {
    popup: document.getElementById('chat-popup'),
    messages: document.getElementById('chat-messages'),
    form: document.getElementById('chat-form'),
    input: document.getElementById('chat-input'),
    openBtn: document.getElementById('btn-chat'),
    closeBtn: document.getElementById('btn-close-chat')
};

let chatListenersReady = false;



function normalizeChatPayload(payload) {
    if (!payload) return null;
    if (typeof payload === 'string') {
        return {
            userName: 'Unknown',
            message: payload,
            createdAt: new Date()
        };
    }
    return {
        userName: payload.userName || payload.username || payload.user || 'Unknown',
        message: payload.message || payload.text || '',
        createdAt: payload.createdAt || payload.timestamp || new Date()
    };
}

function formatChatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderChatMessage(raw) {
    const msg = normalizeChatPayload(raw);
    if (!msg || !msg.message) return;

    if (!chatElements.messages) return;

    const messageNode = document.createElement('div');
    messageNode.className = 'chat-message';

    if (msg.userName === 'System') {
        messageNode.classList.add('system');
    } else if (msg.userName === window.currentUser) {
        messageNode.classList.add('mine');
    }

    const authorEl = document.createElement('span');
    authorEl.className = 'chat-author';
    authorEl.textContent = msg.userName;

    const textEl = document.createElement('span');
    textEl.className = 'chat-text';
    textEl.textContent = msg.message;

    const timeEl = document.createElement('span');
    timeEl.className = 'chat-time';
    timeEl.textContent = formatChatTime(msg.createdAt);

    messageNode.appendChild(authorEl);
    messageNode.appendChild(textEl);
    messageNode.appendChild(timeEl);

    chatElements.messages.appendChild(messageNode);
    chatElements.messages.scrollTop = chatElements.messages.scrollHeight;
}

function renderChatHistory(rawHistory) {
    if (!chatElements.messages) return;
    const history = Array.isArray(rawHistory) ? rawHistory : [];
    chatElements.messages.innerHTML = '';
    history
        .slice()
        .reverse()
        .forEach(renderChatMessage);
}

let connectedToChat = false;

function ensureChatListeners() {
    if (chatListenersReady) return;
    chatListenersReady = true;

    SocketClient.onConnectGlobalToChat(last300 => {
        connectedToChat = true;
        console.log("Received chat history: ");
        renderChatHistory(last300);
    });

    SocketClient.onNewGlobalChat((newMessage) => {
        connectedToChat = true;
        renderChatMessage(newMessage);
    });

    SocketClient.connectChat();
    SocketClient.requestGlobalChatHistory();
    console.log("connecting to chat");
}

function openChatPopup() {
    if (!chatElements.popup) return;
    chatElements.popup.classList.remove('hidden');
    ensureChatListeners();

    if (chatElements.input) {
        chatElements.input.focus();
    }

    if (chatElements.messages && chatElements.messages.children.length === 0 && !connectedToChat) {
        renderChatMessage({
            userName: 'System',
            message: 'Connexion chat en cours...'
        });
    }
}

function closeChatPopup() {
    if (!chatElements.popup) return;
    console.log("close pop up ");
    chatElements.popup.classList.add('hidden');
}

function handleChatSubmit(event) {
    event.preventDefault();
    if (!chatElements.input || !chatElements.form) return;

    const message = chatElements.input.value.trim();
    if (!message) return;

    if (!window.currentAccessToken) {
        renderChatMessage({ userName: 'System', message: 'Connecte-toi pour envoyer un message.' });
        chatElements.input.value = '';
        return;
    }

    try {
        SocketClient.newGlobalChat(window.currentUser || 'Guest', message);
        chatElements.input.value = '';
    } catch (err) {
        renderChatMessage({ userName: 'System', message: 'chat not available for now.' });
        console.error('CHAT ERROR:', err);
    }
}

if (chatElements.openBtn) {
    chatElements.openBtn.addEventListener('click', openChatPopup);
}

if (chatElements.closeBtn) {
    chatElements.closeBtn.addEventListener('click', closeChatPopup);
}

if (chatElements.form) {
    chatElements.form.addEventListener('submit', handleChatSubmit);
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && chatElements.popup && !chatElements.popup.classList.contains('hidden')) {
        closeChatPopup();
    }
});

function addListener(id, action) {
    const element = document.getElementById(id);
    if (element) {
        element.addEventListener('click', action);
    } else {
        console.error(`ERROR: Button with ID '${id}' not found!`);
    }
}

// Main menu buttons

addListener('btn-local', async () => {
    console.log("Local Game Clicked");
    closeChatPopup();
    const gameState = await API.send('createGame');
    if (gameState) {
        GameRenderer.render(gameState);
        showScreen('game');
    }
});

// addListener('btn-friends', () => {
//     showScreen('friends');
// });

addListener('btn-settings', () => {
    alert("Settings menu opening...");
});

addListener('btn-online', () => {
    closeChatPopup();
    console.log("click online button");
    Auth.playOnline();

    SocketClient.onPlayerDisconnect((result) => {
        GameRenderer.render(result);
    });

    SocketClient.onMoveDone(({ result }) => {

        GameRenderer.render(result);
    });
    SocketClient.onEndTurn((result) => {
        GameRenderer.render(result);
    })
    SocketClient.onUndoDone((result) => {
        GameRenderer.render(result);
    })
})

addListener('btn-cancel-queue', () => {
    SocketClient.cancelMatch();
    showScreen('menu');
});


let currentRoomId = null;

window.addEventListener("roomIdChanged", (e) => {
    console.log("recu un nouveau rid", e.detail.rId);
    currentRoomId = e.detail.rId;
});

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

    if (screens[name]) {
        screens[name].classList.remove('hidden');
    }

    // auto-close side panels during screen transition
    const friendsPanel = document.getElementById('friends-panel');
    if (friendsPanel) friendsPanel.classList.remove('open');
    const sideMenu = document.getElementById('side-menu');
    if (sideMenu) sideMenu.classList.remove('open');
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }
}

function addListener(id, action) {
    const element = document.getElementById(id);
    if (element) {
        element.addEventListener('click', action);
    } else {
        console.error(`ERROR: Button with ID '${id}' not found!`);
    }
}

// go back to main menu logic
addListener('top-logo', () => {
    showScreen('menu');
});

// initialize history state
history.pushState({ page: 'menu' }, '', window.location.href);

window.addEventListener('popstate', (event) => {
    // if auth screen is visible -> hide it
    const authScreen = document.getElementById('auth-screen');
    if (authScreen && authScreen.style.display !== 'none') {
        authScreen.style.display = 'none';
        document.getElementById('game-app').style.display = 'block';
    }

    // route the user back to the main menu
    showScreen('menu');
    // push the state again so the next back button click also stays on page
    history.pushState({ page: 'menu' }, '', window.location.href);
});

// Main menu buttons

addListener('btn-local', async () => {
    console.log("Local Game Clicked");
    const gameState = await API.send('createGame');
    if (gameState) {
        GameRenderer.render(gameState);
        showScreen('game');
    }
});

// addListener('btn-friends', () => {
//     showScreen('friends');
// });

addListener('btn-settings', () => {
    alert("Settings menu opening...");
});

// side menu
addListener('user-profile-pic', () => {
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    document.getElementById('side-menu').classList.add('open');
});

addListener('btn-close-side-menu', () => {
    document.getElementById('side-menu').classList.remove('open');
});

// friends panel
addListener('btn-open-friends', () => {
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    document.getElementById('friends-panel').classList.add('open');
    document.getElementById('side-menu').classList.remove('open');
    if (window.currentAccessToken) loadSocialData();
});

addListener('btn-close-friends-panel', () => {
    document.getElementById('friends-panel').classList.remove('open');
});

addListener('btn-statistics', () => {
    alert("Statistics console coming soon.");
});

addListener('btn-open-achievements', () => {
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
        div.innerHTML = `<span>${user.username}</span> <button class="small-btn" onclick="SocialAPI.sendFriendRequest('${user.username}').then(r => alert(r && r.message ? r.message : 'Request sent!'))">Add</button>`;
        container.appendChild(div);
    });
});

addListener('btn-online', () => {
    console.log("click online button");
    Auth.playOnline();

    SocketClient.onMoveDone(({ result }) => {

        GameRenderer.render(result);
    });
    SocketClient.onEndTurn((result) => {
        GameRenderer.render(result);
    })
    SocketClient.onUndoDone((result) => {
        GameRenderer.render(result);
    })
})


// game buttons

// quit button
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
    showScreen('menu');
});

addListener('btn-cancel-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
});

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
        showScreen('waiting');
        SocketClient.connectEngine();
        SocketClient.onMatchFound(({ gamestate, roomId }) => {
            GameRenderer.render(gamestate, roomId);
            showScreen('game');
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
                    <span class="friend-card-username">${friend.username}</span>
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

        if (NotificationFunction.waitingNotificationFrom(friend.username)) {
            console.log("il y a une notification en attente de ",friend.username);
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
                openPrivateChat(friend.username, friend.playerId);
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
  
    section.classList.remove('hidden');
    requests.forEach(req => {
        const li = document.createElement('li');
        li.innerHTML = `<span style="flex-grow: 1; font-weight: bold;">${req.fromUsername}</span> <button class="btn-blue-outline" onclick="SocialAPI.acceptFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Accept</button> <button class="btn-red-outline" style="margin-left: 5px;" onclick="SocialAPI.declineFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Reject</button>`;
        container.appendChild(li);
    });
}

async function removeFriendUI(friendPlayerId) {
    await SocialAPI.removeFriend(friendPlayerId);
    loadFriends();
}

let privateChatInitialized = false;
function initPrivateChatUI() {
    SocketClient.connectChat();

    if (privateChatInitialized) return;
    privateChatInitialized = true;

    const modal = document.getElementById('privateChat-popup');
    const popup = modal ? modal.querySelector('private-chat-popup') : null;
    if (!modal || !popup) return;

    popup.addEventListener('private-chat-close', () => {
        modal.classList.add('hidden');
        SocketClient.disconnectFromChat();
    });

    popup.addEventListener('private-chat-send', (event) => {
        const detail = event.detail || {};
        const toUsername = detail.toUsername;
        const message = detail.message;
        if (toUsername && message) {
            SocketClient.newPrivateMessage(window.currentUser, toUsername, message);
        }
    });

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.classList.add('hidden');
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
            modal.classList.add('hidden');
        }
    });
}

function openPrivateChat(toUsername, toPlayerId) {
    initPrivateChatUI();
    const modal = document.getElementById('privateChat-popup');
    const popup = modal ? modal.querySelector('private-chat-popup') : null;
    if (!modal || !popup || typeof popup.open !== 'function') return;

    popup.open({
        toUsername,
        toPlayerId,
        currentUser: window.currentUser || 'You',
        messageHistory: []
    });
    modal.classList.remove('hidden');

    SocketClient.onConnectToPrivateChat((messageHistory) => {
        popup.open({
            toUsername,
            toPlayerId,
            currentUser: window.currentUser || 'You',
            messageHistory: messageHistory || []
        });
    });

    SocketClient.connectPrivateChat(window.currentUser, toUsername);
}

initPrivateChatUI();
