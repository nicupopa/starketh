class Piece {
    id;
    name;
    ownerId;
    //currentCase;
    orientation;
    onBoard;

    posssibleMoves = [];

    constructor(id, name, ownerId, orientation,posssibleMoves,onBoard=true) {
        this.id = id;
        this.name = name;
        this.ownerId = ownerId;
        //this.currentCase = currentCase;
        this.orientation = orientation;
        this.onBoard = onBoard;
        this.posssibleMoves = posssibleMoves;
    }


    //setPosition(newCase){
    //    this.currentCase = newCase;
    //}

    setOrientation(newOrientation){
        this.orientation = newOrientation;
    }


    getPossibleMoves(){
        return this.posssibleMoves;
    }


    getName(){
        return this.name;
    }

}






class Sphinx extends Piece {

    constructor(id, name, ownerId,  orientation){
        super(id, name, ownerId, orientation,["ROTATE_LEFT","ROTATE_RIGHT","SWAP_WITH_SCARAB"]);

    }



}

class Pharaoh extends Piece {

    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["SWAP_WITH_SCARAB"]);
    }
}



class Pyramid extends Piece {



    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT"], false );
    }
}


class Scarab extends Piece {


    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT","SWAP_WITH_SPHINX","SWAP_WITH_PHARAOH"]);
    }
}

class Anubis extends Piece {
    
    posssibleMoves = [];

    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT","PLACE_FROM_RESERVE"] );
    }
}


module.exports = {Piece, Sphinx, Pharaoh, Pyramid, Scarab, Anubis};