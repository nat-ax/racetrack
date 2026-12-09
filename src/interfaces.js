export const staffInterfaces = [
  {
    endpoint: "/front-desk",
    title: "Front Desk",
    keyName: "FRONT_DESK_KEY",
    view: "front-desk",
    css: "/css/front-desk.css",
    script: "/js/front-desk.js",
  },
  {
    endpoint: "/race-control",
    title: "Race Control",
    keyName: "RACE_CONTROL_KEY",
    view: "race-control",
    css: "/css/race-control.css",
    script: "/js/race-control.js",
  },
  {
    endpoint: "/lap-line-tracker",
    title: "Lap-line Tracker",
    keyName: "LAP_TRACKER_KEY",
    view: "lap-line-tracker",
    css: "/css/lap-line-tracker.css",
    script: "/js/lap-line-tracker.js",
  },
];
export const publicInterfaces = [
  {
    endpoint: "/leader-board",
    title: "Leader Board",
    view: "leader-board",
    css: "/css/leader-board.css",
    script: "/js/leader-board.js",
  },
  {
    endpoint: "/race-countdown",
    title: "Race Countdown",
    view: "race-countdown",
    css: "/css/race-countdown.css",
    script: "/js/race-countdown.js",
  },
  {
    endpoint: "/race-flags",
    title: "Race Flag",
    view: "race-flags",
    css: "/css/race-flags.css",
    script: "/js/race-flags.js",
  },
  {
    endpoint: "/next-race",
    title: "Next Race",
    view: "next-race",
    css: "/css/next-race.css",
    script: "/js/next-race.js",
  },
  {
    endpoint: "/track-map",
    title: "Track Map",
    view: "track-map",
    css: "/css/track-map.css",
    script: "/js/track-map.js",
  },
];
export const enabledStaffInterfaces = staffInterfaces.filter(
  ({ endpoint }) => endpoint,
);
