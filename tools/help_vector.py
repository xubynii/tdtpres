"""s27, fifth review: "regenerate these drawings so they are vector linework style drawing with thicker outline around
and a white fill".

The four "how the toolkit helps" drawings exist on Board 4 only as embedded rasters (images/svg/b4-help-N.svg carries one
PNG each). This traces each into real vector paths:
  * the silhouette of the whole drawing (lines closed up, holes filled) -> one path, white fill, thick outline;
  * the linework itself -> filled outline paths, thin, in the drawing's point-of-view colour.
Tracing runs at 4x with a light blur, so the edges come out smooth.  Output: images/svg/b4-help-N-line.svg

python -X utf8 -I tools/help_vector.py
"""
import re, base64, io
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage

ROOT = r'C:\Users\sinnie\OneDrive\Desktop\tdt-board'
COL = {1: '#077E9B', 2: '#B84F38', 3: '#A67C10', 4: '#5A36B5'}   # local voices, process, specialists, collaboration
UP = 4
OUTLINE = 4.2      # outer outline width, in the drawing's own pixels
PAD = 8


def src(n):
    s = open(rf'{ROOT}\images\svg\b4-help-{n}.svg', encoding='utf-8').read()
    m = re.search(r'href="data:image/\w+;base64,([^"]+)"', s)
    return Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('L')


def path_of(contours, eps):
    out = []
    for c in contours:
        if len(c) < 3:
            continue
        c = cv2.approxPolyDP(c, eps, True)
        if len(c) < 3:
            continue
        pts = c.reshape(-1, 2) / UP
        out.append('M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z')
    return ''.join(out)


for n in range(1, 5):
    g = np.asarray(src(n)).astype(np.float32)
    H, W = g.shape
    ink = 255 - g
    big = cv2.resize(ink, (W * UP, H * UP), interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), 1.3)
    lines = (big > 52).astype(np.uint8)
    lines = cv2.morphologyEx(lines, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    # drop specks
    lab, k = ndimage.label(lines)
    if k:
        sizes = ndimage.sum(lines, lab, range(1, k + 1))
        lines = np.isin(lab, np.nonzero(sizes >= 40)[0] + 1).astype(np.uint8)
    # silhouette: close the gaps between lines, fill the inside, smooth the edge
    r = 5 * UP
    disk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    sil = cv2.morphologyEx(lines, cv2.MORPH_CLOSE, disk)
    sil = ndimage.binary_fill_holes(sil).astype(np.uint8)
    sil = cv2.morphologyEx(sil, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    lab, k = ndimage.label(sil)
    if k:
        sizes = ndimage.sum(sil, lab, range(1, k + 1))
        sil = np.isin(lab, np.nonzero(sizes >= 0.002 * sil.size)[0] + 1).astype(np.uint8)
    sc, _ = cv2.findContours(sil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    lc, _ = cv2.findContours(lines, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    d_sil = path_of(sc, 1.6)
    d_lin = path_of(lc, 0.9)
    c = COL[n]
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-PAD} {-PAD} {W + 2 * PAD} {H + 2 * PAD}" '
           f'width="{W + 2 * PAD}" height="{H + 2 * PAD}">'
           f'<path d="{d_sil}" fill="#fff" stroke="{c}" stroke-width="{OUTLINE}" stroke-linejoin="round"/>'
           f'<path d="{d_lin}" fill="{c}" fill-rule="evenodd"/></svg>')
    out = rf'{ROOT}\images\svg\b4-help-{n}-line.svg'
    open(out, 'w', encoding='utf-8').write(svg)
    print(n, (W, H), 'silhouettes', len(sc), 'line shapes', len(lc), f'{len(svg) // 1024} KB')
