let gameSocketUiListenersReady = false;

function setActiveOnlineRoom(roomId) {
    if (window.EmoteUI && typeof window.EmoteUI.setCurrentRoomId === 'function') {
        window.EmoteUI.setCurrentRoomId(roomId);
    }
}

function getActiveOnlineRoom() {
    if (window.EmoteUI && typeof window.EmoteUI.getCurrentRoomId === 'function') {
        return window.EmoteUI.getCurrentRoomId();
    }
    return null;
}

function clearActiveOnlineMatch() {
    if (window.EmoteUI && typeof window.EmoteUI.clearOnlineMatchContext === 'function') {
        window.EmoteUI.clearOnlineMatchContext();
    }
}

function ensureGameSocketUIListeners() {
    if (gameSocketUiListenersReady) return;
    gameSocketUiListenersReady = true;

    if (window.SocketClient && typeof SocketClient.connectEngine === 'function') {
        SocketClient.connectEngine();
    }

    SocketClient.onMatchFound(({ gamestate, roomId }) => {
        setActiveOnlineRoom(roomId);
        GameRenderer.render(gamestate, roomId);
        showScreen('game');
        syncEmoteTrayState();
        requestAnimationFrame(syncEmoteTrayState);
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

    SocketClient.onEloUpdate((eloPayload) => {
        const { winner, loser, stats } = eloPayload || {};
        const me = window.currentUser;
        const previousElo = Number.isFinite(Number(window.currentElo)) ? Number(window.currentElo) : null;
        const myData = (winner && winner.username === me) ? winner
            : (loser && loser.username === me) ? loser
                : null;

        if (myData) {
            const nextElo = Number(myData.elo);
            window.lastMatchResult = {
                winnerUsername: winner && winner.username ? winner.username : null,
                loserUsername: loser && loser.username ? loser.username : null,
                localUsername: me,
                localDelta: previousElo !== null && Number.isFinite(nextElo) ? nextElo - previousElo : null,
                localElo: Number.isFinite(nextElo) ? nextElo : null,
                result: winner && winner.username === me ? 'victory' : 'defeat'
            };
            window.currentElo = myData.elo;
            window.currentTier = myData.tier;
            if (myData.stats) {
                window.currentStats = myData.stats;
                renderStatisticsPanel();
            }
            Auth.updateUI();
            if (typeof GameRenderer !== 'undefined' && typeof GameRenderer.refreshGameOverElo === 'function') {
                GameRenderer.refreshGameOverElo();
            }
        } else if (stats && stats[me]) {
            window.currentStats = stats[me];
            renderStatisticsPanel();
        }

        clearActiveOnlineMatch();
    });

    SocketClient.onMatchAbandoned(({ compensation, eloData }) => {
        const remainingPlayer = eloData && eloData.remainingPlayer ? eloData.remainingPlayer : null;
        if (remainingPlayer && remainingPlayer.username === window.currentUser) {
            window.currentElo = remainingPlayer.elo;
            window.currentTier = remainingPlayer.tier;
            if (remainingPlayer.stats) {
                window.currentStats = remainingPlayer.stats;
                renderStatisticsPanel();
            }
            Auth.updateUI();
        }

        if (window.SocketClient && typeof SocketClient.disconnectEngine === 'function') {
            SocketClient.disconnectEngine();
        }

        clearActiveOnlineMatch();
        if (window.EmoteUI && typeof window.EmoteUI.showAbandonmentPrompt === 'function') {
            window.EmoteUI.showAbandonmentPrompt(compensation || 1);
        }
    });

    SocketClient.onPlayerDisconnect((gameState) => {
        GameRenderer.render(gameState, getActiveOnlineRoom());
        clearActiveOnlineMatch();
        if (window.SocketClient && typeof SocketClient.disconnectEngine === 'function') {
            SocketClient.disconnectEngine();
        }
        showScreen('menu');
    });

    SocketClient.onPlayerTimerUpdated((timerData) => {
        if (timerData.gameState && (timerData.gameState.end || timerData.gameState.winner)) {
            GameRenderer.render(timerData.gameState, timerData.roomId);
            return;
        }

        const timerGame = timerData.gameState && timerData.gameState.game ? timerData.gameState.game : null;
        GameRenderer.updateTurnDisplay(Object.assign({}, timerData, {
            player1: timerGame ? timerGame.player1 : null,
            player2: timerGame ? timerGame.player2 : null,
        }));
    });

    SocketClient.onNotAllow(() => {
        console.warn('Move rejected by engine: not your turn or invalid online state.');
        if (typeof showGameMoveError === 'function') {
            showGameMoveError('Invalid move');
        }
    });

    SocketClient.onEmoteReceived(renderHologramEmote);
}

window.GameSocketUI = {
    ensureListeners: ensureGameSocketUIListeners
};
window.ensureGameSocketUIListeners = ensureGameSocketUIListeners;
