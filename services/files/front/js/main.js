// select Screens
const screens = {
    menu: document.getElementById('main-menu'),
    game: document.getElementById('game-window'),
    friends: document.getElementById('friend-window')
};

// navigation Logic
function showScreen(name) {
    Object.values(screens).forEach(screen => screen.classList.add('hidden'));
    screens[name].classList.remove('hidden');
}

// event Listeners

// START BUTTON
document.getElementById('btn-start').addEventListener('click', async () => {
    console.log("Starting game...");
    
    const gameState = await API.createGame();
    
    if (gameState) {
        GameRenderer.render(gameState);
        showScreen('game');
    }
});

// FRIENDS BUTTON
document.getElementById('btn-friends').addEventListener('click', () => {
    showScreen('friends');
});

// BACK TO MENU BUTTONS
document.getElementById('btn-back-menu').addEventListener('click', () => {
    showScreen('menu');
});

document.getElementById('btn-quit').addEventListener('click', () => {
    if(confirm("Are you sure you want to quit?")) {
        showScreen('menu');
    }
});