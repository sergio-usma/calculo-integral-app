import { useEffect, useId, useImperativeHandle, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { MathfieldElement } from 'mathlive'
import { nestIntegral } from '../calc/ops'
import { leadOf, stripLead } from '../engine/latex'
import { useLeadPref } from '../prefs'
import { Keypad, smartKeys } from './Keypad'
import type { Key } from './Keypad'
import { useKeypad } from './keypad/KeypadProvider'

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
  /** Sin teclado: el campo se escribe solo con el del computador. */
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
  /** Teclas propias de la operación (∫, d/dx, lim, matriz…): arriba si hay hueco y el resto en Funciones. */
  extras?: Key[]
  /** La letra se achica (hasta 20 px) para que la fórmula entera quepa a lo ancho. Activo por defecto. */
  fit?: boolean
  /** Si el teclado tiene sitio fijo en el panel y nadie lo tiene, este campo lo toma sin pedir el foco. */
  standby?: boolean
}

/** Solo el lado izquierdo, sin fórmula, cuenta como campo vacío (no como respuesta). */
const emit = (onChange: (latex: string) => void, latex: string) => onChange(stripLead(latex) ? latex : '')

export function MathField({ label, value, onChange, variable = 'x', several = false, disabled = false, onEnter, describedBy, invalid, feedback, keypad = true, vars, fieldRef, onFocus, lead, leads, extras, fit = true, standby = false }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const field = useRef<MathfieldElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const leadPref = useLeadPref()
  const kp = useKeypad()
  const owner = useId()
  const slot = useRef<HTMLDivElement>(null)
  // Lo que se ve en un campo vacío: su lado izquierdo, para crear el hábito de escribirlo.
  const prefill = lead && leadPref ? lead : ''
  // Los oyentes del campo se crean una vez; aquí siempre encuentran la versión actual.
  const handlers = useRef({ onChange, onEnter, onFocus, open: () => {}, leave: (_to: Node | null) => {}, fit: () => {} })
  useEffect(() => {
    handlers.current = { ...handlers.current, onChange, onEnter, onFocus }
  })

  useEffect(() => {
    const mf = new MathfieldElement()
    field.current = mf
    // El teclado es el de abajo, no el flotante de la librería.
    mf.mathVirtualKeyboardPolicy = 'manual'
    // Enter no edita: MathLive avisa un `input` «insertLineBreak» después de comprobar, y tratarlo como cambio
    // borraba al instante el veredicto recién mostrado.
    mf.addEventListener('input', (e) => {
      if ((e as InputEvent).inputType === 'insertLineBreak') return
      emit(handlers.current.onChange, mf.getValue('latex'))
      requestAnimationFrame(() => handlers.current.fit())
    })
    mf.addEventListener('focusin', () => {
      handlers.current.onFocus?.()
      handlers.current.open()
    })
    mf.addEventListener('focusout', (e) => handlers.current.leave(e.relatedTarget as Node | null))
    // El teclado del sistema no sale: se escribe con el de la app (el físico sigue funcionando).
    mf.setAttribute('inputmode', 'none')
    mf.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      handlers.current.onEnter?.()
    })
    host.current!.appendChild(mf)
    // Estas opciones solo existen una vez montado el campo.
    mf.smartFence = true
    mf.menuItems = []
    // Escape solo cierra el teclado de la app. En MathLive, además, pasaba el campo al modo LaTeX crudo, y el Enter
    // siguiente confirmaba ese comando oculto en vez de comprobar la respuesta.
    mf.keybindings = mf.keybindings.filter((k) => !(k.key === '[Escape]' && k.ifMode !== 'latex'))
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
    requestAnimationFrame(() => handlers.current.fit())
  }, [value, prefill])

  // La letra justa para que la fórmula quepa: el ancho del contenido en em (no cambia con la letra) contra el
  // ancho del campo, entre 20 px y el tope de la pantalla (--mf-max). Excepción pedida por el usuario (2026-12-05):
  // en los campos de escritura los exponentes bajan a ~14 px, para que una fórmula larga no se salga a lo ancho.
  handlers.current.fit = () => {
    const mf = field.current
    const box = root.current
    if (!fit || !mf || !box) return
    const latex = mf.shadowRoot?.querySelector<HTMLElement>('.ML__latex')
    if (!latex) return
    const now = parseFloat(getComputedStyle(mf).fontSize) || 36
    const em = latex.getBoundingClientRect().width / now
    const max = parseFloat(getComputedStyle(box).getPropertyValue('--mf-max')) || 36
    // El ancho lo da la pantalla del campo (no el math-field, que crece con lo escrito).
    const host = box.querySelector<HTMLElement>('.mf-host')!
    const pad = getComputedStyle(host)
    const room = host.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight) - 8
    const size = em > 0 ? Math.max(20, Math.min(max, Math.floor(room / em))) : max
    box.style.setProperty('--mf-size', `${size}px`)
  }
  useEffect(() => {
    if (!fit || !host.current) return
    // Se observa la pantalla (en Graficar el envoltorio es `display: contents` y no tiene caja propia).
    const watch = new ResizeObserver(() => handlers.current.fit())
    watch.observe(host.current)
    return () => watch.disconnect()
  }, [fit])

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
    else mf.insert(nestIntegral(mf.getValue(0, mf.position, 'latex'), k.insert!), { focus: true, feedback: false })
    emit(handlers.current.onChange, mf.getValue('latex'))
    mf.focus()
  }

  // Se acepta sin él; la tecla del nombre queda marcada con el resaltador, sin interrumpir con un aviso.
  const forgot = !!lead && leadPref && !!value.trim() && !leadOf(value)
  const home = kp?.home ?? null
  // En el sitio fijo del panel el teclado va completo: las funciones arrancan a la vista (▽ las oculta).
  const keys = smartKeys({ vars: vars ?? (variable ? [variable] : []), leads: leads ?? (lead ? [lead] : []), several, extras, full: !!home })
  const withPad = !disabled && keypad

  // Pedir el teclado compartido (o, sin proveedor, dibujar uno propio como antes).
  // En computador, «Graficar» le da al teclado un sitio fijo al pie del panel: ahí se abre y ahí se queda.
  const request = () => ({ owner, keys, extras, nudge: forgot, press, field: root.current!, slot: home ?? slot.current, pinned: !!home, full: !!home, focus: () => field.current?.focus(), label: `Teclado para ${label}: muévete con las flechas` })
  handlers.current.open = () => {
    if (kp && withPad && root.current) kp.attach(request())
  }
  handlers.current.leave = (to) => {
    if (!kp) return
    if (to instanceof Element && (to.closest('.keypad-dock') || root.current?.contains(to))) return
    kp.detach(owner)
  }
  // Si el campo ya tiene el teclado, sus teclas siguen al día (otro nombre, la marca de «falta f(x)=»).
  const mine = kp?.active?.owner === owner
  const keyKey = keys.map((k) => k.name).join('|')
  useEffect(() => {
    if (mine && withPad) kp!.attach(request())
    if (mine && !withPad) kp!.detach(owner)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, withPad, keyKey, forgot, label, home])
  // Con sitio fijo y nadie escribiendo, el campo de guardia (la primera función) se queda con el teclado.
  const idle = !!kp && !kp.active
  useEffect(() => {
    if (home && standby && withPad && idle && root.current) kp!.attach(request())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home, standby, withPad, idle])
  // Al desmontarse, se lleva su teclado (aunque sea el fijo).
  const release = kp?.release
  useEffect(() => () => release?.(owner), [release, owner])

  useImperativeHandle(fieldRef, () => ({ press, focus: () => field.current?.focus() }))

  return (
    <div ref={root} className={`mathfield${invalid ? ' invalid' : ''}${mine ? ' has-keypad' : ''}`}>
      <div className="mf-screen">
        <div ref={host} className="mf-host" />
        <div ref={answer} className="mf-feedback" role="status">
          {feedback}
        </div>
      </div>
      <div ref={slot} className="keypad-slot" />
      {!kp && withPad && <Keypad keys={keys} extras={extras} onPress={press} nudge={forgot} />}
    </div>
  )
}
