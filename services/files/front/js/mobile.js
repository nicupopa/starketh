(function () {
    function getPlatform() {
        if (window.StarkethRuntime && typeof window.StarkethRuntime.getPlatform === 'function') {
            return window.StarkethRuntime.getPlatform();
        }

        if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
            return window.Capacitor.getPlatform();
        }

        return 'web';
    }

    function isNative() {
        return getPlatform() !== 'web';
    }

    function onDomReady(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback, { once: true });
            return;
        }

        callback();
    }

    function applyNativeClass() {
        var platform = getPlatform();
        var nativePlatform = platform !== 'web';

        if (!document.body) {
            onDomReady(applyNativeClass);
            return nativePlatform;
        }

        if (nativePlatform) {
            document.documentElement.classList.add('is-native');
            document.body.classList.add('is-native');
        } else {
            document.documentElement.classList.remove('is-native');
            document.body.classList.remove('is-native');
        }

        document.documentElement.classList.toggle('is-ios', platform === 'ios');
        document.documentElement.classList.toggle('is-android', platform === 'android');
        document.body.classList.toggle('is-ios', platform === 'ios');
        document.body.classList.toggle('is-android', platform === 'android');

        return nativePlatform;
    }

    function getSystemUiPlugin() {
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars) {
            return window.Capacitor.Plugins.SystemBars;
        }

        if (window.SystemBars) {
            return window.SystemBars;
        }

        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NavigationBar) {
            return window.Capacitor.Plugins.NavigationBar;
        }

        return null;
    }

    function hideSystemNavigationBar() {
        var plugin = getSystemUiPlugin();

        if (!plugin || typeof plugin.hide !== 'function') {
            console.warn('[MOBILE] SystemBars.hide() is not available in this Capacitor runtime.');
            return;
        }

        try {
            var hideResult = plugin.hide();
            if (hideResult && typeof hideResult.catch === 'function') {
                hideResult.catch(function (error) {
                    console.warn('[MOBILE] System UI hide failed:', error);
                });
            }
        } catch (error) {
            console.warn('[MOBILE] System UI hide threw:', error);
        }
    }

    function createBottomNavButton(action, iconClass, labelText) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'mobile-bottom-nav-button';
        button.setAttribute('data-mobile-action', action);
        button.setAttribute('aria-label', labelText);

        var icon = document.createElement('div');
        icon.className = 'mobile-bottom-nav-icon ' + iconClass;
        icon.setAttribute('aria-hidden', 'true');

        var label = document.createElement('span');
        label.className = 'mobile-bottom-nav-label';
        label.textContent = labelText;

        button.appendChild(icon);
        button.appendChild(label);

        return button;
    }

    function getNativePanelIds() {
        return [
            'side-menu',
            'friends-panel',
            'statistics-panel',
            'leaderboard-panel',
            'achievements-panel',
            'chat-hub'
        ];
    }

    function closeMobilePanels() {
        if (window.Auth && typeof window.Auth.hideLogin === 'function') {
            window.Auth.hideLogin({ resetHistory: false });
        } else {
            var authScreen = document.getElementById('auth-screen');
            var gameApp = document.getElementById('game-app');
            if (authScreen) authScreen.style.display = 'none';
            if (gameApp) gameApp.style.display = 'block';
        }

        var ids = getNativePanelIds();
        for (var i = 0; i < ids.length; i++) {
            var panel = document.getElementById(ids[i]);
            if (panel) {
                panel.classList.remove('open');
            }
        }

        if (window.ChatHub && typeof window.ChatHub.close === 'function') {
            window.ChatHub.close();
        }

        closeAchievementsExtras();
        syncBottomNavActive();
    }

    function isPanelOpen(id) {
        var panel = document.getElementById(id);
        return !!(panel && panel.classList.contains('open'));
    }

    function isAnyNativePanelOpen() {
        var ids = getNativePanelIds();
        for (var i = 0; i < ids.length; i++) {
            if (isPanelOpen(ids[i])) {
                return true;
            }
        }

        return false;
    }

    function syncNativeMenuBackdropState() {
        if (!document.body) {
            return;
        }

        if (isAnyNativePanelOpen()) {
            document.body.classList.add('native-menu-open');
        } else {
            document.body.classList.remove('native-menu-open');
        }
    }

    function closeAchievementsExtras() {
        if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
            window.AchievementsUI.hideTooltip();
        }
    }

    function getBottomNavButtons() {
        var nav = document.getElementById('mobile-bottom-nav');
        if (!nav) {
            return [];
        }

        return Array.prototype.slice.call(nav.querySelectorAll('.mobile-bottom-nav-button'));
    }

    function clearBottomNavActive() {
        var buttons = getBottomNavButtons();
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].classList.remove('active');
            buttons[i].setAttribute('aria-pressed', 'false');
        }
    }

    function setBottomNavActive(action) {
        clearBottomNavActive();

        if (!action) {
            return;
        }

        var nav = document.getElementById('mobile-bottom-nav');
        if (!nav) {
            return;
        }

        var button = nav.querySelector('[data-mobile-action="' + action + '"]');
        if (button) {
            button.classList.add('active');
            button.setAttribute('aria-pressed', 'true');
        }

        if (document.body) {
            document.body.classList.add('native-menu-open');
        }
    }

    function syncBottomNavActive() {
        if (isPanelOpen('leaderboard-panel')) {
            setBottomNavActive('leaderboard');
        } else if (isPanelOpen('chat-hub')) {
            setBottomNavActive('chat');
        } else if (isPanelOpen('friends-panel')) {
            setBottomNavActive('friends');
        } else if (isPanelOpen('side-menu')) {
            setBottomNavActive('profile');
        } else {
            clearBottomNavActive();
        }

        syncNativeMenuBackdropState();
    }

    function activateExistingControl(id) {
        var element = document.getElementById(id);
        if (!element) {
            return false;
        }

        element.click();
        return true;
    }

    function openNativeProfile() {
        if (isPanelOpen('side-menu')) {
            closeMobilePanels();
            clearBottomNavActive();
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            clearBottomNavActive();
            window.Auth.showLogin();
            return;
        }

        closeMobilePanels();
        if (activateExistingControl('user-profile-pic')) {
            setBottomNavActive('profile');
            return;
        }

        var sideMenu = document.getElementById('side-menu');
        if (sideMenu) {
            sideMenu.classList.add('open');
            setBottomNavActive('profile');
        }
    }

    function openNativeLeaderboard() {
        if (isPanelOpen('leaderboard-panel')) {
            closeMobilePanels();
            clearBottomNavActive();
            return;
        }

        closeMobilePanels();
        if (activateExistingControl('btn-leaderboard')) {
            setBottomNavActive('leaderboard');
            return;
        }

        if (typeof window.openLeaderboardPanel === 'function') {
            window.openLeaderboardPanel();
            setBottomNavActive('leaderboard');
        }
    }

    function openNativeAchievements() {
        if (isPanelOpen('achievements-panel')) {
            closeMobilePanels();
            closeAchievementsExtras();
            clearBottomNavActive();
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            clearBottomNavActive();
            window.Auth.showLogin();
            return;
        }

        closeMobilePanels();
        if (activateExistingControl('btn-open-achievements')) {
            setBottomNavActive('achievements');
            return;
        }

        var achievementsPanel = document.getElementById('achievements-panel');
        if (achievementsPanel) {
            achievementsPanel.classList.add('open');
            setBottomNavActive('achievements');
        }

        if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
            window.AchievementsUI.render();
        }
    }

    function openNativeChat() {
        if (isPanelOpen('chat-hub')) {
            if (window.ChatHub && typeof window.ChatHub.close === 'function') {
                window.ChatHub.close();
            }
            clearBottomNavActive();
            syncNativeMenuBackdropState();
            return;
        }

        closeMobilePanels();
        if (window.ChatHub && typeof window.ChatHub.open === 'function') {
            window.ChatHub.open('global');
            setBottomNavActive('chat');
            return;
        }

        if (activateExistingControl('btn-chat')) {
            setBottomNavActive('chat');
        }
    }

    function openNativeFriends() {
        if (isPanelOpen('friends-panel')) {
            closeMobilePanels();
            clearBottomNavActive();
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            clearBottomNavActive();
            window.Auth.showLogin();
            return;
        }

        closeMobilePanels();
        if (activateExistingControl('btn-open-friends')) {
            setBottomNavActive('friends');
            return;
        }

        var friendsPanel = document.getElementById('friends-panel');
        if (friendsPanel) {
            friendsPanel.classList.add('open');
            setBottomNavActive('friends');
        }

        if (window.currentAccessToken && typeof window.loadSocialData === 'function') {
            window.loadSocialData();
        }
    }

    function handleBottomNavClick(event) {
        var button = event.target;

        while (button && button !== event.currentTarget && !button.getAttribute('data-mobile-action')) {
            button = button.parentElement;
        }

        if (!button || button === event.currentTarget) {
            return;
        }

        var action = button.getAttribute('data-mobile-action');

        if (action === 'leaderboard') {
            openNativeLeaderboard();
        } else if (action === 'chat') {
            openNativeChat();
        } else if (action === 'friends') {
            openNativeFriends();
        } else if (action === 'profile') {
            openNativeProfile();
        }
    }

    function injectBottomNav() {
        if (!isNative()) {
            return;
        }

        if (!document.body) {
            onDomReady(injectBottomNav);
            return;
        }

        if (document.getElementById('mobile-bottom-nav')) {
            return;
        }

        var nav = document.createElement('nav');
        nav.id = 'mobile-bottom-nav';
        nav.setAttribute('aria-label', 'STARKETH mobile navigation');

        nav.appendChild(createBottomNavButton('leaderboard', 'css-icon-leaderboard', 'Leaderboard'));
        nav.appendChild(createBottomNavButton('chat', 'css-icon-chat', 'Chat'));
        nav.appendChild(createBottomNavButton('friends', 'css-icon-friends', 'Friends'));
        nav.appendChild(createBottomNavButton('profile', 'css-icon-profile', 'Profile'));

        nav.addEventListener('click', handleBottomNavClick);
        document.body.appendChild(nav);
        syncBottomNavActive();
        observePanelStateForBottomNav();
    }

    function observePanelStateForBottomNav() {
        if (!window.MutationObserver || window.__starkethBottomNavObserverBound) {
            return;
        }

        var panelIds = getNativePanelIds();

        for (var i = 0; i < panelIds.length; i++) {
            var panel = document.getElementById(panelIds[i]);
            if (panel) {
                var observer = new MutationObserver(syncBottomNavActive);
                observer.observe(panel, { attributes: true, attributeFilter: ['class'] });
            }
        }

        window.__starkethBottomNavObserverBound = true;
    }

    function applyIosTextOverrides() {
        if (getPlatform() !== 'ios') {
            return;
        }

        var reserveButton = document.getElementById('btn-mobile-reserve');
        if (reserveButton) {
            reserveButton.textContent = 'PYRAMIDS';
        }
    }

    function init() {
        var nativePlatform = applyNativeClass();

        if (nativePlatform) {
            applyIosTextOverrides();
            hideSystemNavigationBar();
            injectBottomNav();
        }

        console.log('[MOBILE] Platform:', getPlatform(), '| Native:', nativePlatform);
    }

    window.MobileBridge = {
        init: init,
        getPlatform: getPlatform,
        isNative: isNative,
        applyNativeClass: applyNativeClass,
        applyIosTextOverrides: applyIosTextOverrides,
        injectBottomNav: injectBottomNav,
        hideSystemNavigationBar: hideSystemNavigationBar,
        syncBottomNavActive: syncBottomNavActive
    };

    init();
})();
