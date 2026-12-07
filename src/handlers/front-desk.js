import { getAvailableCarNumbers } from "../../public/js/car-numbers.js";
import { syncScreens } from "../sockets.js";
import { upcomingSessions } from "../state.js";

const sessionIds = upcomingSessions.map((session) => session.id);
const driverIds = upcomingSessions.flatMap((session) =>
  session.drivers.map((driver) => driver.id),
);

let nextSessionNumber = Math.max(0, ...sessionIds) + 1;
let nextDriverId = Math.max(0, ...driverIds) + 1;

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
          [...name].length > 50
            ? {
                ok: false,
                error: "Driver name must be 50 characters or fewer.",
              }
            : saveDriver(request, name);
        if (result.ok) {
          syncScreens({ queueChanged: true });
        }
        if (typeof acknowledge === "function") {
          acknowledge(result);
        }
      });
    };

    socket.emit("sessions:upcoming", upcomingSessions);
    socket.on("sessions:create", () => {
      upcomingSessions.push({
        id: nextSessionNumber,
        name: `Race ${nextSessionNumber}`,
        drivers: [],
      });

      nextSessionNumber += 1;

      syncScreens({ queueChanged: true });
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

      driver.name = name;
      if (carNumber !== undefined) {
        driver.carNumber = carNumber;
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

      session.drivers.push({ id: nextDriverId, name, carNumber });
      nextDriverId += 1;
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
      syncScreens({ queueChanged: true });
    });
  });
}
