"""Export one Z-Anatomy system (collection "N: ...") from Startup.blend to raw/sN.glb.
Run once per system (memory): python3 export_atlas.py N
Objects outside the system are hidden so Blender does not evaluate them.
Leader lines (.j, and 2-vertex .i pointers) are skipped; label anchors go to raw/sN_labels.json."""
import bpy, json, os, sys, time, collections
NUM = sys.argv[-1]
SRC = os.environ.get('ZA_BLEND', '/home/claude/za/Z-Anatomy/Startup.blend')
OUT = os.environ.get('ZA_OUT', '/home/claude/app/raw')
bpy.ops.wm.open_mainfile(filepath=SRC, load_ui=False)
col = [c for c in bpy.context.scene.collection.children if c.name.split(':')[0] == NUM][0]
mine = set(col.all_objects)
for o in bpy.data.objects:
    if o not in mine:
        o.hide_viewport = True
def is_geom(o):
    if o.name.endswith('.j') or o.hide_viewport:
        return False
    if o.type == 'MESH':
        return len(o.data.polygons) > 0
    if o.type == 'CURVE':
        return o.data.bevel_depth > 0 or o.data.bevel_object is not None or o.data.extrude > 0
    return False
sel = [o for o in col.all_objects if is_geom(o)]
for o in sel:  # lighter tubes for vessels and nerves
    if o.type == 'CURVE':
        o.data.bevel_resolution = min(o.data.bevel_resolution, 1)
        o.data.resolution_u = min(o.data.resolution_u, 4)
for o in bpy.data.objects:  # do not subdivide what is only a dependency
    if o not in mine:
        for m in o.modifiers:
            if m.type == 'SUBSURF':
                m.show_viewport = False
for o in bpy.context.view_layer.objects:
    o.select_set(False)
for o in sel:
    for k in list(o.keys()):  # keep only what the app needs in glTF extras
        del o[k]
    o['dn'] = o.data.name
    o.select_set(True)
for k in list(bpy.context.scene.keys()):
    del bpy.context.scene[k]
t = time.time()
fn = os.path.join(OUT, f's{NUM}.glb')
bpy.ops.export_scene.gltf(filepath=fn, use_selection=True, export_apply=True, export_extras=True,
                          export_materials='EXPORT', export_yup=True, export_animations=False,
                          export_skins=False, export_morph=False)
# label anchors: .i pointer lines (2 vertices); the end far from the label is on the structure
pointers = [o for o in col.all_objects if o.type == 'MESH' and o.name.endswith('.i')]
for o in pointers:  # hidden objects are not evaluated, so their hooks would not move
    o.hide_viewport = False
dg = bpy.context.evaluated_depsgraph_get()
labels = []
for o in col.all_objects:
    if o.type != 'MESH' or not o.name.endswith('.i'):
        continue
    e = o.evaluated_get(dg)
    m = e.to_mesh()
    pts = [e.matrix_world @ v.co for v in m.vertices]
    e.to_mesh_clear()
    if len(pts) != 2:
        continue
    hooked = [m.vertex_indices[0] for m in o.modifiers if m.type == 'HOOK' and m.object is not None
              and m.object.type == 'MESH' and len(m.vertex_indices) == 1]
    lab = bpy.data.objects.get(o.name[:-2] + '.t')
    if hooked and hooked[0] < 2:  # the vertex hooked to the bone is the anchor
        a = pts[hooked[0]]
    elif lab is not None:
        lp = lab.matrix_world.translation
        a = max(pts, key=lambda p: (p - lp).length)
    else:
        a = pts[1]
    labels.append({'name': o.name[:-2], 'p': [round(a.x, 5), round(a.z, 5), round(-a.y, 5)]})  # to glTF Y-up
json.dump(labels, open(os.path.join(OUT, f's{NUM}_labels.json'), 'w'))
print(f's{NUM}', col.name, len(sel), dict(collections.Counter(o.type for o in sel)), 'labels', len(labels),
      round(time.time() - t, 1), 's', round(os.path.getsize(fn) / 1e6, 1), 'MB', flush=True)
