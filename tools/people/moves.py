"""Makes src/people/moves.json: walking, running and standing, taken from people who were filmed by the CMU motion capture laboratory.

python tools/people/moves.py <folder with Rocketbox .glb> <folder with the CMU skeleton .glb>
A move is a loop. For every frame it has a turn of each of our bones against its parent, and how the hips move, in lengths of a leg.
"""
import json, os, sys
import numpy as np
from rig import BONES, FACE, NAMES, PARENT, Glb, between, pure, quat, turn
from pack import LIST, pose

HERE = os.path.dirname(os.path.abspath(__file__))
FROM = {'hips': 'root', 'spine': 'lowerback', 'chest': 'upperback', 'ribs': 'thorax', 'neck': 'lowerneck', 'head': 'head'}
for s in 'LR': FROM.update({s + k: s.lower() + v for k, v in {'collar': 'clavicle', 'arm': 'humerus', 'elbow': 'radius', 'hand': 'wrist', 'leg': 'femur', 'knee': 'tibia', 'foot': 'foot', 'toe': 'toes'}.items()})
# The bone at the other end, to line the two resting poses up; the rest keep their own direction.
ENDS = {}
for s in 'LR': ENDS.update({s + 'arm': s + 'elbow', s + 'elbow': s + 'hand', s + 'hand': s + 'elbow', s + 'leg': s + 'knee', s + 'knee': s + 'foot'})
# Which seconds of which film. A stride is found inside them.
MOVES = {'walk': ('07_01', 0.3, 2.4, True), 'brisk': ('07_12', 0.2, 2.2, True), 'run': ('16_55', 0, 1.6, True), 'stand': ('40_10', 0, 25, False)}


def film(path):
    g = Glb(path); names = [x['name'] for x in g.nodes]; a = g.json['animations'][0]; tracks = {}
    for c in a['channels']: s = a['samplers'][c['sampler']]; tracks[c['target']['node'], c['target']['path']] = g.read(s['output']), g.read(s['input'])[:, 0]
    n = max(len(v) for v, _ in tracks.values()); time = np.arange(n) / 60; R, X = {}, {}
    for i in sorted(range(len(names)), key=lambda i: 0 if i not in g.parent else 1 + g.parent[i]):
        o = g.nodes[i]; q, t = tracks.get((i, 'rotation'), (None, None)), tracks.get((i, 'translation'))
        def at(tr, rest):
            if tr is None or tr[0] is None: return np.repeat(np.array([rest], float), n, 0)
            v, ti = tr
            if v.shape[1] == 4: v = v * np.cumprod(np.r_[1, np.where((v[1:] * v[:-1]).sum(1) < 0, -1, 1)])[:, None]
            return np.stack([np.interp(time, ti, v[:, k]) for k in range(v.shape[1])], 1)
        r, x = turn(at(q, o.get('rotation', [0, 0, 0, 1]))), at(t, o.get('translation', [0, 0, 0]))
        if i in g.parent: p = names[g.parent[i]]; R[names[i]] = R[p] @ r; X[names[i]] = X[p] + np.einsum('nij,nj->ni', R[p], x)
        else: R[names[i]], X[names[i]] = r, x
    rest = {names[i]: g.world(i)[:3, 3] for i in range(len(names))}; return R, X, rest


def tilt(axis, degrees):
    a = np.radians(degrees); c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]] if axis == 0 else [[c, 0, s], [0, 1, 0], [-s, 0, c]])


def move(name, src, first):
    clip, t0, t1, stride = MOVES[name]; R, X, rest = film(f'{src}/{clip}.glb'); mine = {n: FACE @ m[:3, 3] for n, m in first.items()}
    # Turned so that the way walked, or the way looked, is +x.
    a, b = int(t0 * 60), min(int(t1 * 60), len(X['root']) - 1); way = X['root'][b] - X['root'][a] if stride else np.median(R['root'][a:b] @ np.array([0, 0, 1.0]), 0); yaw = np.arctan2(way[2], way[0]); c, s = np.cos(yaw), np.sin(yaw); Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    D = np.zeros((len(X['root']), len(BONES), 3, 3))
    for k, n in enumerate(NAMES):
        A = np.eye(3)
        if n in ENDS: e = ENDS[n]; A = between((mine[e] - mine[n]) * (1 if n[1:] != 'hand' else -1), FACE @ (rest[FROM[e]] - rest[FROM[n]]) * (1 if n[1:] != 'hand' else -1))
        D[:, k] = Y @ R[FROM[n]] @ FACE.T @ A
    if not stride:
        # Those filmed stood with their feet together and looked round for a bus: here the feet are a little apart, and the head turns half as far.
        for s, w in (('L', -1), ('R', 1)):
            for n in ('leg', 'knee'): D[:, NAMES.index(s + n)] = tilt(0, -w * 4.5) @ D[:, NAMES.index(s + n)]
            for n in ('foot', 'toe'): D[:, NAMES.index(s + n)] = tilt(1, -w * 7) @ D[:, NAMES.index(s + n)]
        ribs = NAMES.index('ribs')
        for f in range(len(D)):
            for n, k in (('neck', 0.5), ('head', 0.45)): q = quat(D[f, ribs].T @ D[f, NAMES.index(n)]) * [k, k, k, 1]; D[f, NAMES.index(n)] = D[f, ribs] @ turn(q / np.linalg.norm(q))
    # The toes of the films bend more than a shoe does.
    for s in 'LR':
        a_, b_ = NAMES.index(s + 'foot'), NAMES.index(s + 'toe')
        for f in range(len(D)): q = quat(D[f, a_].T @ D[f, b_]) * [0.3, 0.3, 0.3, 1]; D[f, b_] = D[f, a_] @ turn(q / np.linalg.norm(q))
    hips = X['root'] @ Y.T; leg = rest['root'][1] - 0.09 if rest['root'][1] > 0.3 else 0.9; foot = {q: X[q] @ Y.T for q in ('lfoot', 'rfoot')}
    if stride:
        # From one time the left foot is farthest in front of the hips to the next.
        f = foot['lfoot'][:, 0] - hips[:, 0]; tops = [i for i in range(a + 2, b - 2) if f[i] == f[max(0, i - 12):i + 13].max()]; pairs = [(i, j) for i in tops for j in tops if 25 < j - i < 90]
        if not pairs: raise SystemExit(f'{name}: no stride, {tops}')
        i, j = min(pairs, key=lambda p: np.abs(D[p[0]] - D[p[1]]).sum()); count = 32
    else:
        # The two moments that look most alike, at least five seconds apart, with feet that stay where they are, a straight back and hands that hang.
        ribs = NAMES.index('ribs'); bent = np.linalg.norm(D[:, ribs, [0, 2], 1], axis=1); raised = np.maximum.reduce([(X[s + 'wrist'] - X['root'])[:, 1] for s in 'lr']).clip(0)
        def cost(p, q): return np.abs(D[p] - D[q]).sum() + 60 * sum(np.ptp(v[p:q, k]) for v in foot.values() for k in (0, 2)) + 10 * np.abs(hips[p] - hips[q]).sum() + 60 * bent[p:q].max() + 60 * (bent[p:q].max() - bent[p:q].min()) + 30 * raised[p:q].max()
        i, j = min(((p, q) for p in range(a, b, 6) for q in range(p + 300, min(b, p + 600), 6)), key=lambda p: cost(*p)); count = 64; print('  feet', round(sum(np.ptp(v[i:j, k]) for v in foot.values() for k in (0, 2)), 3), 'cost', round(cost(i, j), 1))
    n = j - i; q = np.stack([[quat((D[f, PARENT[k]].T if PARENT[k] >= 0 else np.eye(3)) @ D[f, k]) for k in range(len(BONES))] for f in range(i, j + 1)])
    for f in range(1, len(q)): q[f] *= np.where((q[f] * q[f - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    # What is left between the end and the beginning is spread over the whole loop.
    end = q[0] * np.where((q[-1] * q[0]).sum(-1, keepdims=True) < 0, -1, 1); w = np.linspace(0, 1, n + 1)[:, None]; q += w[..., None] * (end - q[-1]); q /= np.linalg.norm(q, axis=-1, keepdims=True)
    h = hips[i:j + 1].copy(); length = h[-1, 0] - h[0, 0]; h = h - h[0] - w * (h[-1] - h[0]); h -= h.mean(0); at = np.linspace(0, n, count, endpoint=False); lo = at.astype(int); u = at - lo
    q = q[lo] * (1 - u)[:, None, None] + q[lo + 1] * u[:, None, None]; q /= np.linalg.norm(q, axis=-1, keepdims=True); h = h[lo] * (1 - u)[:, None] + h[lo + 1] * u[:, None]
    if not stride:
        # Calmer than in the film: closer to how they stand on average.
        mean = q.mean(0); mean /= np.linalg.norm(mean, axis=-1, keepdims=True); q = mean * 0.6 + q * 0.4; q /= np.linalg.norm(q, axis=-1, keepdims=True); h *= 0.4
    # How high the hips must be for the lower foot to touch the ground, on our own figure.
    J = np.stack([mine[n] for n in NAMES]); own = J[0, 1]; low = []
    for f in range(count):
        W, P = [], []
        for k, p in enumerate(PARENT): r = turn(q[f, k]); W.append(r if p < 0 else W[p] @ r); P.append(np.array([0, own, 0]) if p < 0 else P[p] + W[p] @ (J[k] - J[p]))
        soles = []
        for s in 'LR': k = NAMES.index(s + 'foot'); t = NAMES.index(s + 'toe'); soles += [(P[k] + W[k] @ np.array([dx, -J[k, 1], 0]))[1] for dx in (-0.06, 0.05)] + [(P[t] + W[t] @ np.array([dx, -J[t, 1], 0]))[1] for dx in (0, 0.07)]
        low.append(-min(soles))
    low = np.array(low); lift = low if name != 'run' else h[:, 1] * own / leg + np.median(low - h[:, 1] * own / leg)
    lift = np.maximum(lift, low); out = np.stack([h[:, 0] / leg, lift / own, h[:, 2] / leg], 1); print(name, 'frames', i, j, 'seconds', round(n / 60, 2), 'length', round(float(length), 2), 'speed', round(float(length / n * 60), 2), 'hips', out.min(0).round(3), out.max(0).round(3))
    return {'seconds': round(n / 60, 3), **({'length': round(float(length / leg), 3)} if stride else {}), 'hips': [round(float(x), 4) for x in out.reshape(-1)], 'turns': [int(round(x * 9999)) for x in q.reshape(-1)]}


if __name__ == '__main__':
    _, first = pose(Glb(f"{sys.argv[1]}/{LIST['hero']['from']}.glb")); out = {'bones': NAMES, 'parents': PARENT, 'moves': {n: move(n, sys.argv[2], first) for n in MOVES}}
    p = os.path.join(HERE, '../../src/people/moves.json'); os.makedirs(os.path.dirname(p), exist_ok=True); json.dump(out, open(p, 'w'), separators=(',', ':')); print(os.path.getsize(p) // 1024, 'KB')
