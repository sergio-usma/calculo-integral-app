import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
const t0 = Date.now()
await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' })
for (let i = 0; i < 12; i++) {
  console.log(Date.now() - t0, await p.evaluate(() => { const a = document.querySelector('.solve-answer'); return a ? a.innerHTML.slice(0, 160) + ' H=' + Math.round(a.getBoundingClientRect().height) : 'no answer' }))
  await p.waitForTimeout(250)
}
await b.close()
