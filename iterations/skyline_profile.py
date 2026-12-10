"""Line weights of the skyline elevation (Rossi page): thin detail lines, one heavier profile line round the silhouette.
    python -I skyline_variant.py <in.svg> <out.svg> <detail_w> <outline_w> <ground_w> [mode: full|sky] [close]
Reads the <rect> list of skyline-elev.svg (one rect per building, as skyline_elevation.py writes it), keeps every rect,
sets the detail stroke width, and adds the outline of the union of all rects as one path on top.
  full = the whole outer contour of every group of buildings
  sky  = the contour without the edges that face down (the bases), so the heavy line is the profile against the sky
close = gaps narrower than 2 x close (SVG units) between buildings are bridged before the outline is taken (default 0.6)
Widths are in SVG units of the file (viewBox 2377 wide).
"""
import re, sys
from shapely.geometry import box, Point
from shapely.ops import unary_union

src, out, detail_w, outline_w, ground_w = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
mode = sys.argv[6] if len(sys.argv) > 6 else 'full'
E = float(sys.argv[7]) if len(sys.argv) > 7 else 0.6

s = open(src, encoding='utf-8').read()
head = re.search(r'<svg[^>]*>', s).group(0)
rects = [tuple(float(v) for v in m.groups()) for m in re.finditer(r'<rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/>', s)]
ground = re.search(r'<path d="(M0 [-\d.]+H[-\d.]+)"', s).group(1)
assert len(rects) > 100, len(rects)

u = unary_union([box(x - E, y - E, x + w + E, y + h + E) for x, y, w, h in rects]).buffer(-E, join_style=2, mitre_limit=10)
polys = list(u.geoms) if u.geom_type == 'MultiPolygon' else [u]
polys = [p for p in polys if p.area > 0.5]

def f(v):
    return ('%.2f' % v).rstrip('0').rstrip('.')

def clean(pts):
    """drop repeated and collinear points of a closed ring (first point not repeated at the end)"""
    q = []
    for p in pts:
        if not q or abs(p[0] - q[-1][0]) > 1e-6 or abs(p[1] - q[-1][1]) > 1e-6:
            q.append(p)
    changed = True
    while changed and len(q) > 3:
        changed = False
        for i in range(len(q)):
            a, b, c = q[i - 1], q[i], q[(i + 1) % len(q)]
            if abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-6:
                del q[i]; changed = True; break
    return q

d = []; n_pts = 0; n_dropped = 0
for p in polys:
    ring = clean(list(p.exterior.coords)[:-1])
    n_pts += len(ring)
    if mode == 'full':
        d.append('M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in ring) + 'Z')
        continue
    # sky: leave out the horizontal edges whose inside lies above them (y is down in SVG, so "above" is smaller y)
    keep = []
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        base = False
        if abs(a[1] - b[1]) < 1e-6 and abs(a[0] - b[0]) > 1e-6:
            mid = ((a[0] + b[0]) / 2, a[1])
            base = p.contains(Point(mid[0], mid[1] - 0.05)) and not p.contains(Point(mid[0], mid[1] + 0.05))
        keep.append(not base)
        n_dropped += base
    if all(keep):
        d.append('M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in ring) + 'Z'); continue
    # start right after a dropped edge, then write runs of kept edges as open lines
    start = next(i for i in range(len(ring)) if not keep[i - 1] and keep[i]) if any(keep) else None
    if start is None:
        continue
    run = []
    for k in range(len(ring)):
        i = (start + k) % len(ring)
        a, b = ring[i], ring[(i + 1) % len(ring)]
        if keep[i]:
            if not run:
                run = [a]
            run.append(b)
        elif run:
            d.append('M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in run)); run = []
    if run:
        d.append('M' + ' L'.join('%s %s' % (f(x), f(y)) for x, y in run))

body = '\n'.join('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f"/>' % r for r in rects)
svg = [head,
       '<g fill="#fff" stroke="#17242c" stroke-width="%s" stroke-linejoin="miter">' % f(detail_w),
       body,
       '</g><path class="profile" d="%s" fill="none" stroke="#17242c" stroke-width="%s" stroke-linejoin="miter" stroke-linecap="square"/>' % (''.join(d), f(outline_w)),
       '<path d="%s" stroke="#17242c" stroke-width="%s"/></svg>' % (ground, f(ground_w))]
open(out, 'w', encoding='utf-8', newline='\n').write('\n'.join(svg))
print(out, '| rects', len(rects), '| groups', len(polys), '| outline points', n_pts, '| base edges left out', n_dropped, '| detail', f(detail_w), 'outline', f(outline_w), 'ground', f(ground_w), mode)
