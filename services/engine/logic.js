// url will be used to parse the url (captain obvious at your service).
const url = require('url');
// fs stands for FileSystem, it's the module to use to manipulate files on the disk.
const fs = require('fs');
// path is used only for its parse method, which creates an object containing useful information about the path.
const path = require('path');

// We will limit the search of files in the front folder (../../front from here).
// Note that fs methods consider the current folder to be the one where the app is run, that's why we don't need the "../.." before front.
const baseFrontPath = '/api/game';
// If the user requests a directory, a file can be returned by default.
const defaultFileIfFolder = "index.html";

const GameControler = require('./gameControler.js');
const gameControler = new GameControler();
/* Dict associating files' extension to a MIME type browsers understand. The reason why this is needed is that only
** the file's content is sent to the browser, so it cannot know for sure what kind of file it was to begin with,
** and so how to interpret it. To help, we will send the type of file in addition to its content.
** Note that the list is not exhaustive, you may need it to add some other MIME types (google is your friend). */
const mimeTypes = {
    '.ico': 'image/x-icon',
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.svg': 'image/svg+xml',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.md': 'text/plain',
    'default': 'application/octet-stream'
};

// Main method, exported at the end of the file. It's the one that will be called when a file is requested.
function manageRequest(request, response) {
    try {
        console.log(`Managing request ${request.url}`);

        const username = request.headers['x-user'] || "Anonymous";
        const playerId = request.headers['x-player-id'];

        console.log(`[GAME ENGINE] Request from user: ${username} (ID: ${playerId})`);
        // First let's parse the URL, extract the path, and parse it into an easy-to-use object.
        // We add the baseFrontPath at the beginning to limit the places to search for files.
        const parsedUrl = url.parse(request.url);
        let pathName = `.${parsedUrl.pathname}`;
        //let extension = path.parse(pathName).ext;
        // Uncomment the line below if you want to check in the console what url.parse() and path.parse() create.
        console.log(parsedUrl, pathName, path.parse(pathName));
        const params = new URLSearchParams(parsedUrl.query);

<<<<<<< HEAD
    // checck if user is allowed to play online
    try {
    if(parsedUrl.pathname.endsWith('/playOnline')) {
        response.setHeader('Content-Type', 'application/json');
        
        if (playerId === "guest" || !playerId) {
            response.statusCode = 401; // Unauthorized
            response.end(JSON.stringify({ error: "You must be logged in to play online." }));
        } else {
=======
        // checck if user is allowed to play online
        if(parsedUrl.pathname.endsWith('/playOnline')) {
            response.setHeader('Content-Type', 'application/json');

            if (playerId === "guest" || !playerId) {
                response.statusCode = 401; // Unauthorized
                response.end(JSON.stringify({ error: "You must be logged in to play online." }));
            } else {
                response.statusCode = 200;
                response.end(JSON.stringify({ message: "Online Multiplayer is coming soon!" }));
            }
            return; // Stop processing further
        }

        if(parsedUrl.pathname.endsWith('/createGame')) {
            const game = gameControler.createGame(username);
>>>>>>> bfe4f88 (Fix bug related to engine)
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json');
            console.log("game created and send back", game);
            response.end(JSON.stringify(game));
        }


        if(parsedUrl.pathname.endsWith('/makeMoove')) {
            const piece = params.get('piece');
            const moove = params.get('moove');
            const id = params.get('gameId');
            const x = params.get('x') ? parseInt(params.get('x')) : null;
            const y = params.get('y') ? parseInt(params.get('y')) : null;
            if(!id ){
                throw new Error("cannot make a move without game id");
            }
            console.log("query"+parsedUrl.query);
            console.log("la piece :"+piece, "want to do this :"+moove);
            if(x !== null && y !== null){
                console.log("at position x:"+x+" y:"+y);
            }
            const newState = gameControler.makeMove(piece, moove, x, y, id, playerId);
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(newState));
        }
        else if(parsedUrl.pathname.endsWith('/undo')) {
            console.log("Received UNDO request");
            const id = params.get('gameId');
            if(!id ){
                throw new Error("cannot undo without game id");
            }
            const previousState = gameControler.undoLastMove(id);
            console.log(previousState)
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(previousState));
        }
        if(parsedUrl.pathname.endsWith('/getGameState')) {
            const id = params.get("gameId");
            if(!id ){
                throw new Error("cannot get a game without game id");
            }
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(gameControler.getCurrentGameState(id)));
        }


        if(parsedUrl.pathname.endsWith('/endTurn')) {
            const id = params.get('gameId');
            if(!id ){
                throw new Error("cannot end turn without game id");
            }
            const result = gameControler.endTurn(id);
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(result));
        }
    } catch(error) {
        console.log(`error while processing ${request.url}: ${error}`);
        response.statusCode = 400;
        response.end(`Something in your request (${request.url}) is strange...`);
    }
}   

exports.manage = manageRequest;
