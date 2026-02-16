const { MongoClient } = require('mongodb');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';

const SECRET = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_SECRET + "_REFRESH";

let usersCollection = null;

if (!SECRET) {
    throw new Error("CRITICAL ERROR: JWT_SECRET is missing");
}

async function init() {
    try {
        await client.connect();
        console.log('Auth Service connected to MongoDB');
        const db = client.db(dbName);
        usersCollection = db.collection('users');
    } catch (e) {
        console.error("Failed to connect to MongoDB:", e);
    }
}

async function registerUser(username, password) {
    if (typeof username !== 'string' || typeof password !== 'string') {
        throw new Error("Invalid input format");
    }
    if (!username || !password) throw new Error("Missing info");

    if (!usersCollection) throw new Error("Database not initialized");

    const existing = await usersCollection.findOne({ username });
    if (existing) {
        throw new Error("User exists");
    }

    // hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    await usersCollection.insertOne({ username, password: hashedPassword });
    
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

    // generate tokens
    const accessToken = jwt.sign({ sub: username }, SECRET, { expiresIn: '1h' });
    const refreshToken = jwt.sign({ sub: username }, REFRESH_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken, username };
}

function renewToken(refreshToken) {
    if (!refreshToken) throw new Error("No refresh token found");

    try {
        const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
        const newAccessToken = jwt.sign({ sub: decoded.sub }, SECRET, { expiresIn: '1h' });
        return { token: newAccessToken, username: decoded.sub };
    } catch (err) {
        throw new Error("Invalid refresh token");
    }
}

module.exports = { init, registerUser, loginUser, renewToken };