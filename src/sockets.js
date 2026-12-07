import { Server } from "socket.io";

import { enabledStaffInterfaces } from "./interfaces.js";
import { registerFrontDeskHandlers } from "./handlers/front-desk.js";
import { registerRaceControlHandlers } from "./handlers/race-control.js";
import { registerLapTrackerHandlers } from "./handlers/lap-tracker.js";
import { getPublicState, getState, saveState } from "./state.js";

let io;

/**
 * Attaches Socket.IO with a public connection and protected staff namespaces.
 * @param {import("node:http").Server} server - The HTTP server shared with Express.
 */
export function wireSockets(server) {
  io = new Server(server, { transports: ["websocket"] });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    socket.emit("server:ready", "Connected to the Racetrack server"); // TODO: remove with index.html
    socket.emit("race:state", getPublicState());
  });

  for (const { endpoint, keyName } of enabledStaffInterfaces) {
    registerStaffConnection(endpoint, keyName);
  }
}

/**
 * Registers a staff namespace and checks its access key during the handshake.
 * Incorrect keys are rejected after 500 ms.
 * @param {string} endpoint - The path of the staff namespace.
 * @param {string} keyName - The name of the environment variable holding the staff key.
 */
function registerStaffConnection(endpoint, keyName) {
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

  switch (namespace.name) {
    case "/front-desk":
      registerFrontDeskHandlers(namespace);
      break;
    case "/race-control":
      registerRaceControlHandlers(namespace);
      break;
    case "/lap-line-tracker":
      registerLapTrackerHandlers(namespace);
      break;
  }
}

/**
 * Broadcasts the latest race and session state to active screens.
 * @param {{ queueChanged?: boolean }} [options]
 */
export function syncScreens({ queueChanged = false } = {}) {
  saveState();
  const currentState = getState();
  if (queueChanged) {
    io.of("/front-desk").emit(
      "sessions:upcoming",
      currentState.upcomingSessions,
    );
  }
  io.of("/race-control").emit("race:state", currentState);
  io.of("/lap-line-tracker").emit("race:state", currentState);
  io.emit("race:state", getPublicState(currentState));
}
