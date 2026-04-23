const url = require('url');
const ai = require('./starKeth.js');

function sendJson(response, statusCode, payload) {
    response.statusCode = statusCode;
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify(payload));
}

async function manageRequest(request, response) {
    const parsedUrl = url.parse(request.url);
    const params = new URLSearchParams(parsedUrl.query);

    try {
        if (parsedUrl.pathname.endsWith('/setup')) {
            const initialPositions = JSON.parse(params.get('setupDictionnary') || '{}');
            const isFirstPlayer = params.get('isFirstPlayer') === 'true';
            const ok = await ai.setup(initialPositions, isFirstPlayer);
            sendJson(response, 200, { ok });
            return;
        }

        if (parsedUrl.pathname.endsWith('/nextMove')) {
            const rawAction = params.get('opponentAction');
            const opponentAction = rawAction ? JSON.parse(rawAction) : null;
            const move = await ai.nextMove(opponentAction);
            sendJson(response, 200, move);
            return;
        }

        if (parsedUrl.pathname.endsWith('/reset')) {
            ai.reset();
            sendJson(response, 200, { ok: true });
            return;
        }

        sendJson(response, 404, { error: 'Unknown AI endpoint' });
    } catch (error) {
        sendJson(response, 400, { error: error.message || String(error) });
    }
}

exports.manage = manageRequest;
