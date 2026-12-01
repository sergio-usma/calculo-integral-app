/* Modo acompañante de la calculadora: si está activo, cada paso que se puede comprobar trae su nota. */
import { useSyncExternalStore } from 'react'
import { getItem, setItem } from './storage'

const KEY = 'ci.companion'
const listeners = new Set<() => void>()

export const parseCompanion = (raw: string | null): boolean => raw === '1'

const read = () => parseCompanion(getItem(KEY))

export function setCompanion(on: boolean) {
  setItem(KEY, on ? '1' : '0')
  listeners.forEach((l) => l())
}

/** Apagado por defecto; se recuerda entre visitas y se comparte entre pantallas abiertas. */
export function useCompanion(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    (change) => {
      listeners.add(change)
      window.addEventListener('storage', change)
      return () => {
        listeners.delete(change)
        window.removeEventListener('storage', change)
      }
    },
    read,
    () => false,
  )
  return [on, setCompanion]
}
