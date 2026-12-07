// Mide el ancho que necesita la barra superior en cada ancho de ventana.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
for (const route of ['/precalculo/leccion/ceros', '/calculo-2/practica/9/G1']) for (const w of (process.argv[2] ?? '800,852,900,960,1024,1099,1100,1199,1200,1280,1366,1440').split(',').map(Number)) {
  const p = await b.newPage({ viewport: { width: w, height: 700 } })
  await p.goto('http://localhost:5179/#' + route, { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const r = await p.evaluate(() => {
    const t = document.querySelector('.topbar')
    const kids = [...t.children].filter((c) => c.getBoundingClientRect().width)
    const need = kids.reduce((s, c) => s + (c.classList.contains('topbar-gap') ? 0 : c.getBoundingClientRect().width), 0) + (kids.length - 1) * parseFloat(getComputedStyle(t).columnGap) + 48
    return { cw: document.documentElement.clientWidth, need: Math.round(need), sw: document.documentElement.scrollWidth, nav: Math.round(document.querySelector('.mainnav')?.getBoundingClientRect().width ?? 0) }
  })
  console.log(route, w, JSON.stringify(r))
  await p.close()
}
await b.close()
