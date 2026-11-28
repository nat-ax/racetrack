const socket = io({ transports: ["websocket"] });

socket.on("server:ready", (message) => {
  console.log(message);
});

const title = document.querySelector("h1");

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  title.animate(
    [
      { backgroundPosition: "0% 50%", transform: "translateY(0)" },
      { backgroundPosition: "100% 50%", transform: "translateY(-0.35rem)" },
    ],
    {
      duration: 7000,
      direction: "alternate",
      easing: "ease-in-out",
      iterations: Infinity,
    },
  );
}
