// Datos del libro para el DOCX: bloques, MathML de cada fórmula, QR y cada figura como PNG a 300 ppp.
//
//   node scripts/book/export-data.mjs        (con la app corriendo en http://localhost:5179, o BOOK_URL=...)
//
// Escribe libro/salida/docx-data.json, libro/salida/figuras/*.png y libro/salida/qr/*.png.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const BASE = process.env.BOOK_URL ?? 'http://localhost:5179/'
const OUT = resolve('libro/salida')
const FIG = resolve(OUT, 'figuras')
const QR = resolve(OUT, 'qr')
mkdirSync(FIG, { recursive: true })
mkdirSync(QR, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome' })
// 96 px CSS por pulgada x 3,125 = 300 ppp.
const ctx = await browser.newContext({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 3.125 })

const page = await ctx.newPage()
await page.goto(`${BASE}?libro#/libro/`, { waitUntil: 'networkidle' })
await page.waitForFunction(() => typeof window.__bookData === 'function', null, { timeout: 120000 })
const data = await page.evaluate(() => window.__bookData())
await page.close()

// QR: de base64 a archivos.
const qrs = {}
let q = 0
for (const [href, url] of Object.entries(data.qrs)) {
  const file = resolve(QR, `qr-${String(++q).padStart(3, '0')}.png`)
  writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
  qrs[href] = file
}
data.qrs = qrs

// Figuras: se fotografía el dibujo (sin la leyenda, que en Word es texto con su campo SEQ).
const figures = {}
const chapters = data.units.filter((u) => u.kind === 'chapter')
const queue = [...chapters]
const worker = async () => {
  const p = await ctx.newPage()
  for (let u; (u = queue.shift()); ) {
    await p.goto('about:blank')
    await p.goto(`${BASE}?libro#/libro/${u.id}`, { waitUntil: 'networkidle' })
    await p.waitForFunction(() => window.__bookReady === true, null, { timeout: 180000 })
    await p.emulateMedia({ media: 'print' })
    for (const el of await p.$$('figure[data-fig]')) {
      const id = await el.getAttribute('data-fig')
      const art = (await el.$('.pd-figure-art')) ?? el
      const box = await art.boundingBox()
      if (!id || !box || box.width < 4 || box.height < 4) continue
      const file = resolve(FIG, `${id}.png`)
      await art.screenshot({ path: file, omitBackground: false })
      figures[id] = { png: file, w_in: +(box.width / 96).toFixed(3), h_in: +(box.height / 96).toFixed(3) }
    }
    process.stdout.write('.')
  }
  await p.close()
}
await Promise.all(Array.from({ length: 4 }, worker))
process.stdout.write('\n')
await browser.close()

data.figures = figures
writeFileSync(resolve(OUT, 'docx-data.json'), JSON.stringify(data))
console.log(`unidades ${data.units.length}, fórmulas ${Object.keys(data.math).length}, QR ${q}, figuras ${Object.keys(figures).length}`)
