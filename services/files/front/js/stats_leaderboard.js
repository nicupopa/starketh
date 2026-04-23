function getCurrentStats() {
    return window.currentStats || {
        totalMatches: 0,
        wins: 0,
        losses: 0,
        currentWinStreak: 0,
        highestWinStreak: 0
    };
}

function setTextContent(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function renderStatisticsPanel() {
    const stats = getCurrentStats();
    const totalMatches = stats.totalMatches || 0;
    const wins = stats.wins || 0;
    const losses = stats.losses || 0;
    const currentWinStreak = stats.currentWinStreak || 0;
    const highestWinStreak = stats.highestWinStreak || 0;
    const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

    setTextContent('stat-total-matches', totalMatches);
    setTextContent('stat-wins', wins);
    setTextContent('stat-losses', losses);
    setTextContent('stat-win-rate', `${winRate}%`);
    setTextContent('stat-current-streak', currentWinStreak);
    setTextContent('stat-highest-streak', highestWinStreak);
}

function openStatisticsPanel() {
    if (typeof hideAuthOverlayForMenu === 'function') hideAuthOverlayForMenu();
    renderStatisticsPanel();
    const panel = document.getElementById('statistics-panel');
    const sideMenu = document.getElementById('side-menu');
    const friendsPanel = document.getElementById('friends-panel');
    const achievementsPanel = document.getElementById('achievements-panel');
    const leaderboardPanel = document.getElementById('leaderboard-panel');

    if (friendsPanel) friendsPanel.classList.remove('open');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    if (leaderboardPanel) leaderboardPanel.classList.remove('open');
    if (sideMenu) sideMenu.classList.remove('open');
    if (panel) panel.classList.add('open');
}

function closeStatisticsPanel() {
    const panel = document.getElementById('statistics-panel');
    if (panel) panel.classList.remove('open');
}

function backToProfileFromStatistics() {
    const sideMenu = document.getElementById('side-menu');
    closeStatisticsPanel();
    if (sideMenu) sideMenu.classList.add('open');
}

async function fetchLeaderboard() {
    if (window.StarkethRuntime && typeof window.StarkethRuntime.ready === 'function') {
        await window.StarkethRuntime.ready(1200);
    }

    const leaderboardUrl = window.StarkethRuntime && typeof window.StarkethRuntime.apiUrl === 'function'
        ? window.StarkethRuntime.apiUrl('/api/auth/leaderboard?limit=50')
        : '/api/auth/leaderboard?limit=50';
    const response = await fetch(leaderboardUrl, {
        method: 'GET',
        credentials: 'include'
    });

    if (!response.ok) {
        throw new Error('Unable to load leaderboard');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : (data.players || []);
}

function renderLeaderboard(players) {
    const list = document.getElementById('leaderboard-list');
    if (!list) return;

    list.innerHTML = '';

    if (!Array.isArray(players) || players.length === 0) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'leaderboard-empty';
        emptyRow.textContent = 'No ranked pilots found yet.';
        list.appendChild(emptyRow);
        return;
    }

    players.forEach((player, index) => {
        const rank = index + 1;
        const elo = player.elo !== undefined && player.elo !== null ? player.elo : 1000;
        const tier = player.tier || 'Bronze';
        const equippedTitleId = player.equippedTitleId || (player.username === window.currentUser ? window.currentTitleId : null);

        const row = document.createElement('div');
        row.className = 'leaderboard-row';
        if (rank <= 3) row.classList.add(`rank-${rank}`);
        if (player.username === window.currentUser) row.classList.add('leaderboard-me');

        const rankCell = document.createElement('span');
        rankCell.className = 'leaderboard-rank';
        rankCell.textContent = `#${rank}`;

        const identity = document.createElement('div');
        identity.className = 'leaderboard-identity';

        const username = document.createElement('span');
        username.className = 'leaderboard-username';
        const usernameText = document.createElement('span');
        usernameText.className = 'leaderboard-name-text';
        usernameText.textContent = player.username || 'Unknown Pilot';
        username.appendChild(usernameText);
        const titleBadge = createTitleBadge(equippedTitleId, 'title-badge--leaderboard');
        if (titleBadge) username.appendChild(titleBadge);

        const tierLabel = document.createElement('span');
        tierLabel.className = 'leaderboard-tier';
        tierLabel.textContent = tier;

        identity.appendChild(username);
        identity.appendChild(tierLabel);

        const eloCell = document.createElement('span');
        eloCell.className = 'leaderboard-elo';
        eloCell.textContent = `${elo} ELO`;

        row.appendChild(rankCell);
        row.appendChild(identity);
        row.appendChild(eloCell);
        list.appendChild(row);
    });
}

async function openLeaderboardPanel() {
    if (typeof hideAuthOverlayForMenu === 'function') hideAuthOverlayForMenu();
    const panel = document.getElementById('leaderboard-panel');
    const sideMenu = document.getElementById('side-menu');
    const friendsPanel = document.getElementById('friends-panel');
    const achievementsPanel = document.getElementById('achievements-panel');
    const list = document.getElementById('leaderboard-list');

    if (friendsPanel) friendsPanel.classList.remove('open');
    if (achievementsPanel) achievementsPanel.classList.remove('open');
    closeStatisticsPanel();
    if (sideMenu) sideMenu.classList.remove('open');
    if (panel) panel.classList.add('open');
    if (list) list.innerHTML = '<div class="leaderboard-empty">Scanning the Holonet...</div>';

    try {
        const players = await fetchLeaderboard();
        renderLeaderboard(players);
    } catch (err) {
        console.error('[LEADERBOARD] Failed to load:', err);
        if (list) list.innerHTML = '<div class="leaderboard-empty leaderboard-error">Leaderboard temporarily unavailable.</div>';
    }
}

function closeLeaderboardPanel() {
    const panel = document.getElementById('leaderboard-panel');
    if (panel) panel.classList.remove('open');
}

function backToProfileFromLeaderboard() {
    const sideMenu = document.getElementById('side-menu');
    closeLeaderboardPanel();
    if (sideMenu) sideMenu.classList.add('open');
}

window.StatsUI = {
    render: renderStatisticsPanel,
    open: openStatisticsPanel,
    close: closeStatisticsPanel,
    backToProfile: backToProfileFromStatistics
};
window.LeaderboardUI = {
    fetch: fetchLeaderboard,
    render: renderLeaderboard,
    open: openLeaderboardPanel,
    close: closeLeaderboardPanel,
    backToProfile: backToProfileFromLeaderboard
};
window.renderStatisticsPanel = renderStatisticsPanel;
window.openStatisticsPanel = openStatisticsPanel;
window.closeStatisticsPanel = closeStatisticsPanel;
window.backToProfileFromStatistics = backToProfileFromStatistics;
window.openLeaderboardPanel = openLeaderboardPanel;
window.closeLeaderboardPanel = closeLeaderboardPanel;
window.backToProfileFromLeaderboard = backToProfileFromLeaderboard;
