import { render } from "preact";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./index.css";
import { App } from "./App";

const rootEl = document.getElementById("root");
if (rootEl) {
  render(<App />, rootEl);
}

// Register offline-first PWA Service Worker (same-origin only)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // ignore registration failure on restricted origins
    });
  });
}
