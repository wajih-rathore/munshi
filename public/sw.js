// Munshi's service worker (registered by src/app/sw-register.tsx). It makes the app installable and lets Family Guard
// show alerts as phone notifications: Chrome on Android shows notifications only through a service worker.
// No fetch handler on purpose: nothing is cached, so money data (/api/**) always comes live from the bank.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Tapping an alert brings Family Guard to the front, or opens it.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).pathname === "/guardian");
      return open ? open.focus() : self.clients.openWindow("/guardian");
    }),
  );
});
