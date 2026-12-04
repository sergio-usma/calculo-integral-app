/* Un solo teclado matemático para toda la app. Cada campo de fórmulas, al recibir el foco, le dice al
   proveedor qué teclas quiere y a quién mandarlas; el teclado aparece entonces (abajo en el celular,
   bajo el campo en el computador) y se va al salir del campo, con Escape o con «Listo». */
import { createContext, useCallback, useContext, useMemo, useReducer, useState } from 'react'
import type { ReactNode } from 'react'
import type { Key } from '../Keypad'

export interface KeypadRequest {
  /** Quién lo pide (un id estable por campo). */
  owner: string
  keys: Key[]
  extras?: Key[]
  nudge?: boolean
  label?: string
  press: (k: Key) => void
  /** El campo, para no cerrar si el foco vuelve a él, y el hueco donde se abre en computador. */
  field: HTMLElement
  slot: HTMLElement | null
  /** Devuelve el foco al campo (al cerrar con Escape o «Listo»). */
  focus: () => void
  /** Abierto en el sitio fijo del panel (computador, «Graficar»): no se cierra al salir del campo. */
  pinned?: boolean
  /** El teclado completo (con las funciones siempre a la vista). */
  full?: boolean
}

interface KeypadApi {
  active: KeypadRequest | null
  attach: (r: KeypadRequest) => void
  /** Solo se cierra si quien lo pide sigue siendo el dueño. */
  detach: (owner: string) => void
  /** Lo suelta aunque sea fijo (el campo se desmonta). */
  release: (owner: string) => void
  close: () => void
  /** El sitio fijo del teclado al pie del panel, si la pantalla lo tiene (computador, dos columnas). */
  home: HTMLElement | null
  setHome: (el: HTMLElement | null) => void
}

const Ctx = createContext<KeypadApi | null>(null)

export type KeypadAction = { type: 'attach'; request: KeypadRequest } | { type: 'detach'; owner: string } | { type: 'release'; owner: string } | { type: 'close' }

/** Un solo dueño a la vez: pedirlo se lo quita al anterior; soltarlo solo vale para quien lo tiene, y uno fijo
    solo se suelta al desmontarse el campo (`release`) o al irse el sitio fijo (`close`). */
export function keypadReducer(state: KeypadRequest | null, action: KeypadAction): KeypadRequest | null {
  switch (action.type) {
    case 'attach':
      return action.request
    case 'detach':
      return state?.owner === action.owner && !state.pinned ? null : state
    case 'release':
      return state?.owner === action.owner ? null : state
    case 'close':
      return null
  }
}

export function KeypadProvider({ children }: { children: ReactNode }) {
  const [active, dispatch] = useReducer(keypadReducer, null)
  const attach = useCallback((request: KeypadRequest) => dispatch({ type: 'attach', request }), [])
  const detach = useCallback((owner: string) => dispatch({ type: 'detach', owner }), [])
  const release = useCallback((owner: string) => dispatch({ type: 'release', owner }), [])
  const close = useCallback(() => dispatch({ type: 'close' }), [])
  const [home, setHome] = useState<HTMLElement | null>(null)
  const api = useMemo(() => ({ active, attach, detach, release, close, home, setHome }), [active, attach, detach, release, close, home])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

/** Fuera de un proveedor (pruebas de un componente suelto) no hay teclado compartido. */
export const useKeypad = () => useContext(Ctx)
