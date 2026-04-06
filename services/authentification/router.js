const logic = require('./logic.js');

async function handleRequest(req, res, body) {
    
    const getCookie = (name) => {
        const cookieHeader = req.headers.cookie;
        if (!cookieHeader) return null;
        const cookies = cookieHeader.split(';').map(c => c.trim());
        const cookie = cookies.find(c => c.startsWith(name + '='));
        return cookie ? cookie.split('=')[1] : null;
    };

    const getBearerToken = () => {
        const authHeader = req.headers.authorization || req.headers.Authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
        return authHeader.split(' ')[1];
    };

    try {

        // REGISTER
        if (req.url === '/register' && req.method === 'POST') {
            const result = await logic.registerUser(
                body.username, 
                body.password, 
                body.question, 
                body.answer
            );
            res.writeHead(201);
            res.end(JSON.stringify(result));
        }

        // LOGIN
        else if (req.url === '/login' && req.method === 'POST') {
            const { accessToken, refreshToken, username, playerId, elo, tier, achievements, stats, equippedTitleId } = await logic.loginUser(body.username, body.password);

            // set secure cookie
            res.setHeader('Set-Cookie', `jwt=${refreshToken}; HttpOnly; Path=/; Max-Age=604800; SameSite=Lax`);

            res.writeHead(200);
            res.end(JSON.stringify({ token: accessToken, username, playerId, elo, tier, achievements, stats, equippedTitleId }));
        }

        // RENEW
        else if (req.url === '/renew' && (req.method === 'POST' || req.method === 'GET')) {
            const cookieToken = getCookie('jwt');
            const result = await logic.renewTokenWithElo(cookieToken);

            // overwrite old cookie
            res.setHeader('Set-Cookie', `jwt=${result.refreshToken}; HttpOnly; Path=/; Max-Age=604800; SameSite=Lax`);
            res.writeHead(200);
            res.end(JSON.stringify({
                token: result.token,
                username: result.username,
                playerId: result.playerId,
                elo: result.elo,
                tier: result.tier,
                achievements: result.achievements,
                stats: result.stats,
                equippedTitleId: result.equippedTitleId
            }));
        }

        // LOGOUT
        else if (req.url === '/logout' && req.method === 'POST') {
            res.setHeader('Set-Cookie', `jwt=; HttpOnly; Path=/; Max-Age=0;`);
            res.writeHead(200);
            res.end(JSON.stringify({ message: "Logged out" }));
        }

        // GET SECURITY QUESTION
        else if (req.url === '/get-question' && req.method === 'POST') {
            const result = await logic.getSecurityQuestion(body.username);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // RESET PASS
        else if (req.url === '/reset-password' && req.method === 'POST') {
            const result = await logic.resetPassword(body.username, body.answer, body.newPassword);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // LEADERBOARD
        else if (req.url.startsWith('/leaderboard') && req.method === 'GET') {
            const params = new URLSearchParams(req.url.split('?')[1] || '');
            const result = await logic.getTopPlayers(params.get('limit') || 50);
            res.writeHead(200);
            res.end(JSON.stringify({ players: result }));
        }

        // EQUIP TITLE
        else if (req.url === '/equip-title' && req.method === 'POST') {
            const decoded = logic.verifyAccessToken(getBearerToken());
            const result = await logic.equipTitle(decoded.sub, body.titleId);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // INTERNAL ROUTES (NOT EXPOSED BY GWAY)

        // SEARCH USERS
        else if (req.url.startsWith('/internal/search-users') && req.method === 'GET') {
            const params = new URLSearchParams(req.url.split('?')[1] || '');
            const q = params.get('q');
            const caller = params.get('caller');
            const result = await logic.searchUsers(q, caller);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // GET USER BY USERNAME
        else if (req.url.startsWith('/internal/user') && req.method === 'GET') {
            const params = new URLSearchParams(req.url.split('?')[1] || '');
            const username = params.get('username');
            const result = await logic.getUserByUsername(username);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // GET PUBLIC TITLE BY USERNAME
        else if (req.url.startsWith('/internal/public-title') && req.method === 'GET') {
            const params = new URLSearchParams(req.url.split('?')[1] || '');
            const username = params.get('username');
            const result = await logic.getPublicTitle(username);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // UNLOCK ACHIEVEMENT
        else if (req.url === '/internal/unlock-achievement' && req.method === 'POST') {
            const result = await logic.unlockAchievement(body.username, body.achievementId);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        // SAVE GAME RESULT + UPDATE ELO (internal — called by engine service only)
        else if (req.url === '/save-game' && req.method === 'POST') {
            const { player1, player2, winner, durationMs, isPrivateMatch, playedAt, date } = body;
            if (!player1 || !player2) throw new Error("Missing player info");
            const result = await logic.saveGameResult(player1, player2, winner || null, {
                durationMs,
                isPrivateMatch,
                playedAt: playedAt || date
            });
            res.writeHead(200);
            res.end(JSON.stringify(result || { message: 'Draw: no ELO change' }));
        }

        // HANDLE MATCH ABANDONMENT + COMPENSATION ELO (internal — called by engine service only)
        else if (req.url === '/abandon-game' && req.method === 'POST') {
            const { remainingPlayer, abandonedPlayer } = body;
            if (!remainingPlayer || !abandonedPlayer) throw new Error("Missing player info");
            const result = await logic.applyAbandonmentCompensation(remainingPlayer, abandonedPlayer);
            res.writeHead(200);
            res.end(JSON.stringify(result));
        }

        else {
            res.writeHead(404);
            res.end(JSON.stringify({ error: "Route not found" }));
        }

    } catch (err) {
        console.error("Error processing request:", err.message);
        
        // errors
        if (err.message === "Invalid credentials" || err.message === "Invalid refresh token" || err.message === "Invalid access token" || err.message === "Missing access token") {
            res.writeHead(401);
        } else if (err.message === "User exists") {
            res.writeHead(409);
        } else if (err.message === "Title locked") {
            res.writeHead(403);
        } else if (err.message === "Invalid input format" || err.message === "Missing info" || err.message === "Invalid query" || err.message === "Missing achievement info" || err.message === "Missing title info" || err.message === "Invalid title") {
            res.writeHead(400);
        } else if (err.message === "User not found" || err.message === "Request not found") {
            res.writeHead(404);
        } else if (err.message === "Database not initialized") {
            res.writeHead(503);
        } else {
            res.writeHead(500);
        }
        res.end(JSON.stringify({ error: err.message }));
    }
}

module.exports = { handleRequest };
