import { dirname } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  accessSync,
  constants,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";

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

export const upcomingSessions = [];

export const lapStateByCar = new Map();

export const newId = {
  session: 1,
  driver: 1,
};

function validateSavedPublications(saved) {
  const publishedSessions = [];
  for (const {
    id,
    name,
    drivers,
    revision,
    published,
  } of saved.upcomingSessions) {
    // Older saves have no publication metadata.
    if (revision === undefined && published === undefined) continue;
    if (!Number.isSafeInteger(revision) || revision < 0) {
      throw new Error("Saved roster revision is invalid.");
    }
    if (published === null) continue;
    if (
      !Number.isSafeInteger(published?.revision) ||
      published.revision < 0 ||
      published.revision > revision
    ) {
      throw new Error("Saved published roster revision is invalid.");
    }
    if (
      published.revision === revision &&
      !isDeepStrictEqual(published.drivers, drivers)
    ) {
      throw new Error(
        "Saved published roster does not match the draft at the same revision.",
      );
    }
    publishedSessions.push({ id, name, drivers: published.drivers });
  }
  if (publishedSessions.length > 0) {
    validateState({ ...saved, upcomingSessions: publishedSessions });
  }
}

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
    validateSavedPublications(saved);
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
    ...saved.upcomingSessions.map((session) => ({
      revision: 0,
      published: null,
      ...session,
    })),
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

export function getFrontDeskSessions() {
  return upcomingSessions.map(({ id, name, drivers, revision, published }) => ({
    id,
    name,
    drivers,
    revision,
    publishedRevision: published?.revision ?? null,
  }));
}

export function getNextPublishedSession() {
  const next = upcomingSessions[0];
  if (!next?.published) return null;
  return { id: next.id, name: next.name, ...structuredClone(next.published) };
}

export function getState() {
  const nextSession = getNextPublishedSession();
  return {
    ...structuredClone(race),
    durationMs: duration,
    serverTime: Date.now(),
    nextSession,
    awaitingPublication: upcomingSessions.length > 0 && nextSession === null,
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
    awaitingPublication: currentState.awaitingPublication,
    lapResults: Array.from(lapStateByCar, ([carNumber, car]) => ({
      carNumber,
      driverName: car.driverName,
      currentLap: car.currentLap,
      fastestLapMs: car.fastestLapMs,
    })),
  };
}
