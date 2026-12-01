import { useEffect, useImperativeHandle, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { MathfieldElement } from 'mathlive'
import { Keypad, graphKeys, mathKeys } from './Keypad'
import type { Key } from './Keypad'

// Las fuentes son las de KaTeX, que ya van dentro de la app; sin sonidos ni descargas.
MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

/** Lo que otra pantalla puede pedirle a un campo: pulsar una tecla de un teclado compartido. */
export interface MathFieldHandle {
  press: (key: Key) => void
  focus: () => void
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
  /** Sin teclado propio: lo pone quien lo usa (varias filas comparten uno). */
  keypad?: boolean
  /** Letras que ofrece el teclado de «Graficar» (x, y, z, t…); si se da, el teclado es el de gráficas. */
  vars?: string[]
  /** Para pulsar teclas desde fuera. */
  fieldRef?: Ref<MathFieldHandle>
  onFocus?: () => void
}

export function MathField({ label, value, onChange, variable = 'x', several = false, disabled = false, onEnter, describedBy, invalid, feedback, keypad = true, vars, fieldRef, onFocus }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const field = useRef<MathfieldElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  // Los oyentes del campo se crean una vez; aquí siempre encuentran la versión actual.
  const handlers = useRef({ onChange, onEnter, onFocus })
  useEffect(() => {
    handlers.current = { onChange, onEnter, onFocus }
  })

  useEffect(() => {
    const mf = new MathfieldElement()
    field.current = mf
    // El teclado es el de abajo, no el flotante de la librería.
    mf.mathVirtualKeyboardPolicy = 'manual'
    mf.addEventListener('input', () => handlers.current.onChange(mf.getValue('latex')))
    mf.addEventListener('focusin', () => handlers.current.onFocus?.())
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

  useImperativeHandle(fieldRef, () => ({ press, focus: () => field.current?.focus() }))

  return (
    <div ref={root} className={`mathfield${invalid ? ' invalid' : ''}`}>
      <div ref={host} />
      <div ref={answer} className="mf-feedback" role="status">
        {feedback}
      </div>
      {!disabled && keypad && <Keypad keys={vars ? graphKeys(vars) : mathKeys(variable, several)} onPress={press} />}
    </div>
  )
}
