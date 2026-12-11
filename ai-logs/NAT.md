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

## 6. Add Race Control handlers and refactor the server

- **Asked** — Help with moving Front Desk and Lap-line Tracker handlers to its own designated files. Add and update JSDocs.
- **Kept** — JSDocs. Most of the Front Desk and Lap-line Tracker moved code.
- **Changed or rejected** — Adjust Front Desk and Lap-line Tracker commands according to updated data flow.

## 7. Add Race Control socket commands on client side

- **Asked** — Help with timer implementation, error handling. Update/add JSDocs.
- **Kept** — Time offset formula. JSDocs.
- **Changed or rejected** — Rejected error handling.

## 8. Persist race state

- **Asked** — Add file reading and writing, startup writability check, and JSDocs.
- **Kept** — File reading and writing, writability check and JSDocs.
- **Changed or rejected** — Refactored error handling. Rejected blocking live race actions when a backup write fails.

## 9. Handle unsupported routes (404)

- **Asked** — Handle unsupported endpoints by showing the homepage with a `<path> not found. Supported screens:` message.
- **Kept** — Express catch-all middleware rendering `index` with HTTP 404, alert banner.
- **Changed or rejected** — Rendered `index` directly with HTTP 404 instead of redirecting to `/?notFound=...` to keep proper 404 status codes and avoid query-string spoofing. Changed error styles.

## 10. Add favicon

- **Asked** — Add a simple favicon.
- **Kept** — Favicon `<link>` tag in `views/layouts/base.html`.
- **Changed or rejected** — Rejected the generated SVG favicon and replaced it with a custom one.

## 11. Improve UI/UX and refactor html, css.

- **Asked** — There were a lot of reperitive elements, I asked to cleanup some leftovers after I created unified elements. Also asked to update some layouts.
- **Kept** — Most of edits.
- **Changed or rejected** — Some parts needed manual refactoring or improvments.

## 12. Add logger

- **Asked** — Add timestamp and JSDocs.
- **Kept** — All.
- **Changed or rejected** — Refactored timestamp.

## 13. Add README

- **Asked** — Add setup and features description, user guide. Prompted generating Beachside Racetrack images. Refactor text.
- **Kept** — The description and user guide. Kept one generated image image.
- **Changed or rejected** — Refactored the descriptions. Rejected few images.

## 14. Validate persisted race state

- **Asked** — Add lap validator. Refactor error messages. Add JSDoc.
- **Kept** — All.
- **Changed or rejected** — Nothing.

## 15. Add renderTimer guard and Refactor

- **Asked** — Fix typos.
- **Kept** — All.
- **Changed or rejected** — Nothing.
