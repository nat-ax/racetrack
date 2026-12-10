import {
  accessSync,
  constants,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname } from "node:path";

import { logError } from "./logger.js";
import { validateState } from "./validators.js";

const stateFile = ".racetrack/state.json";
const persistEnabled = process.env.PERSIST === "1";

export const duration = process.argv.includes("--dev") ? 60_000 : 600_000;

export const MAX_UPCOMING_SESSIONS = 25;

export const race = {
  phase: "idle", // "idle" | "racing" | "finished"
  mode: "Danger", // "Safe" | "Hazard" | "Danger" | "Finish"
  activeSession: null,
  prevSession: null,
  endsAt: null,
};

// TODO: remove before submit
export const upcomingSessions = [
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
      { id: 1, name: "Kinuski", carNumber: 1 },
      { id: 2, name: "Smetana", carNumber: 2 },
    ],
  },
];

export const lapStateByCar = new Map();

export const newId = {
  session: Math.max(0, ...upcomingSessions.map((session) => session.id)) + 1,
  driver:
    Math.max(
      0,
      ...upcomingSessions.flatMap((session) =>
        session.drivers.map((driver) => driver.id),
      ),
    ) + 1,
};

/**
 * Loads previously saved state when PERSIST=1 and a state file exists.
 * @returns {string | null} An error message, or null when startup can proceed.
 */
export function loadState() {
  if (!persistEnabled) return null;

  const stateDir = dirname(stateFile);
  try {
    mkdirSync(stateDir, { recursive: true });
    accessSync(stateDir, constants.W_OK);
  } catch (error) {
    return `State directory is not writable: ${stateDir} (${error.message})`;
  }

  let raw;
  try {
    raw = readFileSync(stateFile, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    return `Failed to read state file: ${stateFile} (${error.message})`;
  }

  let saved;
  let laps;

  try {
    saved = JSON.parse(raw);
    validateState(saved);
    laps = new Map(saved.lapStateByCar);
  } catch (error) {
    return `Invalid state file: ${stateFile} (${error.message})`;
  }

  Object.assign(race, {
    phase: saved.race.phase,
    mode: saved.race.mode,
    activeSession: saved.race.activeSession,
    prevSession: saved.race.prevSession,
    endsAt: saved.race.endsAt,
  });
  newId.session = saved.newId.session;
  newId.driver = saved.newId.driver;
  upcomingSessions.splice(
    0,
    upcomingSessions.length,
    ...saved.upcomingSessions,
  );
  lapStateByCar.clear();
  for (const [carNumber, car] of laps) {
    lapStateByCar.set(carNumber, car);
  }

  if (race.phase === "racing" && race.endsAt <= Date.now()) {
    race.phase = "finished";
    race.mode = "Finish";
    race.endsAt = null;
    saveState();
  }

  return null;
}

/**
 * Writes the current runtime state to disk atomically when PERSIST=1.
 */
export function saveState() {
  if (!persistEnabled) return;

  const data = JSON.stringify({
    race,
    upcomingSessions,
    lapStateByCar: [...lapStateByCar],
    newId,
  });
  const tempFile = `${stateFile}.tmp`;

  try {
    mkdirSync(dirname(stateFile), { recursive: true });
    writeFileSync(tempFile, data);
    renameSync(tempFile, stateFile);
  } catch (error) {
    logError(`Failed to update the backup ${stateFile}`, error);
  }
}

/**
 * Returns a safe copy of the current race state.
 * @returns {object} Current race state.
 */
export function getState() {
  const copy = structuredClone(race);
  const queueCopy = structuredClone(upcomingSessions);

  return {
    ...copy,
    upcomingSessions: queueCopy,
    durationMs: duration,
    serverTime: Date.now(),
    nextSession: queueCopy[0] ?? null,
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
    prevSession: currentState.activeSession ? null : currentState.prevSession,
    nextSession: currentState.nextSession,
    lapResults: Array.from(lapStateByCar, ([carNumber, car]) => ({
      carNumber,
      driverName: car.driverName,
      currentLap: car.currentLap,
      fastestLapMs: car.fastestLapMs,
    })),
  };
}
