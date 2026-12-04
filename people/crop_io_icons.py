"""Crop single icons (no labels) out of the Board 1 inputs/outputs strips, for drawings in the same style.
    python -I crop_io_icons.py   -> ../images/icons/io-<name>.png
"""
import os
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'images')
os.makedirs(os.path.join(IMG, 'icons'), exist_ok=True)
CUTS = {
    'b1-io-in.png': {'brief': (40, 172, 170, 318), 'policy': (212, 172, 388, 318), 'code': (410, 172, 585, 318), 'weather': (605, 172, 785, 318),
                     'rhino': (855, 172, 1030, 318), 'obj': (1045, 172, 1215, 318), 'gltf': (1232, 172, 1402, 318), 'ifc': (1425, 172, 1595, 318),
                     'geojson': (1612, 172, 1785, 318), 'json': (1835, 172, 1960, 318)},
    'b1-io-out.png': {'plans': (55, 172, 195, 318), 'sections': (280, 172, 420, 325), 'elevations': (510, 172, 660, 325), 'axo': (740, 172, 920, 325),
                      '3d': (1020, 180, 1200, 328), 'captures': (1280, 190, 1445, 315), 'renders': (1535, 172, 1695, 310), 'boards': (1800, 185, 1955, 300)},
}
for src, cuts in CUTS.items():
    im = Image.open(os.path.join(IMG, src)).convert('RGBA')
    for name, box in cuts.items():
        c = im.crop(box); bb = c.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        c = c.crop(bb) if bb else c
        c.save(os.path.join(IMG, 'icons', f'io-{name}.png'), optimize=True)
        print(name, c.size)
