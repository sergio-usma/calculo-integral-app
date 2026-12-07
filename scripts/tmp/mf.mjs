import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: +(process.argv[3] ?? 1280), height: 800 } })
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)))
await p.goto('http://localhost:5179/#' + (process.argv[2] ?? '/calculo-2/practica/9/G1'), { waitUntil: 'networkidle' })
await p.waitForTimeout(1500)
console.log(await p.evaluate(() => [...document.querySelectorAll('math-field')].map((m) => {
  const r = m.getBoundingClientRect(); const cs = getComputedStyle(m)
  const chain = []; let e = m.parentElement; for (let i = 0; i < 4 && e; i++, e = e.parentElement) chain.push(`${e.tagName}.${e.className} h${Math.round(e.getBoundingClientRect().height)} ${getComputedStyle(e).display}`)
  return { h: r.height, w: r.width, display: cs.display, minH: cs.minHeight, fs: cs.fontSize, defined: !!customElements.get('math-field'), shadow: !!m.shadowRoot, chain }
})))
await b.close()
