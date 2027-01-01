// The lock-screen text never names a person, medicine or condition.
self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('Alaga', {
      body: 'You have a reminder.',
      icon: '/icons/icon-192.png',
      tag: 'alaga-reminder',
      renotify: true,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/today'));
});
