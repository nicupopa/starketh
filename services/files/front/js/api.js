const API = {
    send: async function(action, params = {}) {
        try {
            // GET TOKEN FROM MEMORY
            const token = window.currentAccessToken;

            const headers = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const queryString = new URLSearchParams(params).toString();
            const url = `/api/game/${action}?${queryString}`;
            
            const response = await fetch(url, {
                method: 'GET',
                headers: headers
            });

            if (response.status === 401) {
                console.warn("API: Unauthorized! Access Token expired.");
                
                // renew
                const renewed = await Auth.checkAndRenew();
                if (renewed) {
                    headers['Authorization'] = `Bearer ${window.currentAccessToken}`;
                    const retryResponse = await fetch(url, { method: 'GET', headers: headers });
                    return await retryResponse.json();
                } else {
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