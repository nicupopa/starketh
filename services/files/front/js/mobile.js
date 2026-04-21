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
        var nativePlatform = isNative();

        if (!document.body) {
            onDomReady(applyNativeClass);
            return nativePlatform;
        }

        if (nativePlatform) {
            document.body.classList.add('is-native');
        } else {
            document.body.classList.remove('is-native');
        }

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

    function closeMobilePanels() {
        var ids = [
            'side-menu',
            'friends-panel',
            'statistics-panel',
            'leaderboard-panel',
            'achievements-panel'
        ];

        for (var i = 0; i < ids.length; i++) {
            var panel = document.getElementById(ids[i]);
            if (panel) {
                panel.classList.remove('open');
            }
        }
    }

    function isPanelOpen(id) {
        var panel = document.getElementById(id);
        return !!(panel && panel.classList.contains('open'));
    }

    function closeAchievementsExtras() {
        if (window.AchievementsUI && typeof window.AchievementsUI.hideTooltip === 'function') {
            window.AchievementsUI.hideTooltip();
        }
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
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            window.Auth.showLogin();
            return;
        }

        if (activateExistingControl('user-profile-pic')) {
            return;
        }

        closeMobilePanels();
        var sideMenu = document.getElementById('side-menu');
        if (sideMenu) {
            sideMenu.classList.add('open');
        }
    }

    function openNativeLeaderboard() {
        if (isPanelOpen('leaderboard-panel')) {
            closeMobilePanels();
            return;
        }

        if (activateExistingControl('btn-leaderboard')) {
            return;
        }

        if (typeof window.openLeaderboardPanel === 'function') {
            window.openLeaderboardPanel();
        }
    }

    function openNativeAchievements() {
        if (isPanelOpen('achievements-panel')) {
            closeMobilePanels();
            closeAchievementsExtras();
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            window.Auth.showLogin();
            return;
        }

        if (activateExistingControl('btn-open-achievements')) {
            return;
        }

        var achievementsPanel = document.getElementById('achievements-panel');
        if (achievementsPanel) {
            closeMobilePanels();
            achievementsPanel.classList.add('open');
        }

        if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
            window.AchievementsUI.render();
        }
    }

    function openNativeFriends() {
        if (isPanelOpen('friends-panel')) {
            closeMobilePanels();
            return;
        }

        if (!window.currentAccessToken && window.Auth && typeof window.Auth.showLogin === 'function') {
            closeMobilePanels();
            window.Auth.showLogin();
            return;
        }

        if (activateExistingControl('btn-open-friends')) {
            return;
        }

        var friendsPanel = document.getElementById('friends-panel');
        if (friendsPanel) {
            closeMobilePanels();
            friendsPanel.classList.add('open');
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
        } else if (action === 'achievements') {
            openNativeAchievements();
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
        nav.appendChild(createBottomNavButton('achievements', 'css-icon-achievements', 'Achievements'));
        nav.appendChild(createBottomNavButton('friends', 'css-icon-friends', 'Friends'));
        nav.appendChild(createBottomNavButton('profile', 'css-icon-profile', 'Profile'));

        nav.addEventListener('click', handleBottomNavClick);
        document.body.appendChild(nav);
    }

    function init() {
        var nativePlatform = applyNativeClass();

        if (nativePlatform) {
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
        injectBottomNav: injectBottomNav,
        hideSystemNavigationBar: hideSystemNavigationBar
    };

    init();
})();
