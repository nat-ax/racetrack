export const staffInterfaces = [
  {
    endpoint: "/front-desk",
    title: "Front Desk",
    keyName: "FRONT_DESK_KEY",
    view: "front-desk",
    css: "/css/front-desk.css",
    script: "/js/front-desk.js",
  },
  { keyName: "RACE_CONTROL_KEY" },
  { keyName: "LAP_TRACKER_KEY" },
];
export const publicInterfaces = [
  {
    endpoint: "/leader-board",
    title: "Leader Board",
    view: "leader-board",
    css: "/css/leader-board.css",
    script: "/js/leader-board.js",
  },
];
export const enabledStaffInterfaces = staffInterfaces.filter(
  ({ endpoint }) => endpoint,
);
