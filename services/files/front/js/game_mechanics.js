function getNestedValue(source, path, fallback) {
    let cursor = source;
    for (let index = 0; index < path.length; index += 1) {
        if (cursor === null || cursor === undefined) {
            return fallback;
        }
        cursor = cursor[path[index]];
    }
    return cursor === null || cursor === undefined ? fallback : cursor;
}

function unwrapGameState(data) {
    return data && data.gameState ? data.gameState : data;
}

function cloneStateSnapshot(data) {
    return data ? JSON.parse(JSON.stringify(data)) : null;
}

function engineToSpecCell(x, y) {
    return ((9 - Number(y)) * 10) + Number(x);
}

function specToEngineCell(cell) {
    const numericCell = Number(cell);
    return {
        x: numericCell % 10,
        y: 9 - Math.floor(numericCell / 10),
    };
}

function rotateClockwise(orientation) {
    const orientations = ['N', 'E', 'S', 'W'];
    const index = orientations.indexOf(orientation);
    return orientations[(index + 1) % orientations.length];
}

function rotateAnticlockwise(orientation) {
    const orientations = ['N', 'E', 'S', 'W'];
    const index = orientations.indexOf(orientation);
    return orientations[(index - 1 + orientations.length) % orientations.length];
}

function encodeSpecOrientation(orientation) {
    switch (orientation) {
        case 'E': return 0;
        case 'S': return 9;
        case 'N': return 90;
        case 'W':
        default:
            return 99;
    }
}

function decodeSpecOrientation(value) {
    switch (Number(value)) {
        case 0: return 'E';
        case 9: return 'S';
        case 90: return 'N';
        case 99:
        default:
            return 'W';
    }
}

function inferRotationDirection(beforeOrientation, afterOrientation) {
    if (rotateClockwise(beforeOrientation) === afterOrientation) {
        return 'CLOCKWISE';
    }
    return 'ANTICLOCKWISE';
}

function getPieceById(gameState, pieceId) {
    const pieces = getNestedValue(gameState, ['game', 'pieces'], []);
    return pieces.find((piece) => String(piece.id) === String(pieceId)) || null;
}

function getBoardPositionMap(gameState) {
    const map = new Map();
    const board = getNestedValue(gameState, ['game', 'board', 'board'], []);
    for (let y = 0; y < board.length; y += 1) {
        for (let x = 0; x < (board[y] || []).length; x += 1) {
            const cell = board[y] && board[y][x] ? board[y][x] : null;
            const piece = cell ? cell.piece : null;
            if (piece) {
                map.set(String(piece.id), { x, y, piece });
            }
        }
    }
    return map;
}

function getBoardPieceAtSpecCell(gameState, specCell) {
    const position = specToEngineCell(specCell);
    const board = getNestedValue(gameState, ['game', 'board', 'board'], []);
    const row = board && board[position.y] ? board[position.y] : null;
    const cell = row && row[position.x] ? row[position.x] : null;
    return cell && cell.piece ? cell.piece : null;
}

function inferOpponentAction(beforeState, afterState, ownerId) {
    if (!beforeState || !afterState) return null;

    const beforePieces = getNestedValue(beforeState, ['game', 'pieces'], []).filter((piece) => piece.ownerId === ownerId);
    const afterPieces = getNestedValue(afterState, ['game', 'pieces'], []).filter((piece) => piece.ownerId === ownerId);
    const afterMap = new Map(afterPieces.map((piece) => [String(piece.id), piece]));
    const beforeBoardMap = getBoardPositionMap(beforeState);
    const afterBoardMap = getBoardPositionMap(afterState);

    const placedPiece = beforePieces.find((piece) => {
        const afterPiece = afterMap.get(String(piece.id));
        return afterPiece && !piece.onBoard && afterPiece.onBoard;
    });
    if (placedPiece) {
        const afterPiece = afterMap.get(String(placedPiece.id));
        const placedPosition = afterBoardMap.get(String(placedPiece.id));
        if (!placedPosition) return null;
        return {
            action: 'PLACE',
            cell: ownerId === 1 ? -1 : -2,
            result: {
                destination: engineToSpecCell(placedPosition.x, placedPosition.y),
                orientation: encodeSpecOrientation(afterPiece.orientation),
            },
        };
    }

    const movedPieces = beforePieces.filter((piece) => {
        const beforePosition = beforeBoardMap.get(String(piece.id));
        const afterPosition = afterBoardMap.get(String(piece.id));
        return beforePosition &&
            afterPosition &&
            (beforePosition.x !== afterPosition.x || beforePosition.y !== afterPosition.y);
    });

    if (movedPieces.length === 2) {
        const scarabPiece = movedPieces.find((piece) => piece.type === 'Scarab');
        const targetPiece = movedPieces.find((piece) => piece.type !== 'Scarab');
        const scarabPosition = scarabPiece ? beforeBoardMap.get(String(scarabPiece.id)) : null;
        const targetPosition = targetPiece ? beforeBoardMap.get(String(targetPiece.id)) : null;
        if (scarabPiece && targetPiece && scarabPosition && targetPosition) {
            return {
                action: 'EXCHANGE',
                cell: engineToSpecCell(scarabPosition.x, scarabPosition.y),
                result: engineToSpecCell(targetPosition.x, targetPosition.y),
            };
        }
    }

    if (movedPieces.length === 1) {
        const movedPiece = movedPieces[0];
        const beforePosition = beforeBoardMap.get(String(movedPiece.id));
        const afterPosition = afterBoardMap.get(String(movedPiece.id));
        if (!beforePosition || !afterPosition) return null;
        return {
            action: 'MOVE',
            cell: engineToSpecCell(beforePosition.x, beforePosition.y),
            result: engineToSpecCell(afterPosition.x, afterPosition.y),
        };
    }

    const rotatedPiece = beforePieces.find((piece) => {
        const afterPiece = afterMap.get(String(piece.id));
        if (!afterPiece || piece.orientation === afterPiece.orientation) {
            return false;
        }
        if (piece.onBoard !== afterPiece.onBoard) {
            return false;
        }
        if (piece.onBoard) {
            const beforePosition = beforeBoardMap.get(String(piece.id));
            const afterPosition = afterBoardMap.get(String(piece.id));
            return beforePosition &&
                afterPosition &&
                beforePosition.x === afterPosition.x &&
                beforePosition.y === afterPosition.y;
        }
        return true;
    });

    if (rotatedPiece) {
        const afterPiece = afterMap.get(String(rotatedPiece.id));
        return {
            action: 'ROTATE',
            cell: rotatedPiece.onBoard ? engineToSpecCell(rotatedPiece.x, rotatedPiece.y) : (ownerId === 1 ? -1 : -2),
            result: inferRotationDirection(rotatedPiece.orientation, afterPiece.orientation),
        };
    }

    return null;
}

function buildActionFromLastMove(gameState, ownerId) {
    const history = gameState && gameState.history ? gameState.history : [];
    const lastEntry = history.length ? history[history.length - 1] : null;
    const move = lastEntry && lastEntry.move ? lastEntry.move : null;
    const movePlayerId = move && move.player ? move.player.id : null;
    const entryPlayerId = lastEntry && lastEntry.player ? lastEntry.player.id : null;
    if (!move || Number(movePlayerId || entryPlayerId) !== Number(ownerId)) {
        return null;
    }

    if (move.move === 'ROTATE_RIGHT') {
        const piece = getPieceById(gameState, move.pieceId);
        const position = getBoardPositionMap(gameState).get(String(move.pieceId));
        return {
            action: 'ROTATE',
            cell: position ? engineToSpecCell(position.x, position.y) : (ownerId === 1 ? -1 : -2),
            result: 'CLOCKWISE',
        };
    }

    if (move.move === 'ROTATE_LEFT') {
        const piece = getPieceById(gameState, move.pieceId);
        const position = getBoardPositionMap(gameState).get(String(move.pieceId));
        return {
            action: 'ROTATE',
            cell: position ? engineToSpecCell(position.x, position.y) : (ownerId === 1 ? -1 : -2),
            result: 'ANTICLOCKWISE',
        };
    }

    if (move.move === 'PUT') {
        const piece = getPieceById(gameState, move.pieceId);
        const position = getBoardPositionMap(gameState).get(String(move.pieceId));
        if (!piece || !position) return null;
        return {
            action: 'PLACE',
            cell: ownerId === 1 ? -1 : -2,
            result: {
                destination: engineToSpecCell(position.x, position.y),
                orientation: encodeSpecOrientation(piece.orientation),
            },
        };
    }

    if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(move.move)) {
        const position = getBoardPositionMap(gameState).get(String(move.pieceId));
        if (!position) return null;

        let fromX = position.x;
        let fromY = position.y;
        if (move.move === 'UP') fromY += 1;
        if (move.move === 'DOWN') fromY -= 1;
        if (move.move === 'LEFT') fromX += 1;
        if (move.move === 'RIGHT') fromX -= 1;

        return {
            action: 'MOVE',
            cell: engineToSpecCell(fromX, fromY),
            result: engineToSpecCell(position.x, position.y),
        };
    }

    return null;
}

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

window.GameMechanics = {
    getNestedValue: getNestedValue,
    unwrapGameState: unwrapGameState,
    cloneStateSnapshot: cloneStateSnapshot,
    engineToSpecCell: engineToSpecCell,
    specToEngineCell: specToEngineCell,
    rotateClockwise: rotateClockwise,
    rotateAnticlockwise: rotateAnticlockwise,
    encodeSpecOrientation: encodeSpecOrientation,
    decodeSpecOrientation: decodeSpecOrientation,
    inferRotationDirection: inferRotationDirection,
    getPieceById: getPieceById,
    getBoardPositionMap: getBoardPositionMap,
    getBoardPieceAtSpecCell: getBoardPieceAtSpecCell,
    inferOpponentAction: inferOpponentAction,
    buildActionFromLastMove: buildActionFromLastMove,
    delay: delay
};
