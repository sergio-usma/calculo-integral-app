/* Una foto o imagen, lista para leerla: reducida (sin deformarla) y en JPEG, para que pese poco. */

/** El tamaño que cabe en `max` px por lado, sin agrandar. */
export function fitSize(w: number, h: number, max: number): [number, number] {
  const k = Math.min(1, max / Math.max(w, h))
  return [Math.round(w * k), Math.round(h * k)]
}

/** Tope de la imagen que se envía (la ruta del agente incluido rechaza las más pesadas). */
export const MAX_BYTES = 600_000

/** La imagen como data URL JPEG de hasta 1280 px; si aún pesa mucho, baja la calidad y el tamaño. */
export async function shrinkImage(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file)
  let max = 1280
  let quality = 0.85
  for (let tries = 0; tries < 5; tries++) {
    const [w, h] = fitSize(bitmap.width, bitmap.height, max)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    // Fondo blanco: una captura con transparencia no queda negra en JPEG.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bitmap, 0, 0, w, h)
    const url = canvas.toDataURL('image/jpeg', quality)
    // En base64, cada 4 caracteres son 3 bytes.
    if ((url.length * 3) / 4 <= MAX_BYTES) return url
    max = Math.round(max * 0.8)
    quality = Math.max(0.6, quality - 0.1)
  }
  throw new Error('La imagen pesa demasiado aun reducida. Recórtala a la fórmula e inténtalo de nuevo.')
}
