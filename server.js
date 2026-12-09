const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const Y = require('yjs');
const ACTIONS = require('./src/Actions');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve the React build, and send index.html for every other route.
// In development there is no build folder (React runs on port 3000), so just reply 404.
const buildDir = path.join(__dirname, 'build');
const buildIndex = path.join(buildDir, 'index.html');
app.use(express.static(buildDir));
app.use((req, res) => {
    if (fs.existsSync(buildIndex)) {
        res.sendFile(buildIndex);
    } else {
        res.status(404).send('Frontend not built. In development, open http://localhost:3000 instead.');
    }
});

const userSocketMap = {};

// One shared Yjs document per room. The server keeps a copy, so a new user
// gets the latest code from the server (and the code survives everyone leaving,
// as long as the server is running).
const roomDocs = new Map();

function getRoomDoc(roomId) {
    if (!roomDocs.has(roomId)) {
        roomDocs.set(roomId, new Y.Doc());
    }
    return roomDocs.get(roomId);
}

function getAllConnectedClients(roomId) {
    return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map(
        (socketId) => ({
            socketId,
            username: userSocketMap[socketId],
        })
    );
}

io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    socket.on(ACTIONS.JOIN, ({ roomId, username }) => {
        userSocketMap[socket.id] = username;
        socket.join(roomId);
        const clients = getAllConnectedClients(roomId);

        // Tell everyone in the room (including the new user) who is connected
        io.to(roomId).emit(ACTIONS.JOINED, {
            clients,
            username,
            socketId: socket.id,
        });

        // Send the new user the room's current document
        const doc = getRoomDoc(roomId);
        socket.emit(ACTIONS.YJS_SYNC, Y.encodeStateAsUpdate(doc));
    });

    // A user changed the document: apply it to the server copy and pass it on
    socket.on(ACTIONS.YJS_UPDATE, ({ roomId, update }) => {
        if (!socket.rooms.has(roomId)) return; // ignore rooms this socket hasn't joined
        try {
            Y.applyUpdate(getRoomDoc(roomId), new Uint8Array(update));
            socket.to(roomId).emit(ACTIONS.YJS_UPDATE, update);
        } catch (err) {
            console.error('Invalid Yjs update from', socket.id, err.message);
        }
    });

    // Cursor positions / names: not stored, just passed on to the rest of the room
    socket.on(ACTIONS.AWARENESS_UPDATE, ({ roomId, update }) => {
        if (!socket.rooms.has(roomId)) return;
        socket.to(roomId).emit(ACTIONS.AWARENESS_UPDATE, update);
    });

    socket.on('disconnecting', () => {
        // socket.rooms also contains the socket's own private room, so skip it
        const rooms = [...socket.rooms].filter((roomId) => roomId !== socket.id);
        rooms.forEach((roomId) => {
            socket.in(roomId).emit(ACTIONS.DISCONNECTED, {
                socketId: socket.id,
                username: userSocketMap[socket.id],
            });
        });
        delete userSocketMap[socket.id];
        // No socket.leave() needed: Socket.IO removes the socket from all rooms on disconnect
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Listening on port ${PORT}`));