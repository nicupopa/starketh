let socketEngine = null;
let socketChat = null;
let socketSocial = null;
let socketNotification = null;
let notificationUsername = null;
const baseUrl = "http://localhost:80";
const engineEventListeners = {
    matchFound: [],
    moveDone: [],
    turnEnd: [],
    undoDone: [],
    playerDisconnected: [],
    matchAbandoned: [],
    eloUpdate: [],
    playerTimerUpdated: [],
    notAllow: [],
    emoteReceived: []
};

function attachEngineListeners() {
    if (!socketEngine) return;

    Object.entries(engineEventListeners).forEach(([eventName, callbacks]) => {
        callbacks.forEach((cb) => {
            socketEngine.on(eventName, cb);
        });
    });
}

function registerEngineListener(eventName, cb) {
    const callbacks = engineEventListeners[eventName];
    if (!callbacks) {
        throw new Error(`Unknown engine event: ${eventName}`);
    }

    if (!callbacks.includes(cb)) {
        callbacks.push(cb);
    }

    if (socketEngine) {
        socketEngine.on(eventName, cb);
    }
}

function emitToEngineWhenConnected(eventName, ...args) {
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }

    if (socketEngine.connected) {
        socketEngine.emit(eventName, ...args);
        return;
    }

    socketEngine.once("connect", () => {
        if (socketEngine) {
            socketEngine.emit(eventName, ...args);
        }
    });
}

function connectEngine() {
    const url = `${baseUrl}/engine`;
    console.log("socket url :", url);
    if (socketEngine) return;
    socketEngine = io(url, {
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000
    });
    attachEngineListeners();
    console.log("connecting to our url ", socketEngine.io.uri);
}

function disconnectEngine() {
    if (!socketEngine) return;
    try {
        socketEngine.disconnect();
    } catch (err) {
        console.warn("Could not disconnect engine socket cleanly:", err);
    } finally {
        socketEngine = null;
    }
}

function connectSocial() {
    const url = `${baseUrl}/social`;
    console.log("socket url :", url);
    if (socketSocial) return;
    socketSocial = io(url, {
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 2000
    });
    console.log("connecting to our url ", socketSocial.io.uri);
}

function connectBackground() {
    if (socketSocial) return;

    socketSocial = io(`${baseUrl}/social`, { reconnection: false });
    console.log("Background socket connecting to Gateway...");

    socketSocial.on("connect", () => {
        console.log("Background Socket connected successfully!");

        if (window.currentUser) {
            socketSocial.emit('authenticateSocket', window.currentUser);
        }
    });
}

function disconnectBackground() {
    if (!socketSocial) return;
    try {
        socketSocial.disconnect();
    } catch (err) {
        console.warn("Could not disconnect background socket cleanly:", err);
    } finally {
        socketSocial = null;
    }
}

function cancelMatch() {
    disconnectEngine();
}

function quitOnlineMatch(roomId) {
    if (!socketEngine) return;

    if (roomId) {
        try {
            emitToEngineWhenConnected("abandonMatch", roomId);
        } catch (err) {
            console.warn("Could not emit abandonMatch before quitting:", err);
        }
    }

    setTimeout(disconnectEngine, 150);
}

function findMatch() {
    const userName = window.currentUser;
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }
    emitToEngineWhenConnected("findMatch", userName);
}

function makeMove(roomId, pieceId, move, x, y) {
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }
    console.log("moveOnlineSend", move);
    socketEngine.emit("makeMove", roomId, pieceId, move, x, y);
}

function endTurn(roomId) {
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }
    console.log("end turn send");
    socketEngine.emit("endTurn", roomId);
}

function undo(roomId) {
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }
    console.log("undo send");
    socketEngine.emit("undo", roomId);
}

function emitEmote(roomId, emoteId) {
    if (!socketEngine) {
        throw new Error("socketEngine is null so not connect");
    }
    emitToEngineWhenConnected("emitEmote", roomId, emoteId);
}

function onMoveDone(cb) {
    registerEngineListener("moveDone", cb);
}

function onMatchFound(cb) {
    registerEngineListener("matchFound", cb);
}

function onEndTurn(cb) {
    registerEngineListener("turnEnd", cb);
}

function onUndoDone(cb) {
    registerEngineListener("undoDone", cb);
}

function onPlayerDisconnect(cb) {
    registerEngineListener("playerDisconnected", cb);
}

function onMatchAbandoned(cb) {
    registerEngineListener("matchAbandoned", cb);
}

function connectChat() {
    const url = `${baseUrl}/globalChat`;
    console.log("socket url :", url);
    if (socketChat) return;

    socketChat = io(url, { reconnection: false });
    console.log("connecting to our url ", socketChat.io.uri);
}

function requestGlobalChatHistory() {
    if (!socketChat) {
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

function onConnectGlobalToChat(cb) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    console.log("on connect to global chat");
    socketChat.on("chatHistory", cb);
}

function newGlobalChat(userName, message) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.emit("NewGlobalMessage", userName, message);
}

function onNewGlobalChat(cb) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.on("newGlobalChat", cb);
    socketChat.on("newGlobalMessage", cb);
}

function disconnectFromChat() {
    if (!socketChat) return;
    try {
        socketChat.disconnect();
    } catch (err) {
        console.log("probleme with the deconection", err);
    } finally {
        socketChat = null;
    }
}

function joinChallenge(challengeRoomId, userName) {
    if (!socketEngine) throw new Error("socketEngine is null so not connect");
    emitToEngineWhenConnected('joinChallenge', challengeRoomId, userName);
}

function connectPrivateChat(username, usernameSendTo) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.emit("connectToChatWithFriend", username, usernameSendTo);
}

function onConnectToPrivateChat(cb) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.once("privateMessage", cb);
}

function newPrivateMessage(username, userSendTo, message) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.emit("newPrivateMessage", username, userSendTo, message);
}

function onNewPrivateMessage(cb) {
    if (!socketChat) {
        throw new Error("socketChat is null so not connect");
    }
    socketChat.on("newPrivateMessage", cb);
}

function disconnectFromPrivateChat() {
    try {
        socketChat.emit("disconnectFromPrivateChat");
    } catch (err) {
        console.log("probleme with the deconection", err);
    }
}

function connectNotification(username) {
    const url = `${baseUrl}/notification`;
    if (username) {
        notificationUsername = username;
    }
    console.log("socket url :", url);
    if (!socketNotification) {
        socketNotification = io(url, { reconnection: false });
        console.log("connecting to our url for notif ", socketNotification.io.uri);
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

function disconnectNotification() {
    if (!socketNotification) return;
    try {
        socketNotification.disconnect();
    } catch (err) {
        console.warn("Could not disconnect notification socket cleanly:", err);
    } finally {
        socketNotification = null;
    }
}

function onConnectToNotification(cb) {
    if (!socketNotification) {
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.on("notificationHistory", cb);
}

function onNewNotification(cb) {
    if (!socketNotification) {
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.on("newNotification", cb);
}

function readNotification(notificationId) {
    if (!socketNotification) {
        throw new Error("socketNotification is null so not connect");
    }
    socketNotification.emit("readNotification", notificationId);
}

function onEloUpdate(cb) {
    registerEngineListener("eloUpdate", cb);
}

function onPlayerTimerUpdated(cb) {
    registerEngineListener("playerTimerUpdated", cb);
}

function onNotAllow(cb) {
    registerEngineListener("notAllow", cb);
}

function onEmoteReceived(cb) {
    registerEngineListener("emoteReceived", cb);
}

function disconnectAll() {
    disconnectEngine();
    disconnectFromChat();
    disconnectBackground();
    disconnectNotification();
}

window.SocketClient = {
    connectEngine,
    disconnectEngine,
    quitOnlineMatch,
    findMatch,
    cancelMatch,
    onMatchFound,
    onMoveDone,
    makeMove,
    onEndTurn,
    endTurn,
    undo,
    onUndoDone,
    onPlayerDisconnect,
    onMatchAbandoned,
    joinChallenge,
    connectChat,
    requestGlobalChatHistory,
    disconnectFromChat,
    onNewGlobalChat,
    onConnectGlobalToChat,
    newGlobalChat,
    connectBackground,
    connectPrivateChat,
    disconnectFromPrivateChat,
    onConnectToPrivateChat,
    newPrivateMessage,
    onNewPrivateMessage,
    connectNotification,
    disconnectNotification,
    onConnectToNotification,
    onNewNotification,
    readNotification,
    onEloUpdate,
    onPlayerTimerUpdated,
    onNotAllow,
    emitEmote,
    onEmoteReceived,
    disconnectAll
};

window.addEventListener('beforeunload', () => {
    disconnectAll();
});
