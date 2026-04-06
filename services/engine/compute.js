const GameStates = require("./gameStates");

const ioClient = require("socket.io-client");


let notificationSocket = ioClient(process.env.NOTIFICATION_URL || 'http://notification:8007', {
        reconnection : true,
        reconnectionAttempts : 5,
        reconnectionDelay : 2000
    });
    notificationSocket.on("connect", () => {
        console.log(`computeEngine connected to notification service with socket ${notificationSocket.id}`);
        notificationSocket.emit("serviceConnectToNotification", "computeEngine");
    });
    notificationSocket.on("connect_error", (err) => {
        console.error("computeEngine could not connect to notification service:", err.message);
    });




    //compute move return new game state if move is valid else return the same game state
    function computeMove(gameState, pId, moove,x,y) {
        const copie = gameState;
        if(pId == null || moove == null){
            console.log("Piece or move is null");
            return gameState;
        }

        if(gameState == null){
            console.log("Game state is null pls initialize a game first");
            return gameState;
        }


        const piece = copie.getGame().getPieceById(pId);

        if(piece == null){
            console.log("Piece not found on board");
            return gameState;
        }



        console.log("piece found: "+piece.getName());
        if(validateMove(piece, moove)){
            if(appliedMove(piece, moove, copie,x,y)){

                console.log("Move applied");
                copie.addHistory({pieceId: pId, move: moove, player: gameState.getCurrentPlayer()});
                copie.moovedone = true;
                console.log("Moove done ? "+copie.moovedone);
                return copie;
            }
        }else{
            console.log("Invalid move for this piece");
            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName());
            return gameState;
        }

    }





    function appliedMove(piece, moove, gameState,x,y){
        const pieceCase = gameState.game.board.getCaseOfPiece(piece);
        if(pieceCase == null && (moove != "PUT" && moove != "ROTATE_RIGHT" && moove != "ROTATE_LEFT")){
            console.log("Piece not on board");
            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because piece is not on board");
            return false;
        }
        console.log("last move in game state: ", gameState.getLastMove());
        console.log("moovedone ?:",gameState.moovedone)
        if( (gameState.getLastMove()!= null && gameState.getLastMove().move.move == "PUT" && gameState.getCurrentPlayer == gameState.getLastMove().move.player ) || (gameState.moovedone  && gameState.getGame().getPieceById(gameState.getLastMove().move.pieceId).onBoard == true )){
            console.log("current player ", gameState.getCurrentPlayer, "last moove player",gameState.getLastMove().move.player )
            console.log("Player already moved this turn");
            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "You have already moved this turn, cannot move again");
            return false;
        }
        if(gameState.currentPlayer.id != piece.ownerId){
            console.log("Not this player's turn");
            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "It is not your turn to move");
            return false;
        }
        switch(moove){
            case "UP":
                if(pieceCase.getY() > 0 && pieceCase.getY() < gameState.game.board.getLengthBoard() ){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX(), pieceCase.getY() - 1);
                    if(targetCase.getPiece() == null){
                        targetCase.setPiece(piece);
                        pieceCase.setPiece(null);
                        console.log("Move UP applied");
                        return true;
                    }else{
                        console.log("Case occupied");
                        notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because target case is occupied");
                        return false;
                    }
                }else{
                    console.log("Out of board with UP");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because move is out of board");
                    return false;
                }
                break;
            case "DOWN":
                if(pieceCase.getY() >= 1 && pieceCase.getY() < gameState.game.board.getLengthBoard() - 1){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX(), pieceCase.getY() + 1);
                    if(targetCase.getPiece() == null){
                        targetCase.setPiece(piece);
                        pieceCase.setPiece(null);
                        console.log("Move DOWN applied");
                        return true;
                    }else{
                        console.log("Case occupied");
                        notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because target case is occupied");
                        return false;
                    }
                }else{
                    console.log("Out of board with DOWN");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because move is out of board");
                    return false;
                }

                break;
            case "LEFT":
                if(pieceCase.getX() > 0 && pieceCase.getX() < gameState.game.board.getLengthBoard() ){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX() - 1, pieceCase.getY());
                    if(targetCase.getPiece() == null){
                        targetCase.setPiece(piece);
                        pieceCase.setPiece(null);
                        console.log("Move LEFT applied");
                        return true;
                    }else{
                        console.log("Case occupied");
                        notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because target case is occupied");
                        return false;
                    }
                }else{
                    console.log("Out of board with LEFT");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because move is out of board");
                    return false;
                }
                break;
            case "RIGHT":
                if(pieceCase.getX() >= 0 && pieceCase.getX() < gameState.game.board.getLengthBoard()-1){
                    const targetCase = gameState.game.board.getCases(pieceCase.getX() + 1, pieceCase.getY());
                    if(targetCase.getPiece() == null){
                        targetCase.setPiece(piece);
                        pieceCase.setPiece(null);
                        console.log("Move RIGHT applied");
                        return true;
                    }else{
                        console.log("Case occupied");
                        notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because target case is occupied");
                        return false;
                    }
                }else{
                    console.log("Out of board with RIGHT");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because move is out of board");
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

            case "SWAP_WITH_SCARAB":
                if(gameState.getCooldowns(piece)){
                    console.log("Piece on cooldown");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because piece is on cooldown");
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
                                gameState.setCooldowns(piece.getId(), 8);
                                gameState.setCooldowns(targetPiece.getId(), 8);
                                if(piece.name.includes("Sphinx")){
                                    console.log("Sphinx swapped with Scarab");
                                    gameState.setCooldowns(piece.getId(),1);
                                }
                                console.log("Swap with Scarab applied");
                                return true;
                            }
                        }
                    }
                    console.log("No scarab to swap with");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because no scarab to swap with");
                    return false;
                }

            case "SWAP_WITH_PHARAON" : 


            case "PUT":
                if(gameState.onBoard(piece)){
                    console.log("Piece already on board");
                    notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because piece is already on board");
                    return false;
                }else{
                    const targetCase = gameState.getGame().board.getCases(x, y);
                    if(targetCase.getPiece() == null && !adjacenteToSphinx(targetCase,gameState) && !adjacenteToPharaon(targetCase,gameState)){
                        targetCase.setPiece(piece);
                        console.log("Piece placed on board at x:"+x+" y:"+y);
                        gameState.getGame().pieces.find(p => p.id === piece.id).onBoard = true;
                        return true;
                    }else{
                        if(adjacenteToSphinx(targetCase,gameState)){
                            console.log("cannot place pyramid next to Sphinx");
                            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because cannot place piece next to Sphinx");
                        }
                        if(adjacenteToPharaon(targetCase,gameState)){
                            console.log("cannot place pyramid next to Pharon");
                            notificationSocket.emit("newNotification", "computeEngine", gameState.getCurrentPlayer().name, "Invalid move attempted with piece "+piece.getName()+" because cannot place piece next to Pharaon");
                        }
                        console.log("Case occupied");
                        return false;
                    }
                }


            default:
                console.log("Invalid move");
                return false;






        }
    }


    function adjacenteToSphinx(targetCase,gameState){
        var isAdjacent = false ;
        for (const piece of gameState.getGame().pieces) {
        if (piece.name.includes("Sphinx")) {
            const sphinxcase = gameState.getGame().getBoard().getCaseOfPiece(piece);
            if(((sphinxcase.x + 1) == targetCase.x && sphinxcase.y == targetCase.y)||
            ((sphinxcase.x - 1) == targetCase.x && sphinxcase.y == targetCase.y) ||
            ((sphinxcase.y + 1) == targetCase.y && sphinxcase.x == targetCase.x) ||
            ((sphinxcase.y - 1) == targetCase.y && sphinxcase.y == targetCase.y )){
            isAdjacent = true;
            }

        if (isAdjacent ) {
          console.log("iciiiiiiii");
          return true;
            }
        }
        }
        return false;
    }

    function adjacenteToPharaon(targetCase,gameState){
     var isAdjacent = false ;
      for (const piece of gameState.getGame().pieces) {
        if (piece.name.includes("Pharaoh")) {
            const pharaohcase = gameState.getGame().getBoard().getCaseOfPiece(piece);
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

    function validateMove(piece, moove){
        const posssibleMoves = piece.getPossibleMoves();
        console.log("Possible moves for this piece: "+posssibleMoves);
        if(posssibleMoves.includes(moove)){
            return true;
        }
        return false;
    }

    function computeLaser(currentGameState,sphinx){
        var currentLaserOrientation = sphinx.getOrientation();
        //laser init at the next case in front of the sphinx
        const startCase = computeNextCase(currentGameState.game.board.getCaseOfPiece(sphinx), currentLaserOrientation, currentGameState);
        var currentCase = startCase;
        var route = [];
        var computeGameState = currentGameState;
        //to know if the laser is stop by shield
        var laserIsStop = false;
        //at index i or removedPieces[i] is the piece removed at route[i] null if no piece removed
        var removePiece = null;
        var removedPieces = [];
        //to do: implement laser path computation
        while(currentCase != null && !laserIsStop && computeGameState.isEnd() == false){
            if(currentCase.getPiece() != null){
                const facePiece = currentCase.getPiece();
                console.log("Laser hit piece: "+currentCase.getPiece().getName());
                //to do: handle piece interaction with laser
                const result = computeInteractionWithLaser(computeGameState, facePiece, currentLaserOrientation);
                computeGameState = result.gameState;
                laserIsStop = result.laserIsStop;
                currentLaserOrientation = result.laserOrientation;
                removePiece = result.removedPiece;
            }
            //no if because with that we have a link between route and if a piece has been removed at the same index
            removedPieces.push(removePiece);
            removePiece = null;
            //add current case to route
            route.push(currentCase);
            //compoute next laser case
            if(!laserIsStop){
                currentCase = computeNextCase(currentCase, currentLaserOrientation,computeGameState);
            }else{
                currentCase = null;
            }
        }
        return {
            gameState: computeGameState,
            route: route,
            removedPieces: removedPieces
        }





    }

    


    function computeNextCase(currentCase, laserOrientation, currentGameState){
        let laserCase = currentCase;
        switch(laserOrientation){
            case "N":
                console.log("Compute next case with S, current case: "+laserCase.getX()+","+laserCase.getY());
        
                if(laserCase.getY() > 0 && laserCase.getY() < currentGameState.game.board.getLengthBoard() ){
                    return currentGameState.game.board.getCases(laserCase.getX(), laserCase.getY() - 1);
                }else{
                    console.log("laser out of board with N");
                    return null;
                }
            case "S":
                console.log("Compute next case with S, current case: "+laserCase.getX()+","+laserCase.getY());
                if(laserCase.getY() >= 0 && laserCase.getY() < currentGameState.game.board.getLengthBoard() - 1){
                    return currentGameState.game.board.getCases(laserCase.getX(), laserCase.getY() + 1);
                }else{
                    console.log("laser out of board with S");
                    return null;
                }
            case "E":
                if(laserCase.getX() >= 0 && laserCase.getX() < currentGameState.game.board.getLengthBoard() - 1){
                    return currentGameState.game.board.getCases(laserCase.getX() + 1, laserCase.getY());
                }else{
                    console.log("laser out of board with E");
                    return null;
                }
            case "W":
                if(laserCase.getX() > 0 && laserCase.getX() < currentGameState.game.board.getLengthBoard() ){
                    return currentGameState.game.board.getCases(laserCase.getX() - 1, laserCase.getY());
                }else{
                    console.log("laser out of board with W");
                    return null;
                }
            default:
                console.log("Invalid orientation for sphinx");
                return null;
        }
    }


    function computeInteractionWithLaser(currentGameState,piece, laserOrientation){
        let newlaserOrientation = laserOrientation;
        switch(piece.getType()){
            case "Pharaoh":
                const winner = currentGameState.getOpponentPlayer(piece.getOwnerId());
                currentGameState.setEnd(true);
                currentGameState.setWinner(winner);
                console.log("Pharaoh " + piece.getName() + " hit by laser! Game over. Winner is Player " + winner.getName());

                return {gameState: currentGameState, laserIsStop: false, removedPiece: null, laserOrientation: laserOrientation};

                break;
            case "Anubis":
                if(oppositeOrientation(piece.getOrientation()) == laserOrientation){
                    //hit shielded face
                    console.log("laser hit shield face of Anubis")
                    return {gameState: currentGameState, laserIsStop: true, removedPiece: null, laserOrientation: laserOrientation};
                }else{
                    //not a shield part has been hit so we remove the piece
                    console.log("laser hit unshielded face of Anubis");
                    currentGameState.getGame().removePiece(piece);
                    return {gameState: currentGameState, laserIsStop: false, removedPiece: piece, laserOrientation: laserOrientation};
                }
            case "Scarab":

                newlaserOrientation = piece.getOtherOrientation(laserOrientation);
                console.log("Scarab hit by laser reflecting laser to "+newlaserOrientation);
                return {gameState: currentGameState, laserIsStop: false, removedPiece: null, laserOrientation: newlaserOrientation};
                break;
            case "Pyramid":
                const sideHit = oppositeOrientation(laserOrientation)
                newlaserOrientation = piece.getOtherOrientation(sideHit);
                console.log("laser orientation",laserOrientation,"new laser orientation",newlaserOrientation);

                if(newlaserOrientation != null){
                    console.log("Pyramid hit by laser reflecting laser to "+newlaserOrientation);
                    return {gameState: currentGameState, laserIsStop: false, removedPiece: null, laserOrientation: newlaserOrientation};
                }else{
                    console.log("Pyramid  has been hit on non reflective side so laser destroys it");
                    currentGameState.setCooldowns(piece.id,2);
                    currentGameState.destroyPieces.push(piece);
                    currentGameState.getGame().removePiece(piece);
                    return {gameState: currentGameState, laserIsStop: false, removedPiece: piece, laserOrientation: laserOrientation};
                }
                break;
            case "Sphinx":

                console.log("Laser hit Sphinx so laser is stop.");
                return {gameState: currentGameState, laserIsStop: true, removedPiece: null, laserOrientation: laserOrientation};
            default:
                console.log("Unknown piece type hit by laser.");
        }
    }


    function oppositeOrientation(orientation){
        switch(orientation){
            case "N":
                return "S";
            case "S":
                return "N";
            case "E":
                return "W";
            case "W":
                return "E";
            default:
                return null;
        }
    }




    function oppositeMove(move){
        let inverseMove = null;
        switch (move) {
            case "UP": inverseMove = "DOWN"; break;
            case "DOWN": inverseMove = "UP"; break;undoLastMove
            case "LEFT": inverseMove = "RIGHT"; break;
            case "RIGHT": inverseMove = "LEFT"; break;
            case "ROTATE_LEFT": inverseMove = "ROTATE_RIGHT"; break;
            case "ROTATE_RIGHT": inverseMove = "ROTATE_LEFT"; break;
            case "PUT": inverseMove = null; break;
            default : console.log("No inverse move for: "+move);break;
            //needd to do other things ofr swap cause of cooldown and orther stuff
            //case "SWAP_WITH_SCARAB": inverseMove = "SWAP_UNDO"; break;
        }

        return inverseMove;
    }



    function undoLastMove(gameState){
        const history = gameState.history;
        if(history.length == 0){
            console.log("No move to undo");
            return gameState;
        }
        if(gameState.getCurrentPlayer() != gameState.getLastMove().move.player){
            console.log("connot undo move of other player");
            return gameState;
        }
        const lastAction = gameState.popLastMove();
        console.log("Last action to undo: ", lastAction);
        const lastMove = lastAction.move.move;
        const pieceId = lastAction.move.pieceId;

        if(lastMove == "PUT"){
            const pieceId = lastAction.move.pieceId;
            const piece = gameState.getGame().getPieceById(pieceId);
            const pieceCase = gameState.getGame().board.getCaseOfPiece(piece);
            pieceCase.setPiece(null);
            gameState.getGame().pieces.find(p => p.id === piece.id).onBoard = false;
            console.log("Undo PUT move for piece id:"+pieceId);
            gameState.moovedone = false;
            return gameState;
        }

        if(lastMove == "SWAP_WITH_SCARAB"){
            const pieceId = lastAction.move.pieceId;
            const piece = gameState.getGame().getPieceById(pieceId); 
            const pieceCase = gameState.getGame().board.getCaseOfPiece(piece);
            const playerId = lastAction.move.player.id;
            const { scarabCase, scarab } = findScarabCase(gameState, playerId);
            const tempCase = pieceCase;
            scarabCase.setPiece(piece);
            pieceCase.setPiece(scarab);
            gameState.moovedone = false;
            for(const pId in gameState.cooldowns){
                if(pId == piece.id || pId == scarab.id){
                    delete gameState.cooldowns[pId];
                }
            }
            return gameState ;
        }


        const inverseMove = oppositeMove(lastMove);
        console.log("Inverse move to apply: "+inverseMove);
        console.log("Piece to move back: "+pieceId);
        if(inverseMove){
            gameState.moovedone = false ;
            computeMove(gameState, pieceId, inverseMove);
            console.log("inverse move for:"+gameState.getCurrentPlayer().name+" piece:"+pieceId+" inverseMove:"+inverseMove+" applied:"+inverseMove);
            gameState.popLastMove(); //remove the original move from history
            gameState.moovedone = false ;
            console.log("Move undone", gameState.moovedone);
            return gameState;
        }else{
            console.log("Cannot undo move: " + lastMove);

            return gameState;
        }

    }


    function findScarabCase(gameState, playerId){
        for(const p of gameState.getGame().getPieces()){
            if(p.name.includes("Scarab") && p.ownerId == playerId ){
                return { scarabCase: gameState.getGame().board.getCaseOfPiece(p), scarab: p };
            }
        }
        return null ;
    }


module.exports = {computeInteractionWithLaser,computeLaser,computeMove,undoLastMove,computeNextCase,appliedMove,findOrientation,validateMove,oppositeMove,oppositeOrientation};