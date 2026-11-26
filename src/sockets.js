import { Server } from "socket.io";

/**
 * Attaches Socket.IO and sends a readiness event to public clients on connect.
 * @param {import("node:http").Server} server - The HTTP server shared with Express.
 */
export function wireSockets(server) {
  const io = new Server(server, { transports: ["websocket"] });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    socket.emit("server:ready", "Connected to the Racetrack server");
  });
}

/**
 * Registers a staff namespace and checks its access key during the handshake.
 * Incorrect keys are rejected after 500 ms.
 * @param {import("socket.io").Server} io - The Socket.IO server.
 * @param {string} endpoint - The path of the staff namespace.
 * @param {string} keyName - The name of the environment variable holding the staff key.
 * @returns {import("socket.io").Namespace} The protected namespace for staff handlers.
 */
function registerStaffConnection(io, endpoint, keyName) {
  const namespace = io.of(endpoint);

  namespace.use((socket, next) => {
    const key = socket.handshake.auth?.key;

    if (typeof key === "string" && key === process.env[keyName]) {
      next();
      return;
    }

    setTimeout(() => {
      next(new Error("Incorrect access key. Try again."));
    }, 500);
  });

  return namespace;
}
