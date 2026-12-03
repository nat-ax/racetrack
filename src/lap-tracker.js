const lapStateByCar = new Map([
  [1, { driverName: "Nati", crossings: [], currentLap: 0, fastestLapMs: null }],
  [
    2,
    { driverName: "Fatih", crossings: [], currentLap: 0, fastestLapMs: null },
  ],
]);

export function getLapResults() {
  return Array.from(lapStateByCar, ([carNumber, car]) => ({
    carNumber,
    driverName: car.driverName,
    currentLap: car.currentLap,
    fastestLapMs: car.fastestLapMs,
  }));
}

export function registerLapTrackerHandlers(namespace) {
  namespace.on("connection", (socket) => {
    socket.on("laps:crossing", (carNumber, acknowledge) => {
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
      namespace.server.emit("laps:results", getLapResults());
      if (typeof acknowledge === "function") {
        acknowledge({
          carNumber,
          currentLap: car.currentLap,
          fastestLapMs: car.fastestLapMs,
        });
      }
    });
  });
}
