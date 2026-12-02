/* Lo que se escribe en «Graficar» se recuerda entre visitas y viaja en un enlace. Todo queda en el navegador. */
import { useState } from 'react'
import { getItem, isRecord, parseJson, setItem } from '../storage'

type Value = string | number | boolean
type Group = Record<string, Value>
type Store = Record<string, Group>

const KEY = 'ci.graficar'
const isValue = (v: unknown): v is Value => ['string', 'number', 'boolean'].includes(typeof v)

/** Solo lo que tiene la forma esperada: lo demás se descarta. */
export function parseStore(raw: string | null): Store {
  const v = parseJson(raw)
  if (!isRecord(v)) return {}
  const out: Store = {}
  for (const [group, values] of Object.entries(v))
    if (isRecord(values)) out[group] = Object.fromEntries(Object.entries(values).filter(([, x]) => isValue(x))) as Group
  return out
}

let store: Store = parseStore(getItem(KEY))
const save = () => setItem(KEY, JSON.stringify(store))

/** Reemplaza lo guardado de un grupo (al abrir un enlace compartido). */
export function seed(group: string, values: Record<string, unknown>) {
  store = { ...store, [group]: Object.fromEntries(Object.entries(values).filter(([, x]) => isValue(x))) as Group }
  save()
}

export const snapshot = (group: string): Group => ({ ...(store[group] ?? {}) })

/** Como `useState`, pero el valor se guarda (y se lee al volver). Un valor guardado de otro tipo se ignora. */
export function useField<T extends Value>(group: string, name: string, initial: T): [T, (v: T) => void] {
  const [value, set] = useState<T>(() => {
    const saved = store[group]?.[name]
    return typeof saved === typeof initial ? (saved as T) : initial
  })
  return [
    value,
    (next) => {
      set(next)
      store = { ...store, [group]: { ...store[group], [name]: next } }
      save()
    },
  ]
}

// ---------------------------------------------------------------- enlaces

/** Texto seguro para una dirección. */
export function encodeShare(values: Record<string, unknown>): string {
  const json = JSON.stringify(values)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeShare(text: string | null): Record<string, Value> | null {
  if (!text || text.length > 6000) return null
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
    const v = JSON.parse(json)
    if (!isRecord(v)) return null
    return Object.fromEntries(Object.entries(v).filter(([, x]) => isValue(x))) as Record<string, Value>
  } catch {
    return null
  }
}

export const MODES = ['plano', 'solido', 'superficie', 'parametricas'] as const
export type Mode = (typeof MODES)[number]
export const isMode = (v: string | null): v is Mode => MODES.includes(v as Mode)
