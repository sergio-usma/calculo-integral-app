// Los ejercicios guardan colores fijos; aquí se cambian por los de la identidad, que tienen versión nocturna.
const PAINT: Record<string, string> = {
  '#1f5fa8': 'var(--mod-text)',
  '#c0392b': 'var(--red)',
  '#9ec5f4': 'var(--fill-a)',
  '#f5b7b1': 'var(--fill-b)',
}

export const paint = (color: string) => PAINT[color.toLowerCase()] ?? color
