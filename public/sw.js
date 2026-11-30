/* eslint-disable no-restricted-globals */
// StrawChat Service Worker
// Strictly handles: push, notificationclick, pushsubscriptionchange
// NO fetch caching or offline caching (to prevent stale deployments)

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle incoming Web Push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch (err) {
    try {
      payload = { title: 'StrawChat', body: event.data.text() };
    } catch {
      return;
    }
  }

  const {
    title = 'StrawChat',
    body = 'New message',
    icon = '/icon-192.png',
    badge = '/icon-192.png',
    tag = 'strawchat-general',
    data = {}
  } = payload;

  event.waitUntil(
    (async () => {
      // 1. Check if any window client is already visible and focused
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
      });

      const isAppFocused = allClients.some(
        (client) => client.visibilityState === 'visible' && client.focused
      );

      // If user is actively looking at StrawChat, skip showing system notification
      if (isAppFocused) {
        return;
      }

      // 2. Collapse notifications for the same chat tag
      let finalTitle = title;
      let finalBody = body;
      let messageCount = 1;

      if (tag) {
        const existingNotifications = await self.registration.getNotifications({ tag });
        if (existingNotifications && existingNotifications.length > 0) {
          const oldNotification = existingNotifications[0];
          const oldCount = (oldNotification.data && oldNotification.data.messageCount) || 1;
          messageCount = oldCount + 1;
          finalBody = `${messageCount} new messages`;
          // Keep sender or chat name in title
          if (oldNotification.title) {
            finalTitle = oldNotification.title;
          }
          oldNotification.close();
        }
      }

      // 3. Show notification
      const notificationOptions = {
        body: finalBody,
        icon: icon || '/icon-192.png',
        badge: badge || '/icon-192.png',
        tag: tag || 'strawchat-chat',
        renotify: true,
        data: {
          ...data,
          messageCount,
          tag,
          timestamp: Date.now()
        }
      };

      return self.registration.showNotification(finalTitle, notificationOptions);
    })()
  );
});

// Handle user clicking on notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notificationData = event.notification.data || {};
  const { chatId, messageId, chatType, url } = notificationData;

  // Destination URL with parameters for cold start
  let targetUrl = '/';
  if (chatId) {
    const params = new URLSearchParams();
    params.set('chat', chatId);
    if (messageId) params.set('msg', messageId);
    if (chatType) params.set('type', chatType);
    targetUrl = `/?${params.toString()}`;
  } else if (url) {
    targetUrl = url;
  }

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
      });

      // 1. If a StrawChat window is already open, focus it and postMessage
      for (const client of windowClients) {
        if ('focus' in client) {
          await client.focus();
          client.postMessage({
            type: 'NAVIGATE_TO_CHAT',
            chatId,
            messageId,
            chatType,
            url: targetUrl
          });
          return;
        }
      }

      // 2. If no window is open, open a new window
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })()
  );
});

// Handle push subscription refresh / expiration by browser
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldSubscription = event.oldSubscription;
        const newSubscription = await self.registration.pushManager.subscribe(
          event.newSubscription ? event.newSubscription.options : { userVisibleOnly: true }
        );

        // Notify open clients so they can sync with server using the active auth token
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach((client) => {
          client.postMessage({
            type: 'PUSH_SUBSCRIPTION_CHANGED',
            oldEndpoint: oldSubscription ? oldSubscription.endpoint : null,
            newSubscription: newSubscription ? newSubscription.toJSON() : null
          });
        });
      } catch (err) {
        console.error('Failed to handle pushsubscriptionchange:', err);
      }
    })()
  );
});
