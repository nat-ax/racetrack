const fullscreenButton = document.getElementById("fullscreen-button");

if (fullscreenButton) {
  if (!document.fullscreenEnabled) {
    fullscreenButton.hidden = true;
  } else {
    fullscreenButton.addEventListener("click", async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.error("Fullscreen request failed:", error);
      }
    });
  }
}
