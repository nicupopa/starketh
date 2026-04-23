const SIZE = 10;
const ORIENTATIONS = ["N", "E", "S", "W"];
const DELTAS = {
    N: { dx: 0, dy: -1 },
    E: { dx: 1, dy: 0 },
    S: { dx: 0, dy: 1 },
    W: { dx: -1, dy: 0 },
};
const PIECE_VALUES = {
    Pyramid: 100,
    Anubis: 250,
    Scarab: 320,
    Pharaoh: 100000,
    Sphinx: 0,
};

let gameState = null;

function specToEngine(cell) {
    return { x: cell % SIZE, y: SIZE - 1 - Math.floor(cell / SIZE) };
}

function engineToSpec(x, y) {
    return ((SIZE - 1 - y) * SIZE) + x;
}

function insideBoard(x, y) {
    return x >= 0 && x < SIZE && y >= 0 && y < SIZE;
}

function oppositePlayer(player) {
    return player === 1 ? 2 : 1;
}

function oppositeOrientation(orientation) {
    switch (orientation) {
        case "N": return "S";
        case "S": return "N";
        case "E": return "W";
        case "W": return "E";
        default: return orientation;
    }
}

function rotateOrientation(orientation, clockwise) {
    const index = ORIENTATIONS.indexOf(orientation);
    const nextIndex = clockwise
        ? (index + 1) % ORIENTATIONS.length
        : (index - 1 + ORIENTATIONS.length) % ORIENTATIONS.length;
    return ORIENTATIONS[nextIndex];
}

function decodeScarabOrientation(value) {
    return Number(value) === 0 ? "N" : "S";
}

function encodeOrientation(orientation) {
    switch (orientation) {
        case "E": return 0;
        case "S": return 9;
        case "N": return 90;
        case "W":
        default:
            return 99;
    }
}

function decodeOrientation(value) {
    switch (Number(value)) {
        case 0: return "E";
        case 9: return "S";
        case 90: return "N";
        case 99:
        default:
            return "W";
    }
}

function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
}

function createPiece(id, type, owner, x, y, orientation, onBoard = true) {
    return {
        id,
        type,
        owner,
        x,
        y,
        orientation,
        onBoard,
        alive: true,
        reserveCooldown: 0,
    };
}

function rebuildBoard(state) {
    state.board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    for (const piece of state.pieces) {
        if (piece.alive && piece.onBoard) {
            state.board[piece.y][piece.x] = piece.id;
        }
    }
}

function getPieceById(state, id) {
    return state.pieces.find((piece) => String(piece.id) === String(id)) || null;
}

function getPieceAt(state, x, y) {
    if (!insideBoard(x, y)) {
        return null;
    }
    const pieceId = state.board[y][x];
    return pieceId === null ? null : getPieceById(state, pieceId);
}

function getPieces(state, owner, type = null) {
    return state.pieces.filter((piece) =>
        piece.alive &&
        piece.owner === owner &&
        (type ? piece.type === type : true)
    );
}

function getReservePyramid(state, owner, preferredOrientation = null) {
    const pyramids = state.pieces.filter((piece) =>
        piece.alive &&
        piece.owner === owner &&
        piece.type === "Pyramid" &&
        !piece.onBoard &&
        piece.reserveCooldown <= 0
    );

    if (preferredOrientation) {
        const exact = pyramids.find((piece) => piece.orientation === preferredOrientation);
        if (exact) {
            return exact;
        }
    }

    return pyramids[0] || null;
}

function movePiece(state, piece, x, y) {
    piece.x = x;
    piece.y = y;
    piece.onBoard = true;
    rebuildBoard(state);
}

function removeFromBoard(state, piece) {
    piece.x = null;
    piece.y = null;
    piece.onBoard = false;
    rebuildBoard(state);
}

function destroyPiece(state, piece) {
    if (piece.type === "Pyramid") {
        removeFromBoard(state, piece);
        piece.owner = oppositePlayer(piece.owner);
        piece.reserveCooldown = 2;
        return;
    }

    piece.alive = false;
    removeFromBoard(state, piece);
}

function reflectPyramid(orientation, laserOrientation) {
    const sideHit = oppositeOrientation(laserOrientation);
    let reflectiveSides = [];
    switch (orientation) {
        case "N":
            reflectiveSides = ["E", "S"];
            break;
        case "E":
            reflectiveSides = ["S", "W"];
            break;
        case "S":
            reflectiveSides = ["W", "N"];
            break;
        case "W":
            reflectiveSides = ["N", "E"];
            break;
    }

    if (!reflectiveSides.includes(sideHit)) {
        return null;
    }

    return reflectiveSides.find((side) => side !== sideHit);
}

function reflectScarab(orientation, laserOrientation) {
    let reflectionPairs = [];
    switch (orientation) {
        case "N":
            reflectionPairs = [["N", "E"], ["S", "W"]];
            break;
        case "E":
            reflectionPairs = [["E", "S"], ["W", "N"]];
            break;
        case "S":
            reflectionPairs = [["S", "W"], ["N", "E"]];
            break;
        case "W":
            reflectionPairs = [["W", "N"], ["E", "S"]];
            break;
    }

    for (const pair of reflectionPairs) {
        if (pair.includes(laserOrientation)) {
            return pair.find((side) => side !== laserOrientation);
        }
    }

    return laserOrientation;
}

function simulateLaser(state, owner) {
    const sphinx = getPieces(state, owner, "Sphinx")[0];
    if (!sphinx || !sphinx.onBoard) {
        return [];
    }

    let orientation = sphinx.orientation;
    let x = sphinx.x + DELTAS[orientation].dx;
    let y = sphinx.y + DELTAS[orientation].dy;
    const removed = [];
    let safety = 0;

    while (insideBoard(x, y) && safety < 100) {
        safety += 1;
        const piece = getPieceAt(state, x, y);

        if (!piece) {
            x += DELTAS[orientation].dx;
            y += DELTAS[orientation].dy;
            continue;
        }

        if (piece.type === "Pharaoh") {
            state.winner = owner;
            break;
        }

        if (piece.type === "Anubis") {
            if (oppositeOrientation(piece.orientation) === orientation) {
                break;
            }
            removed.push(piece.type);
            destroyPiece(state, piece);
            x += DELTAS[orientation].dx;
            y += DELTAS[orientation].dy;
            continue;
        }

        if (piece.type === "Scarab") {
            orientation = reflectScarab(piece.orientation, orientation);
            x += DELTAS[orientation].dx;
            y += DELTAS[orientation].dy;
            continue;
        }

        if (piece.type === "Pyramid") {
            const nextOrientation = reflectPyramid(piece.orientation, orientation);
            if (nextOrientation) {
                orientation = nextOrientation;
                x += DELTAS[orientation].dx;
                y += DELTAS[orientation].dy;
                continue;
            }
            removed.push(piece.type);
            destroyPiece(state, piece);
            x += DELTAS[orientation].dx;
            y += DELTAS[orientation].dy;
            continue;
        }

        break;
    }

    return removed;
}

function decrementReserveCooldowns(state) {
    for (const piece of state.pieces) {
        if (piece.alive && !piece.onBoard && piece.reserveCooldown > 0) {
            piece.reserveCooldown -= 1;
        }
    }
}

function adjacentToSphinxOrPharaoh(state, x, y) {
    for (const piece of state.pieces) {
        if (!piece.alive || !piece.onBoard) {
            continue;
        }

        if (piece.type !== "Sphinx" && piece.type !== "Pharaoh") {
            continue;
        }

        if (Math.abs(piece.x - x) + Math.abs(piece.y - y) === 1) {
            return true;
        }
    }
    return false;
}

function applyAction(state, action, player) {
    if (!action) {
        return false;
    }

    switch (action.action) {
        case "ROTATE": {
            let piece = null;
            if (action.cell >= 0) {
                const from = specToEngine(Number(action.cell));
                piece = getPieceAt(state, from.x, from.y);
            } else {
                piece = getReservePyramid(state, player);
            }

            if (!piece || piece.owner !== player) {
                return false;
            }

            piece.orientation = rotateOrientation(piece.orientation, action.result === "CLOCKWISE");
            rebuildBoard(state);
            return true;
        }

        case "MOVE": {
            const from = specToEngine(Number(action.cell));
            const to = specToEngine(Number(action.result));
            const piece = getPieceAt(state, from.x, from.y);

            if (!piece || piece.owner !== player || getPieceAt(state, to.x, to.y)) {
                return false;
            }

            movePiece(state, piece, to.x, to.y);
            return true;
        }

        case "PLACE": {
            const destination = specToEngine(Number(action.result.destination));
            if (getPieceAt(state, destination.x, destination.y) || adjacentToSphinxOrPharaoh(state, destination.x, destination.y)) {
                return false;
            }

            const wantedOrientation = decodeOrientation(action.result.orientation);
            const piece = getReservePyramid(state, player, wantedOrientation);
            if (!piece) {
                return false;
            }

            piece.orientation = wantedOrientation;
            piece.reserveCooldown = 0;
            movePiece(state, piece, destination.x, destination.y);
            return true;
        }

        case "EXCHANGE": {
            const from = specToEngine(Number(action.cell));
            const to = specToEngine(Number(action.result));
            const scarab = getPieceAt(state, from.x, from.y);
            const target = getPieceAt(state, to.x, to.y);

            if (!scarab || !target || scarab.owner !== player || target.owner !== player || scarab.type !== "Scarab") {
                return false;
            }

            const previousX = scarab.x;
            const previousY = scarab.y;
            scarab.x = target.x;
            scarab.y = target.y;
            target.x = previousX;
            target.y = previousY;
            rebuildBoard(state);
            return true;
        }

        default:
            return false;
    }
}

function finishTurn(state, player, action) {
    const applied = applyAction(state, action, player);
    if (!applied) {
        return { applied: false, removed: [] };
    }

    const removed = action.action === "EXCHANGE" ? [] : simulateLaser(state, player);
    decrementReserveCooldowns(state);
    state.currentPlayer = oppositePlayer(player);
    state.turnNumber += 1;

    return { applied: true, removed };
}

function scoreState(state, player, removed) {
    const enemy = oppositePlayer(player);
    if (state.winner === player) {
        return 1000000;
    }
    if (state.winner === enemy) {
        return -1000000;
    }

    let score = 0;
    for (const piece of state.pieces) {
        if (!piece.alive) {
            continue;
        }
        const value = PIECE_VALUES[piece.type] || 0;
        score += piece.owner === player ? value : -value;
        if (piece.onBoard && piece.owner === player && piece.type !== "Pharaoh") {
            score += 2;
        }
    }

    for (const removedType of removed) {
        score += PIECE_VALUES[removedType] || 0;
    }

    return score;
}

function enemyCanWinImmediately(state, player) {
    const enemy = oppositePlayer(player);
    const actions = generateLegalActions(state, enemy).slice(0, 80);
    for (const action of actions) {
        const simulated = cloneState(state);
        finishTurn(simulated, enemy, action);
        if (simulated.winner === enemy) {
            return true;
        }
    }
    return false;
}

function generateLegalActions(state, player) {
    const actions = [];
    const movableTypes = new Set(["Pyramid", "Anubis", "Scarab"]);
    const rotatableTypes = new Set(["Pyramid", "Anubis", "Scarab", "Sphinx"]);

    for (const piece of state.pieces) {
        if (!piece.alive || piece.owner !== player || !piece.onBoard) {
            continue;
        }

        const cell = engineToSpec(piece.x, piece.y);

        if (rotatableTypes.has(piece.type)) {
            actions.push({ action: "ROTATE", cell, result: "CLOCKWISE" });
            actions.push({ action: "ROTATE", cell, result: "ANTICLOCKWISE" });
        }

        if (movableTypes.has(piece.type)) {
            for (const orientation of ORIENTATIONS) {
                const nextX = piece.x + DELTAS[orientation].dx;
                const nextY = piece.y + DELTAS[orientation].dy;
                if (!insideBoard(nextX, nextY) || getPieceAt(state, nextX, nextY)) {
                    continue;
                }
                actions.push({
                    action: "MOVE",
                    cell,
                    result: engineToSpec(nextX, nextY),
                });
            }
        }
    }

    const scarab = getPieces(state, player, "Scarab").find((piece) => piece.onBoard);
    if (scarab) {
        for (const target of state.pieces) {
            if (!target.alive || !target.onBoard || target.owner !== player) {
                continue;
            }

            if (target.type === "Sphinx" || target.type === "Pharaoh") {
                actions.push({
                    action: "EXCHANGE",
                    cell: engineToSpec(scarab.x, scarab.y),
                    result: engineToSpec(target.x, target.y),
                });
            }
        }
    }

    if (getReservePyramid(state, player)) {
        for (let y = 1; y < SIZE - 1; y += 1) {
            for (let x = 1; x < SIZE - 1; x += 1) {
                if (getPieceAt(state, x, y) || adjacentToSphinxOrPharaoh(state, x, y)) {
                    continue;
                }

                for (const orientation of ORIENTATIONS) {
                    actions.push({
                        action: "PLACE",
                        cell: player === 1 ? -1 : -2,
                        result: {
                            destination: engineToSpec(x, y),
                            orientation: encodeOrientation(orientation),
                        },
                    });
                }
            }
        }
    }

    return actions;
}

function chooseMove(state, player) {
    const actions = generateLegalActions(state, player);
    let bestAction = actions[0] || null;
    let bestScore = -Infinity;
    const deadline = Date.now() + 170;

    for (const action of actions) {
        if (Date.now() > deadline) {
            break;
        }

        const simulated = cloneState(state);
        const { applied, removed } = finishTurn(simulated, player, action);
        if (!applied) {
            continue;
        }

        if (simulated.winner === player) {
            return action;
        }

        let score = scoreState(simulated, player, removed);
        if (enemyCanWinImmediately(simulated, player)) {
            score -= 500000;
        }

        if (score > bestScore) {
            bestScore = score;
            bestAction = action;
        }
    }

    return bestAction;
}

function createState(initialPositions, isFirstPlayer) {
    const state = {
        self: isFirstPlayer ? 1 : 2,
        currentPlayer: 1,
        turnNumber: 0,
        winner: null,
        board: [],
        pieces: [],
    };

    let nextId = 0;
    const sphinx = specToEngine(Number(initialPositions.sphinx));
    const pharaoh = specToEngine(Number(initialPositions.pharaoh));
    const scarab = specToEngine(Number(initialPositions.scarab.position));
    const sphinxOrientation = sphinx.x > 4 ? "W" : "E";
    const scarabOrientation = decodeScarabOrientation(initialPositions.scarab.orientation);

    state.pieces.push(createPiece(nextId++, "Sphinx", 1, sphinx.x, sphinx.y, sphinxOrientation));
    state.pieces.push(createPiece(nextId++, "Sphinx", 2, SIZE - 1 - sphinx.x, SIZE - 1 - sphinx.y, oppositeOrientation(sphinxOrientation)));
    state.pieces.push(createPiece(nextId++, "Pharaoh", 1, pharaoh.x, pharaoh.y, "N"));
    state.pieces.push(createPiece(nextId++, "Pharaoh", 2, SIZE - 1 - pharaoh.x, SIZE - 1 - pharaoh.y, "N"));
    state.pieces.push(createPiece(nextId++, "Anubis", 1, pharaoh.x, 4, "S"));
    state.pieces.push(createPiece(nextId++, "Anubis", 1, SIZE - 1 - sphinx.x, 2, "S"));
    state.pieces.push(createPiece(nextId++, "Anubis", 2, SIZE - 1 - pharaoh.x, 5, "N"));
    state.pieces.push(createPiece(nextId++, "Anubis", 2, sphinx.x, 7, "N"));
    state.pieces.push(createPiece(nextId++, "Scarab", 1, scarab.x, 3, scarabOrientation));
    state.pieces.push(createPiece(nextId++, "Scarab", 2, SIZE - 1 - scarab.x, SIZE - 1 - scarab.y, oppositeOrientation(scarabOrientation)));

    for (let owner = 1; owner <= 2; owner += 1) {
        for (let i = 0; i < 7; i += 1) {
            state.pieces.push(createPiece(nextId++, "Pyramid", owner, null, null, "W", false));
        }
    }

    rebuildBoard(state);
    return state;
}

async function setup(initialPositions, isFirstPlayer) {
    gameState = createState(initialPositions, isFirstPlayer);
    return true;
}

async function nextMove(opponentAction) {
    if (!gameState) {
        throw new Error("AI not initialized");
    }

    if (opponentAction) {
        finishTurn(gameState, oppositePlayer(gameState.self), opponentAction);
    }

    if (gameState.winner || gameState.currentPlayer !== gameState.self) {
        return null;
    }

    const action = chooseMove(gameState, gameState.self);
    if (!action) {
        return null;
    }

    finishTurn(gameState, gameState.self, action);
    return action;
}

function reset() {
    gameState = null;
}

exports.setup = setup;
exports.nextMove = nextMove;
exports.reset = reset;
