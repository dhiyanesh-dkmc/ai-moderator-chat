const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { run, get, all } = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for prototype; restrict in prod
        methods: ["GET", "POST"]
    }
});

// Basic endpoint
app.get('/', (req, res) => {
    res.send('AI Moderator Chat Server is running');
});

// Socket.io Logic
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Initialize Chat Handlers
    require('./chatHandlers')(io, socket);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
