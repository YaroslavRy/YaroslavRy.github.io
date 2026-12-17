"""Turn a GNM head export (npz with v, f) into the viewer's embedded LOD format.

usage: python3 make_static_female.py <head.npz> female-static.json
Head is centred on x/z, its base at y=0 and its height set to 4 units.
Positions are quantised to int16 against a range of +/-4.5 units.
"""
import sys, json, base64
import numpy as np
d = np.load(sys.argv[1]); v = d['v'].astype(float); f = d['f'].astype('<u2')
cx = (v[:, 0].min() + v[:, 0].max()) / 2; cz = (v[:, 2].min() + v[:, 2].max()) / 2; y0 = v[:, 1].min()
k = 4.0 / (v[:, 1].max() - y0)
w = (v - [cx, y0, cz]) * k
S = 4.5
q = np.round(np.clip(w / S, -1, 1) * 32767).astype('<i2')
out = {'s': S, 'v': base64.b64encode(q.tobytes()).decode(), 'i': base64.b64encode(f.tobytes()).decode()}
json.dump(out, open(sys.argv[2], 'w'))
print('verts', len(v), 'faces', len(f), 'height', round(float(w[:, 1].max() - w[:, 1].min()), 3))
