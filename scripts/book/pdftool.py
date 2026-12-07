"""Herramienta de PDF del libro (PyMuPDF). La llama scripts/book/build-book.mjs.

  python pdftool.py scan <carpeta> <resumen.json>        -> imprime JSON: páginas, lecciones, rótulos y términos
  python pdftool.py assemble <plan.json>                  -> une, estampa folios y pestañas, valida y escribe el PDF final

Medidas en puntos (72 por pulgada). La página con sangrado mide 8,625 x 11,25 in = 621 x 810 pt.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

import pymupdf

PT = 72
PAGE_W, PAGE_H = 8.625 * PT, 11.25 * PT
BLEED = 0.125 * PT
SAFE = 0.375 * PT  # KDP: el texto a 0,375 in o más del corte (con sangrado)


def fold(s: str) -> str:
    return unicodedata.normalize('NFC', s).lower()


def scan(folder: str, summary_path: str) -> None:
    summary = json.loads(Path(summary_path).read_text(encoding='utf8'))
    units = summary['units']
    terms = summary['terms']
    out = {'pages': {}, 'lessons': {}, 'captions': {}, 'terms': {}}
    patterns = [(t['id'], re.compile(r'(?<![\wáéíóúñü])' + re.escape(fold(t['term'])) + r'(?![\wáéíóúñü])')) for t in terms]
    for u in units:
        doc = pymupdf.open(Path(folder) / f"{u['id']}.pdf")
        out['pages'][u['id']] = doc.page_count
        if u['kind'] == 'chapter':
            level2 = [e for e in doc.get_toc(simple=True) if e[0] == 2]
            for lesson, entry in zip(u['lessons'], level2):
                out['lessons'][lesson['n']] = [u['id'], entry[2] - 1]
            labels = {c['label'] for c in u['captions']}
            for i, page in enumerate(doc):
                text = page.get_text()
                for m in re.finditer(r'(Figura|Tabla) (\d+\.\d+)\.', text):
                    label = f'{m.group(1)} {m.group(2)}'
                    if label in labels and label not in out['captions']:
                        out['captions'][label] = [u['id'], i]
                low = fold(text.replace('­', '').replace('-\n', '').replace('\n', ' '))
                for tid, rx in patterns:
                    if rx.search(low):
                        out['terms'].setdefault(tid, []).append([u['id'], i])
        doc.close()
    print(json.dumps(out, ensure_ascii=False))


def hex_rgb(h: str):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def assemble(plan_path: str) -> None:
    plan = json.loads(Path(plan_path).read_text(encoding='utf8'))
    book = pymupdf.open()
    toc = []
    for u in plan['units']:
        src = pymupdf.open(u['file'])
        start = book.page_count
        book.insert_pdf(src)
        for _ in range(u['pad']):
            book.new_page(width=src[0].rect.width, height=src[0].rect.height)
        for level, title, local in u['toc']:
            toc.append([level, title, start + local + 1])
        src.close()

    # Folios, textos de pie y pestañas: una capa compuesta por Chrome con las fuentes del libro.
    overlay = pymupdf.open(plan['overlay'])
    assert overlay.page_count == book.page_count, f'la capa tiene {overlay.page_count} páginas y el libro {book.page_count}'
    for i, page in enumerate(book):
        page.show_pdf_page(page.rect, overlay, i, overlay=True)

    # Tamaño exacto: Chrome redondea a 621,12 pt; KDP espera 8,625 x 11,25 in.
    for page in book:
        r = pymupdf.Rect(0, 0, PAGE_W, PAGE_H)
        page.set_mediabox(r)
        page.set_cropbox(r)

    book.set_toc(toc)
    book.set_page_labels(plan['labels'])
    meta = plan['metadata']
    book.set_metadata({
        'title': meta['title'],
        'author': meta['author'],
        'subject': meta['subject'],
        'keywords': meta['keywords'],
        'creator': 'Cálculo desde cero: motor de impresión de la app',
        'producer': 'Chrome + PyMuPDF',
    })
    book.xref_set_key(book.pdf_catalog(), 'Lang', pymupdf.get_pdf_str(meta['lang']))
    out = plan['out']
    book.save(out, garbage=3, deflate=True)
    book.close()
    print(json.dumps(validate(out, plan), ensure_ascii=False, indent=1))


def validate(path: str, plan: dict) -> dict:
    """Revisión de lo que KDP rechaza o advierte, sobre el PDF ya escrito."""
    doc = pymupdf.open(path)
    issues, warnings = [], []
    n = doc.page_count
    if not 72 <= n <= 600:
        issues.append(f'{n} páginas: el color estándar de KDP admite de 72 a 600.')
    for i, page in enumerate(doc):
        w, h = page.rect.width, page.rect.height
        if abs(w - PAGE_W) > 0.5 or abs(h - PAGE_H) > 0.5:
            issues.append(f'Página {i + 1}: mide {w:.2f} x {h:.2f} pt.')
    # Fuentes incrustadas.
    for i in range(n):
        for f in doc[i].get_fonts(full=True):
            if f[1] == 'n/a' or not f[0]:
                continue
            ext = f[1]
            if ext in ('', 'n/a'):
                issues.append(f'Página {i + 1}: fuente sin incrustar ({f[3]}).')
    # Texto dentro de la zona segura (las páginas a sangre y las pestañas no llevan texto fuera de ella).
    trim = pymupdf.Rect(0, BLEED, 0, PAGE_H - BLEED)
    for i, page in enumerate(doc):
        right = (i % 2) == 0  # página 1 = derecha
        x0 = 0 if right else BLEED
        x1 = PAGE_W - BLEED if right else PAGE_W
        safe = pymupdf.Rect(x0 + SAFE, trim.y0 + SAFE, x1 - SAFE, trim.y1 - SAFE)
        # El lomo no lleva sangrado: ahí la zona segura es el margen interior mínimo de KDP (0,75 in para 501-600 págs.).
        for b in page.get_text('blocks'):
            r = pymupdf.Rect(b[:4])
            if not b[4].strip() or r.is_empty:
                continue
            if not safe.contains(r):
                issues.append(f'Página {i + 1}: texto fuera de la zona segura en {tuple(round(v) for v in r)}: «{b[4].strip()[:40]}».')
                break
    # Capítulos: empiezan en impar y terminan en par.
    for u in plan['units']:
        if u['kind'] == 'chapter':
            if u['first'] % 2 != 1:
                issues.append(f"El capítulo {u['id']} empieza en la página {u['first']} (par).")
            if (u['first'] + u['pages'] + u['pad'] - 1) % 2 != 0:
                issues.append(f"El capítulo {u['id']} termina en página impar.")
    todo = sum(page.get_text().count('[COMPLETAR]') for page in doc)
    if todo:
        warnings.append(f'{todo} marcadores [COMPLETAR] por llenar (dedicatoria, autores, prólogo, ISBN).')
    meta = doc.metadata
    report = {
        'archivo': path,
        'paginas': n,
        'tamano_pt': [round(doc[0].rect.width, 2), round(doc[0].rect.height, 2)],
        'autor': meta.get('author'),
        'titulo': meta.get('title'),
        'lomo_in': round(n * 0.002252, 3),
        'errores': issues[:60],
        'total_errores': len(issues),
        'avisos': warnings,
    }
    doc.close()
    return report


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'scan':
        scan(sys.argv[2], sys.argv[3])
    elif cmd == 'assemble':
        assemble(sys.argv[2])
    else:
        raise SystemExit(f'Orden desconocida: {cmd}')
