let currentRoomId = null;
const EMOTE_COOLDOWN_MS = 3000;
const EMOTE_CONFIG = {
    respect: { label: 'GG / Respect', codePoint: 0x1F91D },
    taunt: { label: 'Taunt / Waiting', codePoint: 0x1F971 },
    panic: { label: 'Panic / Mistake', codePoint: 0x1F4A6 },
    rage: { label: 'Rage', codePoint: 0x1F4A2 },
    mind_trick: { label: 'Mind Trick', codePoint: 0x1F300 }
};
let emoteCooldownTimer = null;
let lastLocalQuickEmote = {
    emoteId: null,
    timestamp: 0
};

window.addEventListener("roomIdChanged", (e) => {
    console.log("recu un nouveau rid", e.detail.rId);
    setCurrentRoomId(e.detail.rId);
});

function isOnlineMatchActive() {
    return Boolean(
        currentRoomId &&
        typeof GameRenderer !== 'undefined' &&
        GameRenderer.roomId &&
        GameRenderer.roomId === currentRoomId
    );
}

function getEmoteTray() {
    return document.getElementById('emote-tray');
}

function getQuickChatFloatingHost() {
    if (isIosNativePlatform()) {
        const overlayHost = document.getElementById('ios-match-emote-overlay');
        if (overlayHost) {
            return overlayHost;
        }
    }

    return getEmoteTray();
}

function getEmoteButtons() {
    const tray = getEmoteTray();
    return tray ? Array.from(tray.querySelectorAll('.emote-button')) : [];
}

function isIosNativePlatform() {
    if (window.StarkethRuntime && typeof window.StarkethRuntime.getPlatform === 'function') {
        return window.StarkethRuntime.getPlatform() === 'ios';
    }

    return Boolean(document.body && document.body.classList.contains('is-ios'));
}

function getLocalPlayerId() {
    if (typeof GameRenderer === 'undefined') return null;

    const playerId = Number(GameRenderer.playerOnlineId);
    return Number.isFinite(playerId) ? playerId : null;
}

function getQuickEmoteTone(senderPlayerId, explicitTone) {
    if (explicitTone) return explicitTone;

    const localPlayerId = getLocalPlayerId();
    const senderId = Number(senderPlayerId);

    if (Number.isFinite(senderId) && Number.isFinite(localPlayerId) && senderId === localPlayerId) {
        return 'local';
    }

    return 'remote';
}

function shouldSkipLocalEcho(payload) {
    if (!payload || !payload.emoteId) return false;

    const senderId = Number(payload.senderPlayerId);
    const localPlayerId = getLocalPlayerId();
    if (!Number.isFinite(senderId) || !Number.isFinite(localPlayerId) || senderId !== localPlayerId) {
        return false;
    }

    return lastLocalQuickEmote.emoteId === payload.emoteId &&
        Date.now() - lastLocalQuickEmote.timestamp < 1200;
}

function renderQuickChatFloatingEmote(payload, explicitTone) {
    if (!isIosNativePlatform() || !payload || !payload.emoteId) return;

    const tray = getEmoteTray();
    const floatingHost = getQuickChatFloatingHost();
    const config = EMOTE_CONFIG[payload.emoteId];
    if (!tray || !floatingHost || !config) return;

    floatingHost.querySelectorAll('.quick-chat-floating-emote').forEach((existingEmote) => existingEmote.remove());

    const tone = getQuickEmoteTone(payload.senderPlayerId, explicitTone);
    const emote = document.createElement('span');
    emote.className = `quick-chat-floating-emote quick-chat-floating-emote--${tone}`;
    emote.textContent = String.fromCodePoint(config.codePoint);
    emote.setAttribute('aria-label', `${config.label} quick chat emote`);
    emote.setAttribute('role', 'img');

    floatingHost.appendChild(emote);

    const removeEmote = () => emote.remove();
    emote.addEventListener('animationend', removeEmote, { once: true });
    setTimeout(removeEmote, 1700);
}

function resetEmoteCooldown() {
    const tray = getEmoteTray();
    if (emoteCooldownTimer) {
        clearTimeout(emoteCooldownTimer);
        emoteCooldownTimer = null;
    }
    if (tray) tray.classList.remove('is-cooling');
    getEmoteButtons().forEach((button) => {
        button.disabled = false;
    });
}

function setCurrentRoomId(roomId) {
    currentRoomId = roomId || null;
    syncEmoteTrayState();
    requestAnimationFrame(syncEmoteTrayState);
}

function getCurrentRoomId() {
    return currentRoomId;
}

function syncEmoteTrayState() {
    const tray = getEmoteTray();
    if (!tray) return;

    const shouldShow = isOnlineMatchActive();
    tray.classList.toggle('hidden', !shouldShow);
    tray.classList.toggle('is-visible', shouldShow);
    tray.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');

    getEmoteButtons().forEach((button) => {
        button.disabled = !shouldShow || tray.classList.contains('is-cooling');
    });

    if (!shouldShow) {
        resetEmoteCooldown();
    }
}

function clearOnlineMatchContext() {
    currentRoomId = null;
    if (typeof GameRenderer !== 'undefined') {
        GameRenderer.roomId = null;
        GameRenderer.playerOnlineId = null;
        if (typeof GameRenderer.resetInfoIconPlacement === 'function') {
            GameRenderer.resetInfoIconPlacement();
        }
    }
    syncEmoteTrayState();
}

function startEmoteCooldown() {
    const tray = getEmoteTray();
    if (!tray) return;

    if (emoteCooldownTimer) {
        clearTimeout(emoteCooldownTimer);
    }

    tray.classList.add('is-cooling');
    getEmoteButtons().forEach((button) => {
        button.disabled = true;
    });

    emoteCooldownTimer = setTimeout(() => {
        emoteCooldownTimer = null;
        tray.classList.remove('is-cooling');
        getEmoteButtons().forEach((button) => {
            button.disabled = !isOnlineMatchActive();
        });
    }, EMOTE_COOLDOWN_MS);
}

function sendEmote(emoteId) {
    if (!EMOTE_CONFIG[emoteId] || !isOnlineMatchActive()) return;

    try {
        SocketClient.emitEmote(currentRoomId, emoteId);
        lastLocalQuickEmote = {
            emoteId,
            timestamp: Date.now()
        };
        renderQuickChatFloatingEmote({
            roomId: currentRoomId,
            emoteId,
            senderPlayerId: getLocalPlayerId()
        }, 'local');
        startEmoteCooldown();
    } catch (err) {
        console.warn('[EMOTE] Unable to send emote:', err.message);
    }
}

function getEmoteAnchor(senderPlayerId) {
    const anchorSelector = Number(senderPlayerId) === 1 ? '.player-timer-left' : '.player-timer-right';
    return document.querySelector(anchorSelector);
}

function renderHologramEmote(payload) {
    if (!payload || payload.roomId !== currentRoomId || !isOnlineMatchActive()) return;

    const config = EMOTE_CONFIG[payload.emoteId];
    if (!config) return;

    if (!shouldSkipLocalEcho(payload)) {
        renderQuickChatFloatingEmote(payload);
    }

    const anchor = getEmoteAnchor(payload.senderPlayerId);
    if (!anchor) return;

    const emote = document.createElement('span');
    emote.className = `hologram-emote hologram-emote--player-${payload.senderPlayerId}`;
    emote.textContent = String.fromCodePoint(config.codePoint);
    emote.setAttribute('aria-label', `${config.label} emote`);
    emote.setAttribute('role', 'img');

    anchor.appendChild(emote);

    const removeEmote = () => emote.remove();
    emote.addEventListener('animationend', removeEmote, { once: true });
    setTimeout(removeEmote, 1800);
}

function bindEmoteTray() {
    const tray = getEmoteTray();
    if (!tray || tray.dataset.bound === 'true') return;

    tray.dataset.bound = 'true';
    tray.addEventListener('click', (event) => {
        const button = event.target.closest('.emote-button');
        if (!button || button.disabled) return;
        sendEmote(button.dataset.emoteId);
    });

    syncEmoteTrayState();
}

function showAbandonmentPrompt(compensation) {
    currentRoomId = null;
    syncEmoteTrayState();

    const quitModal = document.getElementById('modal-quit');
    if (quitModal) {
        quitModal.classList.add('hidden');
    }

    const message = document.getElementById('abandonment-message');
    if (message) {
        message.innerText = `Your opponent left the match. You have been awarded ${compensation} Elo.`;
    }

    if (typeof showScreen === 'function') {
        showScreen('abandonment');
    }
}


window.EmoteUI = {
    isOnlineMatchActive: isOnlineMatchActive,
    getCurrentRoomId: getCurrentRoomId,
    setCurrentRoomId: setCurrentRoomId,
    sync: syncEmoteTrayState,
    clearOnlineMatchContext: clearOnlineMatchContext,
    bind: bindEmoteTray,
    renderHologram: renderHologramEmote,
    renderQuickChatFloating: renderQuickChatFloatingEmote,
    showAbandonmentPrompt: showAbandonmentPrompt
};
window.isOnlineMatchActive = isOnlineMatchActive;
window.syncEmoteTrayState = syncEmoteTrayState;
window.clearOnlineMatchContext = clearOnlineMatchContext;
window.bindEmoteTray = bindEmoteTray;
window.renderHologramEmote = renderHologramEmote;
window.renderQuickChatFloatingEmote = renderQuickChatFloatingEmote;
window.showAbandonmentPrompt = showAbandonmentPrompt;
bindEmoteTray();
