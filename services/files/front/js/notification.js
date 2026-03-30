
SocketClient.connectNotification(window.currentUser);

let notif = {};
let friendNotifd = {};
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
});

function friendNotificationFrom(){
    return Object.keys(friendNotifd).length > 0;
}


function readNotificationFrom(username){

    if(notif[username]){
        SocketClient.readNotification(notif[username]?.id);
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
    console.log("Marking notification from ",username," as read",notif[username]);
}


window.NotificationFunction = {waitingNotificationFrom,readNotificationFrom};

