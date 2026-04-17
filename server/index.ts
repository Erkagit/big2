import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { registerThirteenHandlers } from "./socket/thirteen/registerThirteenHandlers";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  registerThirteenHandlers(io, socket);
});

const PORT = process.env.SOCKET_PORT || 3001;
httpServer.listen(PORT, () => console.log(`Socket server running on port ${PORT}`));
