import { createRaceMapView } from "./race-map-view.js";

export function createRaceMap(container) {
  const status = container.querySelector("#race-map-status");
  const view = createRaceMapView(container.querySelector("#race-map-diagram"));
  return createRaceMapController({
    ...view,
    setStatus(message) {
      status.textContent = message;
      container.hidden = !message;
    },
  });
}

export function createRaceMapController(view) {
  const cars = new Map();
  let activeId = null;
  let sawIdle = false;

  // Reserve separate stretches of track so parked markers stay readable.
  function chooseDestination(car) {
    const sectors = 12;
    const taken = new Set(Array.from(cars.values(), (other) => other.sector));
    const free = Array.from({ length: sectors }, (_, i) => i).filter(
      (sector) => !taken.has(sector),
    );
    car.sector = free[Math.floor(Math.random() * free.length)];
    return (car.sector + 1 + Math.random() * 0.25) / (sectors + 1);
  }

  function clearRace() {
    for (const car of cars.values()) {
      if (car.frame !== null) cancelAnimationFrame(car.frame);
    }
    cars.clear();
    activeId = null;
  }

  // Progress 1 is the lap line. Travel forwards to it, then on to a free spot.
  function animateCrossing(car, gridDelay = null) {
    const opening = gridDelay !== null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const approachMs = opening ? 460 : 850;
    const departMs = 1050;
    const destination = chooseDestination(car);
    let startedAt;
    let crossed = false;

    function step(now) {
      startedAt ??= now;
      const elapsed = now - startedAt - (gridDelay ?? 0);
      const approach = Math.max(0, elapsed / approachMs);
      const depart = Math.max(0, (elapsed - approachMs) / departMs);
      if (approach >= 1 && !crossed) {
        crossed = true;
        if (!opening) view.highlightCar(car.number);
      }

      if (depart >= 1) {
        car.progress = destination;
        car.lane = 0;
        view.placeCar(car.number, destination, 0);
        car.frame = null;
        if (car.queued > 0) {
          car.queued--;
          animateCrossing(car);
        }
        return;
      }

      if (reduced) {
        if (crossed) view.placeCar(car.number, 1, car.lane);
      } else if (approach < 1) {
        view.placeCar(
          car.number,
          car.progress + (1 - car.progress) * approach,
          car.lane,
        );
      } else {
        const eased = depart * (2 - depart);
        view.placeCar(
          car.number,
          1 + destination * eased,
          car.lane * (1 - eased),
        );
      }
      car.frame = requestAnimationFrame(step);
    }
    car.frame = requestAnimationFrame(step);
  }

  function renderIdle(state, sortedDrivers) {
    clearRace();
    sawIdle = true;
    const final = Boolean(state.prevSession);
    const session = state.prevSession ?? state.nextSession;
    const drivers = final ? sortedDrivers : (session?.drivers ?? []);
    view.setStatus(
      drivers.length
        ? `${session.name} · ${final ? "Final order" : "Starting grid"}`
        : "",
    );
    view.setCars(drivers);
    drivers.forEach(({ carNumber }, index) => {
      const { progress, lane } = final
        ? view.finishPosition(index)
        : view.gridPosition(index);
      view.placeCar(carNumber, progress, lane);
    });
  }

  function render(state, sortedDrivers) {
    if (state.phase === "idle") {
      renderIdle(state, sortedDrivers);
      return;
    }

    const session = state.activeSession;
    const finishFlag = state.phase === "finished" ? "Finish flag · " : "";
    view.setStatus(`${session.name} · ${finishFlag}Simulated positions`);
    if (session.id !== activeId) {
      clearRace();
      activeId = session.id;
      view.setCars(state.lapResults);
      state.lapResults.forEach(({ carNumber, currentLap }, index) => {
        const { progress, lane } = view.gridPosition(index);
        const car = {
          number: carNumber,
          lastLap: currentLap,
          progress,
          lane,
          frame: null,
          queued: 0,
          sector: null,
        };
        cars.set(carNumber, car);
        if (sawIdle && state.phase === "racing") {
          view.placeCar(carNumber, progress, lane);
          animateCrossing(car, 450 + index * 95);
        } else {
          // A display joining mid-race starts at the latest lap count.
          car.progress = chooseDestination(car);
          car.lane = 0;
          view.placeCar(carNumber, car.progress, 0);
        }
      });
      sawIdle = false;
      return;
    }

    for (const { carNumber, currentLap } of sortedDrivers) {
      const car = cars.get(carNumber);
      car.queued += currentLap - car.lastLap;
      car.lastLap = currentLap;
      if (car.frame === null && car.queued > 0) {
        car.queued--;
        animateCrossing(car);
      }
    }
  }

  function disconnect() {
    clearRace();
    sawIdle = false;
    view.setStatus("");
    view.setCars([]);
  }

  return { render, disconnect };
}
