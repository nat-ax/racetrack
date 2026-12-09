import assert from "node:assert/strict";
import { test } from "node:test";
import { create } from "express-handlebars";
import router from "../src/router.js";

const templates = create({
  extname: ".html",
  defaultLayout: "base",
  layoutsDir: "views/layouts",
  partialsDir: "views/partials",
});

function renderPage(url) {
  return new Promise((resolve, reject) => {
    const response = {
      render(view, options) {
        resolve(templates.renderView(`views/${view}.html`, options));
      },
    };
    router({ method: "GET", url }, response, reject);
  });
}

test("the standalone track map is public on normal startup", async () => {
  const page = await renderPage("/track-map");
  assert.match(page, /id="track-map"/);
  assert.match(page, /id="track-map-diagram"/);
  assert.match(page, /id="track-map-status"/);
  assert.match(page, /<path\b[^>]*\bid="track-map-course"/);
  assert.match(page, /<g\b[^>]*\bclass="track-map-cars"[^>]*(?:\/>|>\s*<\/g>)/);
  assert.match(page, /href="\/css\/track-map\.css"/);
  assert.match(page, /src="\/js\/track-map\.js"/);
  assert.doesNotMatch(page, /id="auth-form"/);
});

test("the leaderboard renders its table without map markup or assets", async () => {
  const page = await renderPage("/leader-board");
  assert.match(page, /id="leader-board-body"/);
  assert.doesNotMatch(
    page,
    /id="track-map|(?:href|src)="\/(?:css|js)\/track-map/,
  );
});
