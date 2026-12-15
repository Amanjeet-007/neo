// StepStack Dashboard service worker. Scope: /stepstack/dashboard (registered by install-app.tsx).
// It caches nothing, so no one's tasks stay on a shared computer. When the network is down it shows
// a short offline page instead of the browser's error.
const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>StepStack Dashboard</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#0c0c0b;color:#edece8;text-align:center;padding:24px}
p{color:#8f8d86}button{margin-top:16px;background:#ff6a3d;color:#0c0c0b;border:0;border-radius:999px;padding:10px 18px;font-weight:600;cursor:pointer}</style>
</head><body><div><h1>You're offline</h1><p>Your dashboard needs the internet. StepStack in Chrome still works offline.</p>
<button onclick="location.reload()">Try again</button></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(
    fetch(e.request).catch(() => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
  );
});
