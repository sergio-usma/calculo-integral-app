/* Preferencias de escritura que valen para toda la app y se guardan en este navegador. */
import { useSyncExternalStore } from 'react'

const LEAD_KEY = 'ci.lead.v1'
const EVENT = 'ci-prefs'

/** ¿Los campos de funciones nacen con su «f(x) =» escrito? Encendido por defecto: crea el hábito. */
export function leadOn(): boolean {
  try {
    return localStorage.getItem(LEAD_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setLeadOn(on: boolean) {
  try {
    localStorage.setItem(LEAD_KEY, on ? 'on' : 'off')
  } catch {
    // Sin almacenamiento (modo privado estricto): vale solo para esta visita.
  }
  window.dispatchEvent(new Event(EVENT))
}

const subscribe = (change: () => void) => {
  window.addEventListener(EVENT, change)
  window.addEventListener('storage', change)
  return () => {
    window.removeEventListener(EVENT, change)
    window.removeEventListener('storage', change)
  }
}

export const useLeadPref = () => useSyncExternalStore(subscribe, leadOn, () => true)
