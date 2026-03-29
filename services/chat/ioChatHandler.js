const { MongoClient } = require("mongodb");
const { io: ioClient } = require('socket.io-client');


const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';

let usersCollection;
let privateMessageCollection;



async function init(io){
    //we connect us to the global chat db
    let notificationSocket = ioClient(process.env.NOTIFICATION_URL || 'http://notification:8007', {
        reconnection : true,
        reconnectionAttempts : 5,
        reconnectionDelay : 2000
    });
    notificationSocket.on("connect", () => {
        console.log(`chat connected to notification service with socket ${notificationSocket.id}`);
        notificationSocket.emit("serviceConnectToNotification", "chat");
    });
    notificationSocket.on("connect_error", (err) => {
        console.error("chat could not connect to notification service:", err.message);
    });
    await client.connect();
    console.log('chat Service connected to MongoDB');
    const db = client.db(dbName);
    usersCollection = db.collection('globalChat');
    privateMessageCollection = db.collection('privateChat')
    let clientConnectToGlobalChat = []
    const clientConnectToPrivateChat = {};
    const clientConnectToNotification = {};
    io.on('connection',  (socket) => {


        socket.on('connectTochat',async() => {
            //createAt -1 get all the message from the most recent 
            const last300 = await usersCollection.find({}).sort({createdAt: -1}).limit(300).toArray();
            console.log("client connected to chat, sending last 300 messages");
            clientConnectToGlobalChat.push(socket);
            console.log("send the message")
            socket.emit("chatHistory", last300);
        });
        socket.on('NewGlobalMessage',async (userName,mess) =>
            {
               const message = {userName:userName,message:mess,createdAt:new Date()} ;
               await usersCollection.insertOne(message);
               for(const s of clientConnectToGlobalChat){
                    s.emit("newGlobalChat",message);
               }
        })

        socket.on('disconnect',() => {
            clientConnectToGlobalChat = clientConnectToGlobalChat.filter(so => so!= socket);
        })
    

        socket.on('connectToChatWithFriend',async (username,usernameSendTo) => {
            const chatId = [username,usernameSendTo].sort().join(':');
            const messageHistory = await privateMessageCollection.find(
                { chatId },
                { projection: { _id: 0, from: 1, createdAt: 1, message: 1 } }
            ).sort({createdAt: -1}).limit(300).toArray();
            const messages = messageHistory.map(({ from, createdAt, message }) => ({
                author: from,
                text: message,
                timestamp: createdAt
            }));
            clientConnectToPrivateChat[username] = socket ;
            socket.emit('privateMessage',messages);
        })

        socket.on('newPrivateMessage', async (username,userSendTo,mess)=>{
            const chatId = [username,userSendTo].sort().join(':');
            const message = {chatId: chatId, from: username,to: userSendTo,createdAt : new Date(), message:mess};
            await privateMessageCollection.insertOne(message);
            const userSendToSocket = clientConnectToPrivateChat[userSendTo]
            const privateMessage = {
                author: message.from,
                text: message.message,
                timestamp: message.createdAt
            };
            //if the other personne is connect we send it else idk for the moment but notification in the future for sure
            if(userSendToSocket){
                console.log(`User ${userSendTo} is connected, sending private message`);
                userSendToSocket.emit('newPrivateMessage',privateMessage);
            }else{
                console.log(`User ${userSendTo} is not connected, sending notification`);
                notificationSocket.emit("newNotification", username, userSendTo);
            }
        });

        socket.on('disconnectFromFriendChat',(username) => {
            delete clientConnectToPrivateChat[username];
        })
    });
}

module.exports = {init};
