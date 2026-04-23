const API_REQUEST_TIMEOUT_MS = 8000;

const API = {
    apiUrl: function(path) {
        return window.StarkethRuntime && typeof window.StarkethRuntime.apiUrl === 'function'
            ? window.StarkethRuntime.apiUrl(path)
            : path;
    },

    fetchWithTimeout: async function(url, options = {}) {
        const timeoutMs = Number(options.timeoutMs) || API_REQUEST_TIMEOUT_MS;
        const fetchOptions = { ...options };
        delete fetchOptions.timeoutMs;

        if (typeof AbortController === 'undefined') {
            return fetch(url, fetchOptions);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        fetchOptions.signal = controller.signal;

        try {
            return await fetch(url, fetchOptions);
        } finally {
            clearTimeout(timeoutId);
        }
    },

    send: async function(action, params = {}) {
        return this.sendTo('game', action, params);
    },

    sendTo: async function(service, action, params = {}) {
        try {
            if (window.StarkethRuntime && typeof window.StarkethRuntime.ready === 'function') {
                await window.StarkethRuntime.ready(1200);
            }

            // GET TOKEN and id FROM MEMORY
            const token = window.currentAccessToken;

            const headers = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            let queryString = new URLSearchParams(params).toString();
            let url = this.apiUrl(`/api/${service}/${action}?${queryString}`);

            console.log(`API: Sending Command -> ${url}`);
            
            let response = await this.fetchWithTimeout(url, {
                method: 'GET',
                headers: headers
            });

            if (response.status === 401 || response.status === 403) {
                console.warn("Auth Error!");
                
                // renew
                const renewed = await Auth.checkAndRenew();
                if (renewed) {
                    headers['Authorization'] = `Bearer ${window.currentAccessToken}`;
                    response = await this.fetchWithTimeout(url, { method: 'GET', headers: headers });
                } else {
                    console.error("Session expired. Logging out.");
                    Auth.logout();
                    return null;
                }
            }

            return await response.json();

        } catch (error) {
            if (error && error.name === 'AbortError') {
                console.error(`API Timeout (${service}/${action}): backend did not respond within ${API_REQUEST_TIMEOUT_MS}ms`);
                return null;
            }

            console.error(`API Error (${service}/${action}):`, error);
            return null;
        }
    }
};
