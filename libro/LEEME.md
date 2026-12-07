# Manuscrito «Cálculo desde cero» (Amazon KDP)

Tapa blanda, 8,5 × 11 in, color estándar, papel blanco, con sangrado. Todo sale del motor de impresión de la app.

## Regenerar

Con la app corriendo en desarrollo (`npx vite --port 5179`):

| Paso | Orden | Salida en `libro/salida/` |
|---|---|---|
| 1. Interior PDF (pasadas hasta que la paginación no cambia) | `node scripts/book/build-book.mjs` | `calculo-desde-cero-interior.pdf`, `informe-validacion.json` |
| 2. Datos y figuras para Word (300 ppp) | `node scripts/book/export-data.mjs` | `docx-data.json`, `figuras/`, `qr/` |
| 3. DOCX editable y plantilla | `python scripts/book/build-docx.py libro/salida/docx-data.json` | `calculo-desde-cero.docx`, `plantilla/calculo-desde-cero.dotx` |
| 4. Blindaje del XML | `python scripts/book/harden-docx.py libro/salida/calculo-desde-cero.docx libro/salida/plantilla/calculo-desde-cero.dotx` | informe JSON (código 1 si hay errores) |
| 5. Prueba con Word (abre sin reparar, actualiza campos, PDF de control) | `powershell -ExecutionPolicy Bypass -File scripts/book/word-check.ps1 <copia.docx>` | `<copia>.word-control.pdf` |
| 6. Cubierta completa (lomo = páginas × 0,002252 in) | `node portada/cubierta-kdp.mjs` | `calculo-desde-cero-cubierta.pdf` |

`BOOK_REUSE=1 node scripts/book/build-book.mjs` reutiliza las unidades ya compuestas y solo rehace contenido, listas e índice.

## Antes de subir a KDP

- Llenar los marcadores **[COMPLETAR]**: dedicatoria, biografías, prólogo, firma e ISBN (el de KDP, en la página de créditos). Están en `src/book/BookApp.tsx` / `src/book/texts.ts`; en Word, con el estilo `CDC-Marcador-COMPLETAR`.
- Confirmar autores y años de las obras de OpenStax en `src/content/book/bibliography.ts`.
- Si cambia el número de páginas, regenerar la cubierta (el lomo cambia).
- `portada/portada_01.jpg` mide 1792 × 2400 px (≈ 208 ppp a 8,625 in): KDP pide 300 ppp. Conviene exportarla de nuevo a 2588 × 3375 px o más.
- Publicar la rama de la app antes de imprimir: los QR de Cálculo I apuntan a pantallas que aún no están en `main`.

## Editar en Word

Instalar las fuentes Atkinson Hyperlegible y Barlow Condensed (`src/assets/fonts`, o Google Fonts). Al abrir, Word pregunta si actualiza los campos: sí (contenido, listas de figuras y tablas, leyendas, índice alfabético). Partes y capítulos usan Título 1 y Título 2 (alias `CDC-Parte` y `CDC-Capítulo`); el resto de estilos empieza por `CDC-`.
