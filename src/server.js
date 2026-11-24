import express from "express";
import pageRouter from "./router.js";

const app = express();
const port = 3000;

app.use(express.static("public"));
app.use(pageRouter);

app.listen(port, () => {
  console.log(`App is running at http://localhost:${port}`);
});
