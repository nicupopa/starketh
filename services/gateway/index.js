const http = require('http');
const httpProxy = require('http-proxy');
const url = require('url');

const PORT = process.env.PORT || 8000;
const ENGINE_URL = process.env.ENGINE_URL || "http://engine:8002";
const FILES_URL = process.env.FILES_URL || "http://files:8001";
const AUTH_URL = process.env.AUTH_URL || "http://authentification:8003";

const proxy = httpProxy.createProxyServer();

proxy.on('error', function (err, req, res) {
    console.error("--- GATEWAY PROXY ERROR ---");
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Proxy Error: ' + err.message);
});

const server = http.createServer(function(request, response) {
    const parsedUrl = url.parse(request.url, true);
    const path = parsedUrl.pathname;
    const splitPath = path.split('/');

    console.log(`[GATEWAY] Received request: ${request.method} ${path}`);

    if (splitPath[1] === "api") {
        if (splitPath[2] === "game") {
            console.log(`[GATEWAY] -> Proxying to GAME ENGINE: ${ENGINE_URL}`);
            proxy.web(request, response, { target: ENGINE_URL });
        } 
        else if (splitPath[2] === "auth") {
            request.url = request.url.replace('/api/auth', '');
            console.log(`[GATEWAY] -> Proxying to AUTH SERVICE: ${AUTH_URL} (New Path: ${request.url})`);
            proxy.web(request, response, { target: AUTH_URL });
        }
        else {
            console.log("[GATEWAY] -> Unknown API path");
            response.writeHead(404);
            response.end("Unknown API");
        }
    } else {
        console.log(`[GATEWAY] -> Proxying to FILE SERVER: ${FILES_URL}`);
        proxy.web(request, response, { target: FILES_URL });
    }
});

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
    console.log(`Routes: /api/game -> ${ENGINE_URL}, /api/auth -> ${AUTH_URL}, * -> ${FILES_URL}`);
});