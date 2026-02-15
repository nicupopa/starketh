const url = require('url');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const { validateAuth } = require('./auth.js');

const ENGINE_URL = process.env.ENGINE_URL || "http://engine:8002";
const FILES_URL = process.env.FILES_URL || "http://files:8001";
const AUTH_URL = process.env.AUTH_URL || "http://authentification:8003";

// rate limiter
const loginLimiter = new RateLimiterMemory({
    points: 5,
    duration: 60,
});

async function handleRequest(req, res, proxy) {
    const parsedUrl = url.parse(req.url, true);
    const splitPath = parsedUrl.pathname.split('/');
    const ip = req.socket.remoteAddress;

    if (splitPath[1] === "api") {
        
        // auth service
        if (splitPath[2] === "auth") {

            // rate limit for login
            if (req.url.includes('/login') && req.method === 'POST') {
                try {
                    await loginLimiter.consume(ip);
                } catch (rejRes) {
                    res.writeHead(429, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: "Too many login attempts. Try again in 1 minute." }));
                }
            }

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
}

module.exports = { handleRequest };