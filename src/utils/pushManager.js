/**
 * Web Push Notification Manager for StrawChat
 * Handles Service Worker registration, VAPID conversion, subscribe/unsubscribe,
 * and sync with server endpoints.
 */

// Helper to convert VAPID public key from base64url to Uint8Array
export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Check if push notifications and service worker are supported in current browser
export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

// Get current browser permission state
export function getNotificationPermission() {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

// Check if running on iOS Safari in non-installed browser mode
export function isIosSafari() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isStandalone =
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;

  return isIos && !isStandalone;
}

// Register service worker if not already registered
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    });
    return registration;
  } catch (err) {
    console.error('[ServiceWorker] Registration failed:', err);
    return null;
  }
}

// Get active push subscription for this browser
export async function getExistingSubscription() {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch (err) {
    console.error('[PushManager] Error fetching existing subscription:', err);
    return null;
  }
}

// Subscribe this browser device to push notifications
export async function subscribeDeviceToPush(vapidPublicKey, apiBaseUrl = '/api', authToken = '') {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported in this browser.');
  }

  if (!vapidPublicKey) {
    throw new Error('VAPID public key is missing.');
  }

  // 1. Ensure service worker is registered and ready
  const registration = await navigator.serviceWorker.ready;

  // 2. Subscribe with PushManager
  const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey
  });

  const subJson = subscription.toJSON();

  // 3. Send subscription to server
  const res = await fetch(`${apiBaseUrl}/push/subscribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      token: authToken || localStorage.getItem('token') || ''
    },
    body: JSON.stringify({
      endpoint: subJson.endpoint,
      keys: subJson.keys,
      userAgent: navigator.userAgent
    })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to save push subscription on server.');
  }

  return { subscription, data };
}

// Unsubscribe this device from push notifications
export async function unsubscribeDeviceFromPush(apiBaseUrl = '/api', authToken = '') {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      // Notify server to remove this subscription
      await fetch(`${apiBaseUrl}/push/unsubscribe`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          token: authToken || localStorage.getItem('token') || ''
        },
        body: JSON.stringify({ endpoint })
      }).catch((e) => console.warn('[PushManager] Unsubscribe API call error:', e.message));
    }

    return true;
  } catch (err) {
    console.error('[PushManager] Unsubscribe failed:', err);
    return false;
  }
}

// Sync subscription on login to ensure this device belongs to the current user
export async function syncPushOnLogin(apiBaseUrl = '/api', authToken = '') {
  if (!isPushSupported() || Notification.permission !== 'granted') return;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const subJson = subscription.toJSON();
      await fetch(`${apiBaseUrl}/push/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          token: authToken || localStorage.getItem('token') || ''
        },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
          userAgent: navigator.userAgent
        })
      });
    }
  } catch (err) {
    console.warn('[PushManager] Sync on login error:', err.message);
  }
}
