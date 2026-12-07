import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
for (const r of ['/', '/config']) {
  await p.goto('about:blank'); await p.goto(`http://localhost:5179/#${r}`, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.querySelector('main') && !document.querySelector('main .loading'), null, { timeout: 25000 }).catch(() => {})
  await p.waitForTimeout(400)
  const out = []
  for (let i = 0; i < 3; i++) { await p.keyboard.press('Tab'); out.push(await p.evaluate(() => document.activeElement.tagName + '.' + document.activeElement.className)) }
  console.log(r, out)
}
await p.goto('about:blank'); await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' })
await p.waitForSelector('math-field'); await p.waitForTimeout(500)
await p.focus('math-field'); await p.keyboard.type('4'); await p.keyboard.press('Enter'); await p.waitForTimeout(700)
console.log('enter:', await p.evaluate(() => [document.querySelector('math-field').value, document.querySelector('#resp-area-msg, .solve-wrong, .solve-right')?.outerHTML?.slice(0, 160)]))
await b.close()
