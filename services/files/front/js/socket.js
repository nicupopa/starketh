let socket = null ;


function connect(){
    const token = window.currentAccessToken;
    if(socket)return;
    socket = io({ reconnection: false });
    console.log("connecting to our url ",socket.io.uri);
}

function connectBackground() {
    // if already exists do nothing
    if (socket) return;
    
    socket = io({ reconnection: false }); 
    console.log("Background socket connecting to Gateway...");

    // wait for connection
    socket.on("connect", () => {
        console.log("Background Socket connected successfully!");
        
        // map user as soon as we connect
        if (window.currentUser) {
            socket.emit('authenticateSocket', window.currentUser);
        }
    });
}

function findMatch(){
        const userName = window.currentUser;

        if(!socket){
        throw new Error("socket is null so not connect");
        
    }
    socket.emit("findMatch",userName);
        
        
}


function makeMove(roomId,pieceId,move,x,y){
    const token = window.currentAccessToken;

    if(!socket){
        throw new Error("socket is null so not connect");
    }
    console.log("moveOnlineSend",move);
    socket.emit("makeMove",roomId,pieceId,move,x,y,token);
}

function endTurn(roomId){
        const token = window.currentAccessToken;
        if(!socket){
        throw new Error("socket is null so not connect");
    }
    console.log("end turn send");
    socket.emit("endTurn",roomId,token);
}

function undo(roomId){
        const token = window.currentAccessToken;

    if(!socket){
        throw new Error("socket is null so not connect");
    }
    console.log("undo send");
    socket.emit("undo",roomId,token);
}

function onMoveDone(cb){
        if(!socket){
        throw new Error("socket is null so not connect");
    }

    socket.on("moveDone",cb);
}

function onMatchFound(cb){
    if(!socket){
        throw new Error("socket is null so not connect");
        
    }
    socket.on("matchFound",cb);

}

function onEndTurn(cb){
    if(!socket){
        throw new Error("socket is null so not connect");
        
    }
    socket.on("turnEnd",cb);
}

function onUndoDone(cb){
    if(!socket){
        throw new Error("socket is null so not connect");
        
    }
    socket.on("undoDone",cb);
}

function joinChallenge(challengeRoomId, userName) {
    if (!socket) throw new Error("socket is null so not connect");
    socket.emit('joinChallenge', challengeRoomId, userName);
}


window.SocketClient = {connectBackground,connect,findMatch,onMatchFound,onMoveDone,makeMove,onEndTurn,endTurn,undo,onUndoDone,joinChallenge};

// make sure it knows when user logsoff
window.addEventListener('beforeunload', () => {
    if (socket) {
        socket.disconnect();
    }
});