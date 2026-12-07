import { chromium } from 'playwright-core'
const out = process.argv[2]
const b = await chromium.launch({ channel: 'chrome' })
for (const [n, w, h, m] of [['desk', 1280, 800, false], ['s8', 360, 740, true], ['ip15', 393, 852, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m, deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' }); await p.waitForSelector('math-field'); await p.waitForTimeout(800)
  const st = () => p.evaluate(() => { const f = document.querySelector('.mf-screen').getBoundingClientRect(); const bar = document.querySelector('.solve-actions').getBoundingClientRect(); return { free: document.querySelector('form').classList.contains('bar-free'), field: [Math.round(f.top), Math.round(f.bottom)], bar: [Math.round(bar.top), Math.round(bar.bottom)], overlap: bar.top < f.bottom - 1 && bar.bottom > f.top } })
  console.log(n, 'load', JSON.stringify(await st()))
  await p.screenshot({ path: `${out}/bar-${n}.png` })
  await p.mouse.wheel(0, 400); await p.waitForTimeout(400)
  console.log(n, 'scrolled', JSON.stringify(await st()))
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400)
  console.log(n, 'top', JSON.stringify(await st()))
  await ctx.close()
}
await b.close()
