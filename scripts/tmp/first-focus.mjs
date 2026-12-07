import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
for (const r of ['/', '/config', '/calculo-2', '/calculadora']) {
  await p.goto('about:blank'); await p.goto(`http://localhost:5179/#${r}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
  const a = await p.evaluate(() => { const e = document.activeElement; return e.tagName + '.' + e.className + ' ' + (e.getAttribute('aria-label') || '') })
  await p.keyboard.press('Tab')
  const t = await p.evaluate(() => { const e = document.activeElement; return e.tagName + '.' + e.className })
  console.log(r, '| active at load:', a, '| first Tab:', t)
}
await b.close()
