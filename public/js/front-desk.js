//example data
const sessions = [
  {
    name: "Race 1",
    drivers: [
      { name: "Nati", carNumber: 1 },
      { name: "Fahti", carNumber: 2 },
    ],
  },
];

const sessionList = document.getElementById("session-list");

for (const session of sessions) {
  const item = document.createElement("li");
  item.textContent = session.name;
  sessionList.append(item);
}

const selectedSession = sessions[0];
const driversHeading = document.getElementById("drivers-heading");
const driverList = document.getElementById("driver-list");

driversHeading.textContent = `Drivers — ${selectedSession.name}`;
for (const driver of selectedSession.drivers) {
  const item = document.createElement("li");
  item.textContent = `${driver.name} · Car ${driver.carNumber}`;
  driverList.append(item);
}
