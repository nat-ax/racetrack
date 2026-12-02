import { formatTime } from "./time.js";

// TODO: Remove sampleQueue once implemented
const sampleQueue = [
  {
    id: "session-1",
    name: "Race 1",
    drivers: [
      { name: "Nati", carNumber: 1 },
      { name: "Fatih", carNumber: 2 },
      { name: "Wei", carNumber: 3 },
    ],
  },
  {
    id: "session-2",
    name: "Race 2",
    drivers: [
      { name: "Kinuski", carNumber: 1 },
      { name: "Smetana", carNumber: 2 },
    ],
  },
];

// TODO: Replace hardcoded values once implemented
const state = {
  phase: "idle", // "idle" | "racing" | "finished"
  mode: "Danger", // "Safe" | "Hazard" | "Danger" | "Finish"
  remainingSeconds: 600,
  activeSession: null,
  nextSession: sampleQueue[0] ?? null,
};

const currentMode = document.getElementById("current-mode");
const timerBox = document.getElementById("timer-box");
const raceTimer = document.getElementById("race-timer");

const emptyView = document.getElementById("empty-view");
const briefingView = document.getElementById("briefing-view");
const controlsView = document.getElementById("controls-view");
const finishView = document.getElementById("finish-view");
const views = [emptyView, briefingView, controlsView, finishView];

const nextSessionName = document.getElementById("next-session-name");
const briefingList = document.getElementById("briefing-list");
const briefingHint = document.getElementById("briefing-hint");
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
  briefingHint.hidden = hasDrivers;
  startRaceBtn.disabled = !hasDrivers;
}

function renderControls() {
  activeSessionName.textContent = state.activeSession.name;

  for (const button of modeButtons) {
    const isCurrentMode = button.dataset.mode === state.mode;
    button.setAttribute("aria-pressed", String(isCurrentMode));
  }
}

function render() {
  currentMode.textContent = state.mode;
  currentMode.dataset.mode = state.mode;

  timerBox.hidden = state.phase === "idle";
  raceTimer.textContent = formatTime(state.remainingSeconds);

  if (state.phase === "racing") {
    showView(controlsView);
    renderControls();
  } else if (state.phase === "finished") {
    showView(finishView);
    finishedSessionName.textContent = state.activeSession.name;
  } else if (state.nextSession) {
    showView(briefingView);
    renderBriefing(state.nextSession);
  } else {
    showView(emptyView);
  }
}

// TODO: Replace with staffSocket connection
startRaceBtn.addEventListener("click", () => {
  if (!state.nextSession || state.nextSession.drivers.length === 0) return;

  sampleQueue.shift();
  state.activeSession = state.nextSession;
  state.nextSession = sampleQueue[0] ?? null;
  state.phase = "racing";
  state.mode = "Safe";
  state.remainingSeconds = 600;
  render();
});

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    if (state.phase !== "racing") return;

    state.mode = button.dataset.mode;
    if (state.mode === "Finish") {
      state.phase = "finished";
      state.remainingSeconds = 0;
    }
    render();
  });
}

endSessionBtn.addEventListener("click", () => {
  if (state.phase !== "finished") return;

  state.activeSession = null;
  state.phase = "idle";
  state.mode = "Danger";
  render();
});

render();
