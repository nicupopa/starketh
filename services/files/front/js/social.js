let socialSocket = null;

function getSocialSocketUrl() {
    return window.StarkethRuntime && typeof window.StarkethRuntime.socketUrl === 'function'
        ? window.StarkethRuntime.socketUrl('/social')
        : '/social';
}

function connectSocialSocket() {
    if (socialSocket) return;
    const token = window.currentAccessToken;
    if (!token) return;

    socialSocket = io(getSocialSocketUrl(), {
        auth: { token },
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000
    });

    socialSocket.on('connect', () => {
        console.log('[SocialSocket] Connected:', socialSocket.id);
    });

    socialSocket.on('connect_error', (err) => {
        console.error('[SocialSocket] Connection error:', err.message);
    });

    // friend on/off
    socialSocket.on('friendOnline', ({ username }) => {
        console.log(`[SocialSocket] ${username} is now online`);
        SocialSocket._trigger('friendOnline', username);
    });

    socialSocket.on('friendOffline', ({ username }) => {
        console.log(`[SocialSocket] ${username} went offline`);
        SocialSocket._trigger('friendOffline', username);
    });

    // f req accepted
    socialSocket.on('friendRequestAccepted', ({ byUsername }) => {
        console.log(`[SocialSocket] ${byUsername} accepted your friend request`);
        SocialSocket._trigger('friendRequestAccepted', byUsername);
    });

    socialSocket.on('achievementUnlocked', ({ achievementId }) => {
        console.log(`[SocialSocket] Achievement unlocked: ${achievementId}`);
        SocialSocket._trigger('achievementUnlocked', achievementId);
    });

    // challenge events
    socialSocket.on('incomingChallenge', ({ fromUsername }) => {
        console.log(`[SocialSocket] Incoming challenge from ${fromUsername}`);
        SocialSocket._trigger('incomingChallenge', fromUsername);
    });

    socialSocket.on('challengeReady', ({ challengeRoomId }) => {
        console.log(`[SocialSocket] Challenge ready — joining room ${challengeRoomId}`);
        // notify ui
        SocialSocket._trigger('challengeReady', { challengeRoomId });
        // both players join room
        if (window.SocketClient) {
            SocketClient.connectEngine();
            SocketClient.joinChallenge(challengeRoomId, window.currentUser);
        }
    });

    socialSocket.on('challengeDeclined', ({ byUsername }) => {
        console.log(`[SocialSocket] ${byUsername} declined your challenge`);
        SocialSocket._trigger('challengeDeclined', byUsername);
    });

    socialSocket.on('challengeCancelled', ({ byUsername }) => {
        console.log(`[SocialSocket] Challenge from ${byUsername} was cancelled`);
        SocialSocket._trigger('challengeCancelled', byUsername);
    });

    socialSocket.on('challengeFailed', ({ reason, toUsername }) => {
        console.warn(`[SocialSocket] Challenge failed (${reason}) for ${toUsername}`);
        SocialSocket._trigger('challengeFailed', { reason, toUsername });
    });
}

function disconnectSocialSocket() {
    if (socialSocket) {
        socialSocket.disconnect();
        socialSocket = null;
    }
}

// event bus for ui callback
const _listeners = {};
const _pendingEvents = {};
const QUEUED_EVENTS = new Set([
    'incomingChallenge',
    'challengeReady',
    'challengeDeclined',
    'challengeCancelled',
    'challengeFailed'
]);

const SocialSocket = {
    connect: connectSocialSocket,
    disconnect: disconnectSocialSocket,

    sendChallenge: function(toUsername) {
        console.log('sending challenge to ',toUsername);
        if (socialSocket) socialSocket.emit('sendChallenge', toUsername);
    },
    acceptChallenge: function(fromUsername) {
        if (socialSocket) socialSocket.emit('acceptChallenge', fromUsername);
    },
    declineChallenge: function(fromUsername) {
        if (socialSocket) socialSocket.emit('declineChallenge', fromUsername);
    },
    cancelChallenge: function(toUsername) {
        if (socialSocket) socialSocket.emit('cancelChallenge', toUsername);
    },

    on: function(event, cb) {
        if (!_listeners[event]) _listeners[event] = [];
        _listeners[event].push(cb);
        if (_pendingEvents[event] && _pendingEvents[event].length > 0) {
            const queuedEvents = _pendingEvents[event].splice(0);
            queuedEvents.forEach(data => cb(data));
        }
    },
    _trigger: function(event, data) {
        if (_listeners[event] && _listeners[event].length > 0) {
            _listeners[event].forEach(cb => cb(data));
            return;
        }

        if (QUEUED_EVENTS.has(event)) {
            if (!_pendingEvents[event]) _pendingEvents[event] = [];
            _pendingEvents[event].push(data);
        }
    }
};

window.addEventListener('beforeunload', () => {
    disconnectSocialSocket();
});
