import express from "express";
import { styleText } from "node:util";
import { validateAccessKeys } from "./access-keys.js";
import pageRouter from "./router.js";

const accessKeysError = validateAccessKeys(process.env);
if (accessKeysError) {
  console.error(styleText("red", accessKeysError));
  process.exit(1);
}

const app = express();
const port = 3000;

app.use(express.static("public"));
app.use(pageRouter);

app.listen(port, () => {
  console.log(styleText("green", `App is running at http://localhost:${port}`));
});
