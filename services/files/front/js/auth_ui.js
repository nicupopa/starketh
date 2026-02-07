const Auth = {
    loginUrl: '/api/auth/login',
    registerUrl: '/api/auth/register',

    init: function() {
        const token = localStorage.getItem('token');
        if (token) {
            this.showGame();
        } else {
            this.showLogin();
        }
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

    login: async function() {
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const errorMsg = document.getElementById('login-error');

        if (!username || !password) {
            errorMsg.innerText = "Please fill in all fields.";
            return;
        }

        try {
            const response = await fetch(this.loginUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('username', data.username);
                this.showGame();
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

        if (!username || !password) {
            errorMsg.innerText = "Please fill in all fields.";
            return;
        }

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

    logout: function() {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        location.reload(); 
    },

    showGame: function() {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('game-app').style.display = 'block';

        this.updateUI();
    },

    showLogin: function() {
        document.getElementById('game-app').style.display = 'none';
        document.getElementById('auth-screen').style.display = 'flex';
    },

    // update username in ui
    updateUI: function() {
            const username = localStorage.getItem('username');
            const pseudoElement = document.getElementById('user-pseudo');
            const profileElement = document.getElementById('user-profile-pic');

            if (username && pseudoElement) {
                pseudoElement.innerText = username;
                
                // add colored circle
                if(profileElement) {
                    profileElement.innerText = username.charAt(0).toUpperCase();
                    profileElement.style.backgroundColor = this.stringToColor(username);
                    profileElement.style.color = "white";
                    profileElement.style.display = "flex";
                    profileElement.style.justifyContent = "center";
                    profileElement.style.alignItems = "center";
                    profileElement.style.fontWeight = "bold";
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

window.onload = function() {
    Auth.init();
};