const { MongoClient } = require("mongodb");

const socketService = new Map();
const clientSocket = new Map();
const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';
let notificationNumber = 0;
let notificationCollection;
let notificationCollectionPromise;

async function init(io) {
    notificationCollectionPromise = client.connect().then(() => {
        notificationCollection = client.db(dbName).collection('notification');
        return notificationCollection;
    });

    io.on('connection', (socket) => {
        socket.on("serviceConnectToNotification", (serviceName) => {
            console.log(`Service ${serviceName} connected to notification service`);
            socketService.set(socket.id, serviceName);
        });

        socket.on("clientConnection", async (username) => {
            if (!username) {
                return;
            }

            await notificationCollectionPromise;

            if (!clientSocket.has(socket.id)) {
                clientSocket.set(socket.id, { socket, username });
            }

            const notif = await notificationCollection.find({ toUser: username }).toArray();
            console.log(`Sending notification history to ${username}: `, notif);
            socket.emit("notificationHistory", notif);
        });

        socket.on("newNotification", async (fromUser, toUser) => {
            await notificationCollectionPromise;
            console.log(`notification service received newNotification from ${fromUser} to ${toUser}`);
            const sender = clientSocket.get(socket.id);
            const uniqueId = `${sender?.username || fromUser || "unknown"}-${notificationNumber}`;
            console.log(`Received new notification from ${fromUser} to ${toUser}, assigning ID: ${uniqueId}`);
            const notification = {
                id: uniqueId,
                from: fromUser,
                toUser: toUser,
                service: socketService.get(socket.id),
                createdAt: new Date(),
                read: false
            };

            for (const { socket: targetSocket, username } of clientSocket.values()) {
                if (username === toUser) {
                    console.log(`Sending new notification to ${toUser}: `, notification);
                    targetSocket.emit("newNotification", notification);
                    return;
                }
            }

            console.log(`User ${toUser} has no notification socket, storing notification in MongoDB`);
            await notificationCollection.insertOne(notification);
            notificationNumber++;

            
        });

        socket.on("disconnect", () => {
            socketService.delete(socket.id);
            clientSocket.delete(socket.id);
        });

        //socket.on("readNotification",(notification) => {
        //    notificationCollection.deleteOne({id:notification.id});
        //    notificationNumber--;
        //});
    });

    await notificationCollectionPromise;
}

module.exports = { init };
