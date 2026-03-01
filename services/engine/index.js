const http = require('http');
const {Server} = require("socket.io");
const ioHandler = require("./ioHandler.js");

const gameLogic = require('./logic.js');


const server = http.createServer(function (request, response) {
    console.log(`Received query for the game engine: ${request.url}`);
    gameLogic.manage(request, response);
    // For the server to be listening to request, it needs a port, which is set thanks to the listen function.
    });

const io = new Server(server);

ioHandler.init(io);



server.listen(8002);