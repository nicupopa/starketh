const Player = require("./domain/player.js");
const Game = require("./domain/game.js");
const GameStates = require("./gameStates.js");

class GameControler{
    currentGameState ;

    constructor(){
        this.currentGameState = null;
    }


    createGame(){
        const player1 = new Player(1, "player1");
        const player2 = new Player(2, "player2");
        this.currentGameState = new GameStates(new Game(0, player1.id, player1.name, player2.id, player2.name), player1);
        console.log("Game created");
        
    }


    getCurrentGameState(){
        return this.currentGameState;
    }

    makeMove(piece, moove) {
        const Compute = require("./compute.js");
        const compute = new Compute();
        const newGameState = compute.computeMove(this.currentGameState, piece, moove);
        if(newGameState){
            console.log("Game state updated");
            this.currentGameState = newGameState;
            return true;
        }else{
            return false;
        }

    }




}

module.exports = GameControler;