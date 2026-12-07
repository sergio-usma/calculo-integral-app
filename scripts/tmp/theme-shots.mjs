import { chromium } from 'playwright-core'
const out = process.argv[2]
const routes = [['home', '/'], ['c2', '/calculo-2'], ['leccion', '/precalculo/leccion/ceros'], ['practica', '/calculo-2/practica/9/G1'], ['config', '/config']]
const b = await chromium.launch({ channel: 'chrome' })
for (const theme of ['dark', 'light']) for (const w of [390, 1440]) {
  // El sistema en claro: aun así, sin nada guardado, debe abrir en oscuro.
  const ctx = await b.newContext({ viewport: { width: w, height: w < 800 ? 844 : 900 }, colorScheme: 'dark' })
  if (theme === 'dark') await ctx.addInitScript(() => localStorage.setItem('ci.theme', 'dark'))
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('ERROR', e.message))
  for (const [n, r] of routes) {
    await p.goto('http://localhost:5179/#' + r, { waitUntil: 'networkidle' })
    await p.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 30000 }).catch(() => console.log('sin cargar', r)); await p.waitForTimeout(400)
    await p.screenshot({ path: `${out}/${theme}-${w}-${n}.png` })
  }
  console.log(theme, w, await p.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]))
  await ctx.close()
}
// El botón cambia el tema sin recargar y lo recuerda.
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage()
await p.goto('http://localhost:5179/#/graficar', { waitUntil: 'networkidle' })
await p.click('.btn-top-theme')
await p.waitForTimeout(600)
await p.screenshot({ path: `${out}/toggle-graficar.png` })
await p.reload({ waitUntil: 'networkidle' })
console.log('tras recargar', await p.evaluate(() => document.documentElement.dataset.theme))
await b.close()
