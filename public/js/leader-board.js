const fullscreenButton = document.getElementById("fullscreen-button");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});
import { socket } from "./public-socket.js";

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
const tableBody = document.getElementById("leader-board-body"); //for later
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
    return (a.fastestLap ?? Infinity) - (b.fastestLap ?? Infinity);
  });
}
// console.table(sortDrivers(mockDrivers));

function renderLeaderboard(drivers) {
  const sortedDrivers = sortDrivers(drivers);

  tableBody.replaceChildren();

  sortedDrivers.forEach((driver, index) => {
    const row = document.createElement("tr");

    const values = [
      driver.fastestLap === null ? "—" : index + 1,
      driver.carNumber,
      driver.driverName,
      formatLapTime(driver.fastestLap),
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
renderLeaderboard(mockDrivers);
