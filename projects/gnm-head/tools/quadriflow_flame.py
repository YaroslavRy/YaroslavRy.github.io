"""Quad-remesh the FLAME head in Blender (Quadriflow), then save it as an OBJ.

How to run: open Blender, go to the Scripting tab, open this file (Open...),
then press Run Script. The result is saved to tmp/flame_quad.obj in the repo.
Change TARGET_FACES to set the quad count (try 8000 to 15000).
"""
import os
import bpy

REPO = os.path.expanduser("~/Documents/Projects/MyGithubIO/YaroslavRy.github.io")
SRC = os.path.join(REPO, "tmp", "flame_neutral.obj")
OUT = os.path.join(REPO, "tmp", "flame_quad.obj")
TARGET_FACES = 10000

# start from an empty scene
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

bpy.ops.wm.obj_import(filepath=SRC)
head = bpy.context.selected_objects[0]
bpy.context.view_layer.objects.active = head

# Quadriflow turns the triangles into a quad-dominant mesh with about TARGET_FACES faces
bpy.ops.object.quadriflow_remesh(
    use_mesh_symmetry=False,
    use_preserve_sharp=False,
    use_preserve_boundary=False,
    preserve_attributes=False,
    smooth_normals=True,
    mode="FACES",
    target_faces=TARGET_FACES,
    seed=0,
)

# report what we got
mesh = head.data
quads = sum(1 for p in mesh.polygons if len(p.vertices) == 4)
tris = sum(1 for p in mesh.polygons if len(p.vertices) == 3)
print(f"result: {len(mesh.vertices)} verts, {len(mesh.polygons)} faces, {quads} quads, {tris} tris")

bpy.ops.wm.obj_export(filepath=OUT, export_selected_objects=True)
print("saved", OUT)
