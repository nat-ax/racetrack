let timerIntervalId = null;
let renderedTimer = null;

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
  renderedTimer = null;
}

/**
 * Renders the race timer into timerElement and ticks locally while racing.
 * Skips restarting when the timer phase, end time, and duration are unchanged.
 * @param {HTMLElement} timerElement - Element displaying the MM:SS timer.
 * @param {object} state - Race state from the server.
 */
export function renderTimer(timerElement, state) {
  if (
    renderedTimer &&
    renderedTimer.element === timerElement &&
    renderedTimer.phase === state.phase &&
    renderedTimer.endsAt === state.endsAt &&
    renderedTimer.durationMs === state.durationMs
  ) {
    return;
  }

  stopTimer();
  renderedTimer = {
    element: timerElement,
    phase: state.phase,
    endsAt: state.endsAt,
    durationMs: state.durationMs,
  };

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
        if (timeLeft <= 0) {
          clearInterval(timerIntervalId);
          timerIntervalId = null;
        }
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
