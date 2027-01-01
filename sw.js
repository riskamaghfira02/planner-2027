// Menyimpan aplikasi di perangkat supaya bisa dibuka tanpa internet.
const SIMPANAN = 'planner-3';
const INTI = ['./', 'gaya.css', 'config.js', 'preact-htm.js', 'isi.js', 'bunga.js', 'waktu.js', 'pintu.js', 'simpan.js', 'app.js', 'dzikir.json', 'manifest.webmanifest', 'ikon/192.png',
  'vendor/firebase-app-compat.js', 'vendor/firebase-auth-compat.js', 'vendor/firebase-firestore-compat.js', ...Array.from({ length: 30 }, (_, i) => 'juz/juz-' + (i + 1) + '.json')];
self.addEventListener('install', (e) => e.waitUntil(caches.open(SIMPANAN).then((c) => c.addAll(INTI.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('planner-') && n !== SIMPANAN).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), sendiri = u.origin === location.origin, huruf = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !(sendiri || huruf)) return;
  const jaring = (o) => fetch(e.request, o).then((r) => { if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(SIMPANAN).then((c) => c.put(e.request, s))); } return r; });
  const ambil = () => caches.match(e.request, { ignoreSearch: sendiri });
  // Teks Al-Qur'an dan huruf tidak berubah, jadi dari perangkat dulu. Sisanya selalu coba versi terbaru.
  if (huruf || /\/(juz|vendor)\//.test(u.pathname)) e.respondWith(ambil().then((r) => r || jaring()));
  else e.respondWith(jaring({ cache: 'no-cache' }).catch(() => ambil().then((r) => r || Response.error())));
});
