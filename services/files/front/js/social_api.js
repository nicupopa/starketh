// HTTP REST client for the social service
const SocialAPI = {
    apiUrl: function(path) {
        return window.StarkethRuntime && typeof window.StarkethRuntime.apiUrl === 'function'
            ? window.StarkethRuntime.apiUrl(path)
            : path;
    },

    _fetch: async function(method, path, body = null) {
        const token = window.currentAccessToken;
        if (!token) return null;

        if (window.StarkethRuntime && typeof window.StarkethRuntime.ready === 'function') {
            await window.StarkethRuntime.ready(1200);
        }

        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
        const options = { method, headers };
        if (body) options.body = JSON.stringify(body);

        try {
            let res = await fetch(SocialAPI.apiUrl(`/api/social${path}`), options);

            // attempt token renewal on 401
            if (res.status === 401) {
                const renewed = await Auth.checkAndRenew();
                if (renewed) {
                    headers['Authorization'] = `Bearer ${window.currentAccessToken}`;
                    res = await fetch(SocialAPI.apiUrl(`/api/social${path}`), options);
                } else {
                    Auth.logout();
                    return null;
                }
            }

            return await res.json();
        } catch (err) {
            console.error('[SocialAPI] Error:', err);
            return null;
        }
    },

    searchUsers: function(query) {
        return SocialAPI._fetch('GET', `/search?q=${encodeURIComponent(query)}`);
    },
    sendFriendRequest: function(to) {
        return SocialAPI._fetch('POST', '/friend-request', { to });
    },
    getPendingRequests: function() {
        return SocialAPI._fetch('GET', '/friend-requests');
    },
    acceptFriendRequest: function(fromPlayerId) {
        return SocialAPI._fetch('POST', '/friend-request/accept', { fromPlayerId });
    },
    declineFriendRequest: function(fromPlayerId) {
        return SocialAPI._fetch('POST', '/friend-request/decline', { fromPlayerId });
    },
    removeFriend: function(friendPlayerId) {
        return SocialAPI._fetch('DELETE', '/friend', { friendPlayerId });
    },
    getFriends: function() {
        return SocialAPI._fetch('GET', '/friends');
    }
};
