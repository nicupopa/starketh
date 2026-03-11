//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");

// Select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen')
};

const chatElements = {
    popup: document.getElementById('chat-popup'),
    messages: document.getElementById('chat-messages'),
    form: document.getElementById('chat-form'),
    input: document.getElementById('chat-input'),
    openBtn: document.getElementById('btn-chat'),
    closeBtn: document.getElementById('btn-close-chat')
};

let chatListenersReady = false;

// Navigation Logic
function showScreen(name) {
    Object.values(screens).forEach(screen => {
        if (screen) screen.classList.add('hidden');
    });

    if (screens[name]) {
        screens[name].classList.remove('hidden');
    }
}

function normalizeChatPayload(payload) {
    if (!payload) return null;
    if (typeof payload === 'string') {
        return {
            userName: 'Unknown',
            message: payload,
            createdAt: new Date()
        };
    }
    return {
        userName: payload.userName || payload.username || payload.user || 'Unknown',
        message: payload.message || payload.text || '',
        createdAt: payload.createdAt || payload.timestamp || new Date()
    };
}

function formatChatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderChatMessage(raw) {
    const msg = normalizeChatPayload(raw);
    if (!msg || !msg.message) return;

    if (!chatElements.messages) return;

    const messageNode = document.createElement('div');
    messageNode.className = 'chat-message';

    if (msg.userName === 'System') {
        messageNode.classList.add('system');
    } else if (msg.userName === window.currentUser) {
        messageNode.classList.add('mine');
    }

    const authorEl = document.createElement('span');
    authorEl.className = 'chat-author';
    authorEl.textContent = msg.userName;

    const textEl = document.createElement('span');
    textEl.className = 'chat-text';
    textEl.textContent = msg.message;

    const timeEl = document.createElement('span');
    timeEl.className = 'chat-time';
    timeEl.textContent = formatChatTime(msg.createdAt);

    messageNode.appendChild(authorEl);
    messageNode.appendChild(textEl);
    messageNode.appendChild(timeEl);

    chatElements.messages.appendChild(messageNode);
    chatElements.messages.scrollTop = chatElements.messages.scrollHeight;
}

function renderChatHistory(rawHistory) {
    if (!chatElements.messages) return;
    const history = Array.isArray(rawHistory) ? rawHistory : [];
    chatElements.messages.innerHTML = '';
    history
        .slice()
        .reverse()
        .forEach(renderChatMessage);
}

function ensureChatListeners() {
    if (chatListenersReady) return;
    chatListenersReady = true;

    SocketClient.connectGlobalChat();

    SocketClient.onConnectGlobalToChat((history) => {
        renderChatHistory(history);
    });

    SocketClient.onNewGlobalChat((newMessage) => {
        renderChatMessage(newMessage);
    });
}

function openChatPopup() {
    if (!chatElements.popup) return;
    chatElements.popup.classList.remove('hidden');
    ensureChatListeners();

    if (chatElements.input) {
        chatElements.input.focus();
    }

    if (chatElements.messages && chatElements.messages.children.length === 0) {
        renderChatMessage({
            userName: 'System',
            message: 'Connexion chat en cours...'
        });
    }
}

function closeChatPopup() {
    if (!chatElements.popup) return;
    console.log("close pop up ");
    chatElements.popup.classList.add('hidden');
}

function handleChatSubmit(event) {
    event.preventDefault();
    if (!chatElements.input || !chatElements.form) return;

    const message = chatElements.input.value.trim();
    if (!message) return;

    if (!window.currentAccessToken) {
        renderChatMessage({ userName: 'System', message: 'Connecte-toi pour envoyer un message.' });
        chatElements.input.value = '';
        return;
    }

    try {
        SocketClient.newGlobalChat(window.currentUser || 'Guest', message);
        chatElements.input.value = '';
    } catch (err) {
        renderChatMessage({ userName: 'System', message: 'Le chat n’est pas disponible pour le moment.' });
        console.error('CHAT ERROR:', err);
    }
}

if (chatElements.openBtn) {
    chatElements.openBtn.addEventListener('click', openChatPopup);
}

if (chatElements.closeBtn) {
    chatElements.closeBtn.addEventListener('click', closeChatPopup);
}

if (chatElements.form) {
    chatElements.form.addEventListener('submit', handleChatSubmit);
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && chatElements.popup && !chatElements.popup.classList.contains('hidden')) {
        closeChatPopup();
    }
});

function addListener(id, action) {
    const element = document.getElementById(id);
    if (element) {
        element.addEventListener('click', action);
    } else {
        console.error(`ERROR: Button with ID '${id}' not found!`);
    }
}

// Main menu buttons

addListener('btn-local', async () => {
    console.log("Local Game Clicked");
    closeChatPopup();
    const gameState = await API.send('createGame');
    if (gameState ) {
        GameRenderer.render(gameState);
        showScreen('game');
    }
});

// addListener('btn-friends', () => {
//     showScreen('friends');
// });

addListener('btn-settings', () => {
    alert("Settings menu opening...");
});

// Burger menu
addListener('btn-burger-menu', () => {
    alert("Menu options!");
});

addListener('btn-online',() => {
    closeChatPopup();
    console.log("click online button");
    Auth.playOnline();

        SocketClient.onPlayerDisconnect((result) =>{
        GameRenderer.render(result);
    } );

    SocketClient.onMoveDone(({result}) => 
    {

        GameRenderer.render(result);
    });
    SocketClient.onEndTurn((result)=>
    {
        GameRenderer.render(result);
    })
    SocketClient.onUndoDone((result) => 
    {
        GameRenderer.render(result);
    })
})

addListener('btn-cancel-queue', () => {
    SocketClient.cancelMatch();
    showScreen('menu');
});


let currentRoomId = null;

window.addEventListener("roomIdChanged", (e) => {
    console.log("recu un nouveau rid", e.detail.rId);
  currentRoomId = e.detail.rId;
});

// Game buttons
// Quit Button
addListener('btn-quit', () => {
    console.log("Quit clicked - opening modal");
    const modal = document.getElementById('modal-quit');
    if(modal) {
        modal.classList.remove('hidden');
    } else {
        console.error("ERROR: modal-quit not found in HTML");
    }
});


// Modal buttons
addListener('btn-confirm-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
    console.log("current r id ",currentRoomId);
    if(currentRoomId){
    SocketClient.quitOnlineMatch(currentRoomId);
    }
    showScreen('menu');


});

addListener('btn-cancel-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
});
