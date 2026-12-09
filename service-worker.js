
/* =========================================
   ZIWAN YATTRA - OFFLINE SERVICE WORKER
   Version 3

   OFFLINE:
   Home, static pages, tools, saved images,
   CSS, JS, icons and offline fallback.

   ONLINE:
   News, Articles, AI, Admin, APIs.

   Firebase Push Notifications preserved.
========================================= */

"use strict";

const CACHE_PREFIX = "zy-offline-";
const CACHE_NAME = `${CACHE_PREFIX}v3`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v3`;

const PRECACHE_FILES = [
  "/",
  "/index.html",
  "/index2.html",
  "/manifest.json",

  // Icons
  "/icons/favicon-48.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",

  // Images
  "/images/shopping-banner.jpg",

  // Static pages
  "/about.html",
  "/contact.html",
  "/creator-services.html",
  "/daily-tools.html",
  "/disclaimer.html",
  "/education.html",
  "/gaming.html",
  "/government-services.html",
  "/mobile-help.html",
  "/privacy-policy.html",
  "/shopping.html",
  "/technician.html",
  "/ZIWAN-YATTRA-Computer-Tech-Book-Language-Fix.html",
  "/ziwan-yattra-rewards-promo-1.html"
];

// These pages always require internet.
const ONLINE_ONLY_PATHS = new Set([
  "/daily-updates.html",
  "/article.html",
  "/ai-knowledge.html",
  "/admin.html"
]);

// =========================================
// FIREBASE PUSH NOTIFICATIONS
// =========================================

let firebaseMessagingReady = false;

try {
  importScripts(
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
  );

  if (!self.firebase) {
    throw new Error("Firebase SDK did not load.");
  }

  if (!firebase.apps.length) {
    firebase.initializeApp({
      apiKey: "AIzaSyCH5b5R2LRUMJCnh00HvbsI35KErb3zjjk",
      authDomain: "ziwan-yattra.firebaseapp.com",
      projectId: "ziwan-yattra",
      storageBucket: "ziwan-yattra.firebasestorage.app",
      messagingSenderId: "932726571298",
      appId: "1:932726571298:web:87735dec31ae2acfaaa57b",
      measurementId: "G-1CPNLKFBPT"
    });
  }

  const messaging = firebase.messaging();

  if (
    typeof messaging.setBackgroundMessageHandler !== "function"
  ) {
    throw new Error(
      "Firebase background messaging handler unavailable."
    );
  }

  messaging.setBackgroundMessageHandler((payload) => {
    const data = payload.data || {};
    const notification = payload.notification || {};

    const title =
      data.title ||
      notification.title ||
      "ZIWAN YATTRA";

    return self.registration.showNotification(title, {
      body:
        data.body ||
        notification.body ||
        "A new update is available!",

      icon: "/icons/icon-192.png",

      badge: "/icons/favicon-48.png",

      data: {
        url: data.url || "/"
      }
    });
  });

  firebaseMessagingReady = true;

  console.log("ZIWAN YATTRA Firebase messaging ready.");

} catch (error) {
  // Firebase failure must not stop offline functionality.
  console.error(
    "ZIWAN YATTRA Firebase initialization failed:",
    error
  );
}

// =========================================
// NOTIFICATION CLICK
// =========================================

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  let targetUrl;

  try {
    targetUrl = new URL(
      event.notification.data?.url || "/",
      self.location.origin
    );

    if (targetUrl.origin !== self.location.origin) {
      return;
    }

  } catch (error) {
    targetUrl = new URL("/", self.location.origin);
  }

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((windowClients) => {

      for (const client of windowClients) {
        if (
          client.url.startsWith(self.location.origin) &&
          "focus" in client
        ) {
          if ("navigate" in client) {
            client.navigate(targetUrl.href);
          }

          return client.focus();
        }
      }

      return clients.openWindow(targetUrl.href);
    })
  );
});

// =========================================
// INSTALL
// =========================================

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Cache each file separately.
    // One missing file will not cancel installation.

    await Promise.all(
      PRECACHE_FILES.map(async (file) => {
        try {
          const response = await fetch(file, {
            cache: "reload",
            credentials: "same-origin"
          });

          if (
            response.ok &&
            response.type !== "opaque"
          ) {
            await cache.put(file, response);
          } else {
            console.warn(
              "Precache skipped:",
              file,
              response.status
            );
          }

        } catch (error) {
          console.warn(
            "Precache failed:",
            file,
            error
          );
        }
      })
    );

    await self.skipWaiting();

    console.log(
      "ZIWAN YATTRA offline installation completed."
    );

  })());
});

// =========================================
// ACTIVATE
// =========================================

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {

    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter((key) =>
          key.startsWith(CACHE_PREFIX) &&
          key !== CACHE_NAME &&
          key !== RUNTIME_CACHE
        )
        .map((key) => caches.delete(key))
    );

    await clients.claim();

    console.log(
      "ZIWAN YATTRA Service Worker activated."
    );

  })());
});

// =========================================
// OFFLINE PAGE
// =========================================

function offlinePage() {
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#6d4bd1">
<title>Offline | ZIWAN YATTRA</title>
<style>
*{box-sizing:border-box}
body{
margin:0;
min-height:100vh;
display:grid;
place-items:center;
padding:20px;
background:#f4f1ff;
color:#211d35;
font-family:Arial,sans-serif;
text-align:center
}
main{
max-width:420px;
padding:32px 24px;
background:white;
border-radius:20px;
box-shadow:0 8px 30px rgba(0,0,0,.08)
}
h1{color:#6d4bd1}
p{line-height:1.7;color:#555}
a,button{
display:inline-block;
margin:8px 4px;
padding:12px 20px;
border:0;
border-radius:12px;
background:#6d4bd1;
color:white;
text-decoration:none;
font-size:15px;
cursor:pointer
}
button{background:#211d35}
</style>
</head>
<body>
<main>
<h1>You're Offline!</h1>
<p>
Internet connection is unavailable.
Your saved ZIWAN YATTRA pages and tools
may still work offline.
</p>
<button onclick="location.reload()">Try Again</button>
<a href="/index.html">Open Home</a>
</main>
</body>
</html>`, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

// =========================================
// HELPER: SAVE SUCCESSFUL RESPONSES
// =========================================

async function saveToCache(cacheName, request, response) {
  if (
    !response ||
    !response.ok ||
    response.type === "opaque"
  ) {
    return;
  }

  try {
    const cache = await caches.open(cacheName);

    await cache.put(
      request,
      response.clone()
    );

  } catch (error) {
    console.warn("Cache save skipped:", error);
  }
}

// =========================================
// FETCH HANDLER
// =========================================

self.addEventListener("fetch", (event) => {

  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  const sameOrigin =
    url.origin === self.location.origin;

  const isNavigation =
    request.mode === "navigate";

  // Never cache API or share routes.
  if (
    sameOrigin &&
    (
      url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/share/")
    )
  ) {
    return;
  }

  // ONLINE ONLY: News, AI, Articles and Admin.
  if (
    sameOrigin &&
    ONLINE_ONLY_PATHS.has(url.pathname)
  ) {
    event.respondWith(
      fetch(request).catch(() => offlinePage())
    );

    return;
  }

  // =======================================
  // NAVIGATION: NETWORK FIRST
  // =======================================

  if (isNavigation && sameOrigin) {

    event.respondWith((async () => {

      try {
        const response = await fetch(request);

        if (response && response.ok) {
          await saveToCache(
            CACHE_NAME,
            request,
            response
          );
        }

        return response;

      } catch (error) {

        const cached =
          await caches.match(request, {
            ignoreSearch: true
          }) ||
          await caches.match(
            url.pathname === "/"
              ? "/index.html"
              : url.pathname
          );

        return cached || offlinePage();
      }

    })());

    return;
  }

  // =======================================
  // SAME-ORIGIN ASSETS
  // CSS, JS, IMAGES, ICONS
  // CACHE FIRST
  // =======================================

  if (sameOrigin) {

    event.respondWith((async () => {

      const cached = await caches.match(request);

      if (cached) {
        return cached;
      }

      try {
        const response = await fetch(request);

        if (response && response.ok) {
          await saveToCache(
            RUNTIME_CACHE,
            request,
            response
          );
        }

        return response;

      } catch (error) {
        return Response.error();
      }

    })());

    return;
  }

  // =======================================
  // EXTERNAL IMAGES AND FONTS
  // CACHE AFTER FIRST SUCCESSFUL LOAD
  // =======================================

  const isImage =
    request.destination === "image";

  const isFont =
    request.destination === "font" ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";

  if (isImage || isFont) {

    event.respondWith((async () => {

      const cache = await caches.open(RUNTIME_CACHE);

      const cached = await cache.match(request);

      if (cached) {
        return cached;
      }

      try {
        const response = await fetch(request);

        if (
          response &&
          (response.ok || response.type === "opaque")
        ) {
          try {
            await cache.put(
              request,
              response.clone()
            );
          } catch (cacheError) {
            console.warn(
              "External cache skipped:",
              cacheError
            );
          }
        }

        return response;

      } catch (error) {
        return Response.error();
      }

    })());

  }

});
