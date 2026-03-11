const { MongoClient } = require('mongodb');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh_auth';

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

        // ensure counter exists
        const counter = await countersCollection.findOne({ _id: "playerId" });
        if (!counter) {
            await countersCollection.insertOne({ _id: "playerId", seq: 0 });
        }
    } catch (e) {
        console.error("Failed to connect to MongoDB:", e);
    }
}

// helper for counters
async function getNextSequence(name) {
    if (!countersCollection) throw new Error("Database not initialized");
    
    // increment sequence by 1
    const result = await countersCollection.findOneAndUpdate(
        { _id: name },
        { $inc: { seq: 1 } },
        { returnDocument: 'after', upsert: true }
    );

    // handle diff mangodb versions
    return result.value ? result.value.seq : result.seq;
}

async function registerUser(username, password, question, answer) {
    if (typeof username !== 'string' || typeof password !== 'string') {
        throw new Error("Invalid input format");
    }
    if (!username || !password || !question || !answer) throw new Error("Missing info");

    if (!usersCollection) throw new Error("Database not initialized");

    const existing = await usersCollection.findOne({ username });
    if (existing) {
        throw new Error("User exists");
    }

    // generate player id
    const playerId = await getNextSequence("playerId");

    // hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // hash security Q/A
    const hashedAnswer = await bcrypt.hash(answer.trim().toLowerCase(), 10);

    await usersCollection.insertOne({ 
        username, 
        password: hashedPassword,
        playerId: playerId,
        securityQuestion: question,
        securityAnswer: hashedAnswer
    });
    
    return { message: "User created" };
}

async function loginUser(username, password) {
    if (typeof username !== 'string' || typeof password !== 'string') {
        throw new Error("Invalid input format");
    }
    
    if (!usersCollection) throw new Error("Database not initialized");

    // find user
    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error("Invalid credentials");

    // compare hash
    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new Error("Invalid credentials");

    const playerId = user.playerId;

    // generate tokens
    const accessToken = jwt.sign({ sub: username, id: playerId }, SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign({ sub: username, id: playerId }, REFRESH_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken, username, playerId };
}

// get question for user
async function getSecurityQuestion(username) {
    if (!usersCollection) throw new Error("Database not initialized");
    
    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error("User not found");
    
    if (!user.securityQuestion) throw new Error("No security question set for this user");

    return { question: user.securityQuestion };
}

// reset password with answer
async function resetPassword(username, answer, newPassword) {
    if (!usersCollection) throw new Error("Database not initialized");

    const user = await usersCollection.findOne({ username });
    if (!user) throw new Error("User not found");

    // verify the security answer
    const match = await bcrypt.compare(answer.trim().toLowerCase(), user.securityAnswer);
    if (!match) throw new Error("Incorrect security answer");

    // hash new pass
    const newHashedPassword = await bcrypt.hash(newPassword, 10);

    // update database
    await usersCollection.updateOne(
        { username },
        { $set: { password: newHashedPassword } }
    );

    return { message: "Password updated successfully" };
}

function renewToken(refreshToken) {
    if (!refreshToken) throw new Error("No refresh token found");

    try {
        const decoded = jwt.verify(refreshToken, REFRESH_SECRET);

        const newAccessToken = jwt.sign({ sub: decoded.sub, id: decoded.id }, SECRET, { expiresIn: '1h' });
        const newRefreshToken = jwt.sign({ sub: decoded.sub, id: decoded.id }, REFRESH_SECRET, { expiresIn: '7d' });

        return { token: newAccessToken, refreshToken: newRefreshToken, username: decoded.sub, playerId: decoded.id };
    } catch (err) {
        throw new Error("Invalid refresh token");
    }
}

// called by social service
// chain: social/logic.js -> callAuth() -> GET /internal/search-users

// returns >10 users whose username matches
async function searchUsers(query, callerUsername) {
    if (!usersCollection) throw new Error("Database not initialized");
    if (!query || typeof query !== 'string') throw new Error("Invalid query");

    const results = await usersCollection.find(
        { username: { $regex: query, $options: 'i' } },
        { projection: { username: 1, playerId: 1, _id: 0 } }
    ).limit(10).toArray();

    return results.filter(u => u.username !== callerUsername);
}

// gives { username, playerId }
// called by social/logic.js -> sendFriendRequest() 
async function getUserByUsername(username) {
    if (!usersCollection) throw new Error("Database not initialized");
    const user = await usersCollection.findOne({ username }, { projection: { username: 1, playerId: 1, _id: 0 } });
    if (!user) throw new Error("User not found");
    return { username: user.username, playerId: user.playerId };
}

module.exports = { init, registerUser, loginUser, renewToken, getSecurityQuestion, resetPassword, searchUsers, getUserByUsername };