# Contributing to Racetrack

Racetrack uses **Node.js** with **Express** to serve pages, **Socket.IO** for live updates, and plain **HTML**, **CSS**, and **JavaScript** for the screens. We use **npm** to manage dependencies and run scripts, and **Prettier** to format code.

## Pick up a task

Find the issues in the Racetrack GitHub Project:

- [TODO](https://github.com/nat-ax/racetrack/issues/views/MDQ6VmlldzMyMTIw) - Issues open to pickup
- [WEI](https://github.com/nat-ax/racetrack/issues/views/MDQ6VmlldzMyMTI3) - Issues assigned to Wei
- [NAT](https://github.com/nat-ax/racetrack/issues/views/MDQ6VmlldzMyMTIx) - Issues assigned to Nat
- [FATIH](https://github.com/nat-ax/racetrack/issues/views/MDQ6VmlldzMyMTI4) - Issues assigned to Fatih

You can report a bug by opening an issue using **Bug Report** template.

## Create a branch

- Update your local `main` and branch from it.
- Use a short, descriptive branch name. The `<type>/<scope>/<description>` format is optional. Example: `fix/race-control/finish`.
- Use clear commit messages. Conventional Commits are recommended, with an optional scope. Example: `feat(front-desk): add session editor`.

## Commands and Usage

- Use Node.js `22.23.5`. With nvm, run `nvm install 22.23.5` to install it and `nvm use 22.23.5` to select it in a new terminal.
- Run `npm ci` from the repository root to install dependencies from `package-lock.json`. Commit the updated lockfile when dependencies change.
- For local server runs, set `FRONT_DESK_KEY`, `RACE_CONTROL_KEY`, and `LAP_TRACKER_KEY` in your shell or in a root `.env` file. Use a distinct local value for each key and keep access keys out of Git.
- Set `PERSIST=1` (in your shell or `.env`) to save and restore runtime state in `.racetrack/state.json` across restarts with `npm start` or `npm run dev`. Delete `.racetrack/state.json` to start with a clean state.

| Command                | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Run the development server in one-minute race mode |
| `npm start`            | Run the server in ten-minute race mode             |
| `npm test`             | Run the tests with Node.js                         |
| `npm run format`       | Apply Prettier formatting                          |
| `npm run format:check` | Check formatting across the repository             |

Run `npm start` or `npm run dev` and open `/track-map` for the animated
circuit or `/leader-board` for the standings. The circuit is visible before
the first race, even with an empty roster. Cars appear when Race Control
starts the session. The map shows simulated positions between recorded
crossings, including under the Finish flag. End Session lines up cars with
timed laps in leaderboard order and lists the other car numbers as unranked.
If nobody recorded a timed lap, the map shows “No timed laps” and an empty
circuit. The results stay on screen until the next race starts.

## Pull Request

Keep pull requests small and focused on one feature or fix.

1. Run `npm test` and `npm run format:check` locally. Fix any failures before opening the PR.
2. Update your own log under `ai-logs/` once when opening the PR. For AI-assisted work, add short, numbered entries explaining what you asked, what you kept, and what you changed or rejected and why. For a PR without AI assistance, record `No AI used`.
3. Open the PR against `main`. Summarize what changed, why, and how you verified it.
4. Confirm that GitHub Actions passes. Read the AI review and address any actionable findings.
5. Request review from at least one teammate and address their feedback.
6. Once the PR is approved, squash and merge the PR. Delete the feature branch.
