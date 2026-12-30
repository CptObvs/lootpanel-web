// Service worker that shows notifications while LootPanel is closed. See src/app/core/push.service.ts.
self.addEventListener('push', (event) => {
  const { text, path } = event.data.json();
  event.waitUntil(
    self.registration.showNotification('LootPanel', {
      body: text,
      icon: 'icon-192.png',
      data: path,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data ?? '/bots';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      // Not the documentation of the API.
      const open = windows.find(({ url }) => !new URL(url).pathname.startsWith('/api/'));
      if (!open) return self.clients.openWindow(path);
      // The app changes the page itself, so that nothing is lost.
      open.postMessage({ path });
      return open.focus();
    }),
  );
});
