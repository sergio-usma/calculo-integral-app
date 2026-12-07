import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
await p.goto('http://localhost:5179/#/calculo-2/resueltos/9', { waitUntil: 'networkidle' }); await p.waitForTimeout(800)
for (let i = 0; i < 70; i++) {
  await p.keyboard.press('Tab'); await p.waitForTimeout(60)
  const s = await p.evaluate(() => { const e = document.activeElement; if (e.tagName !== 'INPUT') return null; const r = e.getBoundingClientRect(), bb = document.querySelector('.dbg-actions')?.getBoundingClientRect(); return { i: 0, type: e.type, cls: e.className, parent: e.parentElement.className, fv: e.matches(':focus-visible'), el: [Math.round(r.top), Math.round(r.bottom)], bar: bb && [Math.round(bb.top), Math.round(bb.bottom)], y: scrollY } })
  if (s) console.log(i, JSON.stringify(s))
}
await b.close()
