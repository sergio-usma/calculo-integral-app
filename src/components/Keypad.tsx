/* El teclado matemático: la misma calculadora de seis columnas para las respuestas y para «Graficar».
   Se ordena como la Casio: números a la izquierda, una columna de operaciones (÷ × − +), agrupar, potencias, raíces
   y constantes a la derecha; una fila de contexto (nombres, variables, |□|, eˣ…) según lo que se escribe;
   las funciones en parejas y la edición (flechas y Borrar) en su propio grupo.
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
  /** Las cuatro operaciones llevan un tinte, como en una calculadora; la edición, el suyo. */
  group?: 'op' | 'edit'
}

/** Columnas de la calculadora. Toda fila va llena: ningún teclado deja huecos. */
export const COLUMNS = 6

const digit = (d: string): Key => ({ tex: d, name: d, insert: d })
export const BACK: Key = { tex: '\\leftarrow', name: 'Mover el cursor a la izquierda', command: 'moveToPreviousChar', group: 'edit' }
export const NEXT: Key = { tex: '\\rightarrow', name: 'Mover el cursor a la derecha', command: 'moveToNextChar', group: 'edit' }
export const DELETE: Key = { tex: '\\text{Borrar}', name: 'Borrar', command: 'deleteBackward', group: 'edit' }
// Números
const DOT: Key = { tex: '.', name: 'punto decimal', insert: '.' }
const SEPARATOR: Key = { tex: ';', name: 'separar valores', insert: ';' }
const TEN: Key = { tex: '\\times10^{\\square}', name: 'por diez a la', insert: '\\times10^{#?}' }
// Operaciones: como en la Casio, ÷ y × (nunca «·», que se confunde con el punto decimal)
const DIVIDE: Key = { tex: '\\div', name: 'dividido entre', insert: '\\div', group: 'op' }
const TIMES: Key = { tex: '\\times', name: 'por', insert: '\\times', group: 'op' }
const MINUS: Key = { tex: '-', name: 'menos', insert: '-', group: 'op' }
const PLUS: Key = { tex: '+', name: 'más', insert: '+', group: 'op' }
// Agrupar, fracción, potencias, raíces y constantes
const OPEN: Key = { tex: '(', name: 'abrir paréntesis', insert: '(' }
const CLOSE: Key = { tex: ')', name: 'cerrar paréntesis', insert: ')' }
const FRACTION: Key = { tex: '\\frac{\\square}{\\square}', name: 'fracción', insert: '\\frac{#@}{#?}' }
const POWER: Key = { tex: '\\square^{\\square}', name: 'potencia', insert: '#@^{#?}' }
const SQUARE: Key = { tex: '\\square^{2}', name: 'al cuadrado', insert: '#@^{2}' }
const ROOT: Key = { tex: '\\sqrt{\\square}', name: 'raíz cuadrada', insert: '\\sqrt{#0}' }
const PI: Key = { tex: '\\pi', name: 'pi', insert: '\\pi' }
const EULER: Key = { tex: 'e', name: 'número e', insert: 'e' }
// Fila de contexto: siempre |□| y eˣ, y después el relleno
const ABS: Key = { tex: '|\\square|', name: 'valor absoluto', insert: '\\left|#0\\right|' }
const EXP: Key = { tex: 'e^{\\square}', name: 'exponencial', insert: 'e^{#?}' }
const FILL: Key[] = [
  { tex: '\\sqrt[\\square]{\\square}', name: 'raíz enésima', insert: '\\sqrt[#?]{#0}' },
  { tex: '\\square^{-1}', name: 'inverso', insert: '#@^{-1}' },
  { tex: '\\square^{3}', name: 'al cubo', insert: '#@^{3}' },
  { tex: '\\sqrt[3]{\\square}', name: 'raíz cúbica', insert: '\\sqrt[3]{#0}' },
]
const fn = (name: string, tex = `\\${name}`): Key => ({ tex, name, insert: `${tex}\\left(#0\\right)` })

/** Las funciones, cada una junto a su inversa (o su pareja): una pareja por fila de la calculadora. */
export const FUNCTIONS: Key[] = [
  fn('sin'), fn('arcsin'),
  fn('cos'), fn('arccos'),
  fn('tan'), fn('arctan'),
  fn('ln'), { tex: '\\log_{\\square}', name: 'logaritmo en base', insert: '\\log_{#?}\\left(#0\\right)' },
  fn('sec'), fn('csc'),
]

/** Si el contexto pide una sexta fila, la columna de funciones suma otra pareja. */
const MORE_FUNCTIONS: Key[] = [fn('cot'), fn('sinh')]

/** Las funciones de la columna lateral: dos por fila, tantas filas como la calculadora. */
export const sideFunctions = (rows: number): Key[] => (rows > 5 ? [...FUNCTIONS, ...MORE_FUNCTIONS] : FUNCTIONS)

/** La tecla que escribe el lado izquierdo: muestra «g(x)» y escribe «g(x)=». Crea el hábito de nombrar la función. */
export const leadKey = (lead: string): Key => ({
  tex: lead.replace(/=\s*$/, ''),
  name: `Empezar con ${lead.replace(/\\frac\{(\w+)\}\{(\w+)\}/, '$1/$2').replace(/\\left|\\right|\\/g, '')}`,
  insert: lead,
  command: 'lead',
})

/** Desde este ancho, las funciones caben al lado de la calculadora. */
const SIDE_FROM = 640

const variableKey = (v: string): Key => ({ tex: v === 'theta' ? '\\theta' : v, name: `variable ${v}`, insert: v === 'theta' ? '\\theta' : v })

/**
 * El bloque de la calculadora, igual en todos los teclados (4 filas × 6 columnas), ordenado como en la Casio:
 * números en las tres primeras columnas, las cuatro operaciones en la cuarta (÷ × − +),
 * y a la derecha paréntesis, fracción y potencia, cuadrado y raíz, y las constantes π y e.
 * `star` es la tecla junto al 0 y el punto: «;» para varios valores o ×10ˣ.
 */
const calculator = (star: Key): Key[] => [
  digit('7'), digit('8'), digit('9'), DIVIDE, OPEN, CLOSE,
  digit('4'), digit('5'), digit('6'), TIMES, FRACTION, POWER,
  digit('1'), digit('2'), digit('3'), MINUS, SQUARE, ROOT,
  digit('0'), DOT, star, PLUS, PI, EULER,
]

/**
 * La fila de contexto, agrupada de izquierda a derecha: nombres de función, variables, |□| y eˣ (siempre a la vista),
 * y relleno hasta completar las seis columnas. Si no cabe, sigue en una sexta fila.
 */
const contextRow = (names: Key[], vars: Key[]): Key[] => {
  const row = [...names, ...vars, ABS, EXP]
  for (let i = 0; row.length % COLUMNS; i++) row.push(FILL[i % FILL.length])
  return row
}

/** Las teclas según lo que pide la pregunta: un número, varios valores, una expresión o una función con su nombre. */
export function mathKeys(variable: string | null, several: boolean, lead?: string): Key[] {
  return [...calculator(several ? SEPARATOR : TEN), ...contextRow(lead ? [leadKey(lead)] : [], variable ? [variableKey(variable)] : [])]
}

// ------------------------------------------------------------------ el teclado de «Graficar»

/** DEL, como en una calculadora: arriba, junto a las flechas. */
const DEL: Key = { tex: '\\text{DEL}', name: 'Borrar', command: 'deleteBackward', group: 'edit' }
const LN = fn('ln')
const LOG_BASE = FUNCTIONS.find((k) => k.name === 'logaritmo en base')!

/** Teclas de la calculadora de «Graficar» (5 filas); después van las de la fila de Funciones. */
export const GRAPH_MAIN = 30

/** Las funciones plegables de «Graficar»: ln y log□ ya están en la calculadora. */
export const GRAPH_FUNCTIONS: Key[] = FUNCTIONS.filter((k) => k.name !== 'ln' && k !== LOG_BASE)

/** Dos celdas para un grupo (nombres o variables); si el modo trae uno solo, la otra se llena con `fill`. */
const two = (keys: Key[], fill: Key[]): [Key[], Key[]] => {
  const cells = [...keys.slice(0, 2), ...fill].slice(0, 2)
  return [cells, keys.slice(2)]
}

/**
 * Las teclas de «Graficar», en su propio orden de calculadora:
 * arriba DEL y los nombres de la fila activa («f(x)», «f(y)»); números a la izquierda, × − + en una columna;
 * a la derecha ln y log□, fracción y potencia, cuadrado y raíz; la quinta fila con π, e, las variables del modo, |□| y eˣ.
 * Después, la fila de Funciones con los paréntesis y las flechas.
 */
export function graphKeys(vars: string[], leads: string[] = []): Key[] {
  const [names, moreNames] = two(leads.map(leadKey), FILL.slice(0, 2))
  const [letters, moreLetters] = two(vars.map(variableKey), FILL.slice(2))
  // Lo que no cabe (más de dos nombres o variables) sigue en filas completas tras la de Funciones.
  const tail = [OPEN, CLOSE, BACK, NEXT, ...moreNames, ...moreLetters]
  for (let i = 0; (tail.length - (COLUMNS - 2)) % COLUMNS; i++) tail.push(FILL[i % FILL.length])
  return [
    digit('7'), digit('8'), digit('9'), DEL, ...names,
    digit('4'), digit('5'), digit('6'), TIMES, LN, LOG_BASE,
    digit('1'), digit('2'), digit('3'), MINUS, FRACTION, POWER,
    digit('0'), DOT, TEN, PLUS, SQUARE, ROOT,
    PI, EULER, ...letters, ABS, EXP,
    ...tail,
  ]
}

interface Props {
  keys: Key[]
  onPress: (key: Key) => void
  /** Nombre del teclado para lectores de pantalla. */
  label?: string
  /** A la fórmula le falta su nombre: la tecla «f(x)=» se marca con el resaltador (sin avisos). */
  nudge?: boolean
  /** El teclado de «Graficar» (`graphKeys`): siempre su propia distribución, sin columna lateral. */
  graph?: boolean
}

export function Keypad({ keys, onPress, label = 'Teclado matemático: muévete con las flechas', nudge = false, graph = false }: Props) {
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
      className={k.command !== 'lead' ? `key-math${k.group ? ` key-${k.group}` : ''}${k === DELETE || k === DEL ? ' key-del' : ''}` : `key-math key-lead${k.tex.replace(/\\[a-z]+|[{}]/g, '').length > 6 ? ' key-long' : ''}${nudge ? ' is-due' : ''}`}
      aria-label={k.command === 'lead' && nudge ? `${k.name} (tu fórmula aún no lo tiene)` : k.name}
      // No quitar el foco (ni el cursor) del campo al tocar una tecla.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => onPress(k)}
    >
      <Tex>{k.tex}</Tex>
    </button>
  )

  // La columna de funciones tiene tantas filas como la calculadora: las dos quedan llenas y a la misma altura.
  const rows = Math.ceil(keys.length / COLUMNS)
  const functions = graph ? GRAPH_FUNCTIONS : sideFunctions(rows)
  const sideways = wide && !graph
  const toggle = (
    <button type="button" className="key-math key-wide" aria-expanded={more} aria-controls={id} aria-label={more ? 'Ocultar funciones' : 'Funciones'} onClick={() => setMore((m) => !m)}>
      {more ? 'Ocultar' : 'Funciones'}
    </button>
  )
  return (
    <div ref={host}>
      <div
        className={sideways ? 'keypad keypad-wide' : 'keypad'}
        role="toolbar"
        aria-label={label}
        ref={pad}
        onKeyDown={move}
        onFocus={(e) => e.target instanceof HTMLButtonElement && roam(e.target)}
        style={{ ['--rows' as string]: rows, ['--fn-cols' as string]: functions.length / 2 }}
      >
        <div className="keypad-main">{(graph ? keys.slice(0, GRAPH_MAIN) : keys).map(button)}</div>
        {graph ? (
          <>
            <div className="keypad-extra">
              {toggle}
              {keys.slice(GRAPH_MAIN).map(button)}
            </div>
            <div id={id} className="keypad-functions" hidden={!more}>
              {functions.map(button)}
            </div>
          </>
        ) : sideways ? (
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
              {toggle}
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
