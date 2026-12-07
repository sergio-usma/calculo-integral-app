// Mide cuántas hojas Carta calcula el motor de impresión para cada lección y ejercicio resuelto.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'

const base = 'http://localhost:5179/'
const lessons = readFileSync('scripts/tmp/lesson-ids.txt', 'utf8').split(/\s+/).filter(Boolean)
const mod = (f) => (f >= 301 || f <= 13 ? 'calculo-2' : f >= 201 ? 'precalculo' : 'calculo-1')
const fams = [...Array(13).keys()].map((i) => i + 1).concat([...Array(16).keys()].map((i) => 101 + i), [...Array(8).keys()].map((i) => 201 + i), [...Array(8).keys()].map((i) => 301 + i))
const targets = [
  ...lessons.map((id) => ({ group: 'precalculo-leccion', route: `/precalculo/leccion/${id}` })),
  ...fams.map((f) => ({ group: `${mod(f)}-resuelto`, route: `/${mod(f)}/resueltos/${f}` })),
]

const browser = await chromium.launch({ channel: 'chrome' })
const out = []
async function worker(queue) {
 const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
 for (let t; (t = queue.shift()); ) {
  try {
    await page.goto('about:blank')
    await page.goto(`${base}#${t.route}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    const btn = page.locator('.btn-top-print')
    if (!(await btn.count())) { out.push({ ...t, pages: null, note: 'sin botón' }); continue }
    await btn.click()
    const msg = page.locator('text=/(Una hoja|Unas \\d+ hojas) carta/')
    await msg.first().waitFor({ timeout: 15000 })
    await page.waitForTimeout(600)
    const txt = await msg.first().textContent()
    const m = txt.match(/Unas (\d+) hojas/)
    out.push({ ...t, pages: m ? Number(m[1]) : 1 })
  } catch (e) {
    out.push({ ...t, pages: null, note: String(e.message).slice(0, 80) })
  }
 }
}
const queue = [...targets]
await Promise.all([1, 2, 3, 4, 5, 6].map(() => worker(queue)))
await browser.close()
writeFileSync('scripts/tmp/page-counts.json', JSON.stringify(out, null, 1))
const sum = {}
for (const r of out) { sum[r.group] ??= { docs: 0, pages: 0, fail: 0 }; if (r.pages == null) sum[r.group].fail++; else { sum[r.group].docs++; sum[r.group].pages += r.pages } }
console.log(sum)
