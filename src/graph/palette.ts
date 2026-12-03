import type { Palette } from '../solid/scene'

/** Los colores del 3D salen de las variables CSS, para que cambien con el tema elegido. */
export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    bg: v('--panel'), ink: v('--ink'), axis: v('--red'), curva: v('--fb-curva'), arriba: v('--fb-arriba'), lado: v('--fb-lado'),
    cara: v('--fb-cara'), uno: v('--fb-uno'), element: v('--fb-element'), radius: v('--fb-radius'),
  }
}
