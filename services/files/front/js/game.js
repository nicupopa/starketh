const PIECE_TOOLTIP_LABELS = {
    Pharaoh: 'Pharaoh',
    Anubis: 'Anubis',
    Sphinx: 'Sphinx',
    Scarab: 'Scarab',
    Pyramid: 'Pyramid'
};

function ensurePieceTooltip() {
    try {
        let tooltip = document.getElementById('piece-tooltip');
        if (tooltip) return tooltip;

        tooltip = document.createElement('div');
        tooltip.id = 'piece-tooltip';
        tooltip.className = 'piece-tooltip hidden';
        document.body.appendChild(tooltip);
        return tooltip;
    } catch (e) {
        console.error("Tooltip Error:", e);
        return null;
    }
}

function getPieceTooltipLabel(piece) {
    if (!piece || typeof piece !== 'object') return 'Unknown Piece';

    const type = typeof piece.type === 'string' ? piece.type : '';
    const name = typeof piece.name === 'string' ? piece.name : '';

    return PIECE_TOOLTIP_LABELS[type] || name || type || 'Unknown Piece';
}

function getViewerPlayerId() {
    try {
        if (typeof GameRenderer === 'undefined') return null;

        const onlinePlayerId = Number(GameRenderer.playerOnlineId);
        if (GameRenderer.roomId && Number.isFinite(onlinePlayerId)) {
            return onlinePlayerId;
        }

        const localPlayerId = Number(GameRenderer.currentPlayerId);
        return Number.isFinite(localPlayerId) ? localPlayerId : null;
    } catch (e) {
        console.error("Tooltip Error:", e);
        return null;
    }
}

function showPieceTooltip(piece, anchorElement) {
    try {
        if (!piece || !anchorElement || typeof anchorElement.getBoundingClientRect !== 'function') return;

        const tooltip = ensurePieceTooltip();
        if (!tooltip) return;

        const rect = anchorElement.getBoundingClientRect();
        if (!Number.isFinite(rect.left) || !Number.isFinite(rect.top) || !Number.isFinite(rect.width)) return;

        const viewerPlayerId = getViewerPlayerId();
        const ownerId = Number(piece.ownerId);
        const ownershipLabel = viewerPlayerId !== null && Number.isFinite(ownerId) && ownerId === viewerPlayerId ? 'YOUR' : 'ENEMY';
        const pieceName = getPieceTooltipLabel(piece);

        tooltip.textContent = `${ownershipLabel} ${pieceName}`;
        tooltip.style.left = `${rect.left + (rect.width / 2)}px`;
        tooltip.style.top = `${rect.top - 10}px`;
        tooltip.setAttribute('aria-hidden', 'false');
        tooltip.classList.remove('hidden', 'piece-tooltip--visible');

        void tooltip.offsetWidth;
        tooltip.classList.add('piece-tooltip--visible');
    } catch (e) {
        console.error("Tooltip Error:", e);
        hidePieceTooltip();
    }
}

function hidePieceTooltip() {
    try {
        const tooltip = document.getElementById('piece-tooltip');
        if (!tooltip) return;

        tooltip.classList.remove('piece-tooltip--visible');
        tooltip.setAttribute('aria-hidden', 'true');
        tooltip.classList.add('hidden');
    } catch (e) {
        console.error("Tooltip Error:", e);
    }
}
const GameRenderer = {
    selected: null,
    currentPlayerId: null,
    selectedReservePiece:null,
    selectedReservePieceRepresentation:null,
    idOfMyGame:null,
    roomId:null,
    playerOnlineId:null,
    localTimerIntervalId: null,
    localTimerGameId: null,
    latestLocalGameState: null,
    mobileReserveOutsideListenerBound: false,
    mobileLayoutResizeListenerBound: false,
    dynamicIslandStrokeLength: null,
    dynamicIslandTimerBaselines: {
        1: null,
        2: null,
    },

    getMobileViewportWidth: function() {
        const widths = [
            window.visualViewport && window.visualViewport.width,
            window.innerWidth,
            document.documentElement && document.documentElement.clientWidth,
            window.screen && window.screen.width
        ].map(Number).filter((width) => Number.isFinite(width) && width > 0);

        return widths.length ? Math.min(...widths) : 0;
    },

    syncMobileGameLayout: function() {
        const viewportWidth = this.getMobileViewportWidth();
        const isNativeMobile = !!(window.MobileBridge && typeof window.MobileBridge.isNative === 'function' && window.MobileBridge.isNative());
        const shouldUseMobileLayout = isNativeMobile || viewportWidth <= 900;
        const layoutWidth = viewportWidth > 0 ? Math.min(viewportWidth, 900) : 390;

        document.body.classList.toggle('mobile-game-layout', shouldUseMobileLayout);
        document.documentElement.style.setProperty('--mobile-viewport-width', `${layoutWidth}px`);

        if (!this.mobileLayoutResizeListenerBound) {
            const syncLayout = () => this.syncMobileGameLayout();
            window.addEventListener('resize', syncLayout);
            window.addEventListener('orientationchange', syncLayout);
            if (window.visualViewport) {
                window.visualViewport.addEventListener('resize', syncLayout);
            }
            this.mobileLayoutResizeListenerBound = true;
        }
    },

    formatTimer: function(seconds) {
        const safeSeconds = Math.max(0, Number(seconds) || 0);
        const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
        const remainingSeconds = String(safeSeconds % 60).padStart(2, '0');
        return `${minutes}:${remainingSeconds}`;
    },

    isIosDynamicIslandEnabled: function() {
        return Boolean(
            document.body &&
            document.body.classList.contains('is-native') &&
            document.body.classList.contains('is-ios') &&
            document.body.classList.contains('ios-match-active')
        );
    },

    resetDynamicIslandTimerBaselines: function() {
        this.dynamicIslandTimerBaselines = {
            1: null,
            2: null,
        };
    },

    getDynamicIslandStrokeLength: function() {
        if (Number.isFinite(this.dynamicIslandStrokeLength) && this.dynamicIslandStrokeLength > 0) {
            return this.dynamicIslandStrokeLength;
        }

        const progressRing = document.getElementById('dynamic-island-ring-progress');
        if (progressRing && typeof progressRing.getTotalLength === 'function') {
            try {
                const totalLength = progressRing.getTotalLength();
                if (Number.isFinite(totalLength) && totalLength > 0) {
                    this.dynamicIslandStrokeLength = totalLength;
                    return totalLength;
                }
            } catch (error) {
                console.warn('[HUD] Unable to measure Dynamic Island ring length:', error);
            }
        }

        const width = 122;
        const height = 34;
        const radius = 17;
        this.dynamicIslandStrokeLength = (2 * (width + height - (4 * radius))) + (2 * Math.PI * radius);
        return this.dynamicIslandStrokeLength;
    },

    getActivePlayerHudColor: function(activePlayerId) {
        const playerId = Number(activePlayerId);
        if (playerId === 1) return '#FF4D4D';
        if (playerId === 2) return '#00AEEF';
        return '#FFE81F';
    },

    resetDynamicIslandRing: function() {
        const ring = document.getElementById('dynamic-island-ring');
        const progressRing = document.getElementById('dynamic-island-ring-progress');

        if (ring) {
            ring.setAttribute('aria-hidden', 'true');
            ring.style.setProperty('--dynamic-island-ring-color', '#ffe81f');
        }

        if (progressRing) {
            progressRing.style.stroke = '#FFE81F';
            progressRing.style.strokeDasharray = '0';
            progressRing.style.strokeDashoffset = '0';
        }
    },

    syncDynamicIslandTimerBaselines: function(playerTimers) {
        if (!playerTimers) return;

        [1, 2].forEach((playerId) => {
            const remainingSeconds = Number(playerTimers[playerId]);
            if (!Number.isFinite(remainingSeconds)) return;

            const knownBaseline = Number(this.dynamicIslandTimerBaselines[playerId]);
            if (!Number.isFinite(knownBaseline) || remainingSeconds > knownBaseline) {
                this.dynamicIslandTimerBaselines[playerId] = remainingSeconds;
            }
        });
    },

    syncDynamicIslandRing: function(currentPlayer, playerTimers) {
        const ring = document.getElementById('dynamic-island-ring');
        const progressRing = document.getElementById('dynamic-island-ring-progress');
        if (!ring || !progressRing) return;

        if (!this.isIosDynamicIslandEnabled()) {
            this.resetDynamicIslandRing();
            return;
        }

        const activePlayerId = Number(currentPlayer && currentPlayer.id);
        const remainingSeconds = Number(playerTimers && playerTimers[activePlayerId]);
        if (!Number.isFinite(activePlayerId) || !Number.isFinite(remainingSeconds)) {
            this.resetDynamicIslandRing();
            return;
        }

        this.syncDynamicIslandTimerBaselines(playerTimers);

        const knownBaseline = Number(this.dynamicIslandTimerBaselines[activePlayerId]);
        const baselineSeconds = Number.isFinite(knownBaseline) && knownBaseline > 0 ? knownBaseline : Math.max(1, remainingSeconds);
        const strokeLength = this.getDynamicIslandStrokeLength();
        const completionRatio = Math.min(1, Math.max(0, remainingSeconds / baselineSeconds));
        const strokeColor = this.getActivePlayerHudColor(activePlayerId);

        ring.setAttribute('aria-hidden', 'false');
        ring.style.setProperty('--dynamic-island-ring-color', strokeColor);
        progressRing.style.stroke = strokeColor;
        progressRing.style.strokeDasharray = `${strokeLength}`;
        progressRing.style.strokeDashoffset = `${strokeLength * (1 - completionRatio)}`;
    },

    updateTurnDisplay: function(data) {
        const turnText = document.getElementById('player-turn');
        const playerOneTimer = document.getElementById('player-one-timer');
        const playerTwoTimer = document.getElementById('player-two-timer');
        const playerOneName = document.getElementById('player-one-timer-name');
        const playerTwoName = document.getElementById('player-two-timer-name');
        if (!turnText) {
            return;
        }

        const currentPlayer = data && data.currentPlayer ? data.currentPlayer : null;
        const playerTimers = data && data.playerTimers ? data.playerTimers : null;
        const player1 = data && data.player1 ? data.player1 : null;
        const player2 = data && data.player2 ? data.player2 : null;
        if (!currentPlayer) {
            turnText.innerText = 'Please wait...';
            turnText.removeAttribute('data-active-time');
            this.syncTurnHudState(null);
            this.resetDynamicIslandRing();
            return;
        }

        turnText.innerText = `Turn: ${currentPlayer.name}`;
        const activePlayerId = Number(currentPlayer.id);
        if (playerTimers && Number.isFinite(activePlayerId) && playerTimers[activePlayerId] !== undefined) {
            turnText.setAttribute('data-active-time', this.formatTimer(playerTimers[activePlayerId]));
        } else {
            turnText.removeAttribute('data-active-time');
        }
        this.syncTurnHudState(currentPlayer.id);
        this.syncDynamicIslandRing(currentPlayer, playerTimers);

        if (playerOneName) {
            playerOneName.innerText = player1 && player1.name ? player1.name : 'Player 1';
        }
        if (playerTwoName) {
            playerTwoName.innerText = player2 && player2.name ? player2.name : 'Player 2';
        }

        if (playerTimers) {
            if (playerOneTimer) {
                playerOneTimer.innerText = this.formatTimer(playerTimers[1]);
            }
            if (playerTwoTimer) {
                playerTwoTimer.innerText = this.formatTimer(playerTimers[2]);
            }
        }
    },

    stopLocalTimer: function() {
        if (this.localTimerIntervalId) {
            clearInterval(this.localTimerIntervalId);
            this.localTimerIntervalId = null;
        }

        if (!this.roomId) {
            this.localTimerGameId = null;
        }
    },

    clearSelectionState: function() {
        this.selected = null;
        this.selectedReservePiece = null;

        if (this.selectedReservePieceRepresentation) {
            this.selectedReservePieceRepresentation.classList.remove('selected-piece');
        }

        this.selectedReservePieceRepresentation = null;
        document.querySelectorAll('.case.selected').forEach((cell) => cell.classList.remove('selected'));
        document.querySelectorAll('.selected-piece').forEach((piece) => piece.classList.remove('selected-piece'));
    },

    toggleMobileReserveMenu: function() {
        const controls = document.getElementById('mobile-reserve-controls');
        const toggleButton = document.getElementById('btn-mobile-reserve');
        const menu = document.getElementById('mobile-reserve-menu');
        if (!controls || !toggleButton || !menu) return;

        const isOpen = controls.classList.toggle('is-open');
        toggleButton.setAttribute('aria-expanded', String(isOpen));
        menu.setAttribute('aria-hidden', String(!isOpen));
    },

    closeMobileReserveMenu: function() {
        const controls = document.getElementById('mobile-reserve-controls');
        const toggleButton = document.getElementById('btn-mobile-reserve');
        const menu = document.getElementById('mobile-reserve-menu');
        if (!controls || !toggleButton || !menu) return;

        controls.classList.remove('is-open');
        toggleButton.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-hidden', 'true');
    },

    setupMobileReserveOutsideClose: function() {
        if (this.mobileReserveOutsideListenerBound) return;

        document.addEventListener('pointerdown', (event) => {
            const controls = document.getElementById('mobile-reserve-controls');
            if (!controls || !controls.classList.contains('is-open')) return;
            if (controls.contains(event.target)) return;

            this.closeMobileReserveMenu();
            event.preventDefault();
            event.stopPropagation();
        }, true);

        this.mobileReserveOutsideListenerBound = true;
    },

    getPieceRotation: function(piece) {
        const orientation = piece && piece.orientation ? piece.orientation : 'N';
        let rotation = 0;
        if (orientation === 'E') rotation = 90;
        else if (orientation === 'S') rotation = 180;
        else if (orientation === 'W') rotation = 270;

        const boardContainer = document.getElementById('board-container');
        const isPlayerOneView = boardContainer && boardContainer.classList.contains('player-one');
        if (Number(piece && piece.ownerId) === 1 && isPlayerOneView) {
            rotation += 180;
        }

        return rotation % 360;
    },

    syncMobileReserveTilePreview: function(tileElement, reservePiece) {
        if (!tileElement) return;

        const image = tileElement.querySelector('.mobile-reserve-piece');
        if (!image) return;

        image.style.transform = reservePiece ? `rotate(${this.getPieceRotation(reservePiece)}deg)` : '';
    },

    selectMobileReservePiece: function(reservePieces, ownerId, tileElement) {
        if (!Array.isArray(reservePieces) || reservePieces.length === 0 || !tileElement) return;
        if (!this.canSelectPiece(ownerId)) return;

        const reservePiece = reservePieces[0];
        if (this.selectedReservePiece && this.selectedReservePiece.id == reservePiece.id) {
            this.clearSelectionState();
            return;
        }

        if (this.selectedReservePieceRepresentation) {
            this.selectedReservePieceRepresentation.classList.remove('selected-piece');
        }

        document.querySelectorAll('.case.selected').forEach((cell) => cell.classList.remove('selected'));
        document.querySelectorAll('.selected-piece').forEach((piece) => piece.classList.remove('selected-piece'));

        this.selected = null;
        this.selectedReservePiece = reservePiece;
        this.selectedReservePieceRepresentation = tileElement;
        tileElement.classList.add('selected-piece');
        this.syncMobileReserveTilePreview(tileElement, reservePiece);
    },

    updateMobileReserveMenu: function(pieceOnReservePlayer1, pieceOnReservePlayer2) {
        const controls = document.getElementById('mobile-reserve-controls');
        const toggleButton = document.getElementById('btn-mobile-reserve');
        const redTile = document.getElementById('mobile-reserve-red');
        const blueTile = document.getElementById('mobile-reserve-blue');
        const redCount = document.getElementById('mobile-reserve-red-count');
        const blueCount = document.getElementById('mobile-reserve-blue-count');
        if (!controls || !toggleButton || !redTile || !blueTile || !redCount || !blueCount) return;

        const redReserve = Array.isArray(pieceOnReservePlayer1) ? pieceOnReservePlayer1.filter((piece) => piece.type === 'Pyramid') : [];
        const blueReserve = Array.isArray(pieceOnReservePlayer2) ? pieceOnReservePlayer2.filter((piece) => piece.type === 'Pyramid') : [];

        redCount.innerText = String(redReserve.length);
        blueCount.innerText = String(blueReserve.length);

        redTile.disabled = redReserve.length === 0 || !this.canSelectPiece(1);
        blueTile.disabled = blueReserve.length === 0 || !this.canSelectPiece(2);

        const selectedRedPiece = this.selectedReservePiece ? redReserve.find((piece) => piece.id == this.selectedReservePiece.id) : null;
        const selectedBluePiece = this.selectedReservePiece ? blueReserve.find((piece) => piece.id == this.selectedReservePiece.id) : null;

        redTile.classList.toggle('selected-piece', !!selectedRedPiece);
        blueTile.classList.toggle('selected-piece', !!selectedBluePiece);

        if (selectedRedPiece) {
            this.selectedReservePiece = selectedRedPiece;
            this.selectedReservePieceRepresentation = redTile;
        } else if (selectedBluePiece) {
            this.selectedReservePiece = selectedBluePiece;
            this.selectedReservePieceRepresentation = blueTile;
        }

        this.syncMobileReserveTilePreview(redTile, selectedRedPiece || redReserve[0]);
        this.syncMobileReserveTilePreview(blueTile, selectedBluePiece || blueReserve[0]);

        this.setupMobileReserveOutsideClose();
        toggleButton.onclick = () => this.toggleMobileReserveMenu();
        redTile.onclick = () => this.selectMobileReservePiece(redReserve, 1, redTile);
        blueTile.onclick = () => this.selectMobileReservePiece(blueReserve, 2, blueTile);
    },

    canSelectPiece: function(pieceOwner) {
        const ownerId = Number(pieceOwner);
        if (!Number.isFinite(ownerId)) return false;

        const currentTurnPlayerId = Number(this.currentPlayerId);
        if (!Number.isFinite(currentTurnPlayerId)) return false;

        if (this.roomId) {
            const localOnlinePlayerId = Number(this.playerOnlineId);
            return Number.isFinite(localOnlinePlayerId) &&
                ownerId === localOnlinePlayerId &&
                currentTurnPlayerId === localOnlinePlayerId;
        }

        if (window.LocalAiContext && window.LocalAiContext.enabled) {
            const humanPlayerId = Number(window.LocalAiContext.humanPlayerId);
            return !window.LocalAiContext.aiBusy &&
                ownerId === humanPlayerId &&
                currentTurnPlayerId === humanPlayerId;
        }

        return ownerId === currentTurnPlayerId;
    },

    syncTurnHudState: function(currentPlayerId) {
        try {
            const gameWindow = document.getElementById('game-window');
            if (!gameWindow) return;

            const activePlayerId = Number(currentPlayerId);
            gameWindow.classList.remove('turn-player-1', 'turn-player-2');
            if (activePlayerId === 1) {
                gameWindow.classList.add('turn-player-1');
                gameWindow.style.setProperty('--active-player-color', '#FF4D4D');
                gameWindow.style.setProperty('--active-player-rgb', '255, 77, 77');
            } else if (activePlayerId === 2) {
                gameWindow.classList.add('turn-player-2');
                gameWindow.style.setProperty('--active-player-color', '#00AEEF');
                gameWindow.style.setProperty('--active-player-rgb', '0, 174, 239');
            } else {
                gameWindow.style.setProperty('--active-player-color', '#FFE81F');
                gameWindow.style.setProperty('--active-player-rgb', '255, 232, 31');
            }
        } catch (error) {
            console.error('[HUD] Failed to sync turn HUD state:', error);
        }
    },

    syncBoardOrientation: function(currentPlayerId = null) {
        const boardContainer = document.getElementById('board-container');
        if (!boardContainer) return;

        let shouldUsePlayerOneView = false;
        if (this.roomId) {
            shouldUsePlayerOneView = Number(this.playerOnlineId) === 1;
        } else {
            shouldUsePlayerOneView = Number(currentPlayerId) === 1;
        }

        boardContainer.classList.toggle('player-one', shouldUsePlayerOneView);
    },

    positionInfoIconForGame: function() {
        try {
            const infoIcon = document.getElementById('btn-settings');
            const chatIcon = document.getElementById('btn-chat');
            const gameWindow = document.getElementById('game-window');
            if (!infoIcon || !chatIcon || !gameWindow || !this.roomId) return;

            if (infoIcon.parentElement !== gameWindow) gameWindow.appendChild(infoIcon);
            if (chatIcon.parentElement !== gameWindow) gameWindow.appendChild(chatIcon);

            const localPlayerId = Number(this.playerOnlineId);
            const isPlayerOne = localPlayerId === 1;

            const infoSideClass = isPlayerOne ? 'opponent-right' : 'opponent-left';
            const chatSideClass = isPlayerOne ? 'opponent-left' : 'opponent-right';

            infoIcon.classList.remove('hidden', 'opponent-left', 'opponent-right', 'in-game-info');
            infoIcon.classList.add('settings-icon', 'in-game-info', infoSideClass);
            infoIcon.setAttribute('aria-label', 'Toggle tactical protocols');
            infoIcon.setAttribute('title', 'Tactical Protocols');

            chatIcon.classList.remove('hidden', 'opponent-left', 'opponent-right', 'in-game-chat');
            chatIcon.classList.add('chat-icone', 'in-game-chat', chatSideClass);
            chatIcon.setAttribute('aria-label', 'Toggle tactical comms');
            chatIcon.setAttribute('title', 'Tactical Comms');

            const settingsPanel = document.getElementById('settings-screen');
            if (settingsPanel) {
                settingsPanel.classList.remove('info-panel-opponent-left', 'info-panel-opponent-right');
                settingsPanel.classList.add(`info-panel-${infoSideClass}`);
            }

            const chatPanel = document.getElementById('chat-hub');
            if (chatPanel) {
                chatPanel.classList.remove('chat-panel-opponent-left', 'chat-panel-opponent-right');
                chatPanel.classList.add(`chat-panel-${chatSideClass}`);
            }
            if (window.ChatHub && typeof window.ChatHub.bindControls === 'function') {
                window.ChatHub.bindControls();
            }
        } catch (error) {
            console.error('[TACTICAL HUD] Failed to position in-game HUD icons:', error);
        }
    },

    resetInfoIconPlacement: function() {
        try {
            const infoIcon = document.getElementById('btn-settings');
            const chatIcon = document.getElementById('btn-chat');
            const menuContent = document.querySelector('#main-menu .menu-content');
            if (!infoIcon || !chatIcon || !menuContent) return;

            infoIcon.classList.remove('in-game-info', 'opponent-left', 'opponent-right');
            chatIcon.classList.remove('in-game-chat', 'opponent-left', 'opponent-right');
            const settingsPanel = document.getElementById('settings-screen');
            if (settingsPanel) {
                settingsPanel.classList.remove('info-panel-opponent-left', 'info-panel-opponent-right');
            }
            const chatPanel = document.getElementById('chat-hub');
            if (chatPanel) {
                chatPanel.classList.remove('chat-panel-opponent-left', 'chat-panel-opponent-right');
            }

            if (infoIcon.parentElement !== menuContent || chatIcon.parentElement !== menuContent) {
                menuContent.appendChild(infoIcon);
                menuContent.appendChild(chatIcon);
            }
            if (window.ChatHub && typeof window.ChatHub.bindControls === 'function') {
                window.ChatHub.bindControls();
            }
        } catch (error) {
            console.error('[TACTICAL HUD] Failed to reset HUD icon placement:', error);
        }
    },

    getMatchResultKind: function(winner) {
        const winnerName = winner ? (winner.name || winner.username || '') : '';
        const winnerId = Number(winner ? winner.id : null);
        const localPlayerId = Number(this.playerOnlineId);

        if (this.roomId && Number.isFinite(localPlayerId) && Number.isFinite(winnerId)) {
            return winnerId === localPlayerId ? 'victory' : 'defeat';
        }

        if (window.currentUser && winnerName) {
            return winnerName === window.currentUser ? 'victory' : 'defeat';
        }

        return 'victory';
    },

    getMatchResultEloText: function(resultKind, winnerName = null) {
        const result = window.lastMatchResult || null;
        if (!result || !Number.isFinite(result.localDelta)) {
            return 'ELO SYNC PENDING';
        }
        if (winnerName && result.winnerUsername && result.winnerUsername !== winnerName) {
            return 'ELO SYNC PENDING';
        }

        const prefix = result.localDelta > 0 ? '+' : '';
        const label = resultKind === 'victory' ? 'ELO GAIN' : 'ELO CHANGE';
        return `${label}: ${prefix}${result.localDelta}`;
    },

    refreshGameOverElo: function() {
        const modal = document.getElementById('modal-game-over');
        const eloLine = document.getElementById('game-over-elo');
        if (!modal || !eloLine || modal.classList.contains('hidden')) return;

        const resultKind = modal.classList.contains('match-result-defeat') ? 'defeat' : 'victory';
        eloLine.textContent = this.getMatchResultEloText(resultKind, modal.dataset.winnerUsername || null);
        eloLine.classList.toggle('is-loss', resultKind === 'defeat');
    },

    showGameOverModal: function(winner) {
        const modal = document.getElementById('modal-game-over');
        const title = document.getElementById('game-over-title');
        const message = document.getElementById('game-over-message');
        const eloLine = document.getElementById('game-over-elo');
        const button = document.getElementById('btn-back-to-menu');
        const playAgainButton = document.getElementById('btn-play-again');
        if (!modal || !title || !message || !button || !playAgainButton) return;

        const winnerName = winner ? (winner.name || winner.username || 'Unknown Pilot') : 'Unknown Pilot';
        const resultKind = this.getMatchResultKind(winner);

        modal.classList.remove('match-result-victory', 'match-result-defeat');
        modal.classList.add(resultKind === 'victory' ? 'match-result-victory' : 'match-result-defeat');
        modal.dataset.winnerUsername = winnerName;
        title.textContent = resultKind === 'victory' ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED';
        message.textContent = `WINNER: ${winnerName}`;
        if (eloLine) {
            eloLine.textContent = this.getMatchResultEloText(resultKind, winnerName);
            eloLine.classList.toggle('is-loss', resultKind === 'defeat');
        }

        button.onclick = () => {
            showScreen('menu');
            modal.classList.add('hidden');
        };

        playAgainButton.onclick = async () => {
            if (window.LocalAiContext && window.LocalAiContext.enabled && typeof window.startLocalAiMatch === 'function') {
                const started = await window.startLocalAiMatch();
                if (started) {
                    modal.classList.add('hidden');
                }
                return;
            }

            const newGameState = await API.send('createGame');
            if (newGameState) {
                GameRenderer.render(newGameState);
                showScreen('game');
                modal.classList.add('hidden');
            }
        };

        modal.classList.remove('hidden');
    },

    startLocalTimer: function(gameId) {
        if (this.roomId) {
            this.stopLocalTimer();
            this.localTimerGameId = null;
            return;
        }

        if (this.localTimerGameId === gameId && this.localTimerIntervalId) {
            return;
        }

        this.stopLocalTimer();
        this.localTimerGameId = gameId;
        this.localTimerIntervalId = setInterval(async () => {
            if (!this.localTimerGameId || this.roomId) {
                return;
            }

            const latestGameState = await API.send('getGameState', {
                gameId: this.localTimerGameId,
            });
            if (!latestGameState || this.roomId || this.localTimerGameId !== latestGameState.game.id) {
                return;
            }

            if (latestGameState.end || latestGameState.winner) {
                this.render(latestGameState);
                return;
            }

            this.currentPlayerId = latestGameState.currentPlayer.id;
            this.updateTurnDisplay({
                currentPlayer: latestGameState.currentPlayer,
                playerTimers: latestGameState.playerTimers,
                player1: latestGameState.game.player1,
                player2: latestGameState.game.player2,
            });
        }, 1000);
    },

    applyAiAction: async function(aiAction) {
        const gameState = this.latestLocalGameState;
        if (!aiAction || !gameState) return null;

        if (aiAction.action === 'ROTATE') {
            let piece = null;
            if (Number(aiAction.cell) >= 0) {
                piece = getBoardPieceAtSpecCell(gameState, aiAction.cell);
            } else {
                piece = getNestedValue(gameState, ['game', 'pieces'], []).find((candidate) =>
                    candidate.ownerId === Number(window.LocalAiContext ? window.LocalAiContext.aiPlayerId || 2 : 2) &&
                    candidate.type === 'Pyramid' &&
                    candidate.onBoard === false
                ) || null;
            }

            if (!piece) return null;

            const result = await API.send('makeMoove', {
                gameId: this.idOfMyGame,
                piece: piece.id,
                moove: aiAction.result === 'CLOCKWISE' ? 'ROTATE_RIGHT' : 'ROTATE_LEFT',
            });

            this.latestLocalGameState = cloneStateSnapshot(unwrapGameState(result));
            return result;
        }

        if (aiAction.action === 'MOVE') {
            const piece = getBoardPieceAtSpecCell(gameState, aiAction.cell);
            if (!piece) return null;

            const destination = specToEngineCell(aiAction.result);
            const origin = specToEngineCell(aiAction.cell);
            const dx = destination.x - origin.x;
            const dy = destination.y - origin.y;
            let command = null;

            if (dx === 0 && dy === -1) command = 'UP';
            else if (dx === 0 && dy === 1) command = 'DOWN';
            else if (dx === -1 && dy === 0) command = 'LEFT';
            else if (dx === 1 && dy === 0) command = 'RIGHT';

            if (!command) return null;

            const result = await API.send('makeMoove', {
                gameId: this.idOfMyGame,
                piece: piece.id,
                moove: command,
            });

            this.latestLocalGameState = cloneStateSnapshot(unwrapGameState(result));
            return result;
        }

        if (aiAction.action === 'EXCHANGE') {
            const targetPiece = getBoardPieceAtSpecCell(gameState, aiAction.result);
            if (!targetPiece) return null;

            const result = await API.send('makeMoove', {
                gameId: this.idOfMyGame,
                piece: targetPiece.id,
                moove: 'SWAP_WITH_SCARAB',
            });

            this.latestLocalGameState = cloneStateSnapshot(unwrapGameState(result));
            return result;
        }

        if (aiAction.action === 'PLACE') {
            let currentState = gameState;
            let reservePiece = getNestedValue(currentState, ['game', 'pieces'], []).find((candidate) =>
                candidate.ownerId === Number(window.LocalAiContext ? window.LocalAiContext.aiPlayerId || 2 : 2) &&
                candidate.type === 'Pyramid' &&
                candidate.onBoard === false
            ) || null;

            if (!reservePiece) return null;

            const targetOrientation = decodeSpecOrientation(aiAction.result ? aiAction.result.orientation : null);
            let guard = 0;
            while (reservePiece.orientation !== targetOrientation && guard < 4) {
                const rotationResult = await API.send('makeMoove', {
                    gameId: this.idOfMyGame,
                    piece: reservePiece.id,
                    moove: 'ROTATE_RIGHT',
                });

                currentState = unwrapGameState(rotationResult);
                this.latestLocalGameState = cloneStateSnapshot(currentState);
                reservePiece = getPieceById(currentState, reservePiece.id);
                guard += 1;
            }

            const destination = specToEngineCell(aiAction.result ? aiAction.result.destination : null);
            const result = await API.send('makeMoove', {
                gameId: this.idOfMyGame,
                piece: reservePiece.id,
                moove: 'PUT',
                x: destination.x,
                y: destination.y,
            });

            this.latestLocalGameState = cloneStateSnapshot(unwrapGameState(result));
            return result;
        }

        return null;
    },

    maybePlayAi: async function(opponentAction) {
        if (!window.LocalAiContext || !window.LocalAiContext.enabled || this.roomId || window.LocalAiContext.aiBusy) {
            return;
        }

        const currentState = this.latestLocalGameState;
        if (!currentState || currentState.end || currentState.winner) {
            return;
        }

        if (Number(currentState.currentPlayer ? currentState.currentPlayer.id : null) !== Number(window.LocalAiContext.aiPlayerId)) {
            return;
        }

        window.LocalAiContext.aiBusy = true;
        try {
            const aiAction = await API.sendTo('ai', 'nextMove', {
                opponentAction: opponentAction ? JSON.stringify(opponentAction) : 'null',
            });

            if (!aiAction || aiAction.error) {
                return;
            }

            const moveResult = await this.applyAiAction(aiAction);
            if (!moveResult) {
                return;
            }

            this.render(moveResult);
            await delay(450);

            const endTurnResult = await API.send('endTurn', {
                gameId: this.idOfMyGame,
            });

            if (endTurnResult) {
                this.selectedReservePiece = null;
                this.selectedReservePieceRepresentation = null;
                this.selected = null;
                this.render(endTurnResult);
            }
        } finally {
            window.LocalAiContext.aiBusy = false;
        }
    },

    render: function(data,rId=null) {
        this.syncMobileGameLayout();

        let gameState = data.gameState ? data.gameState : data;
        this.latestLocalGameState = cloneStateSnapshot(gameState);
        if(rId){this.roomId= rId 
            console.log("je suis une game online avec pour room id :",this.roomId);
            //new event cause need roomId to disconect on the click best solution for now but the real probleme is deeper in our architecture 
            window.dispatchEvent(new CustomEvent("roomIdChanged", {
            detail: { rId }
            }));
            const onlinePlayers = [gameState.game.player1, gameState.game.player2].filter(Boolean);
            const onlinePlayer = onlinePlayers.find(p => p.name === window.currentUser);
            this.playerOnlineId = onlinePlayer ? onlinePlayer.id : null;
            if(this.playerOnlineId == 1){
                console.log("je suis le player 1");
                document.getElementById('board-container').classList.add('player-one');
            } else {
                document.getElementById('board-container').classList.remove('player-one');
            }
        }
        const winner = gameState.winner ? gameState.winner : null;
        const end = gameState.end ? gameState.end : false;
        if (!(end && winner)) {
            window.lastMatchResult = null;
        }
        if (String(this.idOfMyGame) !== String(gameState.game.id)) {
            this.resetDynamicIslandTimerBaselines();
            this.resetDynamicIslandRing();
        }

        this.idOfMyGame = gameState.game.id;
        console.log("id",this.idOfMyGame);
        // debug
        if (data.removedPiece) console.log("Removed:", data.removedPiece);

        if (!gameState || !gameState.game) return;

        // update player id
        this.currentPlayerId = gameState.currentPlayer.id;
        this.syncBoardOrientation(this.currentPlayerId);
        if (
            window.LocalAiContext &&
            window.LocalAiContext.enabled &&
            !this.roomId &&
            Number(gameState.currentPlayer ? gameState.currentPlayer.id : null) === Number(window.LocalAiContext.humanPlayerId) &&
            !end
        ) {
            window.LocalAiContext.turnStartState = cloneStateSnapshot(gameState);
        }
        if (this.roomId) {
            this.positionInfoIconForGame();
        } else {
            this.resetInfoIconPlacement();
        }


        const boardContainer = document.getElementById('board-container');
        boardContainer.innerHTML = ''; 
        
        const grid = gameState.game.board.board;

        

        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                const caseElement = document.createElement('div');
                caseElement.classList.add('case');
                caseElement.dataset.x = x;
                caseElement.dataset.y = y;
                
                caseElement.onclick = () => this.handleSquareClick(x, y);

                const cellData = grid[y][x];
                if (cellData && cellData.piece) {
                    var pieceElement;
                    switch(cellData.piece.type){
                        case "Pyramid":
                            pieceElement = document.createElement('img');
                            pieceElement.src = cellData.piece.ownerId === 1 ? "../assets/pyramideRouge.png" : "../assets/pyramideBleu.png";
                            pieceElement.classList.add('piece');
                            pieceElement.classList.add('imgForGame');
                            console.log("render de pyramid");
                            break;
                        case "Scarab":
                            pieceElement = document.createElement('img');
                            pieceElement.src = cellData.piece.ownerId === 1 ? "../assets/scarabRouge.png" : "../assets/scarabBleu.png";
                            pieceElement.classList.add('piece');
                            pieceElement.classList.add('imgForGame');
                            break;
                        case "Anubis":
                            pieceElement = document.createElement('img');
                            pieceElement.src = cellData.piece.ownerId === 1 ? "../assets/anubisRouge.png" : "../assets/anubisBleu.png";
                            pieceElement.classList.add('piece');
                            pieceElement.classList.add('imgForGame');
                            console.log("render de anubis");
                            break;
                        case "Pharaoh":
                            pieceElement = document.createElement('img');
                            pieceElement.src = cellData.piece.ownerId === 1 ? "../assets/pharaohRouge.png" : "../assets/pharaohBleu.png";
                            pieceElement.classList.add('piece');
                            pieceElement.classList.add('imgForGame');
                            break;
                        case "Sphinx":
                            pieceElement = document.createElement('img');
                            pieceElement.src = cellData.piece.ownerId === 1 ? "../assets/sphinxRouge.png" : "../assets/sphinxBleu.png";
                            pieceElement.classList.add('imgForGame');

                            pieceElement.classList.add('piece');
                            break;
                        default : 
                            pieceElement = document.createElement('div');
                            console.log(cellData.piece.name);
                            pieceElement.classList.add('piece');
                            pieceElement.classList.add(cellData.piece.ownerId === 1 ? 'player-1' : 'player-2');
                            pieceElement.innerText = cellData.piece.name.substring(0, 2);
                            break;
                    }
                    

                    
                    if (pieceElement) {
                        pieceElement.dataset.id = cellData.piece.id || '';
                        pieceElement.dataset.owner = cellData.piece.ownerId || '';
                        pieceElement.dataset.type = cellData.piece.type || '';
                        pieceElement.addEventListener('mouseenter', () => {
                            if (!cellData || !cellData.piece || !caseElement) return;
                            showPieceTooltip(cellData.piece, caseElement);
                        });
                        pieceElement.addEventListener('mouseleave', hidePieceTooltip);
                    }

                    const orientation = cellData.piece.orientation;
                    
                    // debug
                    if (typeof cellData.piece.name === 'string' && cellData.piece.name.includes("Sphinx")) {
                        console.log(`Rendering Sphinx at (${x},${y}) with Orientation: ${orientation}`);
                    }

                    let rotation = 0;
                    if (orientation === "E") rotation = 90;
                    else if (orientation === "S") rotation = 180;
                    else if (orientation === "W") rotation = 270;
                    pieceElement.style.transform = `rotate(${rotation}deg)`;

                    caseElement.appendChild(pieceElement);
                }

                if (this.selected && this.selected.x === x && this.selected.y === y) {
                    caseElement.classList.add('selected');
                }
                
                boardContainer.appendChild(caseElement);
            }
        }
        const laserPaths = data.laserPath || null ;
        if(laserPaths){
            for(const element of data.laserPath){
                const currentCase = element ;
                const caseElement = document.querySelector(`.case[data-x="${currentCase.x}"][data-y="${currentCase.y}"]`);
                if(caseElement){
                    caseElement.classList.add("laser-path");

                }
                
            }
            setTimeout(() => {
                for(const element of data.laserPath){
                    const currentCase = element ;
                    const caseElement = document.querySelector(`.case[data-x="${currentCase.x}"][data-y="${currentCase.y}"]`);
                    if(caseElement){
                        caseElement.classList.remove("laser-path");
                    }     
                }
            },500);
        }
        this.updateTurnDisplay({
            currentPlayer: gameState.currentPlayer,
            playerTimers: gameState.playerTimers,
            player1: gameState.game.player1,
            player2: gameState.game.player2,
        });
        this.startLocalTimer(gameState.game.id);
        
        this.setupButtons();
        const pieceOnReservePlayer1 = gameState.game.pieces.filter(p => p.onBoard == false && p.ownerId == 1);
        const pieceOnReservePlayer2 = gameState.game.pieces.filter(p => p.onBoard == false && p.ownerId == 2);
        const reserveLeft = document.getElementById('reserve-left');
        const slotLeft = reserveLeft.querySelectorAll('.slot');
        const reserveRight = document.getElementById('reserve-right');
        const slotRight = reserveRight.querySelectorAll('.slot');
        for(let i = 0; i < slotLeft.length; i++){
            slotLeft[i].innerHTML = '';
            if(pieceOnReservePlayer1[i]){
                const pieceElement = document.createElement('img');
                pieceElement.src ="../assets/pyramideRouge.png";
                pieceElement.classList.add('imgForGame');
                pieceElement.classList.add('piece');
                //pieceElement.classList.add('player-1');
                //pieceElement.innerText = pieceOnReservePlayer1[i].name.substring(0, 2);
                pieceElement.dataset.id = pieceOnReservePlayer1[i].id;
                const orientation = pieceOnReservePlayer1[i].orientation ;
                let rotation = 0;
                if (orientation === "E") rotation = 90;
                else if (orientation === "S") rotation = 180;
                else if (orientation === "W") rotation = 270;

                if(this.currentPlayerId == 1){
                    rotation = rotation +180;
                }
                pieceElement.style.transform = `rotate(${rotation}deg)`;
                pieceElement.style.transform = `rotate(${rotation}deg)`;
                if(this.selectedReservePiece)console.log("seleceted reserverve piece", this.selectedReservePiece.id == pieceOnReservePlayer1[i].id);
                if(this.selectedReservePiece && this.selectedReservePiece.id == pieceOnReservePlayer1[i].id){
                    pieceElement.classList.add('selected-piece');
                    this.selectedReservePieceRepresentation = pieceElement;
                }else{
                    pieceElement.classList.remove('selected-piece');

                }
                slotLeft[i].appendChild(pieceElement);
                pieceElement.addEventListener('click', () => {
                    if(this.canSelectPiece(pieceOnReservePlayer1[i].ownerId)){
                        if(this.selectedReservePiece == pieceOnReservePlayer1[i]){
                            pieceElement.classList.remove('selected-piece')
                            this.selectedReservePiece = null ;
                        }else{
                        if(this.selectedReservePiece && this.selectedReservePieceRepresentation) {
                            this.selectedReservePieceRepresentation.classList.remove('selected-piece');
                        }
                        this.selectedReservePiece = pieceOnReservePlayer1[i];
                        this.selectedReservePieceRepresentation = pieceElement;
                        console.log("Selected reserve piece ID:", this.selectedReservePiece.id);
                        this.selected = null;
                        pieceElement.classList.add('selected-piece');
                        }
                        
                    }
                });
                //pieceElement.addEventListener('dblclick', async () => {
                //    if(pieceOnReservePlayer1[i].ownerId == this.currentPlayerId){
                //        this.selectedReservePiece = pieceOnReservePlayer1[i];
                //        console.log("Selected reserve piece ID:", this.selectedReservePiece.id);
                //        this.selected = null;
                //        pieceElement.classList.add('selected-piece');
                //        const  result = await API.send('makeMoove', {
                //            gameId:this.idOfMyGame,
                //            piece: this.selectedReservePiece.id,
                //            moove: "ROTATE_RIGHT",
                //            x: null,
                //            y: null
                //        }
                //    );
                //    if (result) this.render(result);
                //    }
                //});
            }
        }

        for(let i = 0; i < slotRight.length; i++){
            slotRight[i].innerHTML = '';
            if(pieceOnReservePlayer2[i]){
                const pieceElement = document.createElement('img');
                pieceElement.src ="../assets/pyramideBleu.png";
                pieceElement.classList.add('imgForGame');


                pieceElement.classList.add('piece');
                if(this.selectedReservePiece && this.selectedReservePiece.id == pieceOnReservePlayer2[i].id){
                    pieceElement.classList.add('selected-piece');
                    this.selectedReservePieceRepresentation = pieceElement;

                }else{
                    pieceElement.classList.remove('selected-piece');

                }
                //pieceElement.classList.add('player-2');
                //pieceElement.innerText = pieceOnReservePlayer2[i].name.substring(0, 2);
                pieceElement.dataset.id = pieceOnReservePlayer2[i].id;
                const orientation = pieceOnReservePlayer2[i].orientation ;
                let rotation = 0;
                if (orientation === "E") rotation = 90;
                else if (orientation === "S") rotation = 180;
                else if (orientation === "W") rotation = 270;
                pieceElement.style.transform = `rotate(${rotation}deg)`;
                slotRight[i].appendChild(pieceElement);
                pieceElement.addEventListener('click', () => {
                    console.log("bien cicker sur ma p")
                    if(this.canSelectPiece(pieceOnReservePlayer2[i].ownerId)){
                        if(this.selectedReservePiece == pieceOnReservePlayer2[i]){
                            pieceElement.classList.remove('selected-piece')
                            this.selectedReservePiece = null ;
                        }else{
                            if(this.selectedReservePiece && this.selectedReservePieceRepresentation) {
                                this.selectedReservePieceRepresentation.classList.remove('selected-piece');
                            }

                            this.selectedReservePiece = pieceOnReservePlayer2[i];
                            this.selectedReservePieceRepresentation = pieceElement;
                            console.log("Selected reserve piece ID:", this.selectedReservePiece.id);
                            this.selected = null;
                            pieceElement.classList.add('selected-piece');
                        }
                    }
                });
                //don't need the rotate with dbl click
                //pieceElement.addEventListener('dblclick', async () => {
                //    if(pieceOnReservePlayer2[i].ownerId == this.currentPlayerId){
                //        this.selectedReservePiece = pieceOnReservePlayer2[i];
                //        console.log("Selected reserve piece ID:", this.selectedReservePiece.id);
                //        this.selected = null;
                //        pieceElement.classList.add('selected-piece');
                //        const result = await API.send('makeMoove', {
                //            gameId:this.idOfMyGame,
                //            piece: this.selectedReservePiece.id,
                //            moove: "ROTATE_RIGHT",
                //            x: null,
                //            y: null
                //        }
                //    );
                //    if (result) this.render(result);
                //    }
                //});
            }

        }

        this.updateMobileReserveMenu(pieceOnReservePlayer1, pieceOnReservePlayer2);

        //this.selectedReservePiece = null;
        this.selected = null;
        if (end && winner) {
            this.showGameOverModal(winner);
        }

    },

    setupButtons: function() {
        const header = document.querySelector('.game-header');
        const commandDeck = document.getElementById('command-deck') || header;
        if (!header || !commandDeck) return;

        let btnEnd = document.getElementById('btn-end-turn');
        if (!btnEnd) {
            btnEnd = document.createElement('button');
            btnEnd.id = 'btn-end-turn';
            btnEnd.innerText = "FIRE LASER (End Turn)";
            btnEnd.className = "starketh-btn btn-fire";
            commandDeck.appendChild(btnEnd);
        }
        btnEnd.className = "starketh-btn btn-fire";
        btnEnd.onclick = async () => {
            if(this.roomId){
                SocketClient.endTurn(
                    this.roomId,
                );
                return;
            }

            const humanAction = window.LocalAiContext && window.LocalAiContext.enabled
                ? (
                    inferOpponentAction(
                        window.LocalAiContext.turnStartState,
                        this.latestLocalGameState,
                        Number(window.LocalAiContext.humanPlayerId)
                    ) ||
                    buildActionFromLastMove(
                        this.latestLocalGameState,
                        Number(window.LocalAiContext.humanPlayerId)
                    )
                )
                : null;

            const result = await API.send('endTurn', {
                gameId: this.idOfMyGame,
            });

            if (!result || result.error) {
                return;
            }

            this.selectedReservePiece = null;
            this.selectedReservePieceRepresentation = null;
            this.selected = null;
            this.render(result);

            if (window.LocalAiContext && window.LocalAiContext.enabled && humanAction) {
                await this.maybePlayAi(humanAction);
            }
        };

        let btnUndo = document.getElementById('btn-undo');
        if (!btnUndo) {
            btnUndo = document.createElement('button');
            btnUndo.id = 'btn-undo';
            btnUndo.innerText = "UNDO MOVE";
            btnUndo.className = "starketh-btn btn-undo";
            commandDeck.appendChild(btnUndo);
        }
        btnUndo.className = "starketh-btn btn-undo";
        btnUndo.style.backgroundColor = "";
        btnUndo.onclick = async () => {
            console.log("Undoing last move...");
            if(this.roomId){
                    SocketClient.undo(
                        this.roomId
                    );
                }else{
            const result = await API.send('undo',{
                gameId:this.idOfMyGame,
            }); 
            if (result) this.render(result);
        }
        };


        let btnRotateLeft = document.getElementById('btn-rotate-left');
        let btnRotateRight = document.getElementById('btn-rotate-right');

        btnRotateLeft.onclick = async () => {
            if(this.selectedReservePiece || this.selected){
                const piece = this.selectedReservePiece || this.selected;
                //we check if it's an online game local use http else socket( maybe a little rework need on this side)
                if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        piece.id,
                        "ROTATE_LEFT",
                        null,
                        null,
                    );
                    
                }else{
                    const result = await API.send('makeMoove', {
                        gameId:this.idOfMyGame,
                        piece: piece.id,
                        moove: "ROTATE_LEFT",
                        x: null,
                        y: null
                    });
                
                    if (result) 
                        this.selectedReservePiece = this.selectedReservePiece;
                        this.render(result);
                }
        }
        };

        btnRotateRight.onclick = async () => {
            if(this.selectedReservePiece || this.selected){

                const piece = this.selectedReservePiece || this.selected;
                if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        piece.id,
                        "ROTATE_RIGHT",
                        null,
                        null,
                    );
                    
                }else{
                    const result = await API.send('makeMoove', {
                        gameId:this.idOfMyGame,
                        piece: piece.id,
                        moove: "ROTATE_RIGHT",
                        x: null,
                        y: null
                    });
                
                    if (result) this.render(result);
                }
            }
        };

    },

    handleSquareClick: async function(x, y) {
        // reserve piece placement
        if(this.selectedReservePiece){

            console.log(`Placing reserve piece ID: ${this.selectedReservePiece.id} at (${x},${y})`);
            if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        this.selectedReservePiece.id,
                        "PUT",
                        x,
                        y,
                    );
                }else{
                    const result = await API.send('makeMoove', {
                        gameId:this.idOfMyGame,
                        piece: this.selectedReservePiece.id,
                        moove: "PUT",
                        x: x,
                        y: y
                    });
                    if (result) this.render(result);
                    this.selectedReservePiece = null;
                }
            }
        // first click
        if (!this.selected) {

            const clickedCase = document.querySelector(`.case[data-x="${x}"][data-y="${y}"]`);
            if (!clickedCase) return;

            const pieceElement = clickedCase.querySelector('.piece');

            if (pieceElement) {
                const pieceOwner = Number(pieceElement.dataset.owner);
                if (!this.canSelectPiece(pieceOwner)) {
                    console.log(`Action Blocked: It is Player ${this.currentPlayerId}'s turn.`);
                    return;
                }

                // capture name 
                const pieceName = pieceElement.innerText;

                this.selected = { x, y, id: pieceElement.dataset.id, name: pieceName };
                console.log("Selected Piece ID:", this.selected.id);
                if(this.selectedReservePiece){
                    this.selectedReservePiece = null ;
                    if (this.selectedReservePieceRepresentation) {
                        this.selectedReservePieceRepresentation.classList.remove('selected-piece');
                    }
                    this.selectedReservePieceRepresentation = null;
                }
                document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                clickedCase.classList.add('selected');
            }
        } 
        // second click
        else {
            const fromX = this.selected.x;
            const fromY = this.selected.y;
            const pieceId = this.selected.id;

            // check what was clicked
            const clickedCase = document.querySelector(`.case[data-x="${x}"][data-y="${y}"]`);
            if (!clickedCase) return;

            const targetPieceElement = clickedCase.querySelector('.piece');

            // rotation
            if (fromX === x && fromY === y) {
                console.log("Clicked self -> Rotating Right");
                if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        pieceId,
                        "ROTATE_RIGHT",
                        null,
                        null,
                    );
                }else{
                    const result = await API.send('makeMoove', { 
                        gameId:this.idOfMyGame,
                        piece: pieceId, 
                        moove: "ROTATE_RIGHT" 
                    });
                    if (result) this.render(result);
                    return;
            }
            }

            // swap
            if (targetPieceElement) {
                const targetOwner = Number(targetPieceElement.dataset.owner);
                if (this.canSelectPiece(targetOwner)) {
                    console.log("Clicked friendly piece -> Attempting Swap");
                    if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        pieceId,
                        "SWAP_WITH_SCARAB",
                        null,
                        null,
                    );
                }else{
                    const result = await API.send('makeMoove', { 
                        gameId:this.idOfMyGame,
                        piece: pieceId, 
                        moove: "SWAP_WITH_SCARAB" 
                    });

                    if (result) {
                        this.selected = null;
                        this.render(result);
                    } else {
                        console.log("Swap invalid or rejected. Changing selection.");
                        this.selected = { x, y, id: targetPieceElement.dataset.id };
                        document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                        clickedCase.classList.add('selected');
                    }
                    return;
                }
                }
            }

            // movement
            let moveCommand = "";
            const dx = x - fromX;
            const dy = y - fromY;

            if (dx === 0 && dy === -1) moveCommand = "UP";
            else if (dx === 0 && dy === 1) moveCommand = "DOWN";
            else if (dx === -1 && dy === 0) moveCommand = "LEFT";
            else if (dx === 1 && dy === 0) moveCommand = "RIGHT";
            else {
                console.warn("Invalid move: 1 step orthogonal only.");
                this.selected = null;
                document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                return; 
            }

            console.log(`Sending Move: ${moveCommand}`);
            console.log("roomid",this.roomId);

            if(this.roomId){
                    SocketClient.makeMove(
                        this.roomId,
                        pieceId,
                        moveCommand,
                        null,
                        null,
                    );
                }else{
                     const result = await API.send('makeMoove', { 
                         gameId:this.idOfMyGame,
                         piece: pieceId, 
                         moove: moveCommand 
                     });

                     if (result) {
                         this.selected = null;
                         this.render(result);
                     }
                }
            }
    },
    

};

function findLocalAiSetupPiece(gameState, ownerId, pieceType) {
    const board = getNestedValue(gameState, ['game', 'board', 'board'], []);
    for (let y = 0; y < board.length; y += 1) {
        const row = board[y] || [];
        for (let x = 0; x < row.length; x += 1) {
            const cell = row[x] || null;
            const piece = cell && cell.piece ? cell.piece : null;
            if (!piece) continue;

            const type = piece.type || '';
            const name = piece.name || '';
            const matchesType = type === pieceType || name.indexOf(pieceType) !== -1;
            if (Number(piece.ownerId) === Number(ownerId) && matchesType) {
                return {
                    piece: piece,
                    x: x,
                    y: y,
                    cell: engineToSpecCell(x, y),
                };
            }
        }
    }
    return null;
}

function buildLocalAiSetupDictionary(gameState) {
    const unwrappedState = unwrapGameState(gameState);
    const sphinx = findLocalAiSetupPiece(unwrappedState, 1, 'Sphinx');
    const pharaoh = findLocalAiSetupPiece(unwrappedState, 1, 'Pharaoh');
    const scarab = findLocalAiSetupPiece(unwrappedState, 1, 'Scarab');

    if (!sphinx || !pharaoh || !scarab) {
        console.error('[LOCAL AI] Cannot build setup dictionary from local game state.', {
            sphinx: !!sphinx,
            pharaoh: !!pharaoh,
            scarab: !!scarab,
        });
        return null;
    }

    return {
        sphinx: sphinx.cell,
        pharaoh: pharaoh.cell,
        scarab: {
            position: scarab.cell,
            orientation: scarab.piece && scarab.piece.orientation === 'N' ? 0 : 9,
        },
    };
}

function clearLocalAiContext(resetAiService) {
    window.LocalAiContext = {
        enabled: false,
        humanPlayerId: 1,
        aiPlayerId: 2,
        aiBusy: false,
        turnStartState: null,
    };

    if (resetAiService && window.API && typeof API.sendTo === 'function') {
        API.sendTo('ai', 'reset').catch(function (error) {
            console.warn('[LOCAL AI] AI reset failed:', error);
        });
    }
}

async function startLocalAiMatch() {
    console.log('Local AI Game Clicked');

    if (typeof clearOnlineMatchContext === 'function') {
        clearOnlineMatchContext();
    }

    const gameState = await API.send('createGame');
    if (!gameState) {
        console.error('[LOCAL AI] Could not create local game.');
        clearLocalAiContext(false);
        return false;
    }

    const unwrappedState = unwrapGameState(gameState);
    const setupDictionary = buildLocalAiSetupDictionary(unwrappedState);
    if (!setupDictionary) {
        clearLocalAiContext(false);
        return false;
    }

    const setupResult = await API.sendTo('ai', 'setup', {
        setupDictionnary: JSON.stringify(setupDictionary),
        isFirstPlayer: false,
    });

    if (!setupResult || setupResult.error || setupResult.ok === false) {
        console.error('[LOCAL AI] AI setup failed:', setupResult);
        clearLocalAiContext(false);
        return false;
    }

    window.LocalAiContext = {
        enabled: true,
        humanPlayerId: 1,
        aiPlayerId: 2,
        aiBusy: false,
        turnStartState: cloneStateSnapshot(unwrappedState),
    };

    GameRenderer.roomId = null;
    GameRenderer.playerOnlineId = null;
    GameRenderer.selected = null;
    GameRenderer.selectedReservePiece = null;
    GameRenderer.selectedReservePieceRepresentation = null;
    GameRenderer.render(gameState);

    if (typeof showScreen === 'function') {
        showScreen('game');
    }

    return true;
}

window.GameRenderer = GameRenderer;
window.LocalAiContext = window.LocalAiContext || {
    enabled: false,
    humanPlayerId: 1,
    aiPlayerId: 2,
    aiBusy: false,
    turnStartState: null,
};
window.clearLocalAiContext = clearLocalAiContext;
window.startLocalAiMatch = startLocalAiMatch;
