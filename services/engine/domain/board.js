
const Case = require('./case.js');


class Board {
    board;
    width = 10;
    height = 10;

    constructor() {
        this.board = Array.from({length: this.height}, (_,y) => Array.from({length: this.width}, (_,x) => new Case(x,y)));
    }


    getCases(x, y) {
        try {
            return this.board[y][x];
        } catch (e) {
            return "impossible to get case at this position"+x+","+y;
        }
    }


    getLengthBoard(){
        return this.board.length;
    }



    getCaseOfPiece(piece){
        for(let y=0; y<this.height; y++){
            for(let x=0; x<this.width; x++){
                if(this.board[y][x].getPiece() == piece){
                    return this.board[y][x];
                }
            }
        }
        return null;
    }
}

module.exports = Board;