import { Server } from "socket.io";

import { enabledStaffInterfaces } from "./interfaces.js";

//example data
let upcomingSessions = [
  {
    id: 1,
    name: "Race 1",
    drivers: [
      { name: "Nati", carNumber: 1 },
      { name: "Fatih", carNumber: 2 },
    ],
  },
  {
    id: 2,
    name: "Race 2",
    drivers: [{ name: "Wei", carNumber: 3 }],
  },
];
let nextSessionNumber = 3;

/**
 * Attaches Socket.IO with a public connection and protected staff namespaces.
 * @param {import("node:http").Server} server - The HTTP server shared with Express.
 * @returns {import("socket.io").Server} The attached Socket.IO server.
 */
export function wireSockets(server) {
  const io = new Server(server, { transports: ["websocket"] });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    socket.emit("server:ready", "Connected to the Racetrack server");
  });

  for (const { endpoint, keyName } of enabledStaffInterfaces) {
    const namespace = registerStaffConnection(io, endpoint, keyName);

    if (endpoint === "/front-desk") {
      namespace.on("connection", (socket) => {
        socket.emit("sessions:upcoming", upcomingSessions);
        socket.on("sessions:create", () => {
          upcomingSessions.push({
            id: nextSessionNumber,
            name: `Race ${nextSessionNumber}`,
            drivers: [],
          });

          nextSessionNumber += 1;

          namespace.emit("sessions:upcoming", upcomingSessions);
        });
        socket.on("sessions:remove", (sessionId) => {
          const index = upcomingSessions.findIndex(
            (session) => session.id === sessionId,
          );
          if (index === -1) {
            return;
          }
          upcomingSessions.splice(index, 1);
          namespace.emit("sessions:upcoming", upcomingSessions);
        });
      });
    }
  }

  return io;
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

  namespace.on("connection", (socket) => {
    console.log(`Staff connected (${endpoint}):`, socket.id);
  });

  return namespace;
}
