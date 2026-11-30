const fullscreenButton = document.getElementById("fullscreen-button");
const raceFlag = document.getElementById("race-flag");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});
function renderRaceMode(mode) {
  raceFlag.dataset.mode = mode.toLowerCase();
}

// TODO: Replace mock mode with live Socket.IO data.
// socket.on("raceMode", (mode) => {
//   renderRaceMode(mode);
// });
renderRaceMode("Finish");
