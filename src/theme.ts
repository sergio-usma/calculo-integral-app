/* Tema de la app: claro por defecto, oscuro si la persona lo elige. Vive en <html data-theme> y en
   localStorage («ci.theme»); index.html lo aplica antes de pintar para que no haya destello. */
import { useSyncExternalStore } from 'react'
import { getItem, setItem } from './storage'

export type Theme = 'dark' | 'light'
export const THEME_KEY = 'ci.theme'
/** Color de la barra del navegador en celular: el de la barra superior de cada tema. */
export const THEME_COLOR: Record<Theme, string> = { dark: '#090b10', light: '#111827' }

export const parseTheme = (raw: string | null): Theme => (raw === 'dark' ? 'dark' : 'light')
export const getTheme = (): Theme => parseTheme(getItem(THEME_KEY))

const listeners = new Set<() => void>()

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t])
}

export function setTheme(t: Theme) {
  setItem(THEME_KEY, t)
  applyTheme(t)
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = (): Theme => parseTheme(document.documentElement.dataset.theme ?? null)

export const useTheme = () => useSyncExternalStore(subscribe, snapshot, () => 'light' as Theme)
