const http = require('http');
const logic = require('./logic');

http.createServer(function (request, response) {
    console.log(`Received query for the game engine: ${request.url}`);
    logic.manage(request, response);
}).listen(8004)