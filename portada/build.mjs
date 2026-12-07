// Cubierta de «Cálculo desde cero»: portada, lomo y contraportada, con la identidad «Fichas plastificadas».
// Uso: node portada/build.mjs [ancho del lomo en pulgadas, 1 por defecto]
// Salida (300 ppp): portada/portada.png (6×9 in) y portada/cubierta.png (contraportada + lomo + portada).
import { writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'
import katex from 'katex'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const url = (p) => pathToFileURL(resolve(root, p)).href

const IN = 96 // px CSS por pulgada
const W = 6 * IN, H = 9 * IN
const SPINE = Math.round(Number(process.argv[2] ?? 1) * IN)
const DPI = 300

const C = {
  ink: '#111827', muted: '#4b5563', white: '#ffffff', surface: '#f3f5f8',
  pre: '#0f766e', c1: '#be185d', c2: '#3730a3',
}

// --- La suma de Riemann de la portada ---------------------------------------------------------
const AXIS = H - 112          // el eje x es el borde superior de la banda de tinta
const X0 = 44                 // el origen, alineado con el margen del título
const N = 12                  // barras (fichas): 4 por módulo
const BW = (W - X0) / N + 0.5 // la última barra sangra por el borde
const h = (t) => 54 + 392 * Math.pow(t, 1.75) // altura sobre el eje, t ∈ [0, 1]
const tOf = (x) => (x - X0) / (W - X0)
const mods = [
  { color: C.pre, name: 'PRE-CÁLCULO' },
  { color: C.c1, name: 'CÁLCULO I' },
  { color: C.c2, name: 'CÁLCULO II' },
]

function bars() {
  let out = ''
  for (let i = 0; i < N; i++) {
    const x = X0 + i * BW
    const mid = x + BW / 2
    const top = AXIS - h(tOf(mid))
    const r = 7
    const m = mods[Math.floor(i / 4)]
    // ficha: esquinas superiores troqueladas, contorno de tinta
    out += `<path d="M${x} ${AXIS} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + BW - r} Q${x + BW} ${top} ${x + BW} ${top + r} V${AXIS} Z" fill="${m.color}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>`
  }
  // nombres de módulo, dentro de su grupo de fichas
  mods.forEach((m, k) => {
    const x = X0 + k * 4 * BW + 12
    out += `<text x="${x}" y="${AXIS - 16}" class="mod">${m.name}</text>`
  })
  return out
}

function curve() {
  let d = ''
  for (let x = X0; x <= W + 4; x += 2) {
    const y = AXIS - h(tOf(x)) // y = f(x)
    d += (d ? ' L' : 'M') + `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  let dots = ''
  for (let i = 0; i < N; i++) {
    const mid = X0 + i * BW + BW / 2
    if (mid > W - 4) continue
    dots += `<circle cx="${mid}" cy="${AXIS - h(tOf(mid))}" r="6.5" fill="${C.white}" stroke="${C.ink}" stroke-width="3"/>`
  }
  return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${dots}`
}

const tex = (s, display = true) => katex.renderToString(s, { displayMode: display, output: 'html', throwOnError: true })

// --- Página ------------------------------------------------------------------------------------
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="${url('node_modules/katex/dist/katex.min.css')}">
<style>
@font-face { font-family: 'Barlow Condensed'; font-weight: 800; src: url('${url('src/assets/fonts/barlow-condensed-800-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Barlow Condensed'; font-weight: 600; src: url('${url('src/assets/fonts/barlow-condensed-600-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible'; font-weight: 400; src: url('${url('src/assets/fonts/atkinson-hyperlegible-400-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible'; font-weight: 700; src: url('${url('src/assets/fonts/atkinson-hyperlegible-700-latin.woff2')}') format('woff2'); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #888; }
body { font-family: 'Atkinson Hyperlegible', sans-serif; color: ${C.ink}; -webkit-font-smoothing: antialiased; }
#cubierta { display: flex; width: ${W * 2 + SPINE}px; height: ${H}px; }
.panel { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.white}; }
.band { position: absolute; left: 0; right: 0; bottom: 0; height: ${H - AXIS}px; background: ${C.ink}; color: ${C.white}; }

/* Portada */
.title { position: absolute; left: ${X0 - 4}px; top: 46px; font: 800 100px/0.86 'Barlow Condensed', sans-serif; letter-spacing: -0.01em; text-transform: uppercase; }
.title span { display: block; white-space: nowrap; }
.tag { position: absolute; left: ${X0}px; top: 284px; width: 360px; text-wrap: balance; font-size: 17px; line-height: 1.4; color: ${C.muted}; }
.formula { position: absolute; left: ${X0}px; top: 400px; font-size: 21px; }
.formula .katex-display { margin: 0; text-align: left; }
svg { position: absolute; inset: 0; }
.mod { font: 800 17px 'Barlow Condensed', sans-serif; letter-spacing: 0.06em; fill: ${C.white}; }
.origin { position: absolute; left: ${X0 - 7}px; top: ${AXIS + 8}px; font-size: 22px; }
.authors { position: absolute; left: ${X0}px; right: 36px; bottom: 30px; font-size: 21px; font-weight: 700; letter-spacing: 0.005em; }
.authors b { font-weight: 400; opacity: .82; }

/* Lomo */
.spine { position: relative; width: ${SPINE}px; height: ${H}px; background: ${C.ink}; color: ${C.white}; overflow: hidden; }
.spine .tabs { position: absolute; top: 0; left: 0; right: 0; display: grid; }
.spine .tabs i { display: block; height: 34px; border-bottom: 2.5px solid ${C.ink}; }
.spine .vt { position: absolute; left: 50%; top: 140px; transform-origin: 0 0; transform: rotate(90deg) translateY(-50%); white-space: nowrap; display: flex; align-items: baseline; gap: 28px; }
.spine .vt strong { font: 800 ${Math.min(46, SPINE * 0.5)}px/1 'Barlow Condensed', sans-serif; text-transform: uppercase; }
.spine .vt small { font-size: ${Math.min(17, SPINE * 0.19)}px; font-weight: 700; opacity: .85; letter-spacing: .04em; }

/* Contraportada */
.back .inner { position: absolute; left: 52px; right: 52px; top: 56px; }
.back h2 { font: 800 50px/0.92 'Barlow Condensed', sans-serif; text-transform: uppercase; letter-spacing: -0.005em; }
.back .lead { margin-top: 22px; font-size: 15.5px; line-height: 1.55; }
.back ul { list-style: none; margin-top: 26px; display: grid; gap: 12px; }
.back li { display: grid; grid-template-columns: 112px 1fr; align-items: center; gap: 14px; font-size: 15px; line-height: 1.35; }
.back li em { font: 800 15px/1 'Barlow Condensed', sans-serif; font-style: normal; letter-spacing: .06em; color: ${C.white}; padding: 8px 10px 7px; border: 2.5px solid ${C.ink}; border-radius: 7px 7px 0 0; text-align: center; }
.ficha { margin-top: 30px; border: 2.5px solid ${C.ink}; border-radius: 14px; padding: 18px 20px 16px; position: relative; }
.ficha .pest { position: absolute; top: -2.5px; right: 22px; transform: translateY(-100%); background: ${C.c2}; color: ${C.white}; border: 2.5px solid ${C.ink}; border-bottom: 0; border-radius: 8px 8px 0 0; padding: 6px 12px 4px; font: 800 14px/1 'Barlow Condensed', sans-serif; letter-spacing: .06em; }
.ficha p { font-size: 14.5px; line-height: 1.45; }
.ficha .eq { font-size: 19px; margin: 6px 0 2px; }
.ficha .eq .katex-display { margin: 0; }
.ficha .chips { display: flex; gap: 8px; margin-top: 6px; }
.ficha .chips span { font-size: 13px; font-weight: 700; border: 2px solid ${C.ink}; border-radius: 999px; padding: 4px 12px; }
.ficha .chips span.on { background: ${C.ink}; color: ${C.white}; }
.back .note { margin-top: 22px; font-size: 14px; line-height: 1.5; color: ${C.muted}; }
.back .band { display: flex; align-items: center; padding: 0 52px; }
.back .band .riem { display: flex; align-items: flex-end; gap: 0; height: 40px; }
.back .band .riem i { width: 14px; border: 2px solid ${C.white}; border-bottom: 0; border-radius: 4px 4px 0 0; margin-left: -2px; }
</style></head><body>
<div id="cubierta">
  <section class="panel back">
    <div class="inner">
      <h2>Un ejercicio resuelto.<br>Variantes ilimitadas.</h2>
      <p class="lead">Este libro te lleva del álgebra básica a resolver por tu cuenta límites, derivadas, integrales, áreas y volúmenes de revolución. Ningún paso se da por sabido: cada procedimiento va línea por línea, y cada ejercicio resuelto genera ejercicios nuevos para practicar hasta que te salga sin mirar la solución.</p>
      <ul>
        <li><em style="background:${C.pre}">PRE-CÁLCULO</em><span>El álgebra y las funciones que necesitas antes de empezar.</span></li>
        <li><em style="background:${C.c1}">CÁLCULO I</em><span>Límites, derivadas y sus aplicaciones.</span></li>
        <li><em style="background:${C.c2}">CÁLCULO II</em><span>Integrales, áreas y volúmenes de revolución.</span></li>
      </ul>
      <div class="ficha">
        <span class="pest">CÁLCULO II</span>
        <p>Calcula el área bajo la curva entre 0 y 2:</p>
        <div class="eq">${tex(String.raw`\int_0^2 x^2\,dx \;=\; \Big[\tfrac{x^3}{3}\Big]_0^2 \;=\; \frac{8}{3}`)}</div>
        <div class="chips"><span class="on">Otra variante</span><span>Ver la gráfica</span><span>Comprobar</span></div>
      </div>
      <p class="note">Cada ejercicio trae su gráfica, una versión en Python y las teclas exactas para comprobarlo en la calculadora Casio fx-570ES PLUS.</p>
    </div>
    <div class="band"><div class="riem">${[10, 14, 19, 25, 32, 40].map((v, i) => `<i style="height:${v}px;background:${[C.pre, C.pre, C.c1, C.c1, C.c2, C.c2][i]}"></i>`).join('')}</div></div>
  </section>

  <section class="spine">
    <div class="tabs"><i style="background:${C.pre}"></i><i style="background:${C.c1}"></i><i style="background:${C.c2}"></i></div>
    <div class="vt"><strong>Cálculo desde cero</strong><small>LICONA · USMA</small></div>
  </section>

  <section class="panel front" id="portada">
    <h1 class="title"><span>Cálculo</span><span>desde cero</span></h1>
    <p class="tag">Del álgebra básica a la integral, paso a paso y con variantes ilimitadas para practicar.</p>
    <div class="formula">${tex(String.raw`\int_0^{b} f(x)\,dx = \lim_{n\to\infty}\sum_{i=1}^{n} f(x_i)\,\Delta x`)}</div>
    <div class="band"></div>
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${bars()}${curve()}</svg>
    <div class="origin band-num" style="color:${C.white}">${tex('0', false)}</div>
    <p class="authors" style="color:${C.white}">Edgar Licona, <b>Ph.D.</b> &nbsp;y&nbsp; Sergio Usma, <b>MBA</b></p>
  </section>
</div>
</body></html>`

const out = resolve(here, 'cubierta.html')
writeFileSync(out, html)

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: W * 2 + SPINE, height: H }, deviceScaleFactor: DPI / IN })
await page.goto(pathToFileURL(out).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
// el título ocupa el ancho de la portada: se ajusta midiendo la línea más larga
await page.evaluate((target) => {
  const t = document.querySelector('.title')
  const spans = [...t.querySelectorAll('span')]
  const widest = Math.max(...spans.map((s) => s.getBoundingClientRect().width))
  t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * target) / widest + 'px'
}, W - 2 * 40)
const report = await page.evaluate(() => {
  const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] }
  return { title: r('.title'), tag: r('.tag'), formula: r('.formula .katex'), backInner: r('.back .inner'), vt: r('.spine .vt'), titleSize: getComputedStyle(document.querySelector('.title')).fontSize }
})
console.log(JSON.stringify(report))
await page.locator('#portada').screenshot({ path: resolve(here, 'portada.png') })
await page.locator('#cubierta').screenshot({ path: resolve(here, 'cubierta.png') })
await browser.close()
