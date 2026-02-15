const http = require('http');
const httpProxy = require('http-proxy');
const url = require('url');
const { validateAuth } = require('./auth.js'); // Import our new middleware

const PORT = process.env.PORT || 8000;
const ENGINE_URL = process.env.ENGINE_URL || "http://engine:8002";
const FILES_URL = process.env.FILES_URL || "http://files:8001";
const AUTH_URL = process.env.AUTH_URL || "http://authentification:8003";

const proxy = httpProxy.createProxyServer();

proxy.on('error', function (err, req, res) {
    console.error("[PROXY ERROR]", err);
    res.writeHead(500);
    res.end('Proxy Error');
});

const server = http.createServer(function(req, res) {
    const parsedUrl = url.parse(req.url, true);
    const splitPath = parsedUrl.pathname.split('/');

    if (splitPath[1] === "api") {
        
        // auth service
        if (splitPath[2] === "auth") {
            req.url = req.url.replace('/api/auth', '');
            proxy.web(req, res, { target: AUTH_URL });
        }
        
        // game engine
        else if (splitPath[2] === "game") {
            validateAuth(req, res, () => {
                proxy.web(req, res, { target: ENGINE_URL });
            });
        }
        
        else {
            res.writeHead(404);
            res.end("Unknown API");
        }
    } 
    else {
        proxy.web(req, res, { target: FILES_URL });
    }
});

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
});