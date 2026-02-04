class GameStates{
    game;
    currentPlayer;
    turnNumber;
    end;
    cooldowns;
    winner = null;
    moovedone = false;
    history = [];
    destroyPieces = [] ;


    constructor(game, currentPlayer){
        this.game = game;
        this.currentPlayer = currentPlayer;
        this.turnNumber = 0;
        this.end = false;
        this.cooldowns = {};
        this.history = [];

    }   

    addHistory(move, player){
        this.history.push({move: move, player: player});
    }

    getHistory(){
        return this.history;
    }


    getLastMove(){
        return this.history.length > 0 ? this.history[this.history.length - 1] : null;
    }

    undoLastMove(){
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


}

module.exports = GameStates;