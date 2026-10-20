import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { installMathPaste } from "./lib/mathPaste";
import { installPrivateMediaAuth } from "./lib/privateMedia";

// Unregister service workers in preview/iframe contexts to avoid stale content
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((r) => { if (!r.active?.scriptURL.endsWith("/private-media-worker.js")) r.unregister(); });
    });
  }
} else if ("serviceWorker" in navigator) {
  // Production: reload once when a new service worker takes control so users
  // always get the latest build without doing a hard refresh.
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (navigator.serviceWorker.controller?.scriptURL.endsWith("/private-media-worker.js")) return;
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  navigator.serviceWorker.ready.then((r) => r.update()).catch(() => {});
}

installMathPaste();
installPrivateMediaAuth();
createRoot(document.getElementById("root")!).render(<App />);
