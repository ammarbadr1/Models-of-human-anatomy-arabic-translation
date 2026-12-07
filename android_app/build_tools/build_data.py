import json, re, csv, glob, os, sys
R='/home/claude/models-of-human-anatomy-arabic-translation'
OUT='/home/claude/app/www/data'; os.makedirs(OUT, exist_ok=True)
tx=json.load(open('/home/claude/za/texts.json'))
tsv={r['English']: r['Arabic'] for r in csv.DictReader(open(R+'/Blender_ar/translations_ar.tsv',encoding='utf-8'),delimiter='\t') if r['Arabic']}
lines=open(R+'/TA2.csv',encoding='utf-8').read().split('\n')
for l in lines[2:]:
    c=l.split(';')
    if len(c)>8 and c[1].strip() and c[8].strip(): tsv.setdefault(c[1].strip(), c[8].strip())
ar_def={}
for f in sorted(glob.glob(R+'/Definitions_ar/*.json')):
    if f.endswith('_blender.json'): continue
    d=json.load(open(f,encoding='utf-8'))
    if isinstance(d,list):
        for e in d:
            if isinstance(e,dict) and 'name' in e and 'ar' in e and 'idx' in e: ar_def[e['name']]=e['ar']
SUF=re.compile(r'^(.*)\.([a-z0-9]{1,4})$')
def base(n):
    m=SUF.match(n); b,s=(m.group(1),m.group(2)) if m else (n,'')
    return b, s
def arname(b):
    for k in (b, b.strip('()'), b.replace('(','').replace(')','')):
        if k in tsv: return tsv[k]
    return None
def side(s):
    return 'r' if s.endswith('r') else ('l' if s.endswith('l') else '')
def clean_en(t):  # drop leading title line(s) from Blender texts
    return t.strip()
systems=json.load(open('/home/claude/app/systems.json',encoding='utf-8'))
items={}; defs_ar={}; defs_en={}; missing=set(); where={}
for sysd in systems:
    n=sysd['n']; fn=f'/home/claude/app/raw/s{n}.glb'
    import struct
    b=open(f'/home/claude/app/opt/s{n}.glb','rb').read(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L])
    for node in j['nodes']:
        if 'mesh' not in node: continue
        nm=node.get('name',''); dn=(node.get('extras') or {}).get('dn', base(nm)[0])
        bb,s=base(nm); key=base(dn)[0] if dn else bb
        a=arname(key) or arname(bb)
        if not a: missing.add(key)
        items.setdefault(key, {'en': key, 'ar': a or ''})
        w=where.setdefault(key, [])
        if n not in w: w.append(n)
        if key in ar_def: defs_ar[key]=ar_def[key]
        elif key in tx and len(tx[key].split())>6: defs_en[key]=clean_en(tx[key])
labels=json.load(open('/home/claude/app/raw/s1_labels.json'))
for l in labels:
    key=l['name']; a=arname(key)
    items.setdefault(key, {'en': key, 'ar': a or ''})
    if not a: missing.add(key)
    where.setdefault(key, []).append('L')
    if key in ar_def: defs_ar[key]=ar_def[key]
    elif key in tx and len(tx[key].split())>6: defs_en[key]=clean_en(tx[key])
json.dump(items, open(OUT+'/names.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
json.dump(defs_ar, open(OUT+'/defs_ar.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
json.dump(defs_en, open(OUT+'/defs_en.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
json.dump(where, open(OUT+'/where.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
json.dump(systems, open(OUT+'/systems.json','w',encoding='utf-8'), ensure_ascii=False)
json.dump(labels, open(OUT+'/labels_s1.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('names',len(items),'missing ar',len(missing),'defs_ar',len(defs_ar),'defs_en',len(defs_en))
print(sorted(missing)[:25])
for f in glob.glob(OUT+'/*.json'): print(f, os.path.getsize(f)//1024,'KB')
