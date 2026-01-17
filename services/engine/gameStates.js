class GameStates{
    game;
    currentPlayer;
    turnNumber;
    end;


    constructor(game, currentPlayer){
        this.game = game;
        this.currentPlayer = currentPlayer;
        this.turnNumber = 0;
        this.end = false;
    }   
}

module.exports = GameStates;