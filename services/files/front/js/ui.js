console.log("UI module loaded");

const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen'),
    abandonment: document.getElementById('abandonment-screen'),
    settings: document.getElementById('settings-screen')
};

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

function showScreen(name) {
    Object.keys(screens).forEach(function (key) {
        const screen = screens[key];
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

    const friendsPanel = document.getElementById('friends-panel');
    if (friendsPanel) friendsPanel.classList.remove('open');
    const sideMenu = document.getElementById('side-menu');
    if (sideMenu) sideMenu.classList.remove('open');
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');

    if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
    if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }

    if (typeof syncEmoteTrayState === 'function') {
        syncEmoteTrayState();
    }
}

function openQuitModal() {
    console.log("Quit clicked - opening modal");
    const modal = document.getElementById('modal-quit');
    if (modal) {
        modal.classList.remove('hidden');
    } else {
        console.error("ERROR: modal-quit not found in HTML");
    }
}

function confirmQuit() {
    const modal = document.getElementById('modal-quit');
    if (modal) modal.classList.add('hidden');

    const onlineRoomId = window.EmoteUI && typeof window.EmoteUI.getCurrentRoomId === 'function'
        ? window.EmoteUI.getCurrentRoomId()
        : (typeof GameRenderer !== 'undefined' ? GameRenderer.roomId : null);

    if (onlineRoomId && window.SocketClient) {
        SocketClient.quitOnlineMatch(onlineRoomId);
    }

    if (typeof clearOnlineMatchContext === 'function') {
        clearOnlineMatchContext();
    }

    if (typeof clearLocalAiContext === 'function') {
        clearLocalAiContext(true);
    }

    showScreen('menu');
}

function cancelQuit() {
    const modal = document.getElementById('modal-quit');
    if (modal) modal.classList.add('hidden');
}

async function startLocalGame() {
    console.log("Local Game Clicked");
    if (typeof clearLocalAiContext === 'function') {
        clearLocalAiContext(false);
    }

    const gameState = await API.send('createGame');
    if (gameState) {
        if (typeof clearOnlineMatchContext === 'function') {
            clearOnlineMatchContext();
        }
        GameRenderer.render(gameState);
        showScreen('game');
    }
}

async function startLocalAiGame() {
    if (typeof window.startLocalAiMatch !== 'function') {
        console.error('[LOCAL AI] startLocalAiMatch is not available.');
        return;
    }

    await window.startLocalAiMatch();
}

function bindNavigation() {
    addListener('btn-local', startLocalGame);
    addListener('btn-local-ai', startLocalAiGame);

    addListener('btn-cancel-queue', function () {
        SocketClient.cancelMatch();
        if (typeof clearOnlineMatchContext === 'function') {
            clearOnlineMatchContext();
        }
        if (typeof clearLocalAiContext === 'function') {
            clearLocalAiContext(true);
        }
        showScreen('menu');
    });

    addListener('btn-abandonment-ok', function () {
        showScreen('menu');
    });

    addListener('btn-quit', openQuitModal);
    addListener('btn-confirm-quit', confirmQuit);
    addListener('btn-cancel-quit', cancelQuit);

    addListener('top-logo', function () {
        const gameWindow = document.getElementById('game-window');
        if (gameWindow && !gameWindow.classList.contains('hidden')) {
            return;
        }

        showScreen('menu');
    });

    addListener('btn-settings', toggleSettingsPanel);

    addListener('btn-close-settings-panel', closeSettingsPanel);

    addListener('user-profile-pic', function () {
        if (window.ChatHub && typeof window.ChatHub.close === 'function') {
            window.ChatHub.close();
        }
        const achievementsPanel = document.getElementById('achievements-panel');
        if (achievementsPanel) achievementsPanel.classList.remove('open');
        if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
        if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
        document.getElementById('side-menu').classList.add('open');
    });

    addListener('btn-close-side-menu', function () {
        document.getElementById('side-menu').classList.remove('open');
    });

    addListener('btn-statistics', function () {
        if (typeof openStatisticsPanel === 'function') openStatisticsPanel();
    });

    addListener('btn-close-statistics-panel', function () {
        if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
    });

    addListener('btn-back-statistics', function () {
        if (typeof backToProfileFromStatistics === 'function') backToProfileFromStatistics();
    });

    addListener('btn-leaderboard', function () {
        if (typeof openLeaderboardPanel === 'function') openLeaderboardPanel();
    });

    addListener('btn-close-leaderboard-panel', function () {
        if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
    });

    addListener('btn-back-leaderboard', function () {
        if (typeof backToProfileFromLeaderboard === 'function') backToProfileFromLeaderboard();
    });

    addListener('btn-open-achievements', function () {
        if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
        if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
        document.getElementById('achievements-panel').classList.add('open');
        document.getElementById('side-menu').classList.remove('open');
        if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
            window.AchievementsUI.render();
        }
    });

    addListener('btn-close-achievements-panel', function () {
        document.getElementById('achievements-panel').classList.remove('open');
        if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
            window.AchievementsUI.hideTooltip();
        }
    });

    addListener('btn-back-achievements', function () {
        document.getElementById('achievements-panel').classList.remove('open');
        document.getElementById('side-menu').classList.add('open');
        if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
            window.AchievementsUI.hideTooltip();
        }
    });

    addListener('btn-online', function () {
        console.log("click online button");
        if (typeof ensureGameSocketUIListeners === 'function') {
            ensureGameSocketUIListeners();
        }
        Auth.playOnline();
    });
}

history.replaceState({ page: 'menu' }, '', window.location.href);

window.addEventListener('popstate', function (event) {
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

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeSettingsPanel();
});

window.AppUI = {
    screens: screens,
    bindNavigation: bindNavigation,
    showScreen: showScreen,
    closeSettingsPanel: closeSettingsPanel,
    toggleSettingsPanel: toggleSettingsPanel,
    startLocalGame: startLocalGame,
    startLocalAiGame: startLocalAiGame
};

window.showScreen = showScreen;
window.closeSettingsPanel = closeSettingsPanel;
window.toggleSettingsPanel = toggleSettingsPanel;

bindNavigation();
