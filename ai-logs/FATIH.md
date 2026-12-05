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
- **Asked** — create a sample data for this html page leader-board.html
- **Kept** — its temporary data for the leaderboard.html page to visualize the leaderboard with sample data.
- **Changed or rejected** — added sample data for the leader-board.html page to visualize the leaderboard with sample data.

- **Asked** — can you write basic css for this html page leader-board.html
- **Kept** — yes
- **Changed or rejected** — its in use for now
- **Asked** — how to implement express handlebars ? how different from go html templates
- **Kept** — I took the advice and implement myself
- **Changed or rejected** — changed my html file and get route implementation method for /leader-board route.
  I have implemented express handlebars and its working fine.
  I have also learned the difference between express handlebars and go html templates.
  Express handlebars is a template engine for Node.js that allows you to generate HTML dynamically using templates and data.
  we do not need {{define }} and {{template}} like in go html templates.

Branch: Next Race

7

**Asked** — Help with Next Race layout, styling, Socket.IO integration and race lifecycle testing.

**Kept** — Dynamic driver rendering, paddock message logic, fullscreen and connection loss handling.

**Changed or rejected** — Tested using authenticated Socket.IO commands.
Removed the temporary public-socket.js and postponed migration to publicInterfaces to avoid merge conflicts.

Branch: Next Race

8

Asked — Help with HTML, CSS, Socket.IO integration and race lifecycle testing.

Kept — Dynamic driver rendering, paddock message, fullscreen and connection loss handling.

Changed or rejected — Kept public-socket.js for independent testing
and used authenticated Socket.IO commands because Race Control still uses mock data.
Postponed migration to publicInterfaces to avoid merge conflicts.
