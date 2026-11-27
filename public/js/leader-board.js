const fullscreenButton = document.getElementById("fullscreen-button");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});
// const tableBody = document.getElementById("leader-board-body"); for later
