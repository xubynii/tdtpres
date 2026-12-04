import sys
from PIL import Image
import numpy as np
# split merged cuts at a given x (fraction of width); keep alpha
def split(name, fx, a, b):
    im = Image.open(f'cut/{name}.png')
    x = int(im.width * fx)
    for part, box in ((a, (0, 0, x, im.height)), (b, (x, 0, im.width, im.height))):
        p = im.crop(box)
        al = np.asarray(p.getchannel('A'))
        ys, xs = np.where(al > 20)
        p = p.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        p.save(f'cut/{part}.png'); print(part, p.size)
split('T2_1', 0.33, 'T2_model', 'T2_laptop')
split('T2_2', 0.42, 'T2_think', 'T2_kneel')
# composite check of the screened photos over paper
for n in ('p-clouds', 'p-crossing', 'p-desk'):
    im = Image.open(f'../images/{n}.png'); bg = Image.new('RGBA', im.size, (246, 245, 242, 255)); bg.alpha_composite(im)
    bg.convert('RGB').resize((700, int(700 * im.height / im.width))).save(f'../../../../AppData/Local/Temp/claude/s/014622767119/scratchpad/v11/{n}-check.jpg', quality=80)
    print(n, 'alpha mean', np.asarray(im.getchannel('A')).mean())
