const GameControler = require("./gameControler");

let waiting = null;
let waitingUserName = null;

const onlineUsers = new Map();
const pendingChallengeRooms = new Map();
const roomIdWithGame = {};
const socketIdMatchPlayerId = new Map();
const socketRoomMap = new Map();
const roomMembers = new Map();
const roomIdWithInterval = {};
const finalizedRooms = new Set();
const allowedEmotes = new Set(['respect', 'taunt', 'panic', 'rage', 'mind_trick']);

const onlineGameControler = new GameControler();

function registerPlayerInRoom(roomId, socket, username, playerId) {
    socket.username = username;
    socket.join(roomId);
    socketRoomMap.set(socket.id, roomId);
    socketIdMatchPlayerId.set(socket.id, playerId);

    if (!roomMembers.has(roomId)) {
        roomMembers.set(roomId, new Map());
    }

    roomMembers.get(roomId).set(socket.id, { socket, username, playerId });
}

function clearSocketState(socketId) {
    socketRoomMap.delete(socketId);
    socketIdMatchPlayerId.delete(socketId);
}

function cleanupRoom(roomId) {
    stopRoomTimer(roomId);
    const members = roomMembers.get(roomId);
    if (members) {
        for (const [memberSocketId, member] of members.entries()) {
            clearSocketState(memberSocketId);
            if (member.socket?.data) {
                member.socket.data.currentGameRoomId = null;
            }
            try {
                member.socket.leave(roomId);
            } catch (err) {
                console.warn(`[ENGINE] Failed to remove socket ${memberSocketId} from ${roomId}:`, err.message);
            }
        }
    }

    roomMembers.delete(roomId);
    delete roomIdWithGame[roomId];
    finalizedRooms.delete(roomId);
}

async function handleMatchAbandonment(socket) {
    const roomId = socketRoomMap.get(socket.id);
    if (!roomId) return;
    if (finalizedRooms.has(roomId)) return;
    finalizedRooms.add(roomId);

    const gameState = roomIdWithGame[roomId];
    const members = roomMembers.get(roomId);
    const quitter = members ? members.get(socket.id) : null;

    if (!gameState || !members || !quitter) {
        cleanupRoom(roomId);
        return;
    }

    members.delete(socket.id);
    clearSocketState(socket.id);
    if (socket.data) {
        socket.data.currentGameRoomId = null;
    }
    try {
        socket.leave(roomId);
    } catch (err) {
        console.warn(`[ENGINE] Failed to remove abandoning socket ${socket.id} from ${roomId}:`, err.message);
    }

    const remaining = Array.from(members.values())[0];
    if (!remaining) {
        cleanupRoom(roomId);
        return;
    }

    try {
        const eloData = await onlineGameControler.saveAbandonmentResult(remaining.username, quitter.username);

        remaining.socket.emit('matchAbandoned', {
            roomId,
            compensation: eloData?.remainingPlayer?.compensation ?? 1,
            eloData
        });

        if (eloData) {
            remaining.socket.emit('eloUpdate', {
                winner: eloData.remainingPlayer,
                loser: eloData.abandonedPlayer
            });
        }
    } catch (err) {
        console.error('[ENGINE] Abandonment compensation failed:', err.message);
        remaining.socket.emit('matchAbandoned', {
            roomId,
            compensation: 1
        });
    }

    cleanupRoom(roomId);
}

async function finalizeCompletedRoom(io, roomId, finalTurnPayload = null, eloDataPromise = null) {
    if (!roomId || finalizedRooms.has(roomId)) return;
    finalizedRooms.add(roomId);

    const gameState = roomIdWithGame[roomId];
    if (!gameState) {
        cleanupRoom(roomId);
        return;
    }

    const payload = finalTurnPayload || {
        gameState,
        laserPath: [],
        removedPiece: null,
    };

    io.to(roomId).emit('turnEnd', payload);

    try {
        const eloData = await (eloDataPromise || onlineGameControler.saveGameResult(gameState));
        if (eloData) {
            io.to(roomId).emit('eloUpdate', eloData);
        }
    } catch (err) {
        console.error('[ENGINE] Completed match save failed:', err.message);
    } finally {
        cleanupRoom(roomId);
    }
}

function emitPlayerTimer(io, roomId) {
    if (finalizedRooms.has(roomId)) {
        return;
    }

    const gameState = roomIdWithGame[roomId];
    if (!gameState) {
        return;
    }

    gameState.syncPlayerTimers();
    io.to(roomId).emit("playerTimerUpdated", {
        roomId,
        currentPlayer: gameState.getCurrentPlayer(),
        playerTimers: gameState.playerTimers,
        gameState,
    });
}

function stopRoomTimer(roomId) {
    if (roomIdWithInterval[roomId]) {
        clearInterval(roomIdWithInterval[roomId]);
        delete roomIdWithInterval[roomId];
    }
}

function startRoomTimer(io, roomId) {
    stopRoomTimer(roomId);
    emitPlayerTimer(io, roomId);

    roomIdWithInterval[roomId] = setInterval(async () => {
        if (finalizedRooms.has(roomId)) {
            return;
        }

        const gameState = roomIdWithGame[roomId];
        if (!gameState) {
            stopRoomTimer(roomId);
            return;
        }

        emitPlayerTimer(io, roomId);

        if (gameState.isEnd() || gameState.getWinner()) {
            await finalizeCompletedRoom(io, roomId, {
                gameState,
                laserPath: [],
                removedPiece: null,
            });
        }
    }, 1000);
}

function init(io) {
    io.on('connection', (socket) => {
        console.log('[ENGINE] connection with socket', socket.id);

        socket.on('findMatch', (userName) => {
            socket.username = userName;

            if (waiting && waiting !== socket && waitingUserName !== userName) {
                const roomId = `room-${waiting.id}-${socket.id}`;
                const gamestate = onlineGameControler.createOnlineGame(waiting.id, socket.id, waitingUserName, userName, {
                    isPrivateMatch: false
                });

                registerPlayerInRoom(roomId, waiting, waitingUserName, 1);
                registerPlayerInRoom(roomId, socket, userName, 2);

                roomIdWithGame[roomId] = gamestate;
                waiting.data.currentGameRoomId = roomId;
                socket.data.currentGameRoomId = roomId;
                io.to(roomId).emit('matchFound', { gamestate, roomId });
                startRoomTimer(io, roomId);
                waiting = null;
                waitingUserName = null;
                return;
            }

            waiting = socket;
            waitingUserName = userName;
        });

        socket.on('makeMove', (roomId, pieceId, move, x, y) => {
            const gameState = roomIdWithGame[roomId];
            if (!gameState) return;

            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if (currentPlayer.id === socketIdMatchPlayerId.get(socket.id)) {
                const result = onlineGameControler.makeMove(pieceId, move, x, y, null, null, gameState);
                roomIdWithGame[roomId] = result;
                io.to(roomId).emit('moveDone', { result });
            } else {
                socket.emit('notAllow');
            }
        });

        socket.on('endTurn', async (roomId) => {
            const gameState = roomIdWithGame[roomId];
            if (!gameState) return;

            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if (currentPlayer.id !== socketIdMatchPlayerId.get(socket.id)) {
                socket.emit('notAllow');
                return;
            }

            const outcome = onlineGameControler.endTurn(null, gameState);
            const isGameOver = outcome && outcome.eloDataPromise;
            const result = isGameOver ? outcome.result : outcome;

            if (isGameOver) {
                await finalizeCompletedRoom(io, roomId, result, outcome.eloDataPromise);
                return;
            }

            io.to(roomId).emit('turnEnd', result);
        });

        socket.on('undo', (roomId) => {
            const gameState = roomIdWithGame[roomId];
            if (!gameState) return;

            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if (currentPlayer.id === socketIdMatchPlayerId.get(socket.id)) {
                const result = onlineGameControler.undoLastMove(null, gameState);
                io.to(roomId).emit('undoDone', result);
            } else {
                socket.emit('notAllow');
            }
        });

        socket.on('abandonMatch', async (roomId) => {
            const registeredRoomId = socketRoomMap.get(socket.id);
            if (!registeredRoomId || registeredRoomId !== roomId) return;

            await handleMatchAbandonment(socket);
        });

        socket.on('emitEmote', (roomId, emoteId) => {
            const registeredRoomId = socketRoomMap.get(socket.id);
            if (!registeredRoomId || registeredRoomId !== roomId) return;
            if (!roomIdWithGame[roomId] || !allowedEmotes.has(emoteId)) return;

            const senderPlayerId = socketIdMatchPlayerId.get(socket.id);
            if (!senderPlayerId) return;

            io.to(roomId).emit('emoteReceived', {
                roomId,
                emoteId,
                senderUsername: socket.username || null,
                senderPlayerId
            });
        });

        socket.on('joinChallenge', (challengeRoomId, userName) => {
            socket.username = userName;

            if (pendingChallengeRooms.has(challengeRoomId)) {
                const first = pendingChallengeRooms.get(challengeRoomId);
                pendingChallengeRooms.delete(challengeRoomId);

                const roomId = challengeRoomId;
                const gamestate = onlineGameControler.createOnlineGame(first.socket.id, socket.id, first.userName, userName, {
                    isPrivateMatch: true
                });

                registerPlayerInRoom(roomId, first.socket, first.userName, 1);
                registerPlayerInRoom(roomId, socket, userName, 2);

                roomIdWithGame[roomId] = gamestate;
                first.socket.data.currentGameRoomId = roomId;
                socket.data.currentGameRoomId = roomId;
                console.log(`[CHALLENGE] Game created for room ${roomId}: ${first.userName} vs ${userName}`);
                io.to(roomId).emit('matchFound', { gamestate, roomId });
                startRoomTimer(io, roomId);
                return;
            } else {
                // if first player —> wait for opponent
                pendingChallengeRooms.set(challengeRoomId, { socket, userName });
                console.log(`[CHALLENGE] ${userName} waiting in room ${challengeRoomId}`);
            }
        });

        socket.on('authenticateSocket', (username) => {
            if (username) {
                onlineUsers.set(username, socket.id);
                socket.username = username;
                console.log(`[USER CONNECTED]: ${username} is online (Socket: ${socket.id})`);
            }
        });

        socket.on('disconnect', async () => {
            if (waiting && waiting.id === socket.id) {
                waiting = null;
                waitingUserName = null;
                return;
            }

            for (const [challengeRoomId, data] of pendingChallengeRooms.entries()) {
                if (data.socket.id === socket.id) {
                    pendingChallengeRooms.delete(challengeRoomId);
                    break;
                }
            }

            await handleMatchAbandonment(socket);

            if (socket.username) {
                onlineUsers.delete(socket.username);
                console.log(`[USER DISCONNECTED]: ${socket.username} went offline.`);
            }
        });
    });
}




module.exports = { init, onlineUsers }
