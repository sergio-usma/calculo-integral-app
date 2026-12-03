/* Registro de la app: módulos, familias de ejercicios y direcciones. Es el único sitio que sabe
   a qué módulo pertenece cada ejercicio. No importa nada en tiempo de ejecución. */
import type { Level, Problem } from './engine/types'
import type { IconName } from './components/Icon'

export type ModuleId = 'precalculo' | 'calculo-1' | 'calculo-2'

/** Qué generador lo construye (ver `engine/index.ts`). */
export type Group = 'integrales' | 'areas' | 'volumen' | 'parcial' | 'limites' | 'derivada' | 'reglas' | 'aplicaciones' | 'funciones' | 'integracion'

export interface FamilyInfo {
  /** Número estable: se guarda en el progreso y va en la dirección. */
  id: number
  module: ModuleId
  group: Group
  kind: Problem['kind']
  /** Rótulo corto en selectores ("1", "7a", "V-I"). */
  label: string
  /** Código con el que se anota el dominio ("E1", "V-I"). No cambiar: hay progreso guardado. */
  code: string
  /** Nombre de la ficha ("Ejercicio 1", "Volumen I"). */
  name: string
  /** De qué trata, sin decir el método (eso se decide al resolverlo). */
  topic: string
  /** Título con el método. */
  title: string
  /** Los del parcial usan niveles de dificultad en vez de parecido/reto. */
  parcial?: boolean
}

const integral = (id: number, title: string): FamilyInfo => ({ id, module: 'calculo-2', group: 'integrales', kind: 'integral', label: `${id}`, code: `E${id}`, name: `Ejercicio ${id}`, topic: 'Integral', title })
const area = (id: number, letter: string, title: string): FamilyInfo => ({ id, module: 'calculo-2', group: 'areas', kind: 'area', label: `7${letter}`, code: `E7${letter}`, name: `Ejercicio 7${letter}`, topic: 'Área entre curvas', title })
const volume = (id: number, roman: string, title: string): FamilyInfo => ({ id, module: 'calculo-2', group: 'volumen', kind: 'volume', label: `V-${roman}`, code: `V-${roman}`, name: `Volumen ${roman}`, topic: 'Volumen', title })
const parcial = (id: number, roman: string, topic: string, title: string): FamilyInfo => ({ id, module: 'calculo-2', group: 'parcial', kind: 'volume', label: `P-${roman}`, code: `P-${roman}`, name: `Parcial ${roman}`, topic, title, parcial: true })

/** Cálculo I: la familia 101 es el ejercicio 1, y así sucesivamente. */
const diff = (id: number, group: Group, topic: string, title: string): FamilyInfo => ({ id, module: 'calculo-1', group, kind: 'diff', label: `${id - 100}`, code: `D${id - 100}`, name: `Ejercicio ${id - 100}`, topic, title })

/** Ejercicios de Pre-cálculo: del 201 en adelante. */
const base = (id: number, topic: string, title: string): FamilyInfo => ({ id, module: 'precalculo', group: 'funciones', kind: 'diff', label: `${id - 200}`, code: `F${id - 200}`, name: `Ejercicio ${id - 200}`, topic, title })

/** Cálculo II guiado por datos: del 301 en adelante (los ejercicios 1 a 13 conservan su número). */
const integ = (id: number, topic: string, title: string): FamilyInfo => ({ id, module: 'calculo-2', group: 'integracion', kind: 'diff', label: `I${id - 300}`, code: `I${id - 300}`, name: `Integración ${id - 300}`, topic, title })

/** En el orden en que se estudian dentro de cada módulo. */
export const FAMILY_LIST: FamilyInfo[] = [
  integ(301, 'Antiderivada', 'Antiderivadas y regla de la potencia'),
  integ(304, 'Suma de Riemann', 'Sumas de Riemann: aproximar un área'),
  integ(302, 'Integral definida', 'Integral definida y Teorema Fundamental'),
  integ(303, 'Teorema Fundamental', 'Derivar una integral con límite variable'),
  integral(1, 'Sustitución con potencia'),
  integral(2, 'Sustitución con raíz'),
  integral(3, 'Sustitución con exponencial'),
  integral(4, 'Integración por partes'),
  integral(5, 'Sustitución trigonométrica'),
  integral(6, 'Fracciones parciales'),
  integ(305, 'Integral trigonométrica', 'Potencias de seno y coseno'),
  integ(306, 'Integral impropia', 'Integrales impropias'),
  area(7, 'a', 'Área entre rectas y parábolas'),
  area(8, 'b', 'Área entre curvas (polinomios y exponenciales)'),
  area(9, 'c', 'Área entre curvas trigonométricas'),
  volume(10, 'I', 'Volumen por discos (sólido de revolución)'),
  volume(11, 'II', 'Volumen por arandelas (sólido con hueco)'),
  integ(307, 'Longitud de arco', 'Longitud de una curva'),
  integ(308, 'Trabajo', 'Trabajo de una fuerza variable'),
  parcial(12, 'I', 'Parcial: volumen', 'Región entre semicircunferencias (volumen por tramos)'),
  parcial(13, 'II', 'Parcial: área y volumen', 'Área entre parábolas y volumen de revolución'),
  diff(101, 'limites', 'Límite', 'Límite con factorización'),
  diff(102, 'limites', 'Límite', 'Límite con raíz (conjugado)'),
  diff(103, 'limites', 'Límite', 'Límite al infinito'),
  diff(104, 'limites', 'Continuidad', 'Continuidad de funciones a trozos'),
  diff(105, 'derivada', 'Derivada', 'Derivada por definición: polinomios'),
  diff(106, 'derivada', 'Derivada', 'Derivada por definición: raíces y fracciones'),
  diff(107, 'derivada', 'Rectas', 'Rectas tangente, normal y paralela'),
  diff(108, 'reglas', 'Derivada', 'Regla de la potencia'),
  diff(109, 'reglas', 'Derivada', 'Producto y cociente'),
  diff(110, 'reglas', 'Derivada', 'Regla de la cadena'),
  diff(111, 'reglas', 'Derivada', 'Trigonométricas, exponenciales y logarítmicas'),
  diff(112, 'aplicaciones', 'Análisis de una función', 'Extremos, concavidad e inflexión'),
  diff(113, 'aplicaciones', 'Problema de aplicación', 'Optimización'),
  diff(114, 'aplicaciones', 'Derivada', 'Derivación implícita'),
  diff(115, 'aplicaciones', 'Problema de aplicación', 'Razones relacionadas'),
  diff(116, 'aplicaciones', 'Límite', 'Regla de L’Hôpital'),
  base(201, 'Recta', 'Analiza una recta'),
  base(207, 'Relación', 'Circunferencia: relación y no función'),
  base(208, 'Conjuntos', 'Producto cartesiano y función'),
  base(202, 'Parábola', 'Analiza una parábola'),
  base(203, 'Parábola', 'Construye la función cuadrática'),
  base(204, 'Problema de aplicación', 'Problemas con parábolas'),
  base(205, 'Función con raíz', 'Analiza una función con raíz'),
  base(206, 'Función racional', 'Analiza una función racional'),
]

const BY_ID = new Map(FAMILY_LIST.map((f) => [f.id, f]))

export function familyInfo(id: number): FamilyInfo {
  const info = BY_ID.get(id)
  if (!info) throw new Error(`Familia de ejercicios desconocida: ${id}`)
  return info
}

export const familiesOf = (module: ModuleId) => FAMILY_LIST.filter((f) => f.module === module)
export const familiesIn = (group: Group) => FAMILY_LIST.filter((f) => f.group === group).map((f) => f.id)

// ------------------------------------------------------------------ direcciones

const query = (q?: string) => (q ? `?${q}` : '')

export const solvedHref = (family: number, q?: string) => `/${familyInfo(family).module}/resueltos/${family}${query(q)}`
export const practiceHref = (family: number, level: Level, q?: string) => `/${familyInfo(family).module}/practica/${family}/${level}${query(q)}`
export const lessonHref = (id: string, q?: string) => `/precalculo/leccion/${id}${query(q)}`

// ------------------------------------------------------------------ navegación

export interface NavItem {
  to: string
  label: string
}

export interface NavSection extends NavItem {
  /** Icono de la barra inferior del celular. */
  icon: IconName
  /** Primer tramo de la dirección. */
  root: string
  /** Segunda fila: lo que se puede hacer dentro de la sección. */
  items?: NavItem[]
}

export const navSections = (finalBoss: boolean): NavSection[] => [
  { root: '', icon: 'home', to: '/', label: 'Inicio', items: [{ to: '/', label: 'Hoy' }, { to: '/ruta', label: 'Ruta' }, { to: '/plan', label: 'Plan y progreso' }] },
  { root: 'precalculo', icon: 'book', to: '/precalculo', label: 'Pre-cálculo', items: [{ to: '/precalculo', label: 'Aprender' }, { to: '/precalculo/practica', label: 'Practicar' }, { to: '/precalculo/diagnostico', label: 'Diagnóstico' }, { to: '/precalculo/repaso', label: 'Repaso' }, { to: '/precalculo/glosario', label: 'Glosario' }] },
  {
    root: 'calculo-1',
    icon: 'graph',
    to: '/calculo-1',
    label: 'Cálculo I',
    items: [
      { to: '/calculo-1', label: 'Aprender' },
      { to: '/calculo-1/practica', label: 'Practicar' },
      { to: '/calculo-1/examen', label: 'Examen' },
      ...(finalBoss ? [{ to: '/calculo-1/final', label: 'Final' }] : []),
    ],
  },
  {
    root: 'calculo-2',
    icon: 'integral',
    to: '/calculo-2',
    label: 'Cálculo II',
    items: [
      { to: '/calculo-2', label: 'Aprender' },
      { to: '/calculo-2/practica', label: 'Practicar' },
      { to: '/calculo-2/examen', label: 'Examen' },
      ...(finalBoss ? [{ to: '/calculo-2/final', label: 'Final' }] : []),
    ],
  },
  { root: 'graficar', icon: 'cube', to: '/graficar', label: 'Graficar' },
  { root: 'consultar', icon: 'search', to: '/consultar', label: 'Consultar', items: [{ to: '/consultar', label: 'Fórmulas' }, { to: '/consultar/tarjetas', label: 'Tarjetas' }] },
]

/** El color de la pantalla: los tres módulos y Consultar; el resto (Inicio, herramientas, ajustes) va en tinta. */
export type ColorModule = ModuleId | 'consultar'

export function moduleOf(pathname: string): ColorModule | null {
  const first = pathname.split('/')[1] ?? ''
  return first === 'precalculo' || first === 'calculo-1' || first === 'calculo-2' || first === 'consultar' ? first : null
}

/** Sección y subsección que corresponden a una dirección. */
export function whereAmI(sections: NavSection[], pathname: string) {
  const [first = '', second = ''] = pathname.split('/').slice(1)
  // El plan y la ruta cuelgan de Inicio aunque tengan su propia dirección.
  const root = first === 'plan' || first === 'ruta' ? '' : first
  const section = sections.find((s) => s.root === root)
  const matches = (to: string) => {
    const [a = '', b = ''] = to.split('/').slice(1)
    if (a !== first) return false
    if (b) return b === second
    // La portada de la sección también cubre las páginas que no tienen entrada propia (un ejercicio, una lección).
    return !section?.items?.some((i) => i.to !== to && i.to === `/${first}/${second}`)
  }
  return { section, matches }
}

// ------------------------------------------------------------------ direcciones antiguas

const num = (s: string | undefined, fallback: number) => (BY_ID.has(Number(s)) ? Number(s) : fallback)

/** A dónde va un enlace de la versión anterior (con sus parámetros), o `null` si no es uno. */
export function legacyTarget(pathname: string, search: string): string | null {
  const [root, a, b] = pathname.split('/').slice(1)
  const sp = new URLSearchParams(search)
  const to = (path: string) => `${path}${query(sp.toString())}`
  switch (root) {
    case 'taller':
      return a ? to(`/calculo-2/resueltos/${a}`) : to('/calculo-2')
    case 'practica':
      return a ? to(`/calculo-2/practica/${a}/${b ?? 'G1'}`) : to('/calculo-2/practica')
    case 'quiz': {
      const next = new URLSearchParams({ seed: sp.get('seed') ?? '1', modo: 'pasos' })
      return `/calculo-2/practica/${num(a, 1)}/${b ?? 'G1'}?${next}`
    }
    case 'examen':
      return to('/calculo-2/examen')
    case 'final':
      // El informe ya no es una página: es el PDF del proyecto.
      return to('/calculo-2/final')
    case 'algebra':
      if (a) return to(`/precalculo/leccion/${a}`)
      if (sp.get('diagnostico') === '1') {
        sp.delete('diagnostico')
        return to('/precalculo/diagnostico')
      }
      return to('/precalculo')
    case 'fundamentos':
      // La sección se llamaba Fundamentos: todo lo que colgaba de ella sigue igual bajo /precalculo.
      return to(`/precalculo${pathname.slice('/fundamentos'.length)}`)
    case 'cheatsheet':
      if (sp.get('modo') === 'tarjetas') {
        sp.delete('modo')
        return to('/consultar/tarjetas')
      }
      return to('/consultar')
    case 'casio':
      return to('/consultar?tema=casio')
    case 'estudio':
      return to('/plan')
    case 'consultar':
      // La guía de la Casio ya no es una pestaña: vive dentro de Consultar.
      return a === 'casio' ? to('/consultar?tema=casio') : null
    default:
      return null
  }
}
