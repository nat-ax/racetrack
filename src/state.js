export const duration = process.argv.includes("--dev") ? 60_000 : 600_000;

export const race = {
  phase: "idle", // "idle" | "racing" | "finished"
  mode: "Danger", // "Safe" | "Hazard" | "Danger" | "Finish"
  activeSession: null,
  prevSession: null,
  endsAt: null,
};
// example data
export const upcomingSessions = [
  {
    id: 1,
    name: "Race 1",
    drivers: [
      { id: 1, name: "Natti", carNumber: 1 },
      { id: 2, name: "Fatih", carNumber: 2 },
      { id: 3, name: "Wei", carNumber: 3 },
      { id: 4, name: "Michael Schumacher", carNumber: 4 },
      { id: 5, name: "Lewis Hamilton", carNumber: 5 },
      { id: 6, name: "Juan Manuel Fangio", carNumber: 6 },
      { id: 7, name: "Ayrton Senna", carNumber: 7 },
      { id: 8, name: "Jim Clark", carNumber: 8 },
    ],
  },
  {
    id: 2,
    name: "Race 2",
    drivers: [{ id: 3, name: "Wei", carNumber: 1 }],
  },
];
export const lapStateByCar = new Map();

/**
 * Returns a safe copy of the current race state.
 * @returns {object} Current race state.
 */
export function getState() {
  const copy = structuredClone(race);
  const queueCopy = structuredClone(upcomingSessions);

  return {
    ...copy,
    upcomingSessions: queueCopy,
    durationMs: duration,
    serverTime: Date.now(),
    nextSession: queueCopy[0] ?? null,
  };
}

/**
 * Returns only the state fields needed by unauthenticated public displays.
 * @param {object} [currentState=getState()] - Full race state.
 * @returns {object} Scoped public display state.
 */
export function getPublicState(currentState = getState()) {
  return {
    phase: currentState.phase,
    mode: currentState.mode,
    durationMs: currentState.durationMs,
    serverTime: currentState.serverTime,
    endsAt: currentState.endsAt,
    activeSession: currentState.activeSession,
    prevSession: currentState.activeSession ? null : currentState.prevSession,
    nextSession: currentState.nextSession,
    lapResults: Array.from(lapStateByCar, ([carNumber, car]) => ({
      carNumber,
      driverName: car.driverName,
      currentLap: car.currentLap,
      fastestLapMs: car.fastestLapMs,
    })),
  };
}
