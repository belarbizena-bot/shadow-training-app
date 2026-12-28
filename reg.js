/*! © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction, copie ou réutilisation interdites sans autorisation écrite. */
"serviceWorker"in navigator&&!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())&&addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
