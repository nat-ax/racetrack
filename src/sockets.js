import { Server } from "socket.io";

import { enabledStaffInterfaces } from "./interfaces.js";
import { registerFrontDeskHandlers } from "./front-desk.js";

const lapStateByCar = new Map([
  [1, { driverName: "Nati", crossings: [], currentLap: 0, fastestLapMs: null }],
  [
    2,
    { driverName: "Fatih", crossings: [], currentLap: 0, fastestLapMs: null },
  ],
]);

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
    socket.emit("laps:results", getLapResults());
  });

  for (const { endpoint, keyName } of enabledStaffInterfaces) {
    const namespace = registerStaffConnection(io, endpoint, keyName);

    if (endpoint === "/lap-line-tracker") {
      namespace.on("connection", (socket) => {
        socket.on("laps:crossing", (carNumber, acknowledge) => {
          const car = lapStateByCar.get(carNumber);
          if (car === undefined) {
            return;
          }

          const crossedAt = Date.now();
          const previousCrossingAt = car.crossings.at(-1);
          car.crossings.push(crossedAt);
          car.currentLap = car.crossings.length;

          let lapTimeMs = null;

          if (previousCrossingAt !== undefined) {
            lapTimeMs = crossedAt - previousCrossingAt;

            if (car.fastestLapMs === null || lapTimeMs < car.fastestLapMs) {
              car.fastestLapMs = lapTimeMs;
            }
          }

          console.log(`Car ${carNumber}:`, {
            currentLap: car.currentLap,
            lapTimeMs,
            fastestLapMs: car.fastestLapMs,
          });
          io.emit("laps:results", getLapResults());
          acknowledge?.({
            carNumber,
            currentLap: car.currentLap,
            fastestLapMs: car.fastestLapMs,
          });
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

  switch (namespace.name) {
    case "/front-desk":
      registerFrontDeskHandlers(namespace);
      break;
  }

  return namespace;
}

function getLapResults() {
  return Array.from(lapStateByCar, ([carNumber, car]) => ({
    carNumber,
    driverName: car.driverName,
    currentLap: car.currentLap,
    fastestLapMs: car.fastestLapMs,
  }));
}
