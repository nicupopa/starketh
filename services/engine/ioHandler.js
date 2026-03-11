const GameControler = require("./gameControler");
const GameStates = require("./gameStates");


let waiting = null ;
let waitingUserName = null ;


//todo: matchmakeing with elo 

const onlineGameControler = new GameControler();
roomIdWithGame = {};
//here to avoid the other player to make a move but not a good solution just temp until finding a better way
socketIdMatchPlayerId = {};
function init(io){
    io.on('connection',(socket) => {
        console.log("connection with socket ", socket.id);
        socket.on('findMatch',(userName) => {
            console.log(userName);
            if(waiting){
                const roomId = `room-${waiting.id}-${socket.id}`;
                //to do on check après les token;
                //const token = socket.handshake.auth.token;
                waiting.join(roomId);
                socket.join(roomId);
                const gamestate = onlineGameControler.createOnlineGame(waiting.id,socket.id,waitingUserName,userName);
                console.log("online game init here is the game from the engine for the rom", roomId);
                //mathch here socket id with playerid
                socketIdMatchPlayerId[waiting.id]=1;
                socketIdMatchPlayerId[socket.id]=2;
                io.to(roomId).emit("matchFound",{gamestate,roomId});
                //stock roomId with there gamestate 
                roomIdWithGame[roomId] = gamestate;
                waiting = null ;
            }else{
                waiting = socket ;
                waitingUserName = userName;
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

        
        socket.on('disconnect',(roomId) => {
            console.log("diconnect call",roomId);
            console.log("waiting:",waiting.id,"s",socket.id);
            if(waiting && waiting.id == socket.id){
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
            
        });


    });
}




module.exports = {init}