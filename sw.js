const CACHE = "fumitrack-v4";
const JS = ["js/config.js", "js/tabs.js", "js/store.js", "js/calc.js", "js/room.js", "js/render.js", "js/entry.js", "js/audit.js", "js/ct.js", "js/retention.js", "js/leak.js", "js/io.js", "js/main.js"];
const CDN = ["https://cdn.tailwindcss.com/3.4.17", "https://cdn.jsdelivr.net/npm/chart.js@4.4.1",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4", "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => Promise.allSettled(["./", "index.html", "logo-barantin.png", ...JS, ...CDN]
    .map(u => c.add(new Request(u, { mode: u.startsWith("http") ? "no-cors" : "same-origin" }))))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.endsWith("supabase.co")) return;   // data Supabase tidak di-cache
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === "opaque")) caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r; })
      .catch(() => hit || caches.match("index.html"));
    return hit || net;
  }));
});
