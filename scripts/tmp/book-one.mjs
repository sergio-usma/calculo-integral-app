// Prueba: compone una unidad del libro y la guarda como PDF. Uso: node scripts/tmp/book-one.mjs c01 [salida.pdf]
import { chromium } from 'playwright-core'
const [id = 'c01', out = `libro/salida/prueba-${id}.pdf`] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1000, height: 1200 } })
page.on('pageerror', (e) => console.log('ERROR:', e.message))
page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 200)))
await page.goto(`http://localhost:5179/?libro#/libro/${id}`, { waitUntil: 'networkidle' })
await page.waitForFunction(() => window.__bookReady === true, null, { timeout: 60000 })
console.log('error:', await page.evaluate(() => window.__bookError ?? null))
await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true })
await browser.close()
console.log('ok', out)
