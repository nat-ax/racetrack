let timerIntervalId = null;

function formatTime(durationMs) {
  const totalSeconds = Math.max(0, Math.ceil(durationMs / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

/**
 * Stops the active timer interval, if one is running.
 */
export function stopTimer() {
  clearInterval(timerIntervalId);
  timerIntervalId = null;
}

/**
 * Renders the race timer into timerElement and ticks locally while racing.
 * @param {HTMLElement} timerElement - Element displaying the MM:SS timer.
 * @param {object} state - Race state from the server.
 */
export function renderTimer(timerElement, state) {
  stopTimer();

  switch (state.phase) {
    case "idle":
      timerElement.textContent = formatTime(state.durationMs);
      return;
    case "finished":
      timerElement.textContent = "00:00";
      return;
    case "racing":
      const endsAtLocal = performance.now() + (state.endsAt - state.serverTime);

      const updateTimer = () => {
        const timeLeft = endsAtLocal - performance.now();
        timerElement.textContent = formatTime(timeLeft);
        if (timeLeft <= 0) stopTimer();
      };

      timerIntervalId = setInterval(updateTimer, 100);
      updateTimer();
  }
}

export function sortByFastestLap(drivers) {
  return [...drivers].sort((a, b) => {
    const timeA = a.fastestLapMs ?? Infinity;
    const timeB = b.fastestLapMs ?? Infinity;

    if (timeA === timeB) {
      return a.carNumber - b.carNumber;
    }

    return timeA - timeB;
  });
}
