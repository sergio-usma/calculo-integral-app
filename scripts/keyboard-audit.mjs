// Auditoría de teclado (computador): recorre cada pantalla solo con Tab y revisa, en cada parada,
//   1. que el foco se vea (contorno o sombra de :focus-visible);
//   2. que lo enfocado quede en pantalla y no debajo de una barra pegada (arriba o abajo);
//   3. que el foco no se quede atrapado (la misma parada una y otra vez);
// y después los recorridos con Escape/Enter: el teclado matemático, el agente y la vista de impresión.
// Uso: npm run audit:keyboard -- [--only=/ruta,/otra] [--stops=60]
// Necesita el servidor de desarrollo (APP_URL, por defecto http://localhost:5179/) y Chrome instalado.
import { chromium } from 'playwright-core'

const arg = (name, dflt) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? dflt
const base = process.env.APP_URL ?? 'http://localhost:5179/'
const STOPS = Number(arg('stops', '60'))
const ROUTES = arg('only', '/,/precalculo,/calculo-2,/precalculo/leccion/ceros,/calculo-2/resueltos/9,/calculo-2/practica/9/G1,/calculo-2/examen,/calculadora,/graficar,/consultar,/config').split(',')

const browser = await chromium.launch({ channel: 'chrome' })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

async function open(route) {
  // Carga completa (no solo cambio de #): el Tab empieza desde arriba, como al llegar.
  await page.goto('about:blank')
  await page.goto(`${base}#${route}`, { waitUntil: 'networkidle' }).catch(() => {})
  await page.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 25_000 }).catch(() => {})
  await page.waitForTimeout(400)
}

/** Lo que corre en la página tras cada Tab: quién tiene el foco y si se ve. */
function stop() {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const name = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`
  const label = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)
  const cs = getComputedStyle(el)
  // El anillo puede estar en el propio elemento o, como en el teclado matemático, en su marco (:focus-within).
  const ring = (e) => {
    const s = getComputedStyle(e)
    return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none')
  }
  const frame = el.closest('.mf-screen') ?? el.closest('.mathfield')?.querySelector('.mf-screen') ?? null
  const visibleRing = ring(el) || (frame ? ring(frame) : false)
  const r = el.getBoundingClientRect()
  const vh = innerHeight
  const onScreen = r.bottom > 0 && r.top < vh && r.right > 0 && r.left < innerWidth
  // ¿Lo tapa algo pegado (barra superior, barra de acciones)? Se mira el centro del elemento.
  let covered = ''
  if (onScreen && r.width && r.height) {
    const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2)))
    if (hit && !el.contains(hit) && !hit.contains(el)) {
      const sticky = hit.closest('.topbar, .solve-bar, .solve-actions, .dbg-actions, .sheet-actions, .keypad-dock')
      if (sticky && !sticky.contains(el)) covered = sticky.className.split(' ')[0]
    }
  }
  const hidden = cs.visibility === 'hidden' || cs.display === 'none' || (!r.width && !r.height)
  return { key: `${name}|${label}|${Math.round(r.top + scrollY)}`, name, label, ring: visibleRing, onScreen, covered, hidden }
}

const problems = []
const note = (route, what) => problems.push(`${route.padEnd(28)} ${what}`)

for (const route of ROUTES) {
  await open(route)
  const seen = new Map()
  let first = null
  let last = ''
  let same = 0
  for (let i = 0; i < STOPS; i++) {
    await page.keyboard.press('Tab')
    await page.waitForTimeout(60)
    const s = await page.evaluate(stop)
    if (!s) continue
    if (i === 0) first = s
    // Volver al principio está bien (fin de la página); quedarse en la misma parada Tab tras Tab, no.
    same = s.key === last ? same + 1 : 0
    last = s.key
    if (same >= 3) {
      note(route, `foco atrapado en ${s.name} «${s.label}»`)
      break
    }
    if (seen.has(s.key)) continue
    seen.set(s.key, s)
    if (!s.ring) note(route, `sin anillo de foco: ${s.name} «${s.label}»`)
    if (!s.onScreen) note(route, `enfocado fuera de pantalla: ${s.name} «${s.label}»`)
    if (s.covered) note(route, `enfocado debajo de .${s.covered}: ${s.name} «${s.label}»`)
    if (s.hidden) note(route, `foco en algo invisible: ${s.name} «${s.label}»`)
  }
  if (first && !/skip/.test(first.name)) note(route, `la primera parada no es «Saltar al contenido» (${first.name})`)
  console.log(`${route.padEnd(28)} ${seen.size} paradas`)
}

// ---------------------------------------------------------------- recorridos con Escape y Enter
async function focusWithTab(selector, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate((s) => !!document.activeElement?.closest(s), selector)) return true
  }
  return false
}
const active = () => page.evaluate(() => {
  const el = document.activeElement
  return el ? `${el.tagName.toLowerCase()}${el.getAttribute('aria-label') ? `[${el.getAttribute('aria-label')}]` : ''}` : ''
})

// 1. Practicar: llegar al campo con Tab, escribir, el teclado se abre debajo; Escape lo cierra y deja el foco en el campo; Enter comprueba.
await open('/calculo-2/practica/9/G1')
await page.waitForSelector('math-field', { timeout: 30_000 })
if (!(await focusWithTab('math-field'))) note('flujo practicar', 'el campo de la respuesta no se alcanza con Tab')
else {
  await page.waitForTimeout(400)
  if (!(await page.$('.keypad-dock.open'))) note('flujo practicar', 'el teclado no se abre al enfocar el campo')
  await page.keyboard.type('4', { delay: 80 })
  await page.waitForTimeout(150)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  if (await page.$('.keypad-dock.open')) note('flujo practicar', 'Escape no cierra el teclado')
  if (!(await active()).startsWith('math-field')) note('flujo practicar', `tras Escape el foco queda en ${await active()}, no en el campo`)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  const verdict = await page.evaluate(() => [...document.querySelectorAll('.solve-right, .solve-wrong')].map((e) => e.textContent.trim()).filter(Boolean).join(' · ').slice(0, 60))
  if (!verdict) note('flujo practicar', 'Enter en el campo no comprueba la respuesta')
  console.log(`flujo practicar: «4» + Enter → ${verdict || '(nada)'}`)
}

// 2. Agente: se abre con Enter desde la barra, Escape lo cierra y el foco vuelve al botón.
await open('/calculo-2/resueltos/9')
if (!(await focusWithTab('.btn-top[aria-label="Agente de IA"]'))) note('flujo agente', 'el botón del agente no se alcanza con Tab')
else {
  await page.keyboard.press('Enter')
  await page.waitForTimeout(800)
  const inside = await page.evaluate(() => !!document.activeElement?.closest('.agent'))
  if (!(await page.$('.agent'))) note('flujo agente', 'Enter no abre el agente')
  else {
    if (!inside) note('flujo agente', `al abrir, el foco no entra al panel (queda en ${await active()})`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    if (await page.$('.agent')) note('flujo agente', 'Escape no cierra el agente')
    else if (!/Agente/.test(await active())) note('flujo agente', `al cerrar, el foco no vuelve al botón (queda en ${await active()})`)
  }
}

// 3. Vista de impresión: diálogo; Escape la cierra y el foco vuelve al botón.
if (await focusWithTab('.btn-top-print')) {
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1200)
  const open1 = await page.evaluate(() => !!document.querySelector('[role=dialog][aria-modal=true]'))
  if (!open1) note('flujo imprimir', 'Enter no abre la vista de impresión')
  else {
    const inside = await page.evaluate(() => !!document.activeElement?.closest('[role=dialog][aria-modal=true]'))
    if (!inside) note('flujo imprimir', 'el foco no entra al diálogo')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    if (await page.evaluate(() => !!document.querySelector('[role=dialog][aria-modal=true]'))) note('flujo imprimir', 'Escape no cierra el diálogo')
    else if (!(await page.evaluate(() => !!document.activeElement?.closest('.btn-top-print')))) note('flujo imprimir', `al cerrar, el foco no vuelve al botón (queda en ${await active()})`)
  }
} else note('flujo imprimir', 'el botón PDF no se alcanza con Tab')

await browser.close()
for (const e of errors) note('consola', e)
console.log(problems.length ? `\n${problems.length} problemas:\n${problems.join('\n')}` : '\nsin problemas de teclado')
process.exit(problems.length ? 1 : 0)
