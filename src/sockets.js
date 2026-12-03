import { Server } from "socket.io";

import { registerStaffHandlers } from "./handlers.js";
import { enabledStaffInterfaces } from "./interfaces.js";
import { getLapResults } from "./lap-tracker.js";
import { getPublicState, getState, setBroadcaster } from "./race-state.js";

/**
 * Attaches Socket.IO with a public connection and protected staff namespaces.
 * @param {import("node:http").Server} server - The HTTP server shared with Express.
 */
export function wireSockets(server) {
  const io = new Server(server, { transports: ["websocket"] });

  for (const { endpoint, keyName } of enabledStaffInterfaces) {
    registerStaffConnection(io, endpoint, keyName);
  }

  io.on("connection", (socket) => {
    socket.emit("race:state", getPublicState());
    socket.emit("laps:results", getLapResults());
  });

  setBroadcaster(({ queueChanged = false } = {}) => {
    const state = getState();

    if (queueChanged) {
      io.of("/front-desk").emit("sessions:upcoming", state.upcomingSessions);
    }
    io.of("/race-control").emit("race:state", state);
    io.emit("race:state", getPublicState(state));
  });
}

/**
 * Sets up a staff namespace with its access-key check and event handlers.
 * Incorrect keys are rejected after 500 ms.
 * @param {import("socket.io").Server} io - The Socket.IO server.
 * @param {string} endpoint - The path of the staff namespace.
 * @param {string} keyName - The name of the environment variable holding the staff key.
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

  registerStaffHandlers(namespace);
}
