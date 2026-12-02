/* El teclado matemático: la misma calculadora de seis columnas para las respuestas y para «Graficar».
   Se ordena como una calculadora: números a la izquierda, una columna de operaciones, potencias, raíces y constantes
   a la derecha; las funciones van en parejas con su inversa y la edición (flechas y Borrar) en su propio grupo.
   Una sola parada de Tab; dentro se recorre con las flechas. */
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Tex } from './Tex'

export interface Key {
  /** Lo que se ve en la tecla (LaTeX). */
  tex: string
  /** Nombre para lectores de pantalla. */
  name: string
  /** LaTeX que inserta; #@ es lo anterior, #0 lo seleccionado, #? un hueco. */
  insert?: string
  /** `lead`: pone `insert` como lado izquierdo de la fila («f(x)=»), en lugar del que tenga. */
  command?: 'deleteBackward' | 'moveToPreviousChar' | 'moveToNextChar' | 'lead'
  /** Cuántas columnas ocupa (en la fila de nombres y variables). */
  span?: number
  /** Las cuatro operaciones llevan un tinte, como en una calculadora; la edición, el suyo. */
  group?: 'op' | 'edit'
}

/** Columnas de la calculadora. Toda fila va llena: ningún teclado deja huecos. */
export const COLUMNS = 6

const digit = (d: string): Key => ({ tex: d, name: d, insert: d })
export const BACK: Key = { tex: '\\leftarrow', name: 'Mover el cursor a la izquierda', command: 'moveToPreviousChar', group: 'edit' }
export const NEXT: Key = { tex: '\\rightarrow', name: 'Mover el cursor a la derecha', command: 'moveToNextChar', group: 'edit' }
export const DELETE: Key = { tex: '\\text{Borrar}', name: 'Borrar', command: 'deleteBackward', group: 'edit' }
const DOT: Key = { tex: '.', name: 'punto decimal', insert: '.' }
const SEPARATOR: Key = { tex: ';', name: 'separar valores', insert: ';' }
const TEN: Key = { tex: '\\times10^{\\square}', name: 'por diez a la', insert: '\\times10^{#?}' }
const PI: Key = { tex: '\\pi', name: 'pi', insert: '\\pi' }
const EULER: Key = { tex: 'e', name: 'número e', insert: 'e' }
const DIVIDE: Key = { tex: '\\frac{\\square}{\\square}', name: 'fracción (dividir)', insert: '\\frac{#@}{#?}', group: 'op' }
const TIMES: Key = { tex: '\\cdot', name: 'por', insert: '\\cdot', group: 'op' }
const MINUS: Key = { tex: '-', name: 'menos', insert: '-', group: 'op' }
const PLUS: Key = { tex: '+', name: 'más', insert: '+', group: 'op' }
const OPEN: Key = { tex: '(', name: 'abrir paréntesis', insert: '(' }
const CLOSE: Key = { tex: ')', name: 'cerrar paréntesis', insert: ')' }
const SQUARE: Key = { tex: '\\square^{2}', name: 'al cuadrado', insert: '#@^{2}' }
const POWER: Key = { tex: '\\square^{\\square}', name: 'potencia', insert: '#@^{#?}' }
const ROOT: Key = { tex: '\\sqrt{\\square}', name: 'raíz cuadrada', insert: '\\sqrt{#0}' }
const CUBE_ROOT: Key = { tex: '\\sqrt[3]{\\square}', name: 'raíz cúbica', insert: '\\sqrt[3]{#0}' }
const fn = (name: string, tex = `\\${name}`): Key => ({ tex, name, insert: `${tex}\\left(#0\\right)` })

/** Las funciones, cada una junto a su inversa: seno y arcoseno, coseno y arcocoseno, tangente y arcotangente, ln y exponencial. */
export const FUNCTIONS: Key[] = [
  fn('sin'), fn('arcsin'),
  fn('cos'), fn('arccos'),
  fn('tan'), fn('arctan'),
  fn('ln'), { tex: 'e^{\\square}', name: 'exponencial', insert: 'e^{#?}' },
]

/** Con una quinta fila en la calculadora, la columna de funciones suma una pareja más. */
const MORE_FUNCTIONS: Key[] = [fn('sec'), { tex: '|\\square|', name: 'valor absoluto', insert: '\\left|#0\\right|' }]

/** Las funciones de la columna lateral: dos por fila (la función y su inversa), tantas filas como la calculadora. */
export const sideFunctions = (rows: number): Key[] => (rows > 4 ? [...FUNCTIONS, ...MORE_FUNCTIONS] : FUNCTIONS)

/** La tecla que escribe el lado izquierdo («f(x)=», «y=», «F(x)=»): crea el hábito de nombrar la función. */
export const leadKey = (lead: string): Key => ({
  tex: lead,
  name: `Empezar con ${lead.replace(/\\frac\{(\w+)\}\{(\w+)\}/, '$1/$2').replace(/\\left|\\right|\\/g, '')}`,
  insert: lead,
  command: 'lead',
})

/** Desde este ancho, las funciones caben al lado de la calculadora. */
const SIDE_FROM = 640

const variableKey = (v: string): Key => ({ tex: v === 'theta' ? '\\theta' : v, name: `variable ${v}`, insert: v === 'theta' ? '\\theta' : v })

/**
 * El bloque de la calculadora, igual en todos los teclados (4 filas × 6 columnas):
 * números en las tres primeras columnas, las cuatro operaciones en la cuarta (÷ × − +, como en una calculadora),
 * y a la derecha paréntesis, potencias, raíces y las constantes π y e.
 * `extra` es la tecla junto al 0 y el punto: la variable, el separador de valores o ×10ⁿ.
 */
const calculator = (extra: Key): Key[] => [
  digit('7'), digit('8'), digit('9'), DIVIDE, OPEN, CLOSE,
  digit('4'), digit('5'), digit('6'), TIMES, SQUARE, POWER,
  digit('1'), digit('2'), digit('3'), MINUS, ROOT, CUBE_ROOT,
  digit('0'), DOT, extra, PLUS, PI, EULER,
]

/** La fila de nombres y variables: ocupa las seis columnas, repartidas entre sus teclas (los nombres primero, más anchos). */
const namesRow = (keys: Key[]): Key[] => {
  if (!keys.length) return []
  const base = Math.floor(COLUMNS / keys.length)
  const extra = COLUMNS - base * keys.length
  return keys.map((k, i) => ({ ...k, span: base + (i < extra ? 1 : 0) }))
}

/** Las teclas según lo que pide la pregunta: variable, solo número o varios valores; si la respuesta es una función, su nombre. */
export function mathKeys(variable: string | null, several: boolean, lead?: string): Key[] {
  if (lead) return [...calculator(several ? SEPARATOR : TEN), ...namesRow([leadKey(lead), ...(variable ? [variableKey(variable)] : [])])]
  return calculator(several ? SEPARATOR : variable ? variableKey(variable) : TEN)
}

/** Las teclas de «Graficar»: la misma calculadora y la fila de nombres («f(x)=», «f(y)=») y variables de cada modo. */
export function graphKeys(vars: string[], leads: string[] = []): Key[] {
  return [...calculator(TEN), ...namesRow([...leads.map(leadKey), ...vars.map(variableKey)])]
}

/** Cuántas celdas ocupan las teclas (una tecla ancha cuenta varias). */
export const cells = (keys: Key[]) => keys.reduce((n, k) => n + (k.span ?? 1), 0)

interface Props {
  keys: Key[]
  onPress: (key: Key) => void
  /** Nombre del teclado para lectores de pantalla. */
  label?: string
  /** A la fórmula le falta su nombre: la tecla «f(x)=» se marca con el resaltador (sin avisos). */
  nudge?: boolean
}

export function Keypad({ keys, onPress, label = 'Teclado matemático: muévete con las flechas', nudge = false }: Props) {
  const id = useId()
  const [more, setMore] = useState(false)
  // Se mide el propio teclado, no la ventana: con el agente abierto o en una columna angosta hay menos sitio.
  const [wide, setWide] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= SIDE_FROM))
    watch.observe(host.current!)
    return () => watch.disconnect()
  }, [])

  const pad = useRef<HTMLDivElement>(null)
  const current = useRef<HTMLButtonElement | null>(null)
  const visible = () => [...(pad.current?.querySelectorAll('button') ?? [])].filter((b) => !b.closest('[hidden]'))
  const roam = (to: HTMLButtonElement) => {
    current.current = to
    for (const b of pad.current?.querySelectorAll('button') ?? []) b.tabIndex = b === to ? 0 : -1
  }
  useEffect(() => {
    const all = visible()
    const keep = current.current && all.includes(current.current) ? current.current : all[0]
    if (keep) roam(keep)
  })
  /** Flechas: a los lados la tecla vecina; arriba y abajo, la más cercana de la otra fila. */
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = visible()
    const i = all.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    let to: HTMLButtonElement | undefined
    if (e.key === 'ArrowLeft') to = all[i - 1]
    else if (e.key === 'ArrowRight') to = all[i + 1]
    else if (e.key === 'Home') to = all[0]
    else if (e.key === 'End') to = all[all.length - 1]
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const from = all[i].getBoundingClientRect()
      const down = e.key === 'ArrowDown'
      const others = all
        .map((b) => ({ b, r: b.getBoundingClientRect() }))
        .filter(({ r }) => (down ? r.top > from.top + 4 : r.top < from.top - 4))
        .sort((a, c) => Math.abs(a.r.top - from.top) - Math.abs(c.r.top - from.top) || Math.abs(a.r.left - from.left) - Math.abs(c.r.left - from.left))
      to = others[0]?.b
    } else return
    e.preventDefault()
    if (to) {
      roam(to)
      to.focus()
    }
  }

  const button = (k: Key) => (
    <button
      type="button"
      key={k.name}
      className={k.command !== 'lead' ? `key-math${k.group ? ` key-${k.group}` : ''}${k === DELETE ? ' key-del' : ''}` : `key-math key-lead${k.tex.replace(/\\[a-z]+|[{}]/g, '').length > 6 ? ' key-long' : ''}${nudge ? ' is-due' : ''}`}
      aria-label={k.command === 'lead' && nudge ? `${k.name} (tu fórmula aún no lo tiene)` : k.name}
      style={k.span && k.span > 1 ? { gridColumn: `span ${k.span}` } : undefined}
      // No quitar el foco (ni el cursor) del campo al tocar una tecla.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => onPress(k)}
    >
      <Tex>{k.tex}</Tex>
    </button>
  )

  // La columna de funciones tiene tantas filas como la calculadora: las dos quedan llenas y a la misma altura.
  const rows = Math.ceil(cells(keys) / COLUMNS)
  const functions = sideFunctions(rows)
  return (
    <div ref={host}>
      <div
        className={wide ? 'keypad keypad-wide' : 'keypad'}
        role="toolbar"
        aria-label={label}
        ref={pad}
        onKeyDown={move}
        onFocus={(e) => e.target instanceof HTMLButtonElement && roam(e.target)}
        style={{ ['--rows' as string]: rows, ['--fn-cols' as string]: functions.length / 2 }}
      >
        <div className="keypad-main">{keys.map(button)}</div>
        {wide ? (
          <div className="keypad-side">
            {functions.map(button)}
            <div className="keypad-edit" role="group" aria-label="Editar">
              {button(BACK)}
              {button(NEXT)}
              {button(DELETE)}
            </div>
          </div>
        ) : (
          <>
            <div className="keypad-extra">
              <button type="button" className="key-math key-wide" aria-expanded={more} aria-controls={id} aria-label={more ? 'Ocultar funciones' : 'Funciones'} onClick={() => setMore((m) => !m)}>
                {more ? 'Ocultar' : 'Funciones'}
              </button>
              {button(BACK)}
              {button(NEXT)}
              {button(DELETE)}
            </div>
            <div id={id} className="keypad-functions" hidden={!more}>
              {functions.map(button)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
