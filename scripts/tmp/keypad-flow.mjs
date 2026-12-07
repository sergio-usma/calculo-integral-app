// Flujo del teclado matemático en celular: tocar el campo, ver el dock, escribir, comprobar, rotar.
import { chromium } from 'playwright-core'
const out = process.argv[2]
const route = process.argv[3] ?? '/calculo-2/practica/9/G1'
const b = await chromium.launch({ channel: 'chrome' })
for (const [n, w, h, mob] of [['ip15', 393, 852, true], ['se', 320, 568, true], ['land', 852, 393, true], ['ipad', 768, 1024, true], ['desk', 1280, 800, false]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message))
  await p.goto('http://localhost:5179/#' + route, { waitUntil: 'networkidle' })
  await p.waitForSelector('math-field', { timeout: 30000 })
  await p.waitForTimeout(500)
  const mf = p.locator('math-field').first()
  await mf.scrollIntoViewIfNeeded()
  if (mob) await mf.tap(); else await mf.click()
  await p.waitForTimeout(900)
  const st = await p.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display === 'none' || !b.height ? null : { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), l: Math.round(b.left), r: Math.round(b.right) } }
    const keys = [...document.querySelectorAll('.keypad-dock button, .keypad-slot button')].filter((k) => k.getBoundingClientRect().height)
    const kb = keys.map((k) => k.getBoundingClientRect())
    return {
      vh: innerHeight, focused: document.activeElement?.tagName, field: r('math-field'), dock: r('.keypad-dock'), dockOpen: !!document.querySelector('.keypad-dock.open'), slotKeys: document.querySelectorAll('.keypad-slot button').length,
      fab: r('.fab-radial'), check: r('.solve-actions button, button.btn-primary'), keys: keys.length,
      minKey: kb.length ? [Math.round(Math.min(...kb.map((k) => k.width))), Math.round(Math.min(...kb.map((k) => k.height)))] : null,
      covered: (() => { const f = document.querySelector('math-field').getBoundingClientRect(); const d = document.querySelector('.keypad-dock.is-sheet')?.getBoundingClientRect(); if (!d) return false; return f.bottom > d.top + 1 && f.right > d.left + 1 })(), dockH: getComputedStyle(document.documentElement).getPropertyValue('--dock-h'), keyFont: keys[0] ? getComputedStyle(keys[0]).fontSize : null, hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  console.log(n, JSON.stringify(st))
  await p.screenshot({ path: `${out}/kp-${n}-open.png` })
  // Escribir con el teclado de la app: 2, luego Comprobar.
  const two = p.locator('.keypad-dock button[aria-label="2"]').first()
  if (await two.count()) { if (mob) await two.tap(); else await two.click(); await p.waitForTimeout(200) }
  console.log(n, 'valor', await p.evaluate(() => document.querySelector('math-field')?.getValue?.('latex')), 'foco', await p.evaluate(() => document.activeElement?.tagName))
  // Cerrar: tocar fuera
  await p.mouse.click(5, 200)
  await p.waitForTimeout(500)
  console.log(n, 'tras tocar fuera dockOpen=', await p.evaluate(() => !!document.querySelector('.keypad-dock.open')), 'errs', errs)
  await ctx.close()
}
await b.close()
