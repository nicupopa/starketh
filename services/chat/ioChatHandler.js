const { MongoClient } = require("mongodb");


const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';

let usersCollection;



async function init(io){
    //we connect us to the global chat db
    await client.connect();
    console.log('chat Service connected to MongoDB');
    const db = client.db(dbName);
    usersCollection = db.collection('globalChat');
    privateMessageCollection = db.collection('privateChat')
    const clientConnectToGlobalChat = []
    const clientConnectToPrivateChat = {};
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
    });

    io.on('connectToChatWithFriend',async (username,usernameSendTo) => {
        const chatId = [username,usernameSendTo].sort().join(':');
        const messageHistory = await privateMessageCollection.find({chatId}).sort({createdAt: -1}).limit(300).toArray();
        clientConnectToPrivateChat[username] = socket ;
        socket.emit('privateMessage',messageHistory);
    })

    io.on('newPrivateMessage',(username,userSendTo,mess)=>{
        const chatId = [username,userSendTo].sort().join(':');
        const message = {chatId: chatId, from: username,to: userSendTo,createAt : new Date(), message:mess};
        privateMessageCollection.insertOne(message);
        const userSendToSocket = clientConnectToPrivateChat[userSendTo]
        
        //if the other personne is connect we send it else idk for the moment but notification in the future for sure
        if(userSendToSocket)
            socket.emit('newPrivateMessage',userSendToSocket);
    } )

    io.on('disconnectFromFriendChat',(username) => {
        delete clientConnectToPrivateChat[username];
    })
}

module.exports = {init};