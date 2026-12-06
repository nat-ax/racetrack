import { syncScreens } from "../sockets.js";
import { getState, race, lapStateByCar } from "../state.js";

export function registerLapTrackerHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.emit("race:state", getState());
    socket.on("laps:crossing", (request, acknowledge) => {
      const reply = typeof acknowledge === "function" ? acknowledge : undefined;

      if (race.phase === "idle") {
        reply?.({
          error: race.prevSession
            ? "The race session has ended."
            : "No active race session.",
        });
        return;
      }

      if (request?.sessionId !== race.activeSession.id) {
        reply?.({ error: "That race session is no longer active." });
        return;
      }

      const carNumber = request.carNumber;
      const car = lapStateByCar.get(carNumber);
      if (car === undefined) {
        reply?.({ error: "That car is not in the current race." });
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
      reply?.({
        carNumber,
        currentLap: car.currentLap,
        fastestLapMs: car.fastestLapMs,
      });
    });
  });
}
