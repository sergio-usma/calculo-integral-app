import { chromium } from 'playwright-core'
const [route, width = '320'] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: Number(width), height: 900 } })
for (let i = 0; i < 4; i++) {
  await p.goto(`http://localhost:5179/#${route}`, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 20000 })
  await p.waitForTimeout(400)
  const r = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const bad = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > vw + 1 && !e.closest('.katex-mathml') && !e.closest('svg'))
    const top = bad.filter((e) => !bad.includes(e.parentElement))
    return top.slice(0, 3).map((e) => {
      const chain = []
      for (let x = e, i = 0; x && i < 6; x = x.parentElement, i++) chain.push(`${x.tagName.toLowerCase()}.${typeof x.className === 'string' ? x.className.split(' ').join('.') : ''}[${Math.round(x.getBoundingClientRect().width)}]`)
      return { tex: e.closest('.katex')?.querySelector('annotation')?.textContent ?? e.querySelector?.('annotation')?.textContent, text: e.textContent.slice(0, 60), chain: chain.join(' < ') }
    })
  })
  if (r.length) { console.log(JSON.stringify(r, null, 1)); break }
}
await b.close()
