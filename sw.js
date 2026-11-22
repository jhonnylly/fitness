/* Service Worker de My Fitness Tracker.
   Para que la app funcione en el gimnasio sin cobertura.

   ── Reglas que sostienen esto ──
   1. El HTML va SIEMPRE a la red primero. La app se actualiza desde Ajustes
      comparando APP_VERSION con la publicada; si el HTML se sirviera de caché,
      esa comprobación mentiría y quedarías clavado en una versión vieja. Sin
      red, entonces sí, se sirve el del caché.
   2. Lo que NO es de esta app no se toca. Firestore y Firebase Auth tienen que
      ir a la red siempre: cachear respuestas de la base de datos es la forma
      más rápida de enseñar datos viejos como si fueran buenos.
   3. Solo GET. Un POST cacheado no tiene sentido y sí consecuencias.
   4. Todo lo que falle cae a la red sin ruido: un Service Worker roto no puede
      dejar la app inservible. */

/* v2 (22/11/2026): las 19 fotos de músculo pasan de naranja a amarillo Señal.
   Con el nombre nuevo, al activarse se borra el caché viejo y el iPhone no
   enseña las naranjas ni una sola vez. */
const CACHE = 'fitness-v2';

/* Lo imprescindible para arrancar sin red. Las fotos de músculo entran porque
   son el contenido pesado que se mira en mitad de una serie; los 121 SVG de
   siluetas no, porque solo se usan de reserva y son ~1 MB. Esos se guardan
   solos la primera vez que se ven. */
const ESENCIALES = [
  './',
  './index.html',
  './img/esfera/esfera.webp',           // la esfera de Inicio sin red (el vídeo no se guarda)
  './img/ejercicios/lista.js',
  './img/ejercicios/musculos.js',
  './manifest.json',
  /* La fuente de las cifras (2,1 KB). Entra de entrada y no bajo demanda: con
     font-display:swap, llegar tarde significa ver los números saltar de una
     fuente a otra delante de ti. */
  './fuentes/oswald-cifras.woff2',
  './icons/icono-192.png',
  './icons/icono-512.png',
  /* Las 19 fotos de músculo entran de entrada (~1,3 MB) y no bajo demanda: son
     lo que miras al abrir un ejercicio, y sin cobertura no da tiempo a que se
     guarden solas la primera vez. Los 121 SVG de siluetas NO: solo se usan de
     reserva para los músculos sin foto y son otros ~1 MB. */
  './img/musculos/abdominal.webp',
  './img/musculos/abductor.webp',
  './img/musculos/antebrazo.webp',
  './img/musculos/biceps.webp',
  './img/musculos/cuadriceps.webp',
  './img/musculos/deltoides.webp',
  './img/musculos/deltoides_post.webp',
  './img/musculos/dorsal.webp',
  './img/musculos/gemelo.webp',
  './img/musculos/gluteo.webp',
  './img/musculos/isquios.webp',
  './img/musculos/lumbar.webp',
  './img/musculos/oblicuo.webp',
  './img/musculos/pectoral.webp',
  './img/musculos/romboides.webp',
  './img/musculos/triceps.webp',
  // 24/09/2026: las tres que faltaban.
  './img/musculos/aductor.webp',
  './img/musculos/trapecio.webp',
  './img/musculos/tibial.webp',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Uno a uno: si falla un fichero, no se cae la instalación entera.
    // cache:'reload' salta el caché HTTP (GitHub Pages da max-age=600): sin esto
    // podría guardar la versión vieja de un fichero recién cambiado.
    await Promise.all(ESENCIALES.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter(n => n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

/* Ficheros que cambian con cada ejercicio nuevo: van a la red primero (ver el
   fetch). Mismas rutas que en ESENCIALES. */
const CATALOGO = ['/img/ejercicios/lista.js', '/img/ejercicios/musculos.js'];

/* Dominios que NUNCA se interceptan: son datos vivos o autenticación. */
const FUERA = ['firestore.googleapis.com', 'identitytoolkit.googleapis.com',
               'securetoken.googleapis.com', 'firebaseinstallations.googleapis.com'];

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FUERA.some(d => url.hostname.includes(d))) return;

  const esHTML = req.mode === 'navigate' ||
                 (req.headers.get('accept') || '').includes('text/html');

  /* Los vídeos no se tocan (26/09/2026, al publicar demo.html): el navegador
     los pide a trozos (Range → 206), el caché no guarda respuestas parciales y
     Safari puede no reproducir un vídeo que pasa por el Service Worker. */
  if (/\.(mp4|webm)$/i.test(url.pathname)) return;

  if (esHTML) {
    /* Solo la APP se guarda como la copia para abrir sin red. Hasta el
       26/09/2026 cualquier página (legal.html, demo.html) se guardaba ENCIMA de
       index.html: después de mirarlas, abrir la app sin cobertura enseñaba esa
       página en vez de la app. Las demás se guardan con su propio nombre. */
    const esApp = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    // Red primero, caché como red de seguridad.
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        c.put(esApp ? './index.html' : req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        if (!esApp) return (await c.match(req, { ignoreSearch: true })) || Response.error();
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  /* El catálogo de ejercicios, también red primero. Antes iba con el resto
     (caché al instante y refresco por detrás) y el 24/09/2026 lo pilló Jhon: tras
     añadir ejercicios, el iPhone abría la versión nueva del HTML con el catálogo
     VIEJO, y los nuevos no salían hasta la siguiente vez que se abría la app.
     `no-cache` obliga a preguntar al servidor si ha cambiado: GitHub Pages manda
     max-age=600 y sin esto el navegador podría dar por bueno, durante diez
     minutos, el fichero que tiene sin preguntar. Si no ha cambiado, la respuesta
     es un 304 de nada. Sin red, el del caché. */
  if (CATALOGO.some(f => url.pathname.endsWith(f))) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) c.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || Response.error();
      }
    })());
    return;
  }

  /* El resto (imágenes, JS, Chart.js): se sirve del caché al instante y se
     refresca por detrás. Así una imagen que cambie se actualiza sola en la
     siguiente visita, sin tener que renombrar el caché a mano. */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardada = await c.match(req);
    const enRed = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    return guardada || (await enRed) || Response.error();
  })());
});

/* La app pide vaciarlo desde Ajustes si algo va mal. Es la salida de
   emergencia: un Service Worker se queda instalado, y sin esto habría que
   explicarle a alguien cómo borrar datos del sitio desde el navegador. */
self.addEventListener('message', e => {
  if (e.data === 'limpiar') {
    e.waitUntil((async () => {
      const nombres = await caches.keys();
      await Promise.all(nombres.map(n => caches.delete(n)));
      await self.registration.unregister();
    })());
  }
});
