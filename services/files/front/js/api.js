const API = {
    // asks the server to create a new game
    createGame: async function() {
        try {
            const response = await fetch('/api/game/createGame');
            return await response.json();
        } catch (error) {
            console.error("Failed to create game:", error);
            return null;
        }
    }
};