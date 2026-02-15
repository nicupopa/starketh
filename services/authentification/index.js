const http = require('http');
const { MongoClient } = require('mongodb');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';
const SECRET = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_SECRET + "_REFRESH";

if (!SECRET) throw new Error("CRITICAL ERROR: JWT_SECRET is missing");

async function startServer() {
    try {
        await client.connect();
        console.log('Auth Service connected to MongoDB');
        const db = client.db(dbName);
        const usersCollection = db.collection('users');

        http.createServer(async function (req, res) {
            // CORS Headers
            res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
            res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
            res.setHeader('Access-Control-Allow-Credentials', 'true');
            res.setHeader('Content-Type', 'application/json');

            if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

            const buffers = [];
            for await (const chunk of req) { buffers.push(chunk); }
            const body = buffers.length ? JSON.parse(Buffer.concat(buffers).toString()) : {};

            const getCookie = (name) => {
                const cookieHeader = req.headers.cookie;
                if (!cookieHeader) return null;
                const cookies = cookieHeader.split(';').map(c => c.trim());
                const cookie = cookies.find(c => c.startsWith(name + '='));
                return cookie ? cookie.split('=')[1] : null;
            };


            // REGISTER
            if (req.url === '/register' && req.method === 'POST') {
                const { username, password } = body;
                
                // validate input
                if (typeof username !== 'string' || typeof password !== 'string') {
                    res.writeHead(400); 
                    return res.end(JSON.stringify({ error: "Invalid input format" }));
                }

                if (!username || !password) {
                    res.writeHead(400); return res.end(JSON.stringify({ error: "Missing info" }));
                }
                
                // Check if user exists
                const existing = await usersCollection.findOne({ username });
                if (existing) {
                    res.writeHead(409); return res.end(JSON.stringify({ error: "User exists" }));
                }

                // HASH THE PASS
                try {
                    const hashedPassword = await bcrypt.hash(password, 10);
                    
                    // save pass
                    await usersCollection.insertOne({ username, password: hashedPassword });
                    
                    res.writeHead(201); return res.end(JSON.stringify({ message: "User created" }));
                } catch (err) {
                    console.error(err);
                    res.writeHead(500); return res.end(JSON.stringify({ error: "Error creating user" }));
                }
            }

            // LOGIN
            if (req.url === '/login' && req.method === 'POST') {
                const { username, password } = body;

                if (typeof username !== 'string' || typeof password !== 'string') {
                    res.writeHead(400); 
                    return res.end(JSON.stringify({ error: "Invalid input format" }));
                }

                // find by username
                const user = await usersCollection.findOne({ username });
                
                if (!user) {
                    res.writeHead(401); return res.end(JSON.stringify({ error: "Invalid credentials" }));
                }

                // compare pass w stored hash
                const match = await bcrypt.compare(password, user.password);

                if (!match) {
                    res.writeHead(401); return res.end(JSON.stringify({ error: "Invalid credentials" }));
                }

                // issue tokens
                const accessToken = jwt.sign({ sub: username }, SECRET, { expiresIn: '1h' });
                const refreshToken = jwt.sign({ sub: username }, REFRESH_SECRET, { expiresIn: '7d' });

                res.setHeader('Set-Cookie', `jwt=${refreshToken}; HttpOnly; Path=/; Max-Age=604800; SameSite=Lax`);

                res.writeHead(200);
                return res.end(JSON.stringify({ token: accessToken, username }));
            }

            // RENEW
            if (req.url === '/renew' && (req.method === 'POST' || req.method === 'GET')) {
                const refreshToken = getCookie('jwt');
                if (!refreshToken) {
                    res.writeHead(401); return res.end(JSON.stringify({ error: "No refresh token found" }));
                }
                try {
                    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
                    const newAccessToken = jwt.sign({ sub: decoded.sub }, SECRET, { expiresIn: '1h' });
                    res.writeHead(200);
                    return res.end(JSON.stringify({ token: newAccessToken, username: decoded.sub }));
                } catch (err) {
                    res.writeHead(403); return res.end(JSON.stringify({ error: "Invalid refresh token" }));
                }
            }

            // LOGOUT
            if (req.url === '/logout' && req.method === 'POST') {
                res.setHeader('Set-Cookie', `jwt=; HttpOnly; Path=/; Max-Age=0;`);
                res.writeHead(200);
                return res.end(JSON.stringify({ message: "Logged out" }));
            }

        }).listen(8003);
        console.log('Auth Service listening on 8003');
    } catch (e) { console.error("Failed to connect to Mongo:", e); }
}
startServer();