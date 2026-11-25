import express from "express";

const pageRouter = express.Router();

pageRouter.get("/", (_req, res) => {
  res.render("index", {
    title: "Homepage",
    css: "/css/index.css",
    script: "/js/index.js",
  });
});

pageRouter.get("/front-desk", (_req, res) => {
  res.sendFile("/front-desk.html", { root: "pages" });
});

export default pageRouter;
