import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 393, height: 852 } })
await p.goto('http://localhost:5179/#/calculo-2/practica/9/G1', { waitUntil: 'networkidle' }); await p.waitForSelector('math-field'); await p.waitForTimeout(800)
console.log(await p.evaluate(() => document.querySelector('.mf-feedback').outerHTML))
await b.close()
