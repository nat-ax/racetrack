import express from "express";

import { enabledStaffInterfaces, publicInterfaces } from "./interfaces.js";

const pageRouter = express.Router();

pageRouter.get("/", (_req, res) => {
  res.render("index", {
    title: "Homepage",
    css: "/css/index.css",
    script: "/js/index.js",
    pageGroups: [
      { title: "Public Displays", pages: publicInterfaces },
      { title: "Staff Pages", pages: enabledStaffInterfaces },
    ],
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

export default pageRouter;
