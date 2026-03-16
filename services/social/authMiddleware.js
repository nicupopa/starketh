const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET;

if (!SECRET) throw new Error("CRITICAL ERROR: JWT_SECRET is missing");

// used only for websocket validation
function validateToken(authHeader) {
    if (!authHeader) throw new Error("No token provided");

    const token = authHeader.split(' ')[1];
    if (!token) throw new Error("No token provided");

    const decoded = jwt.verify(token, SECRET);
    return { username: decoded.sub, playerId: decoded.id };
}

// reads the trusted headers injected by the gateway
// used for HTTP routes only
function readGatewayHeaders(req) {
    const username = req.headers['x-user'];
    const playerIdRaw = req.headers['x-player-id'];

    // social not accessible if u don't have an account
    if (!username || !playerIdRaw || username === 'Anonymous' || playerIdRaw === 'guest') {
        const err = new Error('Unauthorized');
        err.statusCode = 401;
        throw err;
    }

    const playerId = parseInt(playerIdRaw, 10);
    if (isNaN(playerId)) {
        const err = new Error('Unauthorized');
        err.statusCode = 401;
        throw err;
    }

    return { username, playerId };
}

module.exports = { validateToken, readGatewayHeaders };
