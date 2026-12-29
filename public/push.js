// Service worker that shows notifications while LootPanel is closed. See src/app/core/push.service.ts.
self.addEventListener('push', (event) => {
  const { text } = event.data.json();
  event.waitUntil(
    self.registration.showNotification('LootPanel', { body: text, icon: 'icon-192.png' }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async ([open]) => {
      if (!open) return self.clients.openWindow('/bots');
      return open.focus();
    }),
  );
});
