class GameStates{
    game;
    currentPlayer;
    turnNumber;
    end;
    cooldowns;
    winner = null;
    moovedone = false;


    constructor(game, currentPlayer){
        this.game = game;
        this.currentPlayer = currentPlayer;
        this.turnNumber = 0;
        this.end = false;
        this.cooldowns = {};
    }   

    includes(piece){
        return this.cooldowns.hasOwnProperty(piece.id);
    }

    getCooldowns(piece){
        return this.cooldowns.hasOwnProperty(piece.id);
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
}

module.exports = GameStates;