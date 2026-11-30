# Wei’s AI log

## 1. Connect the Front Desk access form

- **Asked** — Optimize current access connection flow.
- **Kept** — The existing middleware, the same-page unlock flow, and `error.message` for the retry prompt.
- **Changed or rejected** — Kept the same-page form after comparing it with a separate login page. The existing Socket.IO handshake already checks the Front Desk key, so a separate login session was unnecessary for this task.

## 2. Display upcoming sessions from the server

- **Asked:** Move the example list to server, send sessions from server
- **Kept:** Replaced the check against an empty string with `sessions.length === 0`
- **Changed or rejected:**
