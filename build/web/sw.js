// Cały program leży w telefonie, więc działa bez internetu. Notatki są osobno (IndexedDB) i ten plik ich nie dotyka
const NAME = 'apupit-__HASZ__', FILES = __PLIKI__
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('apupit-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())))
// Nowa wersja czeka, aż ktoś ją przyjmie albo zamknie program, żeby nie podmienić plików w trakcie nauki
self.addEventListener('message', e => e.data === 'nowa' && self.skipWaiting())
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true })).then(r => r || fetch(e.request)))
})
