import express from "express";
import { engine } from "express-handlebars";
import { createServer } from "node:http";

import { parsePort, validateAccessKeys } from "./validators.js";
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

const port = parsePort(process.env.PORT);
if (port === null) {
  logError("Invalid PORT. Set it to a decimal integer between 0 and 65535.");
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

function handleListenError(error) {
  if (error.code === "EADDRINUSE") {
    logError(`Port ${port} is already in use. Choose a different PORT.`);
  } else if (error.code === "EACCES") {
    logError(
      `Permission denied for port ${port}. Choose a PORT this process can use.`,
    );
  } else {
    logError(`Could not listen on port ${port}.`, error);
  }
  process.exit(1);
}

server.once("error", handleListenError);
server.listen(port, () => {
  server.off("error", handleListenError);
  logSuccess(`Server running at http://localhost:${server.address().port}\n`);
});
