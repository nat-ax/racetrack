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
  renderRaceMode(state.mode);
});
function renderRaceMode(mode) {
  raceFlag.dataset.mode = mode.toLowerCase();
}

// renderRaceMode("Finish");
