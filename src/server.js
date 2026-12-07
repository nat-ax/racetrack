import express from "express";
import { engine } from "express-handlebars";
import { createServer } from "node:http";
import { styleText } from "node:util";

import { validateAccessKeys } from "./access-keys.js";
import { wireSockets } from "./sockets.js";
import { loadState } from "./state.js";
import pageRouter from "./router.js";

const accessKeysError = validateAccessKeys(process.env);
if (accessKeysError) {
  console.error(styleText("red", accessKeysError));
  process.exit(1);
}

const app = express();
app.engine("html", engine({ extname: ".html", defaultLayout: "base" }));
app.set("view engine", "html");
app.use(express.static("public"));
app.use(pageRouter);

const server = createServer(app);

loadState();
wireSockets(server);

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(
    styleText("green", `Server running at http://localhost:${port}\n`),
  );
});
