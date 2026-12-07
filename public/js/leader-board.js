import { socket } from "./public-socket.js";
import { renderTimer, sortByFastestLap, stopTimer } from "./time.js";

const fullscreenButton = document.getElementById("fullscreen-button");
const raceTimer = document.getElementById("race-timer");
const tableBody = document.getElementById("leader-board-body");
const raceMode = document.getElementById("race-mode");
const connectionStatus = document.getElementById("connection-status");
const raceResults = document.getElementById("race-results");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});

socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);
socket.on("server:ready", (message) => {
  console.log(message);
});
socket.on("race:state", (state) => {
  const sortedDrivers = sortByFastestLap(state.lapResults);
  renderLeaderboard(sortedDrivers);
  renderRaceMode(state.mode);
  renderTimer(raceTimer, state);
  connectionStatus.hidden = true;
});
function handleConnectionLoss() {
  connectionStatus.hidden = false;
  raceResults.hidden = true;
  stopTimer();

  raceTimer.textContent = "—";
  raceMode.textContent = "Waiting for race state…";
  delete raceMode.dataset.mode;
}
function formatLapTime(milliseconds) {
  if (milliseconds === null) {
    return "—";
  }

  const minutes = Math.floor(milliseconds / 60000);
  const seconds = Math.floor((milliseconds % 60000) / 1000);
  const ms = milliseconds % 1000;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

function renderLeaderboard(sortedDrivers) {
  raceResults.hidden = sortedDrivers.length === 0;

  tableBody.replaceChildren();

  sortedDrivers.forEach((driver, index) => {
    const row = document.createElement("tr");

    const values = [
      driver.fastestLapMs === null ? "—" : index + 1,
      driver.carNumber,
      driver.driverName,
      formatLapTime(driver.fastestLapMs),
      driver.currentLap,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    tableBody.appendChild(row);
  });
}
function renderRaceMode(mode) {
  raceMode.textContent = mode;
  raceMode.dataset.mode = mode.toLowerCase();
}
