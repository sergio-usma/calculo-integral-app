// Auditoría de desbordes: recorre la app en varios anchos y falla si encuentra
//   1. desplazamiento horizontal de la página;
//   2. un contenedor con barra de desplazamiento propia (fuera de los paneles de alto completo);
//   3. un contenedor que oculta lo que le sobra (overflow hidden/clip con contenido más grande);
//   4. un glifo de matemática recortado por su contenedor, aunque sea 1 px (arriba o abajo);
//   5. un elemento que se sale por la derecha de la pantalla.
// Uso: npm run audit:overflow -- [--widths=320,390,768,852,960,1280,1440] [--themes] [--keypad] [--only=/ruta,/consultar] [--limit=N]
// Necesita el servidor de desarrollo (APP_URL, por defecto http://localhost:5179/) y Chrome instalado.
import { chromium } from 'playwright-core'

const arg = (name, dflt) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? dflt
const has = (name) => process.argv.includes(`--${name}`)
const base = process.env.APP_URL ?? 'http://localhost:5179/'
const widths = arg('widths', '320,390,768,852,960,1024,1280,1440').split(',').map(Number)
// El tema lo elige la persona (localStorage «ci.theme»), no el sistema: claro por defecto; --themes recorre los dos.
const schemes = has('themes') || has('dark') ? ['light', 'dark'] : ['light']
const limit = Number(arg('limit', '0'))

const STATIC = [
  '/', '/precalculo', '/calculo-1', '/calculo-2', '/consultar', '/consultar/tarjetas', '/consultar?tema=casio', '/ruta', '/plan',
  '/graficar', '/calculadora', '/config', '/guia', '/precalculo/diagnostico', '/precalculo/repaso', '/precalculo/glosario',
  '/calculo-1/practica', '/calculo-2/practica', '/calculo-1/examen', '/calculo-2/examen', '/no-existe',
]
/** Paneles de alto completo: su desplazamiento interno es la excepción permitida. */
const EXCEPT = ['.agent-body', '.agent-hist', '.menu-sheet', '.pc-drawer', '.pv-stage', '.pv-bar', '.ws-canvas', '.ws-keyed .gi', 'math-field']

const browser = await chromium.launch({ channel: 'chrome' })

/** Espera a que la página termine de cargar: sin el «Cargando…» de las páginas diferidas. Si no termina, lo cuenta como problema. */
async function ready(page) {
  try {
    await page.waitForFunction(() => document.querySelector('main') && !document.querySelector('main > .loading, main .loading:only-child'), null, { timeout: 20_000 })
    await page.waitForTimeout(300)
    return true
  } catch {
    return false
  }
}

async function routes() {
  const only = arg('only', '')
  if (only) return only.split(',')
  // Las lecciones y los ejercicios salen de los temarios de cada módulo, con todas las unidades abiertas.
  const page = await browser.newPage()
  const found = []
  for (const from of ['/ruta', '/precalculo', '/calculo-1', '/calculo-2']) {
    await page.goto(`${base}#${from}`, { waitUntil: 'networkidle' })
    await ready(page)
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
    found.push(...(await page.evaluate(() => [...document.querySelectorAll('main a[href^="#/"]')].map((a) => a.getAttribute('href').slice(1)))))
  }
  await page.close()
  const all = [...new Set([...STATIC, ...found])]
  return limit ? all.slice(0, limit) : all
}

/** Lo que corre dentro de la página: devuelve la lista de problemas. */
function inspect(except) {
  const out = []
  const vw = document.documentElement.clientWidth
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}`
  }
  const excepted = (el) => except.some((s) => el.closest(s))
  const visible = (el) => {
    // Lo que no se dibuja: el interior de un <details> cerrado y los trazos de un SVG (KaTeX recorta a propósito los de las raíces).
    if (el.closest('details:not([open]) > :not(summary)') || el.closest('svg') !== null && el.tagName.toLowerCase() !== 'svg') return false
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return false
    const cs = getComputedStyle(el)
    return cs.visibility !== 'hidden' && cs.display !== 'none'
  }
  if (document.documentElement.scrollWidth > vw + 1) out.push(['página', `desplazamiento horizontal: ${document.documentElement.scrollWidth} > ${vw}`])
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || excepted(el) || el.closest('.katex-mathml')) continue
    const cs = getComputedStyle(el)
    const ox = cs.overflowX
    const oy = cs.overflowY
    const overX = el.scrollWidth > el.clientWidth + 1
    const overY = el.scrollHeight > el.clientHeight + 1
    if ((/auto|scroll/.test(ox) && overX) || (/auto|scroll/.test(oy) && overY)) out.push(['barra', name(el)])
    else if (
      ((/hidden|clip/.test(ox) && overX) || (/hidden|clip/.test(oy) && overY)) &&
      cs.textOverflow !== 'ellipsis' &&
      cs.clipPath === 'none' &&
      el.clientWidth > 2 &&
      !el.matches('svg *, canvas, .visually-hidden, .graph *, .fb-canvas, .fb-flat')
    )
      out.push(['oculto', `${name(el)} (${el.scrollWidth}×${el.scrollHeight} en ${el.clientWidth}×${el.clientHeight})`])
    const r = el.getBoundingClientRect()
    if (r.right > vw + 1 && cs.position !== 'fixed' && !el.closest('[aria-hidden="true"], .visually-hidden, .fab-radial.peek')) out.push(['fuera', `${name(el)} llega a ${Math.round(r.right)} px de ${vw}`])
  }
  // Glifos de matemática recortados por el primer contenedor que recorta.
  for (const k of document.querySelectorAll('.katex-html')) {
    if (!visible(k) || excepted(k)) continue
    let clip = k.parentElement
    while (clip && getComputedStyle(clip).overflowX === 'visible' && getComputedStyle(clip).overflowY === 'visible') clip = clip.parentElement
    if (!clip || clip === document.body || clip === document.documentElement) continue
    const c = clip.getBoundingClientRect()
    const r = k.getBoundingClientRect()
    if (r.top < c.top - 1 || r.bottom > c.bottom + 1 || r.left < c.left - 1 || r.right > c.right + 1) out.push(['recorte', `${name(clip)} recorta una fórmula (${Math.round(c.top - r.top)} px arriba, ${Math.round(r.bottom - c.bottom)} px abajo)`])
  }
  // Un problema por elemento y tipo.
  return [...new Map(out.map((p) => [p.join(' '), p])).values()]
}

const list = await routes()
let failures = 0
for (const scheme of schemes) {
  for (const width of widths) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 })
    await ctx.addInitScript((t) => localStorage.setItem('ci.theme', t), scheme)
    const page = await ctx.newPage()
    for (const route of list) {
      await page.goto(`${base}#${route}`, { waitUntil: 'networkidle' }).catch(() => {})
      if (!(await ready(page))) {
        failures++
        console.log(`
✗ ${route}  ${width}px ${scheme}
   carga    la página no terminó de cargar en 20 s`)
        continue
      }
      if (has('keypad')) {
        const field = await page.$('math-field')
        if (field) {
          await field.click().catch(() => {})
          await page.waitForTimeout(400)
        }
      }
      const problems = await page.evaluate(inspect, EXCEPT)
      if (problems.length) {
        failures += problems.length
        console.log(`\n✗ ${route}  ${width}px ${scheme}`)
        for (const [kind, what] of problems.slice(0, 12)) console.log(`   ${kind.padEnd(8)} ${what}`)
        if (problems.length > 12) console.log(`   … y ${problems.length - 12} más`)
      }
    }
    await ctx.close()
  }
}
await browser.close()
console.log(`\n${list.length} rutas × ${widths.length} anchos × ${schemes.length} temas: ${failures ? `${failures} problemas` : 'sin desbordes'}`)
process.exit(failures ? 1 : 0)
