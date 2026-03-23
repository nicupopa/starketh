const { MongoClient } = require("mongodb");

let socketService = {};
let clientSocket = {};
const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';
let notificationNumber = 0;

async function init(io) {
    await client.connect();
    notificationCollection = client.db(dbName).collection('notification');
    io.on('connection', (socket) => {
        socket.on("serviceConnectToNotification", (serviceName) => {
            console.log(`Service ${serviceName} connected to notification service`);
            socketService[socket] = serviceName;
        });

        socket.on("clientConnection", (username) => {
            if(!clientSocket[socket]){
                clientSocket[socket] = username;
            }
            const notif = notificationCollection.find({toUser:username}).toArray();
            // in future added preference of the user for the notif ex: if he don't want notif chat 
            if(notif.length > 0)socket.emit("notificationHistory", notif);
        })

        socket.on("newNotification",(fromUser ,toUser) => {
            uniqueId = clientSocket[socket] + notificationNumber;
            //don't need the detail of the notif only the type 

            const notification = {id: uniqueId,from : fromUser,toUser:toUser,service: socketService[socket] ,createdAt:new Date()};
            for(const s in clientSocket){
                if(clientSocket[s] === toUser){
                    s.emit("newNotification",notification);
                    return;
                }
            }
            //if there would say the user is offline and we store the notification  
            notificationCollection.insertOne(notification);
            // need mutex on it cause maybe multiple notification in the same time 
            notificationNumber++;
        })

        socket.on("readNotification",(notification) => {
            notificationCollection.deleteOne({id:notification.id});
            notificationNumber--;
        });
    });
}

module.exports = { init };
