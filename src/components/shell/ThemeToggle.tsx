/* Interruptor de tema en la barra superior: claro (predeterminado) u oscuro. Muestra el modo al que
   lleva: el sol en oscuro, la luna en claro. Para el lector de pantalla es un botón «Modo oscuro»
   que está pulsado o no. */
import { setTheme, useTheme } from '../../theme'
import { Icon } from '../Icon'

export function ThemeToggle() {
  const theme = useTheme()
  const light = theme === 'light'
  return (
    <button
      type="button"
      className="btn-top btn-top-round btn-top-theme"
      aria-pressed={!light}
      aria-label="Modo oscuro"
      title={light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
      onClick={() => setTheme(light ? 'dark' : 'light')}
    >
      <Icon name={light ? 'moon' : 'sun'} size={21} />
    </button>
  )
}
