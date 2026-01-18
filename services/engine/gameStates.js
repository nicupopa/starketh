class GameStates{
    game;
    currentPlayer;
    turnNumber;
    end;
    cooldowns;
    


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
        return this.cooldowns.includes(piece.id);
    }

    setCooldowns(newCooldowns){
        this.cooldowns = newCooldowns;
    }

    getGame(){
        return this.game;
    }

    getCurrentPlayer(){
        return this.currentPlayer;
    }

}

module.exports = GameStates;