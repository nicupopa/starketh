const http = require('http');
const logic = require('./logic.js');
const router = require('./router.js');

logic.init();

const server = http.createServer(async function (req, res) {
    // setup headers
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

    // parse body
    const buffers = [];
    for await (const chunk of req) { buffers.push(chunk); }
    
    let body = {};
    if (buffers.length) {
        try {
            body = JSON.parse(Buffer.concat(buffers).toString());
        } catch (err) {
            console.error("[AUTH] Invalid JSON received");
            res.writeHead(400);
            return res.end(JSON.stringify({ error: "Invalid JSON body" }));
        }
    }

    // give it to rouer to handle
    await router.handleRequest(req, res, body);
});

server.listen(8003);
console.log('Auth Service listening on 8003');