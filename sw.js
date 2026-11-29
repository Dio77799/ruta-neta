/* Ruta Neta — modo sin conexión. Primero la red (así siempre ves la versión nueva) y, si no hay
   internet, lo guardado. Para publicar una versión nueva, sube el número de VERSION. */
const VERSION = 'ruta-neta-v1.0.0';
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/util.js', './js/store.js', './js/calc.js', './js/charts.js', './js/pdf.js', './js/reporte.js', './js/notify.js', './js/ui.js', './js/app.js',
  './js/views/formularios.js', './js/views/bienvenida.js', './js/views/inicio.js', './js/views/datos.js', './js/views/graficos.js',
  './js/views/reportes.js', './js/views/tareas.js', './js/views/ajustes.js', './js/views/guia.js', './js/views/mas.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(resp => {
      if (resp && resp.ok) { const copia = resp.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return resp;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ruta = (e.notification.data && e.notification.data.ruta) || '#/inicio';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { c.postMessage({ tipo: 'navegar', ruta }); return c.focus(); }
    return self.clients.openWindow('./index.html' + ruta);
  }));
});
