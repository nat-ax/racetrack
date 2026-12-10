import { styleText } from "node:util";

function timestamp() {
  return `[${new Date().toISOString()}]`;
}

/**
 * Writes a timestamped log message to stdout.
 * @param {...unknown} args - Values to log.
 */
export function log(...args) {
  console.log(timestamp(), ...args);
}

/**
 * Writes a timestamped green success message to stdout.
 * @param {string} message - Message highlighted in green.
 * @param {...unknown} args - Optional additional values to log.
 */
export function logSuccess(message, ...args) {
  console.log(timestamp(), styleText("green", message), ...args);
}

/**
 * Writes a timestamped red error message to stderr.
 * @param {string} message - Error summary highlighted in red.
 * @param {...unknown} args - Optional additional error details.
 */
export function logError(message, ...args) {
  console.error(timestamp(), styleText("red", message), ...args);
}
