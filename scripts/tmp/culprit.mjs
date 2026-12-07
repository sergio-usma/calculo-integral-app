// Busca qué elementos se salen por la derecha. node culprit.mjs w h mobile(0/1) route...
import { chromium } from 'playwright-core'
const [w, h, m, ...routes] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome' })
const mob = m === '1'
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, isMobile: mob, hasTouch: mob, deviceScaleFactor: mob ? 3 : 1 })
const p = await ctx.newPage()
for (const r of routes) {
  await p.goto('http://localhost:5179/#' + r, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 25000 }).catch(() => {})
  await p.waitForTimeout(600)
  const res = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''}`
    const out = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect()
      if (b.width && b.right > vw + 1) {
        const par = el.parentElement && el.parentElement.getBoundingClientRect().right > vw + 1
        if (!par) out.push(`${name(el)} pos=${getComputedStyle(el).position} L${Math.round(b.left)} R${Math.round(b.right)} W${Math.round(b.width)}`)
      }
    }
    return { vw, sw: document.documentElement.scrollWidth, iw: innerWidth, out: out.slice(0, 12) }
  })
  console.log(r, JSON.stringify(res, null, 1))
}
await b.close()
