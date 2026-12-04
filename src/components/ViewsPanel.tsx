/* Las imágenes del dibujo desde las siete vistas (cuatro isométricas, frente, planta y lateral) y la hoja con todas. */
import { useEffect, useRef, useState } from 'react'
import { contactSheet, download, renderViews } from '../graph/stage'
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
}

type Images = Partial<Record<ViewId, string>>

export function ViewsPanel({ build, signature, name, title, facts }: Props) {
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
      const ids = VIEWS.map((v) => v.id)
      const list = renderViews(build, ids)
      if (!mounted.current) return
      if (!list) setProblem('Este navegador no pudo dibujar las vistas en 3D.')
      else {
        setImages(Object.fromEntries(ids.map((id, i) => [id, list[i]])))
        setMadeFor(signature)
      }
      setBusy(false)
    }, 40)
  }

  const sheet = async () => {
    if (!images) return
    const ids = VIEWS.map((v) => v.id)
    const href = await contactSheet(ids.map((id) => images[id]!), ids, title, facts)
    download(href, fileName(name, 'hoja'))
  }

  const stale = !!images && madeFor !== signature
  return (
    <div className="vp">
      <div className="vp-actions">
        <button type="button" className="btn btn-primary btn-with-icon" onClick={generate} disabled={busy}>
          <Icon name="layers" />
          <span>{busy ? 'Generando…' : images ? 'Generar de nuevo' : 'Generar las siete vistas'}</span>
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
          {VIEWS.map((v) => (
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
