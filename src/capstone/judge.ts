/* Corrección de un reto del proyecto final: correcta, un error conocido o la pista genérica. */

const close = (a: number, b: number) => Math.abs(a - b) < 0.02

export interface Judged {
  value: number
  /** Respuestas equivocadas que se reconocen, con lo que se le dice al estudiante. */
  slips: [value: number, message: string][]
  /** Mensaje cuando no coincide con nada conocido. */
  otherwise: string
}

export function judgeChallenge(ch: Judged, value: number): { ok: boolean; message: string } {
  if (close(value, ch.value)) return { ok: true, message: '' }
  return { ok: false, message: ch.slips.find(([v]) => close(value, v))?.[1] ?? ch.otherwise }
}
