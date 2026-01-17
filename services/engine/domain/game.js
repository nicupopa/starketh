const Player = require("./player.js");
const Board = require("./board.js");
const {Sphinx, Pharaoh, Pyramid, Scarab, Anubis} = require("./piece.js");



class Game {
    id;
    player1;
    player2;
    board;
    pieces;


    constructor(id, player1id, player1name, player2id, player2name){
        this.id = id;
        this.player1 = new Player(player1id, player1name);
        this.player2 = new Player(player2id, player2name);
        this.initialize();
    }



    initialize(){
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
        const idColone = this.randint(0,9);
        var sphinx = new Sphinx("Sphinx1", this.player1.id, this.board.getCases(idColone, 0), "N");
        this.pieces.push(sphinx);
        this.board.getCases(idColone, 0).setPiece(sphinx);
        sphinx = new Sphinx("Sphinx2", this.player2.id, this.board.getCases(this.board.getLengthBoard()-1-idColone, 9), "S");
        this.pieces.push(sphinx);
        this.board.getCases(this.board.getLengthBoard()-1-idColone, 9).setPiece(sphinx);
        return idColone;
    }


    initPharaohs(idColoneSphinx1){
        const idColone = this.randint(0,9);
        if(idColone !=idColoneSphinx1 && idColone != this.board.getLengthBoard()-1-idColoneSphinx1){
            var pharaoh = new Pharaoh("Pharaoh1", this.player1.id, this.board.getCases(idColone, 3), "N");
            this.pieces.push(pharaoh);
            this.board.getCases(idColone, 2).setPiece(pharaoh);
            pharaoh = new Pharaoh("Pharaoh2", this.player2.id, this.board.getCases(this.board.getLengthBoard()-1-idColone, 6), "S");
            this.pieces.push(pharaoh);
            this.board.getCases(this.board.getLengthBoard()-1-idColone, 7).setPiece(pharaoh);
            return idColone;
        }else{
            return this.initPharaohs(idColoneSphinx1);
        }

    }

    initAnubis(idColonePharaoh1, idColoneSphinx1){
        var anubis = new Anubis("Anubis1", this.player1.id, this.board.getCases(idColonePharaoh1, 4), "N");
        this.pieces.push(anubis);
        this.board.getCases(this.board.getLengthBoard()-1-idColonePharaoh1, 4).setPiece(anubis);
        var anubis2 = new Anubis("Anubis2", this.player2.id, this.board.getCases(this.board.getLengthBoard()-1-idColoneSphinx1, 2), "S");
        this.pieces.push(anubis2);
        this.board.getCases(this.board.getLengthBoard()-1-idColoneSphinx1, 2).setPiece(anubis2);
        

        anubis = new Anubis("Anubis1", this.player2.id, this.board.getCases(idColonePharaoh1, 4), "N");
        this.pieces.push(anubis);
        this.board.getCases(this.board.getLengthBoard()-1-idColonePharaoh1, 4).setPiece(anubis);
        anubis2 = new Anubis("Anubis2", this.player2.id, this.board.getCases(this.board.getLengthBoard()-1-idColoneSphinx1, 2), "S");
        this.pieces.push(anubis2);
        this.board.getCases(this.board.getLengthBoard()-1-idColoneSphinx1, 2).setPiece(anubis2);

    }


    initScrabs(){
        const idColone = this.randint(0,9);
        var scarab = new Scarab("Scarab1", this.player1.id, this.board.getCases(idColone, 3), "N");
        this.pieces.push(scarab);
        this.board.getCases(idColone, 3).setPiece(scarab);
        scarab = new Scarab("Scarab2", this.player2.id, this.board.getCases(this.board.getLengthBoard()-1-idColone, 6), "S");
        this.pieces.push(scarab);
        this.board.getCases(this.board.getLengthBoard()-1-idColone, 6).setPiece(scarab);
    }

    initPyramids(){
        for(let i = 0; i < 2; i++){    
            for(let j = 0; j < 7; j++){
                var pyramid = new Pyramid("Pyramid"+(j+1), this["player"+(i+1)].id, null, "N");
                this.pieces.push(pyramid);
            }
        }
    }
}

module.exports = Game;