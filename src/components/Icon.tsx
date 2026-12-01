/* Iconos propios, dibujados con el mismo trazo y autoalojados (funcionan sin conexión). */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

const PATHS = {
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <rect x="8" y="6" width="8" height="3.5" rx="0.6" />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01" />
    </>
  ),
  prev: <path d="m14.5 6-6 6 6 6" />,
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
