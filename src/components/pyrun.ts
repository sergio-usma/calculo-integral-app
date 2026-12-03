/* Ejecuta Python (SymPy) en el navegador con Pyodide, cargado bajo demanda desde un CDN. Corre en el mismo hilo
   aparte que la Calculadora (src/calc/worker.ts): la página no se congela y Python se descarga una sola vez. */
export { runPython } from '../calc/run'
