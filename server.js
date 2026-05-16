const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();

app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

let waitingUser = null;

io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  socket.on("find", () => {

    if (waitingUser && waitingUser.id !== socket.id) {

      socket.partner = waitingUser;
      waitingUser.partner = socket;

      socket.emit("matched", {
        partnerId: waitingUser.id
      });

      waitingUser.emit("matched", {
        partnerId: socket.id
      });

      waitingUser = null;

    } else {

      waitingUser = socket;

      socket.emit("waiting");

    }

  });

  socket.on("offer", (data) => {
    if (socket.partner) {
      socket.partner.emit("offer", data);
    }
  });

  socket.on("answer", (data) => {
    if (socket.partner) {
      socket.partner.emit("answer", data);
    }
  });

  socket.on("ice-candidate", (data) => {
    if (socket.partner) {
      socket.partner.emit("ice-candidate", data);
    }
  });

  socket.on("disconnect", () => {

    console.log("Disconnected:", socket.id);

    if (waitingUser === socket) {
      waitingUser = null;
    }

    if (socket.partner) {
      socket.partner.emit("partner-disconnected");
      socket.partner.partner = null;
    }

  });

});

app.get("/", (req, res) => {
  res.send("Backend running");
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});