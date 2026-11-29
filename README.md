# Cálculo Integral desde cero

App web 100 % estática (React + TypeScript + Vite) para aprender integrales, áreas y volúmenes de revolución partiendo de cero. Se usa igual en celular y en computador, es gratuita y no necesita servidor.

## Qué incluye

- **Ejercicios resueltos** línea por línea, con la explicación de cada paso, gráfica y comprobación en la Casio fx-570ES PLUS. Incluye dos ejercicios tipo de parcial final.
- **Práctica** en un solo recorrido: intentar el resultado, pedir pistas o ir paso a paso. Cada ejercicio tiene variantes ilimitadas (Parecido y Reto).
- **Campo de fórmulas** con teclado matemático: las respuestas se escriben como en el cuaderno.
- **Álgebra desde cero**: lecciones cortas con ejemplo, práctica y diagnóstico.
- **Modo examen** con reloj, marcado de cortes en la gráfica, rúbrica y un resumen de qué repasar.
- **Hoja de fórmulas** y tarjetas de repaso espaciado.
- **Plan y progreso**, guardados solo en el navegador.
- **Python** por ejercicio (SymPy), ejecutable en el navegador la primera vez con internet.
- **Agente de IA opcional**, con código de acceso o clave de API propia.
- **Sin conexión**: la primera visita guarda la app completa.

El diseño se describe en [DESIGN.md](DESIGN.md) y las decisiones de producto y vocabulario en [PRODUCT.md](PRODUCT.md).

## Desarrollo

```bash
npm install
npm run dev      # servidor local (añade `-- --host` para abrirla desde el celular en la misma red)
npm test         # comprueba numéricamente las variantes, los textos y los casos límite
npm run build    # genera dist/, incluida la lista de archivos para usarla sin conexión

# Verificar los scripts de Python generados con Python real (requiere: pip install sympy)
PY_OUT=py-scripts.json npx vitest run scripts/export-python.test.ts
python scripts/verify-python.py py-scripts.json

# Pruebas de interfaz en Edge (Windows; requieren `npx vite preview --port 4173`)
node scripts/e2e-ui.mjs <carpeta>      # examen, práctica y panel del agente
node scripts/e2e-stage3.mjs <carpeta>  # fórmulas, tarjetas, álgebra y modo sin conexión
node scripts/e2e-pyodide.mjs           # ejecuta Python dentro del navegador
```

## Publicar

El repositorio ya tiene el flujo `.github/workflows/deploy.yml`: **cada push a `main` publica en GitHub Pages** (instala, pasa las pruebas, compila y despliega). En GitHub, **Settings → Pages → Source** debe ser “GitHub Actions”.

La app usa rutas con `#` y `base: './'`, así que funciona con cualquier nombre de repositorio.

### Agente de IA

`VITE_AGENT_PROXY_URL` (archivo `.env`) es la dirección pública del intermediario de la carpeta `proxy/`. No es una clave: la clave vive solo en ese intermediario. No pongas claves en `.env`, porque está dentro del repositorio.
