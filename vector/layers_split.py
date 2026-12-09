"""s16, sixth review: "make this into an exploded animation that highlights each layer one by one".
Writes each of the 11 Board 4 layers as two SVGs so the board can move them one at a time:
  images/svg/layers/plate-NN.svg   the white diamond with its map
  images/svg/layers/legend-NN.svg  its title, legend swatches and labels
Same source and drawing code as layers_svg.py (imported from it).
    python -X utf8 -I vector/layers_split.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fitz  # noqa: E402  (pymupdf)
import layers_svg as L  # noqa: E402  (also rewrites b4-layers-a/b/c.svg, unchanged)

OUT = os.path.join(L.OUT, 'layers')
os.makedirs(OUT, exist_ok=True)


def export(pg, name):
    pix = pg.get_pixmap(dpi=72, alpha=True)
    xs = [x for x in range(pix.width) for y in range(0, pix.height, 2) if pix.pixel(x, y)[3]]
    ys = [y for y in range(pix.height) for x in range(0, pix.width, 2) if pix.pixel(x, y)[3]]
    box = fitz.Rect(min(xs) - 1, min(ys) - 1, max(xs) + 2, max(ys) + 2)
    pg.set_cropbox(box)
    s = pg.get_svg_image(text_as_path=True)
    open(os.path.join(OUT, name), 'w', encoding='utf8').write(s)
    return box


for num in range(1, 12):
    i0, i1 = L.bounds[num - 1]; y0, y1 = L.band[num]
    # the plate
    doc = fitz.open(); pg = doc.new_page(width=L.page.rect.width, height=L.page.rect.height)
    sh = pg.new_shape()
    for idx in range(i0, i1):
        if L.dr[idx]['rect'].x1 < 136:
            continue                       # a legend swatch that falls inside the plate's run
        L.draw(sh, L.dr[idx])
    sh.commit()
    pb = export(pg, f'plate-{num:02d}.svg')
    # the legend
    doc = fitz.open(); pg = doc.new_page(width=L.page.rect.width, height=L.page.rect.height)
    sh = pg.new_shape()
    for idx, x in enumerate(L.dr):
        r = x['rect']
        if r.x1 < 136 and y0 <= (r.y0 + r.y1) / 2 < y1 and r.width < 60:
            L.draw(sh, x)
    sh.commit()
    for b in L.tx['blocks']:
        for l in b.get('lines', []):
            bb = l['bbox']
            if not (bb[0] < 136 and y0 <= bb[1] < y1):
                continue
            for sp in l['spans']:
                col = sp['color']; rgb = ((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255
                bold = 'Bold' in sp['font'] or 'Semibold' in sp['font'] or 'Medium' in sp['font']
                pg.insert_text((sp['origin'][0], sp['origin'][1]), sp['text'], fontsize=sp['size'], fontname='hebo' if bold else 'helv', color=rgb)
    lb = export(pg, f'legend-{num:02d}.svg')
    print(num, 'plate', [round(v) for v in pb], 'legend', [round(v) for v in lb])
