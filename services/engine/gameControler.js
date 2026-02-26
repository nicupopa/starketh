const Player = require("/app/shared/domain/player.js");
const Game = require("/app/shared/domain/game.js");
const GameStates = require("./gameStates.js");
const Compute = require("./compute.js");


class GameControler{
    currentGameState ;
    allGame = {};
    computeGameState;
    compute;
    numberOfGame ;

    constructor(){
        this.currentGameState = null;
        this.numberOfGame = 0 ;
    }

    getGameState(id){
        const result = this.allGame[id];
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


    getCurrentGameState(id){
        const game = this.getGameState(id);
        return game;
    }

    makeMove(piece, moove,x,y,id, playerId) {
        var game = this.getGameState(id);
        game.makeMove(piece,moove,x,y);
        //to make sure we have the update game but as a pointer it should do it alone
        this.allGame[id] = game ;
        return game;

    }


    undoLastMove(id){
        var game = this.getGameState(id);
        game.undoLastMove();
        return game;
    }

    // helper for savegame details
    async saveGameResult(game) {
        try {
            const response = await fetch('http://authentification:8003/save-game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    player1: game.player1Name,
                    player2: game.player2Name,
                    winner: game.winner,
                    date: new Date()
                })
            });
            console.log("[ENGINE] Game result sent to database:", response.status);
        } catch (error) {
            console.error("[ENGINE] Failed to save game:", error);
        }
    }

    endTurn(id){
        var game = this.getGameState(id);
        const result = game.endTurn();

        if (!result) {
            return { error: "Cannot end turn (No move made?)" };
        }

        // check for winner
        if (game.gameState === "WIN" || game.gameState === "DRAW" || result.winner) {
            console.log("Game Over! Saving history...");
            this.saveGameResult(game);
        }

        return result;
    }



}

module.exports = GameControler;