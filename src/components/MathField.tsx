import { useEffect, useImperativeHandle, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { MathfieldElement } from 'mathlive'
import { leadOf, stripLead } from '../engine/latex'
import { useLeadPref } from '../prefs'
import { Icon } from './Icon'
import { Keypad, graphKeys, mathKeys } from './Keypad'
import type { Key } from './Keypad'
import { Tex } from './Tex'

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
  /** El lado izquierdo de la respuesta («F(x)=», «y=»): el campo nace con él escrito (si la preferencia está encendida). */
  lead?: string
  /** Los lados izquierdos que ofrece el teclado de «Graficar» (por defecto, `lead`). */
  leads?: string[]
}

/** Solo el lado izquierdo, sin fórmula, cuenta como campo vacío (no como respuesta). */
const emit = (onChange: (latex: string) => void, latex: string) => onChange(stripLead(latex) ? latex : '')

export function MathField({ label, value, onChange, variable = 'x', several = false, disabled = false, onEnter, describedBy, invalid, feedback, keypad = true, vars, fieldRef, onFocus, lead, leads }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const field = useRef<MathfieldElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const leadPref = useLeadPref()
  // Lo que se ve en un campo vacío: su lado izquierdo, para crear el hábito de escribirlo.
  const prefill = lead && leadPref ? lead : ''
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
    mf.addEventListener('input', () => emit(handlers.current.onChange, mf.getValue('latex')))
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
    if (!mf) return
    const now = mf.getValue('latex')
    // Vacío por fuera: se deja lo que haya si es solo un lado izquierdo; si no, se escribe el de esta respuesta.
    const want = value || (now && !stripLead(now) ? now : prefill)
    if (now !== want) mf.setValue(want, { silenceNotifications: true })
  }, [value, prefill])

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
    if (k.command === 'lead') {
      // El lado izquierdo va siempre al principio y sustituye al que hubiera.
      mf.setValue(k.insert! + stripLead(mf.getValue('latex')), { silenceNotifications: true })
      mf.executeCommand('moveToMathfieldEnd')
    } else if (k.command) mf.executeCommand(k.command)
    else mf.insert(k.insert!, { focus: true, feedback: false })
    emit(handlers.current.onChange, mf.getValue('latex'))
    mf.focus()
  }

  // Se acepta sin él, pero se recuerda: así se fija el hábito sin bloquear a nadie.
  const forgot = !!lead && leadPref && !!value.trim() && !leadOf(value)

  useImperativeHandle(fieldRef, () => ({ press, focus: () => field.current?.focus() }))

  return (
    <div ref={root} className={`mathfield${invalid ? ' invalid' : ''}`}>
      <div ref={host} />
      {forgot && (
        <p className="mf-lead-hint">
          <Icon name="pencil" size={16} />
          <span>
            Recuerda empezar con <Tex>{lead!}</Tex>
          </span>
        </p>
      )}
      <div ref={answer} className="mf-feedback" role="status">
        {feedback}
      </div>
      {!disabled && keypad && <Keypad keys={vars ? graphKeys(vars, leads ?? (lead ? [lead] : [])) : mathKeys(variable, several, lead)} onPress={press} />}
    </div>
  )
}
