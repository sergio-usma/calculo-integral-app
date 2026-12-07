// Arma el interior del libro «Cálculo desde cero» para Amazon KDP con el motor de impresión de la app.
//
//   node scripts/book/build-book.mjs            (con la app corriendo en http://localhost:5179, o BOOK_URL=...)
//
// 1. Compone cada unidad del libro (#/libro/<unidad>) y la guarda como PDF con Chrome.
// 2. Mide: páginas de cada unidad, página de cada lección, figura, tabla y término del índice.
// 3. Pagina: cada unidad empieza en impar (si termina en impar, se le agrega una página en blanco), folios en
//    romanos en los preliminares y arábigos desde la Parte I.
// 4. Vuelve a componer el contenido, las listas y el índice alfabético con esas páginas, y repite hasta que
//    nada cambie (máximo 4 pasadas).
// 5. Estampa folios, pie de página y pestañas del canto; une todo, valida para KDP y escribe el PDF final.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const BASE = process.env.BOOK_URL ?? 'http://localhost:5179/'
const OUT = resolve('libro/salida')
const TMP = resolve(OUT, 'unidades')
const FINAL = resolve(OUT, 'calculo-desde-cero-interior.pdf')
const PY = process.env.PYTHON ?? 'python'
const TOOL = resolve('scripts/book/pdftool.py')
mkdirSync(TMP, { recursive: true })

const MODULE = { precalculo: '#0f766e', 'calculo-1': '#be185d', 'calculo-2': '#3730a3' }
/** Altura de la pestaña de cada parte en el canto, en pulgadas desde el corte superior. */
const TAB = { 1: 1.0, 2: 3.75, 3: 6.5 }
/** Unidades que dependen de la paginación: se recomponen en cada pasada. */
const PAGED = new Set(['contenido', 'figuras', 'tablas', 'indice'])

const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s]`, ...a)

const browser = await chromium.launch({ channel: 'chrome' })
const ctx = await browser.newContext({ viewport: { width: 1100, height: 1400 } })

const first = await ctx.newPage()
await first.goto(`${BASE}?libro#/libro/`, { waitUntil: 'networkidle' })
await first.waitForFunction(() => !!window.__bookUnits, null, { timeout: 120000 })
const units = await first.evaluate(() => window.__bookUnits)
const terms = await first.evaluate(() => window.__bookTerms)
await first.close()
log(`${units.length} unidades`)
writeFileSync(resolve(OUT, 'resumen.json'), JSON.stringify({ units, terms }, null, 1))

/** Compone una lista de unidades en paralelo, con las páginas de la pasada anterior. */
async function render(list, pages) {
  const queue = [...list]
  const errors = []
  const worker = async () => {
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    for (let u; (u = queue.shift()); ) {
      await page.goto('about:blank')
      await page.addInitScript((p) => {
        window.__bookPages = p
      }, pages)
      await page.goto(`${BASE}?libro#/libro/${u.id}`, { waitUntil: 'networkidle' })
      await page.waitForFunction(() => window.__bookReady === true, null, { timeout: 180000 })
      const err = await page.evaluate(() => window.__bookError ?? null)
      if (err) errors.push(`${u.id}: ${err}`)
      await page.pdf({ path: resolve(TMP, `${u.id}.pdf`), preferCSSPageSize: true, printBackground: true, outline: true, tagged: true })
      process.stdout.write('.')
    }
    await page.close()
  }
  await Promise.all(Array.from({ length: Math.min(5, list.length) }, worker))
  process.stdout.write('\n')
  if (errors.length) log('avisos de la página:', [...new Set(errors)].slice(0, 10))
}

const scan = () => JSON.parse(execFileSync(PY, [TOOL, 'scan', TMP, resolve(OUT, 'resumen.json')], { encoding: 'utf8', maxBuffer: 64 << 20 }))

const ROMAN = [['m', 1000], ['cm', 900], ['d', 500], ['cd', 400], ['c', 100], ['xc', 90], ['l', 50], ['xl', 40], ['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1]]
const roman = (n) => ROMAN.reduce((s, [r, v]) => { while (n >= v) { s += r; n -= v } return s }, '')

/** La paginación del libro a partir de lo medido. */
function paginate(m) {
  const layout = []
  let phys = 1
  const bodyStart = () => layout.find((x) => x.kind === 'part')?.first
  for (const u of units) {
    const pages = m.pages[u.id]
    const pad = pages % 2 // toda unidad termina en par: la siguiente empieza en impar
    layout.push({ ...u, first: phys, pages, pad })
    phys += pages + pad
  }
  const start = bodyStart()
  const label = (p) => (p < start ? roman(p) : String(p - start + 1))
  const at = ([id, i]) => label(layout.find((x) => x.id === id).first + i)
  const out = { units: {}, lessons: {}, captions: {}, terms: {} }
  for (const u of layout) out.units[u.id] = label(u.first)
  for (const [n, where] of Object.entries(m.lessons)) out.lessons[n] = at(where)
  for (const [k, where] of Object.entries(m.captions)) out.captions[k] = at(where)
  for (const [id, list] of Object.entries(m.terms)) out.terms[id] = [...new Set(list.map(at))].slice(0, 6)
  return { layout, pages: out, total: phys - 1, start }
}

// ---------------------------------------------------------------- pasadas

// BOOK_REUSE=1 reutiliza las unidades ya compuestas (libro/salida/unidades) y empieza con su paginación.
const REUSE = process.env.BOOK_REUSE === '1' && existsSync(resolve(OUT, 'paginas.json'))
let pages = REUSE ? JSON.parse(readFileSync(resolve(OUT, 'paginas.json'), 'utf8')) : { units: {}, lessons: {}, captions: {}, terms: {} }
let result
let measured
for (let pass = 1; pass <= 4; pass++) {
  const list = pass === 1 && !REUSE ? units : units.filter((u) => PAGED.has(u.id))
  log(`pasada ${pass}: ${list.length} unidades`)
  await render(list, pages)
  measured = scan()
  result = paginate(measured)
  const same = JSON.stringify(result.pages) === JSON.stringify(pages)
  log(`pasada ${pass}: ${result.total} páginas${same ? ' (estable)' : ''}`)
  if (same) break
  pages = result.pages
}
if (JSON.stringify(result.pages) !== JSON.stringify(pages)) {
  // La última pasada cambió algo: se recomponen una vez más con lo último medido.
  await render(units.filter((u) => PAGED.has(u.id)), result.pages)
  measured = scan()
  result = paginate(measured)
}
writeFileSync(resolve(OUT, 'paginas.json'), JSON.stringify(result.pages, null, 1))

// ---------------------------------------------------------------- capa de folios y pestañas

const NO_FOLIO = new Set(['portadilla', 'portada', 'dedicatoria'])
const sheets = []
for (const u of result.layout) {
  for (let i = 0; i < u.pages + u.pad; i++) {
    const p = u.first + i
    const blank = i >= u.pages
    const sep = (u.kind === 'chapter' || u.kind === 'part') && i === 0
    const folio = blank || sep || NO_FOLIO.has(u.id) ? '' : p < result.start ? roman(p) : String(p - result.start + 1)
    const running = blank || sep ? '' : u.kind === 'chapter' ? `${u.chapter} · ${u.title}` : u.kind === 'back' ? u.title : ''
    const tab = !blank && !sep && u.kind === 'chapter' ? { color: MODULE[u.module], top: TAB[u.part] } : null
    sheets.push({ right: p % 2 === 1, folio, running, tab, module: u.module })
  }
}
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const fontUrl = (f) => new URL(`src/assets/fonts/${f}`, `file:///${resolve('.').replace(/\\/g, '/')}/`).href
const overlayHtml = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
@font-face { font-family: 'Atkinson Hyperlegible'; font-weight: 400; src: url('${fontUrl('atkinson-hyperlegible-400-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible'; font-weight: 700; src: url('${fontUrl('atkinson-hyperlegible-700-latin.woff2')}') format('woff2'); }
@page { size: 219.075mm 285.75mm; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.pg { position: relative; width: 219.075mm; height: 285.4mm; break-after: page; overflow: hidden; font-family: 'Atkinson Hyperlegible', sans-serif; color: #4b5563; }
.f { position: absolute; bottom: 0.575in; font-size: 9pt; line-height: 1; white-space: nowrap; }
.n { font-weight: 700; font-size: 10pt; color: #111827; }
.r .n { right: 0.725in; } .l .n { left: 0.725in; }
.r .t { left: 0.875in; max-width: 5.6in; overflow: hidden; text-overflow: ellipsis; } .l .t { right: 0.875in; max-width: 5.6in; overflow: hidden; text-overflow: ellipsis; }
.tab { position: absolute; width: calc(0.25in + 0.125in); height: 2.25in; }
.r .tab { right: 0; } .l .tab { left: 0; }
</style></head><body>${sheets
  .map((s) => {
    const side = s.right ? 'r' : 'l'
    const tab = s.tab ? `<div class="tab" style="top:${s.tab.top + 0.125}in;background:${s.tab.color}"></div>` : ''
    const folio = s.folio ? `<span class="f n">${esc(s.folio)}</span>` : ''
    const run = s.running ? `<span class="f t"${s.module ? ` style="color:${MODULE[s.module]}"` : ''}>${esc(s.running)}</span>` : ''
    return `<div class="pg ${side}">${tab}${folio}${run}</div>`
  })
  .join('')}</body></html>`
const overlayPath = resolve(OUT, 'capa-folios.pdf')
{
  const page = await ctx.newPage()
  await page.setContent(overlayHtml, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: overlayPath, preferCSSPageSize: true, printBackground: true })
  await page.close()
}
await browser.close()

// ---------------------------------------------------------------- unir y validar

const book = JSON.parse(readFileSync(resolve(OUT, 'resumen.json'), 'utf8'))
const lessonTitle = Object.fromEntries(book.units.flatMap((u) => u.lessons.map((l) => [l.n, l.title.replace(/\$[^$]*\$/g, (m) => m.slice(1, -1))])))
const plan = {
  out: FINAL,
  overlay: overlayPath,
  units: result.layout.map((u) => {
    const toc = []
    if (u.kind === 'part') toc.push([1, u.title, 0])
    else if (u.kind === 'chapter') {
      toc.push([2, `${u.chapter}. ${u.title}`, 0])
      for (const l of u.lessons) {
        const where = measured.lessons[l.n]
        if (where) toc.push([3, `${l.n} ${lessonTitle[l.n]}`, where[1]])
      }
    } else if (!['portadilla', 'portada'].includes(u.id)) toc.push([1, u.title, 0])
    return { id: u.id, kind: u.kind, file: resolve(TMP, `${u.id}.pdf`), pad: u.pad, first: u.first, pages: u.pages, toc }
  }),
  labels: [
    { startpage: 0, prefix: '', style: 'r', firstpagenum: 1 },
    { startpage: result.start - 1, prefix: '', style: 'D', firstpagenum: 1 },
  ],
  metadata: {
    title: 'Cálculo desde cero',
    author: 'Sergio Usma',
    subject: 'Pre-cálculo, Cálculo I y Cálculo II paso a paso',
    keywords: 'cálculo, precálculo, cálculo diferencial, cálculo integral, matemáticas, ejercicios resueltos',
    lang: 'es-CO',
  },
}
// La tabla de marcadores no puede empezar en nivel 2: los capítulos van bajo su parte.
writeFileSync(resolve(OUT, 'plan.json'), JSON.stringify(plan, null, 1))
const report = execFileSync(PY, [TOOL, 'assemble', resolve(OUT, 'plan.json')], { encoding: 'utf8', maxBuffer: 64 << 20 })
writeFileSync(resolve(OUT, 'informe-validacion.json'), report)
log('listo:', FINAL)
console.log(report)
if (!existsSync(FINAL)) process.exit(1)
