/* Pruebas en un navegador de verdad (Chrome con playwright-core) de lo que corrigió la auditoría móvil y de
   escritorio: lo que solo se ve con medidas reales. Corren con `npm test` si el servidor de desarrollo está
   encendido (APP_URL, por defecto http://localhost:5179/); si no, se saltan.
   - la barra superior cabe en todos los anchos (se salía de 800 a 959 y de 1200 a ~1330 px);
   - el teclado de la app no tapa el campo que se escribe (celulares, horizontal, tableta y computador);
   - la barra de «Comprobar» no se pone encima del campo de la respuesta;
   - Enter comprueba la respuesta y el veredicto se queda (también después de cerrar el teclado con Escape);
   - con Tab, lo enfocado no queda debajo de una barra pegada;
   - el panel del agente: el foco entra al abrir; Escape lo cierra y el foco vuelve al botón. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Browser, BrowserContextOptions, Page } from 'playwright-core'

const BASE = process.env.APP_URL ?? 'http://localhost:5179/'
const PRACTICE = '/calculo-2/practica/9/G1'
const up = await fetch(BASE, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false)

type Box = { top: number; bottom: number; left: number; right: number }
const overlap = (a: Box, b: Box) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1

describe.skipIf(!up)('diseño en el navegador', () => {
  let browser: Browser

  beforeAll(async () => {
    const { chromium } = await import('playwright-core')
    browser = await chromium.launch({ channel: 'chrome' })
  }, 30_000)
  afterAll(async () => {
    await browser?.close()
  }, 30_000)

  async function open(route: string, device: BrowserContextOptions = { viewport: { width: 1280, height: 800 } }): Promise<Page> {
    const page = await (await browser.newContext(device)).newPage()
    await page.goto(`${BASE}#${route}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('main')
    return page
  }

  /** Espera hasta que se cumpla (las piezas en diferido y las animaciones tardan) y devuelve el último valor. */
  async function settle<T>(read: () => Promise<T>, ok: (v: T) => boolean, ms = 4000): Promise<T> {
    let v = await read()
    for (const end = Date.now() + ms; !ok(v) && Date.now() < end; v = await read()) await new Promise((r) => setTimeout(r, 150))
    return v
  }

  it.each([360, 800, 852, 959, 960, 1100, 1200, 1280, 1330])('la barra superior cabe a %i px', async (width) => {
    const page = await open('/calculo-2/resueltos/9', { viewport: { width, height: 800 } })
    const m = await page.evaluate(() => {
      const bar = document.querySelector('.topbar')!
      const right = Math.max(...[...bar.querySelectorAll<HTMLElement>('*')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect().right))
      return { scroll: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, right: Math.round(right) }
    })
    await page.context().close()
    expect(m.scroll).toBeLessThanOrEqual(m.vw)
    expect(m.right).toBeLessThanOrEqual(m.vw)
  })

  const PHONE = { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
  it.each([
    ['iPhone SE', { viewport: { width: 320, height: 568 }, ...PHONE }],
    ['iPhone 15', { viewport: { width: 393, height: 852 }, ...PHONE }],
    ['celular horizontal', { viewport: { width: 852, height: 393 }, ...PHONE }],
    ['computador', { viewport: { width: 1280, height: 800 } }],
  ] as [string, BrowserContextOptions][])('el teclado no tapa el campo (%s)', async (_, device) => {
    const page = await open(PRACTICE, device)
    const field = page.locator('main math-field').first()
    await field.waitFor()
    await page.waitForTimeout(500)
    if (device.hasTouch) await field.tap()
    else await field.click()
    const m = await settle(
      () =>
        page.evaluate(() => {
          const box = (e: Element | null) => {
            const r = e?.getBoundingClientRect()
            return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null
          }
          const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
          return { field: box(document.querySelector('main .mf-screen')), dock: box(document.querySelector('.keypad-dock.open')), top, vh: innerHeight }
        }),
      (v) => !!v.field && !!v.dock && !overlap(v.field, v.dock) && v.field.top >= v.top - 1 && v.field.bottom <= v.vh + 1,
    )
    // Escribir con el teclado de la app llega al campo.
    await page.locator('.keypad-dock button[aria-label="2"]').first().click()
    const value = await page.evaluate(() => (document.querySelector('main math-field') as HTMLElement & { value: string }).value)
    await page.context().close()
    expect(m.dock, 'el teclado se abre').not.toBeNull()
    expect(overlap(m.field!, m.dock!), 'el teclado tapa el campo').toBe(false)
    expect(m.field!.top, 'el campo queda bajo la barra superior').toBeGreaterThanOrEqual(m.top - 1)
    expect(m.field!.bottom, 'el campo queda en pantalla').toBeLessThanOrEqual(m.vh + 1)
    expect(value).toBe('2')
  })

  it.each([
    ['computador', { viewport: { width: 1280, height: 800 } }],
    ['Galaxy S8', { viewport: { width: 360, height: 740 }, ...PHONE }],
  ] as [string, BrowserContextOptions][])('la barra de Comprobar no tapa el campo de la respuesta (%s)', async (_, device) => {
    const page = await open(PRACTICE, device)
    await page.locator('main math-field').first().waitFor()
    await page.waitForTimeout(400)
    const hits = []
    // Arriba de todo, a media página y al final: en ninguna posición la barra se pone encima del campo.
    for (const y of [0, 0.5, 1]) {
      await page.evaluate((f) => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), y)
      await page.waitForTimeout(300)
      hits.push(
        await page.evaluate(() => {
          const f = document.querySelector('main .mf-screen')!.getBoundingClientRect()
          const bar = [...document.querySelectorAll<HTMLElement>('.solve-bar, .solve-actions')].find((b) => b.offsetHeight > 0)
          const b = bar?.getBoundingClientRect()
          return !!b && f.left < b.right && b.left < f.right && f.top < b.bottom - 1 && b.top < f.bottom - 1
        }),
      )
    }
    await page.context().close()
    expect(hits).toEqual([false, false, false])
  })

  it('Enter comprueba y el veredicto se queda, también tras cerrar el teclado con Escape', async () => {
    const page = await open(PRACTICE)
    const field = page.locator('main math-field').first()
    await field.waitFor()
    await page.waitForTimeout(500)
    await field.click()
    await page.waitForTimeout(300)
    await page.keyboard.type('4', { delay: 80 })
    await page.waitForTimeout(150)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    const closed = !(await page.$('.keypad-dock.open'))
    await page.keyboard.press('Enter')
    await page.waitForTimeout(600)
    const verdict = await page.evaluate(() => [...document.querySelectorAll('main .solve-right, main .solve-wrong')].map((e) => e.textContent!.trim()).join(''))
    await page.context().close()
    expect(closed, 'Escape cierra el teclado').toBe(true)
    expect(verdict).not.toBe('')
  })

  it('con Tab, nada enfocado queda debajo de la barra del procedimiento', async () => {
    const page = await open('/calculo-2/resueltos/9')
    await page.waitForTimeout(600)
    const hidden: string[] = []
    for (let i = 0; i < 50; i++) {
      await page.keyboard.press('Tab')
      await page.waitForTimeout(80)
      const covered = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        // «Saltar al contenido» aparece a propósito sobre la barra superior.
        if (el === document.body || el.matches('.skip')) return ''
        const r = el.getBoundingClientRect()
        if (!r.height) return ''
        for (const bar of document.querySelectorAll<HTMLElement>('.topbar, .dbg-actions, .solve-bar, .solve-actions')) {
          if (bar.contains(el) || !bar.offsetHeight) continue
          const b = bar.getBoundingClientRect()
          if (r.left < b.right && b.left < r.right && r.top < b.bottom - 1 && b.top < r.bottom - 1) return `${el.tagName} ${el.getAttribute('aria-label') ?? el.textContent!.trim().slice(0, 30)}`
        }
        return ''
      })
      if (covered) hidden.push(covered)
    }
    await page.context().close()
    expect(hidden).toEqual([])
  })

  it('el agente: el foco entra al abrir; Escape lo cierra y el foco vuelve al botón', async () => {
    const page = await open('/calculo-2/resueltos/9')
    const button = page.locator('.btn-top[aria-label="Agente de IA"]')
    await button.focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('.agent', { timeout: 10_000 })
    const inside = await settle(() => page.evaluate(() => !!document.activeElement?.closest('.agent')), (v) => v)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const after = await page.evaluate(() => ({ open: !!document.querySelector('.agent'), back: document.activeElement?.getAttribute('aria-label') }))
    await page.context().close()
    expect(inside, 'el foco entra al panel').toBe(true)
    expect(after.open, 'Escape lo cierra').toBe(false)
    expect(after.back).toBe('Agente de IA')
  })
})
