const http = require('http');
const logic = require('./logic.js');

logic.init();

// start server
const server = http.createServer(function (request, response) {
    logic.manage(request, response);
});

server.listen(8003, () => {
    console.log('Auth Service listening on port 8003');
});