// Cubierta completa para KDP (tapa blanda, 8,5 x 11 in, papel blanco, color estándar):
// contraportada + lomo + portada, con 0,125 in de sangrado por los cuatro lados.
//
//   node portada/cubierta-kdp.mjs [páginas]     (por defecto lee libro/salida/informe-validacion.json)
//
// Lomo = páginas x 0,002252 in. La portada es portada/portada_01.jpg, ajustada al formato con sangrado.
// Salida: libro/salida/calculo-desde-cero-cubierta.pdf (y un PNG de revisión).
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'

const root = resolve(import.meta.dirname, '..')
const out = resolve(root, 'libro/salida')
mkdirSync(out, { recursive: true })
const report = resolve(out, 'informe-validacion.json')
const pages = Number(process.argv[2] ?? (existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')).paginas : 0))
if (!pages) throw new Error('Indica el número de páginas del interior.')

const BLEED = 0.125, TRIM_W = 8.5, TRIM_H = 11
const SPINE = +(pages * 0.002252).toFixed(4)
const W = BLEED + TRIM_W + SPINE + TRIM_W + BLEED
const H = BLEED + TRIM_H + BLEED
// Incrustados: una página creada con setContent no puede leer file://.
const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`
const font = (f) => data(resolve(root, 'src/assets/fonts', f), 'font/woff2')
const img = data(resolve(root, 'portada/portada_01.jpg'), 'image/jpeg')
const C = { ink: '#111827', muted: '#4b5563', surface: '#f3f5f8', pre: '#0f766e', c1: '#be185d', c2: '#3730a3' }
const URL_APP = 'sergio-usma.github.io/calculo-integral-app'

const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
@font-face { font-family: Barlow; font-weight: 800; src: url('${font('barlow-condensed-800-latin.woff2')}'); }
@font-face { font-family: Barlow; font-weight: 600; src: url('${font('barlow-condensed-600-latin.woff2')}'); }
@font-face { font-family: Atkinson; font-weight: 400; src: url('${font('atkinson-hyperlegible-400-latin.woff2')}'); }
@font-face { font-family: Atkinson; font-weight: 700; src: url('${font('atkinson-hyperlegible-700-latin.woff2')}'); }
@page { size: ${W}in ${H}in; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { width: ${W}in; height: ${H}in; position: relative; overflow: hidden; background: ${C.surface}; font-family: Atkinson, sans-serif; color: ${C.ink}; }
.back { position: absolute; left: 0; top: 0; width: ${BLEED + TRIM_W}in; height: ${H}in;
  background-color: ${C.surface}; background-image: radial-gradient(#c9d0da 1.1px, transparent 1.2px); background-size: 0.25in 0.25in; }
.back-in { position: absolute; left: ${BLEED + 0.6}in; right: 0.6in; top: ${BLEED + 0.75}in; }
.kicker { font: 600 15pt/1 Barlow, sans-serif; letter-spacing: .08em; color: ${C.muted}; text-transform: uppercase; }
.back h2 { font: 800 40pt/0.95 Barlow, sans-serif; text-transform: uppercase; margin: 10pt 0 16pt; }
.back p { font-size: 12.5pt; line-height: 1.45; margin-bottom: 10pt; max-width: 6.6in; }
.mods { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.16in; margin: 18pt 0; }
.mod { border: 2.5pt solid ${C.ink}; border-radius: 7pt 7pt 0 0; padding: 10pt 11pt 12pt; color: #fff; }
.mod b { display: block; font: 800 17pt/1 Barlow, sans-serif; text-transform: uppercase; margin-bottom: 6pt; }
.mod span { font-size: 10.5pt; line-height: 1.35; display: block; }
ul.feat { list-style: none; margin: 6pt 0 0; }
ul.feat li { font-size: 12pt; line-height: 1.4; padding-left: 16pt; position: relative; margin-bottom: 6pt; }
ul.feat li::before { content: ''; position: absolute; left: 0; top: 5pt; width: 8pt; height: 8pt; background: ${C.ink}; border-radius: 1.5pt; }
.foot { position: absolute; left: 0; right: 0; bottom: 0; height: ${BLEED + 1.85}in; background: ${C.ink}; color: #fff; }
.foot-in { position: absolute; left: ${BLEED + 0.6}in; top: 0.35in; width: 5.2in; }
.foot-in b { font: 800 16pt/1.1 Barlow, sans-serif; text-transform: uppercase; display: block; margin-bottom: 4pt; }
.foot-in span { font-size: 11pt; line-height: 1.4; color: #d1d5db; }
.stripes { position: absolute; left: ${BLEED + 0.6}in; top: 0; display: flex; gap: 0.12in; transform: translateY(-50%); }
.stripes i { display: block; width: 0.9in; height: 6pt; }
/* KDP imprime el código de barras abajo a la derecha (2 x 1,2 in): se deja la caja blanca libre. */
.barcode { position: absolute; right: 0.6in; bottom: ${BLEED + 0.35}in; width: 2in; height: 1.2in; background: #fff; }
.spine { position: absolute; left: ${BLEED + TRIM_W}in; top: 0; width: ${SPINE}in; height: ${H}in; background: ${C.ink}; color: #fff; }
.spine-band { position: absolute; left: 0; right: 0; height: 0.16in; }
.spine-text { position: absolute; left: 50%; top: 50%; width: ${TRIM_H - 1.4}in; transform: translate(-50%, -50%) rotate(90deg);
  display: flex; align-items: center; justify-content: space-between; white-space: nowrap; }
.spine-title { font: 800 ${Math.min(34, SPINE * 72 * 0.5).toFixed(1)}pt/1 Barlow, sans-serif; text-transform: uppercase; letter-spacing: .02em; }
.spine-auth { font: 600 ${Math.min(15, SPINE * 72 * 0.24).toFixed(1)}pt/1 Barlow, sans-serif; text-transform: uppercase; color: #d1d5db; letter-spacing: .04em; }
.front { position: absolute; left: ${BLEED + TRIM_W + SPINE}in; top: 0; width: ${TRIM_W + BLEED}in; height: ${H}in; overflow: hidden; background: ${C.surface}; }
/* La imagen (3:4) es un poco más alta que el formato: se recorta más del margen de puntos de arriba que de abajo. */
.front img { position: absolute; left: 0; width: 100%; top: -0.24in; }
</style></head><body>
<section class="back"><div class="back-in">
  <p class="kicker">Pre-cálculo · Cálculo I · Cálculo II</p>
  <h2>Del álgebra básica<br>a la integral</h2>
  <p>Un solo libro para recorrer las matemáticas que pide un primer curso universitario, sin dar nada por sabido. Cada procedimiento va en líneas numeradas y explicadas con palabras al margen, para que veas de dónde sale cada paso y dónde está el error cuando algo no da.</p>
  <div class="mods">
    <div class="mod" style="background:${C.pre}"><b>Pre-cálculo</b><span>Álgebra, funciones, exponenciales, logaritmos y trigonometría.</span></div>
    <div class="mod" style="background:${C.c1}"><b>Cálculo I</b><span>Límites, derivadas y sus aplicaciones.</span></div>
    <div class="mod" style="background:${C.c2}"><b>Cálculo II</b><span>La integral, sus técnicas y sus aplicaciones.</span></div>
  </div>
  <ul class="feat">
    <li>28 capítulos, ejemplos resueltos paso a paso y práctica con respuestas al final de cada capítulo.</li>
    <li>Recuadros con lo que conviene recordar y el error más común en cada tema.</li>
    <li>Un código QR en cada lección: la app abre el mismo ejercicio con pistas, su gráfica y variantes ilimitadas para practicar.</li>
  </ul>
</div>
<div class="foot">
  <div class="stripes"><i style="background:${C.pre}"></i><i style="background:${C.c1}"></i><i style="background:${C.c2}"></i></div>
  <div class="foot-in"><b>Edgar Licona, Ph.D. y Sergio Usma, MBA</b><span>App gratuita con todos los ejercicios:<br>${URL_APP}</span></div>
  <div class="barcode"></div>
</div></section>
<section class="spine">
  <div class="spine-band" style="top:${BLEED + 0.45}in;background:${C.pre}"></div>
  <div class="spine-band" style="top:${BLEED + 0.61}in;background:${C.c1}"></div>
  <div class="spine-band" style="top:${BLEED + 0.77}in;background:${C.c2}"></div>
  <div class="spine-text"><span class="spine-title">Cálculo desde cero</span><span class="spine-auth">Licona · Usma</span></div>
</section>
<section class="front"><img src="${img}" alt=""></section>
</body></html>`

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: Math.ceil(W * 96), height: Math.ceil(H * 96) } })
await page.setContent(html, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const pdf = resolve(out, 'calculo-desde-cero-cubierta.pdf')
await page.pdf({ path: pdf, width: `${W}in`, height: `${H}in`, printBackground: true, pageRanges: '1' })
await page.screenshot({ path: resolve(out, 'cubierta-revision.png') })
await browser.close()
// Chrome redondea el tamaño de página: se fija exacto, como en el interior.
execFileSync(process.env.PYTHON ?? 'python', ['-c', `import pymupdf,sys
d=pymupdf.open(sys.argv[1]); r=pymupdf.Rect(0,0,${(W * 72).toFixed(3)},${(H * 72).toFixed(3)})
for p in d: p.set_mediabox(r)
d.set_metadata({'title':'Cálculo desde cero (cubierta)','author':'Sergio Usma'}); d.saveIncr()`, pdf])
console.log(JSON.stringify({ paginas: pages, lomo_in: SPINE, ancho_in: +W.toFixed(4), alto_in: H, pdf }))
