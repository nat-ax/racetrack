# Nat’s AI log

## 1. Init the project

- **Asked** — Add initial CSS, HTML, JS animation.
- **Kept** — HTML, JS animation.
- **Changed or rejected** — I simplified the CSS.

## 2. Validate access keys in env

- **Asked** — Move access key validation into a separate function. Add function description.
- **Kept** — The function with description.
- **Changed or rejected** — Moved validation into `src/access-keys.js` to keep `server.js` easy to read. Refactor the function and description.

## 3. Wire Socket.IO, add Handlebars and refactor templates.

- **Asked** — Add template engine. Add function description
- **Kept** — Handlebars engine, description.
- **Changed or rejected** — Refactor templates.

## 4. Staff authorization.

- **Asked** — Add auth html and css. Connect auth partial with staff screens. Update functions descriptions.
- **Kept** — Auth html and css. Functions descriptions.
- **Changed or rejected** — Refactor auth integration to the staff screens.

## 5. Race Control interface.

- **Asked** — Add Race Control html and css. Add time formatter.
- **Kept** — Formatter, html structure and css.
- **Changed or rejected** — Refactored html and css according to the mockup.

## 6. Race state, timer and staff commands

- **Asked** — Help integrate Front Desk and Lap Tracker functionality into updated server flow. Improve timer handling. Add JSDocs.
- **Kept** — JSDocs, integration solutions.
- **Changed or rejected** — Refactor integrations.
