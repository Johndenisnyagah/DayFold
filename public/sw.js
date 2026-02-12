// Minimal Service Worker to support Web Push and iOS "Add to Home Screen" notifications
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(clients.claim());
});

// Listener for background notifications (if push is implemented later)
self.addEventListener('push', (event) => {
    const data = event.data ? event.data.json() : {};
    const title = data.title || 'DayFold Reminder';
    const options = {
        body: data.body || 'You have tasks to check!',
        icon: '/logo_v2.png',
        badge: '/logo_v2.png',
        tag: 'dayfold-reminder'
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

// Listener for notification clicks
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then((clientList) => {
            if (clientList.length > 0) {
                return clientList[0].focus();
            }
            return clients.openWindow('/');
        })
    );
});
