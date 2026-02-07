const API = {
    send: async function(action, params = {}) {
        try {
            // getthe token
            const token = localStorage.getItem('token');

            // make headers
            const headers = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            // build url
            const queryString = new URLSearchParams(params).toString();
            const url = `/api/game/${action}?${queryString}`;
            
            console.log(`API: Sending Command -> ${url}`);
            
            // update headers in fetch
            const response = await fetch(url, {
                method: 'GET',
                headers: headers
            });

            // handle invalid tokens
            if (response.status === 401) {
                console.warn("API: Unauthorized! Token might be expired.");
                alert("Session expired. Please login again.");
                
                // logout
                if (typeof Auth !== 'undefined') {
                    Auth.logout(); 
                } else {
                    localStorage.removeItem('token');
                    location.reload();
                }
                return null;
            }

            console.log(response);
            return await response.json();

        } catch (error) {
            console.error(`API Error (${action}):`, error);
            return null;
        }
    }
};