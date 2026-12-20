"""Map a quad (or triangle) head mesh back onto the GNM head.

Input:  an OBJ remeshed from tmp/gnm_template.obj (any quad/tri remesher works).
Output: quadK_faces.u2.gz, quadK_tri.u2.gz, quadK_bary.f32.gz in gnm-compact/,
        plus an entry in levels.json, so the viewer can deform it with GNM.

Each new vertex is placed on the GNM template surface (closest point), and stored
as the triangle it lies on plus three barycentric weights. The viewer then gets its
position from the deformed GNM mesh, so identity and expression still apply.

Usage: python map_quad_to_gnm.py remeshed.obj [--level-name quad] 
Requires: numpy, trimesh, rtree (pip install numpy trimesh rtree)
"""
import argparse, gzip, json, os
import numpy as np, trimesh
from trimesh.proximity import closest_point
from trimesh.triangles import points_to_barycentric

HERE = os.path.dirname(os.path.abspath(__file__))
COMPACT = os.path.normpath(os.path.join(HERE, '..', '..', 'light-and-form', 'gnm-compact'))

def load_template():
    T = np.frombuffer(gzip.open(os.path.join(COMPACT, 'template.f32.gz')).read(), '<f4').reshape(-1, 3).astype(np.float64)
    F = np.frombuffer(gzip.open(os.path.join(COMPACT, 'faces.u2.gz')).read(), '<u2').reshape(-1, 3).astype(np.int64)
    return T, F

def gz(path, arr):
    with gzip.open(path, 'wb', compresslevel=9) as f:
        f.write(arr.tobytes())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('obj')
    ap.add_argument('--level-name', default='quad')
    a = ap.parse_args()

    T, F = load_template()
    ref = trimesh.Trimesh(T, F, process=False)

    # read the remeshed OBJ, keeping quads as-is (viewer draws them as two triangles)
    V, faces = [], []
    for line in open(a.obj):
        p = line.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'f': faces.append([int(x.split('/')[0]) - 1 for x in p[1:]])
    V = np.asarray(V, np.float64)
    tris = []
    for f in faces:
        if len(f) == 3: tris.append(f)
        elif len(f) == 4: tris += [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]
        else:
            for i in range(1, len(f) - 1): tris.append([f[0], f[i], f[i + 1]])
    tris = np.asarray(tris, np.int64)

    closest, dist, tid = closest_point(ref, V)
    tri = F[tid]
    bary = np.clip(points_to_barycentric(T[tri], closest), 0, 1)
    bary /= bary.sum(1, keepdims=True)

    gz(os.path.join(COMPACT, f'{a.level_name}_faces.u2.gz'), tris.astype('<u2'))
    gz(os.path.join(COMPACT, f'{a.level_name}_tri.u2.gz'), tri.astype('<u2'))
    gz(os.path.join(COMPACT, f'{a.level_name}_bary.f32.gz'), bary.astype('<f4'))

    info_path = os.path.join(COMPACT, 'levels.json')
    info = json.load(open(info_path)) if os.path.exists(info_path) else {}
    info[a.level_name] = dict(vertices=int(len(V)), faces=int(len(tris)),
                              max_dist=float(dist.max()), mean_dist=float(dist.mean()))
    json.dump(info, open(info_path, 'w'), indent=1)
    print(a.level_name, info[a.level_name])

if __name__ == '__main__':
    main()
