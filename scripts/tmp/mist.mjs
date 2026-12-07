import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
for (const t of ['dark', 'light']) {
  const ctx = await b.newContext({ viewport: { width: 320, height: 800 } })
  await ctx.addInitScript((x) => localStorage.setItem('ci.theme', x), t)
  const p = await ctx.newPage()
  await p.goto('http://localhost:5179/#/precalculo/leccion/ceros', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => !document.querySelector('main .loading'), null, { timeout: 30000 })
  const m = await p.$('.pc-mistake')
  await m.scrollIntoViewIfNeeded()
  await m.screenshot({ path: `${process.argv[2]}/mistake-${t}.png` })
}
await b.close()
