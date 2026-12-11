import express from "express";
import { engine } from "express-handlebars";
import { createServer } from "node:http";

import { validateAccessKeys } from "./validators.js";
import { logError, logSuccess } from "./logger.js";
import { wireSockets } from "./sockets.js";
import { loadState } from "./state.js";
import { httpLimiter } from "./rate-limit.js";
import pageRouter from "./router.js";

const accessKeysError = validateAccessKeys(process.env);
if (accessKeysError) {
  logError(accessKeysError);
  process.exit(1);
}

const stateError = loadState();
if (stateError) {
  logError(stateError);
  process.exit(1);
}

const app = express();
app.engine("html", engine({ extname: ".html", defaultLayout: "base" }));
app.set("view engine", "html");
app.use(express.static("public"));
app.use(httpLimiter);
app.use(pageRouter);

const server = createServer(app);

wireSockets(server);

const port = process.env.PORT || 3000;
server.listen(port, () => {
  logSuccess(`Server running at http://localhost:${port}\n`);
});
