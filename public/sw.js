/* Service worker: guarda la app completa en la primera visita para usarla sin internet.
   - Archivos de /assets/ (su nombre cambia con el contenido): primero la caché.
   - Lo demás: primero la red, con la caché de respaldo si falla o tarda demasiado.
   - Los recursos de otros dominios (Pyodide, APIs de IA) NO se tocan.
   La versión y la lista de archivos las escribe la compilación (ver vite.config.ts). */
const CACHE = 'ci-__VERSION__'
const FILES = ['./', './index.html' /*__FILES__*/]
const SLOW_MS = 4000

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      // Los de /assets/ no cambian bajo el mismo nombre: se reutiliza la descarga que ya hizo la página.
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: f.includes('/assets/') ? 'default' : 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ci-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const cached = (req) => caches.match(req, { ignoreVary: true })

function fromNetwork(req) {
  return fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(req, copy))
    }
    return res
  })
}

/** Una red que no responde no debe dejar la pantalla en blanco si ya hay copia. */
function networkFirst(req) {
  const network = fromNetwork(req)
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS)).then(() => cached(req))
  const fallback = () => cached(req).then((hit) => hit || (req.mode === 'navigate' ? cached('./index.html') : Response.error()))
  return Promise.race([network, slow.then((hit) => hit || network)]).catch(fallback)
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  e.respondWith(url.pathname.includes('/assets/') ? cached(req).then((hit) => hit || fromNetwork(req)) : networkFirst(req))
})
