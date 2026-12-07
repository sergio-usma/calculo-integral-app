import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const p = await ctx.newPage()
await p.goto('http://localhost:5179/#/graficar', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500)
console.log(await p.evaluate(() => {
  const host = document.querySelector('.fab-radial'); const cs = getComputedStyle(host)
  const ball = host.querySelector('.fab-ball').getBoundingClientRect()
  const under = document.elementsFromPoint(ball.left + 28, ball.top + 28).slice(0, 6).map((e) => e.tagName + '.' + e.className)
  return { right: cs.right, bottom: cs.bottom, ball: [ball.left, ball.top, ball.right, ball.bottom], under, inMain: !!document.querySelector('main .ws-row, main button') }
}))
await b.close()
