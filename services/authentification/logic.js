const { MongoClient } = require('mongodb');
const { jwtSignHS256 } = require('./auth.js');

// connection
const url = 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';

let usersCollection = null;

// initialize database connection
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

// main handler
async function manage(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // parser
    const buffers = [];
    for await (const chunk of req) {
        buffers.push(chunk);
    }
    const body = buffers.length ? JSON.parse(Buffer.concat(buffers).toString()) : {};

    // routes
    try {
        if (req.url === '/register' && req.method === 'POST') {
            await handleRegister(body, res);
        } else if (req.url === '/login' && req.method === 'POST') {
            await handleLogin(body, res);
        } else {
            res.writeHead(404);
            res.end(JSON.stringify({ error: "Route not found" }));
        }
    } catch (error) {
        console.error("Error processing request:", error);
        res.writeHead(500);
        res.end(JSON.stringify({ error: "Internal Server Error" }));
    }
}

// register
async function handleRegister(body, res) {
    const { username, password } = body;
    
    if (!username || !password) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: "Missing username or password" }));
    }

    if (!usersCollection) {
        res.writeHead(500);
        return res.end(JSON.stringify({ error: "Database not initialized" }));
    }

    const existing = await usersCollection.findOne({ username });
    if (existing) {
        res.writeHead(409);
        return res.end(JSON.stringify({ error: "User already exists" }));
    }

    await usersCollection.insertOne({ username, password });
    console.log(`User registered: ${username}`);
    
    res.writeHead(201);
    return res.end(JSON.stringify({ message: "User created" }));
}

// Login
async function handleLogin(body, res) {
    const { username, password } = body;
    
    if (!usersCollection) {
        res.writeHead(500);
        return res.end(JSON.stringify({ error: "Database not initialized" }));
    }

    const user = await usersCollection.findOne({ username, password });
    if (!user) {
        res.writeHead(401);
        return res.end(JSON.stringify({ error: "Invalid credentials" }));
    }

    const header = { alg: "HS256", typ: "JWT" };
    const payload = { 
        sub: username, 
        exp: Math.floor(Date.now() / 1000) + (60 * 60)
    };
    const SECRET = process.env.JWT_SECRET;

    if (!SECRET) {
        throw new Error("CRITICAL ERROR: JWT_SECRET is missing");
    }

    try {
        const b64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
        const b64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
        
        const signature = jwtSignHS256(b64Header, b64Payload, secret);
        const token = `${b64Header}.${b64Payload}.${signature}`;

        res.writeHead(200);
        return res.end(JSON.stringify({ token, username }));
    } catch (e) {
        console.error(e);
        res.writeHead(500);
        return res.end(JSON.stringify({ error: "Token generation failed" }));
    }
}

module.exports = { init, manage };