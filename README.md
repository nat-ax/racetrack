# Beachside Racetrack

Real-time race management and spectator info-screen system for **Beachside Racetrack**. Staff manage upcoming sessions, control track safety flags, and record lap crossings from protected interfaces while large public displays update live over WebSockets.

Authors: [Natalia Kim](https://github.com/nattikim), [Fatih Karaca](https://github.com/Fathkrc), [Wei Qian](https://github.com/wqian-w)

## Contents

- [Tech Stack](#tech-stack)
- [Setup & Installation](#setup--installation)
- [Interfaces & Routes](#interfaces--routes)
- [User Guide](#user-guide)
- [Design Decisions](#design-decisions)
- [Extra Features Implemented](#extra-features-implemented)
- [AI Addition: Animated Track Map (`/track-map`)](#ai-addition-animated-track-map-track-map)
- [AI Logs & Contributing](#ai-logs--contributing)
- [Live Demo](#live-demo)

## Tech Stack

- **Runtime:** Node.js `22.23.5`
- **Backend:** Express 5, Express Handlebars, Socket.IO
- **Frontend:** Plain HTML, CSS, and ES Modules

## Setup & Installation

### 1. Prerequisites

Use **Node.js `22.23.5`** (with `nvm`):

```bash
nvm install 22.23.5
nvm use 22.23.5
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

All three staff access keys are **required** and must have **distinct** non-empty values. The server will refuse to start and print usage guidance if any key is missing or duplicated.

| Variable           | Required | Description                                                                  |
| ------------------ | -------- | ---------------------------------------------------------------------------- |
| `FRONT_DESK_KEY`   | Yes      | Access key for `/front-desk` (Receptionist)                                  |
| `RACE_CONTROL_KEY` | Yes      | Access key for `/race-control` (Safety Official)                             |
| `LAP_TRACKER_KEY`  | Yes      | Access key for `/lap-line-tracker` (Lap-line Observer)                       |
| `PORT`             | No       | Decimal port from `0` to `65535`. Unset or blank values default to `3000`.   |
| `PERSIST`          | No       | Set to `1` to save and restore state in `.racetrack/state.json` across boots |

Set them in your shell:

```bash
export FRONT_DESK_KEY=front-desk-secret
export RACE_CONTROL_KEY=race-control-secret
export LAP_TRACKER_KEY=lap-tracker-secret
```

Or create a `.env` file in the project root:

```env
FRONT_DESK_KEY=front-desk-secret
RACE_CONTROL_KEY=race-control-secret
LAP_TRACKER_KEY=lap-tracker-secret
# PERSIST=1
```

### 4. Start the Server

- **Production / 10-minute races:**
  ```bash
  npm start
  ```
- **Development / 1-minute races (with file watching):**
  ```bash
  npm run dev
  ```

The default address is `http://localhost:3000`. To choose another port, set
`PORT=8080` in your `.env` file or shell environment. Set `PORT=0` to let the
operating system choose an available port. The startup log prints the actual URL.

### Other Scripts

| Command                | Purpose                                |
| ---------------------- | -------------------------------------- |
| `npm test`             | Run the Node.js test suite             |
| `npm run format`       | Format files with Prettier             |
| `npm run format:check` | Check formatting across the repository |

## Interfaces & Routes

Visiting `/` opens the homepage with links to every public display and staff screen.

### Staff Interfaces (Access-Key Protected)

Each staff screen prompts for its role's access key. The server waits at least `500 ms` before rejecting an incorrect key or a sign-in attempt during a cooldown. After 10 incorrect attempts for the same role and IP address within a minute, the page shows how long to wait before trying again.

| Interface        | Persona           | Route               | Env Key            |
| ---------------- | ----------------- | ------------------- | ------------------ |
| Front Desk       | Receptionist      | `/front-desk`       | `FRONT_DESK_KEY`   |
| Race Control     | Safety Official   | `/race-control`     | `RACE_CONTROL_KEY` |
| Lap-line Tracker | Lap-line Observer | `/lap-line-tracker` | `LAP_TRACKER_KEY`  |

### Public Displays

Unauthenticated screens intended for large displays. Each includes a **Fullscreen** button.

| Interface      | Persona     | Route             | Purpose                                                       |
| -------------- | ----------- | ----------------- | ------------------------------------------------------------- |
| Leader Board   | Guest       | `/leader-board`   | Live standings by fastest lap, current lap, flag, & timer     |
| Next Race      | Race Driver | `/next-race`      | Upcoming session roster, car assignments, & paddock call      |
| Race Countdown | Race Driver | `/race-countdown` | Large countdown timer for the active race                     |
| Race Flag      | Race Driver | `/race-flags`     | Full-screen track flag (`Safe`, `Hazard`, `Danger`, `Finish`) |
| Track Map      | Guest       | `/track-map`      | Animated circuit display showing live crossings (AI addition) |

## User Guide

### 1. Configure Upcoming Races (`/front-desk`)

1. Open `/front-desk` and enter `FRONT_DESK_KEY`.
2. Click **Add Session** to create a new queued race, or click an existing session in the list to manage its drivers.
3. Enter a driver's name, optionally choose a specific car (`Car 1`–`Car 8`) or leave **Auto-assign**, and submit.
4. Click a driver's **Edit** button to rename them or reassign their car, or **Remove** to remove a driver or queued session.
5. Click **Publish** to share the selected roster with Next Race and Race Control. Later edits stay in Front Desk until you publish again.
6. Once a race starts in Race Control, it leaves the upcoming queue and can no longer be edited from Front Desk.

### 2. Run a Race (`/race-control`)

1. Open `/race-control` and enter `RACE_CONTROL_KEY`.
2. Review the next session briefing (driver list and car numbers) and click **Start Race**.
   - Track mode switches to **Safe** (green), the countdown starts (`10:00` or `01:00` with `npm run dev`), and the session moves off the upcoming queue.
3. During the race, use the flag buttons to update track status in real time across all displays:
   - **Safe** (green) — normal racing
   - **Hazard** (yellow) — drive slowly
   - **Danger** (red) — stop immediately
   - **Finish** (chequered) — end the race early and bring cars back to the pit lane
4. When the timer reaches `00:00`, the server automatically switches the race to **Finish**.
5. Once all cars have returned to the pit lane, click **End Session**. Track mode resets to **Danger** (red). If the next roster is published and has drivers, `/next-race` calls the group to the paddock and Race Control shows the briefing.

### 3. Record Lap Crossings (`/lap-line-tracker`)

1. Open `/lap-line-tracker` on a tablet or phone and enter `LAP_TRACKER_KEY`.
2. When a race starts, large numbered buttons appear for each car in the active race.
3. Tap a car's number each time it crosses the lap line:
   - Crossing 1 starts the car's timed run (`Lap 1`, fastest lap `—`).
   - Crossing 2+ calculates the completed lap duration and updates the car's fastest lap on `/leader-board`.
4. Buttons stay active under **Finish** so final laps can be recorded until the Safety Official selects **End Session**.

### 4. Open Public Displays

Open `/leader-board`, `/next-race`, `/race-countdown`, `/race-flags`, and `/track-map` on spectator and driver monitors, then click **Fullscreen** on each screen. All displays update automatically without page reloads.

## Design Decisions

Where the specification left behavior open, we made the following choices:

- **Starting an empty session:** A race requires at least one registered driver. Race Control disables **Start Race** and rejects the command if the next session has no drivers.
- **Roster validation & car limits:** Sessions allow up to `8` drivers (cars `1`–`8`). Driver names must be non-empty, `14` characters or fewer, and case-insensitively unique within the same session.
- **Leader Board before the first race and between sessions:** Before any race has run, the results table stays empty while the flag shows `DANGER` and the timer displays the configured session length. After **End Session**, the completed race's final standings remain visible until the next race starts.
- **Leaderboard ranking & tie-breaking:** Drivers are sorted by fastest lap ascending. Drivers without a completed timed lap (0 or 1 crossing) appear below timed drivers; ties are broken by car number ascending.
- **Next Race paddock call:** Next Race and Race Control wait for the first queued session to be published. The paddock call appears when the track is `idle` and the published roster has at least one driver.
- **Race Countdown when idle or finished:** Displays `"No active race"` with the timer hidden while `idle`, and displays `00:00` while `finished` until **End Session**.
- **Fail-safe flag on disconnect:** `/race-flags` defaults to `Danger` (red) before racing, after **End Session**, and automatically falls back to `Danger` if its WebSocket connection drops.
- **Clock-skew-resistant timers:** Countdown clients combine server timestamps with local time so timers stay accurate even if a browser's clock differs from the server.
- **WebSocket-only transport:** Socket.IO uses `transports: ["websocket"]` directly without HTTP polling.

## Extra Features Implemented

### State Persistence (`PERSIST=1`)

Persistence is opt-in so the default MVP starts clean on every restart. Start the server with `PERSIST=1` (in your shell or `.env`) to save runtime state across restarts:

```bash
PERSIST=1 npm start
```

- Writes atomically to `.racetrack/state.json` via a temporary file and rename on every state update.
- Restores queued sessions, active/previous race state, lap results, and ID counters on boot, and either resumes the remaining race timer or expires a race whose deadline passed while the server was offline.
- Draft edits and published rosters are restored separately. Upcoming sessions saved before manual publishing appear as drafts until Front Desk sends them.
- Fails fast at startup if `.racetrack/` is not writable or `.racetrack/state.json` is corrupted (to avoid silently overwriting data).
- Runtime save errors are logged to `stderr` without blocking live race operations. Delete `.racetrack/state.json` to reset persisted state.

### Manual Car Selection

When adding or editing a driver on `/front-desk`, the receptionist can pick any unused car (`1`–`8`) in that session or leave **Auto-assign** (assigning the lowest available car number). Both browser and server share the same car-availability logic in `public/js/car-numbers.js`.

### Additional Improvements

- **Connection-loss notices:** When the connection to the server drops, affected screens show a status message. Public displays attempt to reconnect automatically, while staff pages lock and prompt users to enter their access key again.
- **Front Desk form safeguards:** Driver forms prevent double-clicks from submitting the same draft twice, and preserve newer edits if an older server reply arrives late.
- **Lap-line feedback:** The observer sees the latest confirmed crossing, current lap, and fastest time. Unconfirmed or rejected crossings show per-car warnings so a later tap does not hide an earlier warning.
- **Helpful 404 page:** Unknown `GET`/`HEAD` URLs return HTTP `404 Not Found` and render the homepage with links to all supported screens.
- **Grouped homepage navigation:** `/` groups links under **Public Displays** and **Staff Pages**, making it easier to open the right interface.

## AI Addition: Animated Track Map (`/track-map`)

- **What it is:** A standalone public SVG circuit display driven by the server's public `race:state` events and the shared fastest-lap ranking (`public/js/time.js`). Before a race starts it shows the empty circuit; on **Start Race**, registered cars launch off the grid and spread around the track with simulated positions between crossings; every recorded crossing on `/lap-line-tracker` animates and highlights that car (including under the **Finish** flag); on **End Session**, cars with timed laps line up in final leaderboard order (and any unranked cars are listed, or `"No timed laps"` is shown if none were timed) until the next race begins.
- **Who it is for:** Spectators and guests watching from the viewing area alongside `/leader-board`.
- **Why it matters:** Gives guests visual, easy-to-follow feedback on race starts, live lap crossings, and final order.
- **How to run it:** Open `/track-map` in a browser (alongside `/leader-board` if desired), click **Fullscreen**, and start a race from `/race-control` while recording crossings on `/lap-line-tracker`.

## AI Logs & Contributing

- Contributor AI logs are maintained under [`ai-logs/`](ai-logs/): [`NAT.md`](ai-logs/NAT.md), [`WEI.md`](ai-logs/WEI.md), and [`FATIH.md`](ai-logs/FATIH.md).

## Live Demo

Live demo: [https://racetrack.nat.ax/](https://racetrack.nat.ax/)

> **Note:** The hosted demo runs behind a local Cloudflare Tunnel, so visitors share the same rate-limit bucket (`50` page requests/min and `10` failed staff sign-in attempts/min per role). When running locally or on a LAN, limits apply per client IP.

---

**Happy racing!**

![Beachside Racetrack public info-screens concept](docs/images/beachside_racetrack.jpg)
