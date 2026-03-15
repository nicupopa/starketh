<<<<<<< HEAD
let socketEngine = null ;
let socketChat = null;
const baseUrl = "http://startketh.ps8.pns.academy:80/";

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
        
        
=======
let socket = null;


function connect() {
    const token = window.currentAccessToken;
    if (socket) return;
    socket = io({ reconnection: false });
    console.log("connecting to our url ", socket.io.uri);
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

function findMatch() {
    const userName = window.currentUser;

    if (!socket) {
        throw new Error("socket is null so not connect");

    }
    socket.emit("findMatch", userName);


>>>>>>> 58400034025910b6ecfc6e6f81f5269542e60be1
}


function makeMove(roomId, pieceId, move, x, y) {
    const token = window.currentAccessToken;

<<<<<<< HEAD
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
=======
    if (!socket) {
        throw new Error("socket is null so not connect");
    }
    console.log("moveOnlineSend", move);
    socket.emit("makeMove", roomId, pieceId, move, x, y, token);
}

function endTurn(roomId) {
    const token = window.currentAccessToken;
    if (!socket) {
        throw new Error("socket is null so not connect");
    }
    console.log("end turn send");
    socket.emit("endTurn", roomId, token);
>>>>>>> 58400034025910b6ecfc6e6f81f5269542e60be1
}

function undo(roomId) {
    const token = window.currentAccessToken;

<<<<<<< HEAD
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
=======
    if (!socket) {
        throw new Error("socket is null so not connect");
    }
    console.log("undo send");
    socket.emit("undo", roomId, token);
}

function onMoveDone(cb) {
    if (!socket) {
        throw new Error("socket is null so not connect");
    }

    socket.on("moveDone", cb);
}

function onMatchFound(cb) {
    if (!socket) {
        throw new Error("socket is null so not connect");

    }
    socket.on("matchFound", cb);

}

function onEndTurn(cb) {
    if (!socket) {
        throw new Error("socket is null so not connect");

    }
    socket.on("turnEnd", cb);
}

function onUndoDone(cb) {
    if (!socket) {
        throw new Error("socket is null so not connect");

    }
    socket.on("undoDone", cb);
}

function joinChallenge(challengeRoomId, userName) {
    if (!socket) throw new Error("socket is null so not connect");
    socket.emit('joinChallenge', challengeRoomId, userName);
}


window.SocketClient = { connectBackground, connect, findMatch, onMatchFound, onMoveDone, makeMove, onEndTurn, endTurn, undo, onUndoDone, joinChallenge };

// make sure it knows when user logsoff
window.addEventListener('beforeunload', () => {
    if (socket) {
        socket.disconnect();
    }
});
>>>>>>> 58400034025910b6ecfc6e6f81f5269542e60be1
