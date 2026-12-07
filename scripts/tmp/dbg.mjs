import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const p = await ctx.newPage()
await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' })
await p.waitForSelector('math-field'); await p.waitForTimeout(500)
await p.locator('math-field').first().tap(); await p.waitForTimeout(900)
console.log(await p.evaluate(() => {
  const bar = document.querySelector('.solve-actions').getBoundingClientRect()
  return { sy: scrollY, max: document.documentElement.scrollHeight - innerHeight, bar: [bar.top, bar.bottom], pos: getComputedStyle(document.querySelector('.solve-actions')).position, barW: bar.width, iw: innerWidth }
}))
await b.close()
