const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET;

if (!SECRET) throw new Error("CRITICAL ERROR: JWT_SECRET is missing");

function validateAuth(req, res, next) {
    // check if user is authorized
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
        req.headers['x-user'] = "Anonymous";
        req.headers['x-player-id'] = "guest";
        console.log(`[AUTH] Anonymous user allowed for offline play.`);
        return next();
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, SECRET);
        
        // pass the username to the game engine
        req.headers['x-user'] = decoded.sub;
        req.headers['x-player-id'] = decoded.id;
        
        console.log(`[AUTH] Validated user: ${decoded.sub} (ID: ${decoded.id})`);
        next();
    } catch (err) {
        console.error(`[AUTH] Invalid Token: ${err.message}`);
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: "Invalid or Expired Token" }));
    }
}

module.exports = { validateAuth };