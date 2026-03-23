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
    console.log("want send the connection to notif ");
    notificationSocket.emit("serviceConnectToNotification", "chat");
    console.log("send the connection to notif ");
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
            clientConnectToGlobalChat.push(socket);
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

        socket.on('newPrivateMessage',(username,userSendTo,mess)=>{
            const chatId = [username,userSendTo].sort().join(':');
            const message = {chatId: chatId, from: username,to: userSendTo,createdAt : new Date(), message:mess};
            privateMessageCollection.insertOne(message);
            const userSendToSocket = clientConnectToPrivateChat[userSendTo]
            const privateMessage = {
                author: message.from,
                text: message.message,
                timestamp: message.createdAt
            };
            //if the other personne is connect we send it else idk for the moment but notification in the future for sure
            if(userSendToSocket){
                userSendToSocket.emit('newPrivateMessage',privateMessage);
            }else{
                //dont want anything more cause the notifcation service know the socket so the type of the notif it is 
                socket.emit("privateMessageNotification",{
                    from: username,
                    to: userSendTo
                            });
                // tod notification for new private message
            }
        });

        socket.on('disconnectFromFriendChat',(username) => {
            delete clientConnectToPrivateChat[username];
        })
    });
}

module.exports = {init};
