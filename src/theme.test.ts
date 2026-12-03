import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTheme, parseTheme, setTheme, THEME_COLOR, THEME_KEY } from './theme'

// Sin navegador: un localStorage y un <html> mínimos.
const store = new Map<string, string>()
const html = { dataset: {} as Record<string, string> }
const meta = { content: '', setAttribute: (_: string, v: string) => (meta.content = v) }
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
vi.stubGlobal('document', { documentElement: html, querySelector: () => meta })

describe('tema de la app', () => {
  beforeEach(() => {
    store.clear()
    html.dataset = {}
  })
  it('sin nada guardado es claro', () => {
    expect(getTheme()).toBe('light')
  })
  it('un valor raro vuelve al claro', () => {
    expect(parseTheme('sepia')).toBe('light')
    expect(parseTheme(null)).toBe('light')
  })
  it('elegir el oscuro se guarda y se aplica en <html> y en la barra del navegador', () => {
    setTheme('dark')
    expect(store.get(THEME_KEY)).toBe('dark')
    expect(html.dataset.theme).toBe('dark')
    expect(meta.content).toBe(THEME_COLOR.dark)
    expect(getTheme()).toBe('dark')
    setTheme('light')
    expect(html.dataset.theme).toBe('light')
  })
  it('index.html aplica el mismo tema antes de pintar, con la misma clave', async () => {
    const { readFileSync } = await import('node:fs')
    const page = readFileSync('index.html', 'utf8')
    expect(page).toContain(`localStorage.getItem('${THEME_KEY}') === 'dark'`)
    expect(page).toContain(THEME_COLOR.dark)
    expect(page).toContain(THEME_COLOR.light)
  })
})
