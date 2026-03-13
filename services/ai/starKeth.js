const Board = require('/app/shared/domain/board.js');
const Piece = require('/app/shared/domain/piece.js');
const Case = require('/app/shared/domain/case.js');
const Game = require('/app/shared/domain/game.js');
const Player = require('/app/shared/domain/player.js');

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
                throw new Error("type not handle buy the setup");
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


//i need to create a game state to send it to my compute with the moove of the opponent to update the board that send back
//and after i need to compute a move 
//the problem is that take a lot of time that i don't have .
function updateBoard(opponentAction){
    const action = opponentAction.action;
    const cell = opponentAction.cell;
    const result = opponentAction.result;

    const x = cell%10+1;
    const y = cell/10+1;

    const piece = game.getBoard()[x][y].getPiece();
    switch(action){
        case "MOVE":
            const moove = findMoovement(x,y,result);
            appliedMove(piece,moove,game,x,y);
            break;
        case "ROTATE":
            if(result == "CLOCKWISE"){
                appliedMove(piece,"ROTATELEFT",game,x,y);

            }else{
                //applie ROTATERIGHT
                appliedMove(piece,"ROTATERIGHT",game,x,y);

            }
            break ;
        case "EXCHANGE":
            const pieceToChange =  game.getBoard()[result%10+1][result/10+1].getPiece();
            appliedMove(piece,"EXCHANGE",game,x,y,pieceToChange);
            break;
        case "PLACE":
            const cell = result.destination;
            const orientation = translateOrientationInCardinalPoint(result.orientation);
            var currentOrientation = piece.getOrientation();
            while(currentOrientation != orientation){
                appliedMove(piece,"ROTATELEFT",game,x,y);
                currentOrientation = piece.getOrientation;
            }
            appliedMove(piece,"PUT",game,x,y);
            break ;
    }
}

function findMoovement(x,y,resultcell){
    const resultx = resultcell%10+1;
    const resulty = resultcell/10+1;
    if(resultx!=x){
        if(resultx < x ){
            return "LEFT";
        }else{
            return "RIGHT";
        }
    }else{
        if(resulty <y  ){
            return "UP";
        }else{
            return "DOWN";
        }
    }

}


function nextMove(opponentAction){
    updateBoard(opponentAction);
    //then i need to return the action that i want to play 
    //generic moove in case of no time to compute 
    
    const result = {action:"PLACE",
                    cell:-1,
                    result:{destination: Cell, orientation: 99}
    }
    return result;
}





function appliedMove(piece, moove, game,x,y,targetPiece){
    const pieceCase = game.board.getCaseOfPiece(piece);
    if(pieceCase == null && (moove != "PUT" && moove != "ROTATE_RIGHT" && moove != "ROTATE_LEFT")){
        console.log("Piece not on board");
        return false;
    }

    switch(moove){
        case "UP":
            if(pieceCase.getY() > 0 && pieceCase.getY() < game.board.getLengthBoard() ){
                const targetCase = game.board.getCases(pieceCase.getX(), pieceCase.getY() - 1);
                if(targetCase.getPiece() == null){
                    targetCase.setPiece(piece);
                    pieceCase.setPiece(null);
                    console.log("Move UP applied");
                    return true;
                }else{
                    console.log("Case occupied");
                    return false;
                }
            }else{
                console.log("Out of board with UP");
                return false;
            }
            break;
        case "DOWN":
            if(pieceCase.getY() >= 1 && pieceCase.getY() < game.board.getLengthBoard() - 1){
                const targetCase = game.board.getCases(pieceCase.getX(), pieceCase.getY() + 1);
                if(targetCase.getPiece() == null){
                    targetCase.setPiece(piece);
                    pieceCase.setPiece(null);
                    console.log("Move DOWN applied");
                    return true;
                }else{
                    console.log("Case occupied");
                    return false;
                }
            }else{
                console.log("Out of board with DOWN");
                return false;
            }
            break;
        case "LEFT":
            if(pieceCase.getX() > 0 && pieceCase.getX() < game.board.getLengthBoard() ){
                const targetCase = game.board.getCases(pieceCase.getX() - 1, pieceCase.getY());
                if(targetCase.getPiece() == null){
                    targetCase.setPiece(piece);
                    pieceCase.setPiece(null);
                    console.log("Move LEFT applied");
                    return true;
                }else{
                    console.log("Case occupied");
                    return false;
                }
            }else{
                console.log("Out of board with LEFT");
                return false;
            }
            break;
        case "RIGHT":
            if(pieceCase.getX() >= 0 && pieceCase.getX() < game.board.getLengthBoard()-1){
                const targetCase = game.board.getCases(pieceCase.getX() + 1, pieceCase.getY());
                if(targetCase.getPiece() == null){
                    targetCase.setPiece(piece);
                    pieceCase.setPiece(null);
                    console.log("Move RIGHT applied");
                    return true;
                }else{
                    console.log("Case occupied");
                    return false;
                }
            }else{
                console.log("Out of board with RIGHT");
                return false;
            }
            break;
        case "ROTATE_LEFT":
            const newOrientation = findOrientation(piece, "LEFT");
            piece.setOrientation(newOrientation);
            console.log("Rotate LEFT applied new orientation: "+newOrientation);
            return true;
        case "ROTATE_RIGHT":
            const newOrientationR = findOrientation(piece, "RIGHT");
            piece.setOrientation(newOrientationR);
            console.log("Rotate RIGHT applied new orientation: "+newOrientationR);
            return true;

        case "EXCHANGE" : 
            const c = game.getBoard().getCaseOfPiece(piece);
            const targetC = game.getCaseOfPiece(targetPiece);
            targetC.setPiece(piece);
            c.setPiece(targetPiece);
            
        case "SWAP_WITH_SCARAB":

            
                for(let y=0; y<game.board.height; y++){
                    for(let x=0; x<game.board.width; x++){
                        const targetCase = game.board.getCases(x, y);
                        const targetPiece = targetCase.getPiece();
                        if(targetPiece != null && targetPiece.name.includes("Scarab") && targetPiece.ownerId == piece.ownerId){
                            //swap
                            targetCase.setPiece(piece);
                            pieceCase.setPiece(targetPiece);
                            //set cooldown but need rework because in ai 
                            //gameState.setCooldowns(piece.getId(), 8);
                            //gameState.setCooldowns(targetPiece.getId(), 8);
                            //if(piece.name.includes("Sphinx")){
                            //    console.log("Sphinx swapped with Scarab");
                            //    gameState.setCooldowns(piece.getId(),1);
                            //}
                            console.log("Swap with Scarab applied");
                            return true;
                        }
                    }
                }
                console.log("No scarab to swap with");
                return false;
            
        case "SWAP_WITH_PHARAON" : 
        case "PUT":
            
                const targetCase = game.board.getCases(x, y);
                if(targetCase.getPiece() == null && !adjacenteToSphinx(targetCase,game) && !adjacenteToPharaon(targetCase,game)){
                    targetCase.setPiece(piece);
                    console.log("Piece placed on board at x:"+x+" y:"+y);
                    game.pieces.find(p => p.id === piece.id).onBoard = true;
                    return true;
                }else{
                    if(adjacenteToSphinx(targetCase,game)){
                        console.log("cannot place pyramid next to Sphinx");
                    }
                    if(adjacenteToPharaon(targetCase,game)){
                        console.log("cannot place pyramid next to Pharon");
                    }
                    console.log("Case occupied");
                    return false;
                }
            
        default:
            console.log("Invalid move");
            return false;
    }
}


    function adjacenteToSphinx(targetCase,game){
        var isAdjacent = false ;
        for (const piece of game.pieces) {
        if (piece.name.includes("Sphinx")) {
            const sphinxcase = game.getBoard().getCaseOfPiece(piece);
            if(((sphinxcase.x + 1) == targetCase.x && sphinxcase.y == targetCase.y)||
            ((sphinxcase.x - 1) == targetCase.x && sphinxcase.y == targetCase.y) ||
            ((sphinxcase.y + 1) == targetCase.y && sphinxcase.x == targetCase.x) ||
            ((sphinxcase.y - 1) == targetCase.y && sphinxcase.y == targetCase.y )){
            isAdjacent = true;
            }

        if (isAdjacent ) {
          return true;
            }
        }
        }
        return false;
    }

    function adjacenteToPharaon(targetCase,game){
     var isAdjacent = false ;
      for (const piece of game.pieces) {
        if (piece.name.includes("Pharaoh")) {
            const pharaohcase = game.getBoard().getCaseOfPiece(piece);
            if(((pharaohcase.x + 1) == targetCase.x && pharaohcase.y == targetCase.y)||
            ((pharaohcase.x - 1) == targetCase.x && pharaohcase.y == targetCase.y) ||
            ((pharaohcase.y + 1) == targetCase.y && pharaohcase.x == targetCase.x) ||
            ((pharaohcase.y - 1) == targetCase.y && pharaohcase.y == targetCase.y )){
            isAdjacent = true;
            }
        if (isAdjacent) {
          return true;
            }
        }
        }
        return false;
    }




function findOrientation(piece, direction){
        const orientations = ["N","E","S","W"];
        let index = orientations.indexOf(piece.orientation);
        if(direction == "LEFT"){
            index = (index - 1 + orientations.length) % orientations.length;
        }else if(direction == "RIGHT"){
            index = (index + 1) % orientations.length;
        }
        return orientations[index];
    }

module.export= {setup,nextMove};


