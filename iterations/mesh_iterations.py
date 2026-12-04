# Headless Rhino 8: mesh the 50 selected iterations and Vancouver Commons, write vertices and faces as JSON.
# Run: downtown-axo\scripts\run_rhino.ps1 -Script <this> -Log <folder>\mesh_log.txt
import json, os, traceback
import Rhino
from Rhino.Geometry import Mesh, MeshingParameters

HERE = r"C:\Users\sinnie\OneDrive\Desktop\tdt-board\iterations"
LOG = os.path.join(HERE, "mesh_log.txt")
SRC50 = r"C:\Users\sinnie\OneDrive\Desktop\vtc-option3-q36\board2C\src\Vancouver Tall - 50 Selected Iterations.3dm"
SRCVC = r"C:\Users\sinnie\Downloads\board handoff 2026-11-27 update\03 Rhino models\Vancouver Commons (R251_11, toolkit remodel).3dm"


def log(s):
    with open(LOG, "a") as f:
        f.write(s + "\n")


def mesh_of(geo, mp):
    out = []
    b = None
    if isinstance(geo, Rhino.Geometry.Extrusion):
        geo = geo.ToBrep()
    if isinstance(geo, Rhino.Geometry.Brep):
        ms = Mesh.CreateFromBrep(geo, mp)
        if ms:
            out.extend(ms)
    elif isinstance(geo, Rhino.Geometry.Mesh):
        out.append(geo)
    elif isinstance(geo, Rhino.Geometry.SubD):
        b = Rhino.Geometry.Mesh.CreateFromSubD(geo, 1)
        if b:
            out.append(b)
    return out


def dump(meshes):
    V, F = [], []
    for m in meshes:
        m.Faces.ConvertQuadsToTriangles()
        base = len(V)
        for v in m.Vertices:
            V.append([round(v.X, 2), round(v.Y, 2), round(v.Z, 2)])
        for f in m.Faces:
            F.append([base + f.A, base + f.B, base + f.C])
    return V, F


try:
    open(LOG, "w").close()
    mp = MeshingParameters.Coarse
    mp.SimplePlanes = True
    res = {}
    f = Rhino.FileIO.File3dm.Read(SRC50)
    layers = {i: f.AllLayers.FindIndex(i) for i in range(len(f.AllLayers))}
    groups = {}
    for o in f.Objects:
        li = o.Attributes.LayerIndex
        groups.setdefault(f.AllLayers.FindIndex(li).Name, []).extend(mesh_of(o.Geometry, mp))
    for name, ms in sorted(groups.items()):
        res[name] = dump(ms)
        log("%s meshes %d verts %d faces %d" % (name, len(ms), len(res[name][0]), len(res[name][1])))
    g = Rhino.FileIO.File3dm.Read(SRCVC)
    vc, vl = [], {}
    for o in g.Objects:
        lay = g.AllLayers.FindIndex(o.Attributes.LayerIndex)
        if not lay.IsVisible:
            continue
        ms = mesh_of(o.Geometry, mp)
        vc.extend(ms)
        vl[lay.FullPath] = vl.get(lay.FullPath, 0) + len(ms)
    res["VC"] = dump(vc)
    log("VC verts %d faces %d layers %s" % (len(res["VC"][0]), len(res["VC"][1]), json.dumps(vl)))
    with open(os.path.join(HERE, "iterations_mesh.json"), "w") as fh:
        json.dump(res, fh)
    log("done")
except Exception:
    log(traceback.format_exc())
Rhino.RhinoDoc.ActiveDoc.Modified = False
