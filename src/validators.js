import { isDeepStrictEqual } from "node:util";
import { staffInterfaces } from "./interfaces.js";

const requiredKeys = staffInterfaces.map(({ keyName }) => keyName);
const validModesByPhase = {
  idle: new Set(["Danger"]),
  racing: new Set(["Safe", "Hazard", "Danger"]),
  finished: new Set(["Finish"]),
};

/**
 * Checks that required access keys are defined as environment variables and have distinct values.
 * @param {NodeJS.ProcessEnv} env - Process environment variables.
 * @returns {string | null} An error message, or null when all keys are valid.
 */
export function validateAccessKeys(env) {
  const missingKeys = requiredKeys.filter((name) => !env[name]?.trim());
  if (missingKeys.length > 0) {
    return `Set these required access keys in .env or your shell:\n${missingKeys.join("\n")}\n`;
  }

  const values = requiredKeys.map((name) => env[name]);
  if (new Set(values).size !== requiredKeys.length) {
    return `Use a distinct value for each access key:\n${requiredKeys.join("\n")}\n`;
  }

  return null;
}

/**
 * Parses the optional HTTP port. A blank setting uses the default port.
 * @param {string | undefined} value - PORT from the environment.
 * @returns {number | null} The TCP port, or null for an invalid setting.
 */
export function parsePort(value) {
  const digits = value?.trim();
  if (!digits) return 3000;

  const port = Number(digits);
  return /^\d+$/.test(digits) && port <= 65535 ? port : null;
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function validateDriver(driver, nextDriverId, seenIds, seenNames, seenCars) {
  if (!isPlainObject(driver)) {
    throw new Error("Saved driver entry is invalid.");
  }
  if (
    !isPositiveId(driver.id) ||
    driver.id >= nextDriverId ||
    seenIds.has(driver.id)
  ) {
    throw new Error("Saved driver ID is invalid or duplicated.");
  }
  seenIds.add(driver.id);

  if (typeof driver.name !== "string") {
    throw new Error("Saved driver name must be a string.");
  }
  const name = driver.name.trim();
  if (name === "" || [...name].length > 14) {
    throw new Error("Saved driver name must be 1 to 14 characters.");
  }
  const normalizedName = name.toLowerCase();
  if (seenNames.has(normalizedName)) {
    throw new Error("Saved driver name is duplicated in the same session.");
  }
  seenNames.add(normalizedName);

  if (
    !Number.isInteger(driver.carNumber) ||
    driver.carNumber < 1 ||
    driver.carNumber > 8 ||
    seenCars.has(driver.carNumber)
  ) {
    throw new Error("Saved car number is invalid or duplicated.");
  }
  seenCars.add(driver.carNumber);
}

function validateSession(session, nextSessionId, nextDriverId, seenSessionIds) {
  if (!isPlainObject(session)) {
    throw new Error("Saved session entry is invalid.");
  }
  if (
    !isPositiveId(session.id) ||
    session.id >= nextSessionId ||
    seenSessionIds.has(session.id)
  ) {
    throw new Error("Saved session ID is invalid or duplicated.");
  }
  seenSessionIds.add(session.id);

  if (typeof session.name !== "string" || session.name.trim() === "") {
    throw new Error("Saved session name must be a non-empty string.");
  }
  validateRoster(session.drivers, nextDriverId);
}

function validateRoster(drivers, nextDriverId) {
  if (!Array.isArray(drivers) || drivers.length > 8) {
    throw new Error(
      "Saved session drivers must be an array of up to 8 entries.",
    );
  }

  const seenDriverIds = new Set();
  const seenNames = new Set();
  const seenCars = new Set();
  for (const driver of drivers) {
    validateDriver(driver, nextDriverId, seenDriverIds, seenNames, seenCars);
  }
}

function validatePublication({ revision, published, drivers }, nextDriverId) {
  // Queues saved before manual publishing are restored as drafts.
  if (revision === undefined && published === undefined) return;
  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw new Error("Saved roster revision is invalid.");
  }
  if (published === null) return;
  if (
    !isPlainObject(published) ||
    !Number.isSafeInteger(published.revision) ||
    published.revision < 0 ||
    published.revision > revision
  ) {
    throw new Error("Saved published roster revision is invalid.");
  }
  validateRoster(published.drivers, nextDriverId);
  if (
    published.revision === revision &&
    !isDeepStrictEqual(published.drivers, drivers)
  ) {
    throw new Error(
      "Saved published roster does not match the draft at the same revision.",
    );
  }
}

function validateLapState(lapEntries, activeSession) {
  const seenCars = new Set();

  for (const entry of lapEntries) {
    if (!Array.isArray(entry) || entry.length !== 2) {
      throw new Error("Saved lap state entry is invalid.");
    }
    const [carNumber, car] = entry;
    if (
      !Number.isInteger(carNumber) ||
      carNumber < 1 ||
      carNumber > 8 ||
      seenCars.has(carNumber) ||
      !isPlainObject(car) ||
      typeof car.driverName !== "string" ||
      car.driverName.trim() === "" ||
      !Array.isArray(car.crossings) ||
      !car.crossings.every(Number.isFinite) ||
      !Number.isSafeInteger(car.currentLap) ||
      car.currentLap < 0 ||
      (car.fastestLapMs !== null &&
        (!Number.isFinite(car.fastestLapMs) || car.fastestLapMs < 0))
    ) {
      throw new Error("Saved lap record is invalid.");
    }
    seenCars.add(carNumber);
  }

  if (activeSession) {
    if (seenCars.size !== activeSession.drivers.length) {
      throw new Error("Saved lap records do not match active session drivers.");
    }
    for (const driver of activeSession.drivers) {
      if (!seenCars.has(driver.carNumber)) {
        throw new Error(
          `Saved lap record is missing for car ${driver.carNumber}.`,
        );
      }
    }
  }
}

/**
 * Validates parsed state loaded from disk before restoring it into memory.
 * @param {unknown} saved - Parsed JSON value from the persistence file.
 */
export function validateState(saved) {
  if (
    !isPlainObject(saved) ||
    !isPlainObject(saved.race) ||
    !Array.isArray(saved.upcomingSessions) ||
    !Array.isArray(saved.lapStateByCar) ||
    !isPlainObject(saved.newId)
  ) {
    throw new Error("Missing or invalid race state fields.");
  }

  const { phase, mode, activeSession, prevSession, endsAt } = saved.race;
  if (
    !Object.hasOwn(validModesByPhase, phase) ||
    !validModesByPhase[phase].has(mode)
  ) {
    throw new Error("Saved race phase or mode is invalid.");
  }
  if (phase === "racing" ? !Number.isFinite(endsAt) : endsAt !== null) {
    throw new Error("Saved race end time does not match race phase.");
  }
  if (
    phase === "idle" ? activeSession !== null : !isPlainObject(activeSession)
  ) {
    throw new Error("Saved active session does not match race phase.");
  }
  if (prevSession !== null && !isPlainObject(prevSession)) {
    throw new Error("Saved previous session is invalid.");
  }

  const { session: nextSessionId, driver: nextDriverId } = saved.newId;
  if (!isPositiveId(nextSessionId) || !isPositiveId(nextDriverId)) {
    throw new Error("Next session and driver IDs must be positive integers.");
  }

  const sessions = [...saved.upcomingSessions];
  if (activeSession) sessions.push(activeSession);
  if (prevSession) sessions.push(prevSession);

  const seenSessionIds = new Set();
  for (const session of sessions) {
    validateSession(session, nextSessionId, nextDriverId, seenSessionIds);
  }
  for (const session of saved.upcomingSessions) {
    validatePublication(session, nextDriverId);
  }

  validateLapState(saved.lapStateByCar, activeSession);
}
