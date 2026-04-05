const { MongoClient } = require('mongodb');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const http = require('http');

const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh_auth';
const SOCIAL_URL = process.env.SOCIAL_URL || 'http://social:8005';

const SECRET = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_SECRET + "_REFRESH";

let usersCollection = null;
let countersCollection = null;

if (!SECRET) {
    throw new Error("CRITICAL ERROR: JWT_SECRET is missing");
}

async function init() {
    try {
        await client.connect();
        console.log('Auth Service connected to MongoDB');
        const db = client.db(dbName);
        usersCollection = db.collection('users');
        countersCollection = db.collection('counters');

        const counter = await countersCollection.findOne({ _id: 'playerId' });
        if (!counter) {
            await countersCollection.insertOne({ _id: 'playerId', seq: 0 });
        }
    } catch (e) {
        console.error('Failed to connect to MongoDB:', e);
    }
}

async function getNextSequence(name) {
    if (!countersCollection) throw new Error('Database not initialized');

    const result = await countersCollection.findOneAndUpdate(
        { _id: name },
        { $inc: { seq: 1 } },
        { returnDocument: 'after', upsert: true }
    );

    return result.value ? result.value.seq : result.seq;
}

function callSocial(method, path, body = null) {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : null;
        const options = {
            hostname: SOCIAL_URL.replace('http://', '').split(':')[0],
            port: SOCIAL_URL.split(':')[2] || 8005,
            path,
            method,
            headers: { 'Content-Type': 'application/json' }
        };

        if (payload) {
            options.headers['Content-Length'] = Buffer.byteLength(payload);
        }

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    if (res.statusCode >= 400) {
                        const err = new Error(parsed.error || 'Social service error');
                        err.statusCode = res.statusCode;
                        return reject(err);
                    }
                    resolve(parsed);
                } catch (err) {
                    reject(new Error('Invalid JSON from social service'));
                }
            });
        });

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

async function emitAchievementUnlocked(username, achievementId) {
    try {
        await callSocial('POST', '/internal/achievement-unlocked', { username, achievementId });
    } catch (err) {
        console.error(`[AUTH] Failed to emit achievementUnlocked for ${username}:`, err.message);
    }
}

async function unlockAchievement(username, achievementId) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!username || !achievementId) throw new Error('Missing achievement info');

    const result = await usersCollection.updateOne(
        { username },
        { $addToSet: { achievements: achievementId } }
    );

    if (result.matchedCount === 0) throw new Error('User not found');

    const unlocked = result.modifiedCount > 0;
    if (unlocked) {
        await emitAchievementUnlocked(username, achievementId);
    }

    return { unlocked };
}

async function tryUnlockAchievement(username, achievementId) {
    if (!username) return { unlocked: false };

    try {
        return await unlockAchievement(username, achievementId);
    } catch (err) {
        if (err.message === 'User not found') {
            return { unlocked: false };
        }
        throw err;
    }
}

async function registerUser(username, password, question, answer) {
    if (typeof username !== 'string' || typeof password !== 'string') {
        throw new Error('Invalid input format');
    }
    if (!username || !password || !question || !answer) throw new Error('Missing info');

    if (!usersCollection) throw new Error('Database not initialized');

    const existing = await usersCollection.findOne({ username });
    if (existing) {
        throw new Error('User exists');
    }

    const playerId = await getNextSequence('playerId');
    const hashedPassword = await bcrypt.hash(password, 10);
    const hashedAnswer = await bcrypt.hash(answer.trim().toLowerCase(), 10);

    await usersCollection.insertOne({
        username,
        password: hashedPassword,
        playerId,
        securityQuestion: question,
        securityAnswer: hashedAnswer,
        achievements: [],
        elo: 1000,
        tier: 'Bronze'
    });

    await unlockAchievement(username, 'awakening');

    return { message: 'User created' };
}

async function loginUser(username, password) {
    if (typeof username !== 'string' || typeof password !== 'string') {
        throw new Error('Invalid input format');
    }

    if (!usersCollection) throw new Error('Database not initialized');

    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new Error('Invalid credentials');

    if (!Array.isArray(user.achievements) || !user.achievements.includes('awakening')) {
        await unlockAchievement(username, 'awakening');
    }

    const refreshedUser = await usersCollection.findOne({ username });
    const playerId = refreshedUser.playerId;
    const elo = refreshedUser.elo ?? 1000;
    const tier = refreshedUser.tier ?? getTier(elo);
    const achievements = Array.isArray(refreshedUser.achievements) ? refreshedUser.achievements : [];

    const accessToken = jwt.sign({ sub: username, id: playerId }, SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign({ sub: username, id: playerId }, REFRESH_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken, username, playerId, elo, tier, achievements };
}

async function getSecurityQuestion(username) {
    if (!usersCollection) throw new Error('Database not initialized');

    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error('User not found');
    if (!user.securityQuestion) throw new Error('No security question set for this user');

    return { question: user.securityQuestion };
}

async function resetPassword(username, answer, newPassword) {
    if (!usersCollection) throw new Error('Database not initialized');

    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error('User not found');

    const match = await bcrypt.compare(answer.trim().toLowerCase(), user.securityAnswer);
    if (!match) throw new Error('Incorrect security answer');

    const newHashedPassword = await bcrypt.hash(newPassword, 10);

    await usersCollection.updateOne(
        { username },
        { $set: { password: newHashedPassword } }
    );

    return { message: 'Password updated successfully' };
}

function renewToken(refreshToken) {
    if (!refreshToken) throw new Error('No refresh token found');

    try {
        const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
        const newAccessToken = jwt.sign({ sub: decoded.sub, id: decoded.id }, SECRET, { expiresIn: '1h' });
        const newRefreshToken = jwt.sign({ sub: decoded.sub, id: decoded.id }, REFRESH_SECRET, { expiresIn: '7d' });

        return { token: newAccessToken, refreshToken: newRefreshToken, username: decoded.sub, playerId: decoded.id };
    } catch (err) {
        throw new Error('Invalid refresh token');
    }
}

async function renewTokenWithElo(refreshToken) {
    const base = renewToken(refreshToken);
    if (!usersCollection) return { ...base, elo: 1000, tier: 'Bronze', achievements: [] };

    const user = await usersCollection.findOne(
        { username: base.username },
        { projection: { elo: 1, tier: 1, achievements: 1, _id: 0 } }
    );
    const elo = user?.elo ?? 1000;
    const tier = user?.tier ?? getTier(elo);
    const achievements = Array.isArray(user?.achievements) ? user.achievements : [];
    return { ...base, elo, tier, achievements };
}

async function searchUsers(query, callerUsername) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!query || typeof query !== 'string') throw new Error('Invalid query');

    const results = await usersCollection.find(
        { username: { $regex: query, $options: 'i' } },
        { projection: { username: 1, playerId: 1, _id: 0 } }
    ).limit(10).toArray();

    return results.filter((u) => u.username !== callerUsername);
}

async function getUserByUsername(username) {
    if (!usersCollection) throw new Error('Database not initialized');
    const user = await usersCollection.findOne({ username }, { projection: { username: 1, playerId: 1, _id: 0 } });
    if (!user) throw new Error('User not found');
    return { username: user.username, playerId: user.playerId };
}

function calcElo(ratingA, ratingB, scoreA) {
    const expected = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
    return Math.round(ratingA + 32 * (scoreA - expected));
}

function getTier(elo) {
    if (elo >= 1500) return 'Gold';
    if (elo >= 1200) return 'Silver';
    return 'Bronze';
}

async function updateElo(winnerUsername, loserUsername) {
    if (!usersCollection) throw new Error('Database not initialized');

    const [winner, loser] = await Promise.all([
        usersCollection.findOne({ username: winnerUsername }),
        usersCollection.findOne({ username: loserUsername })
    ]);
    if (!winner || !loser) throw new Error('Player not found for ELO update');

    const winnerElo = winner.elo ?? 1000;
    const loserElo = loser.elo ?? 1000;

    const newWinnerElo = calcElo(winnerElo, loserElo, 1);
    const newLoserElo = calcElo(loserElo, winnerElo, 0);
    const newWinnerTier = getTier(newWinnerElo);
    const newLoserTier = getTier(newLoserElo);

    await Promise.all([
        usersCollection.updateOne({ username: winnerUsername }, { $set: { elo: newWinnerElo, tier: newWinnerTier } }),
        usersCollection.updateOne({ username: loserUsername }, { $set: { elo: newLoserElo, tier: newLoserTier } })
    ]);

    return {
        winner: { username: winnerUsername, elo: newWinnerElo, tier: newWinnerTier },
        loser: { username: loserUsername, elo: newLoserElo, tier: newLoserTier }
    };
}

async function saveGameResult(player1, player2, winner) {
    await Promise.all([
        tryUnlockAchievement(player1, 'cantina_patron'),
        tryUnlockAchievement(player2, 'cantina_patron'),
        winner ? tryUnlockAchievement(winner, 'first_strike') : Promise.resolve({ unlocked: false })
    ]);

    if (!winner) return null;
    const loser = winner === player1 ? player2 : player1;
    return await updateElo(winner, loser);
}

module.exports = {
    init,
    registerUser,
    loginUser,
    renewToken,
    renewTokenWithElo,
    getSecurityQuestion,
    resetPassword,
    searchUsers,
    getUserByUsername,
    saveGameResult,
    unlockAchievement
};
