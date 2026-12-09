# Extract meshes from the A/B/C 3mf and the per-type STLs into compact binaries for three.js.
# Output format (little endian): uint32 nv, uint32 nt, float32[nv*3] positions (metres, Z up), uint32[nt*3] indices
import sys, zipfile, struct, re, os, json
import numpy as np
import xml.etree.ElementTree as ET

SRC = r'C:/Users/sinnie/Downloads/model iteration'
TYP = SRC + '/4 Towers by type - one plate, one colour each-20261209T111316Z-1-001/4 Towers by type - one plate, one colour each'
OUT = r'C:/Users/sinnie/OneDrive/Desktop/tdt-board/models'
os.makedirs(OUT, exist_ok=True)
NS = '{http://schemas.microsoft.com/3dmanufacturing/core/2015/02}'

def weld(v, f):
    q = np.round(v / 1e-4).astype(np.int64)
    _, idx, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    return v[idx], inv.reshape(-1)[f]

def write(name, v, f):
    v = v.astype(np.float32); f = f.astype(np.uint32)
    with open(OUT + '/' + name + '.bin', 'wb') as fh:
        fh.write(struct.pack('<II', len(v), len(f))); fh.write(v.tobytes()); fh.write(f.tobytes())
    print(name, len(v), 'verts', len(f), 'tris', 'bbox', v.min(0).round(2), v.max(0).round(2))

def read_3mf_objects(path):
    z = zipfile.ZipFile(path)
    names = {}
    try:
        cfg = z.read('Metadata/model_settings.config').decode('utf-8', 'replace')
        for m in re.finditer(r'<object id="(\d+)">(.*?)</object>', cfg, re.S):
            n = re.search(r'key="name" value="([^"]*)"', m.group(2))
            if n: names[m.group(1)] = n.group(1)
    except KeyError: pass
    objs = []
    for fn in sorted(x for x in z.namelist() if x.endswith('.model')):
        root = ET.fromstring(z.read(fn))
        for ob in root.iter(NS + 'object'):
            mesh = ob.find(NS + 'mesh')
            if mesh is None: continue
            v = np.array([[float(e.get('x')), float(e.get('y')), float(e.get('z'))] for e in mesh.iter(NS + 'vertex')])
            f = np.array([[int(e.get('v1')), int(e.get('v2')), int(e.get('v3'))] for e in mesh.iter(NS + 'triangle')])
            objs.append((fn, ob.get('id'), v, f))
    return names, objs

def read_stl(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[80:84])[0]
    if 84 + n * 50 == len(b):
        a = np.frombuffer(b[84:], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), count=n)
        tri = a['v'].reshape(-1, 3).astype(np.float64)
    else:
        tri = np.array([[float(x) for x in l.split()[1:]] for l in b.decode('ascii', 'replace').splitlines() if l.strip().startswith('vertex')])
    f = np.arange(len(tri)).reshape(-1, 3)
    return weld(tri, f)

if sys.argv[1] == 'abc':
    names, objs = read_3mf_objects(SRC + '/Selected designs A B C - Bambu A1 project (white, 2.0 h).3mf')
    print('names', names)
    for fn, oid, v, f in objs:
        print(fn, oid, v.shape, f.shape, v.min(0).round(1), v.max(0).round(1))
    json.dump({'names': names}, open(OUT + '/abc-names.json', 'w'))
    for k, (fn, oid, v, f) in enumerate(objs):
        v = v - [ (v[:,0].min()+v[:,0].max())/2, (v[:,1].min()+v[:,1].max())/2, v[:,2].min() ]
        write('abc-%d' % (k + 1), v * 2.0, f)   # 1:2000 model mm -> metres
elif sys.argv[1] == 'types':
    for fn in sorted(os.listdir(TYP)):
        if not fn.endswith('.stl'): continue
        v, f = read_stl(TYP + '/' + fn)
        key = fn.split(' ')[0]
        v = v - [v[:,0].min(), v[:,1].min(), v[:,2].min()]
        write('type-' + key, v * 2.0, f)
