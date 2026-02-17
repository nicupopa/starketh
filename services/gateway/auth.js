const jwt = require('jsonwebtoken');
const url = require('url');
const SECRET = process.env.JWT_SECRET;

if (!SECRET) throw new Error("CRITICAL ERROR: JWT_SECRET is missing");

function validateAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: "No token provided" }));
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, SECRET);
        
        // pass the username to the game engine
        req.headers['x-user'] = decoded.sub;

        // get id from url
        const parsedUrl = url.parse(req.url, true);
        const requestedId = parsedUrl.query.playerId;

        // verify
        if (requestedId) {
            // Use != because one might be string and other number
            if (decoded.id != requestedId) {
                console.warn(`[SECURITY] CHEATING ATTEMPT! Token ID: ${decoded.id}, Requested ID: ${requestedId}`);
                
                res.writeHead(403, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: "Forbidden: You cannot move another player's character" }));
            }
        }
        
        console.log(`[AUTH] Validated user: ${decoded.sub} (ID: ${decoded.id})`);
        next();
    } catch (err) {
        console.error(`[AUTH] Invalid Token: ${err.message}`);
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: "Invalid or Expired Token" }));
    }
}

module.exports = { validateAuth };