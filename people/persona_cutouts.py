"""Cut the four Board 4 persona figures out of their cards (drop the quote text and the flat colour panel).
    python -I persona_cutouts.py   -> ../images/c3-persona-1..4.png (transparent, the white sticker edge kept)
The quote moves into a speech bubble on the page.
"""
import os
from collections import deque
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(os.path.dirname(HERE), 'images')
BOX = (30, 58, 670, 806)      # the coloured panel inside each card (cards are 686-687 x 1100)
TOL = 46                       # colour distance that still counts as panel

for n in range(1, 5):
    im = Image.open(os.path.join(IMG, f'b4-person-{n}.jpg')).convert('RGB').crop(BOX)
    W, H = im.size
    px = im.load()
    # the panel colour: the median of the four corners' neighbourhoods
    samp = [px[x, y] for x, y in [(4, 4), (W - 5, 4), (4, H - 5), (W - 5, H - 5), (W // 2, 4)]]
    bg = tuple(sorted(c[i] for c in samp)[len(samp) // 2] for i in range(3))
    close = lambda c: sum((c[i] - bg[i]) ** 2 for i in range(3)) ** .5 < TOL
    out = Image.new('RGBA', (W, H)); op = out.load()
    for y in range(H):
        for x in range(W):
            r, g, b = px[x, y]; op[x, y] = (r, g, b, 255)
    # flood the panel from every edge pixel that matches it
    seen = bytearray(W * H); q = deque()
    for x in range(W):
        for y in (0, H - 1): q.append((x, y))
    for y in range(H):
        for x in (0, W - 1): q.append((x, y))
    while q:
        x, y = q.popleft(); i = y * W + x
        if seen[i] or not close(px[x, y]): continue
        seen[i] = 1; op[x, y] = (0, 0, 0, 0)
        if x > 0: q.append((x - 1, y))
        if x < W - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < H - 1: q.append((x, y + 1))
    bbox = out.getbbox()
    out = out.crop(bbox)
    out.save(os.path.join(IMG, f'c3-persona-{n}.png'), optimize=True)
    print(n, 'panel', bg, 'kept', out.size)

