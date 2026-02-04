const API = {
    send: async function(action, params = {}) {
        try {
            const queryString = new URLSearchParams(params).toString();
            
            const url = `/api/game/${action}?${queryString}`;
            
            console.log(`API: Sending Command -> ${url}`);
            
            const response = await fetch(url);
            console.log(response);
            return await response.json();
        } catch (error) {
            console.error(`API Error (${action}):`, error);
            return null;
        }
    }
};