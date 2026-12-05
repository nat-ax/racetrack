import { staffSocket } from "./auth.js";

const activeRaceName = document.getElementById("active-race-name");
const carButtons = document.getElementById("car-buttons");
const crossingStatus = document.getElementById("crossing-status");
const crossingPending = document.getElementById("crossing-pending");
const crossingWarnings = document.getElementById("crossing-warnings");

let displayedSessionId;

staffSocket.on("race:state", renderRace);
staffSocket.on("disconnect", () => {
  displayedSessionId = undefined;
  clearCrossingDisplay();
});

function clearCrossingDisplay() {
  carButtons.replaceChildren();
  crossingStatus.textContent = "";
  crossingPending.textContent = "";
  crossingWarnings.replaceChildren();
}

function renderRace({ activeSession, prevSession }) {
  activeRaceName.textContent =
    activeSession?.name ??
    (prevSession ? "Race session ended" : "No active race");

  const sessionId = activeSession?.id ?? null;
  if (sessionId === displayedSessionId) {
    return;
  }

  displayedSessionId = sessionId;
  clearCrossingDisplay();

  if (activeSession === null) {
    return;
  }

  let latestCrossing = 0;
  let latestSuccessfulCrossing = 0;
  const warningsByCar = new Map();
  for (const { carNumber } of activeSession.drivers) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(carNumber);

    button.addEventListener("click", () => {
      const crossing = ++latestCrossing;
      crossingPending.textContent = `Recording crossing for Car ${carNumber}…`;
      staffSocket.emit(
        "laps:crossing",
        { sessionId, carNumber },
        (err, result) => {
          if (!carButtons.contains(button)) {
            return;
          }

          if (crossing === latestCrossing) {
            crossingPending.textContent = "";
          }

          const warning =
            err || !result ? "Crossing not confirmed." : result.error;
          if (warning) {
            let item = warningsByCar.get(carNumber);
            if (!item) {
              item = document.createElement("li");
              warningsByCar.set(carNumber, item);
              crossingWarnings.append(item);
            }
            item.textContent = `Car ${carNumber}: ${warning}`;
            return;
          }

          if (crossing < latestSuccessfulCrossing) {
            return;
          }

          latestSuccessfulCrossing = crossing;
          const fastest =
            result.fastestLapMs === null ? "—" : `${result.fastestLapMs} ms`;

          crossingStatus.textContent = `Car ${result.carNumber} · Lap ${result.currentLap} · Fastest: ${fastest}`;
        },
      );
    });

    carButtons.append(button);
  }
}
