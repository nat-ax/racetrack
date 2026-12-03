import { syncScreens } from "../sockets.js";
import {
  race,
  duration,
  getState,
  lapStateByCar,
  upcomingSessions,
} from "../state.js";

let raceTimeout = null;

export function registerRaceControlHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.emit("race:state", getState());

    const onCommand = (commandName, runCommand) => {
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
    };

    onCommand("race:start", (d) => startRace(d?.sessionId));
    onCommand("race:mode", (d) => setMode(d?.sessionId, d?.mode));
    onCommand("race:end", (d) => endSession(d?.sessionId));
  });
}

/**
 * Starts the next queued race session and begins the countdown timer.
 * @param {number} sessionId - Session shown in the briefing.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function startRace(sessionId) {
  if (race.phase !== "idle") {
    return { ok: false, error: "A race is already in progress." };
  }

  const nextSession = upcomingSessions[0];
  if (!nextSession) {
    return { ok: false, error: "No upcoming race session to start." };
  }
  if (nextSession.id !== sessionId) {
    return { ok: false, error: "Invalid session ID." };
  }
  if (nextSession.drivers.length === 0) {
    return {
      ok: false,
      error: "At least one driver required to start the race.",
    };
  }

  race.activeSession = upcomingSessions.shift();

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
  raceTimeout = setTimeout(finishRace, duration);

  syncScreens({ queueChanged: true });
  return { ok: true };
}

/**
 * Changes the active race mode (Safe, Hazard, Danger, or Finish).
 * @param {number} sessionId - Session shown on Race Control.
 * @param {string} nextMode - Target race mode.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function setMode(sessionId, nextMode) {
  if (!["Safe", "Hazard", "Danger", "Finish"].includes(nextMode)) {
    return { ok: false, error: "Invalid race mode." };
  }

  if (race.phase !== "racing" || race.activeSession.id !== sessionId) {
    return {
      ok: false,
      error: "Race mode can only be changed during the active race.",
    };
  }

  if (nextMode === "Finish") {
    finishRace();
    return { ok: true };
  }

  race.mode = nextMode;

  syncScreens();
  return { ok: true };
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
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function endSession(sessionId) {
  if (race.phase !== "finished" || race.activeSession.id !== sessionId) {
    return {
      ok: false,
      error: "Only the finished race session can be ended.",
    };
  }

  race.prevSession = race.activeSession;
  race.activeSession = null;
  race.phase = "idle";
  race.mode = "Danger";

  syncScreens();
  return { ok: true };
}
