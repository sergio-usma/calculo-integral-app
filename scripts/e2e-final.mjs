// E2E del Final Boss con Edge (CDP): recorre todas las líneas en computador y celular, el intento, el agente
// (con la red simulada), el 3D, GeoGebra e informe en PDF.
// Uso: node scripts/e2e-final.mjs <carpeta-de-capturas> [partes]   (requiere `npx vite preview --port 4173`; GeoGebra necesita internet)
// Partes: pc,cel,tres-d,agente,informe,geogebra (por defecto todas).
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const OUT = process.argv[2] ?? '.'
const ONLY = (process.argv[3] ?? 'pc,cel,tres-d,agente,informe,geogebra').split(',')
mkdirSync(OUT, { recursive: true })
const BASE = process.env.BASE ?? 'http://localhost:4173/'
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT = 9336
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--user-data-dir=' + process.env.TEMP + '/edge-e2e-final-' + Date.now(), 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch(`http://localhost:${PORT}/json`)).json(); if (targets.length) break } catch {}
  await sleep(250)
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
const errors = []
ws.onmessage = (m) => {
  const d = JSON.parse(m.data)
  if (d.id && pending.has(d.id)) pending.get(d.id)(d)
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '))
}
/** Una orden sin respuesta no debe colgar la prueba. */
const send = (method, params = {}, limit = 60_000) => new Promise((res) => {
  const i = ++id
  const timer = setTimeout(() => res({ error: { message: 'sin respuesta: ' + method } }), limit)
  pending.set(i, (d) => { clearTimeout(timer); res(d) })
  ws.send(JSON.stringify({ id: i, method, params }))
})
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value
let missed = 0
// Sin tarjeta gráfica, Edge sin ventana a veces no entrega la captura: se pide otra vez.
const shot = async (name, full = false) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full }, 15_000)
    if (r.result) return writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, 'base64'))
    await send('Page.bringToFront')
    await sleep(300)
  }
  missed++
}
const click = (text) => js(`[...document.querySelectorAll('button, a')].find(b => b.textContent.trim().startsWith(${JSON.stringify(text)}))?.click()`)
const wait = async (expr, tries = 80) => { for (let i = 0; i < tries && !(await js(expr)); i++) await sleep(250); return js(expr) }
const go = async (hash) => {
  await send('Page.navigate', { url: 'about:blank' })
  await send('Page.navigate', { url: BASE + hash })
  await wait("!!document.querySelector('main h1, main h2')")
  await sleep(900)
}
const ok = []
const check = (name, value) => ok.push([name, !!value])
/** La página no se desplaza de lado y KaTeX no marcó errores. */
const sane = async (name) => {
  check(`${name}: sin desborde lateral`, await js('document.documentElement.scrollWidth <= window.innerWidth + 1'))
  check(`${name}: sin errores de KaTeX`, (await js("document.querySelectorAll('.katex-error').length")) === 0)
}
/** La línea actual se ve: ni bajo el dibujo fijo ni bajo la barra de avance. */
const visibleNow = `(()=>{
  const line = document.querySelector('.dbg-line.current'); if (!line) return false
  const r = line.getBoundingClientRect()
  let top = document.querySelector('.topbar').getBoundingClientRect().bottom
  const stuck = document.querySelector('[data-sticky-top]')
  if (stuck && getComputedStyle(stuck).position === 'sticky') { const s = stuck.getBoundingClientRect(); if (s.left < r.right && s.right > r.left) top = Math.max(top, s.bottom) }
  const bar = document.querySelector('.dbg-actions').getBoundingClientRect().top
  return r.top >= top - 4 && r.top < bar - 20
})()`
const lineVisible = () => js(visibleNow)
/** Recorre todas las líneas de un procedimiento con «Siguiente línea». */
const walk = async (tag, every) => {
  const total = Number(await js("document.querySelector('.dbg-count').textContent.split('/')[1]"))
  let hidden = 0
  let unexplained = 0
  for (let line = 1; line <= total; line++) {
    await js("document.querySelector('.dbg-next').click()")
    await sleep(line < 3 ? 600 : 120)
    // El desplazamiento es suave: se le da tiempo antes de contarla como tapada.
    if (!(await lineVisible()) && !(await wait(visibleNow, 8))) hidden++
    if (!(await js("(document.querySelector('.dbg-here')?.innerText.length ?? 0) > 20 || (document.querySelector('.dbg-explain')?.innerText.length ?? 0) > 20"))) unexplained++
    if (line % every === 0 || line === total) {
      await sleep(900)
      await shot(`${tag}-L${line}`)
      await sane(`${tag} L${line}`)
    }
  }
  check(`${tag}: ${total} líneas, todas a la vista (ocultas: ${hidden})`, total > 0 && hidden === 0)
  check(`${tag}: todas explicadas`, unexplained === 0)
  console.log(tag, total, 'líneas')
}
const setRange = (index, value) => js(`(()=>{const el=document.querySelectorAll('.fb-controls input[type=range]')[${index}]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el, '${value}'); el.dispatchEvent(new Event('input',{bubbles:true}))})()`)
const answer = (latex) => js(`(()=>{const f=document.querySelector('math-field'); f.setValue(${JSON.stringify(latex)}); f.dispatchEvent(new Event('input',{bubbles:true}))})()`)
/** Huella de lo que hay dibujado en el primer lienzo. */
const canvasPrint = () => js("(()=>{const d=document.querySelector('.fb-canvas canvas').toDataURL(); let h=0; for (let i=0;i<d.length;i+=97) h=(h*31+d.charCodeAt(i))|0; return h})()")

await send('Page.enable')
await send('Runtime.enable')
const SIZES = { pc: { width: 1400, height: 900, mobile: false }, cel: { width: 360, height: 740, mobile: true } }
const device = async (name, scheme = 'light') => {
  await send('Emulation.setDeviceMetricsOverride', { ...SIZES[name], deviceScaleFactor: 1 })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
}

for (const name of ['pc', 'cel'].filter((d) => ONLY.includes(d))) {
  await device(name)
  await go('#/')
  await shot(`${name}-inicio`)
  await sane(`${name} inicio`)

  await go('#/final')
  await shot(`${name}-region`)
  await walk(`${name}-region`, 12)

  for (const axis of ['x', 'y']) {
    await go(`#/final?parte=${axis}`)
    await wait("!!document.querySelector('math-field')")
    check(`${name} intento ${axis}: la respuesta no está a la vista`, !(await js("document.querySelector('.fb-axis-head').textContent.includes('=') || !!document.querySelector('.debugger')")))
    await answer(axis === 'x' ? '32\\pi' : '16\\pi')
    await click('Comprobar')
    await sleep(300)
    check(`${name} intento ${axis}: avisa que falta el hueco`, await js("document.querySelector('.fb-attempt .solve-wrong')?.innerText.includes('hueco')"))
    await click('Pista 1')
    await sleep(200)
    check(`${name} intento ${axis}: muestra la pista`, await js("!!document.querySelector('.fb-attempt .solve-hint')"))
    await shot(`${name}-intento-${axis}`, true)
    await answer(axis === 'x' ? '\\frac{224\\pi}{15}' : '8\\pi')
    await click('Comprobar')
    await sleep(300)
    check(`${name} intento ${axis}: acepta la respuesta`, await js("document.querySelector('.fb-attempt .solve-right')?.innerText.includes('Correcto')"))
    await sane(`${name} intento ${axis}`)
    await click('Ver paso a paso')
    await sleep(900)
    await walk(`${name}-${axis}-arandelas`, 9)
    await go(`#/final?parte=${axis}&ver=pasos&metodo=capas`)
    await walk(`${name}-${axis}-capas`, 11)
  }

  await go('#/final?parte=comparar')
  await sleep(1200)
  await shot(`${name}-comparar`, true)
  await sane(`${name} comparar`)
  await walk(`${name}-comparar`, 17)
}

if (ONLY.includes('tres-d')) {
  await device('pc')
  for (const axis of ['x', 'y']) {
    await go(`#/final?parte=${axis}&ver=pasos`)
    await click('Solo el sólido')
    await sleep(1500)
    await shot(`3d-${axis}-solo`)
    await click('Girar sin parar')
    await sleep(600)
    const before = await canvasPrint()
    await sleep(3000)
    check(`3D ${axis}: el sólido gira solo`, before !== (await canvasPrint()))
    await shot(`3d-${axis}-girando`)
    await click('Detener el giro')
    await click('Por distancia al eje')
    await sleep(1500)
    await shot(`3d-${axis}-fondo`)
    await click('Un color')
    await sleep(1000)
    await shot(`3d-${axis}-un-color`)
    await click('Por superficie')
    await click('Solo el sólido')
    await setRange(1, 10)
    await setRange(2, 0.7)
    await sleep(1800)
    await shot(`3d-${axis}-separadas`)
    await setRange(2, 0)
    await setRange(4, 1)
    await sleep(1800)
    await shot(`3d-${axis}-elemento-fuera`)
    await click('Desde el eje')
    await sleep(800)
    await shot(`3d-${axis}-desde-eje`)
    await sane(`3D ${axis}`)
  }
  await device('pc', 'dark')
  await go('#/final?parte=comparar')
  await sleep(1500)
  await shot('3d-noche-comparar')
  await click('Solo el sólido')
  await sleep(2000)
  await shot('3d-noche-vitrina')
  await device('cel')
  await go('#/final?parte=y&ver=pasos')
  await click('Girar sin parar')
  await sleep(1500)
  await shot('3d-cel-girando')
  await sane('3D celular')
}

if (ONLY.includes('agente')) {
  await device('pc')
  await go('#/')
  await js(`localStorage.setItem('ci.settings.v1', JSON.stringify({ provider: 'custom', baseUrl: 'https://agente.invalid/v1', apiKey: 'prueba', model: 'prueba' }))`)
  // Nada sale a la red: se guarda lo que se iba a enviar y se responde un texto fijo.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__sent = []; const real = window.fetch; window.fetch = (url, init) => { if (String(url).includes('agente.invalid')) { window.__sent.push(init.body); return Promise.resolve(new Response('data: {"choices":[{"delta":{"content":"Respuesta de prueba: $x^2$"}}]}\\n\\ndata: [DONE]\\n\\n', { headers: { 'content-type': 'text/event-stream' } })) } return real(url, init) }` })
  await go('#/final?parte=x&ver=pasos')
  await wait('!!document.querySelector(".dbg-next")')
  await sleep(1000)
  for (let i = 0; i < 3; i++) { await js("document.querySelector('.dbg-next').click()"); await sleep(200) }
  await wait('[...document.querySelectorAll("button")].some(b => b.textContent.includes("sobre L3"))')
  await click('Pregúntale al agente sobre L3')
  await wait('window.__sent.length > 0')
  const system = JSON.parse((await js('window.__sent[0]')) ?? '{"messages":[{"content":""}]}').messages[0].content
  check('agente: recibe las líneas numeradas', system.includes('L1: ') && system.includes('L3: '))
  check('agente: recibe la línea citada', system.includes('LÍNEAS REFERENCIADAS'))
  check('agente: sabe qué se ve en 3D y el enunciado', system.includes('EL ESTUDIANTE VE AHORA') && system.includes('ENUNCIADO COMPLETO'))
  await sleep(600)
  const chips = (await js("[...document.querySelectorAll('.agent .chip')].map(c => c.textContent).join('|')")) ?? ''
  check('agente: preguntas propias del sólido, sin Python', chips.includes('3D') && !chips.includes('Python'))
  await shot('agente-pasos')
  await go('#/final?parte=y')
  await wait("!!document.querySelector('math-field')")
  await click('Pista del agente')
  await wait('window.__sent.length > 0')
  const practice = JSON.parse((await js('window.__sent[0]')) ?? '{"messages":[{"content":""}]}').messages[0].content
  check('agente en el intento: modo práctica y respuesta secreta', practice.includes('MODO PRÁCTICA') && practice.includes('NO LA REVELES'))
  check('agente en el intento: no recibe el procedimiento', practice.length > 0 && !practice.includes('L1: '))
  await shot('agente-intento')
  await js("localStorage.removeItem('ci.settings.v1')")
}

if (ONLY.includes('informe')) {
  await device('pc')
  await go('#/final/informe')
  await wait("document.querySelectorAll('.report-doc img').length >= 8", 200)
  check('informe: 8 imágenes 3D', (await js("document.querySelectorAll('.report-doc img').length")) >= 8)
  await shot('informe')
  await sane('informe')
  const pdf = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true })
  if (pdf.result) writeFileSync(`${OUT}/informe.pdf`, Buffer.from(pdf.result.data, 'base64'))
  check('informe: PDF generado', pdf.result)
}

if (ONLY.includes('geogebra')) {
  const ggb = "document.querySelector('.fb-ggb-box iframe').contentWindow"
  const xml = (re) => js(`(${ggb}.ggbApplet.getXML().match(${re}) || [''])[0]`)
  /** Distancia del tirador al borde donde se cierra el panel: izquierdo en ancho, inferior en alto. */
  const panel = () => js(`(()=>{const w=${ggb}; const d=w.document.querySelector('.splitPaneDragger'); if(!d) return -1; const r=d.getBoundingClientRect(); return Math.round(r.width > r.height ? w.innerHeight - r.bottom : r.left)})()`)
  for (const name of ['pc', 'cel']) {
    await device(name)
    await go('#/final?parte=geogebra')
    for (const axis of ['X', 'Y']) {
      const tag = `GeoGebra ${name} eje ${axis}`
      await click(axis === 'X' ? 'Abrir el giro sobre el eje X' : 'Ver el giro sobre el eje Y')
      await sleep(1000)
      check(`${tag}: cargó`, await wait("!document.body.innerText.includes('Cargando GeoGebra') && document.body.innerText.includes('Usar en el informe')", 240))
      await sleep(4000)
      await js("document.querySelector('.fb-ggb-box').scrollIntoView({ block: 'center' })")
      await sleep(1000)
      await shot(`geogebra-${name}-${axis}`)
      const at = await panel()
      check(`${tag}: panel cerrado con el tirador a la vista (${at})`, at >= 0 && at <= 24)
      check(`${tag}: sin plano gris`, (await xml('/<plate show="[a-z]+"/')) === '<plate show="false"')
      check(`${tag}: el eje Y es el vertical`, (await xml('/<yAxisVertical val="[a-z]+"/')) === '<yAxisVertical val="true"')
      const angle = () => xml('/zAngle="[^"]+"/')
      const before = await angle()
      await click('Girar sin parar')
      await sleep(3000)
      check(`${tag}: gira`, before !== (await angle()))
      await click('Detener el giro')
      await js(`${ggb}.document.querySelector('.zoomPanelHomeOut, .zoomPanelBtnSmall')?.click()`)
      await sleep(1500)
      check(`${tag}: sigue sin plano tras volver al inicio`, (await xml('/<plate show="[a-z]+"/')) === '<plate show="false"')
      await click('Usar en el informe')
      await sleep(1500)
      check(`${tag}: imagen para el informe`, await js("document.body.innerText.includes('Imagen añadida al informe')"))
    }
  }
  await device('pc')
  await click('Informe')
  await wait("document.querySelectorAll('.report-doc img').length >= 10", 200)
  check('informe con las dos capturas de GeoGebra', (await js("document.querySelectorAll('.report-doc img').length")) >= 10)
  await js("[...document.querySelectorAll('.report-doc img')].filter(i => i.alt.includes('GeoGebra'))[0]?.scrollIntoView()")
  await sleep(500)
  await shot('informe-geogebra')
}

for (const [name, value] of ok) if (!value) console.log('FALLA ', name)
console.log(`${ok.filter((x) => x[1]).length}/${ok.length} comprobaciones bien · capturas perdidas: ${missed}`)
console.log(errors.length ? 'Errores de consola:\n' + [...new Set(errors)].slice(0, 12).join('\n') : 'Sin errores de consola')
ws.close()
edge.kill()
process.exit(ok.every((x) => x[1]) ? 0 : 1)
