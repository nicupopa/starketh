const API = {
    send: async function(action, params = {}) {
        try {
            // GET TOKEN and id FROM MEMORY
            const token = window.currentAccessToken;
            const playerId = window.currentPlayerId;

            if (playerId) {
                params.playerId = playerId;
            }

            const headers = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            let queryString = new URLSearchParams(params).toString();
            let url = `/api/game/${action}?${queryString}`;

            console.log(`API: Sending Command -> ${url}`);
            
            let response = await fetch(url, {
                method: 'GET',
                headers: headers
            });

            if (response.status === 401 || response.status === 403) {
                console.warn("Auth Error!");
                
                // renew
                const renewed = await Auth.checkAndRenew();
                if (renewed) {
                    headers['Authorization'] = `Bearer ${window.currentAccessToken}`;

                    // update w new player id
                    if (window.currentPlayerId) {
                        params.playerId = window.currentPlayerId;
                        queryString = new URLSearchParams(params).toString();
                        url = `/api/game/${action}?${queryString}`;
                    }
                    response = await fetch(url, { method: 'GET', headers: headers });
                } else {
                    console.error("Session expired. Logging out.");
                    Auth.logout();
                    return null;
                }
            }

            return await response.json();

        } catch (error) {
            console.error(`API Error (${action}):`, error);
            return null;
        }
    }
};