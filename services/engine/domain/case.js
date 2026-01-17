class Case {
    x;
    y;
    width = 100;
    height = 100;

    piece = null;

    constructor(x, y) {
        this.x = x;
        this.y = y;
    }


    setPiece(piece){
        this.piece = piece;
    }

    getPiece(){
        return this.piece;
    }
}

module.exports = Case;