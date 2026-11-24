import express from "express";

const pageRouter = express.Router();

pageRouter.get("/", (_req, res) => {
  res.sendFile("index.html", { root: "pages" });
});

export default pageRouter;
