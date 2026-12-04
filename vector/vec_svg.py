"""Board drawings as vector SVG, cut from the Illustrator files exactly as the PNG cut-outs were.
    python -X utf8 -I vec_svg.py            -> ../images/svg/*.svg
Each drawing is PyMuPDF's SVG of the .ai page (text as glyph paths, the same renderer that made the PNGs),
cropped to the same clip rectangle in points, then culled: every path or glyph whose box lies outside the clip
is dropped, unreferenced defs go, coordinates are rounded to 1/100 pt, and the page-filling white sheet
(the part the PNGs had flood-filled away) is removed so the drawing sits on the paper as a cut-out."""
import os, re, sys, json
import xml.etree.ElementTree as ET
import pymupdf as fitz

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'images', 'svg')
LINKS = r"C:/Users/sinnie/Downloads/VTC-RS Final Submission InDesign package-20261130T231118Z-1-001/VTC-RS Final Submission InDesign package/Links/"
SVG = 'http://www.w3.org/2000/svg'; XL = 'http://www.w3.org/1999/xlink'
ET.register_namespace('', SVG); ET.register_namespace('xlink', XL)
ET.register_namespace('inkscape', 'http://www.inkscape.org/namespaces/inkscape')
NUM = re.compile(r'-?\d*\.?\d+(?:e-?\d+)?')


def matrix(t):
    if not t: return (1, 0, 0, 1, 0, 0)
    m = re.match(r'\s*matrix\(([^)]*)\)', t)
    return tuple(float(v) for v in re.split(r'[,\s]+', m.group(1).strip()))


def path_box(d, m):
    """box of a pymupdf path (absolute M/L/H/V/C/Q/Z commands) after its transform"""
    a, b, c, dd, e, f = m
    xs, ys = [], []
    x = y = 0.0
    for cmd, args in re.findall(r'([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)', d):
        nums = [float(v) for v in NUM.findall(args)]
        if cmd in 'Zz': continue
        if cmd == 'H':
            for v in nums: x = v; xs.append(x); ys.append(y)
        elif cmd == 'V':
            for v in nums: y = v; xs.append(x); ys.append(y)
        else:
            for i in range(0, len(nums) - 1, 2):
                x, y = nums[i], nums[i + 1]; xs.append(x); ys.append(y)
    if not xs: return None
    px = [a * x + c * y + e for x, y in zip(xs, ys)]
    py = [b * x + dd * y + f for x, y in zip(xs, ys)]
    return min(px), min(py), max(px), max(py)


def round_d(d):
    return NUM.sub(lambda mm: ('%.2f' % float(mm.group(0))).rstrip('0').rstrip('.') or '0', d)


def cull(svg_text, keep_white=False):
    root = ET.fromstring(svg_text)
    vb = [float(v) for v in root.get('viewBox').split()]
    X0, Y0, X1, Y1 = vb[0] - 1, vb[1] - 1, vb[0] + vb[2] + 1, vb[1] + vb[3] + 1
    defs = root.find('{%s}defs' % SVG)
    body = [ch for ch in root if ch is not defs]
    glyph_w = {}
    if defs is not None:
        for sym in defs:
            sid = sym.get('id') or ''
            if sid.startswith('font_'):
                p = sym.find('.//{%s}path' % SVG)
                bb = path_box(p.get('d'), (1, 0, 0, 1, 0, 0)) if p is not None else None
                glyph_w[sid] = bb or (0, -0.3, 1, 1)

    def visit(el):
        """returns True when the element keeps any content"""
        kept = []
        for ch in list(el):
            tag = ch.tag.split('}')[-1]
            ok = True
            if tag == 'path':
                m = matrix(ch.get('transform'))
                bb = path_box(ch.get('d', ''), m)
                if bb is None: ok = False
                else:
                    sw = float(ch.get('stroke-width') or 0) if ch.get('stroke', 'none') != 'none' else 0
                    ok = not (bb[2] + sw < X0 or bb[0] - sw > X1 or bb[3] + sw < Y0 or bb[1] - sw > Y1)
                    if ok and not keep_white and ch.get('fill', '').lower() in ('#ffffff', '#fff', 'white') and ch.get('stroke', 'none') == 'none' \
                       and bb[0] <= X0 + 2 and bb[1] <= Y0 + 2 and bb[2] >= X1 - 2 and bb[3] >= Y1 - 2:
                        ok = False   # the page sheet
                if ok: ch.set('d', round_d(ch.get('d')))
            elif tag == 'use':
                href = ch.get('{%s}href' % XL) or ch.get('href') or ''
                m = matrix(ch.get('transform'))
                if href[1:] in glyph_w:
                    g = glyph_w[href[1:]]
                    pts = [(g[0], g[1]), (g[2], g[1]), (g[0], g[3]), (g[2], g[3])]
                else:
                    pts = [(0, 0), (1, 0), (0, 1), (1, 1)]
                    ref = defs.find(".//*[@id='%s']" % href[1:]) if defs is not None else None
                    if ref is not None and ref.get('width'):
                        w, h = float(ref.get('width')), float(ref.get('height'))
                        pts = [(0, 0), (w, 0), (0, h), (w, h)]
                a, b, c, dd, e, f = m
                px = [a * x + c * y + e for x, y in pts]; py = [b * x + dd * y + f for x, y in pts]
                ok = not (max(px) < X0 or min(px) > X1 or max(py) < Y0 or min(py) > Y1)
            elif tag in ('g', 'svg'):
                ok = visit(ch)
            if ok: kept.append(ch)
            else: el.remove(ch)
        return bool(kept)

    for ch in body:
        if not visit(ch) and ch.tag.split('}')[-1] == 'g': root.remove(ch)
    # drop unreferenced defs (images, masks, clips, glyphs) — repeat because defs reference defs
    if defs is not None:
        while True:
            text = ET.tostring(root, encoding='unicode')
            refs = set(re.findall(r'url\(#([^)]+)\)', text)) | set(re.findall(r'href="#([^"]+)"', text))
            gone = 0
            for d in list(defs):
                if d.get('id') not in refs:
                    defs.remove(d); gone += 1
            if not gone: break
        for p in defs.iter('{%s}path' % SVG):
            p.set('d', round_d(p.get('d', '')))
    for k in ('width', 'height'):
        root.set(k, root.get(k))
    return ET.tostring(root, encoding='unicode')


def bake(d, m):
    """apply an axis-aligned matrix to an absolute path's numbers"""
    a, b, c, dd, e, f = m
    out = []
    for cmd, args in re.findall(r'([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)', d):
        nums = [float(v) for v in NUM.findall(args)]
        if cmd == 'H': vals = [a * x + e for x in nums]
        elif cmd == 'V': vals = [dd * y + f for y in nums]
        else:
            vals = []
            for i in range(0, len(nums) - 1, 2):
                vals += [a * nums[i] + e, dd * nums[i + 1] + f]
        out.append(cmd + ' '.join(('%.2f' % v).rstrip('0').rstrip('.') or '0' for v in vals))
    return ''.join(out)


def compact(svg_text):
    """bake axis-aligned transforms into the paths and merge runs of stroke-only paths that share a style"""
    root = ET.fromstring(svg_text)
    P = '{%s}path' % SVG
    for parent in root.iter():
        kids = list(parent)
        if not kids: continue
        for ch in kids:
            if ch.tag != P or 'd' not in ch.attrib: continue
            m = matrix(ch.get('transform'))
            if ch.get('transform') and m[1] == 0 and m[2] == 0 and abs(m[0]) == 1 and abs(m[3]) == 1:
                ch.set('d', bake(ch.get('d'), m)); del ch.attrib['transform']
        # merge runs
        prev = None
        for ch in kids:
            if ch.tag == P and ch.get('fill', 'none') == 'none' and 'transform' not in ch.attrib and float(ch.get('stroke-opacity', 1)) == 1:
                key = tuple(sorted((k, v) for k, v in ch.attrib.items() if k != 'd'))
                if prev is not None and prev[0] == key:
                    prev[1].set('d', prev[1].get('d') + ch.get('d')); parent.remove(ch); continue
                prev = (key, ch)
            else:
                prev = None
    # shared styles as classes: the same presentation attributes repeat on tens of thousands of paths
    KEEP = {'d', 'transform', 'id', 'clip-path', 'mask', 'class'}
    styles = {}
    for p in root.iter(P):
        if p.get('id'): continue            # glyph outlines in defs keep their attributes
        key = tuple(sorted((k, v) for k, v in p.attrib.items() if k not in KEEP))
        if not key: continue
        cls = styles.setdefault(key, 's%d' % len(styles))
        for k, _ in key: del p.attrib[k]
        p.set('class', cls)
    if styles:
        defs = root.find('{%s}defs' % SVG)
        if defs is None:
            defs = ET.Element('{%s}defs' % SVG); root.insert(0, defs)
        st = ET.SubElement(defs, '{%s}style' % SVG)
        st.text = ''.join('.%s{%s}' % (cls, ';'.join('%s:%s' % kv for kv in key)) for key, cls in styles.items())
    return ET.tostring(root, encoding='unicode')


def vec(f, clip, name, page=0, keep_white=False):
    doc = fitz.open(os.path.join(LINKS, f), filetype='pdf'); pg = doc[page]
    if clip: pg.set_cropbox(fitz.Rect(*clip))
    s = pg.get_svg_image(text_as_path=True)
    out = compact(cull(s, keep_white))
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, name), 'w', encoding='utf8').write(out)
    print(name, len(s) // 1024, 'KB ->', len(out) // 1024, 'KB', 'paths', out.count('<path'), 'glyphs', out.count('<use'), 'images', out.count('<image'))


if __name__ == '__main__':
    A, B, C = '2.A Vancouver Commons (Final).ai', '2.B The City_s Cairn (Final).ai', '2.C Built From What Remains (Final).ai'
    only = sys.argv[1:]
    jobs = [
        (A, (150, 100, 396, 512), 'b2-a-tower.svg'),
        (B, (150, 108, 396, 512), 'b2-b-tower.svg'),
        (C, (150, 96, 396, 508), 'b2-c-tower.svg'),
        ('4.1 Sky views sheet - R253.ai', (4, 69, 386, 495), 'b4-sky.svg'),
        ('restyled-5x4.ai', (11, 150, 788, 492), 'b4-viewcones.svg'),
    ]
    for f, clip, name in jobs:
        if only and name not in only: continue
        vec(f, clip, name)
