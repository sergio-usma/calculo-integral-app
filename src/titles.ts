/* Título de la pestaña del navegador según la pantalla. */
import { FINAL_BOSS } from './features'

const APP = 'Cálculo desde cero'

/** Por los primeros tramos de la dirección; `*` es un ejercicio o una lección concretos. */
const NAMES: Record<string, string> = {
  ruta: 'Tu ruta',
  plan: 'Plan y progreso',
  config: 'Ajustes',
  precalculo: 'Pre-cálculo',
  'precalculo/diagnostico': 'Diagnóstico',
  'precalculo/repaso': 'Repaso exprés',
  'precalculo/glosario': 'Glosario',
  'precalculo/leccion/*': 'Lección',
  'precalculo/resueltos/*': 'Ejercicio resuelto',
  'precalculo/practica': 'Practicar',
  'precalculo/practica/*': 'Practicar',
  'calculo-1': 'Cálculo I',
  'calculo-1/resueltos/*': 'Ejercicio resuelto',
  'calculo-1/practica': 'Practicar',
  'calculo-1/practica/*': 'Practicar',
  'calculo-1/examen': 'Examen de Cálculo I',
  'calculo-2': 'Ejercicios resueltos',
  'calculo-2/resueltos/*': 'Ejercicio resuelto',
  'calculo-2/practica': 'Practicar',
  'calculo-2/practica/*': 'Practicar',
  'calculo-2/examen': 'Examen',
  ...(FINAL_BOSS ? { 'calculo-1/final': 'Proyecto final de Cálculo I', 'calculo-2/final': 'Proyecto final de Cálculo II' } : {}),
  guia: 'Guía para imprimir',
  graficar: 'Graficar',
  calculadora: 'Calculadora',
  consultar: 'Fórmulas',
  'consultar/tarjetas': 'Tarjetas',
}

export function pageTitle(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean)
  if (!parts.length) return APP
  const [a, b, c] = parts
  const name = NAMES[parts.join('/')] ?? (c ? NAMES[`${a}/${b}/*`] : undefined)
  return name ? `${name} · ${APP}` : `Página no encontrada · ${APP}`
}
