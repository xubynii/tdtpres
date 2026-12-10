"""s01, ninth review: "simplify the cluster of lineweight in this tower" (it-49, it-45). The thick ink line ran round every
small hole in the crown as well as round the tower, so the crowns read as a black knot. Holes (transparent pockets not
open to the outside) are filled with the face colour, and dark ink more than a few pixels inside the outer edge becomes
the thin grey of the other edges; only the silhouette keeps the heavy line.
python -I simplify_crown.py it-49 it-45   (originals kept in backup-v26-before-r9/)"""
import sys, os, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BK = os.path.join(R, 'backup-v26-before-r9', 'it'); os.makedirs(BK, exist_ok=True)
for n in sys.argv[1:]:
    p = os.path.join(R, 'images', 'it', n + '.png')
    b = os.path.join(BK, n + '.png')
    if not os.path.exists(b): shutil.copy(p, b)
    a = np.array(Image.open(b).convert('RGBA')).astype(np.int32)
    opaque = a[..., 3] > 20
    lab, k = ndimage.label(~opaque)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(border))
    holes = ~opaque & ~outside
    lum = a[..., :3].mean(-1)
    face = np.median(a[opaque & (lum > 200)][:, :3], axis=0).astype(np.int32)
    a[holes, :3] = face; a[holes, 3] = 255
    near_out = ndimage.binary_dilation(outside, iterations=4)
    ink = (lum < 110) & opaque & ~near_out
    a[ink, :3] = (150, 156, 163)
    Image.fromarray(a.astype(np.uint8)).save(p, optimize=True)
    print(n, 'holes', int(holes.sum()), 'ink lightened', int(ink.sum()))
