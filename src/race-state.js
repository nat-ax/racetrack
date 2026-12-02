const duration = process.argv.includes("--dev") ? 60_000 : 600_000;

const state = {
  phase: "idle", // "idle" | "racing" | "finished"
  mode: "Danger", // "Safe" | "Hazard" | "Danger" | "Finish"
  upcomingSessions: getSampleSessions(), // TODO: remove once upcoming sessions are implemented.
  activeSession: null,
  prevSession: null,
  endsAt: null,
};

let raceTimeout = null;
let nextSessionId =
  Math.max(0, ...state.upcomingSessions.map((session) => session.id)) + 1;
let nextDriverId =
  Math.max(
    0,
    ...state.upcomingSessions.flatMap((session) =>
      session.drivers.map((driver) => driver.id),
    ),
  ) + 1;

let broadcastState = () => {};

export function setBroadcaster(fn) {
  broadcastState = fn;
}

/**
 * Starts the next queued race session and begins the countdown timer.
 * @param {number} sessionId - Session shown in the briefing.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function startRace(sessionId) {
  if (state.phase !== "idle") {
    return { ok: false, error: "A race is already in progress." };
  }

  const nextSession = state.upcomingSessions[0];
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

  state.upcomingSessions.shift();
  state.activeSession = nextSession;
  state.phase = "racing";
  state.mode = "Safe";
  state.endsAt = Date.now() + duration;
  raceTimeout = setTimeout(finishRace, duration);

  broadcastState({ queueChanged: true });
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

  if (state.phase !== "racing" || state.activeSession.id !== sessionId) {
    return {
      ok: false,
      error: "Race mode can only be changed during the active race.",
    };
  }

  if (nextMode === "Finish") {
    finishRace();
    return { ok: true };
  }

  state.mode = nextMode;

  broadcastState();
  return { ok: true };
}

function finishRace() {
  if (state.phase !== "racing") return;

  clearTimeout(raceTimeout);
  raceTimeout = null;
  state.phase = "finished";
  state.mode = "Finish";
  state.endsAt = null;

  broadcastState();
}

/**
 * Ends a finished race session once cars return to the pit lane.
 * @param {number} sessionId - Finished session shown on Race Control.
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function endSession(sessionId) {
  if (state.phase !== "finished" || state.activeSession.id !== sessionId) {
    return {
      ok: false,
      error: "Only the finished race session can be ended.",
    };
  }

  state.prevSession = state.activeSession;
  state.activeSession = null;
  state.phase = "idle";
  state.mode = "Danger";

  broadcastState();
  return { ok: true };
}

/**
 * Appends a new empty session to the upcoming queue.
 */
export function createSession() {
  const id = nextSessionId;
  nextSessionId += 1;
  state.upcomingSessions.push({ id, name: `Race ${id}`, drivers: [] });

  broadcastState({ queueChanged: true });
}

/**
 * Removes an upcoming session by ID if it is still in the queue.
 * @param {number} sessionId - ID of the session to remove.
 */
export function removeSession(sessionId) {
  const index = state.upcomingSessions.findIndex(
    (session) => session.id === sessionId,
  );
  if (index === -1) return;

  state.upcomingSessions.splice(index, 1);
  broadcastState({ queueChanged: true });
}

function findUpcomingSession(sessionId) {
  return state.upcomingSessions.find((session) => session.id === sessionId);
}

export function addDriver(request) {
  if (typeof request?.name !== "string" || request.name.trim() === "") {
    return { ok: false, error: "Enter a driver name." };
  }
  const session = findUpcomingSession(request.sessionId);
  if (!session)
    return { ok: false, error: "This session is no longer available." };

  const name = request.name.trim();
  if (
    session.drivers.some(
      (driver) => driver.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    return { ok: false, error: "This driver name is already in the session." };
  }
  if (session.drivers.length >= 8) {
    return { ok: false, error: "This session already has 8 drivers." };
  }
  const usedCarNumbers = new Set(
    session.drivers.map((driver) => driver.carNumber),
  );
  const carNumber = [1, 2, 3, 4, 5, 6, 7, 8].find(
    (number) => !usedCarNumbers.has(number),
  );
  session.drivers.push({ id: nextDriverId, name, carNumber });
  nextDriverId += 1;
  broadcastState({ queueChanged: true });
  return { ok: true };
}

export function renameDriver(request) {
  if (typeof request?.name !== "string" || request.name.trim() === "") {
    return { ok: false, error: "Enter a valid driver name." };
  }
  const session = findUpcomingSession(request.sessionId);
  if (!session)
    return { ok: false, error: "This session is no longer available." };

  const driver = session.drivers.find(
    (driver) => driver.id === request.driverId,
  );
  if (!driver) return { ok: false, error: "This driver doesn't exist" };
  const name = request.name.trim();
  const nameTaken = session.drivers.some(
    (other) =>
      other.id !== driver.id && other.name.toLowerCase() === name.toLowerCase(),
  );
  if (nameTaken) return { ok: false, error: "This driver exists already" };
  driver.name = name;
  broadcastState({ queueChanged: true });
  return { ok: true };
}

export function removeDriver(request) {
  const session = findUpcomingSession(request?.sessionId);
  if (!session)
    return { ok: false, error: "This session is no longer available." };
  const index = session.drivers.findIndex(
    (driver) => driver.id === request.driverId,
  );
  if (index !== -1) {
    session.drivers.splice(index, 1);
    broadcastState({ queueChanged: true });
  }
  return { ok: true };
}

/**
 * Returns a safe copy of the current race state.
 * @returns {object} Current race state.
 */
export function getState() {
  const copy = structuredClone(state);

  return {
    ...copy,
    durationMs: duration,
    serverTime: Date.now(),
    nextSession: copy.upcomingSessions[0] ?? null,
  };
}

/**
 * Returns only the state fields needed by unauthenticated public displays.
 * @param {object} [currentState=getState()] - Full race state.
 * @returns {object} Scoped public display state.
 */
export function getPublicState(currentState = getState()) {
  return {
    phase: currentState.phase,
    mode: currentState.mode,
    durationMs: currentState.durationMs,
    serverTime: currentState.serverTime,
    endsAt: currentState.endsAt,
    activeSession: currentState.activeSession,
    prevSession: currentState.activeSession ? null : currentState.prevSession, // TODO: what do we show on between-sessions leaderboard screen?
    nextSession: currentState.nextSession,
  };
}

// TODO: remove once upcoming sessions are implemented.
function getSampleSessions() {
  return [
    {
      id: 1,
      name: "Race 1",
      drivers: [
        { id: 1, name: "Natti", carNumber: 1 },
        { id: 2, name: "Fatih", carNumber: 2 },
        { id: 3, name: "Wei", carNumber: 3 },
        { id: 4, name: "Michael Schumacher", carNumber: 4 },
        { id: 5, name: "Lewis Hamilton", carNumber: 5 },
        { id: 6, name: "Juan Manuel Fangio", carNumber: 6 },
        { id: 7, name: "Ayrton Senna", carNumber: 7 },
        { id: 8, name: "Jim Clark", carNumber: 8 },
      ],
    },
    {
      id: 2,
      name: "Race 2",
      drivers: [
        { id: 9, name: "Kinuski", carNumber: 1 },
        { id: 10, name: "Smetana", carNumber: 2 },
      ],
    },
  ];
}
