import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await (await b.newContext({ viewport: { width: 320, height: 900 } })).newPage()
for (const r of ['ceros', 'leer-grafica', 'porcentajes', 'triangulo']) {
  await p.goto('http://localhost:5179/#/precalculo/leccion/' + r, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => !document.querySelector('main .loading'), null, { timeout: 30000 })
  await p.waitForTimeout(300)
  console.log(r, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.katex')].filter((k) => k.getBoundingClientRect().right > 321).map((k) => {
    let c = k.parentElement, chain = []
    for (let i = 0; i < 4 && c; i++, c = c.parentElement) chain.push(c.tagName.toLowerCase() + '.' + [...c.classList].join('.'))
    return { tex: k.querySelector('annotation')?.textContent, chain }
  }))))
}
await b.close()
