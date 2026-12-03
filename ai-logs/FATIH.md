# Fatih’s AI log

## Branch: `15-task-leaderboard-layout`

### 1

- **Asked** — Create sample data for `leader-board.html`.
- **Kept** — Temporary driver and lap data to visualize the leaderboard.
- **Changed or rejected** — Adapted the sample data to fit my HTML structure.

### 2

- **Asked** — Write basic CSS for the leaderboard.
- **Kept** — Basic table styling and layout.
- **Changed or rejected** — Adjusted the styling for the leaderboard display.

### 3

- **Asked** — How Express Handlebars works and how it differs from Go HTML templates.
- **Kept** — The explanation of templates, layouts and rendering.
- **Changed or rejected** — Adapted my HTML and route implementation to use Handlebars.

## Branch: `5-epic-leader-board`

### 4

- **Asked** — Help with public routing, Socket.IO and dynamic leaderboard rendering.
- **Kept** — Sorting, lap time formatting, countdown and race mode rendering.
- **Changed or rejected** — Rejected client-side `setInterval()` in favor of server-side countdown updates to simplify synchronization.

## Branch: `8-epic-race-flag`

### 5

- **Asked** — How to implement race flag styling and fullscreen functionality.
- **Kept** — CSS-based flag rendering using data attributes.
- **Changed or rejected** — Kept fullscreen logic inside the race flag script instead of using a separate module.

## Branch: `5-epic-leader-board`

### 6

- **Asked** — How to handle null and identical lap times and integrate backend lap results.
- **Kept** — Existing rendering logic and the `laps:results` Socket.IO listener.
- **Changed or rejected** — Added car number as a sorting tiebreaker and replaced mock driver data with live backend data.
