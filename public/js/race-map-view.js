// The closed path starts at the lap line and travels right along the home straight.
const circuit = `M420 202 H514 Q543 202 561 181 L590 146
  Q612 119 592 95 L564 64 Q545 43 523 56 L469 86
  Q450 97 430 88 L354 51 Q339 44 318 44 H254 Q228 44 211 62
  L178 96 Q164 111 144 107 L111 101 Q91 97 75 113 L51 139
  Q30 162 53 185 Q69 202 98 202 H420 Z`;

const colors = [
  "#ff8e99",
  "#85d4ff",
  "#ffd773",
  "#9de1ba",
  "#c2b4ff",
  "#ffb881",
  "#92e2e8",
  "#efb6da",
];

export function createRaceMapView(container) {
  container.classList.add("race-map-diagram");
  container.innerHTML = `
    <svg viewBox="0 0 640 260" role="img">
      <title>Track map and car positions</title>
      <desc></desc>
      <defs>
        <path id="race-map-course" d="${circuit}" />
        <pattern id="race-map-checks" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#f3f3f3"/>
          <path d="M0 0h4v4H0z M4 4h4v4H4z" fill="#222429"/>
        </pattern>
      </defs>
      <g fill="none" stroke-linejoin="round">
        <use href="#race-map-course" stroke="#5f6065" stroke-width="48"/>
        <use href="#race-map-course" stroke="#282b30" stroke-width="44"/>
        <use href="#race-map-course" stroke="#4d5056" stroke-width="1.5" stroke-dasharray="6 9"/>
      </g>
      <rect x="416" y="179" width="8" height="46" fill="url(#race-map-checks)"/>
      <path d="M420 228v10h12" fill="none" stroke="#ed6d78" stroke-width="2"/>
      <text x="439" y="244" class="race-map-line-label">Lap line</text>
      <path d="M468 221h24l-5 -4m5 4-5 4" fill="none" stroke="#bcbcbc" stroke-width="2"/>
      <g class="race-map-cars"></g>
    </svg>`;
  const course = container.querySelector("#race-map-course");
  const layer = container.querySelector(".race-map-cars");
  const cars = new Map();
  let length;

  // The section is hidden until it receives its first race state.
  function courseLength() {
    return (length ??= course.getTotalLength());
  }

  function makeCar(carNumber) {
    const marker = document.createElementNS(layer.namespaceURI, "g");
    marker.dataset.carNumber = carNumber;
    marker.style.color = colors[(carNumber - 1) % colors.length];
    marker.innerHTML = `
      <title></title>
      <circle class="race-map-pulse" r="21" fill="none" stroke="white" stroke-width="3" opacity="0"/>
      <g class="race-map-body">
        <rect x="-11" y="-12" width="8" height="24" rx="2" fill="#0c0c10"/>
        <rect x="4" y="-12" width="7" height="24" rx="2" fill="#0c0c10"/>
        <path d="M-13 -9h20q8 0 9 7v4q-1 7-9 7h-20q-3 0-3-3V-6q0-3 3-3z"
              fill="currentColor" stroke="#14151a" stroke-width="1.4"/>
      </g>
      <text class="race-map-number" text-anchor="middle" dy=".35em"></text>`;
    marker.querySelector("text").textContent = carNumber;
    layer.append(marker);
    return {
      marker,
      body: marker.querySelector(".race-map-body"),
      pulse: marker.querySelector(".race-map-pulse"),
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

  function highlightCar(carNumber) {
    const car = cars.get(carNumber);
    if (!car) return;
    layer.append(car.marker);
    car.pulse.getAnimations().forEach((animation) => animation.cancel());
    car.pulse.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }],
      900,
    );
  }

  return {
    setCars,
    placeCar,
    highlightCar,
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
