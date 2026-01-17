const GameRenderer = {
    render: function(gameState) {
        const boardContainer = document.getElementById('board-container');
        boardContainer.innerHTML = '';

    
        const grid = gameState.game.board.board;

        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                
                const caseElement = document.createElement('div');
                caseElement.classList.add('case');
                caseElement.dataset.x = x;
                caseElement.dataset.y = y;

                // Check for a piece
                const cellData = grid[y][x];
                if (cellData.piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.classList.add('piece');
                    
                    pieceElement.classList.add(cellData.piece.ownerId === 1 ? 'player-1' : 'player-2');
                    
                        pieceElement.innerText = cellData.piece.name.substring(0, 2);
                    
                    caseElement.appendChild(pieceElement);
                }

                boardContainer.appendChild(caseElement);
            }
        }
        
        document.getElementById('player-turn').innerText = "Game Started! Player 1's turn.";
    }
};