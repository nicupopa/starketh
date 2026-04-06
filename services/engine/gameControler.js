const Player = require("/app/shared/domain/player.js");
const Game = require("/app/shared/domain/game.js");
const GameStates = require("./gameStates.js");
const Compute = require("./compute.js");


class GameControler{
    currentGameState ;
    allGame = {};
    room = {} ;
    onlineGames = {};
    computeGameState;
    compute;
    numberOfGame ;
    numberOfOnlineGame;
    currentGapElo = 10 ;


    constructor(){
        this.currentGameState = null;
        this.numberOfGame = 0 ;
        this.numberOfOnlineGame = 0 ;

    }

    getGameState(id){
        const result = this.allGame[id];
        if (result) {
            result.syncPlayerTimers();
        }
        return result;
    }

    createGame(playerName){
        const p1Name = playerName || "Player 1";
        
        const player1 = new Player(1, p1Name);
        const player2 = new Player(2, "Player 2 (Guest)"); // for local play P2 is guest
        
        var game = new GameStates(new Game(this.numberOfGame, player1.id, player1.name, player2.id, player2.name), player1);
        
        console.log(`[GAME ENGINE] Created Game #${this.numberOfGame} for user: ${p1Name}`);
        
        this.allGame[this.numberOfGame] = game;
        this.numberOfGame++;
        return game;
    }

    findOnlineGame(idPlayer,eloPlayer){
        for(const [elo,idPlayerInRoom] of Object.entries(room)){
            //check if a room corespond to his elo 
            if(Math.abs(elo-eloPlayer < currentGapElo)){
                return this.createOnlineGame(idPlayerInRoom,idPlayer);
            }else{
                //else we create a new room for him and we wait till we have a game 
                this.room[eloPlayer] = idPlayer ;
                
            }
        }
    }

    createOnlineGame(id1,id2,userName1,userName2, options = {}){
        const p1Name =  userName1;
        const p2Name =  userName2;

        const player1 = new Player(1, p1Name);
        const player2 = new Player(2, p2Name); 
        
        var game = new GameStates(new Game(this.numberOfOnlineGame, player1.id, player1.name, player2.id, player2.name), player1);
        game.startedAt = Date.now();
        game.isPrivateMatch = Boolean(options.isPrivateMatch);
        
        console.log(`[GAME ENGINE] Created Game #${this.numberOfOnlineGame} for user: ${p1Name}`);
        
        this.onlineGames[this.numberOfOnlineGame] = game;
        this.numberOfOnlineGame++;
        return game;

    }


    getCurrentGameState(id){
        const game = this.getGameState(id);
        return game;
    }

    makeMove(piece, moove,x,y,id, playerId,gameState = null) {
        console.log("gamestate if online equal to ",gameState);
        var game = gameState? gameState: this.getGameState(id);
        game.syncPlayerTimers();
        game.makeMove(piece,moove,x,y);
        //to make sure we have the update game but as a pointer it should do it alone
        //if not online game we store there
        if(!gameState)this.allGame[id] = game ;
        return game;

    }

    getCurrentPlayer(gameState){
        gameState.syncPlayerTimers();
        return gameState.getCurrentPlayer();
    }


    undoLastMove(id,gameState){
        var game = gameState?gameState : this.getGameState(id);
        game.syncPlayerTimers();
        game.undoLastMove();
        return game;
    }

    // helper for savegame details — returns parsed ELO data for ioHandler
    async saveGameResult(game) {
        try {
            const response = await fetch('http://authentification:8003/save-game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    player1: game.player1Name,
                    player2: game.player2Name,
                    winner: game.winner,
                    durationMs: game.startedAt ? Math.max(0, Date.now() - game.startedAt) : null,
                    isPrivateMatch: Boolean(game.isPrivateMatch),
                    date: new Date()
                })
            });
            const data = await response.json();
            console.log("[ENGINE] Game result sent to database:", response.status);
            return data; // { winner: {...}, loser: {...} } or null for draw
        } catch (error) {
            console.error("[ENGINE] Failed to save game:", error);
            return null;
        }
    }

    async saveAbandonmentResult(remainingPlayer, abandonedPlayer) {
        try {
            const response = await fetch('http://authentification:8003/abandon-game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    remainingPlayer,
                    abandonedPlayer,
                    date: new Date()
                })
            });
            const data = await response.json();
            console.log("[ENGINE] Abandonment result sent to database:", response.status);
            return data;
        } catch (error) {
            console.error("[ENGINE] Failed to save abandonment result:", error);
            return null;
        }
    }

    endTurn(id, gamestate = null) {
        const game = gamestate ?? this.getGameState(id);
        game.syncPlayerTimers();

        if (game.isEnd() || game.getWinner()) {
            return {
                gameState: game,
                laserPath: [],
                removedPiece: null,
            };
        }

        const result = game.endTurn();

        if (!result) {
            return { error: "Cannot end turn (No move made?)" };
        }

        // check for winner — return eloData promise for ioHandler to await
        if (game.gameState === "WIN" || game.gameState === "DRAW" || result.winner) {
            console.log("Game Over! Saving history...");
            // return a special envelope so ioHandler can await eloData
            return {
                result,
                eloDataPromise: this.saveGameResult(game)
            };
        }

        return result;
    }



}

module.exports = GameControler;
