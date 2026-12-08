/* Iconos propios, dibujados con el mismo trazo y autoalojados (funcionan sin conexión). */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

const PATHS = {
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 7.8h.01" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <rect x="8" y="6" width="8" height="3.5" rx="0.6" />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" />
    </>
  ),
  prev: <path d="m14.5 6-6 6 6 6" />,
  gear: (
    <>
      <path d="M10.63 5.75 L10.82 3.48 L13.18 3.48 L13.37 5.75 L15.45 6.61 L17.19 5.14 L18.86 6.81 L17.39 8.55 L18.25 10.63 L20.52 10.82 L20.52 13.18 L18.25 13.37 L17.39 15.45 L18.86 17.19 L17.19 18.86 L15.45 17.39 L13.37 18.25 L13.18 20.52 L10.82 20.52 L10.63 18.25 L8.55 17.39 L6.81 18.86 L5.14 17.19 L6.61 15.45 L5.75 13.37 L3.48 13.18 L3.48 10.82 L5.75 10.63 L6.61 8.55 L5.14 6.81 L6.81 5.14 L8.55 6.61Z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  more: (
    <>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  next: <path d="m9.5 6 6 6-6 6" />,
  hint: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </>
  ),
  agent: (
    <>
      <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z" />
      <path d="M8.5 10h.01M12 10h.01M15.5 10h.01" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  again: (
    <>
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20 4v4.5h-4.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  solution: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  steps: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  graph: (
    <>
      <path d="M4 4v16h16" />
      <path d="m7.5 15 3.5-4.5 3 2.5 4.5-6" />
    </>
  ),
  code: (
    <>
      <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5" />
    </>
  ),
  result: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-5" />
    </>
  ),
  home: (
    <>
      <path d="m4 11 8-6.5 8 6.5" />
      <path d="M6 10v9h12v-9" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16" />
    </>
  ),
  book: (
    <>
      <path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h13v15H6.5A2 2 0 0 0 4.5 21V5.5Z" />
      <path d="M4.5 18.5A2 2 0 0 1 6.5 17H19" />
    </>
  ),
  bulb: (
    <>
      <path d="M12 3v1.5M4.5 6.5l1.1 1.1M19.5 6.5l-1.1 1.1M3 13h1.5M19.5 13H21" />
      <path d="M8.5 14.2a4.5 4.5 0 1 1 7 0c-.5.5-.8 1-.8 1.8h-5.4c0-.8-.3-1.3-.8-1.8Z" />
      <path d="M10 19h4" />
    </>
  ),
  pencil: <path d="m4 20 4-1L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4ZM14.5 6.5l3 3" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  tools: (
    <>
      <circle cx="7" cy="7" r="3" />
      <circle cx="17" cy="7" r="3" />
      <circle cx="7" cy="17" r="3" />
      <circle cx="17" cy="17" r="3" />
    </>
  ),
  dict: (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
      <path d="m9 13 2.5-6 2.5 6M9.8 11h3.4" />
    </>
  ),
  restart: (
    <>
      <path d="M5 12a7 7 0 1 0 2.1-5" />
      <path d="M5 4v4h4" />
    </>
  ),
  skip: (
    <>
      <path d="m6 6 6 6-6 6M13 6l6 6-6 6" />
    </>
  ),
  play: <path d="M8 5.5v13l10-6.5-10-6.5Z" />,
  integral: <path d="M15.5 4.5c-2-1.2-3.5.2-3.5 2.7v9.6c0 2.5-1.5 3.9-3.5 2.7M9 12h6" />,
  cube: (
    <>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  fnAdd: <path d="M13 6.500c-1.600-.700-3.100 0-3.400 1.900L8 17.600c-.300 1.900-1.800 2.700-3.500 2M6.500 11.500h5.500M18 3.500v6M15 6.500h6" />,
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" />,
  eyeOff: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5c1.6 0 3 .4 4.200 1M21.500 12S18 18.500 12 18.500c-1.600 0-3-.4-4.200-1" />
      <path d="m4 4 16 16" />
    </>
  ),
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  /* Intercambiar arriba y abajo. */
  swap: <path d="M8 20V5M4 9l4-4 4 4M16 4v15m-4-4 4 4 4-4" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  /* Sin ejes: los tres ejes, tachados. */
  axesOff: <path d="M6 18V4M6 18h14M6 18l-3.500 3.500M3 3l18 18" />,
  /* Trazar desde cero: volver al comienzo y reproducir (una barra y la punta de «play»). */
  retrace: <path d="M5.500 5v14M10 5.500l9 6.500-9 6.500Z" />,
  /* Un ángulo: dos rayos desde el vértice y el arco que los une (el ángulo girado del sólido). */
  angle: <path d="M4 19h16M4 19 15.500 6.500M11 19a7 7 0 0 0-2.100-5" />,
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />,
  printer: (
    <>
      <path d="M7 9V3.5h10V9" />
      <path d="M7 17.5H5a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-2" />
      <path d="M7 14h10v6.5H7z" />
    </>
  ),
  layers: <path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4ZM3.500 12.500 12 17l8.500-4.500M3.500 16.500 12 21l8.500-4.500" />,
  /* Sacar una pieza del sólido: un disco arriba, el cilindro abajo y una flecha hacia arriba entre los dos. */
  lift: (
    <>
      <ellipse cx="12" cy="4.500" rx="5.500" ry="2" />
      <path d="M12 14V9M9.500 11.500 12 9l2.500 2.500" />
      <path d="M5 15.500v3c0 1.100 3.100 2 7 2s7-.9 7-2v-3" />
      <path d="M5 15.500c0 1.100 3.100 2 7 2s7-.9 7-2" />
    </>
  ),
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  shrink: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  fit: (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.500-2h7L17 8h3v11H4V8Z" />
      <circle cx="12" cy="13.500" r="3.500" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.400 0 2-.9 2-1.800 0-1.300-1-1.400-1-2.500 0-.9.800-1.700 1.900-1.700H17a3.500 3.500 0 0 0 3.500-3.600C20.500 6.400 16.800 3.500 12 3.500Z" />
      <path d="M7.500 11h.01M9.500 7.500h.01M14 7h.01" />
    </>
  ),
  pause: <path d="M8.500 5.500v13M15.500 5.500v13" />,
  discs: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="2.500" />
      <path d="M5 6v6c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500V6M5 12v6c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500v-6" />
    </>
  ),
  ring: (
    <>
      <ellipse cx="12" cy="12" rx="8.500" ry="5" />
      <ellipse cx="12" cy="12" rx="3.500" ry="2" />
    </>
  ),
  shape: <path d="M4 18C7 9 12 6.500 20 6v12H4Z" />,
  grid: <path d="M4 4h16v16H4ZM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16" />,
  pin: (
    <>
      <path d="M12 21s6-5.500 6-11a6 6 0 1 0-12 0c0 5.500 6 11 6 11Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.750" />
      <path d="m20.5 16-5-5-9 8.500" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1 1" />
      <path d="M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1-1" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.500 21.500 20h-19L12 3.500Z" />
      <path d="M12 10v4.500M12 17.250v.01" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.500a2 2 0 0 0 2 2h2.500" />
    </>
  ),
  /* Sólido de revolución: un cuerpo acostado sobre su eje, con la tapa elíptica del giro. */
  revolve: (
    <>
      <ellipse cx="16" cy="12" rx="2.500" ry="6.500" />
      <path d="M16 5.500H8.500C6.600 5.500 5 8.400 5 12s1.600 6.500 3.500 6.500H16" />
      <path d="M2.500 12h19" strokeDasharray="2 2.500" />
    </>
  ),
  /* Rayos-x: un cubo de contorno con sus aristas ocultas a trazos. */
  xray: (
    <>
      <path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z" />
      <path d="M12 12l8-4.500M12 12L4 7.500M12 12v9" strokeDasharray="2 2.500" />
    </>
  ),
  /* Superficie z = f(x, y): dos ondas unidas por la rejilla. */
  /* Ejemplos de superficie: cada uno dibuja su forma. */
  surfWave: <path d="M3 9c2.500-4 4.500-4 6.500 0s4 4 6.500 0 2.500-2 5-2M3 16c2.500-4 4.500-4 6.500 0s4 4 6.500 0 2.500-2 5-2" />,
  surfBowl: (
    <>
      <ellipse cx="12" cy="6" rx="8" ry="2.500" />
      <path d="M4 6c0 9 3.500 13 8 13s8-4 8-13" />
    </>
  ),
  surfSaddle: (
    <>
      <path d="M3 7c4 8 14 8 18 0" />
      <path d="M6 10.500c0 5 2.500 7.500 6 7.500s6-2.500 6-7.500" />
      <path d="M3 7l3 3.500M21 7l-3 3.500" />
    </>
  ),
  surfHat: (
    <>
      <ellipse cx="12" cy="16" rx="9.500" ry="3.500" />
      <path d="M7.500 14.500V9a4.500 4.500 0 0 1 9 0v5.500" />
    </>
  ),
  surfBell: <path d="M3 19c5 0 6-1.500 7.500-7 .8-3 1.100-6.500 1.500-6.500s.7 3.500 1.500 6.500c1.500 5.500 2.500 7 7.500 7" />,
  surface: <path d="M3 8.500c3-3 6-3 9 0s6 3 9 0M3 15.500c3-3 6-3 9 0s6 3 9 0M3 8.500v7M12 8.500v7M21 8.500v7" />,
  /* Sumas de Riemann: rectángulos bajo una curva. */
  bars: <path d="M3.500 20.500h17M4.500 20.500v-7h3.500v7M8 20.500v-10h3.500v10M11.500 20.500V8H15v12.500M15 20.500V10h3.500v10.500" />,
  /* Σ: encender o apagar el área entre las curvas. Es la misma Σ de la lectura de la leyenda (letra de KaTeX), más grande. */
  sigma: (
    <text x="12" y="19" textAnchor="middle" fontSize="22" fontFamily="KaTeX_Main, 'Times New Roman', serif" fill="currentColor" stroke="none">
      Σ
    </text>
  ),
  /* El rótulo del área: la A del dibujo («A ≈ …»), en la cursiva matemática de KaTeX. */
  areaRead: (
    <text x="11.5" y="18.5" textAnchor="middle" fontSize="21" fontStyle="italic" fontFamily="KaTeX_Math, 'Times New Roman', serif" fill="currentColor" stroke="none">
      A
    </text>
  ),
  /* Área por sumas de Riemann: la curva pasa por el centro del techo de cada rectángulo (punto medio). */
  riemann: (
    <>
      <path d="M3 20.500h18M4 20.500V12h4v8.500M8 20.500V7.500h4v13M12 20.500V5.500h4v15M16 20.500V4.500h4v16" strokeWidth="1.5" />
      <path d="M3 18Q8 4 21 4.500" />
    </>
  ),
  share: (
    <>
      <circle cx="17.500" cy="5.500" r="2.500" />
      <circle cx="6.500" cy="12" r="2.500" />
      <circle cx="17.500" cy="18.500" r="2.500" />
      <path d="m8.700 10.800 6.600-4M8.700 13.200l6.600 4" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  )
}

/** Icono + texto para dentro de un botón que ya lleva la clase `btn-with-icon`. */
export function Lbl({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <>
      <Icon name={icon} />
      <span>{children}</span>
    </>
  )
}

/** Botón que es solo un icono: el nombre se lee con lector de pantalla y se ve al apoyar el cursor. */
export function IconButton({ icon, label, className = 'btn', ...rest }: { icon: IconName; label: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'>) {
  return (
    <button type="button" className={`${className} btn-icon`} aria-label={label} title={rest.title ?? label} {...rest}>
      <Icon name={icon} />
    </button>
  )
}
