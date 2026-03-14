//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");

// Select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen')
};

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
addListener('btn-burger-menu', () => {
    document.getElementById('side-menu').classList.add('open');
});

addListener('btn-close-side-menu', () => {
    document.getElementById('side-menu').classList.remove('open');
});

// friends panel
addListener('btn-open-friends', () => {
    document.getElementById('friends-panel').classList.add('open');
    document.getElementById('side-menu').classList.remove('open');
    if (window.currentAccessToken) loadSocialData();
});

addListener('btn-close-friends-panel', () => {
    document.getElementById('friends-panel').classList.remove('open');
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

    SocialSocket.on('incomingChallenge', (fromUsername) => {
        const modal = document.getElementById('modal-challenge');
        document.getElementById('challenge-from-text').innerText = `${fromUsername} wants to challenge you!`;
        modal.dataset.from = fromUsername;
        modal.classList.remove('hidden');
    });

    SocialSocket.on('challengeReady', () => {
        showScreen('waiting');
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

function updateFriendStatus(username, isOnline) {
    const el = document.querySelector(`#friends-list-container [data-username="${username}"]`);
    if (!el) return;
    const dot = el.querySelector('.status-dot');
    if (dot) { dot.classList.toggle('online', isOnline); dot.classList.toggle('offline', !isOnline); }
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
        const statusClass = friend.online ? 'online' : 'offline';
        li.innerHTML = `<span style="flex-grow: 1; font-weight: bold;">${friend.username}</span> <span class="status-dot ${statusClass}" style="margin-right: 15px;"></span> <button class="btn-challenge btn-blue-outline" ${friend.online ? '' : 'disabled'} onclick="SocialSocket.sendChallenge('${friend.username}')">Challenge</button> <button class="btn-red-outline" style="margin-left: 5px;" onclick="removeFriendUI(${friend.playerId})">Remove</button>`;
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
        li.innerHTML = `<span style="flex-grow: 1; font-weight: bold;">${req.fromUsername}</span> <button class="btn-blue-outline" onclick="SocialAPI.acceptFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Accept</button> <button class="btn-red-outline" style="margin-left: 5px;" onclick="SocialAPI.declineFriendRequest(${req.fromPlayerId}).then(loadSocialData)">Reject</button>`;
        container.appendChild(li);
    });
}

async function removeFriendUI(friendPlayerId) {
    await SocialAPI.removeFriend(friendPlayerId);
    loadFriends();
}
