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
  { keyName: "LAP_TRACKER_KEY" },
];

export const enabledStaffInterfaces = staffInterfaces.filter(
  ({ endpoint }) => endpoint,
);
