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
