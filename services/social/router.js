const { readGatewayHeaders } = require('./authMiddleware');
const logic = require('./logic');
const { notifyUser, onlineUsers } = require('./ioHandler');

async function handleRequest(req, res, body) {
    if (req.url === '/internal/achievement-unlocked' && req.method === 'POST') {
        notifyUser(body.username, 'achievementUnlocked', { achievementId: body.achievementId });
        res.writeHead(200);
        return res.end(JSON.stringify({ delivered: true }));
    }

    // read the trusted headers the gateway injected after its own jwt validation
    let caller;
    try {
        caller = readGatewayHeaders(req);
    } catch (err) {
        res.writeHead(401);
        return res.end(JSON.stringify({ error: 'Unauthorized' }));
    }

    try {
        // SEARCH USERS
        if (req.url.startsWith('/search') && req.method === 'GET') {
            const params = new URLSearchParams(req.url.split('?')[1] || '');
            const q = params.get('q');
            const result = await logic.searchUsers(q, caller.username);
            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        // SEND FRIEND REQUEST
        else if (req.url === '/friend-request' && req.method === 'POST') {
            const result = await logic.sendFriendRequest(caller.playerId, caller.username, body.to);
            res.writeHead(201);
            return res.end(JSON.stringify(result));
        }

        // GET PENDING REQUESTS
        else if (req.url === '/friend-requests' && req.method === 'GET') {
            const result = await logic.getPendingRequests(caller.playerId);
            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        // ACCEPT FRIEND REQUEST
        else if (req.url === '/friend-request/accept' && req.method === 'POST') {
            const result = await logic.acceptFriendRequest(body.fromPlayerId, caller.playerId, caller.username);
            notifyUser(result.fromUsername, 'friendRequestAccepted', { byUsername: caller.username });

            const unlockResults = await Promise.allSettled([
                logic.unlockAchievement(result.fromUsername, 'rebel_alliance'),
                logic.unlockAchievement(caller.username, 'rebel_alliance')
            ]);

            unlockResults
                .filter((entry) => entry.status === 'rejected')
                .forEach((entry) => console.error('[SOCIAL] Failed to unlock rebel_alliance:', entry.reason.message));

            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        // DECLINE FRIEND REQUEST
        else if (req.url === '/friend-request/decline' && req.method === 'POST') {
            const result = await logic.declineFriendRequest(body.fromPlayerId, caller.playerId);
            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        // REMOVE FRIEND
        else if (req.url === '/friend' && req.method === 'DELETE') {
            const result = await logic.removeFriend(caller.playerId, body.friendPlayerId);
            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        // GET FRIENDS LIST (and online)
        else if (req.url === '/friends' && req.method === 'GET') {
            const result = await logic.getFriends(caller.playerId, onlineUsers);
            res.writeHead(200);
            return res.end(JSON.stringify(result));
        }

        else {
            res.writeHead(404);
            return res.end(JSON.stringify({ error: 'Route not found' }));
        }

    } catch (err) {
        console.error('[SOCIAL] Error:', err.message);
        const status = err.statusCode || 500;
        res.writeHead(status);
        return res.end(JSON.stringify({ error: err.message }));
    }
}

module.exports = { handleRequest };
