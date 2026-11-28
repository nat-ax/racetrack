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
  res.render("front-desk", {
    title: "Front Desk",
    css: "/css/front-desk.css",
    script: "/js/front-desk.js",
  });
});
pageRouter.get("/leader-board", (_req, res) => {
  res.sendFile("leader-board.html", { root: "pages" });
});
export default pageRouter;
