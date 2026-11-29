/* Acceso a localStorage que nunca rompe la app: bloqueado, lleno o con datos dañados. */

export function getItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function setItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* sin memoria: se sigue estudiando, solo no se recuerda */
  }
}

export function removeItem(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* nada que borrar */
  }
}

export function parseJson(raw: string | null): unknown {
  try {
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

/** Solo las entradas con la forma esperada; lo demás se descarta. */
export function entries<T>(v: unknown, valid: (x: unknown) => x is T): Record<string, T> {
  if (!isRecord(v)) return {}
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, T] => valid(e[1])))
}
