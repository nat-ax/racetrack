import { Server } from "socket.io";

import { enabledStaffInterfaces } from "./interfaces.js";

//example data
let upcomingSessions = [
  {
    id: 1,
    name: "Race 1",
    drivers: [
      { id: 1, name: "Nati", carNumber: 1 },
      { id: 2, name: "Fatih", carNumber: 2 },
    ],
  },
  {
    id: 2,
    name: "Race 2",
    drivers: [{ id: 3, name: "Wei", carNumber: 1 }],
  },
];
let nextSessionNumber = 3;
let nextDriverId = 4;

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

    if (endpoint === "/front-desk") {
      namespace.on("connection", (socket) => {
        const emitDriverSaveError = (request, message) => {
          socket.emit("drivers:save-error", {
            requestId: request?.requestId,
            message,
          });
        };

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
        socket.on("drivers:rename", (request) => {
          if (typeof request?.name !== "string" || request.name.trim() === "") {
            emitDriverSaveError(request, "Enter a valid driver name.");
            return;
          }
          const name = request.name.trim();
          const session = upcomingSessions.find(
            (session) => session.id === request.sessionId,
          );
          if (!session) {
            emitDriverSaveError(
              request,
              "This session is no longer available.",
            );
            return;
          }
          const driver = session.drivers.find(
            (driver) => driver.id === request.driverId,
          );
          if (!driver) {
            emitDriverSaveError(request, "This driver doesn't exist");
            return;
          }
          const nameTaken = session.drivers.some(
            (other) =>
              other.id !== driver.id &&
              other.name.toLowerCase() === name.toLowerCase(),
          );
          if (nameTaken) {
            emitDriverSaveError(request, "This driver exists already");
            return;
          }

          driver.name = name;
          namespace.emit("sessions:upcoming", upcomingSessions);
          socket.emit("drivers:renamed", request.requestId);
        });
        socket.on("drivers:add", (request) => {
          if (typeof request?.name !== "string" || request.name.trim() === "") {
            emitDriverSaveError(request, "Enter a driver name.");
            return;
          }

          const name = request.name.trim();
          const session = upcomingSessions.find(
            (session) => session.id === request.sessionId,
          );
          if (!session) {
            emitDriverSaveError(
              request,
              "This session is no longer available.",
            );
            return;
          }

          const nameExists = session.drivers.some(
            (driver) => driver.name.toLowerCase() === name.toLowerCase(),
          );

          if (nameExists) {
            emitDriverSaveError(
              request,
              "This driver name is already in the session.",
            );
            return;
          }

          if (session.drivers.length >= 8) {
            emitDriverSaveError(request, "This session already has 8 drivers.");
            return;
          }

          const carNumbers = [1, 2, 3, 4, 5, 6, 7, 8];
          const usedCarNumbers = new Set(
            session.drivers.map((driver) => driver.carNumber),
          );
          const carNumber = carNumbers.find(
            (number) => !usedCarNumbers.has(number),
          );
          session.drivers.push({ id: nextDriverId, name, carNumber });
          nextDriverId += 1;
          namespace.emit("sessions:upcoming", upcomingSessions);
          socket.emit("drivers:added", request.requestId);
        });
        socket.on("drivers:remove", (request) => {
          const session = upcomingSessions.find(
            (session) => session.id === request?.sessionId,
          );
          if (!session) {
            socket.emit(
              "drivers:error",
              "This session is no longer available.",
            );
            return;
          }
          const index = session.drivers.findIndex(
            (driver) => driver.id === request.driverId,
          );
          if (index === -1) {
            return;
          }
          session.drivers.splice(index, 1);
          namespace.emit("sessions:upcoming", upcomingSessions);
        });
      });
    }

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
