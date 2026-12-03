import { syncScreens } from "../sockets.js";
import { race, lapStateByCar } from "../state.js";

export function registerLapTrackerHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.on("laps:crossing", (carNumber, acknowledge) => {
      if (race.phase === "idle") {
        if (typeof acknowledge === "function") {
          acknowledge({ error: "No active session." });
        }
        return;
      }

      const car = lapStateByCar.get(carNumber);
      if (car === undefined) {
        return;
      }

      const crossedAt = Date.now();
      const previousCrossingAt = car.crossings.at(-1);
      car.crossings.push(crossedAt);
      car.currentLap = car.crossings.length;

      let lapTimeMs = null;

      if (previousCrossingAt !== undefined) {
        lapTimeMs = crossedAt - previousCrossingAt;

        if (car.fastestLapMs === null || lapTimeMs < car.fastestLapMs) {
          car.fastestLapMs = lapTimeMs;
        }
      }

      console.log(`Car ${carNumber}:`, {
        currentLap: car.currentLap,
        lapTimeMs,
        fastestLapMs: car.fastestLapMs,
      });
      syncScreens();
      acknowledge?.({
        carNumber,
        currentLap: car.currentLap,
        fastestLapMs: car.fastestLapMs,
      });
    });
  });
}
