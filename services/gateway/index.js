const http = require('http');
const httpProxy = require('http-proxy');
const url = require('url');
const { jwtVerifyHS256 } = require('./auth.js');

const PORT = process.env.PORT || 8000;
const ENGINE_URL = process.env.ENGINE_URL || "http://engine:8002";
const FILES_URL = process.env.FILES_URL || "http://files:8001";
const AUTH_URL = process.env.AUTH_URL || "http://authentification:8003";

const SECRET = process.env.JWT_SECRET;

if (!SECRET) {
    throw new Error("CRITICAL ERROR: JWT_SECRET is missing");
}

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
        
        if (splitPath[2] === "auth") {
            request.url = request.url.replace('/api/auth', '');
            console.log(`[GATEWAY] -> Proxying to AUTH SERVICE: ${AUTH_URL}`);
            proxy.web(request, response, { target: AUTH_URL });
        }
        
        else if (splitPath[2] === "game") {
            console.log("[GATEWAY] Checking security for Game API...");
            
            const authHeader = request.headers['authorization'];
            
            if (!authHeader) {
                console.warn("[GATEWAY] No Authorization header found");
                response.writeHead(401);
                response.end(JSON.stringify({ error: "No token provided" }));
                return;
            }

            const token = authHeader.split(' ')[1];

            try {
                // VERIFY THE TOKEN
                const decoded = jwtVerifyHS256(token, SECRET);
                console.log(`[GATEWAY] Token verified for user: ${decoded.sub}`);

                request.headers['x-user'] = decoded.sub; // attach username
                
                proxy.web(request, response, { target: ENGINE_URL });

            } catch (err) {
                console.error(`[GATEWAY] Invalid Token: ${err.message}`);
                response.writeHead(401);
                response.end(JSON.stringify({ error: "Invalid or Expired Token" }));
                return;
            }
        }
        else {
            response.writeHead(404);
            response.end("Unknown API");
        }
    } else {
        proxy.web(request, response, { target: FILES_URL });
    }
});

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
});