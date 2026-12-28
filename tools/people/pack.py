"""Makes public/people/*.js from the Rocketbox avatars. python tools/people/pack.py <folder with the .glb files> [names]

Every person is brought into one common pose with bones that do not turn at rest, so that all of them share the movements of moves.py.
The skin is one picture (clothes left, head right) whose alpha tells where the coat is: the game dyes it.
"""
import base64, io, json, os, sys, zlib
import numpy as np
from PIL import Image, ImageFilter
from rig import BONES, FACE, NAMES, Glb, between, pure

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/people'); LIST = json.load(open(os.path.join(HERE, 'list.json')))
FINGER = {'0': 12, '1': 24, '2': 30, '3': 34, '4': 36}


def pose(g):
    """Rest positions and turns of our bones, and a map from every joint of the file to one of them."""
    ids = {x.get('name', '').replace('Bip01 ', ''): i for i, x in enumerate(g.nodes)}; return ids, {n: g.world(ids[b]) for n, _, b in BONES}


def relaxed(g, ids, rest, common):
    """Locals of the file's own bones for the common pose, with the fingers a little bent."""
    new = {}
    done = {}
    def world(i): return done[i] if i in done else (world(g.parent[i]) if i in g.parent else np.eye(4)) @ new.get(i, g.local(i))
    order = sorted((i for i in ids.values()), key=lambda i: depth(g, i)); ours = {ids[b]: n for n, _, b in BONES}
    for i in order:
        up = world(g.parent[i]) if i in g.parent else np.eye(4); l = g.local(i)
        if i in ours: s = np.linalg.norm(up[:3, 0]); l[:3, :3] = pure(up).T @ common[ours[i]]
        name = g.nodes[i].get('name', '')
        if 'Finger' in name: d = np.radians(FINGER[name.split('Finger')[1][0]]); c, s = np.cos(d), np.sin(d); l[:3, :3] = l[:3, :3] @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
        new[i] = l; done[i] = up @ l
    return done


def depth(g, i):
    n = 0
    while i in g.parent: i = g.parent[i]; n += 1
    return n


def planes(a):
    """Differences along each column, low bytes before high bytes: what src/people/ready.ts undoes."""
    a = np.asarray(a); a = a.reshape(len(a), -1); u = {1: np.uint8, 2: np.uint16}[a.dtype.itemsize]; d = np.diff(a.astype(u), axis=0, prepend=np.zeros((1, a.shape[1]), u)).T.reshape(-1); return b''.join(((d >> (8 * p)) & 255).astype(np.uint8).tobytes() for p in range(a.dtype.itemsize))


def picture(g, i): raw, _ = g.view(g.json['images'][g.json['textures'][i]['source']]['bufferView']); return Image.open(io.BytesIO(raw))


def webp(im, q): f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=6, exact=True, alpha_quality=90); return base64.b64encode(f.getvalue()).decode()


def coat(im, rule):
    """Where the coat is, and how bright its cloth is on average (linear light)."""
    a = np.asarray(im).astype(float) / 255; r, gr, b = a[..., 0], a[..., 1], a[..., 2]; l = a @ [0.2126, 0.7152, 0.0722]; n = im.width; m = np.zeros((n, n), bool)
    for x0, y0, x1, y1 in rule['at']:
        for u0, u1 in ([(x0, x1)] if x0 > 0.25 and x1 > 0.5 else [(x0, x1), (1 - x1, 1 - x0)]): m[int(y0 * n):int(y1 * n), int(u0 * n):int(u1 * n)] = True
    m &= eval(rule['if'], {'r': r, 'g': gr, 'b': b, 'l': l}) & (l > 0.02)
    soft = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1)); lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722]
    return soft, float(np.median(lin[m]))


def dyed(im, rgb):
    """White cloth in another colour."""
    a = np.asarray(im.convert('RGBA')).astype(float); c = a[..., :3]; hi, lo = c.max(-1), c.min(-1); k = np.clip((hi - 110) / 40, 0, 1) * np.clip((34 - (hi - lo)) / 14, 0, 1); a[..., :3] = c * (1 - k[..., None]) + (hi / 235)[..., None] * np.array(rgb) * k[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def uniform(im):
    """The white shirt becomes a navy one under a light green vest with two silver bands."""
    a = np.asarray(im).astype(float); n = im.width; hi, lo = a.max(-1), a.min(-1); cloth = np.clip((hi - 95) / 30, 0, 1) * np.clip((30 - (hi - lo)) / 12, 0, 1); y, x = np.mgrid[0:n, 0:n] / n
    paint = np.zeros((n, n, 3)) + [38, 52, 92]; vest = (x > 0.335) & (x < 0.665) & (((y > 0.07) & (y < 0.4)) | ((y > 0.47) & (y < 0.735))); paint[vest] = [196, 232, 58]
    for top in (0.13, 0.225, 0.6, 0.685): paint[vest & (y > top) & (y < top + 0.032)] = [214, 218, 220]
    return Image.fromarray(np.clip(a * (1 - cloth[..., None]) + (hi / 225)[..., None] * paint * cloth[..., None], 0, 255).astype(np.uint8))


def bluer(im, at):
    """Dark jeans become plain blue ones, both legs."""
    a = np.asarray(im).astype(float); n = im.width; x0, y0, x1, y1 = (int(v * n) for v in at); c = [1.15, 1.35, 1.75]; a[y0:y1, x0:x1] *= c; a[y0:y1, n - x1:n - x0] *= c; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def darker(im, places):
    """Red cloth and leather in a few places become nearly black."""
    a = np.asarray(im).astype(float); n = im.width; m = np.zeros((n, n))
    for x0, y0, x1, y1 in places: m[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)] = 1
    k = (m * np.clip((a[..., 0] / (a[..., 1] + 1) - 1.25) / 0.2, 0, 1) * np.clip((135 - a @ [0.2, 0.7, 0.1]) / 15, 0, 1))[..., None]; grey = (a @ [0.4, 0.4, 0.2])[..., None]; return Image.fromarray((a * (1 - k) + grey * [0.5, 0.52, 0.56] * k).astype(np.uint8))


def pack(name, src, common):
    rule = LIST[name]; g = Glb(f"{src}/{rule['from']}.glb"); ids, rest = pose(g); done = relaxed(g, ids, rest, common); skin = g.json['skins'][0]; bind = g.read(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); ours = {ids[b]: k for k, (_, _, b) in enumerate(BONES)}
    def keeper(i):
        while i not in ours:
            if i not in g.parent: return 0
            i = g.parent[i]
        return ours[i]
    to = np.array([keeper(j) for j in skin['joints']]); M = np.stack([done[j] @ bind[k] for k, j in enumerate(skin['joints'])]); meshes = {'skin': [], 'hair': []}; pics = {}
    for p in g.json['meshes'][next(x['mesh'] for x in g.nodes if 'mesh' in x)]['primitives']:
        mat = g.json['materials'][p['material']]; kind = mat['name'].split('_')[-1]; pics[kind] = picture(g, mat['pbrMetallicRoughness']['baseColorTexture']['index']); at = p['attributes']
        P, N, T, J, W = (g.read(at[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')); J = J.astype(int); W /= W.sum(1, keepdims=True); I = g.read(p['indices']).reshape(-1)
        S = np.einsum('ij,ijkl->ikl', W, M[J]); P = np.einsum('ikl,il->ik', S[:, :3, :3], P) + S[:, :3, 3]; N = np.einsum('ikl,il->ik', S[:, :3, :3], N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        K = np.zeros((len(P), len(BONES))); np.add.at(K, (np.arange(len(P))[:, None], to[J]), W); top = np.argsort(-K, 1)[:, :4]; w = np.take_along_axis(K, top, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1)
        if kind != 'opacity': T = np.mod(T, 1.0000001) * [0.5, 1] + [0.5 if kind == 'head' else 0, 0]
        meshes['hair' if kind == 'opacity' else 'skin'].append((P @ FACE.T, N @ FACE.T, T, top, w, I))
    joints = np.stack([done[ids[b]][:3, 3] for _, _, b in BONES]) @ FACE.T; ground = min(m[0][:, 1].min() for m in meshes['skin']); body, head = pics['body'].convert('RGB').resize((1024, 1024), Image.LANCZOS), pics['head'].convert('RGB').resize((1024, 1024), Image.LANCZOS); hair = pics.get('opacity')
    if 'dye' in rule: head = dyed(head, rule['dye']).convert('RGB'); hair = dyed(hair, rule['dye'])
    mask, light = coat(body, rule['coat']) if 'coat' in rule else (Image.new('L', body.size, 0), 1)
    if 'dark' in rule: body = darker(body, rule['dark'])
    if 'jeans' in rule: body = bluer(body, rule['jeans'])
    if rule.get('uniform'): body = uniform(body)
    alpha = Image.new('L', (2048, 1024), 0); alpha.paste(mask, (0, 0)); sheet = Image.new('RGB', (2048, 1024)); sheet.paste(body, (0, 0)); sheet.paste(head, (1024, 0)); sheet.putalpha(alpha)
    pictures = {'skin': webp(sheet, 82)}; body_ = b''; heads = []
    if hair:
        hair = hair.convert('RGBA'); hair = hair.resize((max(1, hair.width // 4 * (2 if hair.width < 2048 else 1)), max(1, hair.height // 4 * (2 if hair.width < 2048 else 1))), Image.LANCZOS); pictures['hair'] = webp(hair, 80)
    for part, list_ in meshes.items():
        if not list_: continue
        at = 0; I = []; cols = [np.concatenate([m[k] for m in list_]) for k in range(5)]
        for m in list_: I.append(m[5].astype(np.int64) + at); at += len(m[0])
        P, N, T, J, W = cols; P[:, 1] -= ground; u0, u1 = T.min(0), T.max(0); assert at < 65536
        for a in (np.round(P * 10000).astype(np.int16), np.round(N * 127).astype(np.int8), np.round((T - u0) / (u1 - u0) * 65535).astype(np.uint16), J.astype(np.uint8), W.astype(np.uint8), np.concatenate(I).astype(np.uint16)): body_ += planes(a)
        heads.append({'part': part, 'vertices': at, 'corners': int(sum(len(i) for i in I)), 'uv': [round(float(x), 6) for x in (*u0, *u1)]})
    joints[:, 1] -= ground; z = zlib.compressobj(9, zlib.DEFLATED, -15); raw = z.compress(body_) + z.flush(); os.makedirs(OUT, exist_ok=True)
    head_ = {'joints': [[round(float(v), 4) for v in j] for j in joints], 'light': round(light, 4), 'meshes': heads}
    with open(f'{OUT}/{name}.js', 'w') as f: f.write(f"personFile({json.dumps(name)},{json.dumps(head_, separators=(',', ':'))},{json.dumps(base64.b64encode(raw).decode())},{json.dumps(pictures)});\n")
    print(name, os.path.getsize(f'{OUT}/{name}.js') // 1024, 'KB', 'tall', round(float(max(m[0][:, 1].max() for m in meshes['skin'])), 2), 'light', round(light, 3), [(h['part'], h['vertices'], h['corners'] // 3) for h in heads])


if __name__ == '__main__':
    src = sys.argv[1]; _, first = pose(Glb(f"{src}/{LIST['hero']['from']}.glb")); common = {n: pure(m) for n, m in first.items()}
    for n in sys.argv[2:] or LIST: pack(n, src, common)
