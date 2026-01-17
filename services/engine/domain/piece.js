class Piece {
    name;
    ownerId;
    //currentCase;
    orientation;
    onBoard;
    constructor(name, ownerId, currentCase, orientation, onBoard=true) {
        this.name = name;
        this.ownerId = ownerId;
        //this.currentCase = currentCase;
        this.orientation = orientation;
        this.onBoard = onBoard;
    }


    //setPosition(newCase){
    //    this.currentCase = newCase;
    //}

    setOrientation(newOrientation){
        this.orientation = newOrientation;
    }


}



class Sphinx extends Piece {

    posssibleMoves = [];


    constructor(name, ownerId,  orientation){
        super(name, ownerId, orientation);

    }
}

class Pharaoh extends Piece {
    
    posssibleMoves = [];
    constructor(name, ownerId, orientation){
        super(name, ownerId, orientation);
    }
}



class Pyramid extends Piece {

    posssibleMoves = [];


    constructor(name, ownerId, orientation){
        super(name, ownerId, orientation, false);
    }
}


class Scarab extends Piece {

    posssibleMoves = [];

    constructor(name, ownerId, orientation){
        super(name, ownerId, orientation);
    }
}

class Anubis extends Piece {
    
    posssibleMoves = [];

    constructor(name, ownerId, orientation){
        super(name, ownerId, orientation);
    }
}


module.exports = {Piece, Sphinx, Pharaoh, Pyramid, Scarab, Anubis};