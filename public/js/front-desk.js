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
// Only the pending request for the current draft can update the form.
let pendingDriverSave = null;

addButton.addEventListener("click", () => {
  staffSocket.emit("sessions:create");
});

driverNameInput.addEventListener("input", () => {
  pendingDriverSave = null;
});

cancelDriverEditButton.addEventListener("click", () => {
  resetDriverForm();
  driverNameInput.focus();
});

driverForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (pendingDriverSave !== null) {
    return;
  }
  driverError.textContent = "";

  const name = driverNameInput.value.trim();
  if (selectedSessionId === null) {
    return;
  }

  if (name === "") {
    showDriverError("Enter a driver name.");
    return;
  }

  const request = { sessionId: selectedSessionId, name };
  let eventName = "drivers:add";
  if (editingDriverId !== null) {
    eventName = "drivers:rename";
    request.driverId = editingDriverId;
  }

  pendingDriverSave = request;
  staffSocket.emit(eventName, request, (err, result) => {
    if (pendingDriverSave !== request) {
      return;
    }
    pendingDriverSave = null;

    if (err) {
      showDriverError(
        "Save not confirmed. Check the roster before trying again.",
      );
      return;
    }

    if (result.ok) {
      resetDriverForm();
    } else {
      showDriverError(result.error);
    }
  });
});

staffSocket.on("sessions:upcoming", renderSessions);
staffSocket.on("drivers:error", showDriverError);
staffSocket.on("disconnect", () => {
  pendingDriverSave = null;
});

function showDriverError(message) {
  driverError.textContent = message;
  driverNameInput.focus();
}

function resetDriverForm() {
  pendingDriverSave = null;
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
    button.className = "fd-session-button";
    button.type = "button";
    button.value = String(session.id);
    button.textContent = session.name;
    button.setAttribute("aria-controls", "current-session");

    button.addEventListener("click", () => {
      renderDrivers(session);
    });

    const removeButton = document.createElement("button");
    removeButton.className = "fd-session-remove";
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
  for (const button of sessionList.querySelectorAll(".fd-session-button")) {
    button.setAttribute("aria-pressed", button.value === String(session.id));
  }
  driversHeading.textContent = session.name;
  driverList.replaceChildren();
  for (const driver of session.drivers) {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.className = "fd-driver-name";
    name.textContent = driver.name;
    const car = document.createElement("span");
    car.className = "fd-car-number";
    car.textContent = `Car ${driver.carNumber}`;
    const actions = document.createElement("div");
    actions.className = "fd-driver-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => {
      pendingDriverSave = null;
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

    actions.append(editButton, removeDriverButton);
    item.append(name, actions, car);
    driverList.append(item);
  }
  driverForm.hidden = false;
}
