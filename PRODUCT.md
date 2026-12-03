# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Público general: cualquier estudiante de cálculo que llegue al enlace. La app supone que parte de cero (sin base fuerte de álgebra), que le cuesta retener y mantener la atención (posible TDAH) y que lee en español.

Estudia en celular y en computador por igual.

## Product Purpose

Llevar a esa persona desde el álgebra base hasta resolver por su cuenta límites, derivadas y sus aplicaciones, integrales, áreas y volúmenes de revolución. Cubre dos usos:

- una ruta de curso completo, para todo el semestre;
- un repaso intensivo antes de un examen.

El éxito es que resuelva una variante nueva sin mirar la solución.

## Positioning

Cada ejercicio resuelto es a la vez un procedimiento línea por línea y un generador: variantes ilimitadas y verificadas del mismo ejercicio, con gráfica, versión en Python y teclas exactas para comprobarlo en la Casio fx-570ES PLUS.

## Operating Context

- Se estudia en bloques cortos (15 minutos de trabajo y 3 de pausa).
- Se resuelve a mano en papel; la calculadora Casio fx-570ES PLUS sirve para verificar.
- El recorrido va de ver un ejercicio resuelto, a practicar variantes y al modo examen con temporizador.
- Los ejercicios base provienen de talleres y guías de curso (reescritos) y de dos ejercicios tipo de parcial final.

## Capabilities and Constraints

Funciones actuales:

- ejercicios resueltos de Cálculo I (límites, continuidad, derivada por definición, rectas, reglas, extremos, optimización, implícita, razones relacionadas, L’Hôpital) y de Cálculo II (integrales, áreas, volúmenes por discos y arandelas, ejercicios de parcial), con visor de pasos tipo depurador y breakpoints; las familias se registran en `src/courses.ts`;
- secante interactiva que se vuelve tangente;
- práctica con variantes y niveles de dificultad;
- gráficas interactivas;
- versión en Python (SymPy) por ejercicio, ejecutable en el navegador con Pyodide;
- práctica en un solo recorrido: intentar el resultado, pistas graduadas y paso a paso;
- modo examen: Cálculo II con marcado en la gráfica y rúbrica; Cálculo I con un punto por respuesta;
- Casio fx-570ES PLUS como modo acompañante: ideas plegadas, paso por paso, y una guía de teclas en Consultar;
- Graficar: calculadora de gráficas 2D y 3D de cualquier función (curvas y áreas, sólidos de revolución con volumen, superficies z = f(x, y), curvas y superficies paramétricas) con teclado matemático, siete vistas descargables y hoja de vistas;
- ruta de aprendizaje única, de Pre-cálculo a integrales, con avance por unidad;
- Cálculo II completo: antiderivadas, Riemann, integral definida y Teorema Fundamental, técnicas, impropias, áreas, volúmenes, longitud de arco y trabajo;
- Consultar: conceptos, catálogo de funciones, tablas de derivadas e integrales y fórmulas, con filtro por módulo y tarjetas de repaso espaciado;
- Pre-cálculo completo (17 módulos, 85 lecciones con ilustraciones interactivas, errores frecuentes, mini reto y puente a Cálculo), con diagnóstico que arma la ruta, modo enfoque y letra grande, repaso espaciado, repaso exprés y glosario flotante; y ejercicios de análisis de funciones con práctica;
- las opciones múltiples salen en orden sin patrón, fijo para cada variante;
- lista de verificación y errores frecuentes en derivada por definición y rectas;
- plan de estudio, progreso y racha;
- agente de IA opcional, citando líneas: el incluido es público y solo responde sobre Cálculo y los ejercicios de la app; también admite la API key del propio usuario;
- sección **Final Boss**: un examen de volúmenes resuelto (la región entre $y=4$, $y=4-x^2$ y $x=2$ girada sobre los dos ejes), con intento y pistas, visor de pasos línea por línea citable por el agente, laboratorio 3D propio (three.js), comparación, GeoGebra 3D e informe imprimible;
- funcionamiento sin conexión tras la primera visita (menos el agente, Python y GeoGebra). GeoGebra se carga de geogebra.org: uso no comercial y con atribución.

Restricciones:

- Gratis y sin servidor: sitio estático (React, TypeScript, Vite, KaTeX), publicable en GitHub Pages con rutas `#` y `base: './'`.
- La clave de IA vive solo en el navegador. El progreso se guarda en el navegador; no hay cuentas.
- `proxy/` contiene un worker de Cloudflare relacionado con el agente de IA; la app no debe depender de un servidor para estudiar.
- Regla general: toda expresión, función, fórmula o símbolo matemático se muestra en LaTeX (KaTeX). `src/mathtext.test.ts` lo comprueba en ejercicios, álgebra y cheatsheet.
- Las respuestas matemáticas se escriben en un campo de fórmulas (MathLive) con teclado matemático propio, no como texto de código.
- Excepciones: las teclas físicas de la calculadora Casio, el código Python y las etiquetas dibujadas dentro de las gráficas.

La app es genérica: no nombra ninguna institución.

## Vocabulario

Un solo nombre para cada cosa, con trato de tú:

- **Ejercicios resueltos** (no "Taller").
- **Pre-cálculo**, **Cálculo I**, **Cálculo II** y **Consultar** son los nombres de las secciones.
- Niveles: **Base**, **Parecido A/B** (misma dificultad, otros números) y **Reto A/B**. En el parcial final: Parcial, Básico, Intermedio, Avanzado y Experto.
- **Hoja de fórmulas** (no "Cheatsheet") y **Tarjetas**.
- **Ajustes** para la pantalla de configuración; **clave de API** para el agente con proveedor propio.
- **Plan y progreso**.

## Brand Commitments

- Nombre actual: “Cálculo desde cero”.
- Tres módulos: **Pre-cálculo** (lo previo al cálculo), **Cálculo I** (diferencial) y **Cálculo II** (integral), más **Consultar** para lo común a todos.
- Idioma: español, trato de tú, con explicaciones para quien empieza.
- Sin institución asociada.

## Evidence on Hand

- Ejercicios, variantes y lecciones reales en `src/engine/`.
- Cheatsheet en `src/content/cheatsheet.ts`.
- Pruebas numéricas de las variantes en `src/*.test.ts` y verificación de los scripts de Python en `scripts/verify-python.py`.
- No hay testimonios, cifras de uso, resultados de aprobación ni aval institucional. No se deben inventar.

## Product Principles

1. **Una cosa a la vez.** El foco de quien estudia manda: un paso, un objetivo, pistas graduadas antes de la solución, bloques cortos.
2. **Intentar antes de mirar.** La app empuja a recordar y producir, no solo a leer.
3. **Partir de cero.** Ningún paso se da por sabido; siempre hay camino hacia el álgebra que falta.
4. **Gratis y autónoma.** Todo lo esencial funciona sin pagar, sin cuenta y sin servidor.
5. **Matemática comprobable.** Lo que la app afirma se puede verificar.

## Accessibility & Inclusion

Diseñar para dificultades de atención y memoria (posible TDAH). Experiencia completa tanto en pantalla angosta como en computador. No se ha fijado un estándar formal (por ejemplo, un nivel WCAG).
