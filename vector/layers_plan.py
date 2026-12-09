"""s16, seventh review: "show a 2d view version on the side, make it expand and fly from the deck".
Each layer plate (images/svg/layers/plate-NN.svg) is the map drawn on a flat parallelogram, so one affine
transform turns it back into a plan: the plate's white diamond becomes a 100 x 100 square.
Writes images/svg/layers/plan-NN.svg.
    python -X utf8 -I vector/layers_plan.py
"""
import os, re
import numpy as np

D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'images', 'svg', 'layers')
for n in range(1, 12):
    s = open(os.path.join(D, f'plate-{n:02d}.svg'), encoding='utf-8').read()
    m = re.search(r'<path transform="matrix\(([^)]*)\)" d="M([^"]*)" fill="#ffffff"', s)
    assert m, n
    a, b, c, d, e, f = map(float, m.group(1).replace(',', ' ').split())
    nums = list(map(float, re.findall(r'-?[\d.]+', m.group(2))))
    pts = np.array(nums[:8]).reshape(4, 2)
    P = np.array([[a * x + c * y + e, b * x + d * y + f] for x, y in pts])   # corners in the plate's own svg space
    # name the corners: left (min x), then walk round
    i = int(np.argmin(P[:, 0])); P = np.roll(P, -i, axis=0)
    L, p1, R, p3 = P
    top, bot = (p1, p3) if p1[1] < p3[1] else (p3, p1)
    # plan square: left corner -> (0,100), top -> (0,0), right -> (100,0), bottom -> (100,100) (a quarter turn so north reads up-left as on the board)
    src = np.array([L, top, R]); dst = np.array([[0, 100], [0, 0], [100, 0]])
    A = np.hstack([src, np.ones((3, 1))])
    M = np.linalg.solve(A, dst)          # 3x2: [x y 1] @ M = [X Y]
    ta, tb, tc, td, te, tf = M[0, 0], M[0, 1], M[1, 0], M[1, 1], M[2, 0], M[2, 1]
    inner = re.sub(r'^.*?<svg[^>]*>', '', s, count=1, flags=re.S).rsplit('</svg>', 1)[0]
    inner = inner.replace('id="clip_', f'id="pl{n}_clip_').replace('url(#clip_', f'url(#pl{n}_clip_')
    out = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-2 -2 104 104" width="416" height="416">'
           f'<defs><clipPath id="pl{n}_sq"><rect x="0" y="0" width="100" height="100"/></clipPath></defs>'
           f'<g clip-path="url(#pl{n}_sq)"><g transform="matrix({ta:.6f},{tb:.6f},{tc:.6f},{td:.6f},{te:.4f},{tf:.4f})">{inner}</g></g>'
           f'<rect x="0" y="0" width="100" height="100" fill="none" stroke="#2b3036" stroke-width=".35"/></svg>\n')
    open(os.path.join(D, f'plan-{n:02d}.svg'), 'w', encoding='utf-8').write(out)
    print(n, 'ok')
