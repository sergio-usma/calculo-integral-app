/* Pre-cálculo: el formato de una lección y de sus ilustraciones. Todo es dato (texto con $LaTeX$), para poder probarlo. */
import type { Rng } from '../util'

export interface AlgEx {
  prompt: string
  expected: string
  hint: string
  explain: string
  /** 'expr' usa la variable x; 'num' admite fracciones como 7/6; 'choice' se responde tocando una opción. */
  kind: 'num' | 'expr' | 'choice'
  /** Las opciones de 'choice' (texto con $LaTeX$); `expected` es una de ellas. */
  choices?: string[]
  check: (a: string) => boolean
}

/** Los módulos de Pre-cálculo, en el orden en que se estudian. */
export const UNITS = [
  { id: 'lenguaje', title: 'Lenguaje matemático', why: 'Cómo se lee y se escribe la matemática: expresiones, ecuaciones, el orden de las operaciones y los signos.' },
  { id: 'conjuntos', title: 'Conjuntos y números reales', why: 'Las familias de números, la recta real, los intervalos y las desigualdades: dónde viven los dominios y los límites.' },
  { id: 'operaciones', title: 'Operaciones sin miedo', why: 'Fracciones con mínimo común múltiplo, decimales, porcentajes, negativos, potencias y raíces: sin trucos raros, con dibujos.' },
  { id: 'numeros', title: 'Números grandes y primos', why: 'Ver los números por dentro: valor posicional, primos, MCD, MCM, notación científica y estimación.' },
  { id: 'atajos', title: 'Atajos y trucos', why: 'Cálculo mental con su porqué: multiplicar rápido, porcentajes al vuelo y comprobar sin calculadora.' },
  { id: 'ecuaciones', title: 'Álgebra esencial', why: 'Términos semejantes, ecuaciones, despejes, sistemas y desigualdades: la herramienta que usarás en cada ejercicio de cálculo.' },
  { id: 'factorizacion', title: 'Productos notables y factorización', why: 'Convertir sumas en multiplicaciones: así se simplifican los límites y se integran las fracciones.' },
  { id: 'fracalg', title: 'Fracciones algebraicas', why: 'Simplificar, sumar y dividir fracciones con letras: el pan de cada día de las derivadas y las fracciones parciales.' },
  { id: 'radicales', title: 'Exponentes y radicales', why: 'Leyes de los exponentes, raíces como potencias y racionalización: lo que convierte una integral difícil en una fácil.' },
  { id: 'plano', title: 'Plano cartesiano y rectas', why: 'Puntos, distancias, pendientes y cortes con los ejes: la derivada es una pendiente.' },
  { id: 'funciones', title: 'Funciones', why: 'Qué es una función, cómo se evalúa, su dominio, su composición y su inversa: el lenguaje en el que se escribe el cálculo.' },
  { id: 'graficas', title: 'Gráficas y transformaciones', why: 'El catálogo de funciones y cómo moverlas, estirarlas y reflejarlas: dibujar sin tabla de valores.' },
  { id: 'polinomios', title: 'Polinomios y racionales', why: 'División de polinomios, ceros y asíntotas: lo que se necesita para los límites al infinito.' },
  { id: 'explog', title: 'Exponenciales y logaritmos', why: 'El número $e$, qué es un logaritmo, sus propiedades y cómo resolver ecuaciones con ellos.' },
  { id: 'trigonometria', title: 'Trigonometría', why: 'Ángulos, radianes, el triángulo rectángulo, el círculo unitario y las gráficas de seno y coseno.' },
  { id: 'identidades', title: 'Identidades trigonométricas', why: 'Las igualdades que siempre se cumplen y cómo usarlas para simplificar y resolver ecuaciones.' },
  { id: 'puente', title: 'Puente a Cálculo', why: 'La idea de límite, de continuidad, de pendiente de una curva y de área: Cálculo ya no te tomará por sorpresa.' },
] as const

export type UnitId = (typeof UNITS)[number]['id']

/** Una ilustración de la lección. Cada forma la dibuja un componente de `components/precalc`. */
export type Visual =
  | { kind: 'numberLine'; caption: string; from: number; to: number; marks?: { at: number; label?: string; open?: boolean }[]; ranges?: { a: number | null; b: number | null; openA?: boolean; openB?: boolean }[]; slider?: boolean }
  | { kind: 'sets'; caption: string; mode: 'numbers' | 'venn' }
  | { kind: 'fractionBars'; caption: string; a: [number, number]; b: [number, number]; op: '+' | '-' }
  | { kind: 'factorTree'; caption: string; n: number; m?: number }
  | { kind: 'placeValue'; caption: string; n: number }
  | { kind: 'areaModel'; caption: string; p: number; q: number }
  | { kind: 'balance'; caption: string; a: number; b: number; c: number }
  | { kind: 'plane'; caption: string; mode: 'quadrants' | 'slope' | 'intercepts' | 'distance'; m?: number; b?: number }
  | { kind: 'transform'; caption: string; base: 'x^2' | 'sqrt' | 'abs' | 'recip' | 'exp' | 'sin' }
  | { kind: 'graph'; caption: string; curves: { expr: string; label?: string }[]; view: [number, number, number, number]; points?: { x: number; y: number; label: string }[] }
  | { kind: 'unitCircle'; caption: string }
  | { kind: 'triangle'; caption: string }
  | { kind: 'logLadder'; caption: string; base: number }
  | { kind: 'approach'; caption: string; mode: 'limit' | 'secant' | 'area' }
  | { kind: 'table'; caption: string; head: string[]; rows: string[][] }
  /** Dos máquinas en fila: f(x) = 2x + 1 y g(x) = x², en el orden que se elija. */
  | { kind: 'machine'; caption: string }
  /** Triángulo cualquiera con dos lados y el ángulo entre ellos: ley de cosenos y de senos. */
  | { kind: 'oblique'; caption: string }

export interface Step {
  tex: string
  say: string
}

export interface Lesson {
  unit: UnitId
  id: string
  title: string
  /** La idea en una frase. */
  idea: string
  /** Por qué importa (para Cálculo o para la vida). */
  why: string
  visual?: Visual[]
  rules: Step[]
  example: { title: string; steps: Step[] }
  /** Más ejemplos resueltos, para quien necesita verlo otra vez. */
  more?: { title: string; steps: Step[] }[]
  /** Errores frecuentes: lo que se escribe mal, lo correcto y por qué. */
  mistakes: { wrong: string; right: string; why: string }[]
  memory: string
  /** Dónde se usa en Cálculo, con un ejemplo concreto. */
  bridge: string
  /** Términos del glosario que se explican aquí. */
  glossary?: string[]
  /** Genera un ejercicio de práctica: cada llamada elige uno de sus modos. */
  gen: (r: Rng) => AlgEx
  /** Mini reto, un poco más difícil, al final de la lección. */
  challenge: (r: Rng) => AlgEx
  /** Sección de la hoja de fórmulas con lo de esta lección. */
  section: string
}
