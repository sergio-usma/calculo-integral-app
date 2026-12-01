import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { MathfieldElement } from 'mathlive'
import { Tex } from './Tex'

// Las fuentes son las de KaTeX, que ya van dentro de la app; sin sonidos ni descargas.
MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

interface Key {
  /** Lo que se ve en la tecla (LaTeX). */
  tex: string
  /** Nombre para lectores de pantalla. */
  name: string
  /** LaTeX que inserta; #@ es lo anterior, #0 lo seleccionado, #? un hueco. */
  insert?: string
  command?: 'deleteBackward' | 'moveToPreviousChar' | 'moveToNextChar'
}

const digit = (d: string): Key => ({ tex: d, name: d, insert: d })
const BACK: Key = { tex: '\\leftarrow', name: 'Mover el cursor a la izquierda', command: 'moveToPreviousChar' }
const NEXT: Key = { tex: '\\rightarrow', name: 'Mover el cursor a la derecha', command: 'moveToNextChar' }
const DELETE: Key = { tex: '\\text{Borrar}', name: 'Borrar', command: 'deleteBackward' }
const PI: Key = { tex: '\\pi', name: 'pi', insert: '\\pi' }
const PLUS: Key = { tex: '+', name: 'más', insert: '+' }
const MINUS: Key = { tex: '-', name: 'menos', insert: '-' }
const TIMES: Key = { tex: '\\cdot', name: 'por', insert: '\\cdot' }
const FRACTION: Key = { tex: '\\frac{\\square}{\\square}', name: 'fracción', insert: '\\frac{#@}{#?}' }
const SQUARE: Key = { tex: '\\square^{2}', name: 'al cuadrado', insert: '#@^{2}' }
const POWER: Key = { tex: '\\square^{\\square}', name: 'potencia', insert: '#@^{#?}' }
const ROOT: Key = { tex: '\\sqrt{\\square}', name: 'raíz cuadrada', insert: '\\sqrt{#0}' }
const OPEN: Key = { tex: '(', name: 'abrir paréntesis', insert: '(' }
const CLOSE: Key = { tex: ')', name: 'cerrar paréntesis', insert: ')' }
const fn = (name: string, tex = `\\${name}`): Key => ({ tex, name, insert: `${tex}\\left(#0\\right)` })

const FUNCTIONS: Key[] = [
  fn('sin'),
  fn('cos'),
  fn('tan'),
  fn('ln'),
  { tex: 'e^{\\square}', name: 'exponencial', insert: 'e^{#?}' },
  { tex: '|\\square|', name: 'valor absoluto', insert: '\\left|#0\\right|' },
  fn('arcsin'),
  fn('arctan'),
]

/** Desde este ancho del campo, las funciones caben al lado de la calculadora. */
const SIDE_FROM = 640

/** Las teclas según lo que pide la pregunta: variable, solo número o varios valores. */
function keys(variable: string | null, several: boolean): Key[] {
  const letter: Key = variable
    ? { tex: variable === 'theta' ? '\\theta' : variable, name: `variable ${variable}`, insert: variable === 'theta' ? '\\theta' : variable }
    : { tex: 'e', name: 'número e', insert: 'e' }
  const separator: Key = several ? { tex: ';', name: 'separar valores', insert: ';' } : { tex: '.', name: 'punto decimal', insert: '.' }
  // Seis columnas: se lee como una calculadora.
  return [
    digit('7'), digit('8'), digit('9'), FRACTION, letter, POWER,
    digit('4'), digit('5'), digit('6'), TIMES, OPEN, CLOSE,
    digit('1'), digit('2'), digit('3'), MINUS, SQUARE, ROOT,
    digit('0'), separator, PI, PLUS, BACK, NEXT,
  ]
}

interface Props {
  label: string
  value: string
  onChange: (latex: string) => void
  /** Variable de la respuesta; null si se pide un número. */
  variable?: string | null
  /** Varios valores separados por punto y coma. */
  several?: boolean
  disabled?: boolean
  onEnter?: () => void
  describedBy?: string
  invalid?: boolean
  /** La corrección: va entre el campo y el teclado, donde se ve. */
  feedback?: ReactNode
}

export function MathField({ label, value, onChange, variable = 'x', several = false, disabled = false, onEnter, describedBy, invalid, feedback }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const field = useRef<MathfieldElement | null>(null)
  const [more, setMore] = useState(false)
  // Se mide el propio campo, no la ventana: con el agente abierto o en una columna angosta hay menos sitio.
  const [wide, setWide] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= SIDE_FROM))
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])
  const id = useId()
  // Los oyentes del campo se crean una vez; aquí siempre encuentran la versión actual.
  const handlers = useRef({ onChange, onEnter })
  useEffect(() => {
    handlers.current = { onChange, onEnter }
  })

  useEffect(() => {
    const mf = new MathfieldElement()
    field.current = mf
    // El teclado es el de abajo, no el flotante de la librería.
    mf.mathVirtualKeyboardPolicy = 'manual'
    mf.addEventListener('input', () => handlers.current.onChange(mf.getValue('latex')))
    mf.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      handlers.current.onEnter?.()
    })
    host.current!.appendChild(mf)
    // Estas opciones solo existen una vez montado el campo.
    mf.smartFence = true
    mf.menuItems = []
    mf.inlineShortcuts = { ...mf.inlineShortcuts, sen: '\\sin', raiz: '\\sqrt{#?}' }
    return () => {
      mf.remove()
      field.current = null
    }
  }, [])

  useEffect(() => {
    const mf = field.current
    if (mf && mf.getValue('latex') !== value) mf.setValue(value, { silenceNotifications: true })
  }, [value])

  useEffect(() => {
    const mf = field.current
    if (!mf) return
    mf.readOnly = disabled
    mf.setAttribute('aria-label', label)
    if (describedBy) mf.setAttribute('aria-describedby', describedBy)
    mf.setAttribute('aria-invalid', String(!!invalid))
  }, [disabled, label, describedBy, invalid])

  const pad = useRef<HTMLDivElement>(null)
  const current = useRef<HTMLButtonElement | null>(null)
  const visible = () => [...(pad.current?.querySelectorAll('button') ?? [])].filter((b) => !b.closest('[hidden]'))
  const roam = (to: HTMLButtonElement) => {
    current.current = to
    for (const b of pad.current?.querySelectorAll('button') ?? []) b.tabIndex = b === to ? 0 : -1
  }
  useEffect(() => {
    const keys = visible()
    const keep = current.current && keys.includes(current.current) ? current.current : keys[0]
    if (keep) roam(keep)
  })
  /** Flechas: a los lados la tecla vecina; arriba y abajo, la más cercana de la otra fila. */
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = visible()
    const i = keys.indexOf(document.activeElement as HTMLButtonElement)
    if (i < 0) return
    let to: HTMLButtonElement | undefined
    if (e.key === 'ArrowLeft') to = keys[i - 1]
    else if (e.key === 'ArrowRight') to = keys[i + 1]
    else if (e.key === 'Home') to = keys[0]
    else if (e.key === 'End') to = keys[keys.length - 1]
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const from = keys[i].getBoundingClientRect()
      const down = e.key === 'ArrowDown'
      const others = keys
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

  const answer = useRef<HTMLDivElement>(null)
  const shown = useRef('')
  // Una corrección nueva se trae a la vista (en celular podía quedar bajo las barras).
  useEffect(() => {
    const text = answer.current?.textContent ?? ''
    if (text && text !== shown.current) answer.current!.scrollIntoView({ block: 'nearest' })
    shown.current = text
  })

  const press = (k: Key) => {
    const mf = field.current
    if (!mf || disabled) return
    if (k.command) mf.executeCommand(k.command)
    else mf.insert(k.insert!, { focus: true, feedback: false })
    handlers.current.onChange(mf.getValue('latex'))
    mf.focus()
  }

  const button = (k: Key) => (
    <button
      type="button"
      key={k.name}
      className="key-math"
      aria-label={k.name}
      // No quitar el foco (ni el cursor) del campo al tocar una tecla.
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => press(k)}
    >
      <Tex>{k.tex}</Tex>
    </button>
  )

  return (
    <div ref={root} className={`mathfield${invalid ? ' invalid' : ''}`}>
      <div ref={host} />
      <div ref={answer} className="mf-feedback" role="status">
        {feedback}
      </div>
      {!disabled && (
        <div className={wide ? 'keypad keypad-wide' : 'keypad'} role="toolbar" aria-label="Teclado matemático: muévete con las flechas" ref={pad} onKeyDown={move} onFocus={(e) => e.target instanceof HTMLButtonElement && roam(e.target)}>
          <div className="keypad-main">{keys(variable, several).map(button)}</div>
          {wide ? (
            <div className="keypad-side">
              {FUNCTIONS.map(button)}
              {button(DELETE)}
            </div>
          ) : (
            <>
              <div className="keypad-extra">
                <button type="button" className="key-math key-wide" aria-expanded={more} aria-controls={id} onClick={() => setMore((m) => !m)}>
                  {more ? 'Ocultar funciones' : 'Funciones'}
                </button>
                {button(DELETE)}
              </div>
              <div id={id} className="keypad-functions" hidden={!more}>
                {FUNCTIONS.map(button)}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
