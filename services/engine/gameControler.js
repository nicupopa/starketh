const Player = require("./domain/player.js");
const Game = require("./domain/game.js");
const GameStates = require("./gameStates.js");
const Compute = require("./compute.js");


class GameControler{
    currentGameState ;
    computeGameState;
    compute;
    history;

    constructor(){
        this.currentGameState = null;
        this.compute = new Compute();
        this.history = [];
    }


    createGame(){
        const player1 = new Player(1, "player1");
        const player2 = new Player(2, "player2");
        this.currentGameState = new GameStates(new Game(0, player1.id, player1.name, player2.id, player2.name), player1);
        this.history = [];
        console.log("Game created");
        
    }


    getCurrentGameState(){
        console.log(this.currentGameState == this.computeGameState);
        return this.currentGameState;
    }

    makeMove(piece, moove,x,y) {
        this.computeGameState = this.compute.computeMove(this.currentGameState, piece, moove,x,y);
        console.log("Move computed: ", this.computeGameState);
        return this.computeGameState;

    }


    undoLastMove(){
        this.currentGameState = this.compute.undoLastMove(this.currentGameState);
        return this.currentGameState;
    }


    //undoLastMove() {
    //    if (this.history.length === 0) {
    //        console.log("No moves to undo");
    //        return this.currentGameState;
    //    }
//
    //    const lastAction = this.history.pop();
    //    const pieceId = lastAction.pieceId;
    //    const move = lastAction.move;
//
    //    console.log(`Undoing move: ${move} for piece ${pieceId}`);
//
    //    // compute inverse move
    //    let inverseMove = null;
    //    switch (move) {
    //        case "UP": inverseMove = "DOWN"; break;
    //        case "DOWN": inverseMove = "UP"; break;
    //        case "LEFT": inverseMove = "RIGHT"; break;
    //        case "RIGHT": inverseMove = "LEFT"; break;
    //        case "ROTATE_LEFT": inverseMove = "ROTATE_RIGHT"; break;
    //        case "ROTATE_RIGHT": inverseMove = "ROTATE_LEFT"; break;
    //        case "SWAP_WITH_SCARAB": inverseMove = "SWAP_UNDO"; break;
    //    }
//
    //    if (inverseMove === "SWAP_UNDO") {
    //        this.resetPlayerCooldowns();
    //        this.compute.computeMove(this.currentGameState, pieceId, "SWAP_WITH_SCARAB");
    //        this.resetPlayerCooldowns();
    //    } 
    //    else if (inverseMove) {
    //        this.compute.computeMove(this.currentGameState, pieceId, inverseMove);
    //    }
//
    //    return this.currentGameState;
    //}

    resetPlayerCooldowns() {
        const currentPlayerId = this.currentGameState.currentPlayer.id;
        if (this.currentGameState.getGame() && this.currentGameState.getGame().pieces) {
            this.currentGameState.getGame().pieces.forEach(p => {
                if (p.ownerId === currentPlayerId) {
                    this.currentGameState.setCooldowns(p.id, 0);
                }
            });
        }
    }

    endTurn(){

        //update current game state if there is a computed one for valid the current gameState
        if(this.computeGameState){
            console.log("Game state updated");
            this.currentGameState = this.computeGameState;
        }

        //cannot end with out doing smth 
        if(this.currentGameState.moovedone == false ){
            console.log("cannot end without moove ");
            return this.currentGameState;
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