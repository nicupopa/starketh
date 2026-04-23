const http = require('http');
const httpProxy = require('http-proxy');
const router = require('./router.js');
const { validateAuth } = require('./auth.js');
const { Server } = require('socket.io');
const { io: ioClient } = require('socket.io-client');


const PORT = process.env.PORT || 8000;
const DEFAULT_ALLOWED_ORIGINS = [
    'capacitor://localhost',
    'http://localhost',
    'http://localhost:80',
    'http://localhost:8000',
    'http://localhost:8001',
    'https://localhost',
    'https://localhost:443',
    'https://localhost:8000',
    'https://localhost:8001',
    'http://127.0.0.1',
    'http://127.0.0.1:80',
    'http://127.0.0.1:8000',
    'http://127.0.0.1:8001',
    'https://127.0.0.1',
    'https://127.0.0.1:443',
    'https://127.0.0.1:8000',
    'https://127.0.0.1:8001',
    'http://10.0.2.2',
    'http://10.0.2.2:80',
    'https://10.0.2.2',
    'https://10.0.2.2:443',
    'http://startketh.ps8.pns.academy',
    'http://startketh.ps8.pns.academy:80'
];
const EXTRA_ALLOWED_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
const ALLOWED_ORIGINS = new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...EXTRA_ALLOWED_ORIGINS
]);

const proxy = httpProxy.createProxyServer();

function isAllowedOrigin(origin) {
    return !origin || ALLOWED_ORIGINS.has(origin);
}

function applyCorsHeaders(req, res) {
    const origin = req.headers.origin;

    if (origin && isAllowedOrigin(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
    }

    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
}

function handlePreflight(req, res) {
    if (req.method !== 'OPTIONS') return false;

    applyCorsHeaders(req, res);

    if (!isAllowedOrigin(req.headers.origin)) {
        res.writeHead(403);
        res.end('CORS origin denied');
        return true;
    }

    res.writeHead(204);
    res.end();
    return true;
}

function allowSocketOrigin(origin, callback) {
    if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
    }

    callback(new Error(`CORS origin denied: ${origin}`), false);
}



proxy.on('error', function (err, req, res) {
    console.error("[PROXY ERROR]", err);
    res.writeHead(500);
    res.end('Proxy Error');
});

proxy.on('proxyRes', function (_proxyRes, req, res) {
    applyCorsHeaders(req, res);
});

const server = http.createServer(async function(req, res) {
    if (handlePreflight(req, res)) return;
    applyCorsHeaders(req, res);
    await router.handleRequest(req, res, proxy);
});

const io = new Server(server, {
    cors: {
        origin: allowSocketOrigin,
        credentials: true,
        methods: ['GET', 'POST']
    }
});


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
