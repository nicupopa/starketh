const http = require('http');
const { MongoClient } = require('mongodb');

const AUTH_URL = process.env.AUTH_URL || 'http://authentification:8003';
const MONGO_URL = process.env.MONGO_URL || 'mongodb://mongo:27017';

const client = new MongoClient(MONGO_URL);
let friendRequestsCol = null;
let socialProfilesCol = null;

async function init() {
    try {
        await client.connect();
        const db = client.db('starketh_social');
        friendRequestsCol = db.collection('friendRequests');
        socialProfilesCol = db.collection('socialProfiles');

        await friendRequestsCol.createIndex({ fromPlayerId: 1, toPlayerId: 1 }, { unique: true });
        await socialProfilesCol.createIndex({ playerId: 1 }, { unique: true });

        console.log('[SOCIAL] Connected to starketh_social');
    } catch (e) {
        console.error('[SOCIAL] Failed to connect to MongoDB:', e);
    }
}

// http caller for auth service
function callAuth(method, path, body = null) {
    return new Promise((resolve, reject) => { // for async
        const payload = body ? JSON.stringify(body) : null;
        const options = {
            hostname: AUTH_URL.replace('http://', '').split(':')[0],
            port: AUTH_URL.split(':')[2] || 8003,
            path,
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        // how many bytes we expect
        if (payload) options.headers['Content-Length'] = Buffer.byteLength(payload);

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => { data += chunk; });  // trap for data from auth
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (res.statusCode >= 400) {
                        const err = new Error(parsed.error || 'Auth service error');
                        err.statusCode = res.statusCode;
                        return reject(err);
                    }
                    resolve(parsed);
                } catch (e) {
                    reject(new Error('Invalid JSON from auth service'));
                }
            });
        });

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();  // finally send the req
    });
}

// get/create social profile (lazy -> created on first social action)
async function getOrCreateProfile(playerId, username) {
    const existing = await socialProfilesCol.findOne({ playerId });
    if (existing) return existing;
    const profile = { playerId, username, friends: [] };
    await socialProfilesCol.insertOne(profile);
    return profile;
}

// ask auth to search users
function searchUsers(query, callerUsername) {
    return callAuth('GET', `/internal/search-users?q=${encodeURIComponent(query)}&caller=${encodeURIComponent(callerUsername)}`);
}

function unlockAchievement(username, achievementId) {
    return callAuth('POST', '/internal/unlock-achievement', { username, achievementId });
}

function getPublicTitle(username) {
    return callAuth('GET', `/internal/public-title?username=${encodeURIComponent(username)}`);
}

async function sendFriendRequest(fromPlayerId, fromUsername, toUsername) {
    if (!friendRequestsCol || !socialProfilesCol) throw new Error("Database not initialized");

    // verify target user exists
    const toUser = await callAuth('GET', `/internal/user?username=${encodeURIComponent(toUsername)}`);

    if (toUser.playerId === fromPlayerId) throw new Error("Cannot add yourself");

    // check not already friends
    const profile = await socialProfilesCol.findOne({ playerId: fromPlayerId });
    if (profile && profile.friends.some(f => f.playerId === toUser.playerId)) {
        throw new Error("Already friends");
    }

    // then add relationship
    try {
        await friendRequestsCol.insertOne({
            fromPlayerId, fromUsername,
            toPlayerId: toUser.playerId, toUsername: toUser.username,
            createdAt: new Date()
        });
    } catch (err) {
        if (err.code === 11000) throw new Error("Request already sent");
        throw err;
    }

    return { message: "Friend request sent" };
}

async function getPendingRequests(playerId) {
    if (!friendRequestsCol) throw new Error("Database not initialized");
    return friendRequestsCol
        .find({ toPlayerId: playerId }, { projection: { fromPlayerId: 1, fromUsername: 1, createdAt: 1, _id: 0 } })
        .toArray();
}

async function acceptFriendRequest(fromPlayerId, toPlayerId, toUsername) {
    if (!friendRequestsCol || !socialProfilesCol) throw new Error("Database not initialized");

    const request = await friendRequestsCol.findOne({ fromPlayerId, toPlayerId });
    if (!request) throw new Error("Request not found");

    const { fromUsername } = request;

    // only create social profile if request accepted
    await getOrCreateProfile(fromPlayerId, fromUsername);
    await getOrCreateProfile(toPlayerId, toUsername);

    await socialProfilesCol.updateOne(
        { playerId: fromPlayerId },
        { $addToSet: { friends: { playerId: toPlayerId, username: toUsername } } }
    );
    await socialProfilesCol.updateOne(
        { playerId: toPlayerId },
        { $addToSet: { friends: { playerId: fromPlayerId, username: fromUsername } } }
    );

    await friendRequestsCol.deleteOne({ fromPlayerId, toPlayerId });

    return { message: "Friend added", fromUsername };
}

async function declineFriendRequest(fromPlayerId, toPlayerId) {
    if (!friendRequestsCol) throw new Error("Database not initialized");
    await friendRequestsCol.deleteOne({ fromPlayerId, toPlayerId });
    return { message: "Request declined" };
}

async function removeFriend(playerId, friendPlayerId) {
    if (!socialProfilesCol) throw new Error("Database not initialized");
    await socialProfilesCol.updateOne({ playerId }, { $pull: { friends: { playerId: friendPlayerId } } });
    await socialProfilesCol.updateOne({ playerId: friendPlayerId }, { $pull: { friends: { playerId } } });
    return { message: "Friend removed" };
}

async function getFriends(playerId, onlineUsers) {
    if (!socialProfilesCol) throw new Error("Database not initialized");
    const profile = await socialProfilesCol.findOne({ playerId });
    if (!profile) return [];

    return Promise.all((profile.friends || []).map(async (f) => {
        let equippedTitleId = null;
        try {
            const title = await getPublicTitle(f.username);
            equippedTitleId = title.equippedTitleId || null;
        } catch (err) {
            console.error(`[SOCIAL] Failed to fetch title for friend ${f.username}:`, err.message);
        }

        return {
            username: f.username,
            playerId: f.playerId,
            online: onlineUsers.has(f.username),
            equippedTitleId
        };
    }));
}

module.exports = { init, searchUsers, sendFriendRequest, getPendingRequests, acceptFriendRequest, declineFriendRequest, removeFriend, getFriends, unlockAchievement };
