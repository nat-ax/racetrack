import express from "express";

import { enabledStaffInterfaces, publicInterfaces } from "./interfaces.js";

const pageRouter = express.Router();

pageRouter.get("/", (_req, res) => {
  res.render("index", {
    title: "Homepage",
    css: "/css/index.css",
    script: "/js/index.js",
  });
});

for (const { endpoint, title, view, css, script } of enabledStaffInterfaces) {
  pageRouter.get(endpoint, (_req, res) => {
    res.render(view, {
      title,
      endpoint,
      css,
      script,
      requiresAuth: true,
    });
  });
}

for (const { endpoint, title, view, css, script } of publicInterfaces) {
  pageRouter.get(endpoint, (_req, res) => {
    res.render(view, {
      title,
      endpoint,
      css,
      script,
      raceMapEnabled:
        endpoint === "/leader-board" && process.argv.includes("--race-map"),
    });
  });
}

//TODO: I will make this also interface under the public interface after the merge
pageRouter.get("/race-flags", (_req, res) => {
  res.render("race-flags", {
    title: "Race Flag",
    css: "/css/race-flags.css",
    script: "/js/race-flags.js",
  });
});
//TODO: add this to public interfaces once leaderboard pr is merged
pageRouter.get("/next-race", (_req, res) => {
  res.render("next-race", {
    title: "Next Race",
    css: "/css/next-race.css",
    script: "/js/next-race.js",
  });
});
export default pageRouter;
