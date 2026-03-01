const GameControler = require("./gameControler");
const GameStates = require("./gameStates");


let waiting = null ;
let waitingUserName = null ;

const onlineGameControler = new GameControler();
roomIdWithGame = {};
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
            const result = onlineGameControler.makeMove(pieceId,move,x,y,null,null,gameState);
            roomIdWithGame[roomId] = result;
            console.log("result",result);
            io.to(roomId).emit('moveDone',{result})

        })

        socket.on('endTurn',(roomId,token) => {
            console.log("want to end the turn")
            const gameState = roomIdWithGame[roomId];
            const result = onlineGameControler.endTurn(null,gameState);
            console.log(result);
            io.to(roomId).emit('turnEnd',result);
        })

        socket.on('undo', (roomId,token) => 
        
        {
            const gameState = roomIdWithGame[roomId];
            const result = onlineGameControler.undoLastMove(null,gameState);   
            io.to(roomId).emit('undoDone',result);
             })

        
        socket.on('disconnect',() => {
            if(waiting && waiting.id === socket.id){
                waiting = null;
            }
        });


    });
}




module.exports = {init}