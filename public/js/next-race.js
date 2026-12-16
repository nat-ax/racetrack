import { socket } from "./public-socket.js";

const maxRows = 8;

const sessionName = document.getElementById("session-name");
const tableBody = document.getElementById("next-race-body");
const paddockMessage = document.getElementById("paddock-message");
const connectionStatus = document.getElementById("connection-status");

renderNextRace(null, "Loading next race…");

socket.on("race:state", (state) => {
  renderNextRace(
    state.nextSession,
    state.awaitingPublication
      ? "Waiting for Front Desk to publish"
      : "No upcoming races",
  );
  paddockMessage.hidden =
    state.phase !== "idle" ||
    !state.nextSession ||
    state.nextSession.drivers.length === 0;
  connectionStatus.hidden = true;
});
socket.on("disconnect", handleConnectionLoss);
socket.on("connect_error", handleConnectionLoss);

function handleConnectionLoss() {
  connectionStatus.hidden = false;
  paddockMessage.hidden = true;
  renderNextRace(null, "Loading next race…");
}

function renderNextRace(session, emptyLabel) {
  tableBody.replaceChildren();
  sessionName.textContent = session ? session.name : emptyLabel;

  const drivers = session?.drivers ?? [];

  for (let index = 0; index < maxRows; index++) {
    const driver = drivers[index];
    const row = document.createElement("tr");
    const values = driver ? [driver.carNumber, driver.name] : ["", ""];

    if (!driver) {
      row.className = "is-empty";
    }

    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }

    tableBody.appendChild(row);
  }
}
