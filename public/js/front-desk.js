import { staffSocket } from "./auth.js";

const addButton = document.getElementById("add-session");
const sessionList = document.getElementById("session-list");
const driversHeading = document.getElementById("drivers-heading");
const driverList = document.getElementById("driver-list");
const driverForm = document.getElementById("add-driver-form");
const driverNameInput = document.getElementById("driver-name");
const driverSubmitButton = driverForm.querySelector('button[type="submit"]');
const cancelDriverEditButton = document.getElementById("cancel-driver-edit");
const driverError = document.getElementById("driver-error");

let selectedSessionId = null;
let editingDriverId = null;
// Only a reply for the current form revision can update the form.
let driverFormRevision = 0;
let pendingDriverRequestId = null;

addButton.addEventListener("click", () => {
  staffSocket.emit("sessions:create");
});

driverNameInput.addEventListener("input", () => {
  driverFormRevision += 1;
});

cancelDriverEditButton.addEventListener("click", () => {
  resetDriverForm();
  driverNameInput.focus();
});

driverForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (pendingDriverRequestId === driverFormRevision) {
    return;
  }
  driverError.textContent = "";

  const name = driverNameInput.value.trim();
  if (selectedSessionId === null) {
    return;
  }

  if (name === "") {
    driverError.textContent = "Enter a driver name.";
    driverNameInput.focus();
    return;
  }

  driverFormRevision += 1;
  const request = {
    sessionId: selectedSessionId,
    name,
    requestId: driverFormRevision,
  };
  pendingDriverRequestId = request.requestId;

  if (editingDriverId !== null) {
    staffSocket.emit("drivers:rename", {
      ...request,
      driverId: editingDriverId,
    });
    return;
  }

  staffSocket.emit("drivers:add", request);
});

staffSocket.on("sessions:upcoming", renderSessions);
staffSocket.on("drivers:error", showDriverError);
staffSocket.on("drivers:renamed", handleDriverSaved);
staffSocket.on("drivers:added", handleDriverSaved);
staffSocket.on("drivers:save-error", ({ requestId, message }) => {
  if (finishDriverRequest(requestId)) {
    showDriverError(message);
  }
});
staffSocket.on("disconnect", () => {
  pendingDriverRequestId = null;
});

function handleDriverSaved(requestId) {
  if (finishDriverRequest(requestId)) {
    resetDriverForm();
  }
}

function finishDriverRequest(requestId) {
  if (requestId !== pendingDriverRequestId) {
    return false;
  }
  pendingDriverRequestId = null;
  return requestId === driverFormRevision;
}

function showDriverError(message) {
  driverError.textContent = message;
  driverNameInput.focus();
}

function resetDriverForm() {
  driverFormRevision += 1;
  editingDriverId = null;
  driverNameInput.value = "";
  driverError.textContent = "";
  driverSubmitButton.textContent = "Add Driver";
  cancelDriverEditButton.hidden = true;
}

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
    selectedSessionId = null;
    resetDriverForm();
    driverList.replaceChildren();
    driversHeading.textContent = "No upcoming sessions";
    driverForm.hidden = true;
    return;
  }

  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId,
  );

  renderDrivers(selectedSession ?? sessions[0]);
}

function renderDrivers(session) {
  const editingDriverWasRemoved =
    editingDriverId !== null &&
    !session.drivers.some((driver) => driver.id === editingDriverId);

  if (selectedSessionId !== session.id || editingDriverWasRemoved) {
    resetDriverForm();
  }
  selectedSessionId = session.id;
  driversHeading.textContent = `Drivers — ${session.name}`;
  driverList.replaceChildren();
  for (const driver of session.drivers) {
    const item = document.createElement("li");
    item.textContent = `${driver.name} · Car ${driver.carNumber}`;

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => {
      driverFormRevision += 1;
      editingDriverId = driver.id;
      driverNameInput.value = driver.name;
      driverSubmitButton.textContent = "Save Name";
      cancelDriverEditButton.hidden = false;
    });

    const removeDriverButton = document.createElement("button");
    removeDriverButton.type = "button";
    removeDriverButton.textContent = "Remove";
    removeDriverButton.addEventListener("click", () => {
      staffSocket.emit("drivers:remove", {
        sessionId: session.id,
        driverId: driver.id,
      });
    });

    item.append(editButton, removeDriverButton);
    driverList.append(item);
  }
  driverForm.hidden = false;
}
