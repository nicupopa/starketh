console.log("Social UI module loaded");

function isNativeSocialLayout() {
    return Boolean(document.body && document.body.classList.contains('is-native'));
}

function openAddFriendPanel() {
    const friendsPanel = document.getElementById('friends-panel');
    const searchContainer = document.getElementById('friend-search-container');
    if (!searchContainer) return;

    searchContainer.classList.remove('hidden');
    searchContainer.setAttribute('aria-hidden', 'false');

    if (friendsPanel && isNativeSocialLayout()) {
        showNativeFriendsSearch();
    }
}

function closeAddFriendPanel() {
    const friendsPanel = document.getElementById('friends-panel');
    const searchContainer = document.getElementById('friend-search-container');

    if (friendsPanel) {
        friendsPanel.classList.remove('add-friend-open');
    }

    if (searchContainer) {
        searchContainer.classList.add('hidden');
        searchContainer.setAttribute('aria-hidden', 'true');
    }
}

function showNativeFriendsSearch() {
    if (!isNativeSocialLayout()) return;

    const friendsPanel = document.getElementById('friends-panel');
    const searchContainer = document.getElementById('friend-search-container');

    if (friendsPanel) {
        friendsPanel.classList.remove('add-friend-open');
    }

    if (searchContainer) {
        searchContainer.classList.remove('hidden');
        searchContainer.setAttribute('aria-hidden', 'false');
    }
}

function bindSocialPanelControls() {
    addListener('btn-open-friends', function () {
        const achievementsPanel = document.getElementById('achievements-panel');
        if (achievementsPanel) achievementsPanel.classList.remove('open');
        if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
        if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
        closeAddFriendPanel();
        document.getElementById('friends-panel').classList.add('open');
        document.getElementById('side-menu').classList.remove('open');
        showNativeFriendsSearch();
        if (window.currentAccessToken) loadSocialData();
    });

    addListener('btn-close-friends-panel', function () {
        closeAddFriendPanel();
        document.getElementById('friends-panel').classList.remove('open');
    });

    addListener('btn-back-friends', function () {
        closeAddFriendPanel();
        document.getElementById('friends-panel').classList.remove('open');
        document.getElementById('side-menu').classList.add('open');
    });

    addListener('btn-toggle-search', function () {
        const searchContainer = document.getElementById('friend-search-container');
        if (!searchContainer) return;
        if (isNativeSocialLayout()) {
            showNativeFriendsSearch();
            return;
        }

        searchContainer.classList.toggle('hidden');
        searchContainer.setAttribute('aria-hidden', searchContainer.classList.contains('hidden') ? 'true' : 'false');
    });

    addListener('btn-back-add-friend', function () {
        closeAddFriendPanel();
    });

    addListener('btn-submit-search', async function () {
        const q = document.getElementById('input-friend-search').value.trim();
        const container = document.getElementById('friend-search-results');
        if (!q) { container.innerHTML = ''; return; }
        const results = await SocialAPI.searchUsers(q);
        container.innerHTML = '';
        if (!Array.isArray(results) || results.length === 0) {
            container.innerHTML = '<p style="color:#888; font-size:0.85em;">No users found</p>';
            return;
        }

        results.forEach(function (user) {
            const div = document.createElement('div');
            div.className = 'search-result-item';
            div.innerHTML = `<span>${user.username}</span> <button class="small-btn" onclick="SocialAPI.sendFriendRequest('${user.username}').then(r => alert(r && r.message ? r.message : 'Request sent!'))">Add</button>`;
            container.appendChild(div);
        });
    });

    addListener('btn-accept-challenge', function () {
        const modal = document.getElementById('modal-challenge');
        const fromUsername = modal.dataset.from;
        if (fromUsername) SocialSocket.acceptChallenge(fromUsername);
        modal.classList.add('hidden');
    });

    addListener('btn-decline-challenge', function () {
        const modal = document.getElementById('modal-challenge');
        const fromUsername = modal.dataset.from;
        if (fromUsername) SocialSocket.declineChallenge(fromUsername);
        modal.classList.add('hidden');
    });
}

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
                <span class="friend-card-chevron" aria-hidden="true">&#9662;</span>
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
                if (window.ChatHub && typeof window.ChatHub.openFriendTab === 'function') {
                    window.ChatHub.openFriendTab(friend.username, friend.playerId);
                }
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

    if (!Array.isArray(requests) || requests.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    requests.forEach(req => {
        const li = document.createElement('li');
        li.className = 'pending-request-item';
        li.innerHTML = `<span class="pending-request-user">${req.fromUsername}</span><span class="pending-request-actions"><button class="btn-blue-outline" onclick="SocialAPI.acceptFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Accept</button><button class="btn-red-outline" onclick="SocialAPI.declineFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Reject</button></span>`;
        container.appendChild(li);
    });
}

async function removeFriendUI(friendPlayerId) {
    await SocialAPI.removeFriend(friendPlayerId);
    loadFriends();
}

window.SocialUI = {
    init: initSocialUI,
    bind: bindSocialPanelControls,
    load: loadSocialData,
    loadFriends: loadFriends,
    loadPendingRequests: loadPendingRequests,
    updateFriendStatus: updateFriendStatus,
    openAddFriendPanel: openAddFriendPanel,
    closeAddFriendPanel: closeAddFriendPanel,
    showNativeFriendsSearch: showNativeFriendsSearch
};
window.initSocialUI = initSocialUI;
window.loadSocialData = loadSocialData;
window.loadFriends = loadFriends;
window.loadPendingRequests = loadPendingRequests;
window.updateFriendStatus = updateFriendStatus;
window.removeFriendUI = removeFriendUI;
window.openAddFriendPanel = openAddFriendPanel;
window.closeAddFriendPanel = closeAddFriendPanel;
window.showNativeFriendsSearch = showNativeFriendsSearch;
bindSocialPanelControls();
