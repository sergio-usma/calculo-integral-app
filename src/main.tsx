import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Si se publicó una versión nueva, un archivo de la anterior ya no existe: se recarga una sola vez.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (sessionStorage.getItem('ci.recarga')) return
    sessionStorage.setItem('ci.recarga', '1')
  } catch {
    return
  }
  e.preventDefault()
  location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
