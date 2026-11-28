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
});

pageRouter.get("/leader-board", (_req, res) => {
  res.render("leader-board", {
    title: "Leader Board",
    css: "/css/leader-board.css",
    script: "/js/leader-board.js",
  });
});
export default pageRouter;
