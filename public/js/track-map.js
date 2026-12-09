import { sortByFastestLap } from "./time.js";

const carColors = [
  "#ff8e99",
  "#85d4ff",
  "#ffd773",
  "#9de1ba",
  "#c2b4ff",
  "#ffb881",
  "#92e2e8",
  "#efb6da",
];

if (typeof document !== "undefined") {
  const { socket } = await import("./public-socket.js");
  const view = createTrackMapView(document.getElementById("track-map"));
  const map = createTrackMapController(view);
  const fullscreenButton = document.getElementById("fullscreen-button");

  function syncVisibility() {
    map.setVisible(!document.hidden);
  }
  document.addEventListener("visibilitychange", syncVisibility);
  syncVisibility();

  fullscreenButton.addEventListener("click", async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  });

  socket.on("race:state", map.render);
  socket.on("disconnect", map.disconnect);
  socket.on("connect_error", map.disconnect);
}

function createTrackMapView(container) {
  const status = container.querySelector("#track-map-status");
  const course = container.querySelector("#track-map-course");
  const layer = container.querySelector(".track-map-cars");
  const cars = new Map();
  let length;

  // Measure the circuit only when the first car needs a position.
  function courseLength() {
    return (length ??= course.getTotalLength());
  }

  function makeCar(carNumber) {
    const marker = document.createElementNS(layer.namespaceURI, "g");
    marker.dataset.carNumber = carNumber;
    marker.style.color = carColors[(carNumber - 1) % carColors.length];
    marker.innerHTML = `
      <title></title>
      <circle class="track-map-pulse" r="21" fill="none" stroke="white" stroke-width="3" opacity="0"/>
      <g class="track-map-body">
        <rect x="-11" y="-12" width="8" height="24" rx="2" fill="#0c0c10"/>
        <rect x="4" y="-12" width="7" height="24" rx="2" fill="#0c0c10"/>
        <path d="M-13 -9h20q8 0 9 7v4q-1 7-9 7h-20q-3 0-3-3V-6q0-3 3-3z"
              fill="currentColor" stroke="#14151a" stroke-width="1.4"/>
      </g>
      <text class="track-map-number" text-anchor="middle" dy=".35em"></text>`;
    marker.querySelector("text").textContent = carNumber;
    layer.append(marker);
    return {
      marker,
      body: marker.querySelector(".track-map-body"),
      pulse: marker.querySelector(".track-map-pulse"),
      highlight: null,
      title: marker.querySelector("title"),
    };
  }

  function setCars(drivers) {
    const roster = new Set(drivers.map((driver) => driver.carNumber));
    for (const [number, car] of cars) {
      if (!roster.has(number)) {
        car.marker.remove();
        cars.delete(number);
      }
    }
    const labels = [];
    for (const { carNumber, driverName, name } of drivers) {
      const car = cars.get(carNumber) ?? makeCar(carNumber);
      cars.set(carNumber, car);
      const label = `Car ${carNumber}, ${driverName ?? name}`;
      car.title.textContent = label;
      labels.push(label);
    }
    container.querySelector("desc").textContent = labels.join(". ");
  }

  function placeCar(carNumber, progress, lane = 0) {
    const car = cars.get(carNumber);
    if (!car) return;
    const lap = courseLength();
    const distance = (((progress % 1) + 1) % 1) * lap;
    const point = course.getPointAtLength(distance);
    const ahead = course.getPointAtLength((distance + 1) % lap);
    const heading = Math.atan2(ahead.y - point.y, ahead.x - point.x);
    const x = point.x - Math.sin(heading) * lane;
    const y = point.y + Math.cos(heading) * lane;
    car.marker.setAttribute("transform", `translate(${x} ${y})`);
    car.body.setAttribute("transform", `rotate(${(heading * 180) / Math.PI})`);
  }

  function cancelHighlight(car) {
    car.highlight?.cancel();
    car.highlight = null;
  }

  function highlightCar(carNumber) {
    const car = cars.get(carNumber);
    if (!car) return;
    layer.append(car.marker);
    cancelHighlight(car);
    car.highlight = car.pulse.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }],
      900,
    );
  }

  return {
    setStatus(message) {
      status.textContent = message;
    },
    setCars,
    placeCar,
    highlightCar,
    clearHighlights() {
      for (const car of cars.values()) cancelHighlight(car);
    },
    gridPosition(index) {
      const row = Math.floor(index / 2);
      const column = index % 2;
      return {
        progress: 1 - (24 + row * 39 + column * 6) / courseLength(),
        lane: column === 0 ? -12 : 12,
      };
    },
    finishPosition(index) {
      return { progress: 1 - (22 + index * 39) / courseLength(), lane: 0 };
    },
  };
}

export function createTrackMapController(view) {
  const cars = new Map();
  let activeId = null;
  let sawIdle = false;
  let visible = true;
  let latestState = null;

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
    view.clearHighlights();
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

  function renderIdle(state) {
    clearRace();
    sawIdle = true;
    if (!state.prevSession) {
      view.setCars([]);
      view.setStatus(
        state.nextSession
          ? `${state.nextSession.name} · Waiting for the start`
          : "No race scheduled",
      );
      return;
    }

    const ranked = [];
    const unranked = [];
    for (const driver of sortByFastestLap(state.lapResults)) {
      if (Number.isFinite(driver.fastestLapMs)) {
        ranked.push(driver);
      } else {
        unranked.push(`#${driver.carNumber}`);
      }
    }
    const status = [
      state.prevSession.name,
      ranked.length ? "Final order" : "No timed laps",
    ];
    if (unranked.length) status.push(`Unranked ${unranked.join(", ")}`);
    view.setStatus(status.join(" · "));
    view.setCars(ranked);
    ranked.forEach(({ carNumber }, index) => {
      const { progress, lane } = view.finishPosition(index);
      view.placeCar(carNumber, progress, lane);
    });
  }

  function render(state) {
    latestState = state;
    if (!visible) return;
    if (state.phase === "idle") {
      renderIdle(state);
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

    for (const { carNumber, currentLap } of state.lapResults) {
      const car = cars.get(carNumber);
      car.queued += currentLap - car.lastLap;
      car.lastLap = currentLap;
      if (car.frame === null && car.queued > 0) {
        car.queued--;
        animateCrossing(car);
      }
    }
  }

  function setVisible(nextVisible) {
    if (visible === nextVisible) return;
    visible = nextVisible;
    if (visible) {
      if (latestState) render(latestState);
    } else {
      // Discard pending crossings. On return, render the newest snapshot as a baseline.
      clearRace();
      sawIdle = false;
    }
  }

  function disconnect() {
    latestState = null;
    clearRace();
    sawIdle = false;
    view.setStatus("Connection lost · Waiting for race data");
    view.setCars([]);
  }

  return { render, setVisible, disconnect };
}
