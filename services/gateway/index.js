const http = require('http');
const httpProxy = require('http-proxy');
const router = require('./router.js');
const { validateAuth } = require('./auth.js');

const PORT = process.env.PORT || 8000;

const proxy = httpProxy.createProxyServer();

proxy.on('error', function (err, req, res) {
    console.error("[PROXY ERROR]", err);
    res.writeHead(500);
    res.end('Proxy Error');
});

const server = http.createServer(async function(req, res) {
    await router.handleRequest(req, res, proxy);
});

const SOCIAL_URL = process.env.SOCIAL_URL || 'http://social:8005';

server.on('upgrade', (req, socket, head) => {
    console.log("get the upgrade requirement to enable the connection for a socket");
    if (req.url && req.url.startsWith('/social.io')) {
        proxy.ws(req, socket, head, { target: SOCIAL_URL });
    } else {
        proxy.ws(req, socket, head, { target: 'http://engine:8002' });
    }
});

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
});
