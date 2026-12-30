// publica.ps1 canvia aquest número en publicar
const CACHE = 'climb-202612301619';
// Les imatges i les llibreries QR es conserven entre versions
const IMG_CACHE = 'climb-img-1';

const FILES = [
  './', './index.html', './app.js', './style.css', './manifest.json',
  './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './ma.png', './sol.png', './muntanya.png', './lliri.png', './torii.png', './nuvol.png', './columna.png',
  './escalfament/dits.png', './escalfament/banda.png', './escalfament/penjada.png', './escalfament/regleta.png', './escalfament/avantbracos.png',
  './art/lluna.png', './art/puny.png', './art/meditacio.png', './art/mans-roca.png', './art/catedral.png', './art/espina.png',
  './art/forat.png', './art/mussol.png', './art/mans-pinca.png', './art/gacha.png', './art/cos.png',
  './exercicis/4x4.png', './exercicis/abdominals.png', './exercicis/autos.png', './exercicis/bloc-limit.png', './exercicis/campus.png',
  './exercicis/curl-biceps.png', './exercicis/curl-canell-invers.png', './exercicis/curl-canell.png', './exercicis/curl-goma.png',
  './exercicis/curl-martell.png', './exercicis/dits-5x10.png', './exercicis/dominades-excentriques.png', './exercicis/dominades-llast.png',
  './exercicis/dominades.png', './exercicis/elevacions-cames.png', './exercicis/cames-estirat.png', './exercicis/extensions-triceps-goma.png', './exercicis/face-pull-goma.png',
  './exercicis/foam-roller.png', './exercicis/fons-triceps.png', './exercicis/hollow-body.png', './exercicis/kilter-board.png',
  './exercicis/lliure.png', './exercicis/lock-off.png', './exercicis/massilla.png', './exercicis/penjades-ma-oberta.png',
  './exercicis/penjades-regleta-20.png', './exercicis/pinca-disc.png', './exercicis/pistol-squats.png', './exercicis/planxa-lateral.png',
  './exercicis/planxa.png', './exercicis/press-banca.png', './exercicis/remada-invertida.png', './exercicis/remada-manuelles.png',
  './exercicis/repeaters.png', './exercicis/resistencia.png', './exercicis/series-dominades.png', './exercicis/suspensions-maximes.png',
  './exercicis/tecnica-peus.png', './exercicis/volum-facil.png', './exercicis/wrist-roller.png', './exercicis/toes-to-bar.png',
  './exercicis/esquats.png', './exercicis/correr.png', './exercicis/zancades.png', './exercicis/pont-glutis.png',
  './exercicis/elevacions-bessons.png', './exercicis/mobilitat-malucs.png', './exercicis/passos-alts.png', './exercicis/rotacio-externa.png',
  './exercicis/rotacio-interna.png', './exercicis/flexions-escapulars.png', './exercicis/mobilitat-espatlles.png', './exercicis/y-t-w.png',
  './exercicis/push-up-plus.png', './exercicis/flexions.png', './exercicis/extensions-canell.png', './exercicis/pronacio-supinacio.png',
  './exercicis/obrir-dits-goma.png', './exercicis/press-espatlles.png', './exercicis/flexions-pica.png', './exercicis/estiraments-10.png',
  './exercicis/estiraments-avantbracos.png', './exercicis/mobilitat-canells.png', './exercicis/passejar.png', './exercicis/l-sit.png',
  './exercicis/gat.png', './exercicis/esquena.png', './exercicis/estirament-abdominals.png',
  './exercicis/quadriceps.png', './exercicis/papallona.png', './exercicis/isquios.png', './exercicis/obrir-cames.png',
  './exercicis/est-coll.png', './exercicis/est-pit-paret.png', './exercicis/est-triceps-dorsal.png', './exercicis/est-genoll-pit.png',
  './exercicis/est-extensors.png', './exercicis/est-dits-oberts.png', './exercicis/est-canells-pregaria.png',
  './exercicis/multipack.png'
];

// Closca: codi, manifest i icones. La resta són imatges
const ICONS = ['./icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const SHELL = FILES.filter(f => !f.endsWith('.png') || ICONS.includes(f));
const IMAGES = FILES.filter(f => !SHELL.includes(f));
const SHELL_PATHS = SHELL.map(f => new URL(f, self.location).pathname);

// Llibreries QR de l'alarma
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'
];
const LIB_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

const storable = r => r.ok && r.status !== 206;

// Desa a IMG_CACHE només el que hi falta; una fallada no atura res
async function addMissing(urls, options) {
  const cache = await caches.open(IMG_CACHE);
  await Promise.all(urls.map(async url => {
    try {
      if (await cache.match(url, { ignoreVary: true })) return;
      const r = await fetch(url, options);
      if (storable(r)) await cache.put(url, r);
    } catch (err) { /* es tornarà a provar quan es demani */ }
  }));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // La closca ha d'entrar sencera
    await cache.addAll(SHELL.map(url => new Request(url, { cache: 'reload' })));
    await addMissing(IMAGES, { cache: 'no-cache' });
    await addMissing(LIBS, { mode: 'cors' });
  })());
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('climb-') && k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// En tocar una notificació, obre l'app (o la porta al davant)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});

// Demana a la xarxa i, si va bé, desa una còpia en segon pla
function fromNetwork(e, request, cacheName, key, options) {
  const response = fetch(request, options);
  e.waitUntil(response.then(r => {
    if (!storable(r)) return;
    const copy = r.clone();
    return caches.open(cacheName).then(c => c.put(key, copy));
  }).catch(() => {}));
  return response;
}

async function fromCache(cacheName, key) {
  const cache = await caches.open(cacheName);
  return cache.match(key, { ignoreSearch: true, ignoreVary: true });
}

// Llibreries: primer la cau
function library(e) {
  const url = e.request.url;
  const cached = caches.open(IMG_CACHE).then(c => c.match(url, { ignoreVary: true }));
  const response = cached.then(hit => hit || fromNetwork(e, url, IMG_CACHE, url, { mode: 'cors' }))
    .catch(() => Response.error());
  e.waitUntil(response);
  return response;
}

// Imatges: es serveix la còpia i es revalida en segon pla
function image(e, key) {
  const cached = fromCache(IMG_CACHE, key);
  const network = fromNetwork(e, e.request, IMG_CACHE, key, { cache: 'no-cache' });
  return cached.then(hit => hit || network).catch(() => Response.error());
}

// Closca: primer la xarxa; si falla o triga més de 3 s, la còpia
async function shell(e, key) {
  const network = fromNetwork(e, e.request, CACHE, key, { cache: 'no-cache' });
  let cached = await fromCache(CACHE, key);
  if (!cached && e.request.mode === 'navigate') cached = await fromCache(CACHE, './index.html');
  if (!cached) return network.catch(() => Response.error());
  let timer;
  const slow = new Promise(resolve => { timer = setTimeout(resolve, 3000, cached); });
  return Promise.race([network.catch(() => cached), slow]).finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', e => {
  const request = e.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    if (request.destination === 'script' && LIB_HOSTS.includes(url.hostname)) e.respondWith(library(e));
    return;
  }

  // La clau es desa sense paràmetres per no acumular còpies
  const key = url.origin + url.pathname;
  const isImage = !SHELL_PATHS.includes(url.pathname) &&
    (request.destination === 'image' || url.pathname.endsWith('.png'));
  e.respondWith(isImage ? image(e, key) : shell(e, key));
});

// Avís del test mensual amb l'app tancada. El navegador decideix quan desperta això (Android, app instal·lada)
self.addEventListener('periodicsync', e => { if (e.tag === 'test') e.waitUntil(testNotice()); });
async function testNotice() {
  const cache = await caches.open(IMG_CACHE), r = await cache.match('./_avis.json');
  if (!r) return;
  const a = await r.json(), n = new Date(), p = v => String(v).padStart(2, '0');
  const day = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
  if (!a.on || day < a.from || day > a.to || a.last === day || n.getHours() < 9) return;
  await self.registration.showNotification('Test mensual', { body: 'Ja toca fer-lo', icon: './icon-192.png', tag: 'test' });
  await cache.put('./_avis.json', new Response(JSON.stringify({ ...a, last: day })));
}
