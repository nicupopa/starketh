const Player = require("./domain/player.js");
const Game = require("./domain/game.js");
const GameStates = require("./gameStates.js");
const Compute = require("./compute.js");


class GameControler{
    currentGameState ;
    computeGameState;
    compute;

    constructor(){
        this.currentGameState = null;
        this.compute = new Compute();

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

    makeMove(piece, moove,x,y) {
        this.computeGameState = this.compute.computeMove(this.currentGameState, piece, moove,x,y);
        return this.computeGameState;

    }

    endTurn(){

        //update current game state if there is a computed one for valid the current gameState
        if(this.computeGameState){
            console.log("Game state updated");
            this.currentGameState = this.computeGameState;
        }
        //how i want the result looklike whith all the info about laser path and removed piece
            var result = {
            gameState: this.currentGameState,
            laserPath: [],
            removedPiece: null,
        };

        //find current player sphinx to shoot laser
        var currentShpinx = null;
        this.currentGameState.getGame().pieces.forEach((piece) => {
            if(piece.name.includes("Sphinx") && piece.ownerId == this.currentGameState.getCurrentPlayer().id){
                currentShpinx = piece;
            }
        });
        
        console.log("Current player sphinx: "+currentShpinx.getOwner()+" orientation: "+currentShpinx.getOrientation());


        //shoot laser only if no cooldown
        if(!this.currentGameState.getCooldowns(currentShpinx.getId())){ 
            const r = this.compute.computeLaser(this.currentGameState,currentShpinx);
            result.removedPiece = r.removedPieces;
            result.laserPath = r.route;
            result.gameState = r.gameState;
        }

        //increment turn and change current player
        if(this.currentGameState.getCurrentPlayer().id == this.currentGameState.getGame().player1.id){
            this.currentGameState.currentPlayer = this.currentGameState.getGame().player2;
        }else{
            this.currentGameState.currentPlayer = this.currentGameState.getGame().player1;
        }
        this.currentGameState.incrementTurn();
        this.getCurrentGameState().resetMoove();
        return result;
    }


}

module.exports = GameControler;