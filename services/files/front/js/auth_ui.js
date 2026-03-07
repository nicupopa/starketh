

window.currentAccessToken = null;
window.currentUser = null;


const Auth = {
    loginUrl: '/api/auth/login',
    registerUrl: '/api/auth/register',
    renewUrl: '/api/auth/renew',
    logoutUrl: '/api/auth/logout',
    renewalTimer: null,

    init: async function() {
        // try to get a token using the HttpOnly Cookie
        await this.checkAndRenew();

        this.showGame();
    },

    toggle: function(screen) {
        document.getElementById('login-error').innerText = "";
        document.getElementById('reg-error').innerText = "";
        
        if (screen === 'register') {
            document.getElementById('login-form').style.display = 'none';
            document.getElementById('register-form').style.display = 'block';
        } else {
            document.getElementById('register-form').style.display = 'none';
            document.getElementById('login-form').style.display = 'block';
        }
    },

    playOnline: async function() {
        // if they have no token in memory show the login screen
        if (!window.currentAccessToken) {
            this.showLogin();
            return;
        }

        // if  logged in verify with the backend
        //const response = await API.send('playOnline');
        console.log("clicker pour jouer online");
        SocketClient.connectEngine();
        console.log("username");
        SocketClient.findMatch();
        showScreen('waiting');

        SocketClient.onMatchFound(({gamestate,roomId})=> 
            
            {
                console.log("match found here is the game",gamestate);
                GameRenderer.render(gamestate,roomId);     
                showScreen('game');
            }
        )


        //if (response && response.message) {
        //    alert(response.message); 
        //} else {
        //    alert("Session expired. Please log in again.");
        //    this.logout();
        //}
    },

    login: async function() {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const errorMsg = document.getElementById('login-error');

        try {
            const response = await fetch(this.loginUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
                credentials: 'include' // for cookies
            });

            const data = await response.json();

            if (response.ok) {
                // store in MEMORY only
                window.currentAccessToken = data.token;
                window.currentUser = data.username;
                window.currentPlayerId = data.playerId;
                this.showGame();
                alert(`Welcome, ${data.username}!`);
            } else {
                errorMsg.innerText = data.error || "Login failed";
            }
        } catch (err) {
            console.error(err);
            errorMsg.innerText = "Server connection failed.";
        }
    },

    register: async function() {
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const errorMsg = document.getElementById('reg-error');

        try {
            const response = await fetch(this.registerUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();
            if (response.ok) {
                alert("Account created! Please log in.");
                this.toggle('login');
            } else {
                errorMsg.innerText = data.error || "Registration failed";
            }
        } catch (err) {
            console.error(err);
            errorMsg.innerText = "Server connection failed.";
        }
    },

    checkAndRenew: async function() {
        try {
            const response = await fetch(this.renewUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                window.currentAccessToken = data.token;
                window.currentUser = data.username;
                window.currentPlayerId = data.playerId;
                console.log("[AUTH] Token renewed successfully via Cookie");
                return true;
            } else {
                console.warn("[AUTH] No valid session found.");
                return false;
            }
        } catch (e) {
            console.error("[AUTH] Error checking token:", e);
            return false;
        }
    },

    startRenewalLoop: function() {
        if (this.renewalTimer) clearInterval(this.renewalTimer);

        this.renewalTimer = setInterval(async () => {
            console.log("[AUTH] Performing scheduled refresh...");
            await this.checkAndRenew();
        }, 50 * 60 * 1000); 
    },

    logout: async function() {
        if (this.renewalTimer) clearInterval(this.renewalTimer);
        
        // call backend
        await fetch(this.logoutUrl, { method: 'POST', credentials: 'include' });

        window.currentAccessToken = null;
        window.currentUser = null;
        location.reload(); 
    },

    showGame: function() {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('game-app').style.display = 'block';
        
        this.updateUI();
        if (window.currentAccessToken) {
            this.startRenewalLoop();
        }
    },

    showLogin: function() {
        document.getElementById('game-app').style.display = 'none';
        document.getElementById('auth-screen').style.display = 'flex';
    },

    updateUI: function() {
        const username = window.currentUser || "Guest";
        const pseudoElement = document.getElementById('user-pseudo');
        const profileElement = document.getElementById('user-profile-pic');
        
        const logoutBtn = document.querySelector('.top-bar-right button');
        
        if (pseudoElement) {
            pseudoElement.innerText = username;
        }

        if (profileElement) {
            profileElement.innerText = username.charAt(0).toUpperCase();
            profileElement.style.backgroundColor = this.stringToColor(username);
            profileElement.style.color = "white";
            profileElement.style.display = "flex";
            profileElement.style.justifyContent = "center";
            profileElement.style.alignItems = "center";
            profileElement.style.fontWeight = "bold";
        }

        // hide Logout button if guest
        if (logoutBtn) {
            if (window.currentAccessToken) {
                logoutBtn.style.display = "inline-block";
            } else {
                logoutBtn.style.display = "none";
            }
        }
    },

    stringToColor: function(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }
        const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
        return '#' + '00000'.substring(0, 6 - c.length) + c;
    }
};

window.onload = function() { Auth.init(); };currentAccessToken