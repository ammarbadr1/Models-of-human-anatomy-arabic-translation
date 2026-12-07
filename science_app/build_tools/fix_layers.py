"""Give every mesh node a name and a 'layer' extra, inherited from its nearest named/layered ancestor,
then wrap the GLB as the app's models/NAME.json ({"format":"glb-base64",...})."""
import json, struct, base64, sys
def fix(src, dst, default=None):
    b = open(src, 'rb').read()
    L = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + L]); rest = b[20 + L:]
    par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
    def anc(i, key):
        while i is not None:
            n = j['nodes'][i]
            v = (n.get('extras') or {}).get('layer') if key == 'layer' else n.get('name')
            if v: return v
            i = par.get(i)
        return None
    left = 0
    for i, n in enumerate(j['nodes']):
        if not n.get('name'): n['name'] = anc(i, 'name') or 'part'
        if not (n.get('extras') or {}).get('layer'):
            lay = anc(i, 'layer') or default
            if lay: n.setdefault('extras', {})['layer'] = lay
            elif 'mesh' in n: left += 1
    # Z-Anatomy colours many materials in shader nodes that glTF does not carry; give white ones a colour by layer
    COL = {'m_head': (.62, .2, .18), 'm_neck': (.62, .2, .18), 'm_back': (.62, .2, .18), 'm_thorax': (.62, .2, .18),
           'm_abd': (.62, .2, .18), 'm_upper': (.62, .2, .18), 'm_lower': (.62, .2, .18), 'm_other': (.62, .2, .18),
           'cerebrum': (.86, .72, .7), 'cerebellum': (.78, .58, .55), 'brainstem': (.84, .66, .52), 'cord': (.9, .82, .6),
           'meninges': (.75, .78, .85), 'arteries': (.75, .14, .14), 'veins': (.2, .25, .7)}
    used = {}
    for n in j['nodes']:
        if 'mesh' in n:
            for pr in j['meshes'][n['mesh']]['primitives']:
                if 'material' in pr: used.setdefault(pr['material'], (n.get('extras') or {}).get('layer'))
    for mi, lay in used.items():
        m = j['materials'][mi]; pbr = m.setdefault('pbrMetallicRoughness', {})
        if lay in COL and pbr.get('baseColorFactor', [1, 1, 1, 1])[:3] == [1, 1, 1]:
            pbr['baseColorFactor'] = list(COL[lay]) + [pbr.get('baseColorFactor', [1, 1, 1, 1])[3]]
    for m in j['materials']:  # Blender's emission settings would make the parts glow white
        m.pop('emissiveFactor', None); m.pop('emissiveTexture', None)
        (m.get('extensions') or {}).pop('KHR_materials_emissive_strength', None)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    json.dump({'format': 'glb-base64', 'bytes': len(glb), 'data': base64.b64encode(glb).decode()}, open(dst, 'w'))
    return left
if __name__ == '__main__':
    print(sys.argv[1], 'mesh nodes still without layer:', fix(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None))
