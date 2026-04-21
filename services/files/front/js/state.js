(function () {
    function buildDefaultStats() {
        return {
            totalMatches: 0,
            wins: 0,
            losses: 0,
            currentWinStreak: 0,
            highestWinStreak: 0
        };
    }

    function ensureGlobalDefaults() {
        if (typeof window.currentAccessToken === 'undefined') window.currentAccessToken = null;
        if (typeof window.currentUser === 'undefined') window.currentUser = null;
        if (typeof window.currentPlayerId === 'undefined') window.currentPlayerId = null;
        if (!Array.isArray(window.currentAchievements)) window.currentAchievements = [];
        if (typeof window.currentElo === 'undefined') window.currentElo = 1000;
        if (typeof window.currentTier === 'undefined') window.currentTier = null;
        if (typeof window.currentTitleId === 'undefined') window.currentTitleId = null;
        if (!window.currentStats) window.currentStats = buildDefaultStats();
        if (typeof window.lastMatchResult === 'undefined') window.lastMatchResult = null;
    }

    function setSession(data) {
        data = data || {};
        window.currentAccessToken = data.token || window.currentAccessToken || null;
        window.currentUser = data.username || window.currentUser || null;
        window.currentPlayerId = data.playerId || window.currentPlayerId || null;
        window.currentAchievements = Array.isArray(data.achievements) ? data.achievements : [];
        window.currentElo = data.elo !== undefined && data.elo !== null ? data.elo : 1000;
        window.currentTier = data.tier || 'Bronze';
        window.currentTitleId = data.equippedTitleId || null;
        window.currentStats = data.stats || buildDefaultStats();
    }

    function clearSession() {
        window.currentAccessToken = null;
        window.currentUser = null;
        window.currentPlayerId = null;
        window.currentAchievements = [];
        window.currentElo = 1000;
        window.currentTier = null;
        window.currentTitleId = null;
        window.currentStats = buildDefaultStats();
        window.lastMatchResult = null;
    }

    ensureGlobalDefaults();

    window.AppState = {
        buildDefaultStats: buildDefaultStats,
        ensureGlobalDefaults: ensureGlobalDefaults,
        setSession: setSession,
        clearSession: clearSession
    };
})();
