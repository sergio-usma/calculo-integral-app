import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
p.on('console', (m) => console.log('console', m.type(), m.text().slice(0, 300)))
p.on('pageerror', (e) => console.log('pageerror', e.message))
await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' })
await p.waitForTimeout(4000)
console.log(await p.evaluate(() => ({ hosts: [...document.querySelectorAll('.mf-host')].map((h) => h.outerHTML.slice(0, 300) + ' h=' + h.getBoundingClientRect().height), ce: !!customElements.get('math-field') })))
await b.close()
