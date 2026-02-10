const Board = require('../engine/domain/board.js');
const Piece = require('../engine/domain/piece.js');
const Case = require('../engine/domain/case.js');
const Game = require('../engine/domain/game.js');
const Player = require('../engine/domain/player.js');

const board = new Board();
var game ;

//to do add the right orientation for each piece
//if i have the piece for one i have for both symetrie 
function setup(initialPositions, isFirstPlayer){
    var nbOfPiece = 0;
    const bot = isFirstPlayer ? "bot" : "other";
    const other = isFirstPlayer ? "other": "bot" ;
    const pieces = [];
    var colonesphinx;
    var colonepharaoh;
    var currentColone;
    for(const [key,value] of Object.entries(initialPositions)){
        switch( key.toString() ){
            case "sphinx" :
                initSphinxs(value%n+1,board,pieces,nbOfPiece)
                colonesphinx = value%n+1
                break;
            case "pharaoh":
                initPharaohs(coloneshinx,board,pieces);
                colonepharaoh = value%n+1;
                break;
            case "scarab":
                initScrabs(value.position%10+1,board,pieces,nbOfPiece,value.orientation)
                break;
            case "pyramid":
                console.log("init of pyramid at the end for sur ")
                break;
            case "annubis" :
                initAnubis(colonepharaoh,colonesphinx,board,pieces,nbOfPiece);
                break;
            default :
                console.log("type of piece unknow");
        }
    }

    initpyramid(pieces,nbOfPiece);
    game = new Game(1,1,bot,2,other,board,pieces);

    console.log("setup done");
    return true ;

}



function initSphinxs(idColone,board,pieces){
        let orientation = "N";
        
        if(idColone>4){
            orientation = "W"
        }else{
            orientation = "E"
        }
        var sphinx = new Piece.Sphinx(nbOfPiece++,"Sphinx", 1, orientation);
        pieces.push(sphinx);
        board.getCases(idColone, 0).setPiece(sphinx);
        if(orientation == "W"){
            orientation = "E"
        }else{
            orientation = "W"
        }
        sphinx = new Sphinx(nbOfPiece++,"Sphinx", 2, orientation);
        pieces.push(sphinx);
        board.getCases(board.getLengthBoard()-1-idColone, 9).setPiece(sphinx);
    }




function initPharaohs(idColoneSphinx1,idColone,board,pieces,nbOfPiece){
    var pharaoh = new Pharaoh(nbOfPiece++,"Pharaoh", 1, "N");
    pieces.push(pharaoh);
    board.getCases(idColone, 2).setPiece(pharaoh);
    pharaoh = new Pharaoh(nbOfPiece++,"Pharaoh", 2, "S");
    pieces.push(pharaoh);
    board.getCases(board.getLengthBoard()-1-idColone, 7).setPiece(pharaoh);
    return idColone;
}

function initAnubis(idColonePharaoh1, idColoneSphinx1,board,pieces,nbOfPiece){
        var anubis = new Anubis(nbOfPiece++,"Anubis1", 1, "S");
        pieces.push(anubis);
        board.getCases(idColonePharaoh1, 4).setPiece(anubis);
        var anubis2 = new Anubis(currentPieceId++,"Anubis2", 1, "S");
        pieces.push(anubis2);
        board.getCases(board.getLengthBoard()-1-idColoneSphinx1, 2).setPiece(anubis2);
        

        anubis = new Anubis(currentPieceId++,"Anubis1",2,  "N");
        pieces.push(anubis);
        board.getCases(board.getLengthBoard()-1-idColonePharaoh1, 5).setPiece(anubis);
        anubis2 = new Anubis(currentPieceId++,"Anubis2", 2, "N");
        pieces.push(anubis2);
        board.getCases(idColoneSphinx1, 7).setPiece(anubis2);


    }


function initScrabs(idColone,board,pieces,nbOfPiece,orientation){
        const translateRotation = translateOrientationInCardinalPoint(orientation);
        var scarab = new Scarab(nbOfPiece++,"Scarab", 1, translateRotation);
        pieces.push(scarab);
        board.getCases(idColone, 3).setPiece(scarab);
        scarab = new Scarab(nbOfPiece++,"Scarab",2, translateRotation);
        pieces.push(scarab);
        board.getCases(board.getLengthBoard()-1-idColone, 6).setPiece(scarab);
    }


//based on reflective direction of the piece (in piece file)
function translateOrientationInCardinalPoint(orientation){
    switch(orientation){
        case 0:
            return "E";
        case 9 : 
            return "S";
        case 90 :
            return "N";
        case 99:
            return "W";
    }
}
function initpyramid(pieces,nbOfPiece){
        for(let i = 0; i < 2; i++){    
            for(let j = 0; j < 7; j++){
                var pyramid = new Pyramid(nbOfPiece++,"Pyramid", i+1, null, "N");
                pieces.push(pyramid);
            }
        }
}

function updateBoard(opponentAction){
    const action = opponentAction.action;
    const cell = opponentAction.cell;
    const result = opponentAction.result;

    const x = cell%10+1;
    const y = cell/10+1;

    const piece = game.getBoard()[x][y].getPiece();
    switch(action){
        case "MOVE":
            break;
        case "ROTATE":
            if(result == "CLOCKWISE"){

            }
            break ;
        case "EXCHANGE":
            break;
        case "PLACE":
            break ;
    }
}

function nextMove(opponentAction){
    updateBoard(opponentAction);
}


module.export= {setup,nextMove};


