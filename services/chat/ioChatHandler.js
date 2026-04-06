const { MongoClient } = require("mongodb");
const { io: ioClient } = require('socket.io-client');
const http = require('http');


const url = process.env.MONGO_URL || 'mongodb://mongo:27017';
const client = new MongoClient(url);
const dbName = 'starketh';
const AUTH_URL = process.env.AUTH_URL || 'http://authentification:8003';

let usersCollection;
let privateMessageCollection;

function unlockAchievement(username, achievementId) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({ username, achievementId });
        const options = {
            hostname: AUTH_URL.replace('http://', '').split(':')[0],
            port: AUTH_URL.split(':')[2] || 8003,
            path: '/internal/unlock-achievement',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => { data += chunk; });
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    if (res.statusCode >= 400) {
                        return reject(new Error(parsed.error || 'Auth service error'));
                    }
                    resolve(parsed);
                } catch (err) {
                    reject(new Error('Invalid JSON from auth service'));
                }
            });
        });

        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

function fetchPublicTitle(username) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: AUTH_URL.replace('http://', '').split(':')[0],
            port: AUTH_URL.split(':')[2] || 8003,
            path: `/internal/public-title?username=${encodeURIComponent(username)}`,
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => { data += chunk; });
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    if (res.statusCode >= 400) {
                        return reject(new Error(parsed.error || 'Auth service error'));
                    }
                    resolve(parsed);
                } catch (err) {
                    reject(new Error('Invalid JSON from auth service'));
                }
            });
        });

        req.on('error', reject);
        req.end();
    });
}

async function getEquippedTitleId(username) {
    if (!username) return null;

    try {
        const result = await fetchPublicTitle(username);
        return result.equippedTitleId || null;
    } catch (err) {
        console.error(`[CHAT] Failed to fetch equipped title for ${username}:`, err.message);
        return null;
    }
}

async function attachEquippedTitles(messages, getUsername) {
    const titleCache = new Map();

    return Promise.all(messages.map(async (message) => {
        const username = getUsername(message);
        const storedTitleId = message.equippedTitleId || null;
        if (!username) return { ...message, equippedTitleId: storedTitleId };

        if (!titleCache.has(username)) {
            titleCache.set(username, getEquippedTitleId(username));
        }

        return {
            ...message,
            equippedTitleId: await titleCache.get(username) || storedTitleId
        };
    }));
}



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
            const titledHistory = await attachEquippedTitles(last300, (message) => message.userName || message.username || message.author);
            console.log("client connected to chat, sending last 300 messages");
            clientConnectToGlobalChat.push(socket);
            console.log("send the message")
            socket.emit("chatHistory", titledHistory);
        });
        socket.on('NewGlobalMessage',async (userName,mess) =>
            {
               const equippedTitleId = await getEquippedTitleId(userName);
               const message = {userName:userName,message:mess,createdAt:new Date(),equippedTitleId} ;
               await usersCollection.insertOne(message);
               for(const s of clientConnectToGlobalChat){
                    s.emit("newGlobalChat",message);
               }

               try {
                    await unlockAchievement(userName, 'holo_net_broadcaster');
               } catch (err) {
                    console.error('[CHAT] Failed to unlock holo_net_broadcaster:', err.message);
               }
        })

        socket.on('disconnect',() => {
            clientConnectToGlobalChat = clientConnectToGlobalChat.filter(so => so!= socket);
        })
    

        socket.on('connectToChatWithFriend',async (username,usernameSendTo) => {
            const chatId = [username,usernameSendTo].sort().join(':');
            const messageHistory = await privateMessageCollection.find(
                { chatId },
                { projection: { _id: 0, from: 1, createdAt: 1, message: 1, equippedTitleId: 1 } }
            ).sort({createdAt: -1}).limit(300).toArray();
            const titledHistory = await attachEquippedTitles(messageHistory, (message) => message.from);
            const messages = titledHistory.map(({ from, createdAt, message, equippedTitleId }) => ({
                author: from,
                text: message,
                timestamp: createdAt,
                equippedTitleId: equippedTitleId || null
            }));
            clientConnectToPrivateChat[username] = socket ;
            socket.emit('privateMessage',messages);
        })

        socket.on('newPrivateMessage', async (username,userSendTo,mess)=>{
            const chatId = [username,userSendTo].sort().join(':');
            const equippedTitleId = await getEquippedTitleId(username);
            const message = {chatId: chatId, from: username,to: userSendTo,createdAt : new Date(), message:mess,equippedTitleId};
            await privateMessageCollection.insertOne(message);
            const userSendToSocket = clientConnectToPrivateChat[userSendTo]
            const privateMessage = {
                author: message.from,
                text: message.message,
                timestamp: message.createdAt,
                equippedTitleId: message.equippedTitleId || null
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
