const http = require('http');
const {Server} = require("socket.io");
const ioChatHandler = require("./ioChatHandler");



const server = http.createServer(function (request, response) {
    console.log(`Received query for the chat: ${request.url}`);
    // For the server to be listening to request, it needs a port, which is set thanks to the listen function.
    });

const io = new Server(server);
console.log("ici dans le chat service");
ioChatHandler.init(io);



server.listen(8006);