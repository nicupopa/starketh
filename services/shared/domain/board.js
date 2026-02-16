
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

    setPieceOnBoard(piece,x,y){
        const caseOfPiece = this.getCases(x,y);
        caseOfPiece.setPiece(piece);
        piece.setOnBoard(true);
    }
 

    destroyPieceOfTheBoard(piece){
        const caseOfPiece = this.getCaseOfPiece(piece);
        console.log("Destroy piece ", piece.getName(), " at case ", caseOfPiece.getX(), ",", caseOfPiece.getY());
        if(piece.getType() == "Pyramid"){
            //la faire respawne dans le camp adverse mais pas la sup de la partie
            piece.setOnBoard(false);
            piece.setOwnerId(piece.getOwnerId() == 1 ? 2 : 1);
            caseOfPiece.setPiece(null);
        }else{
            caseOfPiece.setPiece(null);
        }


    }

}

module.exports = Board;