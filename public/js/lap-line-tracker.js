import { staffSocket } from "./auth.js";

const activeRaceName = document.getElementById("active-race-name");
const carButtons = document.getElementById("car-buttons");
const crossingStatus = document.getElementById("crossing-status");

let displayedSessionId;

staffSocket.on("race:state", renderRace);

function renderRace({ activeSession, prevSession }) {
  activeRaceName.textContent =
    activeSession?.name ??
    (prevSession ? "Race session ended" : "No active race");

  const sessionId = activeSession?.id ?? null;
  if (sessionId === displayedSessionId) {
    return;
  }

  displayedSessionId = sessionId;
  carButtons.replaceChildren();
  crossingStatus.textContent = "";

  if (activeSession === null) {
    return;
  }

  let latestCrossing = 0;
  for (const driver of activeSession.drivers) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(driver.carNumber);

    button.addEventListener("click", () => {
      const crossing = ++latestCrossing;
      crossingStatus.textContent = `Recording crossing for Car ${driver.carNumber}…`;
      staffSocket
        .timeout(3000)
        .emit(
          "laps:crossing",
          { sessionId: activeSession.id, carNumber: driver.carNumber },
          (err, result) => {
            if (
              displayedSessionId !== sessionId ||
              crossing !== latestCrossing
            ) {
              return;
            }

            if (err) {
              crossingStatus.textContent = `Crossing not confirmed for Car ${driver.carNumber}.`;
              return;
            }

            if (result.error) {
              crossingStatus.textContent = result.error;
              return;
            }

            const fastest =
              result.fastestLapMs === null ? "—" : `${result.fastestLapMs} ms`;

            crossingStatus.textContent = `Car ${result.carNumber} · Lap ${result.currentLap} · Fastest: ${fastest}`;
          },
        );
    });

    carButtons.append(button);
  }
}
