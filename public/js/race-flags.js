import { socket } from "./public-socket.js";
const raceFlag = document.getElementById("race-flag");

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
