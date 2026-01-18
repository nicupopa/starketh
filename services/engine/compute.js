const GameStates = require("./gameStates");

class Compute {


    

    constructor() {
        
    }

    computeMove(gameState, pId, moove) {
        var copie = gameState;
        if(pId == null || moove == null){
            console.log("Piece or move is null");
            return false;
        }

        if(gameState == null){
            console.log("Game state is null pls initialize a game first");
            return false;
        }


        const piece = gameState.getGame().getPieceById(pId);

        if(piece == null){
            console.log("Piece not found on board");
            return false;
        }


        console.log("piece found: "+piece.getName());
        if(this.validateMove(piece, moove)){
            if(this.appliedMove(piece, moove, copie)){
                console.log("Move applied");
                return copie;
            }
        }else{
            console.log("Invalid move for this piece");
            return false;
        }
    




    }

    makeMove(gameState, piece, moove) {
        //to do

    }

    appliedMove(piece, moove, gameState){
        const pieceCase = gameState.game.board.getCaseOfPiece(piece);
        if(pieceCase == null){
            console.log("Piece not on board");
            return false;
        }
        switch(moove){
            case "UP":
                if(pieceCase.getY() > 0 && pieceCase.getY() < gameState.game.board.getLengthBoard() - 1){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX(), pieceCase.getY() - 1);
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
                    console.log("Out of board with LEFT");
                    return false;
                }
                break;
            case "DOWN":
                if(pieceCase.getY() >= 1 && pieceCase.getY() < gameState.game.board.getLengthBoard() ){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX(), pieceCase.getY() + 1);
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
                if(pieceCase.getX() > 0 && pieceCase.getX() < gameState.game.board.getLengthBoard() - 1){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX() - 1, pieceCase.getY());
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
                if(pieceCase.getX() >= 1 && pieceCase.getX() < gameState.game.board.getLengthBoard() ){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX() + 1, pieceCase.getY());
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
                const newOrientation = this.findOrientation(piece, "LEFT");
                piece.setOrientation(newOrientation);
                console.log("Rotate LEFT applied new orientation: "+newOrientation);
                return true;

            case "ROTATE_RIGHT":
                const newOrientationR = this.findOrientation(piece, "RIGHT");
                piece.setOrientation(newOrientationR);
                console.log("Rotate RIGHT applied new orientation: "+newOrientationR);
                return true;

            case "SWAP_WITH_SCARAB":
                if(gameState.getCooldowns(piece)){
                    console.log("Piece on cooldown");
                    return false;
                }else{
                    for(let y=0; y<gameState.game.board.height; y++){
                        for(let x=0; x<gameState.game.board.width; x++){
                            const targetCase = gameState.game.board.getCases(x, y);
                            const targetPiece = targetCase.getPiece();
                            if(targetPiece != null && targetPiece.name.includes("Scarab") && targetPiece.ownerId == piece.ownerId){
                                //swap
                                targetCase.setPiece(piece);
                                pieceCase.setPiece(targetPiece);
                                //set cooldown
                                gameState.setCooldowns(piece, 4);
                                gameState.setCooldowns(targetPiece, 4);
                                if(piece.name.includes("Sphinx")){
                                    console.log("Sphinx swapped with Scarab");
                                    gameState.setCooldowns(piece,1);
                                }
                                console.log("Swap with Scarab applied");
                                return true;
                            }
                        }
                    }
                    console.log("No scarab to swap with");
                    return false;
                }

                case "SHOOT":
                    if(GameState.getCooldowns(piece)){
                        console.log("Piece on cooldown");
                        return false;
                    }

            default:
                console.log("Invalid move");
                return false;






        }
    }


    findOrientation(piece, direction){
        const orientations = ["N","E","S","W"];
        let index = orientations.indexOf(piece.orientation);
        if(direction == "LEFT"){
            index = (index - 1 + orientations.length) % orientations.length;
        }else if(direction == "RIGHT"){
            index = (index + 1) % orientations.length;
        }
        return orientations[index];
    }

    validateMove(piece, moove){
        const posssibleMoves = piece.getPossibleMoves();
        console.log("Possible moves for this piece: "+posssibleMoves);
        if(posssibleMoves.includes(moove)){
            return true;
        }
        return false;
    }


}

module.exports = Compute;