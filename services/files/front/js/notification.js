
SocketClient.connectNotification(window.currentUser);

let notif = {};
function waitingNotificationFrom(username){
    return notif[username];
};

const profilePic = document.getElementById('user-profile-pic');

function showNotifDot() {
    if (profilePic) profilePic.classList.add('has-notification');
}

function hideNotifDot() {
    if (profilePic) profilePic.classList.remove('has-notification');
}

SocketClient.onConnectToNotification((notifications) => {
    console.log("Received notification history: ", notifications);
    const hasUnread = notifications.some(notif => !notif.read);
    notifications.forEach(notification => {
        if (!notif[notification.from]) {
            notif[notification.from] = notification;
        }
    });
    if (hasUnread) {
        showNotifDot();
    } else {
        hideNotifDot();
    }
});



SocketClient.onNewNotification((notification) => {
    console.log("Received new notification: ", notification);
    showNotifDot();
});

function readNotificationFrom(username){
    if(notif[username]){
        delete notif[username];
    }
    if(Object.keys(notif).length === 0){
        hideNotifDot();
    }
}


window.NotificationFunction = {waitingNotificationFrom,readNotificationFrom};

