const GameControler = require("./gameControler");
const GameStates = require("./gameStates");


let waiting = null;
let waitingUserName = null;

// store online users
const onlineUsers = new Map();

// challengeRoomId -> { socket, username } for the first player to join
const pendingChallengeRooms = new Map();

//todo: matchmakeing with elo 

const onlineGameControler = new GameControler();
roomIdWithGame = {};
//here to avoid the other player to make a move but not a good solution just temp until finding a better way
socketIdMatchPlayerId = {};
function init(io) {
    io.on('connection', (socket) => {
        console.log("connection with socket ", socket.id);
        socket.on('findMatch', (userName) => {
            console.log(userName);
            if (waiting && waiting!= socket && waitingUserName != userName) {
                const roomId = `room-${waiting.id}-${socket.id}`;
                //to do on check après les token;
                //const token = socket.handshake.auth.token;
                waiting.join(roomId);
                socket.join(roomId);
                const gamestate = onlineGameControler.createOnlineGame(waiting.id, socket.id, waitingUserName, userName);
                console.log("online game init here is the game from the engine for the rom", roomId);
                //mathch here socket id with playerid
                socketIdMatchPlayerId[waiting.id] = 1;
                socketIdMatchPlayerId[socket.id] = 2;
                io.to(roomId).emit("matchFound", { gamestate, roomId });
                //stock roomId with there gamestate 
                roomIdWithGame[roomId] = gamestate;
                waiting = null;
            } else {
                waiting = socket;
                waitingUserName = userName;
            }

        });
        socket.on('makeMove', (roomId, pieceId, move, x, y, token) => {
            console.log("get the requeste for a move");
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            console.log("current player :", currentPlayer, "socketIdMatchPlayerId", socketIdMatchPlayerId[socket.id]);
            //check if the socket have the right to do the move
            if (currentPlayer.id == socketIdMatchPlayerId[socket.id]) {
                const result = onlineGameControler.makeMove(pieceId, move, x, y, null, null, gameState);
                roomIdWithGame[roomId] = result;
                console.log("result", result);
                io.to(roomId).emit('moveDone', { result })
            } else {
                io.to(roomId).emit('notAllow')
            }
        })

        socket.on('endTurn', async (roomId, token) => {
            console.log("want to end the turn");
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if (currentPlayer.id == socketIdMatchPlayerId[socket.id]) {
                const outcome = onlineGameControler.endTurn(null, gameState);

                // controller returns { result, eloDataPromise } on game-over, plain result otherwise
                const isGameOver = outcome && outcome.eloDataPromise;
                const result = isGameOver ? outcome.result : outcome;

                console.log(result);
                io.to(roomId).emit('turnEnd', result);

                // emit ELO update once the DB write resolves (networking stays in ioHandler)
                if (isGameOver) {
                    try {
                        const eloData = await outcome.eloDataPromise;
                        if (eloData) {
                            io.to(roomId).emit('eloUpdate', eloData);
                        }
                    } catch (err) {
                        console.error('[ENGINE] ELO update failed:', err.message);
                    }
                }
            } else {
                io.to(roomId).emit('notAllow');
            }
        });

        socket.on('undo', (roomId, token) => {
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if (currentPlayer.id == socketIdMatchPlayerId[socket.id]) {
                const result = onlineGameControler.undoLastMove(null, gameState);
                io.to(roomId).emit('undoDone', result);
            } else {
                io.to(roomId).emit('notAllow')
            }
        })

        // join a challenge (initiated by social service)
        socket.on('joinChallenge', (challengeRoomId, userName) => {
            if (pendingChallengeRooms.has(challengeRoomId)) {
                // if second player arriving —> create the game
                const first = pendingChallengeRooms.get(challengeRoomId);
                pendingChallengeRooms.delete(challengeRoomId);

                const roomId = challengeRoomId;
                first.socket.join(roomId);
                socket.join(roomId);

                const gamestate = onlineGameControler.createOnlineGame(first.socket.id, socket.id, first.userName, userName);
                socketIdMatchPlayerId[first.socket.id] = 1;
                socketIdMatchPlayerId[socket.id] = 2;
                roomIdWithGame[roomId] = gamestate;

                console.log(`[CHALLENGE] Game created for room ${roomId}: ${first.userName} vs ${userName}`);
                io.to(roomId).emit('matchFound', { gamestate, roomId });
            } else {
                // if first player —> wait for opponent
                pendingChallengeRooms.set(challengeRoomId, { socket, userName });
                console.log(`[CHALLENGE] ${userName} waiting in room ${challengeRoomId}`);
            }
        });

        // register when user lgos in
        socket.on('authenticateSocket', (username) => {
            if (username) {
                onlineUsers.set(username, socket.id);
                socket.username = username; // attach username to socker
                console.log(`[USER CONNECTED]: ${username} is online (Socket: ${socket.id})`);

                // todo: friend online notification
            }
        });


        socket.on('disconnect', () => {
            if (waiting && waiting.id === socket.id) {
                waiting = null;
                return;
            }
            if(roomId){
                const gameState = roomIdWithGame[roomId];
                //take the other player
                const playerId = socketIdMatchPlayerId[socket] == 1 ? 2:1;
                const result = onlineGameControler.setWinner(gameState,playerId);
                io.to(roomId).emit('playerDisconnected',result);
                delete roomIdWithGame[roomId];
            }

            // clean up pending challenege room
            for (const [roomId, data] of pendingChallengeRooms.entries()) {
                if (data.socket.id === socket.id) {
                    pendingChallengeRooms.delete(roomId);
                    break;
                }
            }

            if (socket.userName) {
                onlineUsers.delete(socket.username);
                console.log(`[USER DISCONNECTED]: ${socket.username} went offline.`);

                // todo (maybe): friend offline notif
            }
        });


    });
}




module.exports = { init, onlineUsers }