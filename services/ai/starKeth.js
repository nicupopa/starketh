const Board = require('../engine/domain/board.js');
const Piece = require('../engine/domain/piece.js');
const Case = require('../engine/domain/case.js');
const Game = require('../engine/domain/game.js');
const Player = require('../engine/domain/player.js');

const board = new Board();


//to do add the right orientation for each piece
function setup(initialPositions, isFirstPlayer){
    var nbOfPiece = 0;
    var currentPlayer = 1;

    for(const key,value of initialPositions){
        switch( key.toString() ){
            case "sphinx" :
                var sphinx = new Piece.Sphinx(nbOfPiece++,"shinx",currentPlayer,"N");
                board.setPieceOnBoard(sphinx,value/10 +1,value%10 +1);
                break;
            case "pharaoh":
                var pharaoh = new Piece.Pharaoh(nbOfPiece++,"pharaoh",currentPlayer,"N")
                board.setPieceOnBoard(pharaoh,value/10 +1,value%10 +1)
            case "scarab":
                var scarab = new Piece.Scarab(nbOfPiece++,"scarab",currentPlayer,"N");
                board.setPieceOnBoard(scarab,value.position/10 +1, value.position%10+1);
                break;
            case "pyramid":
                var pyramid = new Piece.Scarab(nbOfPiece++,"scarab",currentPlayer,"N");
                if(value.position == -1){
                    board.setPieceOnBoard(pyramid,null,null);
                }else{
                    board.setPieceOnBoard(pyramid,value.position/10 +1, value.position%10+1);
                }
                break;
            case "annubis" :
                var annubis = new Piece.Anubis(nbOfPiece++,"annubis",currentPlayer,"N");
                board.setPieceOnBoard(annubis);
                break;
            default :
                console.log("type of piece unknow");
        }



    }
    if(isFirstPlayer){
        return nextMove(null);
    }
}

function nextMove(opponentAction){
    if(opponentAction)
}