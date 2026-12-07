import { socket } from "./public-socket.js";
import { renderTimer, stopTimer } from "./time.js";
const raceName = document.getElementById("race-name");
const fullscreenButton = document.getElementById("fullscreen-button");
const raceTimer = document.getElementById("race-timer");
const connectionStatus = document.getElementById("connection-status");
const timerLabel = document.getElementById("timer-label");
fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});

socket.on("race:state", (state) => {
  const hasActiveRace = state.activeSession !== null;

  raceName.textContent = state.activeSession?.name ?? "No active race";

  raceTimer.hidden = !hasActiveRace;
  timerLabel.hidden = !hasActiveRace;

  if (hasActiveRace) {
    renderTimer(raceTimer, state);
  } else {
    stopTimer();
  }

  connectionStatus.hidden = true;
});

socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);

function handleConnectionLoss() {
  stopTimer();
  raceTimer.hidden = true;
  timerLabel.hidden = true;
  raceTimer.textContent = "—";
  raceName.textContent = "Waiting for race state…";
  connectionStatus.hidden = false;
}
