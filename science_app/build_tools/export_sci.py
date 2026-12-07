"""Rebuild skeleton/muscles/vessels/brain models of the science-curriculum app from Z-Anatomy's Startup.blend.
Usage: python3 export_sci.py NAME   (NAME = skeleton | muscles | vessels | brain); writes raw/NAME.glb
Each exported node keeps only the glTF extra "layer" that the app uses."""
import bpy, os, sys
NAME = sys.argv[-1]
SRC = os.environ.get('ZA_BLEND', '/home/claude/za/Z-Anatomy/Startup.blend')
OUT = os.environ.get('SCI_RAW', '/home/claude/sci/raw')
bpy.ops.wm.open_mainfile(filepath=SRC, load_ui=False)

def chain(o):
    c, p = [], o.parent
    while p:
        c.append(p.name)
        p = p.parent
    return c

RULES = {  # first matching ancestor group decides the layer; None = leave out
 'skeleton': ('1: Skeletal system', [('Teeth.g', 'teeth'), ('Costal cartilages.g', 'cart'), ('Laryngeal cartilages.g', 'cart'),
              ('Nasal cartilages.g', 'cart'), ('Cranium.g', 'skull'), ('Extracranial bones of head.g', 'skull'),
              ('Auditory ossicles.g', 'skull'), ('Vertebral column.g', 'spine'), ('Thoracic skeleton.g', 'thorax'),
              ('Bones of upper limb.g', 'upper'), ('Bones of pelvic girdle.g', 'pelvis'), ('Bones of lower limb.g', 'lower')]),
 'muscles': ('4: Muscular system', [('Fasciae.g', None), ('Bursae of upper limb.g', None), ('Bursae of lower limb.g', None),
             ('Tendon sheaths of upper limb.g', None), ('Tendon sheaths of lower limb.g', None),
             ('Cranial part of muscular system.g', 'm_head'), ('Cervical part of muscular system.g', 'm_neck'),
             ('Dorsal part of muscular system.g', 'm_back'), ('Thoracic part of muscular system.g', 'm_thorax'),
             ('Abdominal part of muscular system.g', 'm_abd'), ('Pelvic part of muscular system.g', 'm_abd'),
             ('Muscular system of upper limb.g', 'm_upper'), ('Muscular system of lower limb.g', 'm_lower'),
             ('Muscular system.g', 'm_other')]),
 'vessels': ('5: Cardiovascular system', [('Heart.g', None), ('Arteries of heart.g', None), ('Cardiac veins.g', None),
             ('Arterial system.g', 'arteries'), ('Venous system.g', 'veins')]),
 'brain': ('7: Nervous system & Sense organs', [('Telencephalon.g', 'cerebrum'), ('Diencephalon.g', 'cerebrum'),
           ('Cerebellum.g', 'cerebellum'), ('Brainstem.g', 'brainstem'), ('Spinal cord.g', 'cord'), ('Meninges.g', 'meninges')]),
}
colname, rules = RULES[NAME]
col = bpy.data.collections[colname]
mine = set(col.all_objects)
for o in bpy.data.objects:
    if o not in mine:
        o.hide_viewport = True
        for m in o.modifiers:
            if m.type == 'SUBSURF':
                m.show_viewport = False

def layer_of(o):
    anc = chain(o)
    for group, layer in rules:
        if group in anc:
            return layer
    return None

def is_geom(o):
    if o.name.endswith(('.j', '.i')) or o.hide_viewport:
        return False
    if o.type == 'MESH':
        return len(o.data.polygons) > 0
    if o.type == 'CURVE':
        return o.data.bevel_depth > 0 or o.data.bevel_object is not None or o.data.extrude > 0
    return False

for o in bpy.context.view_layer.objects:
    o.select_set(False)
for k in list(bpy.context.scene.keys()):
    del bpy.context.scene[k]
n = 0
for o in col.all_objects:
    if not is_geom(o):
        continue
    lay = layer_of(o)
    if lay is None:
        continue
    for k in list(o.keys()):
        del o[k]
    o['layer'] = lay
    if o.type == 'CURVE':
        o.data.bevel_resolution = min(o.data.bevel_resolution, 1)
        o.data.resolution_u = min(o.data.resolution_u, 4)
    o.select_set(True)
    n += 1
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NAME + '.glb'), use_selection=True, export_apply=True,
                          export_extras=True, export_materials='EXPORT', export_yup=True, export_animations=False,
                          export_skins=False, export_morph=False)
print(NAME, n, 'objects', round(os.path.getsize(os.path.join(OUT, NAME + '.glb')) / 1e6, 1), 'MB', flush=True)
