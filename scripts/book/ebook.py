"""Versión ebook en PDF: portada + interior + contraportada, recortadas de la cubierta completa de KDP.

  python scripts/book/ebook.py <interior.pdf> <cubierta.pdf> <salida.pdf>

La cubierta es contraportada | lomo | portada (con sangrado). Cada panel mide lo mismo que una página del
interior (8,625 x 11,25 in con sangrado), así que se recorta en vector (sin rasterizar) a ese tamaño.
Conserva marcadores (corridos una página), folios lógicos (romanos y arábigos) y metadatos.
"""
import sys

import pymupdf


def main(interior_path: str, cover_path: str, out_path: str) -> None:
    interior = pymupdf.open(interior_path)
    cover = pymupdf.open(cover_path)
    w, h = interior[0].rect.width, interior[0].rect.height
    cw = cover[0].rect.width
    back_clip = pymupdf.Rect(0, 0, w, h)
    front_clip = pymupdf.Rect(cw - w, 0, cw, h)

    book = pymupdf.open()
    front = book.new_page(width=w, height=h)
    front.show_pdf_page(front.rect, cover, 0, clip=front_clip)
    book.insert_pdf(interior)
    back = book.new_page(width=w, height=h)
    back.show_pdf_page(back.rect, cover, 0, clip=back_clip)
    # La caja blanca del código de barras (2 x 1,2 in, a 0,6 in del borde derecho y 0,475 in del inferior, con
    # sangrado) solo tiene sentido impresa: en el ebook se cubre con el fondo de tinta.
    x1, y1 = w - 0.6 * 72, h - 0.475 * 72
    back.draw_rect(pymupdf.Rect(x1 - 2 * 72 - 2, y1 - 1.2 * 72 - 2, x1 + 2, y1 + 2), color=None, fill=(0x11 / 255, 0x18 / 255, 0x27 / 255), overlay=True)

    # Marcadores: la portada y la contraportada al principio y al final; los del interior, una página después.
    toc = [[1, 'Portada', 1]] + [[lvl, title, page + 1] for lvl, title, page, *_ in interior.get_toc(simple=False)] + [[1, 'Contraportada', book.page_count]]
    book.set_toc([e[:3] for e in toc])

    # Folios lógicos: «Portada», los del interior corridos una página, y «Contraportada».
    labels = [{'startpage': 0, 'prefix': 'Portada', 'style': '', 'firstpagenum': 1}]
    for lab in interior.get_page_labels():
        labels.append({**lab, 'startpage': lab['startpage'] + 1})
    labels.append({'startpage': book.page_count - 1, 'prefix': 'Contraportada', 'style': '', 'firstpagenum': 1})
    book.set_page_labels(labels)

    meta = dict(interior.metadata)
    meta.update({'title': f"{meta.get('title') or 'Cálculo desde cero'}", 'author': 'Sergio Usma', 'producer': 'Chrome + PyMuPDF'})
    book.set_metadata({k: v for k, v in meta.items() if k in ('title', 'author', 'subject', 'keywords', 'creator', 'producer')})
    lang = interior.xref_get_key(interior.pdf_catalog(), 'Lang')
    if lang[0] != 'null':
        book.xref_set_key(book.pdf_catalog(), 'Lang', lang[1])
    # Abrir en la portada, a página completa.
    book.xref_set_key(book.pdf_catalog(), 'PageLayout', '/SinglePage')
    book.xref_set_key(book.pdf_catalog(), 'PageMode', '/UseOutlines')
    book.save(out_path, garbage=3, deflate=True)
    print(f'{out_path}: {book.page_count} páginas ({interior.page_count} del interior + portada + contraportada)')


if __name__ == '__main__':
    main(*sys.argv[1:4])
