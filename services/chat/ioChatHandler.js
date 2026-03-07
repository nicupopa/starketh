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
    const clientConnectToGlobalChat = []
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
    });
}

module.exports = {init};