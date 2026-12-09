# Split a type plate into towers (one tower = one plug + everything standing on it); report and optionally drop the T0 box.
import struct, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
M = r'C:/Users/sinnie/OneDrive/Desktop/tdt-board/models/'

def rd(n):
    b = open(M + n + '.bin', 'rb').read(); nv, nt = struct.unpack('<II', b[:8])
    v = np.frombuffer(b, np.float32, nv * 3, 8).reshape(-1, 3); f = np.frombuffer(b, np.uint32, nt * 3, 8 + nv * 12).reshape(-1, 3)
    return v.copy(), f.copy()

def wr(n, v, f):
    v = v.astype(np.float32); f = f.astype(np.uint32)
    open(M + n + '.bin', 'wb').write(struct.pack('<II', len(v), len(f)) + v.tobytes() + f.tobytes())

def towers(v, f):
    nv = len(v); e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]])
    g = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nv, nv))
    n, lab = connected_components(g, directed=False)
    flab = lab[f[:, 0]]
    comps = []
    for c in range(n):
        fs = np.where(flab == c)[0]; vs = v[np.unique(f[fs])]
        comps.append(dict(fs=fs, mn=vs.min(0), mx=vs.max(0)))
    # plugs = components touching z=0 with the largest footprint; attach others by XY centre
    plugs = [c for c in comps if c['mn'][2] < 0.5]
    plugs.sort(key=lambda c: -(c['mx'][0] - c['mn'][0]) * (c['mx'][1] - c['mn'][1]))
    groups = []
    for c in comps:
        cx, cy = (c['mn'][:2] + c['mx'][:2]) / 2
        host = None
        for i, p in enumerate(groups):
            if p['mn'][0] - 1 <= cx <= p['mx'][0] + 1 and p['mn'][1] - 1 <= cy <= p['mx'][1] + 1: host = p; break
        if host is None: groups.append(dict(mn=c['mn'].copy(), mx=c['mx'].copy(), fs=[c['fs']], h=c['mx'][2]))
        else: host['fs'].append(c['fs']); host['h'] = max(host['h'], c['mx'][2]); host['mn'] = np.minimum(host['mn'], c['mn']); host['mx'] = np.maximum(host['mx'], c['mx'])
    return groups

key = sys.argv[1]
v, f = rd('type-' + key)
gs = towers(v, f)
print(key, len(gs), 'groups;', [(round(float(g['h'])), sum(len(x) for x in g['fs'])) for g in gs])
if len(sys.argv) > 2 and sys.argv[2] == 'dropbox':
    box = min(gs, key=lambda g: sum(len(x) for x in g['fs']))
    keep = np.concatenate([np.concatenate(g['fs']) for g in gs if g is not box])
    ff = f[keep]; used, inv = np.unique(ff, return_inverse=True)
    vv = v[used]; vv = vv - vv.min(0)
    wr('type-' + key, vv, inv.reshape(-1, 3)); print('dropped box with', sum(len(x) for x in box['fs']), 'tris; kept', len(keep))
