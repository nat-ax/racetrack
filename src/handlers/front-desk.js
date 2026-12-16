import { getAvailableCarNumbers } from "../../public/js/car-numbers.js";
import { syncFrontDesk, syncScreens } from "../sockets.js";
import {
  getFrontDeskSessions,
  newId,
  upcomingSessions,
  MAX_UPCOMING_SESSIONS,
} from "../state.js";

export function registerFrontDeskHandlers(namespace) {
  namespace.on("connection", (socket) => {
    const onDriverSave = (eventName, saveDriver) => {
      socket.on(eventName, (request, acknowledge) => {
        if (typeof request === "function") {
          acknowledge = request;
          request = undefined;
        }

        const name =
          typeof request?.name === "string" ? request.name.trim() : "";
        const result =
          [...name].length > 14
            ? {
                ok: false,
                error: "Driver name must be 14 characters or fewer.",
              }
            : saveDriver(request, name);
        if (result.ok) {
          syncFrontDesk();
        }
        if (typeof acknowledge === "function") {
          acknowledge(result);
        }
      });
    };

    socket.emit("sessions:upcoming", getFrontDeskSessions());
    socket.emit("sessions:limit", MAX_UPCOMING_SESSIONS);
    socket.on("sessions:create", () => {
      if (upcomingSessions.length >= MAX_UPCOMING_SESSIONS) {
        socket.emit(
          "sessions:error",
          `Maximum of ${MAX_UPCOMING_SESSIONS} upcoming sessions reached.`,
        );
        return;
      }
      upcomingSessions.push({
        id: newId.session,
        name: `Race ${newId.session}`,
        drivers: [],
        revision: 0,
        published: null,
      });

      newId.session += 1;

      syncScreens({ queueChanged: true });
    });
    socket.on("sessions:publish", (request, acknowledge) => {
      const session = upcomingSessions.find(
        (entry) => entry.id === request?.sessionId,
      );
      let error;
      if (!session) {
        error = "This session is no longer available.";
      } else if (request.revision !== session.revision) {
        error = "The roster changed. Review it before publishing again.";
      } else if (session.published?.revision !== session.revision) {
        session.published = {
          revision: session.revision,
          drivers: structuredClone(session.drivers),
        };
        syncScreens({ queueChanged: true });
      }
      if (typeof acknowledge === "function") {
        acknowledge(error ? { ok: false, error } : { ok: true });
      }
    });
    socket.on("sessions:remove", (sessionId) => {
      const index = upcomingSessions.findIndex(
        (session) => session.id === sessionId,
      );
      if (index === -1) {
        return;
      }
      upcomingSessions.splice(index, 1);

      syncScreens({ queueChanged: true });
    });
    onDriverSave("drivers:rename", (request, name) => {
      if (name === "") {
        return { ok: false, error: "Enter a valid driver name." };
      }
      const session = upcomingSessions.find(
        (session) => session.id === request.sessionId,
      );
      if (!session) {
        return { ok: false, error: "This session is no longer available." };
      }
      const driver = session.drivers.find(
        (driver) => driver.id === request.driverId,
      );
      if (!driver) {
        return { ok: false, error: "This driver doesn't exist" };
      }
      const nameTaken = session.drivers.some(
        (other) =>
          other.id !== driver.id &&
          other.name.toLowerCase() === name.toLowerCase(),
      );
      if (nameTaken) {
        return { ok: false, error: "This driver exists already" };
      }

      const carNumber = request.carNumber;
      if (
        carNumber !== undefined &&
        !getAvailableCarNumbers(session.drivers, driver.id).includes(carNumber)
      ) {
        return { ok: false, error: "That car is not available in this race." };
      }

      const assignedCar = carNumber ?? driver.carNumber;
      if (driver.name !== name || driver.carNumber !== assignedCar) {
        driver.name = name;
        driver.carNumber = assignedCar;
        session.revision += 1;
      }
      return { ok: true };
    });
    onDriverSave("drivers:add", (request, name) => {
      if (name === "") {
        return { ok: false, error: "Enter a driver name." };
      }

      const session = upcomingSessions.find(
        (session) => session.id === request.sessionId,
      );
      if (!session) {
        return { ok: false, error: "This session is no longer available." };
      }

      const nameExists = session.drivers.some(
        (driver) => driver.name.toLowerCase() === name.toLowerCase(),
      );

      if (nameExists) {
        return {
          ok: false,
          error: "This driver name is already in the session.",
        };
      }

      if (session.drivers.length >= 8) {
        return { ok: false, error: "This session already has 8 drivers." };
      }

      const availableCars = getAvailableCarNumbers(session.drivers);
      const carNumber =
        request.carNumber === undefined ? availableCars[0] : request.carNumber;
      if (!availableCars.includes(carNumber)) {
        return { ok: false, error: "That car is not available in this race." };
      }

      session.drivers.push({ id: newId.driver, name, carNumber });
      session.revision += 1;
      newId.driver += 1;
      return { ok: true };
    });
    socket.on("drivers:remove", (request) => {
      const session = upcomingSessions.find(
        (session) => session.id === request?.sessionId,
      );
      if (!session) {
        socket.emit("drivers:error", "This session is no longer available.");
        return;
      }
      const index = session.drivers.findIndex(
        (driver) => driver.id === request.driverId,
      );
      if (index === -1) {
        return;
      }
      session.drivers.splice(index, 1);
      session.revision += 1;
      syncFrontDesk();
    });
  });
}
