/* MY DEVOTION APP service worker: offline app shell + Firebase background push. */
const CACHE_NAME = 'my-devotion-app-v3';
const APP_SHELL = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('my-devotion-app-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE_NAME)).put('./', response.clone());
        return response;
      } catch {
        return (await caches.match('./')) || (await caches.match(request));
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    } catch {
      return new Response('This item is not available offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCo2HOlNRJWcc_jd5tW6o54tP2CGCQSOJw',
  authDomain: 'my-devotion-app.firebaseapp.com',
  projectId: 'my-devotion-app',
  storageBucket: 'my-devotion-app.firebasestorage.app',
  messagingSenderId: '1029216325255',
  appId: '1:1029216325255:web:ee7449b79a6e432bdd3222',
  measurementId: 'G-4RQBZHDV14'
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage(payload => {
  const title = payload.notification?.title || 'Time for your devotion';
  self.registration.showNotification(title, {
    body: payload.notification?.body || 'Pause. Read. Pray. Grow — open MY DEVOTION APP.',
    data: { url: './' }
  });
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./', self.location.href).href;
  event.waitUntil((async () => {
    const openWindows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of openWindows) if ('focus' in client) return client.focus();
    if (clients.openWindow) return clients.openWindow(target);
  })());
});
