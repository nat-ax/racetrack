const authView = document.querySelector("#auth-view");
const authForm = document.querySelector("#auth-form");
const authInput = document.querySelector("#auth-key");
const authStatus = document.querySelector("#auth-status");
const staffScreen = document.querySelector("#staff-screen");
const submitButton = authForm.querySelector("button");

export const staffSocket = io(authForm.dataset.namespace, {
  ackTimeout: 3000,
  autoConnect: false,
  reconnection: false,
  transports: ["websocket"],
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  submitButton.disabled = true;
  authInput.disabled = true;
  delete authStatus.dataset.state;
  authStatus.textContent = "Checking access key…";
  staffSocket.auth = { key: authInput.value };
  staffSocket.connect();
});

staffSocket.on("connect", () => {
  staffSocket.auth = {};
  authForm.reset();
  delete authStatus.dataset.state;
  authStatus.textContent = "";
  submitButton.disabled = false;
  authInput.disabled = false;
  authView.hidden = true;
  staffScreen.hidden = false;
});

staffSocket.on("connect_error", (error) => {
  staffSocket.auth = {};
  authForm.reset();
  submitButton.disabled = false;
  authInput.disabled = false;
  authStatus.dataset.state = "error";
  authStatus.textContent =
    error.message === "websocket error"
      ? "Unable to reach the server. Try again."
      : error.message;
  authInput.focus();
});

staffSocket.on("disconnect", () => {
  staffScreen.hidden = true;
  authView.hidden = false;
  submitButton.disabled = false;
  authInput.disabled = false;
  authStatus.dataset.state = "error";
  authStatus.textContent = "Disconnected. Enter your key to reconnect.";
  authInput.focus();
});
