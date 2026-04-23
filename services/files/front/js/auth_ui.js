const AUTH_BOOT_RENEW_TIMEOUT_MS = 3500;

function resolveAuthApiUrl(path) {
    return window.StarkethRuntime && typeof window.StarkethRuntime.apiUrl === 'function'
        ? window.StarkethRuntime.apiUrl(path)
        : path;
}

async function waitForAuthBackend(timeoutMs = 1200) {
    if (window.StarkethRuntime && typeof window.StarkethRuntime.ready === 'function') {
        await window.StarkethRuntime.ready(timeoutMs);
    }
}

const Auth = {
    get loginUrl() { return resolveAuthApiUrl('/api/auth/login'); },
    get registerUrl() { return resolveAuthApiUrl('/api/auth/register'); },
    get renewUrl() { return resolveAuthApiUrl('/api/auth/renew'); },
    get logoutUrl() { return resolveAuthApiUrl('/api/auth/logout'); },
    get questionUrl() { return resolveAuthApiUrl('/api/auth/get-question'); },
    get resetUrl() { return resolveAuthApiUrl('/api/auth/reset-password'); },
    renewalTimer: null,

    init: async function() {
        // Paint the guest HUD before any native/network session check can stall.
        this.updateUI();

        // try to get a token using the HttpOnly Cookie
        await this.checkAndRenew({ timeoutMs: AUTH_BOOT_RENEW_TIMEOUT_MS });

        this.showGame();
    },

    toggle: function(screen, event) {
        if (event) event.preventDefault();

        document.getElementById('game-app').style.display = 'none';
        document.getElementById('auth-screen').style.display = 'flex';

        document.getElementById('login-error').innerText = "";
        document.getElementById('reg-error').innerText = "";
        document.getElementById('rec-error').innerText = "";

        document.getElementById('login-form').style.display = 'none';
        document.getElementById('register-form').style.display = 'none';
        document.getElementById('recovery-form').style.display = 'none';

        if (screen === 'register') {
            document.getElementById('register-form').style.display = 'block';
        } else if (screen === 'recovery') {
            document.getElementById('recovery-form').style.display = 'block';
            document.getElementById('rec-step-1').style.display = 'block';
            document.getElementById('rec-step-2').style.display = 'none';
            document.getElementById('rec-username').value = "";
        } else {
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
            await waitForAuthBackend();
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
                window.currentAchievements = data.achievements || [];
                window.currentElo = data.elo !== undefined && data.elo !== null ? data.elo : 1000;
                window.currentTier = data.tier || 'Bronze';
                window.currentTitleId = data.equippedTitleId || null;
                window.currentStats = data.stats || {
                    totalMatches: 0,
                    wins: 0,
                    losses: 0,
                    currentWinStreak: 0,
                    highestWinStreak: 0
                };
                SocketClient.connectNotification(window.currentUser);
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
        const question = document.getElementById('reg-question').value;
        const answer = document.getElementById('reg-answer').value;
        const errorMsg = document.getElementById('reg-error');

        if (!question || !answer) {
            errorMsg.innerText = "Please select a security question and answer...";
            return;
        }

        try {
            await waitForAuthBackend();
            const response = await fetch(this.registerUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, question, answer })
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

    fetchQuestion: async function() {
        const username = document.getElementById('rec-username').value;
        const errorMsg = document.getElementById('rec-error');

        if(!username) { errorMsg.innerText = "Enter username"; return; }

        try {
            await waitForAuthBackend();
            const response = await fetch(this.questionUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username })
            });
            const data = await response.json();

            if (response.ok) {
                document.getElementById('rec-step-1').style.display = 'none';
                document.getElementById('rec-step-2').style.display = 'block';

                const questions = {
                    "pet": "What was the name of your first pet?",
                    "city": "In what city were you born?",
                    "school": "What was the name of your first school?",
                    "hero": "Who was your childhood hero?"
                };

                document.getElementById('rec-display-question').innerText = questions[data.question] || data.question;
                errorMsg.innerText = "";
            } else {
                errorMsg.innerText = data.error || "User not found";
            }
        } catch (err) {
            errorMsg.innerText = "Connection error";
        }
    },

    resetPassword: async function() {
        const username = document.getElementById('rec-username').value;
        const answer = document.getElementById('rec-answer').value;
        const newPassword = document.getElementById('rec-new-password').value;
        const errorMsg = document.getElementById('rec-error');

        if(!answer || !newPassword) { errorMsg.innerText = "Fill all fields"; return; }

        try {
            await waitForAuthBackend();
            const response = await fetch(this.resetUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, answer, newPassword })
            });
            const data = await response.json();

            if (response.ok) {
                alert("Password updated! You can now log in.");
                this.toggle('login');
            } else {
                errorMsg.innerText = data.error || "Reset failed";
            }
        } catch (err) {
            errorMsg.innerText = "Connection error";
        }
    },

    checkAndRenew: async function(options = {}) {
        const timeoutMs = Number(options.timeoutMs) || 0;
        const supportsAbort = timeoutMs > 0 && typeof AbortController !== 'undefined';
        const controller = supportsAbort ? new AbortController() : null;
        let timeoutId = null;

        try {
            await waitForAuthBackend(timeoutMs ? Math.min(1200, timeoutMs) : 1200);

            if (controller) {
                timeoutId = setTimeout(() => controller.abort(), timeoutMs);
            }

            const fetchOptions = {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include'
            };

            if (controller) {
                fetchOptions.signal = controller.signal;
            }

            const response = await fetch(this.renewUrl, fetchOptions);

            if (response.ok) {
                const data = await response.json();
                window.currentAccessToken = data.token;
                window.currentUser = data.username;
                window.currentPlayerId = data.playerId;
                window.currentAchievements = data.achievements || [];
                window.currentElo = data.elo !== undefined && data.elo !== null ? data.elo : 1000;
                window.currentTier = data.tier || 'Bronze';
                window.currentTitleId = data.equippedTitleId || null;
                window.currentStats = data.stats || {
                    totalMatches: 0,
                    wins: 0,
                    losses: 0,
                    currentWinStreak: 0,
                    highestWinStreak: 0
                };
                console.log("[AUTH] Token renewed successfully via Cookie");
                return true;
            } else {
                console.warn("[AUTH] No valid session found.");
                return false;
            }
        } catch (e) {
            if (e && e.name === 'AbortError') {
                console.warn("[AUTH] Session renewal timed out. Continuing as Guest.");
                return false;
            }
            console.error("[AUTH] Error checking token:", e);
            return false;
        } finally {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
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
        await waitForAuthBackend();
        await fetch(this.logoutUrl, { method: 'POST', credentials: 'include' });

        window.currentAccessToken = null;
        window.currentUser = null;
        window.currentAchievements = [];
        window.currentTier = null;
        window.currentTitleId = null;
        window.currentStats = {
            totalMatches: 0,
            wins: 0,
            losses: 0,
            currentWinStreak: 0,
            highestWinStreak: 0
        };

        // disconnect sockets explicitly so presence clears immediately
        if (window.SocketClient && typeof SocketClient.disconnectAll === 'function') {
            SocketClient.disconnectAll();
        }
        if (typeof SocialSocket !== 'undefined') {
            SocialSocket.disconnect();
        }

        location.reload();
    },

    showGame: function() {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('game-app').style.display = 'block';
        history.replaceState({ page: 'menu' }, '', window.location.href);
        SocketClient.connectNotification(window.currentUser);
        this.updateUI();
        if (window.currentAccessToken) {
            this.startRenewalLoop();

            // connect engine socket when logged in
            //if (typeof SocketClient !== 'undefined') {
            //    SocketClient.connectBackground();
            //}
            //// connect social socket when logged in
            if (typeof SocialSocket !== 'undefined') {
                console.log(window.currentAccessToken);
                SocialSocket.connect();
                if (typeof initSocialUI === 'function') initSocialUI();
            }
        }
    },

    hideLogin: function(options = {}) {
        const authScreen = document.getElementById('auth-screen');
        const gameApp = document.getElementById('game-app');

        if (authScreen) authScreen.style.display = 'none';
        if (gameApp) gameApp.style.display = 'block';

        if (options.resetHistory !== false) {
            history.replaceState({ page: 'menu' }, '', window.location.href);
        }
    },

    showLogin: function(screen = 'login', event) {
        if (event) event.preventDefault();
        this.toggle(screen);

        if (!history.state || history.state.page !== 'auth') {
            history.pushState({ page: 'auth' }, '', window.location.href);
        } else {
            history.replaceState({ page: 'auth' }, '', window.location.href);
        }
    },

    cancelLogin: function(event) {
        if (event) event.preventDefault();
        this.hideLogin();
        if (typeof showScreen === 'function') {
            showScreen('menu');
        }
    },

    updateUI: function() {
        const username = window.currentUser || "Guest";
        const tier = window.currentAccessToken ? (window.currentTier || "Bronze") : "Visitor Protocol";
        const pseudoElement = document.getElementById('user-pseudo');
        const profileElement = document.getElementById('user-profile-pic');
        const sideProfileElement = document.getElementById('side-profile-pic');
        const sideUsernameElement = document.getElementById('side-username');
        const sideRankElement = document.getElementById('side-rank');

        const logoutBtn = document.getElementById('btn-logout');
        const loginBtn = document.getElementById('btn-top-login');
        const friendsBtn = document.getElementById('btn-open-friends');
        const statisticsBtn = document.getElementById('btn-statistics');
        const leaderboardBtn = document.getElementById('btn-leaderboard');
        const achievementsBtn = document.getElementById('btn-open-achievements');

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

        if (sideProfileElement) {
            sideProfileElement.innerText = username.charAt(0).toUpperCase();
            sideProfileElement.style.backgroundColor = this.stringToColor(username);
            sideProfileElement.style.color = "white";
            sideProfileElement.style.display = "flex";
            sideProfileElement.style.justifyContent = "center";
            sideProfileElement.style.alignItems = "center";
            sideProfileElement.style.fontWeight = "bold";
        }

        if (sideUsernameElement) {
            sideUsernameElement.textContent = username;
            if (window.currentAccessToken && window.currentTitleId && window.TitleUI && typeof window.TitleUI.createBadge === 'function') {
                const titleBadge = window.TitleUI.createBadge(window.currentTitleId, 'title-badge--profile');
                if (titleBadge) sideUsernameElement.appendChild(titleBadge);
            }
        }

        if (sideRankElement) {
            if (window.currentAccessToken) {
                const tierColors = { Gold: '#FFE81F', Silver: '#c0c0c0', Bronze: '#cd7f32' };
                const color = tierColors[tier] || '#cd7f32';
                const elo = window.currentElo !== undefined && window.currentElo !== null ? window.currentElo : 1000;
                sideRankElement.innerHTML = `<span style="color:${color};font-weight:bold;">${tier}</span> &mdash; ${elo} ELO`;
            } else {
                sideRankElement.innerText = 'Visitor Protocol';
            }
        }

        if (window.currentAccessToken) {
            if (logoutBtn) logoutBtn.style.display = "inline-block";
            if (loginBtn) loginBtn.style.display = "none";
            if (friendsBtn) friendsBtn.style.display = "block";
            if (statisticsBtn) statisticsBtn.style.display = "block";
            if (leaderboardBtn) leaderboardBtn.style.display = "block";
            if (achievementsBtn) achievementsBtn.style.display = "block";
        } else {
            if (logoutBtn) logoutBtn.style.display = "none";
            if (loginBtn) loginBtn.style.display = "inline-block";
            if (friendsBtn) friendsBtn.style.display = "none";
            if (statisticsBtn) statisticsBtn.style.display = "none";
            if (leaderboardBtn) leaderboardBtn.style.display = "none";
            if (achievementsBtn) achievementsBtn.style.display = "none";
        }

        if (window.AchievementsUI && typeof window.AchievementsUI.render === 'function') {
            window.AchievementsUI.render();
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

window.Auth = Auth;
