let socketEngine = null ;
let socketChat = null;
const baseUrl = "http://http://startketh.ps8.pns.academy:80/";

function connectEngine(){
    const token = window.currentAccessToken;
    const url = baseUrl + "engine" ;
    console.log("socket url :",url);
    if (socketEngine) return;
    socketEngine = io(url, {reconnection:false});
  console.log("connecting to our url ",socketEngine.io.uri);
}

function cancelMatch() {
    if (!socketEngine) return;
    try {
        console.log("want to disconnect")
        socketEngine.disconnect();
    } catch (err) {
        console.warn("Could not disconnect engine socket cleanly:", err);
    }
}

function quitOnlineMatch(roomId){
    if (!socketEngine) return;
    try {
        console.log("want to disconnect")
        socketEngine.disconnect(roomId);
    } catch (err) {
        console.warn("Could not disconnect engine socket cleanly:", err);
    }
}

function findMatch(){
        const userName = window.currentUser;
        if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
        
    }
    socketEngine.emit("findMatch",userName);
        
        
}


function makeMove(roomId,pieceId,move,x,y){
    const token = window.currentAccessToken;

    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
    }
    console.log("moveOnlineSend",move);
    socketEngine.emit("makeMove",roomId,pieceId,move,x,y,token);
}

function endTurn(roomId){
        const token = window.currentAccessToken;

        if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
    }
    console.log("end turn send");
    socketEngine.emit("endTurn",roomId,token);
}

function undo(roomId){
        const token = window.currentAccessToken;

    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
    }
    console.log("undo send");
    socketEngine.emit("undo",roomId,token);
}

function onMoveDone(cb){

        if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
    }

    socketEngine.on("moveDone",cb);
}

function onMatchFound(cb){

    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
        
    }
    socketEngine.on("matchFound",cb);

}

function onEndTurn(cb){

    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
        
    }
    socketEngine.on("turnEnd",cb);
}

function onUndoDone(cb){

    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
        
    }
    socketEngine.on("undoDone",cb);
}

function onPlayerDisconnect(cb){
    console.log("get a deconection of the game by a player");
    if(!socketEngine){
        throw new Error("socketEngine is null so not connect");
    }
    socketEngine.on('playerDisconnected',cb);
}



//fonction for my socket chat 

function connectGlobalChat(){
    const token = window.currentAccessToken;
    const url = baseUrl + "globalChat" ;
    console.log("socket url :",url);
    if(socketChat)return;
     
    socketChat  = io(url, {reconnection:false});
  console.log("connecting to our url ",socketChat.io.uri);
    socketChat.emit("connectTochat");
}



function onConnectGlobalToChat(cb){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.on("chatHistory", cb);
    socketChat.on("getHistory", cb);
}

function newGlobalChat(userName,message){
        if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.emit("NewGlobalMessage",userName,message);
}


function onNewGlobalChat(cb){
            if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.on("newGlobalChat", cb);
    socketChat.on("newGlobalMessage", cb);
}

function disconnectFromChat(){
    try{
        socketChat.disconnect();
    }catch(err){
        console.log("probleme with the deconection",err);
    }
}




window.SocketClient = {connectEngine, cancelMatch, findMatch, onMatchFound, onMoveDone, makeMove, onEndTurn, endTurn, undo, onUndoDone, connectGlobalChat, onConnectGlobalToChat, newGlobalChat, onNewGlobalChat,disconnectFromChat,onPlayerDisconnect,quitOnlineMatch};
