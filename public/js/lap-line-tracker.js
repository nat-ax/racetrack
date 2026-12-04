import { staffSocket } from "./auth.js";

const sampleRace = {
  name: "Race 1",
  drivers: [{ carNumber: 1 }, { carNumber: 2 }],
};

const activeRaceName = document.getElementById("active-race-name");
const carButtons = document.getElementById("car-buttons");
const crossingStatus = document.getElementById("crossing-status");

activeRaceName.textContent = sampleRace.name;

for (const driver of sampleRace.drivers) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `Car ${driver.carNumber}`;

  button.addEventListener("click", () => {
    crossingStatus.textContent = `Last crossing: Car ${driver.carNumber}`;
    staffSocket.emit("laps:crossing", driver.carNumber, (result) => {
      if (result.error) {
        crossingStatus.textContent = result.error;
        return;
      }

      const fastest =
        result.fastestLapMs === null ? "—" : `${result.fastestLapMs} ms`;

      crossingStatus.textContent = `Car ${result.carNumber} · Lap ${result.currentLap} · Fastest: ${fastest}`;
    });
  });

  carButtons.append(button);
}
