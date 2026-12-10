import express from "express";

import { staffInterfaces, publicInterfaces } from "./interfaces.js";

const pageRouter = express.Router();

const pageGroups = [
  { title: "Public Displays", pages: publicInterfaces },
  { title: "Staff Pages", pages: staffInterfaces },
];

pageRouter.get("/", (_req, res) => {
  res.render("index", {
    title: "Homepage",
    css: "/css/index.css",
    pageGroups,
  });
});

for (const { endpoint, title, view, css, script } of staffInterfaces) {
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
      isPublic: true,
    });
  });
}

pageRouter.get("/{*path}", (req, res) => {
  res.status(404).render("index", {
    title: "Page Not Found",
    css: "/css/index.css",
    pageGroups,
    notFoundPath: req.path,
  });
});

export default pageRouter;
