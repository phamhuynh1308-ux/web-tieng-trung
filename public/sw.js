/* HánNgữ Speak PWA Service Worker (v24.0)
 * - App Shell & static assets: Cache-first / Stale-while-revalidate for full offline learning
 * - Audio (/audio/*.mp3 and /api/tts?...): Cache-first with LRU-style cap so heard Mandarin audio works offline
 * - API calls (except /api/tts): Network-first (never serve stale auth/progress)
 * - Web Push notifications: Display daily Streak reminder & focus/open app on click
 */

const SHELL_CACHE = "hanngu-shell-v57";
const AUDIO_CACHE = "hanngu-audio-v23";
// Dữ liệu nét chữ (hanzi-writer-data trên jsDelivr): lưu lại để tập viết chạy được khi offline.
const STROKE_CACHE = "hanngu-strokes-v1";
const MAX_CACHED_AUDIO = 450;

const PRECACHE_URLS = [
  "/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== AUDIO_CACHE && k !== STROKE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimAudioCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_CACHED_AUDIO) {
      const excess = keys.length - MAX_CACHED_AUDIO;
      await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
    }
  } catch {
    // ignore trim errors
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.hostname === "cdn.jsdelivr.net" && url.pathname.startsWith("/npm/hanzi-writer-data")) {
    event.respondWith(
      caches.open(STROKE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const res = await fetch(request);
          if (res.ok) cache.put(request, res.clone());
          return res;
        } catch {
          return new Response("", { status: 503, statusText: "Offline" });
        }
      })
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  // 1. Audio files (/audio/*.mp3 & /api/tts?...): Cache-first for instant replay + offline audio
  if (url.pathname.startsWith("/audio/") || url.pathname === "/api/tts") {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkRes = await fetch(request);
          if (networkRes.ok) {
            cache.put(request, networkRes.clone());
            trimAudioCache(cache);
          }
          return networkRes;
        } catch {
          return new Response("", { status: 503, statusText: "Offline" });
        }
      })
    );
    return;
  }

  // 2. Dynamic API routes: Network-only (auth, D1 sync, push)
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // 3. Navigation requests (SPA HTML): Network-first with offline fallback to cached "/"
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.match("/").then((r) => r || new Response("Offline", { status: 503 })))
    );
    return;
  }

  // 4. Static hashed JS/CSS chunks (/assets/*) & icons: Cache-first (immutable) or Stale-while-revalidate
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const networkRes = await fetch(request);
        if (networkRes.ok) {
          cache.put(request, networkRes.clone());
        }
        return networkRes;
      })
    );
    return;
  }

  // Default: Stale-while-revalidate for other static files
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const fetchPromise = fetch(request)
        .then((networkRes) => {
          if (networkRes.ok) cache.put(request, networkRes.clone());
          return networkRes;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});

// Handle Web Push daily study reminder notifications
self.addEventListener("push", (event) => {
  let data = {
    title: "HánNgữ Speak — Đến giờ học rồi!",
    body: "Dành 5 phút lật thẻ từ vựng & luyện phát âm để giữ chuỗi Streak hôm nay nhé!",
    url: "/",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch {
    // use default payload
  }

  const buildFromSummary = async () => {
    // Push rỗng: dùng bản tóm tắt mà app đã lưu lần mở gần nhất (chuỗi, thẻ đến hạn).
    try {
      const cache = await caches.open("hanngu-reminder-v1");
      const res = await cache.match("/__reminder.json");
      if (!res) return;
      const s = await res.json();
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const studiedToday = s.lastStudyDate === today;
      const due = Number(s.due) || 0;
      const streak = Number(s.streak) || 0;
      if (!studiedToday && streak > 0) {
        data.title = `Chuỗi ${streak} ngày sắp mất`;
        data.body = due > 0 ? `Học 2 phút để giữ chuỗi. Còn ${due} thẻ đến hạn ôn.` : "Học 2 phút để giữ chuỗi hôm nay nhé.";
      } else if (!studiedToday && due > 0) {
        data.title = "Đến giờ học rồi";
        data.body = `Có ${due} thẻ sắp quên, ôn nhanh 2 phút nhé.`;
      } else if (studiedToday && due > 0) {
        data.title = "Hôm nay bạn đã học rồi";
        data.body = `Còn ${due} thẻ đến hạn, ôn thêm cho chắc nhé.`;
      }
    } catch {
      // giữ nội dung mặc định
    }
  };

  event.waitUntil(
    buildFromSummary().then(() =>
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "hanngu-daily-reminder",
      renotify: true,
      data: { url: data.url || "/" },
    })
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
