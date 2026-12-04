"""The Board 4 "11 layers" stack as vector SVG, three stacks 01-04 / 05-08 / 09-11, same composition as images/b4-layers-a/b/c.png.
    python -X utf8 -I layers_svg.py   -> ../images/svg/b4-layers-a.svg, -b.svg, -c.svg
Each plate (its white diamond, map, outline, legend swatches and labels) is redrawn from the Illustrator file on its own
PDF page, the plates are placed on one page at the original pitch (upper plate over the lower one), and that page is
written out as SVG with text as paths."""
import os, io
import pymupdf as fitz

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'images', 'svg')
SRC = r'C:/Users/sinnie/Downloads/board handoff/01 Illustrator files/Board 4/4.5 Urban layers.ai'
doc = fitz.open(SRC); page = doc[0]
dr = page.get_drawings()
tx = page.get_text('dict')
plates = sorted(i for i, x in enumerate(dr) if x['rect'].width > 150 and x['rect'].height > 80 and x.get('fill') == (1.0, 1.0, 1.0) and len(x['items']) == 4)
assert len(plates) == 11, len(plates)
bounds = [(i, plates[n + 1] if n + 1 < len(plates) else len(dr)) for n, i in enumerate(plates)]
titles = []
for b in tx['blocks']:
    for l in b.get('lines', []):
        s = ''.join(sp['text'] for sp in l['spans']).strip()
        if len(s) > 3 and s[:2].isdigit() and s[2] == ' ' and s[3].isalpha() and l['bbox'][0] < 60:
            titles.append((l['bbox'][1], int(s[:2])))
titles.sort(); assert len(titles) == 11, titles
band = {}
for k, (y, num) in enumerate(titles):
    nxt = titles[k + 1][0] if k + 1 < len(titles) else page.rect.y1
    band[num] = (y - 6, nxt - 6)


def draw(shape, path):
    for it in path['items']:
        if it[0] == 'l': shape.draw_line(it[1], it[2])
        elif it[0] == 're': shape.draw_rect(it[1])
        elif it[0] == 'qu': shape.draw_quad(it[1])
        elif it[0] == 'c': shape.draw_bezier(it[1], it[2], it[3], it[4])
    lc = path.get('lineCap', 0); lc = max(lc) if isinstance(lc, (tuple, list)) else lc
    shape.finish(fill=path.get('fill'), color=path.get('color'), dashes=path.get('dashes'), even_odd=path.get('even_odd', True),
                 closePath=path.get('closePath', False), lineJoin=path.get('lineJoin', 0), lineCap=lc, width=path.get('width', 1) or 0,
                 stroke_opacity=path.get('stroke_opacity') if path.get('stroke_opacity') is not None else 1,
                 fill_opacity=path.get('fill_opacity') if path.get('fill_opacity') is not None else 1)


def plate_doc(num):
    """one PDF page holding layer num's plate + labels, cropped to its box; returns (doc, clip)"""
    i0, i1 = bounds[num - 1]; y0, y1 = band[num]
    out = fitz.open(); pg = out.new_page(width=page.rect.width, height=page.rect.height)
    shape = pg.new_shape()
    for idx in range(i0, i1): draw(shape, dr[idx])
    for idx, x in enumerate(dr):
        if i0 <= idx < i1: continue
        r = x['rect']
        if r.x1 < 136 and y0 <= (r.y0 + r.y1) / 2 < y1 and r.width < 60: draw(shape, x)
    shape.commit()
    for b in tx['blocks']:
        for l in b.get('lines', []):
            bb = l['bbox']
            if not (bb[0] < 136 and y0 <= bb[1] < y1): continue
            for sp in l['spans']:
                col = sp['color']; rgb = ((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255
                bold = 'Bold' in sp['font'] or 'Semibold' in sp['font'] or 'Medium' in sp['font']
                pg.insert_text((sp['origin'][0], sp['origin'][1]), sp['text'], fontsize=sp['size'], fontname='hebo' if bold else 'helv', color=rgb)
    d = dr[i0]['rect']
    clip = fitz.Rect(0, min(d.y0, y0) - 2, page.rect.width, max(d.y1, y1) + 2)
    pg.set_cropbox(clip)
    return out, clip


PITCH = 83
plates_pdf = {n: plate_doc(n) for n in range(1, 12)}


def stack(nums, name):
    hs = [plates_pdf[n][1].height for n in nums]
    W = page.rect.width; H = PITCH * (len(nums) - 1) + max(hs) + 4
    comp = fitz.open(); pg = comp.new_page(width=W, height=H)
    for k, n in reversed(list(enumerate(nums))):      # bottom-most last: the upper plate lies over the lower one
        src, clip = plates_pdf[n]
        y = k * PITCH
        pg.show_pdf_page(fitz.Rect(0, y, clip.width, y + clip.height), src, 0)
    # trim to the drawn content like the PNG's getbbox()
    pix = pg.get_pixmap(dpi=72, alpha=True)
    xs = [x for x in range(pix.width) for y in range(0, pix.height, 2) if pix.pixel(x, y)[3]]
    ys = [y for y in range(pix.height) for x in range(0, pix.width, 2) if pix.pixel(x, y)[3]]
    box = fitz.Rect(min(xs) - 1, min(ys) - 1, max(xs) + 2, max(ys) + 2)
    pg.set_cropbox(box)
    s = pg.get_svg_image(text_as_path=True)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, name), 'w', encoding='utf8').write(s)
    print(name, box, len(s) // 1024, 'KB')


stack([1, 2, 3, 4], 'b4-layers-a.svg')
stack([5, 6, 7, 8], 'b4-layers-b.svg')
stack([9, 10, 11], 'b4-layers-c.svg')
