// Auditoría por dispositivo (emulación móvil real: touch, DPR, isMobile). Uso: node scripts/tmp/device-audit.mjs <outdir> [rutas,separadas]
import { chromium } from 'playwright-core'
import fs from 'node:fs'
const out = process.argv[2]
fs.mkdirSync(out, { recursive: true })
const base = 'http://localhost:5179/'
const DEVICES = [
  { n: 'se320', w: 320, h: 568, dpr: 2, m: true },
  { n: 's8-360', w: 360, h: 740, dpr: 3, m: true },
  { n: 'ip15-393', w: 393, h: 852, dpr: 3, m: true },
  { n: 'px7-412', w: 412, h: 915, dpr: 2.6, m: true },
  { n: 'land-852', w: 852, h: 393, dpr: 3, m: true },
  { n: 'ipad-768', w: 768, h: 1024, dpr: 2, m: true },
  { n: 'desk-1280', w: 1280, h: 800, dpr: 1, m: false },
  { n: 'desk-1440', w: 1440, h: 900, dpr: 1, m: false },
]
const ROUTES = (process.argv[3] ?? '/,/precalculo,/calculo-1,/calculo-2,/precalculo/leccion/ceros,/calculo-2/resueltos/9,/calculo-2/practica/9/G1,/calculo-2/examen,/calculadora,/graficar,/consultar,/config,/guia,/ruta,/plan').split(',')
const only = process.env.DEV ? DEVICES.filter((d) => process.env.DEV.split(',').includes(d.n)) : DEVICES
const themes = (process.env.THEMES ?? 'light,dark').split(',')
const shots = process.env.SHOTS !== '0'

function probe() {
  const vw = document.documentElement.clientWidth
  const vh = window.innerHeight
  const r = {}
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`
  const vis = (el) => {
    const b = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('details:not([open]) > :not(summary)') && !el.closest('[inert],[aria-hidden="true"]')
  }
  r.hscroll = document.documentElement.scrollWidth > vw + 1 ? document.documentElement.scrollWidth : 0
  // Objetivos táctiles < 44 (y < 24 = falla WCAG 2.5.8 si no hay espacio).
  const small = []
  for (const el of document.querySelectorAll('a[href],button,[role=button],input:not([type=hidden]),select,summary,[role=tab],[role=switch],[role=menuitem],label[for]')) {
    if (!vis(el)) continue
    const b = el.getBoundingClientRect()
    if (b.bottom < 0 || b.top > document.documentElement.scrollHeight) continue
    // enlaces dentro de párrafos de texto quedan exentos
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p,li')) continue
    if (b.width < 44 || b.height < 44) small.push([name(el), Math.round(b.width), Math.round(b.height), (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)])
  }
  r.small24 = small.filter(([, w, h]) => w < 24 || h < 24)
  r.small44 = small.length
  r.smallSample = small.slice(0, 15)
  // Inputs con letra < 16 px (zoom de iOS)
  r.zoomInputs = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => name(e) + ' ' + getComputedStyle(e).fontSize)
  // Padding lateral del contenido principal
  const main = document.querySelector('main')
  if (main) {
    const blocks = [...main.querySelectorAll('h1,h2,p,.sheet,section')].filter(vis).slice(0, 40)
    const lefts = blocks.map((b) => Math.round(b.getBoundingClientRect().left))
    const rights = blocks.map((b) => Math.round(vw - b.getBoundingClientRect().right))
    r.gutter = [Math.min(...lefts), Math.min(...rights)]
  }
  // Letra mínima del texto visible
  let minFont = 99, minWho = ''
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const t = walker.currentNode
    if (!t.textContent.trim()) continue
    const el = t.parentElement
    if (!el || !vis(el) || el.closest('.katex-mathml,svg,.visually-hidden,.sr-only')) continue
    const f = parseFloat(getComputedStyle(el).fontSize)
    if (f < minFont) { minFont = f; minWho = name(el) + ' «' + t.textContent.trim().slice(0, 20) + '»' }
  }
  r.minFont = [minFont, minWho]
  // Subíndices/superíndices KaTeX
  let minSub = 99
  for (const s of document.querySelectorAll('.katex .msupsub .mord, .katex .vlist .sizing')) {
    if (!vis(s) || s.closest('.katex-mathml')) continue
    const f = parseFloat(getComputedStyle(s).fontSize)
    if (f < minSub) minSub = f
  }
  r.minSub = minSub === 99 ? null : minSub
  // Fijos que tapan controles
  const fixed = [...document.querySelectorAll('body *')].filter((e) => vis(e) && /fixed|sticky/.test(getComputedStyle(e).position)).map((e) => [e, e.getBoundingClientRect()])
  r.fixed = fixed.map(([e, b]) => `${name(e)} ${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}×${Math.round(b.height)}`)
  const cover = []
  for (const el of document.querySelectorAll('main button, main a[href], main input, main math-field')) {
    if (!vis(el)) continue
    const b = el.getBoundingClientRect()
    if (b.top < 0 || b.bottom > vh) continue
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2
    const hit = document.elementFromPoint(cx, cy)
    if (hit && !el.contains(hit) && !hit.contains(el)) {
      const f = fixed.find(([fe]) => fe.contains(hit))
      if (f) cover.push(`${name(el)} tapado por ${name(f[0])}`)
    }
  }
  r.covered = cover.slice(0, 8)
  r.safeArea = [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((c) => c.cssText.includes('safe-area-inset')) } catch { return false } })
  r.viewportMeta = document.querySelector('meta[name=viewport]')?.content
  r.docH = document.documentElement.scrollHeight
  return r
}

async function ready(p) {
  await p.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 25000 }).catch(() => {})
  await p.waitForTimeout(500)
}

const b = await chromium.launch({ channel: 'chrome' })
const report = []
for (const theme of themes) for (const d of only) {
  const ctx = await b.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, isMobile: d.m, hasTouch: d.m, userAgent: d.m ? 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' : undefined })
  await ctx.addInitScript((t) => localStorage.setItem('ci.theme', t), theme)
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message))
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160)))
  for (const route of ROUTES) {
    errs.length = 0
    await p.goto(base + '#' + route, { waitUntil: 'networkidle' }).catch(() => {})
    await ready(p)
    const r = await p.evaluate(probe)
    const slug = route.replace(/[^a-z0-9]+/gi, '_') || 'home'
    if (shots && theme === 'light' || shots && ['ip15-393', 'desk-1440'].includes(d.n)) await p.screenshot({ path: `${out}/${theme}-${d.n}-${slug}.png`, fullPage: process.env.FULL === '1' })
    report.push({ theme, dev: d.n, route, errs: [...errs], ...r })
  }
  await ctx.close()
}
await b.close()
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1))
for (const x of report) {
  const flags = []
  if (x.hscroll) flags.push('HSCROLL ' + x.hscroll)
  if (x.small24.length) flags.push('<24px ' + x.small24.length + ' ' + JSON.stringify(x.small24.slice(0, 4)))
  if (x.zoomInputs.length) flags.push('zoomInput ' + x.zoomInputs.join('|'))
  if (x.covered.length) flags.push('cover ' + x.covered.join('|'))
  if (x.errs.length) flags.push('ERR ' + x.errs.slice(0, 2).join(' | '))
  if (x.minFont[0] < 12) flags.push('font ' + x.minFont.join(' '))
  if (x.minSub !== null && x.minSub < 18) flags.push('sub ' + x.minSub)
  console.log(`${x.theme[0]} ${x.dev.padEnd(9)} ${x.route.padEnd(28)} gut=${x.gutter} t44=${x.small44} ${flags.join(' ; ')}`)
}
