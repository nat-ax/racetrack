import { staffSocket } from "./auth.js";
import { renderTimer, stopTimer } from "./time.js";

let state = null;

const currentMode = document.getElementById("current-mode");
const timerBox = document.getElementById("timer-box");
const raceTimer = document.getElementById("race-timer");
const errorBanner = document.getElementById("rc-error");

const emptyView = document.getElementById("empty-view");
const emptyTitle = emptyView.querySelector("h2");
const briefingView = document.getElementById("briefing-view");
const controlsView = document.getElementById("controls-view");
const finishView = document.getElementById("finish-view");
const views = [emptyView, briefingView, controlsView, finishView];

const nextSessionName = document.getElementById("next-session-name");
const briefingList = document.getElementById("briefing-list");
const briefingTitle = document.getElementById("briefing-title");
const startRaceBtn = document.getElementById("start-race-btn");

const activeSessionName = document.getElementById("active-session-name");
const modeButtons = document.querySelectorAll(".rc-mode-btn");
const finishedSessionName = document.getElementById("finished-session-name");
const endSessionBtn = document.getElementById("end-session-btn");

function showView(activeView) {
  for (const view of views) {
    view.hidden = view !== activeView;
  }
}

function renderBriefing(session) {
  nextSessionName.textContent = session.name;
  briefingList.replaceChildren();

  for (const [index, driver] of session.drivers.entries()) {
    const item = document.createElement("li");
    item.className = "rc-driver-item";

    const driverIndex = document.createElement("span");
    driverIndex.className = "rc-driver-index";
    driverIndex.textContent = `${index + 1}.`;

    const driverName = document.createElement("span");
    driverName.className = "rc-driver-name";
    driverName.textContent = driver.name;

    const carTag = document.createElement("span");
    carTag.className = "rc-car-tag";
    carTag.textContent = `Car ${driver.carNumber}`;

    item.append(driverIndex, driverName, carTag);
    briefingList.append(item);
  }

  const hasDrivers = session.drivers.length > 0;
  briefingTitle.textContent = hasDrivers
    ? "Next session briefing"
    : "Waiting for drivers";
  startRaceBtn.disabled = !hasDrivers;
}

function renderControls() {
  activeSessionName.textContent = state.activeSession?.name ?? "";

  for (const button of modeButtons) {
    const isCurrentMode = button.dataset.mode === state.mode;
    button.setAttribute("aria-pressed", String(isCurrentMode));
  }
}

function render() {
  currentMode.textContent = state.mode;
  currentMode.dataset.mode = state.mode;
  timerBox.hidden = state.phase === "idle";

  if (state.phase === "racing") {
    showView(controlsView);
    renderControls();
  } else if (state.phase === "finished") {
    showView(finishView);
    finishedSessionName.textContent = state.activeSession?.name ?? "";
  } else if (state.nextSession) {
    showView(briefingView);
    renderBriefing(state.nextSession);
  } else {
    emptyTitle.textContent = state.awaitingPublication
      ? "Waiting for Front Desk to publish"
      : "No upcoming races";
    showView(emptyView);
  }
}

function setErrorMessage(message = "") {
  errorBanner.textContent = message;
  errorBanner.hidden = !message;
}

function handleCommandReply(timeoutError, commandError) {
  if (!staffSocket.connected) return;
  setErrorMessage(timeoutError ? "Command not confirmed." : commandError);
}

startRaceBtn.addEventListener("click", () => {
  if (!staffSocket.connected || !state?.nextSession) return;
  staffSocket.emit(
    "race:start",
    { sessionId: state.nextSession.id, revision: state.nextSession.revision },
    handleCommandReply,
  );
});

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    if (!staffSocket.connected || !state?.activeSession) return;
    staffSocket.emit(
      "race:mode",
      { sessionId: state.activeSession.id, mode: button.dataset.mode },
      handleCommandReply,
    );
  });
}

endSessionBtn.addEventListener("click", () => {
  if (!staffSocket.connected || !state?.activeSession) return;
  staffSocket.emit(
    "race:end",
    { sessionId: state.activeSession.id },
    handleCommandReply,
  );
});

staffSocket.on("race:state", (nextState) => {
  renderTimer(raceTimer, nextState);
  state = nextState;
  render();
});

staffSocket.on("disconnect", () => {
  state = null;
  showView(null);
  timerBox.hidden = true;
  stopTimer();
  setErrorMessage();
});
