# Fatih’s AI log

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
