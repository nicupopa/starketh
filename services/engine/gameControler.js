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

    createGame(){
        const player1 = new Player(1, "player1");
        const player2 = new Player(2, "player2");
        var game = new GameStates(new Game(this.numberOfGame, player1.id, player1.name, player2.id, player2.name), player1);
        console.log("Game number "+ this.numberOfGame + " created",game);
        this.allGame[this.numberOfGame] = game ;
        console.log(this.allGame);
        this.numberOfGame++;
        return game  ;
    }


    getCurrentGameState(id){
        const game = this.getGameState(id);
        return game;
    }

    makeMove(piece, moove,x,y,id) {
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



    endTurn(id){
        var game = this.getGameState(id);
        return game.endTurn();
    }




}

module.exports = GameControler;