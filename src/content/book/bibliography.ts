/* Bibliografía del libro impreso, en formato APA 7 (en español: «s. f.» cuando no hay fecha).
   Cada fuente citada en las lecciones (sources.ts) apunta a una obra de esta lista: la bibliografía
   cita la obra completa y la lección cita su sección.
   Por revisar antes de publicar: autores y años de OpenStax, tomados de su sección «Cite this book». */
import type { SourceId } from './sources'

export interface Reference {
  id: string
  /** Apellido para ordenar. */
  sort: string
  /** Autores tal como van en la referencia. */
  authors: string
  year: string
  /** Título en cursiva (markdown con *…*). */
  title: string
  publisher: string
  url: string
}

export const REFERENCES: Reference[] = [
  { id: 'os1', sort: 'Strang 2016a', authors: 'Strang, G., & Herman, E.', year: '2016a', title: 'Calculus volume 1', publisher: 'OpenStax', url: 'https://openstax.org/details/books/calculus-volume-1' },
  { id: 'os2', sort: 'Strang 2016b', authors: 'Strang, G., & Herman, E.', year: '2016b', title: 'Calculus volume 2', publisher: 'OpenStax', url: 'https://openstax.org/details/books/calculus-volume-2' },
  { id: 'osp', sort: 'Abramson 2021', authors: 'Abramson, J.', year: '2021', title: 'Precalculus 2e', publisher: 'OpenStax', url: 'https://openstax.org/details/books/precalculus-2e' },
  { id: 'paulAlg', sort: 'Dawkins sfa', authors: 'Dawkins, P.', year: 's. f.-a', title: 'Paul’s online notes: Algebra', publisher: 'Lamar University', url: 'https://tutorial.math.lamar.edu/Classes/Alg/Alg.aspx' },
  { id: 'paul1', sort: 'Dawkins sfb', authors: 'Dawkins, P.', year: 's. f.-b', title: 'Paul’s online notes: Calculus I', publisher: 'Lamar University', url: 'https://tutorial.math.lamar.edu/Classes/CalcI/CalcI.aspx' },
  { id: 'paul2', sort: 'Dawkins sfc', authors: 'Dawkins, P.', year: 's. f.-c', title: 'Paul’s online notes: Calculus II', publisher: 'Lamar University', url: 'https://tutorial.math.lamar.edu/Classes/CalcII/CalcII.aspx' },
  { id: 'casio', sort: 'Casio', authors: 'Casio Computer Co., Ltd.', year: 's. f.', title: 'Manuales de calculadoras científicas (fx-570ES PLUS)', publisher: 'Casio', url: 'https://support.casio.com/global/es/calc/manual/' },
]

/** A qué obra de la bibliografía pertenece cada fuente citada en las lecciones. */
export function referenceOf(source: SourceId): string {
  if (source.startsWith('os1-')) return 'os1'
  if (source.startsWith('os2-')) return 'os2'
  if (source.startsWith('osp-')) return 'osp'
  return source
}

/** La referencia completa en APA 7, como markdown (título en cursiva). Si el editor coincide con el autor, se omite. */
export function apa(r: Reference): string {
  const publisher = r.authors.startsWith(r.publisher) ? '' : ` ${r.publisher}.`
  return `${r.authors} (${r.year}). *${r.title}*.${publisher} ${r.url}`
}

/** Ordenada alfabéticamente por apellido, como pide APA. */
export const BIBLIOGRAPHY = [...REFERENCES].sort((a, b) => a.sort.localeCompare(b.sort, 'es'))
