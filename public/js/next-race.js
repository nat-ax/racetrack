import { socket } from "./public-socket.js";

const fullscreenButton = document.getElementById("fullscreen-button");
const sessionName = document.getElementById("session-name");
const tableBody = document.getElementById("next-race-body");
const paddockMessage = document.getElementById("paddock-message");
const connectionStatus = document.getElementById("connection-status");

fullscreenButton.addEventListener("click", async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
});

socket.on("race:state", (state) => {
  renderNextRace(state.nextSession);
  paddockMessage.hidden = state.phase !== "idle" || !state.nextSession;
  connectionStatus.hidden = true;
});
socket.on("race:state", (state) => {
  console.log("Received state:", state);

  renderNextRace(state.nextSession);
  paddockMessage.hidden = state.phase !== "idle" || !state.nextSession;
  connectionStatus.hidden = true;
});
socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);

function handleConnectionLoss() {
  connectionStatus.hidden = false;
  paddockMessage.hidden = true;
}

function renderNextRace(session) {
  tableBody.replaceChildren();

  if (!session) {
    sessionName.textContent = "No upcoming races";
    return;
  }

  sessionName.textContent = session.name;

  session.drivers.forEach((driver) => {
    const row = document.createElement("tr");

    const values = [driver.carNumber, driver.name];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    tableBody.appendChild(row);
  });
}
