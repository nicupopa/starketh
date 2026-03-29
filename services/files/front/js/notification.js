
SocketClient.connectNotification(window.currentUser);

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
