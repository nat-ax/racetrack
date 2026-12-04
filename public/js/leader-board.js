import { socket } from "./public-socket.js";

const fullscreenButton = document.getElementById("fullscreen-button");
const raceTimer = document.getElementById("race-timer");
const tableBody = document.getElementById("leader-board-body"); //for later
const raceMode = document.getElementById("race-mode");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});

socket.on("server:ready", (message) => {
  console.log(message);
});
socket.on("race:state", (state) => {
  // console.log("Received race state:", state);
  // renderLeaderboard(state.lapResults);
  renderRaceMode(state.mode);
  // updateCountdown(state);
});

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

renderCountdown(59);

renderLeaderboard(
  Array.from({ length: 8 }, (_, index) => ({
    carNumber: index + 1,
    driverName: `Driver someone ${index + 1}`,
    fastestLapMs: 12500 + index * 1000,
    currentLap: index + 1,
  }))
);