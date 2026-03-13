const Player = require("./player.js");
const Board = require("./board.js");
const {Sphinx, Pharaoh, Pyramid, Scarab, Anubis} = require("./piece.js");



class Game {
    id;
    player1;
    player2;
    board;
    pieces;
    currentPieceId;


    constructor(id, player1id, player1name, player2id, player2name,board=null,pieces= null){
        this.id = id;
        this.player1 = new Player(player1id, player1name);
        this.player2 = new Player(player2id, player2name);
        if(board == null ){
            this.initialize();
        }else{
            this.board = board ;
        }
        if(pieces != null ){
            this.pieces = pieces ;
        }
    }



    getBoard(){
        return this.board;
    }


    getPlayers(){
        return [this.player1, this.player2];
    }

    initialize(){
        this.currentPieceId = 0;
        this.board = new Board();
        this.pieces = [];
        const idColoneSphinx1 = this.initSphinxs();
        const idColonePharaoh1 = this.initPharaohs(idColoneSphinx1);
        this.initAnubis(idColonePharaoh1, idColoneSphinx1);
        this.initScrabs();
        this.initPyramids();
        console.log("Game initialized");
        return true;
    }


    randint(min,max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    initSphinxs(){
        let orientation = "N";
        const idColone = this.randint(0,9);
        if(idColone>4){
            orientation = "W"
        }else{
            orientation = "E"
        }
        var sphinx = new Sphinx(this.currentPieceId++,"Sphinx", this.player1.id, orientation);
        this.pieces.push(sphinx);
        this.board.getCases(idColone, 0).setPiece(sphinx);
        if(orientation == "W"){
            orientation = "E"
        }else{
            orientation = "W"
        }
        sphinx = new Sphinx(this.currentPieceId++,"Sphinx", this.player2.id, orientation);
        this.pieces.push(sphinx);
        this.board.getCases(this.board.getLengthBoard()-1-idColone, 9).setPiece(sphinx);
        return idColone;
    }


    initPharaohs(idColoneSphinx1){
        const idColone = this.randint(0,9);
        if(idColone !=idColoneSphinx1 && idColone != this.board.getLengthBoard()-1-idColoneSphinx1){
            var pharaoh = new Pharaoh(this.currentPieceId++,"Pharaoh", this.player1.id, "N");
            this.pieces.push(pharaoh);
            this.board.getCases(idColone, 2).setPiece(pharaoh);
            pharaoh = new Pharaoh(this.currentPieceId++,"Pharaoh", this.player2.id, "N");
            this.pieces.push(pharaoh);
            this.board.getCases(this.board.getLengthBoard()-1-idColone, 7).setPiece(pharaoh);
            return idColone;
        }else{
            return this.initPharaohs(idColoneSphinx1);
        }

    }

    initAnubis(idColonePharaoh1, idColoneSphinx1){
        var anubis = new Anubis(this.currentPieceId++,"Anubis1", this.player1.id, "S");
        this.pieces.push(anubis);
        this.board.getCases(idColonePharaoh1, 4).setPiece(anubis);
        var anubis2 = new Anubis(this.currentPieceId++,"Anubis2", this.player1.id, "S");
        this.pieces.push(anubis2);
        this.board.getCases(this.board.getLengthBoard()-1-idColoneSphinx1, 2).setPiece(anubis2);
        

        anubis = new Anubis(this.currentPieceId++,"Anubis1", this.player2.id,  "N");
        this.pieces.push(anubis);
        this.board.getCases(this.board.getLengthBoard()-1-idColonePharaoh1, 5).setPiece(anubis);
        anubis2 = new Anubis(this.currentPieceId++,"Anubis2", this.player2.id, "N");
        this.pieces.push(anubis2);
        this.board.getCases(idColoneSphinx1, 7).setPiece(anubis2);

        console.log("Anubis initialized with moove : ", anubis2.getPossibleMoves());

    }


    initScrabs(){
        const idColone = this.randint(0,9);
        var scarab = new Scarab(this.currentPieceId++,"Scarab", this.player1.id, "N");
        this.pieces.push(scarab);
        this.board.getCases(idColone, 3).setPiece(scarab);
        scarab = new Scarab(this.currentPieceId++,"Scarab", this.player2.id, "S");
        this.pieces.push(scarab);
        this.board.getCases(this.board.getLengthBoard()-1-idColone, 6).setPiece(scarab);
    }

    initPyramids(){
        for(let i = 0; i < 2; i++){    
            for(let j = 0; j < 7; j++){
                var pyramid = new Pyramid(this.currentPieceId++,"Pyramid", this["player"+(i+1)].id, "W");
                this.pieces.push(pyramid);
            }
        }
    }



    getPieceById(id){
        for(let piece of this.pieces){
            if(piece.id == id){
                return piece;
            }
        }
        console.log("No piece with this id");
        return null;
    }

    getPieces(){
        return this.pieces;
    }

    getOppenentPlayer(playerId){
        if(this.player1.id == playerId){
            return this.player2;
        }else{
            return this.player1;
        }
    }

    removePiece(piece){
        this.getBoard().destroyPieceOfTheBoard(piece);
        console.log("one remove piece function with piece ", piece);
        this.pieces = this.pieces.filter(p => p.id !== piece.id);
    }
}

module.exports = Game;