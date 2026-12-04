/* El teclado matemático: una sola distribución de calculadora de seis columnas en toda la app (respuestas, Graficar, Calculadora).
   Números a la izquierda, × − + en una columna, DEL arriba; ln, log□, fracción, potencias y raíces a la derecha; π, e, |□| y eˣ abajo.
   Lo que cambia con el contexto son los huecos: los nombres («f(x)»), las variables, «;» y las teclas de la operación.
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
// Números
const DOT: Key = { tex: '.', name: 'punto decimal', insert: '.' }
const SEPARATOR: Key = { tex: ';', name: 'separar valores', insert: ';' }
const TEN: Key = { tex: '\\times10^{\\square}', name: 'por diez a la', insert: '\\times10^{#?}' }
// Operaciones: × − + (nunca «·», que se confunde con el punto decimal; la fracción divide)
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

/** Las funciones, cada una junto a su inversa (o su pareja). */
export const FUNCTIONS: Key[] = [
  fn('sin'), fn('arcsin'),
  fn('cos'), fn('arccos'),
  fn('tan'), fn('arctan'),
  fn('ln'), { tex: '\\log_{\\square}', name: 'logaritmo en base', insert: '\\log_{#?}\\left(#0\\right)' },
  fn('sec'), fn('csc'),
  // Dos parejas más para que las plegadas llenen la fila de seis columnas: la recíproca que faltaba y las hiperbólicas.
  fn('cot'), fn('tanh'),
  fn('sinh'), fn('cosh'),
]

/** La tecla que escribe el lado izquierdo: muestra «g(x)» y escribe «g(x)=». Crea el hábito de nombrar la función. */
export const leadKey = (lead: string): Key => ({
  tex: lead.replace(/=\s*$/, ''),
  name: `Empezar con ${lead.replace(/\\frac\{(\w+)\}\{(\w+)\}/, '$1/$2').replace(/\\left|\\right|\\/g, '')}`,
  insert: lead,
  command: 'lead',
})

const variableKey = (v: string): Key => ({ tex: v === 'theta' ? '\\theta' : v, name: `variable ${v}`, insert: v === 'theta' ? '\\theta' : v })

/** DEL, como en una calculadora: arriba, junto a los nombres. */
export const DEL: Key = { tex: '\\text{DEL}', name: 'Borrar', command: 'deleteBackward', group: 'edit' }
const LN = fn('ln')
const LOG_BASE = FUNCTIONS.find((k) => k.name === 'logaritmo en base')!

/** Teclas del bloque de calculadora (5 filas); después van las de la fila de Funciones. */
export const MAIN_KEYS = 30

/** Las funciones plegables: ln y log□ ya están en la calculadora. */
export const FOLDED_FUNCTIONS: Key[] = FUNCTIONS.filter((k) => k.name !== 'ln' && k !== LOG_BASE)

/** Dos celdas para un grupo (nombres o variables); si el contexto trae menos, se llenan con `fill`. */
const two = (keys: Key[], fill: Key[]): [Key[], Key[]] => {
  const cells = [...keys.slice(0, 2), ...fill].slice(0, 2)
  return [cells, keys.slice(2)]
}

export interface KeyContext {
  /** Variables de lo que se escribe (x, y, θ, u…): van junto a π y e. */
  vars?: string[]
  /** Nombres de la fila («f(x)=», «F(x)=»…): van arriba, junto a DEL. */
  leads?: string[]
  /** La respuesta lleva varios valores: «;» en lugar de ×10ˣ. */
  several?: boolean
  /** Teclas propias de la operación (∫, d/dx, matriz…): si quedan huecos arriba van ahí; las demás, en Funciones. */
  extras?: Key[]
  /** El teclado completo (fijo en el panel de Graficar): sin la tecla «Funciones», cuyas dos celdas se rellenan. */
  full?: boolean
}

/**
 * El único teclado de la app, en orden de calculadora:
 * arriba DEL y los nombres («f(x)», «F(x)»); números a la izquierda y × − + en una columna;
 * a la derecha ln y log□, fracción y potencia, cuadrado y raíz; la quinta fila con π, e, las variables, |□| y eˣ.
 * Después, la fila de Funciones con los paréntesis y las flechas. Los huecos cambian con el contexto; la forma, nunca.
 */
export function smartKeys({ vars = [], leads = [], several = false, extras = [], full = false }: KeyContext = {}): Key[] {
  const [names, moreNames] = two([...leads.map(leadKey), ...extras], FILL.slice(0, 2))
  const [letters, moreLetters] = two(vars.map(variableKey), FILL.slice(2))
  // Lo que no cabe (más de dos nombres o variables) sigue en filas completas tras la de Funciones;
  // las teclas de la operación que no cupieron van a Funciones (`foldedKeys`).
  const tail = [OPEN, CLOSE, BACK, NEXT, ...moreNames.filter((k) => k.command === 'lead'), ...moreLetters]
  const used = new Set([...names, ...letters, ...tail].map((k) => k.name))
  // La tecla «Funciones» ocupa dos celdas de la primera fila de cola; en el teclado completo no está.
  const reserved = full ? 0 : 2
  while ((tail.length - (COLUMNS - reserved)) % COLUMNS) {
    const k = FILL.find((f) => !used.has(f.name)) ?? FILL[tail.length % FILL.length]
    used.add(k.name)
    tail.push(k)
  }
  return [
    digit('7'), digit('8'), digit('9'), DEL, ...names,
    digit('4'), digit('5'), digit('6'), TIMES, LN, LOG_BASE,
    digit('1'), digit('2'), digit('3'), MINUS, FRACTION, POWER,
    digit('0'), DOT, several ? SEPARATOR : TEN, PLUS, SQUARE, ROOT,
    PI, EULER, ...letters, ABS, EXP,
    ...tail,
  ]
}

/** Repuestos para completar la última fila de funciones (si no están ya a la vista). */
const SPARE: Key[] = [...FILL, { tex: '\\infty', name: 'infinito', insert: '\\infty' }, OPEN, CLOSE]

/** Funciones plegadas por fila: seis parejas, alineadas con las seis columnas de la calculadora. */
export const FOLDED_ROW = COLUMNS * 2

/** Lo que se pliega en «Funciones»: las funciones y las teclas de la operación que no cupieron arriba,
    completado con repuestos hacia la fila llena (al menos la pareja completa; si aun así la última fila queda
    corta, sus parejas se estiran: ningún teclado deja celdas vacías). */
export const foldedKeys = (keys: Key[], extras: Key[] = []): Key[] => {
  const shown = new Set(keys.map((k) => k.name))
  const out = [...FOLDED_FUNCTIONS, ...extras.filter((k) => !shown.has(k.name))]
  for (const k of SPARE) {
    if (out.length % FOLDED_ROW === 0) break
    // Sin repuestos para llenar la fila, basta con cerrar la pareja (la fila corta se estira en CSS).
    if (out.length % 2 === 0 && SPARE.filter((s) => !shown.has(s.name) && !out.some((o) => o.name === s.name)).length < FOLDED_ROW - (out.length % FOLDED_ROW)) break
    if (!shown.has(k.name) && !out.some((o) => o.name === k.name)) out.push(k)
  }
  return out
}

/** Las teclas de una respuesta: un número, varios valores, una expresión o una función con su nombre. */
export function mathKeys(variable: string | null, several: boolean, lead?: string): Key[] {
  return smartKeys({ vars: variable ? [variable] : [], leads: lead ? [lead] : [], several })
}

/** Las teclas de «Graficar»: las variables y los nombres de cada modo. */
export const graphKeys = (vars: string[], leads: string[] = []): Key[] => smartKeys({ vars, leads })

interface Props {
  keys: Key[]
  onPress: (key: Key) => void
  /** Nombre del teclado para lectores de pantalla. */
  label?: string
  /** A la fórmula le falta su nombre: la tecla «f(x)=» se marca con el resaltador (sin avisos). */
  nudge?: boolean
  /** Teclas de la operación que no cupieron arriba: se pliegan en «Funciones», tras las funciones. */
  extras?: Key[]
  /** Completo: las funciones siempre a la vista y sin la tecla «Funciones» (las teclas vienen de `smartKeys({ full })`). */
  full?: boolean
}

export function Keypad({ keys, onPress, label = 'Teclado matemático: muévete con las flechas', nudge = false, extras = [], full = false }: Props) {
  const id = useId()
  const [open, setMore] = useState(false)
  const more = full || open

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
      className={k.command !== 'lead' ? `key-math${k.group ? ` key-${k.group}` : ''}${k === DEL ? ' key-del' : ''}` : `key-math key-lead${k.tex.replace(/\\[a-z]+|[{}]/g, '').length > 6 ? ' key-long' : ''}${nudge ? ' is-due' : ''}`}
      aria-label={k.command === 'lead' && nudge ? `${k.name} (tu fórmula aún no lo tiene)` : k.name}
      // No quitar el foco (ni el cursor) del campo al tocar una tecla.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => onPress(k)}
    >
      <Tex>{k.tex}</Tex>
    </button>
  )

  const functions = foldedKeys(keys, extras)
  return (
    <div className="keypad" role="toolbar" aria-label={label} ref={pad} onKeyDown={move} onFocus={(e) => e.target instanceof HTMLButtonElement && roam(e.target)}>
      <div className="keypad-main">{keys.slice(0, MAIN_KEYS).map(button)}</div>
      <div className="keypad-extra">
        {!full && (
          <button type="button" className="key-math key-wide" aria-expanded={more} aria-controls={id} aria-label={more ? 'Ocultar funciones' : 'Funciones'} onClick={() => setMore((m) => !m)}>
            {more ? 'Ocultar' : 'Funciones'}
          </button>
        )}
        {keys.slice(MAIN_KEYS).map(button)}
      </div>
      <div id={id} className="keypad-functions" hidden={!more}>
        {/* De a parejas (la función arriba, su inversa abajo); las parejas que no caben bajan de renglón. */}
        {Array.from({ length: Math.ceil(functions.length / 2) }, (_, i) => (
          <div key={functions[2 * i].name} className="keypad-pair">
            {functions.slice(2 * i, 2 * i + 2).map(button)}
          </div>
        ))}
      </div>
    </div>
  )
}
