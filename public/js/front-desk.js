import { staffSocket } from "./auth.js";

const addButton = document.getElementById("add-session");
addButton.addEventListener("click", () => {
  staffSocket.emit("sessions:create");
});

staffSocket.on("sessions:upcoming", (sessions) => {
  renderSessions(sessions);
});

const sessionList = document.getElementById("session-list");
const driversHeading = document.getElementById("drivers-heading");
const driverList = document.getElementById("driver-list");

function renderSessions(sessions) {
  sessionList.replaceChildren();
  for (const session of sessions) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = session.name;

    button.addEventListener("click", () => {
      renderDrivers(session);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", () => {
      staffSocket.emit("sessions:remove", session.id);
    });

    item.append(button);
    item.append(removeButton);
    sessionList.append(item);
  }

  if (sessions.length === 0) {
    driverList.replaceChildren();
    driversHeading.textContent = "No upcoming sessions";
    return;
  }
  renderDrivers(sessions[0]);
}

function renderDrivers(session) {
  driversHeading.textContent = `Drivers — ${session.name}`;
  driverList.replaceChildren();
  for (const driver of session.drivers) {
    const item = document.createElement("li");
    item.textContent = `${driver.name} · Car ${driver.carNumber}`;
    driverList.append(item);
  }
}
