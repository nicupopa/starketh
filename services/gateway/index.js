const http = require('http');
const httpProxy = require('http-proxy');
const router = require('./router.js');
const { validateAuth } = require('./auth.js');
const { Server } = require('socket.io');
const { io: ioClient } = require('socket.io-client');


const PORT = process.env.PORT || 8000;

const proxy = httpProxy.createProxyServer();



proxy.on('error', function (err, req, res) {
    console.error("[PROXY ERROR]", err);
    res.writeHead(500);
    res.end('Proxy Error');
});

const server = http.createServer(async function(req, res) {
    await router.handleRequest(req, res, proxy);
});

const io = new Server(server);


io.of('/engine').on('connection',(socket) => {
    console.log("ici dans la gateway pour engine");

    //io client is here to simulate a new client io in the back cannot redirect by namesapce without it 
    const engineSocket = ioClient('http://engine:8002', {
    path: "/socket.io", // chemin normal côté backend
    transports: ["websocket"]
    });
    const pendingEvents = [];

    engineSocket.on("connect", () => {
        while (pendingEvents.length > 0) {
            const [event, args] = pendingEvents.shift();
            engineSocket.emit(event, ...args);
        }
    });

    engineSocket.on("connect_error", (err) => {
        console.error("gateway could not connect to engine service:", err.message);
    });


    //we only use it to emit things witout logic
    // relai client -> engine
    socket.onAny((event, ...args) => {
        if (engineSocket.connected) {
            engineSocket.emit(event, ...args);
            return;
        }
        pendingEvents.push([event, args]);
    });

  // relai engine -> client
    engineSocket.onAny((event, ...args) => {
        socket.emit(event, ...args);
  });

    socket.on("disconnect", () => {
        engineSocket.disconnect();
    });
})

io.of('/globalChat').on('connection',(socket) => {
    console.log("ici dans la gateway pour chat");
    const url = process.env.CHAT_URL || 'http://chat:8006';
    //io client is here to simulate a new client io in the back cannot redirect by namesapce without it 
    const chatSocket = ioClient(url , {
    path: "/socket.io", // chemin normal côté backend
    transports: ["websocket"]
    });
    const pendingEvents = [];

    chatSocket.on("connect", () => {
        while (pendingEvents.length > 0) {
            const [event, args] = pendingEvents.shift();
            chatSocket.emit(event, ...args);
        }
    });

    chatSocket.on("connect_error", (err) => {
        console.error("gateway could not connect to chat service:", err.message);
    });


    //we only use it to emit things witout logic
    // relai client -> engine
    socket.onAny((event, ...args) => {
        if (chatSocket.connected) {
            chatSocket.emit(event, ...args);
            return;
        }
        pendingEvents.push([event, args]);
    });

  // relai engine -> client
    chatSocket.onAny((event, ...args) => {
        socket.emit(event, ...args);
  });

    socket.on("disconnect", () => {
        chatSocket.disconnect();
    });
});

io.of('/social').on('connection',(socket) => {
    console.log("ici dans la gateway pour social");
    const url = process.env.SOCIAL_URL || 'http://social:8005';
    //io client is here to simulate a new client io in the back cannot redirect by namesapce without it 
    const token = socket.handshake.auth?.token;
    const socialSocket = ioClient(url,{
        auth: { token },
    } );
    
    socket.onAny((event, ...args) => {
        console.log("event from client to social ",event,args);
        socialSocket.emit(event, ...args);
    });
    
    socialSocket.onAny((event, ...args) => {
        console.log("event from social to client ",event,args);
        socket.emit(event, ...args);
  });

    socket.on("disconnect", () => {
        socialSocket.disconnect();
    });


});

io.of('/notification').on('connection',(socket) => {
    console.log("ici dans la gateway pour notification");
    const url = process.env.NOTIFICATION_URL || 'http://notification:8007';
    const notificationSocket = ioClient(url , {});
    
    socket.onAny((event, ...args) => {
        notificationSocket.emit(event, ...args);
    });

    notificationSocket.onAny((event, ...args) => {
        socket.emit(event, ...args);
  });

    socket.on("disconnect", () => {
        notificationSocket.disconnect();
    });
});


//server.on('upgrade',(req,socket,head) =>{
//    console.log("get the upgrade requirement to enable the connection for a socket");
//    proxy.ws(req,socket,head,{target: 'http://engine:8002'});
//});

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
});
