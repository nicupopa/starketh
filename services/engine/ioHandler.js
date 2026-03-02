const GameControler = require("./gameControler");
const GameStates = require("./gameStates");


const waitingPool = [];
const waitingIndexById = new Map();

const BASE_ELO_GAP = 10;
const GAP_STEP = 10;
const GAP_STEP_MS = 5000;
const MAX_ELO_GAP = 200;

function getAllowedGap(entry){
    const waitedMs = Date.now() - entry.queuedAt;
    const steps = Math.floor(waitedMs / GAP_STEP_MS);
    return Math.min(MAX_ELO_GAP, BASE_ELO_GAP + steps * GAP_STEP);
}

function removeWaitingById(socketId){
    const index = waitingIndexById.get(socketId);
    if(index === undefined){
        return null;
    }
    const lastIndex = waitingPool.length - 1;
    const entry = waitingPool[index];
    if(index !== lastIndex){
        const lastEntry = waitingPool[lastIndex];
        waitingPool[index] = lastEntry;
        waitingIndexById.set(lastEntry.socket.id, index);
    }
    waitingPool.pop();
    waitingIndexById.delete(socketId);
    return entry;
}

function enqueueWaiting(entry){
    waitingIndexById.set(entry.socket.id, waitingPool.length);
    waitingPool.push(entry);
}

function findBestMatch(entry){
    let bestIndex = -1;
    let bestDiff = Infinity;
    const allowedForEntry = getAllowedGap(entry);
    for(let i = 0; i < waitingPool.length; i++){
        const candidate = waitingPool[i];
        if(candidate.socket.id === entry.socket.id){
            continue;
        }
        const diff = Math.abs(candidate.elo - entry.elo);
        if(diff > allowedForEntry){
            continue;
        }
        const allowedForCandidate = getAllowedGap(candidate);
        if(diff > allowedForCandidate){
            continue;
        }
        if(diff < bestDiff){
            bestDiff = diff;
            bestIndex = i;
            if(bestDiff === 0){
                break;
            }
        }
    }
    if(bestIndex === -1){
        return null;
    }
    const match = waitingPool[bestIndex];
    removeWaitingById(match.socket.id);
    return match;
}

const onlineGameControler = new GameControler();
roomIdWithGame = {};
//here to avoid the other player to make a move but not a good solution just temp until finding a better way
socketIdMatchPlayerId = {};
function init(io){
    io.on('connection',(socket) => {
        console.log("connection with socket ", socket.id);
        socket.on('findMatch',(payload) => {
            const userName = typeof payload === "string" ? payload : payload?.userName;
            const elo = Number.isFinite(payload?.elo) ? payload.elo : Number.isFinite(payload?.rating) ? payload.rating : 0;
            const sanitizedName = userName || "Player";

            console.log(sanitizedName, elo);

            removeWaitingById(socket.id);
            const entry = {socket, userName: sanitizedName, elo, queuedAt: Date.now()};
            const match = findBestMatch(entry);
            if(match){
                const roomId = `room-${match.socket.id}-${socket.id}`;
                match.socket.join(roomId);
                socket.join(roomId);
                const gamestate = onlineGameControler.createOnlineGame(match.socket.id,socket.id,match.userName,sanitizedName);
                console.log("online game init here is the game from the engine for the rom", roomId);
                socketIdMatchPlayerId[match.socket.id]=1;
                socketIdMatchPlayerId[socket.id]=2;
                io.to(roomId).emit("matchFound",{gamestate,roomId});
                roomIdWithGame[roomId] = gamestate;
            }else{
                enqueueWaiting(entry);
            }
        });
        socket.on('makeMove',(roomId,pieceId,move,x,y,token) => {
            console.log("get the requeste for a move");
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            console.log("current player :",currentPlayer,"socketIdMatchPlayerId",socketIdMatchPlayerId[socket.id]);
            //check if the socket have the right to do the move
            if(currentPlayer.id == socketIdMatchPlayerId[socket.id]){
                const result = onlineGameControler.makeMove(pieceId,move,x,y,null,null,gameState);
                roomIdWithGame[roomId] = result;
                console.log("result",result);
                io.to(roomId).emit('moveDone',{result})
            }else{
                io.to(roomId).emit('notAllow')
            }
        })

        socket.on('endTurn',(roomId,token) => {
            console.log("want to end the turn")
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if(currentPlayer.id == socketIdMatchPlayerId[socket.id]){
                const result = onlineGameControler.endTurn(null,gameState);
                console.log(result);
                io.to(roomId).emit('turnEnd',result);
            }else{
                io.to(roomId).emit('notAllow');
            }
        })

        socket.on('undo', (roomId,token) => 
        
        {
            const gameState = roomIdWithGame[roomId];
            const currentPlayer = onlineGameControler.getCurrentPlayer(gameState);
            if(currentPlayer.id == socketIdMatchPlayerId[socket.id]){
                const result = onlineGameControler.undoLastMove(null,gameState);   
                io.to(roomId).emit('undoDone',result);
            }else{
                io.to(roomId).emit('notAllow')
            }
             })

        
        socket.on('disconnect',() => {
            removeWaitingById(socket.id);
        });


    });
}




module.exports = {init}
