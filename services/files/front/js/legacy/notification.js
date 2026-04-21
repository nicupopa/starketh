
SocketClient.connectNotification(window.currentUser);

let notif = {};
let friendNotifd = {};
function waitingNotificationFrom(username){
    return notif[username];
};

function isComputeMoveNotification(notification) {
    return notification && notification.service === "computeEngine" && typeof notification.message === "string" && notification.message.length > 0;
}

function ensureGameMoveErrorBanner() {
    let banner = document.getElementById('game-move-error-banner');
    if (banner) return banner;

    const board = document.getElementById('board-container');
    if (!board || !board.parentNode) return null;

    banner = document.createElement('div');
    banner.id = 'game-move-error-banner';
    banner.className = 'game-move-error-banner hidden';
    board.parentNode.appendChild(banner);
    return banner;
}

let gameMoveErrorTimeout = null;

function showGameMoveError(message) {
    const gameWindow = document.getElementById('game-window');
    if (!gameWindow || gameWindow.classList.contains('hidden')) {
        return;
    }

    const banner = ensureGameMoveErrorBanner();
    if (!banner) return;

    banner.textContent = message;

    const turnIndicator = document.getElementById('player-turn');
    const emoteTray = document.getElementById('emote-tray');
    const turnRect = turnIndicator ? turnIndicator.getBoundingClientRect() : null;
    const trayRect = emoteTray && !emoteTray.classList.contains('hidden')
        ? emoteTray.getBoundingClientRect()
        : null;
    let alertTop = 118;

    if (turnRect && trayRect && trayRect.top > turnRect.bottom) {
        const estimatedBannerHeight = banner.offsetHeight || 42;
        const availableGap = trayRect.top - turnRect.bottom;
        alertTop = turnRect.bottom + Math.max(10, (availableGap - estimatedBannerHeight) / 2);
    } else if (turnRect) {
        alertTop = turnRect.bottom + 16;
    }

    banner.style.setProperty('--game-alert-top', `${Math.round(alertTop)}px`);
    banner.classList.remove('alert-bounce');
    banner.classList.remove('hidden');
    void banner.offsetWidth;
    banner.classList.add('alert-bounce');

    if (gameMoveErrorTimeout) {
        clearTimeout(gameMoveErrorTimeout);
    }

    gameMoveErrorTimeout = setTimeout(() => {
        banner.classList.add('hidden');
    }, 5000);
}

const profilePic = document.getElementById('user-profile-pic');

function showNotifDot() {
    if (profilePic) profilePic.classList.add('has-notification');
}

function hideNotifDot() {
    if (profilePic) profilePic.classList.remove('has-notification');
}

function showNotifDotFriend() {
    const friendIcon = document.getElementById('btn-open-friends');
    if (friendIcon) friendIcon.classList.add('has-notification');
}

function hideNotifDotFriend() {
    const friendIcon = document.getElementById('btn-open-friends');
    if (friendIcon) friendIcon.classList.remove('has-notification');
}


SocketClient.onConnectToNotification((notifications) => {
    console.log("Received notification history: ", notifications);
    const hasUnread = notifications.some(notif => !notif.read);
    notifications.forEach(notification => {
        if (!notif[notification.from]) {
            notif[notification.from] = notification;
        }
        if(notification.service === "chat"){
            friendNotifd[notification.from] = notification;
        }
    });
    if (hasUnread) {
        showNotifDot();
        if(friendNotificationFrom()){
            console.log("There are unread friend notifications, showing friend notif dot", friendNotifd);
            showNotifDotFriend();
        }
    } else {
        hideNotifDot();
        hideNotifDotFriend();
    }
});



SocketClient.onNewNotification((notification) => {
    console.log("Received new notification: ", notification);
    showNotifDot();
    if(notification.service === "chat"){
        showNotifDotFriend();
    }
    if (isComputeMoveNotification(notification)) {
        if (typeof GameRenderer !== 'undefined' && typeof GameRenderer.clearSelectionState === 'function') {
            GameRenderer.clearSelectionState();
        }
        showGameMoveError(notification.message);
    }
});

function friendNotificationFrom(){
    return Object.keys(friendNotifd).length > 0;
}


function readNotificationFrom(username){

    if(notif[username]){
        SocketClient.readNotification(notif[username] ? notif[username].id : undefined);
        
        delete notif[username];
    }
    if(friendNotifd[username]){
        delete friendNotifd[username];
    }
    if(Object.keys(notif).length === 0){
        hideNotifDot();
    }
    if(Object.keys(friendNotifd).length === 0){
        hideNotifDotFriend();
    }
}


window.NotificationFunction = {waitingNotificationFrom,readNotificationFrom,showGameMoveError};
