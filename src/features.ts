/* Interruptores de funciones. */

/** Final Boss (`#/final`). Oculto en la versión publicada: ni enlaces, ni rutas, ni sus archivos.
    En `npm run dev` se ve siempre. Para volver a publicarlo, añade `VITE_FINAL_BOSS=1` al archivo `.env`. */
export const FINAL_BOSS: boolean = import.meta.env.DEV || import.meta.env.VITE_FINAL_BOSS === '1'
