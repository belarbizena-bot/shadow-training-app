// © 2026 Zenaghi Belarbi. Tous droits réservés.
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
