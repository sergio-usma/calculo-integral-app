"""El libro «Cálculo desde cero» como DOCX editable para Word de Office 365, desde el mismo manifiesto que el PDF.

  python scripts/book/build-docx.py libro/salida/docx-data.json

Escribe:
  libro/salida/plantilla/calculo-desde-cero.dotx   plantilla con los estilos CDC-*
  libro/salida/calculo-desde-cero.docx             el libro, con ecuaciones nativas (OMML) y campos vivos

Matemática: LaTeX -> MathML (KaTeX, en export-data.mjs) -> OMML con MML2OMML.XSL de Office.
Campos: contenido (TOC), listas de figuras y tablas (TOC \\c), leyendas con SEQ, folios con PAGE, pie con
STYLEREF e índice alfabético con XE + INDEX. Word los recalcula al abrir (w:updateFields).
"""
import copy
import json
import re
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Emu, Inches, Mm, Pt, RGBColor
from lxml import etree

MML2OMML = Path(r'C:/Program Files/Microsoft Office/root/Office16/MML2OMML.XSL')
M_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math'

INK = RGBColor(0x11, 0x18, 0x27)
MUTED = RGBColor(0x4B, 0x55, 0x63)
MODULE = {
    'precalculo': ('0F766E', '0B5F58', 'D5F0EA'),
    'calculo-1': ('BE185D', 'A3154F', 'FBE3EE'),
    'calculo-2': ('3730A3', '3730A3', 'E4E3F8'),
    None: ('334155', '334155', 'E1E6EE'),
}
TONE = {
    'remember': ('Recuerda', '1F5FA8', 'E8F0FB'),
    'idea': ('Idea', '8A6100', 'FFF6D1'),
    'tip': ('Consejo', '2C6E3F', 'E8F3E6'),
    'warn': ('Cuidado', 'A8322E', 'FBEAE9'),
    'ok': ('Comprobado', '2C6E3F', 'E8F3E6'),
    'casio': ('Casio', '334155', 'EEF1F5'),
}
DISPLAY = 'Barlow Condensed'
SANS = 'Atkinson Hyperlegible'
SERIF = 'Cambria'

# ---------------------------------------------------------------- estilos


def set_font(style_or_run, name, size=None, bold=None, color=None, italic=None):
    f = style_or_run.font
    f.name = name
    rpr = style_or_run.element.get_or_add_rPr()
    fonts = rpr.find(qn('w:rFonts'))
    if fonts is None:
        fonts = OxmlElement('w:rFonts')
        rpr.insert(0, fonts)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'):
        fonts.set(qn(a), name)
    if size is not None:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if italic is not None:
        f.italic = italic
    if color is not None:
        f.color.rgb = color


def alias(style, name):
    """Alias de un estilo integrado (w:aliases): Word lo muestra como «Título 2,CDC-Capítulo»."""
    el = style.element
    for old in el.findall(qn('w:aliases')):
        el.remove(old)
    a = OxmlElement('w:aliases')
    a.set(qn('w:val'), name)
    el.find(qn('w:name')).addnext(a)


def para_style(doc, name, base='Normal', font=SERIF, size=11, bold=False, color=INK, before=0, after=4, line=1.15, align=None, keep_next=False, outline=None, italic=False, indent=None, hanging=None):
    styles = doc.styles
    st = styles[name] if name in [s.name for s in styles] else styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
    if base and st.name != base:
        st.base_style = styles[base]
    set_font(st, font, size, bold, color, italic)
    pf = st.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line
    pf.keep_with_next = keep_next
    pf.widow_control = True
    if align is not None:
        pf.alignment = align
    if indent is not None:
        pf.left_indent = indent
    if hanging is not None:
        pf.first_line_indent = -hanging
    if outline is not None:
        ppr = st.element.get_or_add_pPr()
        for old in ppr.findall(qn('w:outlineLvl')):
            ppr.remove(old)
        ol = OxmlElement('w:outlineLvl')
        ol.set(qn('w:val'), str(outline))
        ppr.append(ol)
    st.quick_style = True
    return st


def char_style(doc, name, font=None, bold=None, color=None, highlight=None, size=None):
    st = doc.styles.add_style(name, WD_STYLE_TYPE.CHARACTER)
    if font:
        set_font(st, font, size, bold, color)
    else:
        if bold is not None:
            st.font.bold = bold
        if color is not None:
            st.font.color.rgb = color
    if highlight:
        rpr = st.element.get_or_add_rPr()
        shd = OxmlElement('w:shd')
        shd.set(qn('w:val'), 'clear')
        shd.set(qn('w:color'), 'auto')
        shd.set(qn('w:fill'), highlight)
        rpr.append(shd)
    return st


def build_styles(doc):
    normal = doc.styles['Normal']
    set_font(normal, SERIF, 11, color=INK)
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.15
    # Idioma del documento: español de Colombia.
    rpr = normal.element.get_or_add_rPr()
    lang = OxmlElement('w:lang')
    lang.set(qn('w:val'), 'es-CO')
    lang.set(qn('w:eastAsia'), 'es-CO')
    lang.set(qn('w:bidi'), 'ar-SA')
    rpr.append(lang)

    para_style(doc, 'CDC-Cuerpo', font=SERIF, size=11, after=5, line=1.2)
    para_style(doc, 'CDC-Prosa', base='CDC-Cuerpo', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    # Títulos sobre los de Word, para que el panel de navegación y la tabla de contenidos los reconozcan.
    para_style(doc, 'Heading 1', font=DISPLAY, size=60, bold=True, color=INK, before=0, after=12, line=0.95, keep_next=True, outline=0)
    para_style(doc, 'Heading 2', font=DISPLAY, size=40, bold=True, color=INK, before=0, after=10, line=0.95, keep_next=True, outline=1)
    para_style(doc, 'Heading 3', font=SANS, size=16, bold=True, color=INK, before=6, after=6, line=1.1, keep_next=True, outline=2)
    para_style(doc, 'Heading 4', font=SANS, size=14, bold=True, color=INK, before=12, after=4, line=1.1, keep_next=True, outline=3)
    para_style(doc, 'Heading 5', font=SANS, size=12, bold=True, color=INK, before=8, after=3, line=1.1, keep_next=True, outline=4)
    # Partes y capítulos usan los títulos de Word (así la leyenda «Figura 5.3» se reinicia en cada capítulo
    # con SEQ \s 2 y el pie los cita con STYLEREF); en la galería aparecen con su alias CDC-.
    alias(doc.styles['Heading 1'], 'CDC-Parte')
    alias(doc.styles['Heading 2'], 'CDC-Capítulo')
    doc.styles['Heading 2'].font.all_caps = True
    para_style(doc, 'CDC-Lección', base='Heading 3', font=SANS, size=16, bold=True, outline=2)
    para_style(doc, 'CDC-Sección', base='Heading 4', font=SANS, size=14, bold=True, outline=3)
    para_style(doc, 'CDC-Subtítulo', base='Heading 5', font=SANS, size=12, bold=True, outline=4)
    para_style(doc, 'CDC-Título-preliminar', base='Heading 1', font=DISPLAY, size=30, bold=True, after=14, outline=0)
    para_style(doc, 'CDC-Antetítulo', font=DISPLAY, size=14, bold=True, color=MUTED, after=4, keep_next=True)
    para_style(doc, 'CDC-Paso', font=SANS, size=11.5, bold=True, before=8, after=2, keep_next=True)
    para_style(doc, 'CDC-Porqué', base='CDC-Cuerpo', size=10.5, after=3, keep_next=True)
    para_style(doc, 'CDC-Enunciado', base='CDC-Cuerpo', size=13, align=WD_ALIGN_PARAGRAPH.CENTER, before=4, after=4)
    para_style(doc, 'CDC-Ecuación', base='CDC-Cuerpo', size=12, after=2)
    para_style(doc, 'CDC-Nota-margen', font=SERIF, size=9.5, color=MUTED, after=0, line=1.1)
    para_style(doc, 'CDC-Número-línea', font=SANS, size=9, bold=True, color=MUTED, after=0, align=WD_ALIGN_PARAGRAPH.CENTER)
    para_style(doc, 'CDC-Recuadro', font=SERIF, size=10.5, after=2, line=1.15)
    para_style(doc, 'CDC-Ejemplo', base='CDC-Cuerpo', after=3)
    para_style(doc, 'CDC-Respuesta', base='CDC-Cuerpo', size=12, after=2)
    para_style(doc, 'CDC-Lista', base='CDC-Cuerpo', indent=Mm(7), hanging=Mm(7), after=3)
    para_style(doc, 'CDC-Figura', base='CDC-Cuerpo', align=WD_ALIGN_PARAGRAPH.CENTER, before=6, after=2, keep_next=True)
    para_style(doc, 'Caption', font=SANS, size=9.5, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER, after=8, italic=False)
    para_style(doc, 'CDC-Leyenda', base='Caption', font=SANS, size=9.5, color=MUTED, align=WD_ALIGN_PARAGRAPH.CENTER, after=8)
    para_style(doc, 'CDC-Fuentes', font=SANS, size=9, color=MUTED, before=6, after=4)
    para_style(doc, 'CDC-Bibliografía', base='CDC-Cuerpo', indent=Inches(0.5), hanging=Inches(0.5), after=6)
    para_style(doc, 'CDC-Glosario', base='CDC-Cuerpo', after=4)
    para_style(doc, 'CDC-Pie', font=SANS, size=9, color=MUTED, after=0)
    para_style(doc, 'CDC-Créditos', font=SANS, size=9.5, after=5, line=1.25)
    para_style(doc, 'CDC-Portada-título', font=DISPLAY, size=66, bold=True, after=10, line=0.9)
    para_style(doc, 'CDC-Portada-subtítulo', font=SANS, size=15, color=MUTED, after=18, line=1.3)
    para_style(doc, 'CDC-Portada-autores', font=SANS, size=16, bold=True, before=120, after=4)
    para_style(doc, 'CDC-Dedicatoria', font=SERIF, size=13, italic=True, align=WD_ALIGN_PARAGRAPH.RIGHT, before=180)
    for lvl, (size, bold, ind) in enumerate([(13, True, 0), (11, True, 0), (10, False, 9)], start=1):
        para_style(doc, f'TOC {lvl}', font=SANS, size=size, bold=bold, before=6 if lvl < 3 else 0, after=2, indent=Mm(ind))
    para_style(doc, 'Table of Figures', font=SANS, size=10, after=2)
    para_style(doc, 'Index 1', font=SANS, size=10, after=0, indent=Mm(4), hanging=Mm(4))
    para_style(doc, 'Index Heading', font=DISPLAY, size=14, bold=True, before=8, after=2)
    char_style(doc, 'CDC-Marcador-COMPLETAR', font=SANS, bold=True, color=RGBColor(0x6B, 0x4A, 0x00), highlight='FFF1B8')
    char_style(doc, 'CDC-Rótulo', font=SANS, bold=True)


# ---------------------------------------------------------------- matemática

class MathConverter:
    def __init__(self, table: dict):
        self.table = table
        self.xslt = etree.XSLT(etree.parse(str(MML2OMML)))
        self.cache = {}
        self.failed = []

    def omml(self, tex: str):
        tex = tex.strip()
        if tex in self.cache:
            return copy.deepcopy(self.cache[tex])
        mml = self.table.get(tex)
        node = None
        if mml:
            try:
                root = etree.fromstring(mml.encode('utf8'))
                # KaTeX añade la anotación con el LaTeX original: Word no la necesita.
                for ann in root.iter('{http://www.w3.org/1998/Math/MathML}annotation'):
                    ann.getparent().remove(ann)
                res = self.xslt(root)
                node = res.getroot()
            except Exception as e:  # noqa: BLE001
                self.failed.append((tex, str(e)))
        if node is None:
            self.failed.append((tex, 'sin MathML'))
        self.cache[tex] = node
        return copy.deepcopy(node)


# ---------------------------------------------------------------- utilidades de párrafo

def shade(cell_or_par_pr, fill):
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill)
    cell_or_par_pr.append(shd)


def add_field(par, instr: str, cached: str = '', style=None):
    """Campo complejo de Word (fldChar begin / instrText / separate / resultado / end)."""
    def run_with(el):
        r = OxmlElement('w:r')
        if style:
            rpr = OxmlElement('w:rPr')
            rs = OxmlElement('w:rStyle')
            rs.set(qn('w:val'), style)
            rpr.append(rs)
            r.append(rpr)
        r.append(el)
        par._p.append(r)
        return r
    b = OxmlElement('w:fldChar')
    b.set(qn('w:fldCharType'), 'begin')
    run_with(b)
    it = OxmlElement('w:instrText')
    it.set(qn('xml:space'), 'preserve')
    it.text = f' {instr} '
    run_with(it)
    s = OxmlElement('w:fldChar')
    s.set(qn('w:fldCharType'), 'separate')
    run_with(s)
    t = OxmlElement('w:t')
    t.set(qn('xml:space'), 'preserve')
    t.text = cached
    run_with(t)
    e = OxmlElement('w:fldChar')
    e.set(qn('w:fldCharType'), 'end')
    run_with(e)


INLINE = re.compile(r'(\$\$[^$]+\$\$|\$[^$\n]+\$|\*\*[^*]+\*\*|\*[^*\n]+\*|\[COMPLETAR\][^\n.]*)')


class Writer:
    def __init__(self, doc, math: MathConverter, data: dict):
        self.doc = doc
        self.math = math
        self.data = data
        self.module = None
        self.figures = data['figures']
        self.qrs = data['qrs']

    # -- texto con **negrita**, *cursiva* y $LaTeX$ dentro de un párrafo
    def inline(self, par, md: str, bold=False):
        md = md.replace('\\\\', '\\') if False else md
        for piece in INLINE.split(md):
            if not piece:
                continue
            if piece.startswith('$$') or (piece.startswith('$') and piece.endswith('$') and len(piece) > 1):
                tex = piece.strip('$')
                node = self.math.omml(tex)
                if node is not None:
                    par._p.append(node)
                else:
                    par.add_run(tex)
            elif piece.startswith('**'):
                self.inline_run(par, piece[2:-2], bold=True)
            elif piece.startswith('*') and piece.endswith('*'):
                r = par.add_run(piece[1:-1])
                r.italic = True
                r.bold = bold or None
            elif piece.startswith('[COMPLETAR]'):
                par.add_run(piece, style='CDC-Marcador-COMPLETAR')
            else:
                r = par.add_run(piece)
                if bold:
                    r.bold = True

    def inline_run(self, par, md, bold):
        # Negrita que puede llevar matemática adentro.
        for piece in re.split(r'(\$[^$\n]+\$)', md):
            if not piece:
                continue
            if piece.startswith('$'):
                node = self.math.omml(piece.strip('$'))
                if node is not None:
                    par._p.append(node)
                    continue
            r = par.add_run(piece)
            r.bold = bold

    def para(self, md: str = '', style='CDC-Cuerpo', container=None):
        p = (container or self.doc).add_paragraph(style=style)
        if md:
            self.inline(p, md)
        return p

    def markdown(self, md: str, style='CDC-Cuerpo', container=None):
        """Markdown de la app: párrafos, listas con «- », y $$…$$ en su renglón."""
        blocks = re.split(r'\n\s*\n', md.strip())
        for b in blocks:
            lines = b.split('\n')
            if all(l.lstrip().startswith(('- ', '* ')) for l in lines if l.strip()):
                for l in lines:
                    if l.strip():
                        p = self.para('', 'CDC-Lista', container)
                        p.add_run('•\t')
                        self.inline(p, l.lstrip()[2:])
            elif b.strip().startswith('$$') and b.strip().endswith('$$'):
                p = self.para('', 'CDC-Ecuación', container)
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                self.inline(p, b.strip())
            else:
                self.para(' '.join(l.strip() for l in lines), style, container)

    def equation(self, tex: str, style='CDC-Ecuación', container=None, align=None):
        p = (container or self.doc).add_paragraph(style=style)
        node = self.math.omml(tex)
        if node is not None:
            # En su propio renglón: oMathPara para que Word la trate como ecuación de presentación.
            para_el = OxmlElement('m:oMathPara')
            para_el.append(node)
            p._p.append(para_el)
        else:
            p.add_run(tex)
        if align is not None:
            p.alignment = align
        return p

    # -- tablas auxiliares
    def box(self, fill=None, border=None, left_border=None, width=Inches(7.025), container=None):
        t = (container or self.doc).add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        t.autofit = False
        cell = t.cell(0, 0)
        cell.width = width
        tcpr = cell._tc.get_or_add_tcPr()
        borders = OxmlElement('w:tcBorders')
        for side in ('top', 'left', 'bottom', 'right'):
            el = OxmlElement(f'w:{side}')
            color = left_border if (side == 'left' and left_border) else border
            if color:
                el.set(qn('w:val'), 'single')
                el.set(qn('w:sz'), '18' if side == 'left' and left_border else '6')
                el.set(qn('w:color'), color)
            else:
                el.set(qn('w:val'), 'nil')
            borders.append(el)
        tcpr.append(borders)
        if fill:
            shade(tcpr, fill)
        mar = OxmlElement('w:tcMar')
        for side, v in (('top', 80), ('bottom', 80), ('left', 140), ('right', 140)):
            el = OxmlElement(f'w:{side}')
            el.set(qn('w:w'), str(v))
            el.set(qn('w:type'), 'dxa')
            mar.append(el)
        tcpr.append(mar)
        # La celda nace con un párrafo vacío: se usa como primer párrafo.
        return cell

    def first_or_new(self, cell, style):
        p = cell.paragraphs[0]
        if p.text or len(p._p) > 1:
            return cell.add_paragraph(style=style)
        p.style = self.doc.styles[style]
        return p

    def spacer(self, container=None):
        p = (container or self.doc).add_paragraph(style='CDC-Cuerpo')
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.line_spacing = 0.6
        return p

    def lines(self, lines, notes=None, start=1, container=None):
        """Líneas numeradas: nota al margen | número | ecuación (tabla sin bordes)."""
        if not lines:
            return
        show_notes = bool(notes) and any((n or '').strip() for n in notes)
        cols = 3 if show_notes else 2
        t = (container or self.doc).add_table(rows=len(lines), cols=cols)
        t.autofit = False
        widths = [Mm(56), Mm(9), Mm(113)] if show_notes else [Mm(9), Mm(169)]
        for i, tex in enumerate(lines):
            row = t.rows[i]
            for j, w in enumerate(widths):
                row.cells[j].width = w
            c = 0
            if show_notes:
                note = (notes[i] if i < len(notes) else '') or ''
                p = self.first_or_new(row.cells[0], 'CDC-Nota-margen')
                self.inline(p, note)
                c = 1
            p = self.first_or_new(row.cells[c], 'CDC-Número-línea')
            p.add_run(str(start + i))
            p = row.cells[c + 1].paragraphs[0]
            p.style = self.doc.styles['CDC-Ecuación']
            node = self.math.omml(tex)
            if node is not None:
                p._p.append(node)
            else:
                p.add_run(tex)
        # Línea fina a la izquierda del número, como en el PDF.
        return t

    def image(self, path, width_in, container=None):
        p = (container or self.doc).add_paragraph(style='CDC-Figura')
        p.add_run().add_picture(str(path), width=Inches(width_in))
        return p

    def caption(self, kind: str, label: str, text: str, container=None):
        """Leyenda numerada: «Figura 5.» + SEQ Figura (se reinicia en cada capítulo) + «. » + texto."""
        p = (container or self.doc).add_paragraph(style='CDC-Leyenda')
        word = 'Figura' if kind == 'figura' else 'Tabla'
        chapter, n = label.split(' ')[1].split('.')
        r = p.add_run(f'{word} {chapter}.')
        r.style = self.doc.styles['CDC-Rótulo']
        add_field(p, f'SEQ {word} \\s 2 \\* ARABIC', n, style='CDC-Rótulo')
        r = p.add_run('. ')
        r.style = self.doc.styles['CDC-Rótulo']
        self.inline(p, text)
        return p

    # ---------------------------------------------------------------- bloques del esquema de impresión
    def blocks(self, blocks, container=None, depth=0):
        for b in blocks:
            getattr(self, f"b_{b['t']}", self.b_unknown)(b, container, depth)

    def b_unknown(self, b, container, depth):
        self.para(f"[{b['t']}]", container=container)

    def b_section(self, b, container, depth):
        if b.get('title'):
            p = self.para('', 'CDC-Sección', container)
            self.inline(p, b['title'])
        self.blocks(b['blocks'], container, depth + 1)

    def b_heading(self, b, container, depth):
        p = self.para('', 'CDC-Subtítulo', container)
        self.inline(p, b['text'])

    def b_text(self, b, container, depth):
        self.markdown(b['md'], container=container)

    def b_prose(self, b, container, depth):
        self.markdown(b['md'], 'CDC-Prosa', container)

    def b_math(self, b, container, depth):
        self.equation(b['tex'], 'CDC-Enunciado' if b.get('statement') else 'CDC-Ecuación', container, WD_ALIGN_PARAGRAPH.CENTER if b.get('statement') else None)

    def b_lines(self, b, container, depth):
        self.lines(b['lines'], b.get('notes'), b.get('start', 1), container)

    def b_steps(self, b, container, depth):
        n = b.get('start', 1)
        for k, s in enumerate(b['steps']):
            p = self.para('', 'CDC-Paso', container)
            p.add_run(f'{k + 1}  ')
            self.inline(p, s['title'])
            if s.get('why'):
                self.markdown(s['why'], 'CDC-Porqué', container)
            self.lines(s['lines'], s.get('notes'), n, container)
            n += len(s['lines'])
            for key in ('remember', 'idea', 'tip', 'warn'):
                if s.get(key):
                    self.b_note({'tone': key, 'md': s[key]}, container, depth)

    def b_figure(self, b, container, depth):
        path = self.figures.get(b.get('id') or '')
        if path and Path(path['png']).exists():
            self.image(path['png'], min(6.6, path['w_in']), container)
        else:
            self.para('[Figura no disponible en esta versión]', 'CDC-Figura', container)
        if b.get('number'):
            self.caption('figura', b['number'], b['caption'], container)
        else:
            self.para(b['caption'], 'CDC-Leyenda', container)

    def b_figures(self, b, container, depth):
        for f in b['items']:
            self.b_figure(f, container, depth)

    def b_table(self, b, container, depth):
        if b.get('number'):
            self.caption('tabla', b['number'], b.get('caption', ''), container)
        t = (container or self.doc).add_table(rows=1 + len(b['rows']), cols=len(b['head']))
        t.style = self.doc.styles['Table Grid']
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        fill = MODULE[self.module][2]
        for j, h in enumerate(b['head']):
            cell = t.cell(0, j)
            shade(cell._tc.get_or_add_tcPr(), fill)
            p = cell.paragraphs[0]
            p.style = self.doc.styles['CDC-Pie']
            self.inline(p, f'**{h}**')
        for i, row in enumerate(b['rows']):
            for j, c in enumerate(row):
                p = t.cell(i + 1, j).paragraphs[0]
                p.style = self.doc.styles['CDC-Cuerpo']
                if b.get('math') and j > 0 and c:
                    node = self.math.omml(c)
                    if node is not None:
                        p._p.append(node)
                        continue
                self.inline(p, c)
        # Encabezado repetido si la tabla cruza de página.
        trpr = t.rows[0]._tr.get_or_add_trPr()
        th = OxmlElement('w:tblHeader')
        trpr.append(th)
        self.spacer(container)

    def b_note(self, b, container, depth):
        name, line, fill = TONE[b['tone']]
        cell = self.box(fill=fill, left_border=line, container=container)
        p = self.first_or_new(cell, 'CDC-Recuadro')
        r = p.add_run(name + (f" · {b['label']}" if b.get('label') and b.get('label') != name else '') + '. ')
        r.bold = True
        r.font.color.rgb = RGBColor.from_string(line)
        md = b['md']
        first, *rest = re.split(r'\n\s*\n', md.strip()) if not md.lstrip().startswith('- ') else ['', md]
        if first:
            self.inline(p, first.replace('\n', ' '))
        for chunk in rest:
            self.markdown(chunk, 'CDC-Recuadro', cell)
        self.spacer(container)

    def b_boxes(self, b, container, depth):
        for n in b['items']:
            self.b_note(n, container, depth)

    def b_answer(self, b, container, depth):
        cell = self.box(fill='FFF1B8', border='8A6100', container=container)
        p = self.first_or_new(cell, 'CDC-Respuesta')
        r = p.add_run((b.get('label') or 'Resultado') + ':  ')
        r.bold = True
        node = self.math.omml(b['tex'])
        if node is not None:
            p._p.append(node)
        if b.get('extra'):
            self.markdown(b['extra'], 'CDC-Recuadro', cell)
        self.spacer(container)

    def b_list(self, b, container, depth):
        for i, item in enumerate(b['items']):
            p = self.para('', 'CDC-Lista', container)
            p.add_run(f'{i + 1}.\t' if b.get('ordered') else '•\t')
            self.inline(p, item.replace('\n', ' '))

    def b_keys(self, b, container, depth):
        self.para(f"**{b['title']}**: " + ' '.join(f'[{k}]' for k in b['keys']), container=container)

    def b_workspace(self, b, container, depth):
        pass

    def b_example(self, b, container, depth):
        fg, text, tint = MODULE[self.module]
        cell = self.box(fill=tint, left_border=fg, container=container)
        p = self.first_or_new(cell, 'CDC-Antetítulo')
        r = p.add_run(b['label'].upper())
        r.font.color.rgb = RGBColor.from_string(text)
        self.blocks(b['blocks'], cell, depth + 1)
        self.spacer(container)

    def b_opener(self, b, container, depth):
        fg, text, tint = MODULE[self.module]
        t = (container or self.doc).add_table(rows=1, cols=2)
        t.autofit = False
        left, right = t.cell(0, 0), t.cell(0, 1)
        left.width, right.width = Mm(56), Mm(122)
        shade(left._tc.get_or_add_tcPr(), fg)
        shade(right._tc.get_or_add_tcPr(), tint)
        p = self.first_or_new(left, 'CDC-Pie')
        r = p.add_run(b['book'].upper())
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        r.bold = True
        p = left.add_paragraph(style='CDC-Pie')
        r = p.add_run(f"Capítulo {b['chapter']} · {b['chapterTitle']}")
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        p = left.add_paragraph(style='CDC-Antetítulo')
        r = p.add_run(b['lesson'])
        r.font.size = Pt(26)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        qr = self.qrs.get(b.get('href') or '')
        if qr and Path(qr).exists():
            p = left.add_paragraph(style='CDC-Pie')
            p.add_run().add_picture(qr, width=Mm(18))
        h = self.first_or_new(right, 'CDC-Lección')
        h.runs and None
        self.inline(h, b['title'])
        for run in h.runs:
            run.font.color.rgb = RGBColor.from_string(text)
        for term in self.data['xe'].get(b['lesson'], []):
            add_field(h, f'XE "{term}"')
        if b.get('goals'):
            p = right.add_paragraph(style='CDC-Pie')
            p.add_run('Al terminar podrás').bold = True
            for g in b['goals']:
                p = right.add_paragraph(style='CDC-Lista')
                p.add_run('•\t')
                self.inline(p, g)
        self.spacer(container)

    def b_sources(self, b, container, depth):
        p = self.para('', 'CDC-Fuentes', container)
        p.add_run('Fuentes: ').bold = True
        p.add_run('; '.join(f"{x['label']} ({re.sub(r'^https?://', '', x['url'])})" if x.get('url') else x['label'] for x in b['items']) + '.')

    def b_exercise(self, b, container, depth):
        t = (container or self.doc).add_table(rows=1, cols=2)
        t.autofit = False
        a, q = t.cell(0, 0), t.cell(0, 1)
        a.width, q.width = Mm(150), Mm(28)
        p = self.first_or_new(a, 'CDC-Paso')
        p.add_run(f"{b['n']}  ")
        self.inline(p, b['title'])
        self.equation(b['statement'], 'CDC-Enunciado', a, WD_ALIGN_PARAGRAPH.CENTER)
        if b.get('task'):
            self.markdown(b['task'], container=a)
        img = self.qrs.get(b.get('href') or '')
        p = self.first_or_new(q, 'CDC-Pie')
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if img and Path(img).exists():
            p.add_run().add_picture(img, width=Mm(20))
            q.add_paragraph('Paso a paso en la app', style='CDC-Pie').alignment = WD_ALIGN_PARAGRAPH.CENTER
        self.blocks(b.get('blocks', []), container, depth + 1)
        self.spacer(container)


# ---------------------------------------------------------------- secciones, pies y campos

def page_setup(section):
    section.page_width = Inches(8.625)
    section.page_height = Inches(11.25)
    section.top_margin = Inches(0.725)
    section.bottom_margin = Inches(0.875)
    section.left_margin = Inches(0.875)  # interior (lomo) con márgenes en espejo
    section.right_margin = Inches(0.725)  # exterior + sangrado
    section.header_distance = Inches(0.35)
    section.footer_distance = Inches(0.575)
    section.gutter = Inches(0)


def page_numbering(section, fmt=None, start=None):
    sectpr = section._sectPr
    for old in sectpr.findall(qn('w:pgNumType')):
        sectpr.remove(old)
    pg = OxmlElement('w:pgNumType')
    if fmt:
        pg.set(qn('w:fmt'), fmt)
    if start is not None:
        pg.set(qn('w:start'), str(start))
    sectpr.append(pg)


def footer_content(footer, outer_right: bool, running: bool):
    """Folio al exterior; en el interior, el capítulo en curso (STYLEREF)."""
    footer.is_linked_to_previous = False
    for p in footer.paragraphs[1:]:
        p._p.getparent().remove(p._p)
    p = footer.paragraphs[0]
    p.style = footer.part.document.styles['CDC-Pie'] if hasattr(footer.part, 'document') else p.style
    p.text = ''
    ppr = p._p.get_or_add_pPr()
    tabs = OxmlElement('w:tabs')
    tab = OxmlElement('w:tab')
    tab.set(qn('w:val'), 'right')
    tab.set(qn('w:pos'), str(int(7.025 * 1440)))
    tabs.append(tab)
    ppr.append(tabs)
    if outer_right:
        if running:
            add_field(p, 'STYLEREF 2', '')
        p.add_run('\t')
        add_field(p, 'PAGE', '1')
    else:
        add_field(p, 'PAGE', '2')
        if running:
            p.add_run('\t')
            add_field(p, 'STYLEREF 2', '')


def clear_footer(footer):
    footer.is_linked_to_previous = False
    for p in footer.paragraphs:
        p.text = ''


def new_section(doc, odd=True):
    sec = doc.add_section(WD_SECTION.ODD_PAGE if odd else WD_SECTION.NEW_PAGE)
    page_setup(sec)
    # Word copia la sección anterior: sin esto, cada sección volvería a empezar en el folio 1.
    for pg in sec._sectPr.findall(qn('w:pgNumType')):
        pg.attrib.pop(qn('w:start'), None)
    return sec


def page_break(doc):
    doc.add_paragraph(style='CDC-Cuerpo').add_run().add_break(WD_BREAK.PAGE)


def doc_settings(doc, update_fields=True):
    """Espejo, pies pares/impares, campos que se actualizan al abrir y compatibilidad Word 2013+ (modo 15)."""
    settings = doc.settings.element
    for tag in ('w:mirrorMargins', 'w:evenAndOddHeaders'):
        el = OxmlElement(tag)
        settings.insert(0, el)
    if update_fields:
        upd = OxmlElement('w:updateFields')
        upd.set(qn('w:val'), 'true')
        settings.append(upd)
    compat = settings.find(qn('w:compat'))
    if compat is None:
        compat = OxmlElement('w:compat')
        settings.append(compat)
    for cs in compat.findall(qn('w:compatSetting')):
        if cs.get(qn('w:name')) == 'compatibilityMode':
            compat.remove(cs)
    cs = OxmlElement('w:compatSetting')
    cs.set(qn('w:name'), 'compatibilityMode')
    cs.set(qn('w:uri'), 'http://schemas.microsoft.com/office/word')
    cs.set(qn('w:val'), '15')
    compat.append(cs)


# ---------------------------------------------------------------- el libro

def build(data_path: str):
    data = json.loads(Path(data_path).read_text(encoding='utf8'))
    out_dir = Path(data_path).parent
    meta = data['meta']
    doc = Document()
    build_styles(doc)
    math = MathConverter(data['math'])
    w = Writer(doc, math, data)

    doc_settings(doc)

    sec = doc.sections[0]
    page_setup(sec)
    page_numbering(sec, 'lowerRoman', 1)
    clear_footer(sec.footer)
    clear_footer(sec.even_page_footer)

    units = data['units']
    first_front = True

    def front_heading(text):
        doc.add_paragraph(text, style='CDC-Título-preliminar')

    for u in units:
        kind, uid = u['kind'], u['id']
        w.module = u.get('module')
        if kind == 'front':
            if not first_front:
                s = new_section(doc)
                if uid == 'autores':
                    # Desde aquí, folio en romanos.
                    footer_content(s.footer, True, False)
                    footer_content(s.even_page_footer, False, False)
            first_front = False
            if uid == 'portadilla':
                for _ in range(8):
                    doc.add_paragraph(style='CDC-Cuerpo')
                doc.add_paragraph(meta['title'].upper(), style='CDC-Portada-título')
            elif uid == 'portada':
                for _ in range(3):
                    doc.add_paragraph(style='CDC-Cuerpo')
                doc.add_paragraph(meta['title'].upper(), style='CDC-Portada-título')
                doc.add_paragraph(meta['subtitle'], style='CDC-Portada-subtítulo')
                p = doc.add_paragraph(style='CDC-Pie')
                for x in data['parts']:
                    r = p.add_run(f"  {x['title'].upper()}  ")
                    r.bold = True
                    r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
                    rpr = r._r.get_or_add_rPr()
                    shade(rpr, MODULE[x['module']][0])
                    p.add_run('  ')
                doc.add_paragraph(meta['authorsLine'], style='CDC-Portada-autores')
                doc.add_paragraph(meta['imprint'], style='CDC-Pie')
                page_break(doc)
                for _ in range(14):
                    doc.add_paragraph(style='CDC-Créditos')
                for md in data['texts']['credits']:
                    w.para(md, 'CDC-Créditos')
            elif uid == 'dedicatoria':
                w.para('[COMPLETAR] dedicatoria', 'CDC-Dedicatoria')
            elif uid == 'autores':
                front_heading('Sobre los autores')
                for a in meta['authors']:
                    doc.add_paragraph(f"{a['name']}, {a['degree']}", style='CDC-Sección')
                    w.para('[COMPLETAR] biografía (formación, experiencia docente y profesional)')
            elif uid == 'prologo':
                front_heading('Prólogo')
                w.para('[COMPLETAR] texto del prólogo')
                p = w.para('[COMPLETAR] firma, lugar y fecha')
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            elif uid == 'como-usar':
                front_heading('Cómo usar este libro')
                for sec_ in data['texts']['howto']:
                    if sec_.get('h'):
                        doc.add_paragraph(sec_['h'], style='CDC-Sección')
                    w.markdown(sec_['md'])
            elif uid == 'contenido':
                front_heading('Contenido')
                p = doc.add_paragraph(style='CDC-Cuerpo')
                add_field(p, 'TOC \\o "1-3" \\h \\z \\u', 'Actualiza los campos (F9) para ver el contenido con sus páginas.')
            elif uid == 'figuras':
                front_heading('Lista de figuras')
                p = doc.add_paragraph(style='CDC-Cuerpo')
                add_field(p, 'TOC \\h \\z \\c "Figura"', 'Actualiza los campos (F9) para ver la lista de figuras.')
            elif uid == 'tablas':
                front_heading('Lista de tablas')
                p = doc.add_paragraph(style='CDC-Cuerpo')
                add_field(p, 'TOC \\h \\z \\c "Tabla"', 'Actualiza los campos (F9) para ver la lista de tablas.')
        elif kind == 'part':
            s = new_section(doc)
            if u['part'] == 1:
                page_numbering(s, 'decimal', 1)
            s.different_first_page_header_footer = True
            clear_footer(s.first_page_footer)
            footer_content(s.footer, True, True)
            footer_content(s.even_page_footer, False, True)
            fg = MODULE[u['module']][0]
            for _ in range(6):
                doc.add_paragraph(style='CDC-Cuerpo')
            p = doc.add_paragraph(style='CDC-Antetítulo')
            r = p.add_run(f"PARTE {u['roman']}")
            r.font.color.rgb = RGBColor.from_string(fg)
            r.font.size = Pt(22)
            p = doc.add_paragraph(u['partTitle'].upper(), style='Heading 1')
            for run in p.runs:
                run.font.color.rgb = RGBColor.from_string(fg)
            w.para(u['why'], 'CDC-Portada-subtítulo')
            for c in u['chapters']:
                w.para(f"**{c['n']}**  {c['title']}", 'CDC-Pie')
        elif kind == 'chapter':
            s = new_section(doc)
            s.different_first_page_header_footer = True
            clear_footer(s.first_page_footer)
            fg, text, tint = MODULE[u['module']]
            for _ in range(5):
                doc.add_paragraph(style='CDC-Cuerpo')
            p = doc.add_paragraph(style='CDC-Antetítulo')
            r = p.add_run(f"PARTE {u['roman']} · {u['partTitle'].upper()} · CAPÍTULO {u['n']}")
            r.font.color.rgb = RGBColor.from_string(text)
            p = doc.add_paragraph(style='Heading 2')
            p.add_run(f"{u['n']}. {u['title']}")
            w.markdown(u['why'], 'CDC-Portada-subtítulo')
            page_break(doc)
            p = doc.add_paragraph(style='CDC-Antetítulo')
            r = p.add_run('EN ESTE CAPÍTULO')
            r.font.color.rgb = RGBColor.from_string(text)
            r.font.size = Pt(20)
            for l in u['lessons']:
                p = w.para('', 'CDC-Lista')
                r = p.add_run(f"{l['n']}\t")
                r.bold = True
                r.font.color.rgb = RGBColor.from_string(text)
                w.inline(p, l['title'])
            first = True
            for b in u['blocks']:
                if b['t'] == 'opener':
                    page_break(doc)
                w.blocks([b])
            if u['answers']:
                page_break(doc)
                doc.add_paragraph(f"Respuestas de la práctica · Capítulo {u['n']}", style='CDC-Sección')
                w.blocks(u['answers'])
        elif kind == 'back':
            s = new_section(doc)
            footer_content(s.footer, True, False)
            footer_content(s.even_page_footer, False, False)
            w.module = None
            if uid == 'indice':
                front_heading('Índice alfabético')
                p = doc.add_paragraph(style='CDC-Cuerpo')
                add_field(p, 'INDEX \\c "2" \\z "3082" \\h "A"', 'Actualiza los campos (F9) para ver el índice.')
            else:
                front_heading(u['title'])
                if uid == 'bibliografia':
                    for ref in data['bibliography']:
                        w.para(ref, 'CDC-Bibliografía')
                elif uid == 'glosario':
                    for item in u['blocks'][0]['items']:
                        w.para(item, 'CDC-Glosario')
                else:
                    w.blocks(u['blocks'])

    # Metadatos (docProps/core.xml).
    cp = doc.core_properties
    cp.author = meta['metaAuthor']
    cp.last_modified_by = meta['metaAuthor']
    cp.title = meta['title']
    cp.subject = 'Pre-cálculo, Cálculo I y Cálculo II paso a paso'
    cp.keywords = ', '.join(meta['keywords'])
    cp.language = meta['lang']
    cp.category = 'Libro de texto'
    cp.comments = 'Manuscrito generado desde la app Cálculo desde cero.'
    now = datetime.now(timezone.utc).replace(microsecond=0)
    cp.created = now
    cp.modified = now
    cp.revision = 1

    docx_path = out_dir / 'calculo-desde-cero.docx'
    doc.save(docx_path)

    # Plantilla: los mismos estilos y ajustes de página, sin contenido.
    tpl = Document()
    build_styles(tpl)
    doc_settings(tpl, update_fields=False)
    page_setup(tpl.sections[0])
    tpl.core_properties.author = meta['metaAuthor']
    tpl.core_properties.title = 'Plantilla Cálculo desde cero'
    tpl_dir = out_dir / 'plantilla'
    tpl_dir.mkdir(exist_ok=True)
    tmp = tpl_dir / 'calculo-desde-cero.tmp.docx'
    tpl.save(tmp)
    dotx = tpl_dir / 'calculo-desde-cero.dotx'
    with zipfile.ZipFile(tmp) as zin, zipfile.ZipFile(dotx, 'w', zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            buf = zin.read(item.filename)
            if item.filename == '[Content_Types].xml':
                buf = buf.replace(
                    b'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
                    b'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml',
                )
            zout.writestr(item, buf)
    tmp.unlink()
    print(json.dumps({'docx': str(docx_path), 'dotx': str(dotx), 'formulas': len(math.cache), 'formulas_fallidas': len(math.failed), 'ejemplos_fallidos': math.failed[:5]}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    build(sys.argv[1])
