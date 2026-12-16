import { Server } from "socket.io";

import { staffInterfaces } from "./interfaces.js";
import { log } from "./logger.js";
import { registerFrontDeskHandlers } from "./handlers/front-desk.js";
import { registerRaceControlHandlers } from "./handlers/race-control.js";
import { registerLapTrackerHandlers } from "./handlers/lap-tracker.js";
import {
  getFrontDeskSessions,
  getPublicState,
  getState,
  saveState,
} from "./state.js";
import {
  isAuthRateLimited,
  recordFailedAuth,
  getAuthRetryAfter,
  clearAuthAttempts,
} from "./rate-limit.js";

const AUTH_FAILURE_DELAY_MS = 500;
let io;

/**
 * Attaches Socket.IO with a public connection and protected staff namespaces.
 * @param {import("node:http").Server} server - The HTTP server shared with Express.
 */
export function wireSockets(server) {
  io = new Server(server, { transports: ["websocket"] });

  io.on("connection", (socket) => {
    log("Guest connected:", socket.id);
    socket.emit("race:state", getPublicState());
  });

  for (const { endpoint, keyName } of staffInterfaces) {
    registerStaffConnection(endpoint, keyName);
  }
}

/**
 * Registers a staff namespace and checks its access key during the handshake.
 * Incorrect keys and requests during a cooldown are both rejected after 500 ms.
 * @param {string} endpoint - The path of the staff namespace.
 * @param {string} keyName - The name of the environment variable holding the staff key.
 */
function registerStaffConnection(endpoint, keyName) {
  const namespace = io.of(endpoint);

  namespace.use((socket, next) => {
    const ip = socket.handshake.address;
    const key = socket.handshake.auth?.key;

    if (isAuthRateLimited(ip, endpoint)) {
      const retryAt = Date.now() + getAuthRetryAfter(ip, endpoint);
      setTimeout(() => {
        const error = new Error("Too many authentication attempts.");
        error.data = { retryAfterMs: Math.max(0, retryAt - Date.now()) };
        next(error);
      }, AUTH_FAILURE_DELAY_MS);
      return;
    }

    if (typeof key === "string" && key === process.env[keyName]) {
      clearAuthAttempts(ip, endpoint);
      next();
      return;
    }
    recordFailedAuth(ip, endpoint);

    setTimeout(() => {
      next(new Error("Incorrect access key. Try again."));
    }, AUTH_FAILURE_DELAY_MS);
  });

  namespace.on("connection", (socket) => {
    log(`Staff authorized (${endpoint}):`, socket.id);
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

export function syncFrontDesk() {
  saveState();
  io.of("/front-desk").emit("sessions:upcoming", getFrontDeskSessions());
}

/**
 * Broadcasts the latest race state and published roster to active screens.
 * @param {{ queueChanged?: boolean }} [options]
 */
export function syncScreens({ queueChanged = false } = {}) {
  if (queueChanged) {
    syncFrontDesk();
  } else {
    saveState();
  }
  const currentState = getState();
  io.of("/race-control").emit("race:state", currentState);
  io.of("/lap-line-tracker").emit("race:state", currentState);
  io.emit("race:state", getPublicState(currentState));
}
