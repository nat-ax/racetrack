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
    });
  });
}

//TODO: add this to public interfaces once leaderboard pr is merged
pageRouter.get("/next-race", (_req, res) => {
  res.render("next-race", {
    title: "Next Race",
    css: "/css/next-race.css",
    script: "/js/next-race.js",
  });
});
export default pageRouter;
