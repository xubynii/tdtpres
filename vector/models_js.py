# Designs A, B and C from "Selected designs A B C - Bambu A1 project (white, 2.0 h).3mf" (made by mesh_extract.py abc),
# packed into js/models-abc.js for the spinning models on s19: positions as int16 in centimetres... scaled to fit, indices as uint16.
import struct, base64, json
import numpy as np
M = r'C:/Users/sinnie/OneDrive/Desktop/tdt-board/models/'
OUT = r'C:/Users/sinnie/OneDrive/Desktop/tdt-board/js/models-abc.js'
res = {}
for k, n in (('A', 'abc-1'), ('B', 'abc-2'), ('C', 'abc-3')):
    b = open(M + n + '.bin', 'rb').read(); nv, nt = struct.unpack('<II', b[:8])
    v = np.frombuffer(b, np.float32, nv * 3, 8).reshape(-1, 3); f = np.frombuffer(b, np.uint32, nt * 3, 8 + nv * 12)
    assert nv < 65536
    s = float(np.abs(v).max()) / 32000.0
    q = np.round(v / s).astype('<i2')
    res[k] = {'s': s, 'v': base64.b64encode(q.tobytes()).decode(), 'i': base64.b64encode(f.astype('<u2').tobytes()).decode()}
    print(k, nv, nt)
open(OUT, 'w', encoding='utf-8').write('/* Designs A, B and C as printed (Selected designs A B C, Bambu A1 project, 1:2000), in metres, Z up.\n   Made by vector/models_js.py. */\nwindow.TDT_MODELS = ' + json.dumps(res) + ';\n')
