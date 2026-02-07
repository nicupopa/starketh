const http = require('http');
const { MongoClient } = require('mongodb');
const { jwtSignHS256 } = require('./auth.js');

const url = 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';

async function startServer() {
    try {
        await client.connect();
        console.log('Auth Service connected to MongoDB');
        const db = client.db(dbName);
        const usersCollection = db.collection('users');

        http.createServer(async function (req, res) {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
            res.setHeader('Content-Type', 'application/json');

            if (req.method === 'OPTIONS') {
                res.writeHead(204);
                res.end();
                return;
            }

            // parse body
            const buffers = [];
            for await (const chunk of req) { buffers.push(chunk); }
            const body = buffers.length ? JSON.parse(Buffer.concat(buffers).toString()) : {};

            // register
            if (req.url === '/register' && req.method === 'POST') {
                const { username, password } = body;
                if (!username || !password) {
                    res.writeHead(400); return res.end(JSON.stringify({ error: "Missing info" }));
                }
                const existing = await usersCollection.findOne({ username });
                if (existing) {
                    res.writeHead(409); return res.end(JSON.stringify({ error: "User exists" }));
                }
                await usersCollection.insertOne({ username, password });
                res.writeHead(201); return res.end(JSON.stringify({ message: "User created" }));
            }

            // login
            if (req.url === '/login' && req.method === 'POST') {
                const { username, password } = body;
                const user = await usersCollection.findOne({ username, password });
                if (!user) {
                    res.writeHead(401); return res.end(JSON.stringify({ error: "Invalid credentials" }));
                }
                
                // generate token
                const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString('base64url');
                const payload = Buffer.from(JSON.stringify({ sub: username, exp: Date.now() + 3600000 })).toString('base64url');
                const SECRET = process.env.JWT_SECRET || "fallback_secret_for_dev";
                const signature = jwtSignHS256(header, payload, SECRET);
                
                res.writeHead(200);
                return res.end(JSON.stringify({ token: `${header}.${payload}.${signature}`, username }));
            }
        }).listen(8003);
        console.log('Auth Service listening on 8003');
    } catch (e) {
        console.error("Failed to connect to Mongo:", e);
    }
}

startServer();