const url = require('url');
const { validateAuth } = require('./auth.js');
const path = require('path');

const ENGINE_URL = process.env.ENGINE_URL || "http://engine:8002";
const FILES_URL = process.env.FILES_URL || "http://files:8001";
const AUTH_URL = process.env.AUTH_URL || "http://authentification:8003";
const SOCIAL_URL = process.env.SOCIAL_URL || "http://social:8005";
const AI_URL = process.env.AI_URL || "http://ai:8004";

async function handleRequest(req, res, proxy) {
    const parsedUrl = url.parse(req.url, true);
    const splitPath = parsedUrl.pathname.split('/');
    const ip = req.socket.remoteAddress;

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

        // social service
        else if (splitPath[2] === "social") {
            validateAuth(req, res, () => {
                req.url = req.url.replace('/api/social', '');
                proxy.web(req, res, { target: SOCIAL_URL });
            });
        }
        else if (splitPath[2] === "ai") {
            req.url = req.url.replace('/api/ai', '');
            proxy.web(req, res, { target: AI_URL });
        }
        
        else {
            res.writeHead(404);
            res.end("Unknown API");
        }
    } 
    else if (parsedUrl.pathname.startsWith('/socket.io')) {
        proxy.web(req, res, { target: ENGINE_URL });
        return;
    }
    else if (parsedUrl.pathname.startsWith('/social')) {
        proxy.web(req, res, { target: SOCIAL_URL });
        return;
    }
    else {
        proxy.web(req, res, { target: FILES_URL });
    }
}

module.exports = { handleRequest };
