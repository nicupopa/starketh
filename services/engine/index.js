const http = require('http');

const gameLogic = require('./logic.js');

http.createServer(function (request, response) {
    console.log(`Received query for the game engine: ${request.url}`);
    gameLogic.manage(request, response);
    // For the server to be listening to request, it needs a port, which is set thanks to the listen function.
    }).listen(8002);