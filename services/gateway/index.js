const http = require('http');
const httpProxy = require('http-proxy');
const router = require('./router.js');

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

server.listen(PORT, () => {
    console.log(`Gateway listening on port ${PORT}`);
});
