import { syncScreens } from "../sockets.js";
import {
  race,
  duration,
  getNextPublishedSession,
  getState,
  lapStateByCar,
  upcomingSessions,
} from "../state.js";

let raceTimeout = null;

function setRaceTimer() {
  if (race.phase !== "racing") return;

  const msLeft = race.endsAt - Date.now();
  if (msLeft <= 0) {
    finishRace();
    return;
  }

  clearTimeout(raceTimeout);
  raceTimeout = setTimeout(finishRace, msLeft);
}

export function registerRaceControlHandlers(namespace) {
  setRaceTimer();

  namespace.on("connection", (socket) => {
    socket.emit("race:state", getState());

    const onCommand = (commandName, runCommand) => {
      socket.on(commandName, (data, response) => {
        if (typeof data === "function") {
          response = data;
          data = undefined;
        }
        const error = runCommand(data);
        if (typeof response === "function") {
          response(error);
        }
      });
    };

    onCommand("race:start", (d) => startRace(d?.sessionId, d?.revision));
    onCommand("race:mode", (d) => setMode(d?.sessionId, d?.mode));
    onCommand("race:end", (d) => endSession(d?.sessionId));
  });
}

/**
 * Starts the next queued race session and begins the countdown timer.
 * @param {number} sessionId - Session shown in the briefing.
 * @param {number} revision - Published roster shown in the briefing.
 * @returns {string | undefined} An error message if the command fails.
 */
function startRace(sessionId, revision) {
  if (race.phase !== "idle") {
    return "A race is already in progress.";
  }

  const nextSession = getNextPublishedSession();
  if (!nextSession) {
    return "No published race session to start.";
  }
  if (nextSession.id !== sessionId) {
    return "Invalid session ID.";
  }
  if (nextSession.revision !== revision) {
    return "The published roster changed. Review the updated briefing before starting.";
  }
  if (nextSession.drivers.length === 0) {
    return "At least one driver required to start the race.";
  }

  upcomingSessions.shift();
  race.activeSession = {
    id: nextSession.id,
    name: nextSession.name,
    drivers: nextSession.drivers,
  };

  lapStateByCar.clear();
  for (const driver of race.activeSession.drivers) {
    lapStateByCar.set(driver.carNumber, {
      driverName: driver.name,
      crossings: [],
      currentLap: 0,
      fastestLapMs: null,
    });
  }

  race.phase = "racing";
  race.mode = "Safe";
  race.endsAt = Date.now() + duration;
  setRaceTimer();

  syncScreens({ queueChanged: true });
}

/**
 * Changes the active race mode (Safe, Hazard, Danger, or Finish).
 * @param {number} sessionId - Session shown on Race Control.
 * @param {string} nextMode - Target race mode.
 * @returns {string | undefined} An error message if the command fails.
 */
function setMode(sessionId, nextMode) {
  if (!["Safe", "Hazard", "Danger", "Finish"].includes(nextMode)) {
    return "Invalid race mode.";
  }

  if (race.phase !== "racing" || race.activeSession.id !== sessionId) {
    return "Race mode can only be changed during the active race.";
  }

  if (nextMode === "Finish") {
    finishRace();
    return;
  }

  race.mode = nextMode;

  syncScreens();
}

function finishRace() {
  if (race.phase !== "racing") return;

  clearTimeout(raceTimeout);
  raceTimeout = null;
  race.phase = "finished";
  race.mode = "Finish";
  race.endsAt = null;

  syncScreens();
}

/**
 * Ends a finished race session once cars return to the pit lane.
 * @param {number} sessionId - Finished session shown on Race Control.
 * @returns {string | undefined} An error message if the command fails.
 */
function endSession(sessionId) {
  if (race.phase !== "finished" || race.activeSession.id !== sessionId) {
    return "Only the finished race session can be ended.";
  }

  race.prevSession = race.activeSession;
  race.activeSession = null;
  race.phase = "idle";
  race.mode = "Danger";

  syncScreens();
}
