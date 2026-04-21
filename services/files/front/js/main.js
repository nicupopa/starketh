console.log("Main.js loaded");

function bootStarkethApp() {
    if (window.Auth && typeof window.Auth.init === 'function') {
        window.Auth.init();
    } else {
        console.error('Auth module is not available during boot.');
    }
}

window.addEventListener('load', bootStarkethApp);
