"""Blindaje del XML de un DOCX/DOTX para Word de Office 365: revisa el paquete, corrige lo que se puede corregir
sin cambiar el contenido y falla si queda algo que haría que Word pida «reparar» el archivo.

  python scripts/book/harden-docx.py libro/salida/calculo-desde-cero.docx [más archivos…]

Corrige:  orden de los hijos de w:settings, w:sectPr, w:pPr, w:rPr, w:tcPr y w:style según ECMA-376;
          ids repetidos de wp:docPr; caracteres de control ilegales en el texto.
Revisa:   XML bien formado; relaciones que apuntan a partes existentes; cada parte con su tipo de contenido;
          estilos citados (w:pStyle, w:rStyle, w:tblStyle) definidos en styles.xml; campos (fldChar) equilibrados;
          ecuaciones (m:oMath) no vacías; metadatos (autor, compatibilidad Word 2013+).
Escribe un informe JSON y sale con código 1 si queda algún error.
"""
import json
import posixpath
import re
import sys
import zipfile
from pathlib import Path

from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
M = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
R = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
DC = 'http://purl.org/dc/elements/1.1/'


def w(tag):
    return f'{{{W}}}{tag}'


# Orden de los hijos según el esquema (ECMA-376, parte 1). Lo que no está en la lista va al final, en su orden.
ORDER = {
    'settings': 'writeProtection view zoom removePersonalInformation removeDateAndTime doNotDisplayPageBoundaries displayBackgroundShape printPostScriptOverText printFractionalCharacterWidth printFormsData embedTrueTypeFonts embedSystemFonts saveSubsetFonts saveFormsData mirrorMargins alignBordersAndEdges bordersDoNotSurroundHeader bordersDoNotSurroundFooter gutterAtTop hideSpellingErrors hideGrammaticalErrors activeWritingStyle proofState formsDesign attachedTemplate linkStyles stylePaneFormatFilter stylePaneSortMethod documentType mailMerge revisionView trackRevisions doNotTrackMoves doNotTrackFormatting documentProtection autoFormatOverride styleLockTheme styleLockQFSet defaultTabStop autoHyphenation consecutiveHyphenLimit hyphenationZone doNotHyphenateCaps showEnvelope summaryLength clickAndTypeStyle defaultTableStyle evenAndOddHeaders bookFoldRevPrinting bookFoldPrinting bookFoldPrintingSheets drawingGridHorizontalSpacing drawingGridVerticalSpacing displayHorizontalDrawingGridEvery displayVerticalDrawingGridEvery doNotUseMarginsForDrawingGridOrigin drawingGridHorizontalOrigin drawingGridVerticalOrigin doNotShadeFormData noPunctuationKerning characterSpacingControl printTwoOnOne strictFirstAndLastChars noLineBreaksAfter noLineBreaksBefore savePreviewPicture doNotValidateAgainstSchema saveInvalidXml ignoreMixedContent alwaysShowPlaceholderText doNotDemarcateInvalidXml saveXmlDataOnly useXSLTWhenSaving saveThroughXslt showXMLTags alwaysMergeEmptyNamespace updateFields hdrShapeDefaults footnotePr endnotePr compat docVars rsids mathPr attachedSchema themeFontLang clrSchemeMapping doNotIncludeSubdocsInStats doNotAutoCompressPictures forceUpgrade captions readModeInkLockDown smartTagType schemaLibrary shapeDefaults doNotEmbedSmartTags decimalSymbol listSeparator',
    'sectPr': 'headerReference footerReference footnotePr endnotePr type pgSz pgMar paperSrc pgBorders lnNumType pgNumType cols formProt vAlign noEndnote titlePg textDirection bidi rtlGutter docGrid printerSettings sectPrChange',
    'pPr': 'pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange',
    'rPr': 'rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath rPrChange',
    'tcPr': 'cnfStyle tcW gridSpan hMerge vMerge tcBorders shd noWrap tcMar textDirection tcFitText vAlign hideMark headers cellIns cellDel cellMerge tcPrChange',
    'trPr': 'cnfStyle divId gridBefore gridAfter wBefore wAfter cantSplit trHeight tblHeader tblCellSpacing jc hidden ins del trPrChange',
    'style': 'name aliases basedOn next link autoRedefine hidden uiPriority semiHidden unhideWhenUsed qFormat locked personal personalCompose personalReply rsid pPr rPr tblPr trPr tcPr tblStylePr',
}
ORDER = {k: {n: i for i, n in enumerate(v.split())} for k, v in ORDER.items()}

ILLEGAL = re.compile('[\x00-\x08\x0b\x0c\x0e-\x1f￾￿]')


def local(el):
    return etree.QName(el).localname


def reorder(root, fixes):
    n = 0
    for el in root.iter():
        if not isinstance(el.tag, str) or etree.QName(el).namespace != W:
            continue
        order = ORDER.get(local(el))
        if not order:
            continue
        kids = [k for k in el if isinstance(k.tag, str)]
        def key(item):
            i, k = item
            # Solo se ordenan los hijos de WordprocessingML; las extensiones (w14, w15…) van al final.
            if etree.QName(k).namespace != W:
                return (len(order) + 1, i)
            return (order.get(local(k), len(order)), i)
        ranked = [k for _, k in sorted(enumerate(kids), key=key)]
        if ranked != kids:
            for k in kids:
                el.remove(k)
            for k in ranked:
                el.append(k)
            n += 1
    if n:
        fixes.append(f'{n} elementos con hijos reordenados según el esquema')


def harden(path: Path) -> dict:
    errors, fixes, info = [], [], {}
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        parts = {n: z.read(n) for n in names}
        infos = {n: z.getinfo(n) for n in names}

    trees = {}
    for n, buf in parts.items():
        if n.endswith('.xml') or n.endswith('.rels'):
            try:
                trees[n] = etree.fromstring(buf)
            except etree.XMLSyntaxError as e:
                errors.append(f'{n}: XML mal formado ({e})')

    # Tipos de contenido.
    ct = trees.get('[Content_Types].xml')
    if ct is None:
        errors.append('Falta [Content_Types].xml')
    else:
        defaults = {d.get('Extension').lower() for d in ct.findall(f'{{{CT}}}Default')}
        overrides = {o.get('PartName') for o in ct.findall(f'{{{CT}}}Override')}
        for n in names:
            if n.endswith('/') or n == '[Content_Types].xml':
                continue
            ext = n.rsplit('.', 1)[-1].lower()
            if '/' + n not in overrides and ext not in defaults:
                errors.append(f'{n}: sin tipo de contenido')
        for o in overrides:
            if o.lstrip('/') not in names:
                errors.append(f'[Content_Types].xml declara {o}, que no existe')

    # Relaciones.
    for n, t in trees.items():
        if not n.endswith('.rels'):
            continue
        base = posixpath.dirname(posixpath.dirname(n))
        for rel in t.findall(f'{{{R}}}Relationship'):
            if rel.get('TargetMode') == 'External':
                continue
            target = rel.get('Target')
            full = posixpath.normpath(posixpath.join(base, target)).lstrip('/') if not target.startswith('/') else target.lstrip('/')
            if full not in names:
                errors.append(f'{n}: la relación {rel.get("Id")} apunta a {full}, que no existe')

    doc = trees.get('word/document.xml')
    styles = trees.get('word/styles.xml')
    settings = trees.get('word/settings.xml')
    if doc is None or styles is None:
        errors.append('Falta word/document.xml o word/styles.xml')
        return {'archivo': str(path), 'errores': errors, 'correcciones': fixes}

    # Correcciones de orden en todas las partes de Word.
    for n, t in trees.items():
        if n.startswith('word/') and n.endswith('.xml'):
            reorder(t, fixes)

    # Texto con caracteres de control ilegales.
    bad = 0
    for n, t in trees.items():
        if not n.startswith('word/'):
            continue
        for el in t.iter(w('t'), w('instrText'), f'{{{M}}}t'):
            if el.text and ILLEGAL.search(el.text):
                el.text = ILLEGAL.sub('', el.text)
                bad += 1
    if bad:
        fixes.append(f'{bad} textos sin caracteres de control ilegales')

    # ids únicos de los dibujos (wp:docPr) en todo el documento, encabezados y pies.
    seen, renum = set(), 0
    next_id = 1
    for n in sorted(trees):
        if not n.startswith('word/'):
            continue
        for d in trees[n].iter(f'{{{WP}}}docPr'):
            i = d.get('id')
            if i in seen or not (i or '').isdigit():
                while str(next_id) in seen:
                    next_id += 1
                d.set('id', str(next_id))
                renum += 1
            seen.add(d.get('id'))
    if renum:
        fixes.append(f'{renum} ids de dibujo repetidos renumerados')
    info['dibujos'] = len(seen)

    # Estilos citados.
    defined = {s.get(w('styleId')): s.get(w('type')) for s in styles.findall(w('style'))}
    for n, t in trees.items():
        if not n.startswith('word/') or n == 'word/styles.xml':
            continue
        for tag, kind in (('pStyle', 'paragraph'), ('rStyle', 'character'), ('tblStyle', 'table')):
            for el in t.iter(w(tag)):
                sid = el.get(w('val'))
                if sid not in defined:
                    errors.append(f'{n}: el estilo «{sid}» ({tag}) no existe en styles.xml')
                elif defined[sid] != kind:
                    errors.append(f'{n}: el estilo «{sid}» se usa como {kind} pero es {defined[sid]}')
    info['estilos_CDC'] = sorted(s for s in defined if s and s.startswith('CDC'))
    aliases = [s.find(w('name')).get(w('val')) + ' → ' + s.find(w('aliases')).get(w('val')) for s in styles.findall(w('style')) if s.find(w('aliases')) is not None]
    info['alias'] = aliases

    # Campos equilibrados: begin -> separate -> end, anidados correctamente.
    fields = 0
    for n, t in trees.items():
        if not n.startswith('word/'):
            continue
        stack = []
        for el in t.iter(w('fldChar')):
            kind = el.get(w('fldCharType'))
            if kind == 'begin':
                stack.append('begin')
                fields += 1
            elif kind == 'separate':
                if not stack or stack[-1] != 'begin':
                    errors.append(f'{n}: campo con «separate» sin «begin»')
                    break
                stack[-1] = 'separate'
            elif kind == 'end':
                if not stack:
                    errors.append(f'{n}: campo con «end» sin «begin»')
                    break
                stack.pop()
        if stack:
            errors.append(f'{n}: {len(stack)} campos sin cerrar')
    info['campos'] = fields
    info['campos_por_tipo'] = {}
    for it in doc.iter(w('instrText')):
        k = (it.text or '').split()[0] if (it.text or '').split() else ''
        info['campos_por_tipo'][k] = info['campos_por_tipo'].get(k, 0) + 1

    # Ecuaciones.
    maths = list(doc.iter(f'{{{M}}}oMath'))
    empty = sum(1 for m in maths if len(m) == 0)
    if empty:
        errors.append(f'{empty} ecuaciones vacías')
    for m in maths:
        parent = m.getparent()
        if local(parent) not in ('p', 'oMathPara', 'hyperlink', 'ins', 'del', 'smartTag', 'sdtContent', 'fldSimple'):
            errors.append(f'Ecuación dentro de <{local(parent)}>: Word solo la acepta en un párrafo')
            break
    info['ecuaciones'] = len(maths)

    # Secciones y página.
    sects = list(doc.iter(w('sectPr')))
    info['secciones'] = len(sects)
    restarts = sum(1 for s in sects for pg in s.findall(w('pgNumType')) if pg.get(w('start')) is not None)
    info['secciones_que_reinician_folio'] = restarts
    sizes = {(s.find(w('pgSz')).get(w('w')), s.find(w('pgSz')).get(w('h'))) for s in sects if s.find(w('pgSz')) is not None}
    info['tamanos_pagina_twips'] = sorted(sizes)
    if sizes != {('12420', '16200')}:
        errors.append(f'Tamaño de página distinto de 8,625 x 11,25 in: {sizes}')

    # Ajustes: compatibilidad con Word 2013+ (Office 365 sin «modo de compatibilidad»).
    if settings is not None:
        mode = [c.get(w('val')) for c in settings.iter(w('compatSetting')) if c.get(w('name')) == 'compatibilityMode']
        info['compatibilityMode'] = mode
        if mode != ['15']:
            errors.append(f'compatibilityMode debe ser 15 (hay {mode})')
        info['margenes_espejo'] = settings.find(w('mirrorMargins')) is not None
        info['actualizar_campos_al_abrir'] = settings.find(w('updateFields')) is not None

    # Metadatos.
    core = trees.get('docProps/core.xml')
    if core is not None:
        creator = core.find(f'{{{DC}}}creator')
        info['autor'] = creator.text if creator is not None else None
        if info['autor'] != 'Sergio Usma':
            errors.append(f'Autor en los metadatos: {info["autor"]!r} (debe ser Sergio Usma)')

    # Escribir de vuelta, conservando el orden del paquete ([Content_Types].xml primero).
    out = path.with_suffix('.tmp' + path.suffix)
    order = ['[Content_Types].xml'] + [n for n in names if n != '[Content_Types].xml']
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in order:
            buf = parts[n]
            if n in trees:
                buf = etree.tostring(trees[n], xml_declaration=True, encoding='UTF-8', standalone=True)
            zi = zipfile.ZipInfo(n, date_time=infos[n].date_time)
            zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, buf)
    out.replace(path)
    return {'archivo': str(path), 'errores': errors, 'correcciones': fixes, **info}


if __name__ == '__main__':
    reports = [harden(Path(p)) for p in sys.argv[1:]]
    print(json.dumps(reports, ensure_ascii=False, indent=1))
    sys.exit(1 if any(r['errores'] for r in reports) else 0)
