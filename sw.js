/* Service worker - ONS OdontoTécnica
   Para forçar a atualização do app em todos os celulares, mude o nome da VERSAO. */
const VERSAO = 'ons-v5-2026-12';
const NUCLEO = ['./', './index.html', './ficha.html', './manifest.json', './icon-192x192.png', './icon-512x512.png', './icon-180x180.png', './icon-maskable-192x192.png', './icon-maskable-512x512.png'];
/* Bibliotecas externas guardadas na instalação, para o app abrir também sem internet */
const EXTERNOS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all([
    ...NUCLEO.map(u => c.add(u).catch(() => null)),
    ...EXTERNOS.map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r)).catch(() => null))
  ])));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('supabase.co')) return; /* dados online: sempre direto */

  /* Páginas (app e ficha do QR): tenta a internet primeiro; sem internet usa a cópia guardada */
  if (r.mode === 'navigate') {
    const ficha = u.pathname.endsWith('/ficha.html');
    e.respondWith(
      fetch(r).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => caches.match(r, { ignoreSearch: true }).then(m =>
        m || caches.match(ficha ? './ficha.html' : './index.html')))
    );
    return;
  }

  /* Demais arquivos (ícones, fontes, bibliotecas): usa a cópia e completa pela internet */
  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') {
        const cp = res.clone();
        caches.open(VERSAO).then(c => c.put(r, cp));
      }
      return res;
    }).catch(() => Response.error()))
  );
});
