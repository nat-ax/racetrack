import { socket } from "./public-socket.js";

const fullscreenButton = document.getElementById("fullscreen-button");
const raceTimer = document.getElementById("race-timer");
const tableBody = document.getElementById("leader-board-body"); //for later
const raceMode = document.getElementById("race-mode");
const connectionStatus = document.getElementById("connection-status");
const raceResults = document.getElementById("race-results");
let countdownInterval = null;
fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});

socket.on("disconnect", () => {
  connectionStatus.hidden = false;
});
socket.on("connect_error", handleConnectionLoss);
socket.on("server:ready", (message) => {
  console.log(message);
});
//temporary
socket.io.on("reconnect_attempt", (attempt) => {
  console.log("Reconnection attempt:", attempt);
});

socket.on("connect_error", (error) => {
  console.log("Connection error:", error.message);
});
socket.on("race:state", (state) => {
  // console.log("Received race state:", state);
  renderLeaderboard(state.lapResults);
  renderRaceMode(state.mode);
  updateCountdown(state);
  connectionStatus.hidden = true;
});
function handleConnectionLoss() {
  connectionStatus.hidden = false;
  raceResults.hidden = true;
  clearInterval(countdownInterval);
  countdownInterval = null;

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

function sortDrivers(drivers) {
  return [...drivers].sort((a, b) => {
    const timeA = a.fastestLapMs ?? Infinity;
    const timeB = b.fastestLapMs ?? Infinity;

    if (timeA === timeB) {
      return a.carNumber - b.carNumber;
    }

    return timeA - timeB;
  });
}

function renderLeaderboard(drivers) {
  raceResults.hidden = drivers.length === 0;
  const sortedDrivers = sortDrivers(drivers);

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

function renderCountdown(remainingSeconds) {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  raceTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderRaceMode(mode) {
  raceMode.textContent = mode;
  raceMode.dataset.mode = mode.toLowerCase();
}
function updateCountdown(state) {
  clearInterval(countdownInterval);
  countdownInterval = null;

  if (state.phase !== "racing" || state.endsAt === null) {
    renderCountdown(0);
    return;
  }

  const clockOffset = state.serverTime - Date.now();

  function tick() {
    const serverNow = Date.now() + clockOffset;
    const remainingSeconds = Math.max(
      0,
      Math.ceil((state.endsAt - serverNow) / 1000),
    );

    renderCountdown(remainingSeconds);

    if (remainingSeconds === 0) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }

  countdownInterval = setInterval(tick, 1000);
  tick();
}
