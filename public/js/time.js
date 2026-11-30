/**
 * Formats a duration in seconds as MM:SS.
 * @param {number} totalSeconds - Remaining time in seconds.
 * @returns {string} Formatted MM:SS string.
 */
export function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const seconds = String(safeSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
