//example data
const sessions = [
  {
    name: "Race 1",
    drivers: [
      { name: "Nati", carNumber: 1 },
      { name: "Fahti", carNumber: 2 },
    ],
  },
  {
    name: "Race 2",
    drivers: [{ name: "Wei", carNumber: 3 }],
  },
];

const sessionList = document.getElementById("session-list");
const driversHeading = document.getElementById("drivers-heading");
const driverList = document.getElementById("driver-list");

for (const session of sessions) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = session.name;

  button.addEventListener("click", () => {
    renderDrivers(session);
  });

  item.append(button);
  sessionList.append(item);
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

renderDrivers(sessions[0]);
