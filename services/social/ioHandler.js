const { validateToken } = require('./authMiddleware');
const logic = require('./logic');

// username -> socket
const onlineUsers = new Map();

// challenger username -> { targetUsername, challengerSocket }
const pendingChallenges = new Map();

function init(io) {
    io.on('connection', (socket) => {
        console.log('try to connect');
        // validate JWT 
        let username;
        let playerId;
        console.log(socket.handshake.auth);
        try {
            const decoded = validateToken(socket.handshake.auth.token
                ? `Bearer ${socket.handshake.auth.token}`
                : null);
            username = decoded.username;
            playerId = decoded.playerId;
        } catch (err) {
            console.log('[SOCIAL] Rejected unauthenticated socket connection',err.message);
            socket.disconnect(true);
            return;
        }
        console.log('iciii dans social ');
        console.log(`[SOCIAL] ${username} connected (socket: ${socket.id})`);

        // register user as online
        onlineUsers.set(username, socket);

        // notify all online friends that this user is online
        notifyFriends(username, playerId, 'friendOnline', { username });

        // send callenge
        socket.on('sendChallenge', (toUsername) => {
            if (!onlineUsers.has(toUsername)) {
                return socket.emit('challengeFailed', { reason: 'offline', toUsername });
            }
            if (toUsername === username) {
                return socket.emit('challengeFailed', { reason: 'invalid', toUsername });
            }

            // store pending challenge
            pendingChallenges.set(username, { targetUsername: toUsername, socket });
            console.log(`[SOCIAL] Challenge sent: ${username} -> ${toUsername}`);

            const targetSocket = onlineUsers.get(toUsername);
            targetSocket.emit('incomingChallenge', { fromUsername: username });
        });

        // accept challenge
        socket.on('acceptChallenge', (fromUsername) => {
            const challenge = pendingChallenges.get(fromUsername);

            if (!challenge || challenge.targetUsername !== username) {
                return socket.emit('challengeFailed', { reason: 'no_pending', fromUsername });
            }

            const challengeRoomId = `challenge-${Date.now()}-${fromUsername}-${username}`;
            pendingChallenges.delete(fromUsername);

            console.log(`[SOCIAL] Challenge accepted: ${fromUsername} vs ${username}, room: ${challengeRoomId}`);

            // tell both players to join the room
            challenge.socket.emit('challengeReady', { challengeRoomId });
            socket.emit('challengeReady', { challengeRoomId });
        });

        // decine challenge
        socket.on('declineChallenge', (fromUsername) => {
            pendingChallenges.delete(fromUsername);

            const challengerSocket = onlineUsers.get(fromUsername);
            if (challengerSocket) {
                challengerSocket.emit('challengeDeclined', { byUsername: username });
            }
        });

        // cancel
        socket.on('cancelChallenge', (toUsername) => {
            pendingChallenges.delete(username);

            const targetSocket = onlineUsers.get(toUsername);
            if (targetSocket) {
                targetSocket.emit('challengeCancelled', { byUsername: username });
            }
        });

        // disconnect
        socket.on('disconnect', () => {
            console.log(`[SOCIAL] ${username} disconnected`);
            onlineUsers.delete(username);

            // cancel any pending challenge the user sent
            if (pendingChallenges.has(username)) {
                const { targetUsername } = pendingChallenges.get(username);
                pendingChallenges.delete(username);
                const targetSocket = onlineUsers.get(targetUsername);
                if (targetSocket) {
                    targetSocket.emit('challengeCancelled', { byUsername: username });
                }
            }

            // cancel any pending challenge for this user
            for (const [challenger, data] of pendingChallenges.entries()) {
                if (data.targetUsername === username) {
                    pendingChallenges.delete(challenger);
                    const challengerSocket = onlineUsers.get(challenger);
                    if (challengerSocket) {
                        challengerSocket.emit('challengeFailed', { reason: 'offline', toUsername: username });
                    }
                }
            }

            // notify friends -> user offline
            notifyFriends(username, playerId, 'friendOffline', { username });
        });
    });
}

// emit event to each friend that user is online
async function notifyFriends(username, playerId, event, payload) {
    try {
        const friends = await logic.getFriends(playerId, onlineUsers);
        for (const friend of friends) {
            const friendSocket = onlineUsers.get(friend.username);
            if (friendSocket) {
                friendSocket.emit(event, payload);
            }
        }
    } catch (err) {
        console.error(`[SOCIAL] notifyFriends failed for ${username}:`, err.message);
    }
}

// socket event for specific user
function notifyUser(username, event, payload) {
    const userSocket = onlineUsers.get(username);
    if (userSocket) userSocket.emit(event, payload);
}

module.exports = { init, onlineUsers, notifyUser };
