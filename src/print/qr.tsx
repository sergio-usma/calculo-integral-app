/* Código QR en SVG: con el celular se abre en la app el mismo ejercicio, paso a paso. */
import qrcode from 'qrcode-generator'

/** Base fija de las direcciones: el libro impreso apunta a la app publicada, no a donde se compuso. */
let fixedBase: string | null = null
export const setAppBase = (base: string | null) => {
  fixedBase = base
}

/** Dirección completa de una pantalla de la app (la app usa direcciones con #). */
export const appUrl = (href: string) => `${fixedBase ?? `${window.location.origin}${window.location.pathname}`}#${href}`

/** Los módulos oscuros como un solo trazo: liviano y nítido a cualquier tamaño. */
export function qrPath(text: string): { d: string; size: number } {
  const qr = qrcode(0, 'M')
  qr.addData(text, 'Byte')
  qr.make()
  const n = qr.getModuleCount()
  let d = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
  return { d, size: n }
}

export function QrCode({ href, label }: { href: string; label: string }) {
  const { d, size } = qrPath(appUrl(href))
  // Zona en blanco de 2 módulos alrededor, la mínima que leen los celulares sin problema.
  return (
    <svg className="pd-qr-code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#fff" />
      <path d={d} fill="#111" />
    </svg>
  )
}
