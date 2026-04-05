const { validateToken } = require('./authMiddleware');
const logic = require('./logic');

// username -> Set<socket>
const onlineUsers = new Map();

// challenger username -> { targetUsername, socket }
const pendingChallenges = new Map();

function getUserSockets(username) {
    return onlineUsers.get(username) || new Set();
}

function getAnySocket(username) {
    const sockets = getUserSockets(username);
    return sockets.values().next().value || null;
}

function emitToUser(username, event, payload) {
    const sockets = getUserSockets(username);
    for (const targetSocket of sockets) {
        targetSocket.emit(event, payload);
    }
}

function init(io) {
    io.on('connection', (socket) => {
        let username;
        let playerId;
        try {
            const decoded = validateToken(socket.handshake.auth.token
                ? `Bearer ${socket.handshake.auth.token}`
                : null);
            username = decoded.username;
            playerId = decoded.playerId;
        } catch (err) {
            console.log('[SOCIAL] Rejected unauthenticated socket connection', err.message);
            socket.disconnect(true);
            return;
        }

        console.log(`[SOCIAL] ${username} connected (socket: ${socket.id})`);

        const wasOffline = !onlineUsers.has(username);
        const sockets = getUserSockets(username);
        sockets.add(socket);
        onlineUsers.set(username, sockets);

        if (wasOffline) {
            notifyFriends(username, playerId, 'friendOnline', { username });
        }

        socket.on('sendChallenge', (toUsername) => {
            if (!onlineUsers.has(toUsername)) {
                return socket.emit('challengeFailed', { reason: 'offline', toUsername });
            }
            if (toUsername === username) {
                return socket.emit('challengeFailed', { reason: 'invalid', toUsername });
            }

            pendingChallenges.set(username, { targetUsername: toUsername, socket });
            console.log(`[SOCIAL] Challenge sent: ${username} -> ${toUsername}`);

            emitToUser(toUsername, 'incomingChallenge', { fromUsername: username });
        });

        socket.on('acceptChallenge', (fromUsername) => {
            const challenge = pendingChallenges.get(fromUsername);

            if (!challenge || challenge.targetUsername !== username) {
                return socket.emit('challengeFailed', { reason: 'no_pending', fromUsername });
            }

            const challengeRoomId = `challenge-${Date.now()}-${fromUsername}-${username}`;
            pendingChallenges.delete(fromUsername);

            console.log(`[SOCIAL] Challenge accepted: ${fromUsername} vs ${username}, room: ${challengeRoomId}`);

            challenge.socket.emit('challengeReady', { challengeRoomId });
            socket.emit('challengeReady', { challengeRoomId });
        });

        socket.on('declineChallenge', (fromUsername) => {
            pendingChallenges.delete(fromUsername);
            emitToUser(fromUsername, 'challengeDeclined', { byUsername: username });
        });

        socket.on('cancelChallenge', (toUsername) => {
            pendingChallenges.delete(username);
            emitToUser(toUsername, 'challengeCancelled', { byUsername: username });
        });

        socket.on('disconnect', () => {
            console.log(`[SOCIAL] ${username} disconnected (socket: ${socket.id})`);

            const userSockets = onlineUsers.get(username);
            if (userSockets) {
                userSockets.delete(socket);
                if (userSockets.size === 0) {
                    onlineUsers.delete(username);
                } else {
                    onlineUsers.set(username, userSockets);
                }
            }

            if (pendingChallenges.has(username)) {
                const { targetUsername } = pendingChallenges.get(username);
                pendingChallenges.delete(username);
                emitToUser(targetUsername, 'challengeCancelled', { byUsername: username });
            }

            for (const [challenger, data] of pendingChallenges.entries()) {
                if (data.targetUsername === username) {
                    pendingChallenges.delete(challenger);
                    emitToUser(challenger, 'challengeFailed', { reason: 'offline', toUsername: username });
                }
            }

            if (!onlineUsers.has(username)) {
                notifyFriends(username, playerId, 'friendOffline', { username });
            }
        });
    });
}

async function notifyFriends(username, playerId, event, payload) {
    try {
        const friends = await logic.getFriends(playerId, onlineUsers);
        for (const friend of friends) {
            console.log('notify friend ', friend.username, ' with event ', event);
            emitToUser(friend.username, event, payload);
        }
    } catch (err) {
        console.error(`[SOCIAL] notifyFriends failed for ${username}:`, err.message);
    }
}

function notifyUser(username, event, payload) {
    emitToUser(username, event, payload);
}

module.exports = { init, onlineUsers, notifyUser, getAnySocket };
