const http = require('http');
const { Server } = require('socket.io');
const logic = require('./logic');
const router = require('./router');
const ioHandler = require('./ioHandler');

logic.init();

const PORT = 8005;

const server = http.createServer(async function (req, res) {
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

    // parse what came
    const buffers = [];
    for await (const chunk of req) { buffers.push(chunk); }

    // concat inro js object
    let body = {};
    if (buffers.length) {
        try {
            body = JSON.parse(Buffer.concat(buffers).toString());
        } catch {
            res.writeHead(400);
            return res.end(JSON.stringify({ error: 'Invalid JSON body' }));
        }
    }

    await router.handleRequest(req, res, body);
});

// social websocket server
const io = new Server(server, {
    path: '/social.io',
    cors: { origin: '*' }
});

ioHandler.init(io);

server.listen(PORT, () => {
    console.log(`Social Service listening on port ${PORT}`);
});
