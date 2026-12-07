/* Datos fijos del libro impreso «Cálculo desde cero» (Amazon KDP, tapa blanda, 8,5 x 11 in, color estándar). */

/** La app publicada: a ella apuntan los QR del libro. Si cambia el dominio, se cambia aquí. */
export const BOOK_APP_URL = 'https://sergio-usma.github.io/calculo-integral-app/'

export const BOOK = {
  title: 'Cálculo desde cero',
  subtitle: 'Del álgebra básica a la integral, paso a paso y con variantes ilimitadas para practicar',
  authors: [
    { name: 'Edgar Licona', degree: 'Ph.D.' },
    { name: 'Sergio Usma', degree: 'MBA' },
  ],
  /** Autor que va en los metadatos del PDF y del DOCX. */
  metaAuthor: 'Sergio Usma',
  year: 2026,
  edition: 'Primera edición',
  imprint: 'Independently published',
  language: 'es-CO',
  keywords: ['cálculo', 'precálculo', 'cálculo diferencial', 'cálculo integral', 'matemáticas', 'ejercicios resueltos'],
} as const

/** Lo que aún deben escribir los autores: se imprime resaltado para encontrarlo fácil. */
export const TODO = '[COMPLETAR]'

/** Geometría de la página, en pulgadas: corte 8,5 x 11 más 0,125 de sangrado arriba, abajo y al exterior. */
export const PAGE_IN = {
  trimW: 8.5,
  trimH: 11,
  bleed: 0.125,
  inside: 0.875,
  outside: 0.6,
  top: 0.6,
  bottom: 0.75,
} as const
