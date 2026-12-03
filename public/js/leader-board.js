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

// TODO: Replace mock data with live race data from Socket.IO.
//!!!!
const mockDrivers = [
  {
    carNumber: 3,
    driverName: "Alex Morgan",
    fastestLap: 42351,
    currentLap: 5,
  },
  {
    carNumber: 7,
    driverName: "Emma Wilson",
    fastestLap: 43128,
    currentLap: 4,
  },
  {
    carNumber: 1,
    driverName: "Daniel Smith",
    fastestLap: 41250,
    currentLap: 5,
  },
  {
    carNumber: 5,
    driverName: "Sarah Johnson",
    fastestLap: null,
    currentLap: 1,
  },
];
function formatLapTime(milliseconds) {
  if (milliseconds === null) {
    return "—";
  }

  const minutes = Math.floor(milliseconds / 60000);
  const seconds = Math.floor((milliseconds % 60000) / 1000);
  const ms = milliseconds % 1000;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}
// console.log(formatLapTime(42351));
// console.log(formatLapTime(65123));
// console.log(formatLapTime(null));
function sortDrivers(drivers) {
  return [...drivers].sort((a, b) => {
    const timeA = a.fastestLap ?? Infinity;
    const timeB = b.fastestLap ?? Infinity;

    if (timeA === timeB) {
      return a.carNumber - b.carNumber;
    }

    return timeA - timeB;
  });
}
// console.table(sortDrivers(mockDrivers));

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

// when Race Controller starts race this will triggered
// I thought about using setinterval here when I get race start but there are
// scenarios where the race can be paused or stopped or interrupted
// or race can finish earlier than expected so I think it's better to get the remaining time from the server
function renderCountdown(remainingSeconds) {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  raceTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
// socket.on("race:timer", (remainingSeconds) => {
//   renderCountdown(remainingSeconds);
// });

// TODO: should I do string check / only hazard safe danger and finish?
function renderRaceMode(mode) {
  raceMode.textContent = mode.toLowerCase();
  raceMode.dataset.mode = mode.toLowerCase();
}
// socket.on("race:mode", (mode) => {
//   renderRaceMode(mode);
// });

// TODO: Remove mock rendering when live race data is available.
renderLeaderboard(mockDrivers);

renderCountdown(59);

renderRaceMode("Danger");
