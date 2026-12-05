/* El teclado matemático: una sola distribución de calculadora de 6 × 6 en toda la app (respuestas, Graficar, Calculadora).
   Números a la izquierda, = × − + en una columna, f() y DEL arriba a la derecha; fracción, raíces y potencias a la derecha;
   π, e y las variables en la quinta fila; paréntesis, flechas, ln y la tecla ▽ que muestra u oculta las funciones.
   Las funciones van plegadas debajo (abiertas de entrada solo en el teclado fijo de Graficar · Plano).
   Lo que cambia con el contexto son los huecos: las variables, «;» y las teclas de la operación.
   Una sola parada de Tab; dentro se recorre con las flechas. */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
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
/** DEL, como en una calculadora: arriba a la derecha. */
export const DEL: Key = { tex: '\\text{DEL}', name: 'Borrar', command: 'deleteBackward', group: 'edit' }
// Números
const DOT: Key = { tex: '.', name: 'punto decimal', insert: '.' }
const SEPARATOR: Key = { tex: ';', name: 'separar valores', insert: ';' }
const TEN: Key = { tex: '\\times10^{\\square}', name: 'por diez a la', insert: '\\times10^{#?}' }
// Operaciones: = × − + en una columna (nunca «·», que se confunde con el punto decimal; la fracción divide)
// La tecla de multiplicar se rotula «*» para no confundirla con la variable x; escribe «×».
const EQUALS: Key = { tex: '=', name: 'igual', insert: '=', group: 'op' }
const TIMES: Key = { tex: '\\ast', name: 'por', insert: '\\times', group: 'op' }
const MINUS: Key = { tex: '-', name: 'menos', insert: '-', group: 'op' }
const PLUS: Key = { tex: '+', name: 'más', insert: '+', group: 'op' }
// Agrupar, fracción, valor absoluto, raíces, potencias y constantes
const OPEN: Key = { tex: '(', name: 'abrir paréntesis', insert: '(' }
const CLOSE: Key = { tex: ')', name: 'cerrar paréntesis', insert: ')' }
const FRACTION: Key = { tex: '\\frac{\\square}{\\square}', name: 'fracción', insert: '\\frac{#@}{#?}' }
const ABS: Key = { tex: '|\\square|', name: 'valor absoluto', insert: '\\left|#0\\right|' }
const ROOT: Key = { tex: '\\sqrt{\\square}', name: 'raíz cuadrada', insert: '\\sqrt{#0}' }
const NTH_ROOT: Key = { tex: '\\sqrt[\\square]{\\square}', name: 'raíz enésima', insert: '\\sqrt[#?]{#0}' }
const SQUARE: Key = { tex: '\\square^{2}', name: 'al cuadrado', insert: '#@^{2}' }
const POWER: Key = { tex: '\\square^{\\square}', name: 'potencia', insert: '#@^{#?}' }
const PI: Key = { tex: '\\pi', name: 'pi', insert: '\\pi' }
const EULER: Key = { tex: 'e', name: 'número e', insert: 'e' }
const EXP: Key = { tex: 'e^{\\square}', name: 'exponencial', insert: 'e^{#?}' }
const fn = (name: string, tex = `\\${name}`): Key => ({ tex, name, insert: `${tex}\\left(#0\\right)` })
const LN = fn('ln')
const LOG_BASE: Key = { tex: '\\log_{\\square}', name: 'logaritmo en base', insert: '\\log_{#?}\\left(#0\\right)' }
/** Relleno: lo que ocupa los huecos que el contexto deja libres (sin variables, por ejemplo). */
const FILL: Key[] = [
  { tex: '\\square^{-1}', name: 'inverso', insert: '#@^{-1}' },
  { tex: '\\infty', name: 'infinito', insert: '\\infty' },
  { tex: '\\square^{3}', name: 'al cubo', insert: '#@^{3}' },
  { tex: '\\sqrt[3]{\\square}', name: 'raíz cúbica', insert: '\\sqrt[3]{#0}' },
]

/** Las funciones plegadas, en dos filas de seis: las trigonométricas y sus recíprocas; las inversas y las hiperbólicas.
    Cada inversa queda bajo su función (sin/arcsin, cos/arccos, tan/arctan). */
export const FUNCTIONS: Key[] = [
  fn('sin'), fn('cos'), fn('tan'), fn('sec'), fn('csc'), fn('cot'),
  fn('arcsin'), fn('arccos'), fn('arctan'), fn('sinh'), fn('cosh'), fn('tanh'),
]
/** ln y log□ están en la calculadora: las plegadas son solo las de `FUNCTIONS`. */
export const FOLDED_FUNCTIONS: Key[] = FUNCTIONS

/** La tecla del nombre: siempre se ve «f()»; escribe el lado izquierdo del contexto («g(x)=», «F(x)=», «z=»).
    Crea el hábito de nombrar la función. Sin lado izquierdo en el contexto, escribe «f(□)». */
export const leadKey = (lead?: string): Key =>
  lead
    ? { tex: 'f(\\,)', name: `Empezar con ${lead.replace(/\\frac\{(\w+)\}\{(\w+)\}/, '$1/$2').replace(/\\left|\\right|\\/g, '')}`, insert: lead, command: 'lead' }
    : { tex: 'f(\\,)', name: 'función f', insert: 'f\\left(#?\\right)' }

const variableKey = (v: string): Key => ({ tex: v === 'theta' ? '\\theta' : v, name: `variable ${v}`, insert: v === 'theta' ? '\\theta' : v })

/** Teclas del bloque de calculadora (6 × 6 menos la tecla ▽, que pone el componente); después van las plegadas. */
export const MAIN_KEYS = COLUMNS * COLUMNS - 1

export interface KeyContext {
  /** Variables de lo que se escribe (x, y, θ, u…): van junto a π y e; una tercera (z) toma el sitio de log□. */
  vars?: string[]
  /** Lados izquierdos de la fila («f(x)=», «F(x)=»…): la tecla «f()» escribe el primero. */
  leads?: string[]
  /** La respuesta lleva varios valores: «;» en lugar de ×10ˣ. */
  several?: boolean
  /** Teclas propias de la operación (∫, d/dx, matriz…): van plegadas, tras las funciones; las variables, con las otras. */
  extras?: Key[]
  /** El teclado completo (fijo en el panel de Graficar): las funciones arrancan abiertas. La forma es la misma. */
  full?: boolean
}

const isVariable = (k: Key) => k.name.startsWith('variable ')

/**
 * El único teclado de la app, en orden de calculadora (6 × 6):
 *   7 8 9 = f() DEL · 4 5 6 × □/□ |□| · 1 2 3 − √□ ⁿ√□ · 0 . ×10□ + □² □□ · π e x y log□ e□ · ( ) ← → ln ▽
 * Los huecos cambian con el contexto (variables, «;»); la forma, nunca.
 */
export function smartKeys({ vars = [], leads = [], several = false, extras = [] }: KeyContext = {}): Key[] {
  const letters = [...vars.map(variableKey), ...extras.filter(isVariable)].filter((k, i, all) => all.findIndex((o) => o.name === k.name) === i)
  const slots = letters.slice(0, 2)
  for (const f of FILL) if (slots.length < 2) slots.push(f)
  // Una tercera variable (z) va a la derecha de la y, en el sitio de log□ (que baja a las funciones).
  const third = letters[2] ?? LOG_BASE
  return [
    digit('7'), digit('8'), digit('9'), EQUALS, leadKey(leads[0]), DEL,
    digit('4'), digit('5'), digit('6'), TIMES, FRACTION, ABS,
    digit('1'), digit('2'), digit('3'), MINUS, ROOT, NTH_ROOT,
    digit('0'), DOT, several ? SEPARATOR : TEN, PLUS, SQUARE, POWER,
    PI, EULER, ...slots, third, EXP,
    OPEN, CLOSE, BACK, NEXT, LN,
    // Variables de más (rara vez): después del bloque; el teclado las pliega con las funciones.
    ...letters.slice(3),
  ]
}

/** Repuestos para completar la última fila plegada (si no están ya a la vista). */
const SPARE: Key[] = [...FILL, LOG_BASE, { tex: ',', name: 'coma', insert: ',' }, SEPARATOR, TEN]

/** Teclas plegadas por fila: las seis columnas de la calculadora. */
export const FOLDED_ROW = COLUMNS

/** Lo que se pliega bajo ▽: las funciones y, después, lo que no cupo arriba (log□ desplazado por z, variables de más,
    las teclas de la operación), completado con repuestos hasta la fila llena. Si aun así la última fila queda corta,
    sus teclas se estiran (CSS): ningún teclado deja celdas vacías. */
export const foldedKeys = (keys: Key[], extras: Key[] = [], corner?: Key): Key[] => {
  const shown = new Set(keys.slice(0, MAIN_KEYS).map((k) => k.name))
  if (corner) shown.add(corner.name)
  const out: Key[] = []
  const add = (k: Key) => {
    if (!shown.has(k.name) && !out.some((o) => o.name === k.name)) out.push(k)
  }
  FOLDED_FUNCTIONS.forEach(add)
  if (!shown.has(LOG_BASE.name)) add(LOG_BASE)
  keys.slice(MAIN_KEYS).forEach(add)
  extras.forEach(add)
  for (const k of SPARE) {
    if (out.length % FOLDED_ROW === 0) break
    add(k)
  }
  return out
}

/** El teclado ancho (computador): las funciones salen del pliegue a un bloque a la derecha, y la casilla de ▽
    (fila 6, columna 6) recibe el primer repuesto que no esté a la vista. */
export const sideKeys = (keys: Key[], extras: Key[] = []): { corner: Key; functions: Key[] } => {
  const shown = new Set(keys.slice(0, MAIN_KEYS).map((k) => k.name))
  const corner = SPARE.find((k) => !shown.has(k.name)) ?? SPARE[SPARE.length - 1]
  return { corner, functions: foldedKeys(keys, extras, corner) }
}

/** Ancho desde el que el teclado pone las funciones a su derecha (con menos, «arccos» quedaría apretado). */
export const SIDE_MIN = 620

/** Las teclas de una respuesta: un número, varios valores, una expresión o una función con su nombre. */
export function mathKeys(variable: string | null, several: boolean, lead?: string): Key[] {
  return smartKeys({ vars: variable ? [variable] : [], leads: lead ? [lead] : [], several })
}

/** Las teclas de «Graficar»: las variables y el nombre de cada modo. */
export const graphKeys = (vars: string[], leads: string[] = []): Key[] => smartKeys({ vars, leads })

/** Seis columnas de calculadora y, a la derecha, las de funciones (dos con las doce; más con las teclas de la operación). */
const sideStyle = (cols: number) => ({ '--side-cols': cols, gridTemplateColumns: `minmax(0, ${COLUMNS}fr) minmax(0, ${cols}fr)` }) as CSSProperties

interface Props {
  keys: Key[]
  onPress: (key: Key) => void
  /** Nombre del teclado para lectores de pantalla. */
  label?: string
  /** A la fórmula le falta su nombre: la tecla «f()» se marca con el resaltador (sin avisos). */
  nudge?: boolean
  /** Teclas de la operación: se pliegan bajo ▽, tras las funciones. */
  extras?: Key[]
  /** Completo (Graficar · Plano): las funciones arrancan a la vista; ▽ las sigue ocultando a pedido. */
  full?: boolean
  /** Puede ponerse ancho (bajo un campo, en el computador): con sitio, las funciones van a la derecha, sin pliegue. */
  side?: boolean
}

export function Keypad({ keys, onPress, label = 'Teclado matemático: muévete con las flechas', nudge = false, extras = [], full = false, side = false }: Props) {
  const id = useId()
  // Las funciones van ocultas por defecto (ahorran alto); en el teclado completo, a la vista.
  const [more, setMore] = useState(full)
  const [wasFull, setWasFull] = useState(full)
  if (wasFull !== full) {
    setWasFull(full)
    setMore(full)
  }

  const pad = useRef<HTMLDivElement>(null)
  // Ancho: con sitio, las funciones a la derecha. Se mide el contenedor (el teclado ocupa todo su ancho).
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const el = pad.current
    if (!side || !el) return
    const check = () => setWide(el.clientWidth >= SIDE_MIN)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [side])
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
      className={k.command !== 'lead' ? `key-math${k.group ? ` key-${k.group}` : ''}${k === DEL ? ' key-del' : ''}${k === TIMES ? ' key-times' : ''}` : `key-math key-lead${nudge ? ' is-due' : ''}`}
      aria-label={k.command === 'lead' && nudge ? `${k.name} (tu fórmula aún no lo tiene)` : k.name}
      // No quitar el foco (ni el cursor) del campo al tocar una tecla.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => onPress(k)}
    >
      <Tex>{k.tex}</Tex>
    </button>
  )

  const aside = side && wide ? sideKeys(keys, extras) : null
  const functions = aside ? aside.functions : foldedKeys(keys, extras)
  return (
    <div
      className={`keypad${aside ? ' is-wide' : ''}`}
      style={aside ? sideStyle(Math.max(1, Math.ceil(functions.length / COLUMNS))) : undefined}
      role="toolbar"
      aria-label={label}
      ref={pad}
      onKeyDown={move}
      onFocus={(e) => e.target instanceof HTMLButtonElement && roam(e.target)}
    >
      <div className="keypad-main">
        {keys.slice(0, MAIN_KEYS).map(button)}
        {/* Fila 6, columna 6: muestra u oculta las funciones; en el teclado ancho (funciones a la vista), un repuesto. */}
        {aside ? button(aside.corner) : <button
          type="button"
          className="key-math key-fold"
          aria-expanded={more}
          aria-controls={id}
          aria-label={more ? 'Ocultar funciones' : 'Mostrar funciones'}
          title={more ? 'Ocultar funciones' : 'Mostrar funciones'}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setMore((m) => !m)}
        >
          {/* «fn» en letra matemática y un chevron al lado que se da vuelta al abrir: ahí hay más teclas. */}
          <span className="key-fold-face" aria-hidden="true">
            <Tex>{'\\mathit{fn}'}</Tex>
            <svg className="key-fold-chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="M2.5 4.5 6 8l3.5-3.5" />
            </svg>
          </span>
        </button>}
      </div>
      <div id={id} className="keypad-functions" hidden={!aside && !more}>
        {functions.map(button)}
      </div>
    </div>
  )
}
