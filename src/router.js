import express from "express";

import { enabledStaffInterfaces } from "./interfaces.js";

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

pageRouter.get("/leader-board", (_req, res) => {
  res.render("leader-board", {
    title: "Leader Board",
    css: "/css/leader-board.css",
    script: "/js/leader-board.js",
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
