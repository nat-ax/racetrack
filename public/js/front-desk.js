import { staffSocket } from "./auth.js";
import { getAvailableCarNumbers } from "./car-numbers.js";

const addButton = document.getElementById("add-session");
const sessionList = document.getElementById("session-list");
const driversHeading = document.getElementById("drivers-heading");
const driverList = document.getElementById("driver-list");
const driverForm = document.getElementById("add-driver-form");
const driverControls = document.getElementById("add-driver-controls");
const driverNameInput = document.getElementById("driver-name");
const addCarSelect = document.getElementById("add-driver-car");
const driverError = document.getElementById("driver-error");
const sessionFull = document.getElementById("session-full");
const sessionLimitStatus = document.getElementById("session-limit-status");
const publishButton = document.getElementById("publish-session");
const publishStatus = document.getElementById("publish-status");
let selectedSession = null;
let pendingPublish = null;
let publishError = "";
let driverEditor = null;
let maxUpcomingSessions = null;
let upcomingSessionCount = 0;
addButton.addEventListener("click", () => {
  staffSocket.emit("sessions:create");
});

publishButton.addEventListener("click", () => {
  if (!selectedSession || publishButton.disabled || !staffSocket.connected)
    return;

  const request = {
    sessionId: selectedSession.id,
    revision: selectedSession.revision,
  };
  pendingPublish = request;
  publishError = "";
  renderPublishControls();
  staffSocket.emit("sessions:publish", request, (err, result) => {
    if (pendingPublish !== request) return;
    pendingPublish = null;
    if (err || !result) {
      publishError =
        "Publication not confirmed. Check the roster before trying again.";
    } else if (!result.ok) {
      publishError = result.error;
    }
    renderPublishControls();
  });
});

const clearPendingAdd = bindDriverForm(
  driverForm,
  "drivers:add",
  () => (selectedSession ? { sessionId: selectedSession.id } : null),
  resetAddDriverForm,
);
staffSocket.on("sessions:limit", (limit) => {
  maxUpcomingSessions = limit;
  updateSessionCapacity();
});

staffSocket.on("sessions:error", (message) => {
  sessionLimitStatus.textContent = message;
  addButton.disabled = true;
});
staffSocket.on("sessions:upcoming", renderSessions);
staffSocket.on("drivers:error", (message) => {
  driverError.textContent = message;
  driverNameInput.focus();
});
staffSocket.on("disconnect", () => {
  pendingPublish = null;
  publishError = "";
  renderPublishControls();
  maxUpcomingSessions = null;
  updateSessionCapacity();
  clearPendingAdd();
  driverEditor?.clearPendingSave();
});

function renderPublishControls() {
  if (!selectedSession) return;

  const { revision, publishedRevision } = selectedSession;
  const published = publishedRevision === revision;
  publishButton.disabled =
    !staffSocket.connected || !!pendingPublish || published;
  if (published) {
    publishStatus.textContent = "Published";
  } else if (pendingPublish) {
    publishStatus.textContent = "Publishing…";
  } else {
    const status = publishedRevision === null ? "Draft" : "Unpublished changes";
    publishStatus.textContent = publishError
      ? `${status}. ${publishError}`
      : status;
  }
}

function bindDriverForm(form, eventName, getTarget, onSaved) {
  const input = form.querySelector("input");
  const carSelect = form.querySelector("select");
  const error = form.querySelector('[role="status"]');
  let pendingSave = null;

  function clearPendingSave() {
    pendingSave = null;
  }

  input.addEventListener("input", clearPendingSave);
  carSelect.addEventListener("change", clearPendingSave);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const target = getTarget();
    if (pendingSave !== null || target === null) {
      return;
    }

    error.textContent = "";
    const name = input.value.trim();
    if (name === "") {
      error.textContent = "Enter a driver name.";
      input.focus();
      return;
    }
    if ([...name].length > 14) {
      error.textContent = "Driver name must be 14 characters or fewer.";
      input.focus();
      return;
    }

    const request = { ...target, name };
    if (carSelect.value !== "") {
      request.carNumber = Number(carSelect.value);
    }
    pendingSave = request;
    staffSocket.emit(eventName, request, (err, result) => {
      if (pendingSave !== request || !form.isConnected) {
        return;
      }
      clearPendingSave();

      if (err) {
        error.textContent =
          "Save not confirmed. Check the roster before trying again.";
      } else if (result.ok) {
        onSaved();
        return;
      } else {
        error.textContent = result.error;
      }

      if (form.contains(document.activeElement)) {
        input.focus();
      }
    });
  });

  return clearPendingSave;
}

function resetAddDriverForm() {
  clearPendingAdd();
  driverForm.reset();
  addCarSelect.querySelector("option:disabled")?.remove();
  driverError.textContent = "";
}

function renderCarOptions(select, availableCars, currentCarNumber) {
  const selectedCar = select.value;
  const defaultLabel =
    currentCarNumber === undefined
      ? "Auto-assign"
      : `Keep Car ${currentCarNumber}`;
  select.replaceChildren(
    new Option(defaultLabel, "", true),
    ...availableCars.map(
      (number) => new Option(`Car ${number}`, String(number)),
    ),
  );

  if (selectedCar === "" || Number(selectedCar) === currentCarNumber) {
    return;
  }
  if (!availableCars.includes(Number(selectedCar))) {
    const option = new Option(`Car ${selectedCar} (unavailable)`, selectedCar);
    option.disabled = true;
    select.append(option);
  }
  select.value = selectedCar;
}

function renderSessions(sessions) {
  upcomingSessionCount = sessions.length;
  updateSessionCapacity();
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
    selectedSession = null;
    pendingPublish = null;
    driverEditor = null;
    resetAddDriverForm();
    driverList.replaceChildren();
    driversHeading.textContent = "No upcoming sessions";
    driverForm.hidden = true;
    driverControls.hidden = false;
    sessionFull.hidden = true;
    return;
  }

  const session = sessions.find(
    (session) => session.id === selectedSession?.id,
  );
  renderDrivers(session ?? sessions[0]);
}

function renderDrivers(session) {
  if (selectedSession?.id !== session.id) {
    driverEditor = null;
    resetAddDriverForm();
  }
  if (
    selectedSession?.id !== session.id ||
    selectedSession?.revision !== session.revision
  ) {
    pendingPublish = null;
    publishError = "";
  }
  selectedSession = session;
  renderPublishControls();

  for (const button of sessionList.querySelectorAll(".fd-session-button")) {
    button.setAttribute("aria-pressed", button.value === String(session.id));
  }
  driversHeading.textContent = session.name;
  const availableCars = getAvailableCarNumbers(session.drivers);
  renderCarOptions(addCarSelect, availableCars);

  const editIndex = session.drivers.findIndex(
    (driver) => driver.id === driverEditor?.driverId,
  );
  if (editIndex === -1) {
    driverEditor = null;
  } else {
    const { carNumber } = session.drivers[editIndex];
    renderCarOptions(driverEditor.carSelect, availableCars, carNumber);
    driverEditor.carBadge.textContent = `Car ${carNumber}`;
  }
  const editRow = driverEditor?.row;
  const rows = session.drivers.map((driver, index) =>
    index === editIndex ? editRow : createDriverRow(session.id, driver),
  );

  if (editRow?.parentElement === driverList) {
    // Keep the active editor mounted so roster updates preserve focus and text.
    for (const row of [...driverList.children]) {
      if (row !== editRow) row.remove();
    }
    editRow.before(...rows.slice(0, editIndex));
    editRow.after(...rows.slice(editIndex + 1));
  } else {
    driverList.replaceChildren(...rows);
  }
  const isFull = availableCars.length === 0;
  driverForm.hidden = false;
  driverControls.hidden = isFull;
  sessionFull.hidden = !isFull;
}

function createCarNumber(carNumber) {
  const car = document.createElement("span");
  car.className = "fd-car-number";
  car.textContent = `Car ${carNumber}`;
  return car;
}

function createDriverRow(sessionId, driver) {
  const row = document.createElement("li");
  row.dataset.driverId = driver.id;
  const name = document.createElement("span");
  name.className = "fd-driver-name";
  name.textContent = driver.name;
  const actions = document.createElement("div");
  actions.className = "fd-driver-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () =>
    openDriverEditor(sessionId, driver),
  );

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.textContent = "Remove";
  removeButton.addEventListener("click", () => {
    staffSocket.emit("drivers:remove", { sessionId, driverId: driver.id });
  });

  actions.append(editButton, removeButton);
  row.append(name, actions, createCarNumber(driver.carNumber));
  return row;
}

function openDriverEditor(sessionId, driver) {
  const row = document.createElement("li");
  const form = document.createElement("form");
  form.className = "fd-driver-edit";
  const input = document.createElement("input");
  input.type = "text";
  input.required = true;
  input.value = driver.name;
  input.setAttribute("aria-label", `Driver name for ${driver.name}`);
  const carSelect = document.createElement("select");
  carSelect.setAttribute("aria-label", `Car assignment for ${driver.name}`);

  const actions = document.createElement("div");
  actions.className = "fd-driver-edit-actions";
  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.textContent = "Save";
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", closeDriverEditor);

  const error = document.createElement("p");
  error.className = "fd-driver-edit-error";
  error.setAttribute("role", "status");
  actions.append(saveButton, cancelButton);
  form.append(input, carSelect, actions, error);
  const carBadge = createCarNumber(driver.carNumber);
  row.append(form, carBadge);

  const clearPendingSave = bindDriverForm(
    form,
    "drivers:rename",
    () => ({ sessionId, driverId: driver.id }),
    closeDriverEditor,
  );
  driverEditor = {
    driverId: driver.id,
    row,
    carSelect,
    carBadge,
    clearPendingSave,
  };
  renderDrivers(selectedSession);
  input.focus();
  input.select();
}

function closeDriverEditor() {
  const { driverId, row } = driverEditor;
  const restoreFocus = row.contains(document.activeElement);
  driverEditor = null;
  renderDrivers(selectedSession);
  if (restoreFocus) {
    driverList
      .querySelector(`[data-driver-id="${driverId}"] .fd-driver-actions button`)
      ?.focus();
  }
}
function updateSessionCapacity() {
  const isFull =
    maxUpcomingSessions !== null && upcomingSessionCount >= maxUpcomingSessions;

  addButton.disabled = maxUpcomingSessions === null || isFull;

  sessionLimitStatus.textContent = isFull
    ? `Maximum of ${maxUpcomingSessions} upcoming sessions reached.`
    : "";
}
