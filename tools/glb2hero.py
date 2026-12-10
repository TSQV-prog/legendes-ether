"""Convertit un GLB animé Meshy (Mixamo) en x3d/hero/{id}.json pour le jeu.
- animations : rotations en int16 normalisé, translation des hanches seulement, pas d'échelle
- aucune réduction du nombre d'images clés (pas de rééchantillonnage)
- images et buffer intégrés en data URI
Usage : python3 glb2hero.py entree.glb sortie.json
"""
import sys, json, struct, base64
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
J = json.loads(b[20:20 + jl])
bl = struct.unpack('<I', b[20 + jl:24 + jl])[0]
BIN = b[28 + jl:28 + jl + bl]
A, V = J['accessors'], J['bufferViews']
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
DT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32, 5122: np.int16}


def read(i):
    a = A[i]; v = V[a['bufferView']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    n = a['count'] * NC[a['type']]
    arr = np.frombuffer(BIN, DT[a['componentType']], n, off)
    return arr.reshape(a['count'], NC[a['type']])


out = bytearray(); views = []; accs = []


def add_view(data, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
    if target: v['target'] = target
    out.extend(data); views.append(v); return len(views) - 1


def add_acc(arr, typ, ctype, normalized=False, minmax=False, target=None):
    vi = add_view(arr.tobytes(), target)
    a = {'bufferView': vi, 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
    if normalized: a['normalized'] = True
    if minmax:
        a['min'] = [float(x) for x in arr.min(0)]; a['max'] = [float(x) for x in arr.max(0)]
    accs.append(a); return len(accs) - 1


remap = {}


def copy_acc(i, target=None):
    if i in remap: return remap[i]
    a = A[i]; arr = read(i).copy()
    na = add_acc(arr, a['type'], a['componentType'], a.get('normalized', False), 'min' in a, target)
    remap[i] = na; return na


# maillages
for m in J['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: copy_acc(v, 34962) for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = copy_acc(p['indices'], 34963)
for s in J.get('skins', []):
    s['inverseBindMatrices'] = copy_acc(s['inverseBindMatrices'])

# animations
names = {i: n.get('name', '') for i, n in enumerate(J['nodes'])}
stats = []
for an in J['animations']:
    ch2, sm2 = [], []
    for ch in an['channels']:
        path = ch['target']['path']; node = ch['target']['node']
        if path == 'scale': continue
        if path == 'translation' and not names[node].endswith('Hips'): continue
        s = an['samplers'][ch['sampler']]
        inp = copy_acc(s['input'])
        o = read(s['output']).astype(np.float32)
        if path == 'rotation':
            o = o / np.linalg.norm(o, axis=1, keepdims=True)
            q = np.round(np.clip(o, -1, 1) * 32767).astype(np.int16)
            oa = add_acc(q, 'VEC4', 5122, normalized=True)
        else:
            oa = add_acc(o.astype(np.float32), 'VEC3', 5126)
        sm2.append({'input': inp, 'output': oa, 'interpolation': s.get('interpolation', 'LINEAR')})
        ch2.append({'sampler': len(sm2) - 1, 'target': ch['target']})
    an['channels'], an['samplers'] = ch2, sm2
    stats.append((an['name'], len(ch2), A[J['animations'][0]['samplers'][0]['input']]['count'] if False else accs[sm2[0]['input']]['count']))

# images en data URI
for im in J.get('images', []):
    v = V[im['bufferView']]; o = v.get('byteOffset', 0)
    data = BIN[o:o + v['byteLength']]
    im['uri'] = 'data:%s;base64,%s' % (im['mimeType'], base64.b64encode(data).decode())
    del im['bufferView']

J['accessors'], J['bufferViews'] = accs, views
J['buffers'] = [{'byteLength': len(out), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(out)).decode()}]
for k in ('extensionsUsed', 'extensionsRequired'):
    J.pop(k, None)
json.dump(J, open(dst, 'w'), separators=(',', ':'))
print('ok', dst, len(open(dst).read()))
for s in stats: print('  ', s)
