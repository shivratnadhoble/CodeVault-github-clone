const http = require("http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const { createApp } = require("./app");

async function startServer() {
    const port = process.env.PORT || 3000;

    if (!process.env.MONGODB_URI) {
        console.error("MONGODB_URI is missing in environment");
        process.exit(1);
    }
    if (!process.env.JWT_SECRET_KEY) {
        console.error("JWT_SECRET_KEY is missing in environment");
        process.exit(1);
    }

    const { app, corsOptions } = createApp();

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB Connected");
    } catch (err) {
        console.error("DB Connection Failed:", err.message);
        process.exit(1);
    }

    mongoose.connection.on("error", (err) => {
        console.error("MongoDB runtime error:", err);
    });

    const httpServer = http.createServer(app);
    const io = new Server(httpServer, {
        cors: corsOptions,
        pingTimeout: 60000,
        pingInterval: 25000,
    });
    app.set("io", io);

    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) {
            return next();
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
            socket.user = decoded;
            return next();
        } catch {
            return next(new Error("Authentication error"));
        }
    });

    io.on("connection", (socket) => {
        socket.on("joinRoom", (room) => {
            if (typeof room === "string" && /^[a-zA-Z0-9:_-]{1,64}$/.test(room)) {
                socket.join(room);
            }
        });
    });

    httpServer.listen(port, () => {
        console.log(`Server running on PORT ${port}`);
    });

    return httpServer;
}

if (require.main === module) {
    startServer();
}

module.exports = { startServer };
