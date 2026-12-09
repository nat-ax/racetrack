import assert from "node:assert/strict";
import { test } from "node:test";
import { createTrackMapController } from "../public/js/track-map.js";
import { sortByFastestLap } from "../public/js/time.js";

const field = {
  id: 1,
  name: "Race 1",
  drivers: [
    { id: 1, carNumber: 3, name: "Wei" },
    { id: 2, carNumber: 8, name: "Natti" },
  ],
};

function results(firstLap, secondLap) {
  return field.drivers.map(({ carNumber, name }, index) => ({
    carNumber,
    driverName: name,
    currentLap: [firstLap, secondLap][index],
    fastestLapMs: null,
  }));
}

function live(phase, lapResults) {
  return {
    phase,
    mode: phase === "finished" ? "Finish" : "Safe",
    activeSession: field,
    nextSession: null,
    prevSession: null,
    lapResults,
  };
}

function mapDisplay(t) {
  const frames = new Map();
  let frameId = 0;
  let now = 0;
  t.mock.method(Math, "random", () => 0.5);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.requestAnimationFrame = (callback) => {
    frames.set(++frameId, callback);
    return frameId;
  };
  globalThis.cancelAnimationFrame = (id) => frames.delete(id);
  t.after(() => {
    delete globalThis.matchMedia;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });

  const positions = new Map();
  const passedLine = [];
  const crossings = [];
  const highlights = new Set();
  const view = {
    setCars(drivers) {
      positions.clear();
      for (const { carNumber } of drivers) positions.set(carNumber, null);
    },
    setStatus(message) {
      this.status = message;
    },
    gridPosition: (index) => ({ progress: 0.95, lane: index }),
    finishPosition: (index) => ({ progress: 0.98 - index * 0.04, lane: 0 }),
    placeCar(car, progress, lane = 0) {
      const previous = positions.get(car)?.progress;
      if (previous % 1 > 0.9 && progress % 1 < 0.1) passedLine.push(car);
      positions.set(car, { progress, lane });
    },
    highlightCar(car) {
      highlights.add(car);
      crossings.push(car);
    },
    clearHighlights: () => highlights.clear(),
  };

  function step() {
    now += 50;
    const batch = [...frames.values()];
    frames.clear();
    for (const callback of batch) callback(now);
  }

  function advance() {
    for (let i = 0; frames.size && i < 300; i++) step();
    assert.equal(frames.size, 0, "animations should settle");
  }

  return {
    map: createTrackMapController(view),
    advance,
    step,
    crossings,
    highlights,
    passedLine,
    positions,
    view,
  };
}

test("start animation leaves official laps untouched and Finish still accepts crossings", (t) => {
  const { map, advance, step, crossings, passedLine, positions, view } =
    mapDisplay(t);
  const laps = results(0, 0);
  for (const nextSession of [null, { ...field, drivers: [] }, field]) {
    map.render({
      phase: "idle",
      prevSession: null,
      nextSession,
      lapResults: [],
    });
    assert.equal(positions.size, 0);
  }

  map.render(live("racing", laps));
  assert.deepEqual(positions.get(3), view.gridPosition(0));
  assert.deepEqual(positions.get(8), view.gridPosition(1));
  advance();
  assert.deepEqual(laps, results(0, 0));
  assert.deepEqual(passedLine, [3, 8]);
  assert.notDeepEqual(positions.get(3), positions.get(8));
  crossings.length = 0;

  map.render(live("finished", laps));
  const lastLaps = results(0, 1);
  map.render(live("finished", lastLaps));
  map.render(live("finished", lastLaps));
  const timedLaps = results(0, 2);
  timedLaps[1].fastestLapMs = 65000;
  map.render(live("finished", timedLaps));
  advance();
  assert.deepEqual(crossings, [8, 8]);

  const parked = positions.get(3);
  const finalLaps = [{ ...timedLaps[0], currentLap: 1 }, timedLaps[1]];
  map.render(live("finished", finalLaps));
  step();
  step();
  assert.notDeepEqual(positions.get(3), parked);

  const nextSession = { id: 2, name: "Race 2", drivers: [field.drivers[0]] };
  map.render({
    phase: "idle",
    prevSession: field,
    nextSession,
    lapResults: finalLaps,
  });
  advance();
  assert.deepEqual(positions.get(8), view.finishPosition(0));
  assert.equal(positions.has(3), false);
  assert.equal(view.status, "Race 1 · Final order · Unranked #3");
  assert.deepEqual(crossings, [8, 8]);

  const nextLaps = [laps[0]];
  map.render({ ...live("racing", nextLaps), activeSession: nextSession });
  assert.deepEqual([...positions.keys()], [3]);
  assert.deepEqual(positions.get(3), view.gridPosition(0));
  advance();
  assert.deepEqual(crossings, [8, 8]);
});

test("ending a session without a timed lap leaves the winner's spot empty", (t) => {
  const { map, positions, view } = mapDisplay(t);
  const laps = results(1, 0);
  map.render(live("finished", laps));
  assert.equal(positions.size, 2);

  map.render({ phase: "idle", prevSession: field, lapResults: laps });
  assert.equal(view.status, "Race 1 · No timed laps · Unranked #3, #8");
  assert.equal(positions.size, 0);
});

test("a reconnect takes the current laps as its baseline", (t) => {
  const { map, advance, crossings, positions } = mapDisplay(t);
  const laps = results(3, 2);
  map.render(live("racing", laps));
  advance();
  map.disconnect();
  assert.equal(positions.size, 0);

  const afterReconnect = results(4, 3);
  map.render(live("finished", afterReconnect));
  advance();
  assert.deepEqual(crossings, []);

  const newCrossing = results(5, 3);
  map.render(live("finished", newCrossing));
  advance();
  assert.deepEqual(crossings, [3]);
});

test("returning to the tab skips old crossings and animates the next one", (t) => {
  const { map, advance, step, crossings, passedLine } = mapDisplay(t);
  map.render(live("racing", results(0, 0)));
  map.render(live("racing", results(1, 0)));
  step();
  map.setVisible(false);
  for (let lap = 1; lap <= 5; lap++) {
    map.render(live("finished", results(1, lap)));
  }
  map.setVisible(true);
  advance();
  assert.deepEqual(passedLine, []);
  assert.deepEqual(crossings, []);

  map.render(live("finished", results(1, 6)));
  advance();
  assert.deepEqual(crossings, [8]);
});

test("a disconnect discards the snapshot received by a hidden tab", (t) => {
  const { map, advance, positions, crossings } = mapDisplay(t);
  map.setVisible(false);
  map.render(live("racing", results(2, 1)));
  map.disconnect();
  map.setVisible(true);
  advance();
  assert.equal(positions.size, 0);
  map.render(live("racing", results(4, 5)));
  advance();
  assert.deepEqual([...positions.keys()], [3, 8]);
  assert.deepEqual(crossings, []);
});

test("returning after End Session immediately shows the latest ranked finish", (t) => {
  const { map, advance, positions, crossings, view } = mapDisplay(t);
  map.render(live("racing", results(1, 1)));
  map.setVisible(false);
  const finalLaps = results(2, 2);
  finalLaps[0].fastestLapMs = 32000;
  finalLaps[1].fastestLapMs = 29000;
  map.render(live("finished", finalLaps));
  map.render({ phase: "idle", prevSession: field, lapResults: finalLaps });
  map.setVisible(true);
  advance();
  assert.equal(view.status, "Race 1 · Final order");
  assert.deepEqual(positions.get(8), view.finishPosition(0));
  assert.deepEqual(positions.get(3), view.finishPosition(1));
  assert.deepEqual(crossings, []);
});

for (const transition of ["End Session", "a direct session change"]) {
  test(`${transition} clears the crossing pulse on a reused car`, (t) => {
    const { map, step, advance, highlights, crossings } = mapDisplay(t);
    map.render(live("finished", results(1, 0)));
    const laps = results(2, 0);
    laps[0].fastestLapMs = 32000;
    map.render(live("finished", laps));
    for (let i = 0; i < 60 && !highlights.size; i++) step();
    assert.deepEqual([...highlights], [3]);

    if (transition === "End Session") {
      map.render({ phase: "idle", prevSession: field, lapResults: laps });
    } else {
      map.render({
        ...live("racing", results(0, 0)),
        activeSession: { ...field, id: 2 },
      });
    }
    assert.equal(highlights.size, 0);
    advance();
    assert.deepEqual(crossings, [3]);
  });
}

test("fastest laps rank first, with ties resolved by car number", () => {
  const drivers = Object.freeze([
    { carNumber: 2, fastestLapMs: null },
    { carNumber: 7, fastestLapMs: 32000 },
    { carNumber: 5, fastestLapMs: 31000 },
    { carNumber: 4, fastestLapMs: 32000 },
    { carNumber: 1, fastestLapMs: null },
  ]);
  const ranked = sortByFastestLap(drivers);
  assert.deepEqual(
    ranked.map((driver) => driver.carNumber),
    [5, 4, 7, 1, 2],
  );
});
