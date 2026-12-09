import express from "express";

import { enabledStaffInterfaces, publicInterfaces } from "./interfaces.js";

const pageRouter = express.Router();

const pageGroups = [
  { title: "Public Displays", pages: publicInterfaces },
  { title: "Staff Pages", pages: enabledStaffInterfaces },
];

pageRouter.get("/", (_req, res) => {
  res.render("index", {
    title: "Homepage",
    css: "/css/index.css",
    script: "/js/index.js",
    pageGroups,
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

pageRouter.use((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.sendStatus(404);
    return;
  }

  res.status(404).render("index", {
    title: "Page Not Found",
    css: "/css/index.css",
    script: "/js/index.js",
    pageGroups,
    notFoundPath: req.path,
  });
});

export default pageRouter;
