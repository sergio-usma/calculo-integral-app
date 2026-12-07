/* Las imágenes del dibujo desde las siete vistas (isométricas, frente, planta y lateral) y la hoja con todas. */
import { useEffect, useRef, useState } from 'react'
import { contactSheet, download, renderShots, renderViews } from '../graph/stage'
import type { Content } from '../graph/stage'
import { VIEWS, fileName } from '../graph/views'
import type { ViewId } from '../graph/views'
import type { Palette } from '../solid/scene'
import { Icon } from './Icon'

interface Props {
  /** Construye el contenido sobre papel blanco. */
  build: (palette: Palette) => Content | null
  /** Cambia cuando cambia lo que se dibuja: las imágenes ya hechas quedan marcadas como anteriores. */
  signature: string
  /** Nombre base de los archivos. */
  name: string
  /** Título y datos que van en la hoja. */
  title: string
  facts: string[]
  /** Figuras didácticas además de las siete vistas: cada una con su contenido, su cámara y su pie. */
  figures?: Figure[]
  /** Vistas fijas que no se generan (la cámara 3D las sigue ofreciendo). */
  skip?: ViewId[]
}

export interface Figure {
  id: string
  /** El pie de la figura: «El elemento al girar: una arandela.» */
  name: string
  build: (palette: Palette) => Content | null
  camera: ViewId
}

type Images = Record<string, string>

/** Las imágenes: se generan a pedido (el botón puede estar fuera del panel) y quedan marcadas si cambia el dibujo. */
export function useViews({ build, signature, name, title, facts, figures = [], skip = [] }: Props) {
  const views = VIEWS.filter((v) => !skip.includes(v.id))
  const [images, setImages] = useState<Images | null>(null)
  const [madeFor, setMadeFor] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const generate = () => {
    setBusy(true)
    setProblem(null)
    // Un instante para que se vea «Generando…» antes de que el navegador se ocupe del dibujo.
    setTimeout(() => {
      const ids = views.map((v) => v.id)
      const list = renderViews(build, ids)
      const extra = figures.length ? renderShots(figures.map((f) => ({ build: f.build, view: f.camera }))) : []
      if (!mounted.current) return
      if (!list || !extra) setProblem('Este navegador no pudo dibujar las vistas en 3D.')
      else {
        setImages({ ...Object.fromEntries(figures.map((f, i) => [f.id, extra[i]])), ...Object.fromEntries(ids.map((id, i) => [id, list[i]])) })
        setMadeFor(signature)
      }
      setBusy(false)
    }, 40)
  }

  const sheet = async () => {
    if (!images) return
    // Primero las figuras didácticas y después las vistas fijas.
    const ids = [...figures.map((f) => f.camera), ...views.map((v) => v.id)]
    const keys = [...figures.map((f) => f.id), ...views.map((v) => v.id as string)]
    const href = await contactSheet(keys.map((k) => images[k]!), ids, title, facts, [...figures.map((f) => f.name), ...views.map((v) => v.name)])
    download(href, fileName(name, 'hoja'))
  }

  const stale = !!images && madeFor !== signature
  return { images, busy, problem, generate, sheet, stale }
}

export type ViewsController = ReturnType<typeof useViews>

export function ViewsPanel(props: Props & { controller?: ViewsController }) {
  const { name, title, figures = [], skip = [], controller } = props
  const views = VIEWS.filter((v) => !skip.includes(v.id))
  const own = useViews(props)
  const { images, busy, problem, generate, sheet, stale } = controller ?? own
  return (
    <div className={!controller || images || busy ? 'vp' : 'vp is-idle'}>
      <div className="vp-actions">
        <button type="button" className="btn btn-primary btn-with-icon" onClick={generate} disabled={busy}>
          <Icon name="image" />
          <span>{busy ? 'Generando…' : images ? 'Generar de nuevo' : `Generar ${figures.length ? 'las diez' : 'las siete'} vistas`}</span>
        </button>
        {images && (
          <button
            type="button"
            className="pop-icon vp-sheet"
            aria-label="Descargar la hoja con todas las vistas"
            title="Descargar la hoja con todas las vistas"
            onClick={() => void sheet()}
            disabled={busy}
          >
            <Icon name="download" size={22} />
          </button>
        )}
      </div>
      {problem && (
        <p className="note warn" role="status">
          {problem}
        </p>
      )}
      {stale && (
        <p className="note" role="status">
          Estas imágenes son de la versión anterior: genéralas de nuevo para que reflejen los cambios.
        </p>
      )}
      {images && (
        <ul className="vp-grid">
          {figures.map((f) => (
            <li key={f.id}>
              <figure>
                <img src={images[f.id]} alt={`${f.name} ${title}`} loading="lazy" />
                <figcaption>
                  <span>{f.name}</span>
                  <button type="button" className="pop-icon pop-icon-sm" aria-label={`Descargar: ${f.name}`} title={`Descargar: ${f.name}`} onClick={() => download(images[f.id]!, `${name}-${f.id}.png`)}>
                    <Icon name="download" size={18} />
                  </button>
                </figcaption>
              </figure>
            </li>
          ))}
          {views.map((v) => (
            <li key={v.id}>
              <figure>
                <img src={images[v.id]} alt={`${v.name}: ${title}`} loading="lazy" />
                <figcaption>
                  <span>{v.name}</span>
                  <button
                    type="button"
                    className="pop-icon pop-icon-sm"
                    aria-label={`Descargar ${v.name} en PNG`}
                    title={`Descargar ${v.name} en PNG`}
                    onClick={() => download(images[v.id]!, fileName(name, v.id))}
                  >
                    <Icon name="download" size={18} />
                  </button>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
      {!images && !busy && <p className="muted">Se hacen con el mismo dibujo, sobre papel blanco y sin conexión.</p>}
    </div>
  )
}
