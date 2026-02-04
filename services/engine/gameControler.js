const Player = require("./domain/player.js");
const Game = require("./domain/game.js");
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
        this.compute = new Compute();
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
        console.log(this.currentGameState == this.computeGameState);
        const game = this.getGameState(id);
        return game;
    }

    makeMove(piece, moove,x,y,id) {
        var game = this.getGameState(id);
        game = this.compute.computeMove(game, piece, moove,x,y);
        console.log("Move computed: ", game);
        this.allGame[id] = game ;

        return game;

    }


    undoLastMove(id){
        var game = this.getGameState(id);
        game = this.compute.undoLastMove(game);
        return game;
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

    resetPlayerCooldowns(id) {
        const currentPlayerId = this.currentGameState.currentPlayer.id;
        if (this.currentGameState.getGame() && this.currentGameState.getGame().pieces) {
            this.currentGameState.getGame().pieces.forEach(p => {
                if (p.ownerId === currentPlayerId) {
                    this.currentGameState.setCooldowns(p.id, 0);
                }
            });
        }
    }

    endTurn(id){
        var game = this.getGameState(id);
        
        //update current game state if there is a computed one for valid the current gameState
        if(game){
            console.log("Game state updated");
        }

        //cannot end with out doing smth 
        if(game.moovedone == false ){
            console.log("cannot end without moove ");
            return game;
        }
        //how i want the result looklike whith all the info about laser path and removed piece
            var result = {
            gameState: game,
            laserPath: [],
            removedPiece: null,
        };

        //find current player sphinx to shoot laser
        var currentShpinx = null;
        game.getGame().pieces.forEach((piece) => {
            if(piece.name.includes("Sphinx") && piece.ownerId == game.getCurrentPlayer().id){
                currentShpinx = piece;
            }
        });
        
        console.log("Current player sphinx: "+currentShpinx.getOwner()+" orientation: "+currentShpinx.getOrientation());


        //shoot laser only if no cooldown
        if(!game.getCooldowns(currentShpinx.getId())){ 
            const r = this.compute.computeLaser(game,currentShpinx);
            result.removedPiece = r.removedPieces;
            result.laserPath = r.route;
            result.gameState = r.gameState;
        }

        //increment turn and change current player
        if(game.getCurrentPlayer().id == game.getGame().player1.id){
            game.currentPlayer = game.getGame().player2;
        }else{
            game.currentPlayer = game.getGame().player1;
        }
        game.incrementTurn();
        game.resetMoove();
        return result;
    }




}

module.exports = GameControler;