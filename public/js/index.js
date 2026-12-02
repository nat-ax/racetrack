const socket = io({ transports: ["websocket"] });

socket.on("server:ready", (message) => {
  console.log(message);
});
