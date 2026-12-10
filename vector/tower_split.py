"""Split each type plate mesh (type-T1..T5.bin: the 3D-printed plates, every tower of a type on one base) into its
single towers, for s18 (9 Dec, eighth review: "I want each tower to be laid out separately").

Connected components of the welded mesh; components whose footprints overlap are one tower (shaft + podium pad);
the shared plate slab, if there is one, is dropped. Writes models/tower-T<k>-<nn>.bin (same format as the plates:
<II nv nt> float32 xyz, uint32 tri) and models/towers.json listing them in plate order (rows back to front, left to
right).

python -I tower_split.py <dir with type-T*.bin> [--report]
"""
import sys, struct, json, os
import numpy as np

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models')
REPORT = '--report' in sys.argv
EXPECT = {'T1': 16, 'T2': 8, 'T3': 8, 'T4': 18, 'T5': 3}


def read(p):
    b = open(p, 'rb').read()
    nv, nt = struct.unpack('<II', b[:8])
    v = np.frombuffer(b, np.float32, nv * 3, 8).reshape(-1, 3).astype(np.float64)
    f = np.frombuffer(b, np.uint32, nt * 3, 8 + nv * 12).reshape(-1, 3).astype(np.int64)
    return v, f


def write(p, v, f):
    with open(p, 'wb') as fh:
        fh.write(struct.pack('<II', len(v), len(f)))
        fh.write(v.astype(np.float32).tobytes()); fh.write(f.astype(np.uint32).tobytes())


def components(nv, f):
    par = np.arange(nv)

    def find(x):
        r = x
        while par[r] != r: r = par[r]
        while par[x] != r: par[x], x = r, par[x]
        return r
    for a, b, c in f:
        ra, rb, rc = find(a), find(b), find(c)
        par[rb] = ra; par[find(rc)] = ra
    roots = np.array([find(i) for i in range(nv)])
    lab = {r: k for k, r in enumerate(np.unique(roots))}
    vl = np.array([lab[r] for r in roots])
    return vl, len(lab)


def main():
    out = []
    for t, n_exp in EXPECT.items():
        v, f = read(os.path.join(SRC, f'type-{t}.bin'))
        vl, n = components(len(v), f)
        fl = vl[f[:, 0]]
        boxes = []
        for k in range(n):
            pts = v[vl == k]
            boxes.append((pts.min(0), pts.max(0), k))
        span = v.max(0) - v.min(0)
        # the plate slab: a component as wide as the whole plate in x and y
        slab = [b[2] for b in boxes if (b[1][0] - b[0][0]) > 0.6 * span[0] and (b[1][1] - b[0][1]) > 0.6 * span[1]]
        keep = [b for b in boxes if b[2] not in slab]
        # merge components whose xy boxes overlap (a shaft standing on its pad, a belt round a shaft)
        grp = list(range(len(keep)))

        def g(i):
            while grp[i] != i: i = grp[i]
            return i
        changed = True
        while changed:
            changed = False
            for i in range(len(keep)):
                for j in range(i + 1, len(keep)):
                    a, b = keep[i], keep[j]
                    if g(i) != g(j) and (a[0][:2] < b[1][:2] - 1e-3).all() and (b[0][:2] < a[1][:2] - 1e-3).all():
                        grp[g(j)] = g(i); changed = True
        towers = {}
        for i, b in enumerate(keep): towers.setdefault(g(i), []).append(b[2])
        if REPORT:
            print(t, 'verts', len(v), 'tris', len(f), 'components', n, 'slab', len(slab), 'towers', len(towers), 'expected', n_exp,
                  'span', np.round(span, 1))
            hs = sorted(round(float(max(boxes[c][1][2] for c in cs) - min(boxes[c][0][2] for c in cs)), 1) for cs in towers.values())
            print('   heights', hs)
            continue
        items = []
        for cs in towers.values():
            m = np.isin(fl, cs)
            ff = f[m]
            used, inv = np.unique(ff, return_inverse=True)
            vv = v[used]
            items.append((vv, inv.reshape(-1, 3)))
        # plate order: back row first (largest y), then left to right
        cy = np.array([it[0][:, 1].mean() for it in items]); cx = np.array([it[0][:, 0].mean() for it in items])
        order = sorted(range(len(items)), key=lambda i: (-round(cy[i] / (span[1] / 6)), cx[i]))
        for n_, i in enumerate(order, 1):
            vv, ff = items[i]
            name = f'tower-{t}-{n_:02d}'
            write(os.path.join(OUT, name + '.bin'), vv, ff)
            out.append({'name': name, 'type': t, 'h': round(float(vv[:, 2].max() - vv[:, 2].min()), 2),
                        'w': round(float(max(np.ptp(vv[:, 0]), np.ptp(vv[:, 1]))), 2), 'tris': int(len(ff))})
        print(t, len(items), 'towers written (expected', n_exp, ')')
    if not REPORT:
        json.dump(out, open(os.path.join(OUT, 'towers.json'), 'w'), indent=1)


main()
