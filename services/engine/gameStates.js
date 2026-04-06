const Compute = require("./compute.js");
const DEFAULT_PLAYER_TIME_SECONDS = 300;

class GameStates{
    game;
    currentPlayer;
    turnNumber;
    end;
    cooldowns;
    winner = null;
    moovedone = false;
    history ;
    destroyPieces = [] ;
    playerTimers;
    lastTimerUpdateAt;


    constructor(game, currentPlayer){
        this.game = game;
        this.currentPlayer = currentPlayer;
        this.turnNumber = 0;
        this.end = false;
        this.cooldowns = {};
        this.history = [];
        this.playerTimers = {
            1: DEFAULT_PLAYER_TIME_SECONDS,
            2: DEFAULT_PLAYER_TIME_SECONDS,
        };
        this.lastTimerUpdateAt = Date.now();

    }   

    addHistory(move, player){
        this.history.push({move: move, player: player});
    }

    getHistory(){
        return this.history;
    }


    getTurnNumber(){
        return this.turnNumber;
    }

    getLastMove(){
        return this.history.length > 0 ? this.history[this.history.length - 1] : null;
    }

    popLastMove(){
        if(this.history.length > 0){
            return this.history.pop();
        }
        this.moovedone = false;
    }

    includes(piece){
        return this.cooldowns.hasOwnProperty(piece.id);
    }

    getCooldowns(piece){
        return this.cooldowns.hasOwnProperty(piece.id);
    }

    getOpponentPlayer(ownerId){
        const players = this.game.getPlayers();
        return players.find(player => player.id !== ownerId);
    }

 

    setCooldowns(pieceId, nbTurns){
        this.cooldowns[pieceId] = nbTurns;
    }

    getGame(){
        return this.game;
    }

    getCurrentPlayer(){
        return this.currentPlayer;
    }

    isEnd(){
        return this.end;
    }

    setEnd(end){
        this.end = end;
    }

    syncPlayerTimers(){
        if (this.end || this.winner || !this.currentPlayer) {
            return;
        }

        const now = Date.now();
        const elapsedSeconds = Math.floor((now - this.lastTimerUpdateAt) / 1000);
        if (elapsedSeconds <= 0) {
            return;
        }

        const currentPlayerId = this.currentPlayer.id;
        this.playerTimers[currentPlayerId] = Math.max(0, (this.playerTimers[currentPlayerId] ?? DEFAULT_PLAYER_TIME_SECONDS) - elapsedSeconds);
        this.lastTimerUpdateAt += elapsedSeconds * 1000;

        if (this.playerTimers[currentPlayerId] === 0) {
            this.end = true;
            this.winner = this.getOpponentPlayer(currentPlayerId);
        }
    }

    resetTurnTimer(){
        this.lastTimerUpdateAt = Date.now();
    }

    incrementTurn(){
        this.turnNumber += 1;
        this.moovedone = false ;
        for(const key in this.cooldowns){
            if(this.cooldowns[key] >= 1)
                this.cooldowns[key] -= 1 ;
            else{
                delete this.cooldowns[key];
                const p = this.destroyPieces.find(p => p.id == key) || null ; 
                if(p){
                    this.getGame().pieces.push(p);
                    this.destroyPieces = this.destroyPieces.filter(p => p.id !== key);
                    console.log("reintegration of the pyramid : ", p );
                }
            }
        }
        console.log("decrement cooldown element ");
    }

    getTurnNumber(){
        return this.turnNumber;
    }

    getWinner(){
        return this.winner;
    }
    
    setWinner(winner){
        this.winner = winner;
    }

    getGame(){
        return this.game;
    }


    mooveForTheTurn(){
        this.moovedone = true;
    }

    resetMoove(){  
        this.moovedone = false;
    }

    onBoard(piece){
        for(let p of this.game.pieces){
            if(p.id == piece.id && p.onBoard){
                return true;
            }
        }
        return false;
    }




    makeMove(piece, moove,x,y) {
        Compute.computeMove(this, piece, moove,x,y);
        console.log("Move computed: ", this);
    }


    undoLastMove(){
        Compute.undoLastMove(this);
        console.log("moove undo");
    }



    endTurn(){
        
        //update current game state if there is a computed one for valid the current gameState
        if(this){
            console.log("Game state updated");
        }

        //cannot end with out doing smth 
        if(this.moovedone == false ){
            console.log("cannot end without moove ");
            return;
        }
        //how i want the result looklike whith all the info about laser path and removed piece
            var result = {
            gameState: this,
            laserPath: [],
            removedPiece: null,
        };


        //cannot fire after a swap with sphinx
        if(this.getLastMove().move.move == "SWAP_WITH_SCARAB" && this.getGame().getPieceById( this.getLastMove().move.pieceId).name.includes("Sphinx")){
            if(this.getCurrentPlayer().id == this.getGame().player1.id){
                this.currentPlayer = this.getGame().player2;
            }else{
                this.currentPlayer = this.getGame().player1;
            }
            this.incrementTurn();
            this.resetTurnTimer();
            this.resetMoove();
            return result;
        }

        //find current player sphinx to shoot laser
        var currentShpinx = null;
        this.getGame().pieces.forEach((piece) => {
            if(piece.name.includes("Sphinx") && piece.ownerId == this.getCurrentPlayer().id){
                currentShpinx = piece;
            }
        });
        
        console.log("Current player sphinx: "+currentShpinx.getOwner()+" orientation: "+currentShpinx.getOrientation());


        //shoot laser only if no cooldown
        if(!this.getCooldowns(currentShpinx.getId())){ 
            const r = Compute.computeLaser(this,currentShpinx);
            result.removedPiece = r.removedPieces;
            result.laserPath = r.route;
            result.gameState = r.gameState;
        }

        //increment turn and change current player
        if(this.getCurrentPlayer().id == this.getGame().player1.id){
            this.currentPlayer = this.getGame().player2;
        }else{
            this.currentPlayer = this.getGame().player1;
        }
        this.incrementTurn();
        this.resetTurnTimer();
        this.resetMoove();
        return result;
    }

}

module.exports = GameStates;
