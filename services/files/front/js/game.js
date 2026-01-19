const GameRenderer = {
    selected: null,

    render: function(data) {
        let gameState = data.gameState ? data.gameState : data;
        
        if (data.removedPiece) console.log("Removed:", data.removedPiece);
        if (data.laserPath) console.log("Laser Path:", data.laserPath);

        if (!gameState || !gameState.game) return;

        const boardContainer = document.getElementById('board-container');
        boardContainer.innerHTML = ''; 

        const grid = gameState.game.board.board;

        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                const caseElement = document.createElement('div');
                caseElement.classList.add('case');
                caseElement.dataset.x = x;
                caseElement.dataset.y = y;
                
                caseElement.onclick = () => this.handleSquareClick(x, y);

                const cellData = grid[y][x];
                if (cellData.piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.classList.add('piece');
                    pieceElement.classList.add(cellData.piece.ownerId === 1 ? 'player-1' : 'player-2');
                    pieceElement.innerText = cellData.piece.name.substring(0, 2);
                    pieceElement.dataset.name = cellData.piece.name;
                    caseElement.appendChild(pieceElement);
                }

                if (this.selected && this.selected.x === x && this.selected.y === y) {
                    caseElement.classList.add('selected');
                }
                boardContainer.appendChild(caseElement);
            }
        }
        
        const turnText = document.getElementById('player-turn');
        if(turnText) turnText.innerText = `Turn: ${gameState.currentPlayer.name}`;
        
        this.setupEndTurnButton();
    },

    setupEndTurnButton: function() {
        let btn = document.getElementById('btn-end-turn');
        if (!btn) {
            const header = document.querySelector('.game-header');
            if (header) {
                btn = document.createElement('button');
                btn.id = 'btn-end-turn';
                btn.innerText = "FIRE LASER (End Turn)";
                btn.className = "primary-btn";
                btn.style.marginLeft = "20px";
                header.appendChild(btn);
            }
        }
        if (btn) {
            btn.onclick = async () => {
                const result = await API.send('endTurn');
                if (result) this.render(result);
            };
        }
    },

    handleSquareClick: async function(x, y) {
        if (!this.selected) {
            const clickedCase = document.querySelector(`.case[data-x="${x}"][data-y="${y}"]`);
            const pieceElement = clickedCase.querySelector('.piece');
            
            if (pieceElement) {
                this.selected = { x, y, name: pieceElement.dataset.name };
                console.log("Selected:", this.selected);
                
                document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                clickedCase.classList.add('selected');
            }
        } 
        else {
            const fromX = this.selected.x;
            const fromY = this.selected.y;
            const pieceName = this.selected.name;

            if (fromX === x && fromY === y) {
                this.selected = null;
                document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                return;
            }

            let moveCommand = "";
            const dx = x - fromX;
            const dy = y - fromY;

            if (dx === 0 && dy === -1) moveCommand = "UP";      // Y decreases -> UP
            else if (dx === 0 && dy === 1) moveCommand = "DOWN"; // Y increases -> DOWN
            else if (dx === -1 && dy === 0) moveCommand = "LEFT"; // X decreases -> LEFT
            else if (dx === 1 && dy === 0) moveCommand = "RIGHT"; // X increases -> RIGHT
            else {
                console.warn("Invalid move: You can only move 1 square orthogonally.");
                this.selected = null;
                document.querySelectorAll('.case').forEach(c => c.classList.remove('selected'));
                return; 
            }

            console.log(`Sending Move Command: ${moveCommand}`);

            const result = await API.send('makeMoove', { 
                piece: pieceName, 
                moove: moveCommand
            });
            
            if (result) {
                this.selected = null;
                this.render(result);
            }
        }
    }
};