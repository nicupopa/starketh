console.log("UI module loaded");

const IOS_PANEL_TRANSITION_MS = 320;
let iosSettingsCloseTimer = null;

const screens = {
    menu: document.getElementById('main-menu'),
    localSelection: document.getElementById('local-play-selection'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen'),
    abandonment: document.getElementById('abandonment-screen'),
    settings: document.getElementById('settings-screen')
};

function syncSettingsOpenState() {
    const settingsScreen = document.getElementById('settings-screen');
    if (!document.body) return;

    document.body.classList.toggle(
        'rules-open',
        Boolean(settingsScreen && !settingsScreen.classList.contains('hidden'))
    );
}

function syncLocalSelectionOpenState() {
    const localPlaySelection = document.getElementById('local-play-selection');
    if (!document.body) return;

    document.body.classList.toggle(
        'local-selection-open',
        Boolean(localPlaySelection && !localPlaySelection.classList.contains('hidden'))
    );
}

function isIosNativeEnvironment() {
    return Boolean(
        document.body &&
        document.body.classList.contains('is-native') &&
        document.body.classList.contains('is-ios')
    );
}

function ensureIosMatchHudLayout() {
    if (!isIosNativeEnvironment()) return;

    const emoteTray = document.getElementById('emote-tray');
    const emoteSlot = document.getElementById('ios-match-emote-slot');
    if (emoteTray && emoteSlot && emoteTray.parentElement !== emoteSlot) {
        emoteSlot.appendChild(emoteTray);
    }
}

function closeIosMatchTimerDrawer() {
    const timerShell = document.getElementById('ios-match-timer-shell');
    const timerDrawer = document.getElementById('ios-match-timer-drawer');
    const timerToggle = document.getElementById('btn-ios-match-timer-toggle');

    if (timerShell) {
        timerShell.classList.remove('is-open');
    }

    if (timerToggle) {
        timerToggle.setAttribute('aria-expanded', 'false');
    }

    if (timerDrawer) {
        timerDrawer.setAttribute('aria-hidden', 'true');
    }
}

function syncIosMatchHudState() {
    ensureIosMatchHudLayout();

    const isIosMatchActive = Boolean(
        isIosNativeEnvironment() &&
        document.body &&
        document.body.classList.contains('ios-match-active')
    );

    const commBar = document.getElementById('ios-match-comm-bar');
    if (commBar) {
        commBar.setAttribute('aria-hidden', isIosMatchActive ? 'false' : 'true');
    }

    if (!isIosMatchActive) {
        closeIosMatchTimerDrawer();
    }
}

function proxyIosMatchControl(targetId) {
    closeIosMatchTimerDrawer();

    const control = document.getElementById(targetId);
    if (control && typeof control.click === 'function') {
        control.click();
    }
}

function bindIosMatchHud() {
    ensureIosMatchHudLayout();

    if (!isIosNativeEnvironment()) {
        return;
    }

    const timerToggle = document.getElementById('btn-ios-match-timer-toggle');
    const timerShell = document.getElementById('ios-match-timer-shell');
    const timerDrawer = document.getElementById('ios-match-timer-drawer');

    if (timerToggle && timerShell && timerDrawer && timerToggle.dataset.bound !== 'true') {
        timerToggle.dataset.bound = 'true';
        timerToggle.addEventListener('click', function () {
            const nextOpenState = !timerShell.classList.contains('is-open');
            timerShell.classList.toggle('is-open', nextOpenState);
            timerToggle.setAttribute('aria-expanded', nextOpenState ? 'true' : 'false');
            timerDrawer.setAttribute('aria-hidden', nextOpenState ? 'false' : 'true');
        });
    }

    const inlineQuitButton = document.getElementById('btn-ios-inline-quit');
    if (inlineQuitButton && inlineQuitButton.dataset.bound !== 'true') {
        inlineQuitButton.dataset.bound = 'true';
        inlineQuitButton.addEventListener('click', function () {
            closeIosMatchTimerDrawer();
            openQuitModal();
        });
    }

    const chatButton = document.getElementById('btn-ios-match-chat');
    if (chatButton && chatButton.dataset.bound !== 'true') {
        chatButton.dataset.bound = 'true';
        chatButton.addEventListener('click', function () {
            proxyIosMatchControl('btn-chat');
        });
    }

    const instructionsButton = document.getElementById('btn-ios-match-instructions');
    if (instructionsButton && instructionsButton.dataset.bound !== 'true') {
        instructionsButton.dataset.bound = 'true';
        instructionsButton.addEventListener('click', function () {
            proxyIosMatchControl('btn-settings');
        });
    }

    syncIosMatchHudState();
}

function hideAuthOverlayForMenu() {
    if (window.Auth && typeof window.Auth.hideLogin === 'function') {
        window.Auth.hideLogin({ resetHistory: false });
        return;
    }

    const authScreen = document.getElementById('auth-screen');
    const gameApp = document.getElementById('game-app');
    if (authScreen) authScreen.style.display = 'none';
    if (gameApp) gameApp.style.display = 'block';
}

function closeSettingsPanel() {
    const settingsScreen = document.getElementById('settings-screen');
    const immediate = Boolean(arguments[0] && arguments[0].immediate === true);
    if (!settingsScreen) {
        syncSettingsOpenState();
        return;
    }

    if (iosSettingsCloseTimer) {
        clearTimeout(iosSettingsCloseTimer);
        iosSettingsCloseTimer = null;
    }

    if (isIosNativeEnvironment() && !settingsScreen.classList.contains('hidden') && !immediate) {
        settingsScreen.classList.remove('open');
        settingsScreen.classList.add('closing');
        iosSettingsCloseTimer = window.setTimeout(function () {
            settingsScreen.classList.add('hidden');
            settingsScreen.classList.remove('closing');
            syncSettingsOpenState();
            iosSettingsCloseTimer = null;
        }, IOS_PANEL_TRANSITION_MS);
        return;
    }

    settingsScreen.classList.add('hidden');
    settingsScreen.classList.remove('open', 'closing');
    syncSettingsOpenState();
}

function toggleSettingsPanel() {
    const settingsScreen = document.getElementById('settings-screen');
    if (!settingsScreen) return;

    if (settingsScreen.classList.contains('hidden') || settingsScreen.classList.contains('closing')) {
        hideAuthOverlayForMenu();
        settingsScreen.classList.remove('hidden', 'closing');
        if (iosSettingsCloseTimer) {
            clearTimeout(iosSettingsCloseTimer);
            iosSettingsCloseTimer = null;
        }

        if (isIosNativeEnvironment()) {
            requestAnimationFrame(function () {
                settingsScreen.classList.add('open');
            });
        } else {
            settingsScreen.classList.add('open');
        }
        syncSettingsOpenState();
        return;
    }

    closeSettingsPanel();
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
        if (typeof GameRenderer.resetDynamicIslandTimerBaselines === 'function') {
            GameRenderer.resetDynamicIslandTimerBaselines();
        }
        if (typeof GameRenderer.resetDynamicIslandRing === 'function') {
            GameRenderer.resetDynamicIslandRing();
        }
        if (typeof GameRenderer.resetInfoIconPlacement === 'function') {
            GameRenderer.resetInfoIconPlacement();
        }
    }

    if (screens[name]) {
        screens[name].classList.remove('hidden');
    }
    syncSettingsOpenState();
    syncLocalSelectionOpenState();

    document.body.classList.toggle('is-game-screen', name === 'game');
    document.body.classList.toggle(
        'ios-match-active',
        name === 'game' &&
        document.body.classList.contains('is-ios') &&
        document.body.classList.contains('is-native')
    );

    if (
        name === 'game' &&
        typeof GameRenderer !== 'undefined' &&
        typeof GameRenderer.syncDynamicIslandRing === 'function' &&
        GameRenderer.latestLocalGameState &&
        GameRenderer.latestLocalGameState.currentPlayer
    ) {
        GameRenderer.syncDynamicIslandRing(
            GameRenderer.latestLocalGameState.currentPlayer,
            GameRenderer.latestLocalGameState.playerTimers
        );
    }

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

    syncIosMatchHudState();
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

function openLocalPlaySelection() {
    hideAuthOverlayForMenu();
    closeSettingsPanel({ immediate: true });
    const sideMenu = document.getElementById('side-menu');
    if (sideMenu) sideMenu.classList.remove('open');
    const friendsPanel = document.getElementById('friends-panel');
    if (friendsPanel) friendsPanel.classList.remove('open');
    const achievementsPanel = document.getElementById('achievements-panel');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
    if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
    if (window.ChatHub && typeof window.ChatHub.close === 'function') {
        window.ChatHub.close();
    }
    if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
        window.AchievementsUI.hideTooltip();
    }
    showScreen('localSelection');
}

function closeLocalPlaySelection() {
    showScreen('menu');
}

function bindNavigation() {
    bindIosMatchHud();
    addListener('btn-local', openLocalPlaySelection);
    addListener('btn-local-classic', startLocalGame);
    addListener('btn-local-ai-selection', startLocalAiGame);
    addListener('btn-local-selection-back', closeLocalPlaySelection);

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
        hideAuthOverlayForMenu();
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
        hideAuthOverlayForMenu();
        if (typeof openStatisticsPanel === 'function') openStatisticsPanel();
    });

    addListener('btn-close-statistics-panel', function () {
        if (typeof closeStatisticsPanel === 'function') closeStatisticsPanel();
    });

    addListener('btn-back-statistics', function () {
        if (typeof backToProfileFromStatistics === 'function') backToProfileFromStatistics();
    });

    addListener('btn-leaderboard', function () {
        hideAuthOverlayForMenu();
        if (typeof openLeaderboardPanel === 'function') openLeaderboardPanel();
    });

    addListener('btn-close-leaderboard-panel', function () {
        if (typeof closeLeaderboardPanel === 'function') closeLeaderboardPanel();
    });

    addListener('btn-back-leaderboard', function () {
        if (typeof backToProfileFromLeaderboard === 'function') backToProfileFromLeaderboard();
    });

    addListener('btn-open-achievements', function () {
        hideAuthOverlayForMenu();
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
    if (event.key !== 'Escape') return;

    const localPlaySelection = document.getElementById('local-play-selection');
    if (localPlaySelection && !localPlaySelection.classList.contains('hidden')) {
        closeLocalPlaySelection();
        return;
    }

    closeSettingsPanel();
});

window.AppUI = {
    screens: screens,
    bindNavigation: bindNavigation,
    showScreen: showScreen,
    closeSettingsPanel: closeSettingsPanel,
    toggleSettingsPanel: toggleSettingsPanel,
    hideAuthOverlayForMenu: hideAuthOverlayForMenu,
    openLocalPlaySelection: openLocalPlaySelection,
    closeLocalPlaySelection: closeLocalPlaySelection,
    startLocalGame: startLocalGame,
    startLocalAiGame: startLocalAiGame
};

window.showScreen = showScreen;
window.closeSettingsPanel = closeSettingsPanel;
window.toggleSettingsPanel = toggleSettingsPanel;
window.hideAuthOverlayForMenu = hideAuthOverlayForMenu;

bindNavigation();
