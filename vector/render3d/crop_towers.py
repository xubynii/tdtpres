"""Crop the 53 single-tower renders for s18: one shared top and bottom line (same scale, same baseline), each cut
tight left and right, saved to images/towers/ at half size. Prints the widths for the page's markup.
python -I crop_towers.py <renders dir>"""
import sys, os, json
from PIL import Image, ImageFilter
src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
out = os.path.join(root, 'images', 'towers'); os.makedirs(out, exist_ok=True)
lst = json.load(open(os.path.join(root, 'models', 'towers.json')))
ims = {t['name']: Image.open(os.path.join(src, t['name'] + '.png')).convert('RGBA') for t in lst}
boxes = {n: im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() for n, im in ims.items()}
top = min(b[1] for b in boxes.values()) - 4; bot = max(b[3] for b in boxes.values()) + 4
res = {}
for n, im in ims.items():
    b = boxes[n]
    c = im.crop((b[0] - 4, top, b[2] + 4, bot))
    # a silhouette line: faces turned away from the light had no edge on the outside, so towers looked cut off
    m = c.getchannel('A').point(lambda a: 255 if a > 8 else 0)
    # ninth review: Designs A, B and C lose their letter and get a thicker outline instead
    thick = n in ('tower-T4-01', 'tower-T2-01', 'tower-T3-01')
    ring = Image.new('RGBA', c.size, (43, 48, 54, 0)); ring.putalpha(m.filter(ImageFilter.MaxFilter(9 if thick else 3)))
    ring.alpha_composite(c); c = ring
    c = c.resize((c.width // 2, c.height // 2), Image.LANCZOS)
    c.save(os.path.join(out, n + '.png'), optimize=True)
    res[n] = (c.width, c.height)
print(json.dumps(res))
