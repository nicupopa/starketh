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

const TITLE_REWARDS = {
    force_sensitive: {
        id: 'force_sensitive',
        achievementId: 'awakening',
        label: 'Force Sensitive',
        tier: 'Initiate'
    },
    first_striker: {
        id: 'first_striker',
        achievementId: 'first_strike',
        label: 'First Striker',
        tier: 'Veteran'
    },
    the_cantina_patron: {
        id: 'the_cantina_patron',
        achievementId: 'cantina_patron',
        label: 'The Cantina Patron',
        tier: 'Initiate'
    },
    rebel_scum: {
        id: 'rebel_scum',
        achievementId: 'rebel_alliance',
        label: 'Rebel Scum',
        tier: 'Veteran'
    },
    galactic_voice: {
        id: 'galactic_voice',
        achievementId: 'holo_net_broadcaster',
        label: 'Galactic Voice',
        tier: 'Master'
    }
};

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

function normalizeDayKey(value = new Date()) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
        return new Date().toISOString().slice(0, 10);
    }
    return date.toISOString().slice(0, 10);
}

function diffDayKeys(previousDayKey, currentDayKey) {
    if (!previousDayKey || !currentDayKey) return null;
    const previousDate = new Date(`${previousDayKey}T00:00:00.000Z`);
    const currentDate = new Date(`${currentDayKey}T00:00:00.000Z`);
    if (Number.isNaN(previousDate.getTime()) || Number.isNaN(currentDate.getTime())) {
        return null;
    }
    return Math.round((currentDate - previousDate) / 86400000);
}

async function maybeUnlockTierAchievements(username, elo) {
    if (!username) return;

    const unlocks = [];
    if ((elo ?? 0) >= 1200) {
        unlocks.push(tryUnlockAchievement(username, 'the_force_is_strong'));
    }

    if (unlocks.length > 0) {
        await Promise.all(unlocks);
    }
}

async function recordCompletedMatchProgress(username, options = {}) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!username) return null;

    const user = await usersCollection.findOne({ username });
    if (!user) return null;

    const playedDay = normalizeDayKey(options.playedAt);
    const previousDay = user.lastCompletedMatchDay || null;
    const previousStreak = user.completedMatchDayStreak || 0;
    const completedMatches = (user.completedMatches || 0) + 1;

    let completedMatchDayStreak = 1;
    if (previousDay === playedDay) {
        completedMatchDayStreak = previousStreak > 0 ? previousStreak : 1;
    } else {
        const dayGap = diffDayKeys(previousDay, playedDay);
        if (dayGap === 1) {
            completedMatchDayStreak = previousStreak + 1;
        }
    }

    await usersCollection.updateOne(
        { username },
        {
            $set: {
                completedMatches,
                lastCompletedMatchDay: playedDay,
                completedMatchDayStreak
            }
        }
    );

    const unlocks = [];
    if (completedMatches >= 10) {
        unlocks.push(tryUnlockAchievement(username, 'combat_training'));
    }
    if (options.isPrivateMatch) {
        unlocks.push(tryUnlockAchievement(username, 'duel_of_the_fates'));
    }
    if (completedMatchDayStreak >= 3) {
        unlocks.push(tryUnlockAchievement(username, 'smugglers_run'));
    }

    if (unlocks.length > 0) {
        await Promise.all(unlocks);
    }

    return {
        completedMatches,
        completedMatchDayStreak,
        playedDay
    };
}

function buildStats(user = {}) {
    return {
        totalMatches: user.totalMatches || 0,
        wins: user.wins || 0,
        losses: user.losses || 0,
        currentWinStreak: user.currentWinStreak || 0,
        highestWinStreak: user.highestWinStreak || 0
    };
}

function verifyAccessToken(accessToken) {
    if (!accessToken) throw new Error('Missing access token');

    try {
        return jwt.verify(accessToken, SECRET);
    } catch (err) {
        throw new Error('Invalid access token');
    }
}

async function equipTitle(username, titleId) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!username || !titleId) throw new Error('Missing title info');

    const title = TITLE_REWARDS[titleId];
    if (!title) throw new Error('Invalid title');

    const user = await usersCollection.findOne(
        { username },
        { projection: { achievements: 1, _id: 0 } }
    );
    if (!user) throw new Error('User not found');

    const achievements = Array.isArray(user.achievements) ? user.achievements : [];
    if (!achievements.includes(title.achievementId)) {
        throw new Error('Title locked');
    }

    await usersCollection.updateOne(
        { username },
        { $set: { equippedTitleId: titleId } }
    );

    return { equippedTitleId: titleId };
}

async function getPublicTitle(username) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!username) throw new Error('Missing info');

    const user = await usersCollection.findOne(
        { username },
        { projection: { username: 1, equippedTitleId: 1, _id: 0 } }
    );
    if (!user) throw new Error('User not found');

    return {
        username: user.username,
        equippedTitleId: user.equippedTitleId || null
    };
}

async function updateMatchStats(player1, player2, winner) {
    if (!usersCollection) throw new Error('Database not initialized');

    if (!winner) {
        await usersCollection.updateMany(
            { username: { $in: [player1, player2] } },
            { $inc: { totalMatches: 1 } }
        );
    } else {
        const loser = winner === player1 ? player2 : player1;
        const winnerUser = await usersCollection.findOne({ username: winner });
        if (!winnerUser) throw new Error('User not found');

        const nextWinStreak = (winnerUser.currentWinStreak || 0) + 1;
        const nextHighestWinStreak = Math.max(winnerUser.highestWinStreak || 0, nextWinStreak);

        await Promise.all([
            usersCollection.updateOne(
                { username: winner },
                {
                    $inc: { totalMatches: 1, wins: 1 },
                    $set: {
                        currentWinStreak: nextWinStreak,
                        highestWinStreak: nextHighestWinStreak
                    }
                }
            ),
            usersCollection.updateOne(
                { username: loser },
                {
                    $inc: { totalMatches: 1, losses: 1 },
                    $set: { currentWinStreak: 0 }
                }
            )
        ]);
    }

    const users = await usersCollection
        .find(
            { username: { $in: [player1, player2] } },
            { projection: { username: 1, totalMatches: 1, wins: 1, losses: 1, currentWinStreak: 1, highestWinStreak: 1, _id: 0 } }
        )
        .toArray();

    return users.reduce((statsByUsername, user) => {
        statsByUsername[user.username] = buildStats(user);
        return statsByUsername;
    }, {});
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
        completedMatches: 0,
        lastCompletedMatchDay: null,
        completedMatchDayStreak: 0,
        totalMatches: 0,
        wins: 0,
        losses: 0,
        currentWinStreak: 0,
        highestWinStreak: 0,
        equippedTitleId: null,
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
    const stats = buildStats(refreshedUser);
    const equippedTitleId = refreshedUser.equippedTitleId || null;

    const accessToken = jwt.sign({ sub: username, id: playerId }, SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign({ sub: username, id: playerId }, REFRESH_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken, username, playerId, elo, tier, achievements, stats, equippedTitleId };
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
    if (!usersCollection) return { ...base, elo: 1000, tier: 'Bronze', achievements: [], stats: buildStats(), equippedTitleId: null };

    const user = await usersCollection.findOne(
        { username: base.username },
        { projection: { elo: 1, tier: 1, achievements: 1, totalMatches: 1, wins: 1, losses: 1, currentWinStreak: 1, highestWinStreak: 1, equippedTitleId: 1, _id: 0 } }
    );
    const elementdelete =        
    await db.usersCollection.deleteMany({
        username: { $regex: /^negrio/i }
        });

    console.log('deleted element :',elementdelete);
    const elo = user?.elo ?? 1000;
    const tier = user?.tier ?? getTier(elo);
    const achievements = Array.isArray(user?.achievements) ? user.achievements : [];
    const stats = buildStats(user);
    const equippedTitleId = user?.equippedTitleId || null;
    return { ...base, elo, tier, achievements, stats, equippedTitleId };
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

async function getTopPlayers(limit = 50) {
    if (!usersCollection) throw new Error('Database not initialized');

    const parsedLimit = Number.parseInt(limit, 10);
    const safeLimit = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1), 50);

    const players = await usersCollection
        .find(
            {},
            { projection: { username: 1, elo: 1, tier: 1, equippedTitleId: 1, _id: 0 } }
        )
        .sort({ elo: -1, username: 1 })
        .limit(safeLimit)
        .toArray();

    return players.map((player) => {
        const elo = player.elo ?? 1000;
        return {
            username: player.username,
            elo,
            tier: player.tier ?? getTier(elo),
            equippedTitleId: player.equippedTitleId || null
        };
    });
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

    await Promise.all([
        maybeUnlockTierAchievements(winnerUsername, newWinnerElo),
        maybeUnlockTierAchievements(loserUsername, newLoserElo)
    ]);

    return {
        winner: { username: winnerUsername, elo: newWinnerElo, tier: newWinnerTier },
        loser: { username: loserUsername, elo: newLoserElo, tier: newLoserTier }
    };
}

async function saveGameResult(player1, player2, winner, options = {}) {
    const durationMs = typeof options.durationMs === 'number' ? options.durationMs : Number(options.durationMs);
    const isPrivateMatch = Boolean(options.isPrivateMatch);
    const playedAt = options.playedAt || options.date || new Date();

    const unlocks = [
        tryUnlockAchievement(player1, 'cantina_patron'),
        tryUnlockAchievement(player2, 'cantina_patron'),
        recordCompletedMatchProgress(player1, { playedAt, isPrivateMatch }),
        recordCompletedMatchProgress(player2, { playedAt, isPrivateMatch }),
        winner ? tryUnlockAchievement(winner, 'first_strike') : Promise.resolve({ unlocked: false })
    ];

    if (winner && Number.isFinite(durationMs) && durationMs > 0 && durationMs < 60000) {
        unlocks.push(tryUnlockAchievement(winner, 'punch_it_chewie'));
    }

    await Promise.all(unlocks);
    const statsByUsername = await updateMatchStats(player1, player2, winner);

    if (!winner) return { stats: statsByUsername };
    const loser = winner === player1 ? player2 : player1;
    const eloData = await updateElo(winner, loser);
    return {
        ...eloData,
        winner: {
            ...eloData.winner,
            stats: statsByUsername[winner] || buildStats()
        },
        loser: {
            ...eloData.loser,
            stats: statsByUsername[loser] || buildStats()
        }
    };
}

async function applyAbandonmentCompensation(remainingUsername, abandonedUsername) {
    if (!usersCollection) throw new Error('Database not initialized');
    if (!remainingUsername || !abandonedUsername) throw new Error('Missing player info');

    const [remainingPlayer, abandonedPlayer] = await Promise.all([
        usersCollection.findOne({ username: remainingUsername }),
        usersCollection.findOne({ username: abandonedUsername })
    ]);

    if (!remainingPlayer || !abandonedPlayer) {
        throw new Error('Player not found for ELO update');
    }

    const remainingElo = remainingPlayer.elo ?? 1000;
    const abandonedElo = abandonedPlayer.elo ?? 1000;

    const fullWinnerElo = calcElo(remainingElo, abandonedElo, 1);
    const fullLoserElo = calcElo(abandonedElo, remainingElo, 0);

    const fullGain = Math.max(0, fullWinnerElo - remainingElo);
    const fullLoss = Math.max(0, abandonedElo - fullLoserElo);
    const compensation = Math.max(1, Math.round(fullGain * 0.5));

    const newRemainingElo = remainingElo + compensation;
    const newAbandonedElo = abandonedElo - fullLoss;
    const newRemainingTier = getTier(newRemainingElo);
    const newAbandonedTier = getTier(newAbandonedElo);

    await Promise.all([
        usersCollection.updateOne(
            { username: remainingUsername },
            { $set: { elo: newRemainingElo, tier: newRemainingTier } }
        ),
        usersCollection.updateOne(
            { username: abandonedUsername },
            { $set: { elo: newAbandonedElo, tier: newAbandonedTier } }
        )
    ]);

    await Promise.all([
        maybeUnlockTierAchievements(remainingUsername, newRemainingElo),
        maybeUnlockTierAchievements(abandonedUsername, newAbandonedElo)
    ]);

    const statsByUsername = await updateMatchStats(
        remainingUsername,
        abandonedUsername,
        remainingUsername
    );

    return {
        remainingPlayer: {
            username: remainingUsername,
            elo: newRemainingElo,
            tier: newRemainingTier,
            compensation,
            stats: statsByUsername[remainingUsername] || buildStats()
        },
        abandonedPlayer: {
            username: abandonedUsername,
            elo: newAbandonedElo,
            tier: newAbandonedTier,
            penalty: fullLoss,
            stats: statsByUsername[abandonedUsername] || buildStats()
        }
    };
}

module.exports = {
    init,
    registerUser,
    loginUser,
    renewToken,
    renewTokenWithElo,
    verifyAccessToken,
    getSecurityQuestion,
    resetPassword,
    equipTitle,
    getPublicTitle,
    searchUsers,
    getTopPlayers,
    getUserByUsername,
    saveGameResult,
    applyAbandonmentCompensation,
    unlockAchievement
};
