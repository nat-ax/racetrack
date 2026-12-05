import { socket } from "./public-socket.js";
const fullscreenButton = document.getElementById("fullscreen-button");
const raceFlag = document.getElementById("race-flag");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});
socket.on("race:state", (state) => {
  // console.log("Received race state:", state);
  renderRaceMode(state.mode);
});
socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);

function handleConnectionLoss() {
  renderRaceMode("Danger");
}
function renderRaceMode(mode) {
  raceFlag.dataset.mode = mode.toLowerCase();
}
