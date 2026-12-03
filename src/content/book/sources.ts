/* Fuentes de las lecciones del libro: textos abiertos y manuales oficiales. Cada lección cita las
   secciones de donde sale su contenido; el PDF las imprime al pie. */

const OS1 = 'openstax.org/details/books/calculus-volume-1'
const OS2 = 'openstax.org/details/books/calculus-volume-2'
const OSP = 'openstax.org/details/books/precalculus-2e'
const PAUL1 = 'tutorial.math.lamar.edu/Classes/CalcI/CalcI.aspx'
const PAUL2 = 'tutorial.math.lamar.edu/Classes/CalcII/CalcII.aspx'
const ALG = 'tutorial.math.lamar.edu/Classes/Alg/Alg.aspx'
const CASIO = 'support.casio.com/global/es/calc/manual/'

export const SOURCES = {
  // OpenStax Calculus, Vol. 1 (CC BY 4.0)
  'os1-2.3': { label: 'OpenStax, Calculus Vol. 1, §2.3 Leyes de los límites', url: OS1 },
  'os1-2.4': { label: 'OpenStax, Calculus Vol. 1, §2.4 Continuidad', url: OS1 },
  'os1-3.1': { label: 'OpenStax, Calculus Vol. 1, §3.1 Definición de derivada', url: OS1 },
  'os1-3.3': { label: 'OpenStax, Calculus Vol. 1, §3.3 Reglas de derivación', url: OS1 },
  'os1-3.5': { label: 'OpenStax, Calculus Vol. 1, §3.5 Derivadas trigonométricas', url: OS1 },
  'os1-3.6': { label: 'OpenStax, Calculus Vol. 1, §3.6 Regla de la cadena', url: OS1 },
  'os1-3.8': { label: 'OpenStax, Calculus Vol. 1, §3.8 Derivación implícita', url: OS1 },
  'os1-3.9': { label: 'OpenStax, Calculus Vol. 1, §3.9 Exponenciales y logaritmos', url: OS1 },
  'os1-4.1': { label: 'OpenStax, Calculus Vol. 1, §4.1 Razones relacionadas', url: OS1 },
  'os1-4.3': { label: 'OpenStax, Calculus Vol. 1, §4.3 Máximos y mínimos', url: OS1 },
  'os1-4.5': { label: 'OpenStax, Calculus Vol. 1, §4.5 Derivadas y forma de la gráfica', url: OS1 },
  'os1-4.6': { label: 'OpenStax, Calculus Vol. 1, §4.6 Límites al infinito', url: OS1 },
  'os1-4.7': { label: 'OpenStax, Calculus Vol. 1, §4.7 Optimización', url: OS1 },
  'os1-4.8': { label: 'OpenStax, Calculus Vol. 1, §4.8 Regla de L’Hôpital', url: OS1 },
  'os1-4.10': { label: 'OpenStax, Calculus Vol. 1, §4.10 Antiderivadas', url: OS1 },
  'os1-5.1': { label: 'OpenStax, Calculus Vol. 1, §5.1 Aproximación de áreas', url: OS1 },
  'os1-5.2': { label: 'OpenStax, Calculus Vol. 1, §5.2 La integral definida', url: OS1 },
  'os1-5.3': { label: 'OpenStax, Calculus Vol. 1, §5.3 Teorema Fundamental del Cálculo', url: OS1 },
  'os1-5.5': { label: 'OpenStax, Calculus Vol. 1, §5.5 Sustitución', url: OS1 },
  'os1-5.6': { label: 'OpenStax, Calculus Vol. 1, §5.6 Integrales de exponenciales y logaritmos', url: OS1 },
  'os1-6.1': { label: 'OpenStax, Calculus Vol. 1, §6.1 Área entre curvas', url: OS1 },
  'os1-6.2': { label: 'OpenStax, Calculus Vol. 1, §6.2 Volumen por secciones (discos y arandelas)', url: OS1 },
  'os1-6.4': { label: 'OpenStax, Calculus Vol. 1, §6.4 Longitud de arco', url: OS1 },
  'os1-6.5': { label: 'OpenStax, Calculus Vol. 1, §6.5 Aplicaciones físicas (trabajo)', url: OS1 },
  // OpenStax Calculus, Vol. 2
  'os2-3.1': { label: 'OpenStax, Calculus Vol. 2, §3.1 Integración por partes', url: OS2 },
  'os2-3.2': { label: 'OpenStax, Calculus Vol. 2, §3.2 Integrales trigonométricas', url: OS2 },
  'os2-3.3': { label: 'OpenStax, Calculus Vol. 2, §3.3 Sustitución trigonométrica', url: OS2 },
  'os2-3.4': { label: 'OpenStax, Calculus Vol. 2, §3.4 Fracciones parciales', url: OS2 },
  'os2-3.7': { label: 'OpenStax, Calculus Vol. 2, §3.7 Integrales impropias', url: OS2 },
  // OpenStax Precalculus 2e
  'osp-1.1': { label: 'OpenStax, Precalculus 2e, §1.1 Funciones y notación', url: OSP },
  'osp-1.2': { label: 'OpenStax, Precalculus 2e, §1.2 Dominio y rango', url: OSP },
  'osp-2.1': { label: 'OpenStax, Precalculus 2e, §2.1 Funciones lineales', url: OSP },
  'osp-5.1': { label: 'OpenStax, Precalculus 2e, §5.1 Funciones cuadráticas', url: OSP },
  'osp-5.6': { label: 'OpenStax, Precalculus 2e, §5.6 Funciones racionales', url: OSP },
  'osp-5.7': { label: 'OpenStax, Precalculus 2e, §5.7 Inversas y funciones con raíz', url: OSP },
  // Paul's Online Math Notes (Lamar University)
  paul1: { label: 'P. Dawkins, Paul’s Online Notes: Calculus I', url: PAUL1 },
  paul2: { label: 'P. Dawkins, Paul’s Online Notes: Calculus II', url: PAUL2 },
  paulAlg: { label: 'P. Dawkins, Paul’s Online Notes: Algebra', url: ALG },
  // Casio
  casio: { label: 'Casio, manual oficial de las calculadoras científicas (fx-570ES PLUS / fx-570CW)', url: CASIO },
} as const

export type SourceId = keyof typeof SOURCES
