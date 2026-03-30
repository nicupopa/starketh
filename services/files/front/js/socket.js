let socketEngine = null ;
let socketChat = null;
let socketSocial = null;
let socketNotification = null;
let notificationUsername = null;
const baseUrl = "http://localhost:8000/"; 
function connectEngine(){
    const token = window.currentAccessToken;
    const url = baseUrl + "engine" ;
    console.log("socket url :",url);
    if (socketEngine) return;
    socketEngine = io(url, {reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000});
  console.log("connecting to our url ",socketEngine.io.uri);
}

function connectSocial(){
    const token = window.currentAccessToken;
    const url = baseUrl + "/social" ;
    console.log("socket url :",url);
    if (socketSocial) return;
    socketSocial = io(url, {reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000});
  console.log("connecting to our url ",socketSocial.io.uri);
}   
function connectBackground(){
    // if already exists do nothing
    if (socketSocial) return;

        if(!socketSocial){
    socketSocial = io(baseUrl+"/social", { reconnection: false });
    console.log("Background socket connecting to Gateway...");

    // wait for connection
    socketSocial.on("connect", () => {
        console.log("Background Socket connected successfully!");

        // map user as soon as we connect
        if (window.currentUser) {
            socketSocial.emit('authenticateSocket', window.currentUser);
        }});
    }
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


function makeMove(roomId, pieceId, move, x, y) {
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

function undo(roomId) {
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

function connectChat(){
    const token = window.currentAccessToken;
    const url = baseUrl + "globalChat" ;
    console.log("socket url :",url);
    if(socketChat)return;
     
    socketChat  = io(url, {reconnection:false});
    console.log("connecting to our url ",socketChat.io.uri);
}

function requestGlobalChatHistory() {
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    if (socketChat.connected) {
        socketChat.emit("connectTochat");
        return;
    }
    socketChat.once("connect", () => {
        socketChat.emit("connectTochat");
    });
}



function onConnectGlobalToChat(cb){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    console.log("on connect to global chat");
    socketChat.on("chatHistory", cb);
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



function joinChallenge(challengeRoomId, userName) {
    if (!socketEngine) throw new Error("socketEngine is null so not connect");
    socketEngine.emit('joinChallenge', challengeRoomId, userName);
}

//private chat function 

function connectPrivateChat(username, usernameSendTo){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    const token = window.currentAccessToken;
    socketChat.emit("connectToChatWithFriend",username,usernameSendTo);
}

function onConnectToPrivateChat(cb){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.once("privateMessage", cb);
}


function newPrivateMessage(username,userSendTo,message){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.emit("newPrivateMessage",username,userSendTo,message);
}

function onNewPrivateMessage(cb){
    if(!socketChat){
        throw new Error("socketChat is null so not connect");
    }
    socketChat.on("newPrivateMessage", cb);
}

function disconnectFromPrivateChat(){
    try{
        socketChat.emit("disconnectFromPrivateChat");
    }catch(err){
        console.log("probleme with the deconection",err);
    }
}

//notification function
function connectNotification(username){
    const token = window.currentAccessToken;
    const url = baseUrl + "notification" ;
    if (username) {
        notificationUsername = username;
    }
    console.log("socket url :",url);
    if(!socketNotification){
        socketNotification  = io(url, {reconnection:false});
        console.log("connecting to our url for notif ",socketNotification.io.uri);
        socketNotification.on("connect", () => {
            if (notificationUsername) {
                socketNotification.emit("clientConnection", notificationUsername);
            }
        });
        return;
    }

    if (socketNotification.connected && notificationUsername) {
        socketNotification.emit("clientConnection", notificationUsername);
    }
}


function onConnectToNotification(cb){
    if(!socketNotification){
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.on("notificationHistory", cb);
}

function onNewNotification(cb){
    if(!socketNotification){
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.on("newNotification", cb);
}

function readNotification(notificationId){
    if(!socketNotification){
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.emit("readNotification", notificationId);    
}

function onEloUpdate(cb) {
    if (!socketEngine) throw new Error("socketEngine is null — not connected");
    socketEngine.on("eloUpdate", cb);
}

window.SocketClient = { connectEngine,quitOnlineMatch,findMatch,cancelMatch, onMatchFound, onMoveDone, makeMove, onEndTurn, endTurn, undo, onUndoDone,onPlayerDisconnect, joinChallenge ,connectChat,requestGlobalChatHistory,disconnectFromChat,onNewGlobalChat,onConnectGlobalToChat,newGlobalChat,onNewGlobalChat,joinChallenge,connectBackground,connectPrivateChat,disconnectFromPrivateChat,onConnectToPrivateChat,newPrivateMessage,onNewPrivateMessage,connectNotification,onConnectToNotification,onNewNotification,readNotification,onEloUpdate};//connectBackground, connect

// make sure it knows when user logsoff
window.addEventListener('beforeunload', () => {
    if (socketEngine) socketEngine.disconnect();
    if (socketChat) socketChat.disconnect();
    if (socketSocial) socketSocial.disconnect();
    if (socketNotification) socketNotification.disconnect();
});
