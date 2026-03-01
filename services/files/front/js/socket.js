let socket = null ;


function connect(){
    const token = window.currentAccessToken;
    if(socket)return;
    socket = io("http://87.106.86.23:8000", {reconnection:false});
  console.log("connecting to our url ",socket.io.uri);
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


window.SocketClient = {connect,findMatch,onMatchFound,onMoveDone,makeMove,onEndTurn,endTurn,undo,onUndoDone};