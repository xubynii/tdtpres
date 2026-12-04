"""Cut the generated sheets into figures and make the board's collage assets.
Runs the vtc-comic-boards halftone on this folder's own src/cut/halftone.
    python make.py cut T1 T2 ...        split sheets into people/cut/<sheet>_<n>.png
    python make.py sticker <cut> <out> <height px> [flip]   halftone sticker -> images/<out>.png
    python make.py photo <src> <out> [tint]   halftone photograph (dots in ink or in a colour, paper transparent)
"""
import os, sys, math
import numpy as np
from PIL import Image, ImageOps
sys.path.insert(0, r'C:\Users\sinnie\OneDrive\Desktop\vtc-comic-boards\scripts')
import comic
HERE = os.path.dirname(os.path.abspath(__file__))
comic.SRC = os.path.join(HERE, 'src'); comic.CUT = os.path.join(HERE, 'cut'); comic.STK = os.path.join(HERE, 'halftone')
IMG = os.path.join(os.path.dirname(HERE), 'images')
INK = (31, 35, 40)
TINTS = {'ink': INK, 'harbour': (31, 95, 139), 'signal': (154, 93, 0), 'amber': (237, 161, 0), 'violet': (106, 70, 168)}


def photo(src, out, tint='ink', width=1400, pitch=5.0, angle=45, gamma=1.0, alpha_from_light=False):
    """Dot-screen a black-and-white photograph. The light parts become transparent paper,
    the dark parts become dots in one colour (the reference: blue dots, white paper)."""
    im = Image.open(os.path.join(comic.SRC, src + '.png')).convert('L')
    im = ImageOps.autocontrast(im, cutoff=1)
    h = int(round(im.height * width / im.width))
    ss = 3
    big = im.resize((width * ss, h * ss), Image.LANCZOS)
    g = (np.asarray(big).astype(np.float32) / 255.0) ** gamma
    yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]].astype(np.float32)
    p = pitch * ss
    t = math.radians(angle)
    u = (xx * math.cos(t) + yy * math.sin(t)) / p
    v = (-xx * math.sin(t) + yy * math.cos(t)) / p
    screen = 0.5 + 0.25 * (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v))
    ink = g < screen * 0.96 + 0.02
    a = Image.fromarray(np.where(ink, 255, 0).astype(np.uint8)).resize((width, h), Image.LANCZOS)
    c = TINTS.get(tint, tint)
    outim = Image.new('RGBA', (width, h), tuple(c) + (0,))
    outim.putalpha(a)
    outim.save(os.path.join(IMG, out + '.png'))
    print(out, outim.size)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'cut':
        for name in sys.argv[2:]:
            print(name, comic.cut_sheet(name))
    elif cmd == 'sticker':
        # python make.py sticker <cut> <out> <height px> [halo: mina|designer|blue|violet|green|none] [flip]
        cut, out, hpx = sys.argv[2], sys.argv[3], int(sys.argv[4])
        flip = 'flip' in sys.argv[5:]
        HALO = {'mina': comic.MINA_EDGE, 'designer': comic.DESIGNER_EDGE, 'blue': comic.desat(comic.CYAN, 0.38, 40),
                'violet': comic.desat(comic.VIOLET, 0.38, 40), 'green': comic.desat((70, 150, 100), 0.4, 40)}
        halo = next((HALO[a] for a in sys.argv[5:] if a in HALO), None)
        # thick muted pastel sticker edge (Sinnie's brief, 4 Dec 2026)
        st = comic.halftone(cut, hpx, pitch=max(3.2, min(7.0, hpx / 95.0)), flip=flip, halo=halo, edge=round(hpx * 0.02))
        st.save(os.path.join(IMG, out + '.png')); print(out, st.size)
    elif cmd == 'photo':
        photo(sys.argv[2], sys.argv[3], *(sys.argv[4:5] or ['ink']))
