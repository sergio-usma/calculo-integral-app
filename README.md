# Cálculo desde cero

App web 100 % estática (React + TypeScript + Vite) para aprender cálculo partiendo de cero, en tres módulos: **Pre-cálculo**, **Cálculo I** (diferencial) y **Cálculo II** (integral). Se usa igual en celular y en computador, es gratuita y no necesita servidor.

## Qué incluye

- **Ejercicios resueltos** línea por línea, con la explicación de cada paso, gráfica y, si lo activas, ideas para comprobar cada paso en la Casio fx-570ES PLUS. Una ruta (`/ruta`) ordena todo el temario de cero a integrales. **Graficar** (`/graficar`) dibuja y calcula funciones en el plano, sólidos de revolución, superficies y curvas paramétricas, con siete vistas (cuatro isométricas) descargables. Cálculo I: límites, continuidad, derivada por definición (con la secante que se vuelve tangente), rectas, reglas, extremos, optimización, implícita, razones relacionadas y L’Hôpital. Cálculo II: antiderivadas, sumas de Riemann, integral definida y Teorema Fundamental, técnicas de integración (incluidas las potencias de seno y coseno), integrales impropias, áreas, volúmenes, longitud de arco y trabajo, con dos ejercicios tipo de parcial final.
- **Práctica** en un solo recorrido: intentar el resultado, pedir pistas o ir paso a paso. Cada ejercicio tiene variantes ilimitadas (Parecido y Reto).
- **Campo de fórmulas** con teclado matemático: las respuestas se escriben como en el cuaderno.
- **Pre-cálculo**: 85 lecciones en 17 módulos, desde el lenguaje matemático y los conjuntos hasta fracciones con MCM, números grandes, atajos, factorización, radicales, plano cartesiano y cortes, funciones y gráficas, polinomios, exponenciales y logaritmos, trigonometría con sus identidades y un puente a límites, derivada e integral. Cada lección trae la idea, una ilustración interactiva propia (recta numérica, barras de fracciones, árbol de factores, rectángulo que se factoriza, balanza, plano, círculo unitario, máquina de funciones, triángulo cualquiera…), reglas, ejemplo revelable, errores frecuentes, práctica con pistas, mini reto, el puente a Cálculo y una tarjeta resumen. Pensada también para estudiantes con TDAH: modo enfoque (una parte a la vez), letra grande, diagnóstico que arma la ruta, repaso espaciado de lo fallado, repaso exprés y glosario flotante. Además, ejercicios con variantes para analizar rectas, parábolas, raíces y racionales, construir cuadráticas, resolver problemas, circunferencias y producto cartesiano.
- **Modo examen** con reloj para Cálculo I y Cálculo II (este último con marcado de cortes en la gráfica, rúbrica y resumen de qué repasar).
- **Final Boss** (oculto por ahora en la versión publicada, ver `src/features.ts`): una región girada sobre los dos ejes, con intento y pistas, paso a paso línea por línea con el agente, laboratorio 3D (arandelas y capas cilíndricas, colores por superficie, giro continuo), comparación de resultados, el mismo sólido en GeoGebra 3D e informe para guardar como PDF.
- **Consultar**: conceptos, catálogo de funciones, tablas de derivadas e integrales y fórmulas, con filtro por módulo y tarjetas de repaso espaciado.
- **Plan y progreso**, guardados solo en el navegador.
- **Python** por ejercicio (SymPy), ejecutable en el navegador la primera vez con internet.
- **Agente de IA opcional**, de acceso público y limitado a dudas de Cálculo; o con clave de API propia.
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
node scripts/e2e-final.mjs <carpeta>   # Final Boss: 3D, GeoGebra (con internet) e informe; compila antes con VITE_FINAL_BOSS=1
```

El 3D usa [three.js](https://threejs.org) (licencia MIT). La parte de GeoGebra se carga desde geogebra.org solo cuando se pide: Made with GeoGebra®, gratuito para uso no comercial según [su licencia](https://www.geogebra.org/license).

## Publicar

El repositorio ya tiene el flujo `.github/workflows/deploy.yml`: **cada push a `main` publica en GitHub Pages** (instala, pasa las pruebas, compila y despliega). En GitHub, **Settings → Pages → Source** debe ser “GitHub Actions”.

La app usa rutas con `#` y `base: './'`, así que funciona con cualquier nombre de repositorio.

### Agente de IA

`VITE_AGENT_PROXY_URL` (archivo `.env`) es la dirección pública del intermediario de la carpeta `proxy/`. No es una clave: la clave vive solo en ese intermediario. No pongas claves en `.env`, porque está dentro del repositorio.

El agente incluido no pide código. La protección está en `proxy/worker.ts`: él pone las instrucciones (`src/agent/system.ts`), un filtro previo rechaza lo que no sea de la materia, lo que envía el navegador se trata como datos y hay límites por minuto y por día (`proxy/wrangler.toml`). Ningún filtro de IA es infalible y el control de origen se puede falsificar: por eso los topes. Con clave propia no hay blindaje, porque se habla directo con el proveedor.

Los cambios en `proxy/` o en `src/agent/system.ts` no se publican con la app: hay que desplegar el Worker (`cd proxy` y `npx wrangler deploy`).
