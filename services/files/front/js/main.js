//const { readUsedSize } = require("chart.js/helpers");

console.log("Main.js loaded");

// Select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window'),
    waiting: document.getElementById('waiting-screen')
};

// Navigation Logic
function showScreen(name) {
    Object.values(screens).forEach(screen => {
        if (screen) screen.classList.add('hidden');
    });

    if (screens[name]) {
        screens[name].classList.remove('hidden');
    }
}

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

// --- Side Menu Logic ---
addListener('btn-burger-menu', () => {
    document.getElementById('side-menu').classList.add('open');
});

addListener('btn-close-side-menu', () => {
    document.getElementById('side-menu').classList.remove('open');
});

// --- Friends Panel Logic ---
addListener('btn-open-friends', () => {
    document.getElementById('friends-panel').classList.add('open');
    // Optional: close the main menu when opening friends
    document.getElementById('side-menu').classList.remove('open'); 
});

addListener('btn-close-friends-panel', () => {
    document.getElementById('friends-panel').classList.remove('open');
});

// --- Add Friend Search Toggle ---
addListener('btn-toggle-search', () => {
    const searchContainer = document.getElementById('friend-search-container');
    searchContainer.classList.toggle('hidden');
});

// Mock button click for the search (we will hook this to sockets later!)
addListener('btn-submit-search', () => {
    const searchInput = document.getElementById('input-friend-search').value;
    if(searchInput.trim() !== "") {
        console.log("Searching for friend:", searchInput);
        // TODO: Emit socket event here!
    }
});

addListener('btn-online',() => {
    console.log("click online button");
    Auth.playOnline();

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
    showScreen('menu');
});

addListener('btn-cancel-quit', () => {
    document.getElementById('modal-quit').classList.add('hidden');
});
