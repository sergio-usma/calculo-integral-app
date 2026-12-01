/* Título de la pestaña del navegador según la pantalla. */
import { FINAL_BOSS } from './features'

const APP = 'Cálculo Integral desde cero'

const NAMES: Record<string, string> = {
  taller: 'Ejercicios resueltos',
  practica: 'Practicar',
  casio: 'Casio',
  quiz: 'Practicar',
  examen: 'Examen',
  ...(FINAL_BOSS ? { final: 'Final Boss' } : {}),
  config: 'Ajustes',
  cheatsheet: 'Fórmulas',
  algebra: 'Álgebra',
  estudio: 'Plan y progreso',
}

export function pageTitle(pathname: string, search: string): string {
  const [section = '', detail] = pathname.split('/').slice(1)
  if (!section) return APP
  let name = section === 'cheatsheet' && search.includes('modo=tarjetas') ? 'Tarjetas' : NAMES[section]
  if (!name) return `Página no encontrada · ${APP}`
  if (section === 'taller' && detail) name = 'Ejercicio resuelto'
  if (FINAL_BOSS && section === 'final' && detail === 'informe') name = 'Informe del Final Boss'
  return `${name} · ${APP}`
}
