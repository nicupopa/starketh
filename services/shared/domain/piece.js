class Piece {
    id;
    name;
    ownerId;
    //currentCase;
    orientation;
    onBoard;

    posssibleMoves = [];
    type;

    constructor(id, name, ownerId, orientation,posssibleMoves,type,onBoard=true) {
        this.id = id;
        this.name = name;
        this.ownerId = ownerId;
        //this.currentCase = currentCase;
        this.orientation = orientation;
        this.onBoard = onBoard;
        this.posssibleMoves = posssibleMoves;
        this.type = type;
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

    getId(){
        return this.id;
    }

    getType(){
        return this.type;
    }

    getOwnerId(){
        return this.ownerId;
    }

    getOrientation(){
        return this.orientation;
    }

    getOwner(){
        return this.ownerId;
    }

    getOrientation(){
        return this.orientation;
    }

    setOwnerId(newOwnerId){
        this.ownerId = newOwnerId;
    }

    setOnBoard(onBoard){
        this.onBoard = onBoard;
    }
}








class Sphinx extends Piece {

    constructor(id, name, ownerId,  orientation){
        super(id, name, ownerId, orientation,["ROTATE_LEFT","ROTATE_RIGHT","SWAP_WITH_SCARAB"],"Sphinx");

    }

    



}

class Pharaoh extends Piece {

    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["SWAP_WITH_SCARAB"],"Pharaoh");
    }
}



class Pyramid extends Piece {

    reflectDirections = []

    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT","PUT"],"Pyramid", false );
        this.updateReflectDirections();
    }

    setOrientation(newOrientation){
        this.orientation = newOrientation;
        this.updateReflectDirections();
    }

    updateReflectDirections(){
        switch(this.orientation){
            case "N":
                this.reflectDirections = ["E","S"];
                break;
            case "E":
                this.reflectDirections = ["S","W"];
                break;
            case "S":
                this.reflectDirections = ["W","N"];
                break;
            case "W":
                this.reflectDirections = ["N","E"];
                break;
        }
    }

    getOtherOrientation(sideHit){    
                
            if(this.reflectDirections.includes(sideHit)){
                return this.reflectDirections.find(dir => dir != sideHit);
            }else{
                return null;
            }
    }
}


class Scarab extends Piece {
    reflectDirections1 = []
    reflectDirections2 = []

    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT","SWAP_WITH_SPHINX","SWAP_WITH_PHARAOH"],"Scarab");
        this.updateReflectDirections();
    }


    setOrientation(newOrientation){
        this.orientation = newOrientation;
        this.updateReflectDirections();
    }

    updateReflectDirections(){
        switch(this.orientation){
            case "N":
                this.reflectDirections1 = ["N","E"];
                this.reflectDirections2 = ["S","W"];
                break;
            case "E":
                this.reflectDirections1 = ["E","S"];
                this.reflectDirections2 = ["W","N"];
                break;
            case "S":
                this.reflectDirections1 = ["S","W"];
                this.reflectDirections2 = ["N","E"];
                break;
            case "W":
                this.reflectDirections1 = ["W","N"];
                this.reflectDirections2 = ["E","S"];
                break;
        }
    }

    getOtherOrientation(laserOrientation){
        if(this.reflectDirections1.includes(laserOrientation)){
            return this.reflectDirections1.find(dir => dir !== laserOrientation);
        }else if(this.reflectDirections2.includes(laserOrientation)){
            return this.reflectDirections2.find(dir => dir !== laserOrientation);
        }else{
            return null;
        }
    }
}

class Anubis extends Piece {
    
    

    constructor(id, name, ownerId, orientation){
        
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT","ROTATE_LEFT","ROTATE_RIGHT","PLACE_FROM_RESERVE"],"Anubis");
    }
}



class Laser extends Piece {
    constructor(id, name, ownerId, orientation){
        super(id, name, ownerId, orientation,["UP","DOWN","LEFT","RIGHT"],"Laser");
        
    }
}

module.exports = {Piece, Sphinx, Pharaoh, Pyramid, Scarab, Anubis};