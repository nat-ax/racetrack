import { registerLapTrackerHandlers } from "./lap-tracker.js";
import {
  addDriver,
  createSession,
  endSession,
  getState,
  removeDriver,
  removeSession,
  renameDriver,
  setMode,
  startRace,
} from "./race-state.js";

function registerFrontDeskHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.emit("sessions:upcoming", getState().upcomingSessions);

    socket.on("sessions:create", createSession);
    socket.on("sessions:remove", removeSession);
    socket.on("drivers:add", (request) => {
      replyToDriverSave(socket, request, "drivers:added", addDriver(request));
    });
    socket.on("drivers:rename", (request) => {
      replyToDriverSave(
        socket,
        request,
        "drivers:renamed",
        renameDriver(request),
      );
    });
    socket.on("drivers:remove", (request) => {
      const result = removeDriver(request);
      if (!result.ok) socket.emit("drivers:error", result.error);
    });
  });
}

function replyToDriverSave(socket, request, successEvent, result) {
  const requestId = request?.requestId;
  if (result.ok) {
    socket.emit(successEvent, requestId);
  } else {
    socket.emit("drivers:save-error", { requestId, message: result.error });
  }
}

function registerRaceControlHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.emit("race:state", getState());

    onCommand(socket, "race:start", (d) => startRace(d?.sessionId));
    onCommand(socket, "race:mode", (d) => setMode(d?.sessionId, d?.mode));
    onCommand(socket, "race:end", (d) => endSession(d?.sessionId));
  });
}

/**
 * Runs a command when the client sends it. Replies with the result if asked.
 * @param {import("socket.io").Socket} socket - The connected staff socket.
 * @param {string} commandName - The event name the client sends.
 * @param {(data: *) => object} runCommand - Checks the client's data and returns
 *   the result. Receives undefined if the client sends no data.
 * @example
 * onCommand(socket, "race:start", (data) => startRace(data?.sessionId));
 */
function onCommand(socket, commandName, runCommand) {
  socket.on(commandName, (data, sendReply) => {
    if (typeof data === "function") {
      sendReply = data;
      data = undefined;
    }
    const result = runCommand(data);
    if (typeof sendReply === "function") {
      sendReply(result);
    }
  });
}

/**
 * Registers the connection handler for a staff namespace.
 * Call once per staff namespace during server setup, after adding its access-key check.
 * @param {import("socket.io").Namespace} namespace - The staff namespace returned by `io.of(endpoint)`.
 */
export function registerStaffHandlers(namespace) {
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
