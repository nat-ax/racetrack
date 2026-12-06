import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "express-handlebars";

const templates = create({
  extname: ".html",
  defaultLayout: "base",
  layoutsDir: "views/layouts",
  partialsDir: "views/partials",
});

function renderPage(router, url) {
  return new Promise((resolve, reject) => {
    const response = {
      render(view, options) {
        resolve(templates.renderView(`views/${view}.html`, options));
      },
    };
    router({ method: "GET", url }, response, reject);
  });
}

test("only the opted-in leaderboard renders the race map", async (t) => {
  const originalArgs = process.argv;
  t.after(() => {
    process.argv = originalArgs;
  });

  for (const enabled of [false, true]) {
    process.argv = originalArgs.filter((arg) => arg !== "--race-map");
    if (enabled) process.argv.push("--race-map");
    const { default: router } = await import(`../src/router.js?map=${enabled}`);
    const board = await renderPage(router, "/leader-board");
    assert.match(board, /id="leader-board-body"/);
    assert.equal(board.includes('id="race-map"'), enabled);
    assert.equal(board.includes("/css/race-map.css"), enabled);
    const nextRace = await renderPage(router, "/next-race");
    assert.doesNotMatch(nextRace, /race-map/);
  }
});
