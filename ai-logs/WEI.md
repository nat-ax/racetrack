# Wei’s AI log

## 1. Connect the Front Desk access form

- **Asked** — Optimize current access connection flow.
- **Kept** — The existing middleware, the same-page unlock flow, and `error.message` for the retry prompt.
- **Changed or rejected** — Kept the same-page form after comparing it with a separate login page. The existing Socket.IO handshake already checks the Front Desk key, so a separate login session was unnecessary for this task.

## 2. Display upcoming sessions from the server

- **Asked:** - Move the example list to server, send sessions from server
- **Kept:** - Replaced the check against an empty string with `sessions.length === 0`
- **Changed or rejected:**

## 3. Sessions management

- **Asked:** - Help to find bugs.
- **Kept:** - removeButton.addEventListener("click", () => ,
  const addButton = ducument.getElementById("add-session");
- **Changed or rejected:**

## 4. Drivers and cars management

- **Asked:** - Help to find bugs.
- **Kept:** - Move selectedSessionId = session.id to renderDrivers(session), fix the error messages
- **Changed or rejected:**

## 5. Reset driver editing after removal

- **Asked:** Review the driver removal flow, find issues.
- **Kept:** AI updated the shared driver form to exit edit mode when the edited driver disappears from the roster. Drafts stay in place when another driver is removed.
- **Changed or rejected:** Refactor the logic flow.

## 6. Preserve newer driver drafts after a save

- **Asked:** Fix delayed save replies clearing a newer draft, reorganize `front-desk.js`.
- **Kept:** The server echo each save's request ID and limited form resets to replies that match the current draft.
- **Changed or rejected:** Keep the content unchanged.
