"""Draw the 50 selected iterations as isometric cut-outs for the title page.
Reads 'Vancouver Tall - 50 Selected Iterations.3dm' with rhino3dm (no meshes stored, so each face is drawn
from its boundary edges), projects in the title figure's isometric (x-y)cos30, (x+y)/2 - z, sorts faces
back to front and fills them like the figure's towers (top white, +x face light, +y face mid) with ink hairlines.
    python -I draw_iterations.py      -> ../images/it/it-01.png .. it-50.png + iterations.json (anchor, size)
"""
import json, math, os
import rhino3dm
from PIL import Image, ImageDraw

SRC = r'C:\Users\sinnie\OneDrive\Desktop\vtc-option3-q36\board2C\src\Vancouver Tall - 50 Selected Iterations.3dm'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'images', 'it')
os.makedirs(OUT, exist_ok=True)
C = math.cos(math.pi / 6)
PX = 2.0          # pixels per metre in the PNG (the page scales it)
SS = 3            # supersampling
INK = (23, 36, 44, 255)
TOP, RIGHT, LEFT = (255, 255, 255, 255), (241, 240, 236, 255), (226, 224, 218, 255)


def edge_pts(e, n=10):
    d = e.Domain
    if e.IsLinear() if hasattr(e, 'IsLinear') else False:
        return [e.PointAtStart, e.PointAtEnd]
    return [e.PointAt(d.T0 + (d.T1 - d.T0) * k / n) for k in range(n + 1)]


def face_poly(b, f):
    pts = []
    for t in f.OuterLoop.Trims:
        if t.EdgeIndex < 0:
            continue
        p = edge_pts(b.Edges[t.EdgeIndex])
        if t.IsReversed:
            p = p[::-1]
        pts.extend(p if not pts else p[1:])
    return pts


def normal(f):
    d0, d1 = f.Domain(0), f.Domain(1)
    n = f.NormalAt((d0.T0 + d0.T1) / 2, (d1.T0 + d1.T1) / 2)
    v = [n.X, n.Y, n.Z]
    if f.OrientationIsReversed:
        v = [-a for a in v]
    return v


m = rhino3dm.File3dm.Read(SRC)
towers = {}
for o in m.Objects:
    towers.setdefault(m.Layers[o.Attributes.LayerIndex].Name, []).append(o.Geometry)

meta = {}
for name in sorted(towers):
    faces = []
    for b in towers[name]:
        if not isinstance(b, rhino3dm.Brep):
            continue
        for f in b.Faces:
            poly = face_poly(b, f)
            if len(poly) < 3:
                continue
            nx, ny, nz = normal(f)
            # a closed solid: faces turned away from the viewer (who looks along -(1,1,1)) are hidden
            if nx + ny + nz < -1e-3 and len(towers[name]) > 0:
                facing = False
            else:
                facing = True
            depth = sum(p.X + p.Y + p.Z for p in poly) / len(poly)
            fill = TOP if nz > 0.6 else (RIGHT if nx >= ny else LEFT)
            faces.append((depth, poly, fill, facing))
    allp = [p for _, poly, _, _ in faces for p in poly]
    cx = (min(p.X for p in allp) + max(p.X for p in allp)) / 2
    cy = (min(p.Y for p in allp) + max(p.Y for p in allp)) / 2
    z0 = min(p.Z for p in allp)
    proj = lambda p: ((p.X - cx - (p.Y - cy)) * C, (p.X - cx + p.Y - cy) / 2 - (p.Z - z0))
    xs = [proj(p)[0] for p in allp]; ys = [proj(p)[1] for p in allp]
    x0, x1, y0, y1 = min(xs) - 2, max(xs) + 2, min(ys) - 2, max(ys) + 2
    W, H = int((x1 - x0) * PX * SS) + 1, int((y1 - y0) * PX * SS) + 1
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    lw = max(1, round(0.9 * SS))
    for depth, poly, fill, facing in sorted(faces, key=lambda a: a[0]):
        if not facing:
            continue
        q = [((proj(p)[0] - x0) * PX * SS, (proj(p)[1] - y0) * PX * SS) for p in poly]
        dr.polygon(q, fill=fill)
        dr.line(q + [q[0]], fill=INK, width=lw, joint='curve')
    im = im.resize((W // SS, H // SS), Image.LANCZOS)
    fn = 'it-%s.png' % name
    im.save(os.path.join(OUT, fn), optimize=True)
    # anchor: where the footprint centre (ground) sits in the image, in metres of the projection
    meta[name] = {'file': 'images/it/' + fn, 'w': round(x1 - x0, 2), 'h': round(y1 - y0, 2), 'ax': round(-x0, 2), 'ay': round(-y0, 2), 'height': round(max(p.Z for p in allp) - z0, 1)}
    print(name, im.size, meta[name]['height'], 'm')

json.dump(meta, open(os.path.join(HERE, 'iterations.json'), 'w'), indent=1)
