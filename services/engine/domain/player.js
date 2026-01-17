class Player {

    id;
    name;
    score = 0;

    constructor(id,name){
        this.id = id;
        this.name = name;
    }
}

module.exports = Player;