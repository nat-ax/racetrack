import { socket } from "./public-socket.js";
import { renderTimer, sortByFastestLap, stopTimer } from "./time.js";

const maxRows = 8;

const raceTimer = document.getElementById("race-timer");
const tableBody = document.getElementById("leader-board-body");
const raceMode = document.getElementById("race-mode");
const connectionStatus = document.getElementById("connection-status");

renderLeaderboard([]);

socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);
socket.on("server:ready", (message) => {
  console.log(message);
});
socket.on("race:state", (state) => {
  const sortedDrivers = sortByFastestLap(state.lapResults);
  renderLeaderboard(sortedDrivers);

  if (state.activeSession === null) {
    stopTimer();
    raceTimer.textContent = "--:--";
    raceMode.textContent = "—";
    delete raceMode.dataset.mode;
  } else {
    renderRaceMode(state.mode);
    renderTimer(raceTimer, state);
  }

  connectionStatus.hidden = true;
});

function handleConnectionLoss() {
  connectionStatus.hidden = false;
  stopTimer();

  raceTimer.textContent = "--:--";
  raceMode.textContent = "—";
  delete raceMode.dataset.mode;
  renderLeaderboard([]);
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
  tableBody.replaceChildren();

  for (let index = 0; index < maxRows; index++) {
    const driver = sortedDrivers[index];
    const row = document.createElement("tr");

    const values = driver
      ? [
          driver.fastestLapMs === null ? "—" : index + 1,
          driver.carNumber,
          driver.driverName,
          formatLapTime(driver.fastestLapMs),
          driver.currentLap,
        ]
      : ["", "", "", "", ""];

    if (!driver) {
      row.className = "is-empty";
    }

    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }

    tableBody.appendChild(row);
  }
}

function renderRaceMode(mode) {
  raceMode.textContent = mode;
  raceMode.dataset.mode = mode.toLowerCase();
}
