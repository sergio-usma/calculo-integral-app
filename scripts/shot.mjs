// Captura una ruta en un ancho y esquema dados, y opcionalmente evalúa una expresión en la página.
// Uso: node scripts/shot.mjs <ruta> <ancho>x<alto> <light|dark> <salida.png> [expresión JS] [--full] [--state=returning] [--click=selector]...
// Usa el Chrome instalado en el sistema (playwright-core no descarga navegadores).
import { chromium } from 'playwright-core'

const [route = '/', size = '390x844', scheme = 'light', out = 'shot.png', expr, ...flags] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
const base = process.env.APP_URL ?? 'http://localhost:5179/'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width, height }, colorScheme: scheme === 'dark' ? 'dark' : 'light', deviceScaleFactor: 1 })
page.on('pageerror', (e) => console.log('ERROR:', e.message))
if (flags.includes('--state=returning')) {
  await page.addInitScript(() => {
    localStorage.setItem('ci.last', JSON.stringify({ kind: 'problem', family: 9, level: 'T', seed: 1, line: 3, total: 9 }))
    localStorage.setItem('ci.dominio', JSON.stringify({ E1: 'solo', E2: 'intentado', D1: 'solo' }))
  })
}
await page.goto(`${base}#${route}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
for (const f of flags.filter((x) => x.startsWith('--click='))) {
  await page.click(f.slice(8))
  await page.waitForTimeout(500)
}
if (expr && expr !== '-') console.log(JSON.stringify(await page.evaluate(expr), null, 1))
await page.screenshot({ path: out, fullPage: flags.includes('--full') })
await browser.close()
