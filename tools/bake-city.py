"""Bake the raw Overture/OSM extract of the whole city into the files the game loads.

usage: python3 tools/bake-city.py <raw dir> <out dir> [tile_x,tile_z ...]
Raw files come from tools/fetch-map.py. The result is one file for the whole city (streets, lights, places) and one for
each square of TILE metres (ground, buildings, trees). tools/bake-roadside.mjs then adds what the game's own rules place.
World axes: x = east, z = south, metres, origin = centre of Amir Temur square. Coordinates are integer decimetres.
"""
import sys, json, math, random, re, collections, zlib, base64, os, time, multiprocessing as mp
import numpy as np, pyarrow.parquet as pq, shapely, shapely.affinity, shapely.ops
from shapely.geometry import Point, Polygon, LineString, box
from shapely.ops import unary_union, substring
from shapely.strtree import STRtree
import byhand

RAW, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
ONLY = {tuple(map(int, a.split(','))) for a in sys.argv[3:]}
LON0, LAT0 = 69.2797, 41.3111
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111133
TILE, AROUND = 700, 45          # metres: a square's side, and how far beyond it shapes are worked out so that borders match
T0 = time.time()
def say(*a): print(f'{time.time()-T0:6.0f}s', *a, flush=True)
def project(g): return shapely.transform(g, lambda a: np.stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY], 1))
def load(n, columns=None):
    t = pq.read_table(RAW + n + '.parquet', columns=columns and columns + ['geometry'])
    g = project(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
    rows = t.drop(['geometry']).to_pylist()
    for r, q in zip(rows, g): r['g'] = q
    return rows

CITY = shapely.unary_union([r['g'] for r in load('division_area') if r['subtype'] == 'region' and r['country'] == 'UZ' and r['g'].contains(Point(0, 0)) and r['g'].area < 2e9])
shapely.prepare(CITY)
x0, z0, x1, z1 = (int(v // TILE) for v in CITY.bounds)
TILES = [(i, j) for i in range(x0, x1 + 1) for j in range(z0, z1 + 1) if CITY.intersects(box(i*TILE, j*TILE, (i+1)*TILE, (j+1)*TILE))]
AREA = unary_union([box(i*TILE, j*TILE, (i+1)*TILE, (j+1)*TILE) for i, j in TILES]); shapely.prepare(AREA)
INSIDE = set(TILES)
def tile_of(x, z): return int(x // TILE), int(z // TILE)
random.seed(7)

def name(r):
    n = r.get('names')
    if not n or not n['primary']: return None
    c = dict(n['common'] or [])
    return c.get('uz') or n['primary'], c.get('ru') or n['primary'], c.get('en') or n['primary']

def dm(v): return int(round(v * 10))
def flat(cs): return [dm(v) for p in cs for v in p[:2]]
def deltas(a, step=2):
    """Differences to the value `step` places before, which pack far better."""
    return [v - a[i - step] if i >= step else v for i, v in enumerate(a)]
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def tri(g):
    """Triangulate; returns {v:[x,z..], i:[..]} with shared vertices."""
    vs, idx, out = {}, [], []
    for p in polys(g):
        if p.area < 0.5: continue
        for t in shapely.get_coordinates(shapely.get_parts(shapely.constrained_delaunay_triangles(p))).reshape(-1, 4, 2)[:, :3]:
            c = t.tolist()
            if (c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[1][1]-c[0][1])*(c[2][0]-c[0][0]) > 0: c.reverse()   # up-facing in x/z with y up
            k = []
            for q in c:
                key = (dm(q[0]), dm(q[1]))
                if key not in vs: vs[key] = len(vs); out.extend(key)
                k.append(vs[key])
            if len(set(k)) == 3: idx += k
    return {'v': deltas(out), 'i': deltas(idx, 1)}
def write(file, key, data):
    raw = json.dumps(data, separators=(',', ':'), ensure_ascii=False, default=int).encode()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); body = base64.b64encode(z.compress(raw) + z.flush()).decode()
    open(OUT + file + '.js', 'w').write(f'mapFile("{key}","{body}")\n'); return len(body)

# ---------------------------------------------------------------- roads
seg = [s for s in load('segment', ['id', 'subtype', 'class', 'names', 'connectors', 'road_flags', 'access_restrictions', 'speed_limits', 'sources', 'level_rules']) if s['subtype'] == 'road']
LANES = {'trunk': (4, 6), 'primary': (4, 6), 'secondary': (3, 4), 'tertiary': (2, 2),
         'unclassified': (1, 2), 'residential': (1, 2), 'living_street': (1, 2), 'service': (1, 1)}
LW = {'trunk': 3.5, 'primary': 3.5, 'secondary': 3.4, 'tertiary': 3.4, 'unclassified': 3.3,
      'residential': 3.2, 'living_street': 2.8, 'service': 4.2}
DRIVE = set(LANES)
# What the street panoramas show and the map does not say: carriageways with more lanes than usual, by the name in the map.
WIDER = {'Srkver': 5}
# How many lanes OpenStreetMap counts on a street, both ways together, by the number of the way: tools/fetch-lanes.py. Where it has no number, the nearest stretch of the same street answers.
COUNTED = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lanes.json')))
def counted(s): return next((COUNTED[k] for r in s['sources'] or [] if r['record_id'] and (k := r['record_id'][1:].split('@')[0]) in COUNTED), None)
# Streets whose two directions are parted by paint alone: name, and which part of it.
PAINTED = {'Islom Karimov koʻchasi': lambda p: True, 'Taras Shevchenko koʻchasi': lambda p: True, 'Istiqbol koʻchasi': lambda p: True, 'Glinka koʻchasi': lambda p: True, 'Qipchoq koʻchasi': lambda p: True, 'Katta Xirmontepa koʻchasi': lambda p: True, 'Amir Temur shoh koʻchasi': lambda p: p.y > 150, 'Sharof Rashidov koʻchasi': lambda p: True, 'Osiyo koʻchasi': lambda p: True}
def has_flag(s, f):
    return any(f in (x['values'] or []) and (x['between'] is None or x['between'][1]-x['between'][0] > .6) for x in (s['road_flags'] or []))
def oneway(s):
    r = 0
    for a in s['access_restrictions'] or []:
        w = a['when'] or {}
        if a['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('vehicle') and not w.get('using'):
            r = 1 if w['heading'] == 'backward' else -1
    return r
nodes, node_id, edges, names, name_id = [], {}, [], [], {}
def nid(cid, p):
    if cid not in node_id: node_id[cid] = len(nodes); nodes.append((p.x, p.y))
    return node_id[cid]
drive = [s for s in seg if s['class'] in DRIVE and not (s['class'] == 'service' and has_flag(s, 'is_tunnel')) and not has_flag(s, 'is_indoor') and AREA.intersects(s['g'])]
uses = collections.Counter(q for s in drive for q in {k['connector_id'] for k in s['connectors']})
ALIKE = collections.defaultdict(list)
for s in drive:
    n = counted(s)
    if n and name(s) and not has_flag(s, 'is_link'): ALIKE[name(s), s['class'], oneway(s) != 0].append((s['g'], n))
def lanes(s, ow):
    """The real number of lanes, or None."""
    n = counted(s)
    if n is None and name(s) and not has_flag(s, 'is_link'):
        d, n = min(((g.distance(s['g']), n) for g, n in ALIKE.get((name(s), s['class'], ow != 0), ())), default=(1e9, None))
        if d > 1500: n = None
    return n if n is None or ow else max(2, n + n % 2)
for s in drive:
    c = s['class']
    ow, L = oneway(s), s['g']
    lk = has_flag(s, 'is_link')
    n = LANES[c][0 if ow else 1]
    if lk: n = 2 if c in ('trunk', 'primary') and ow else (1 if ow else 2)
    if ow and not lk and n >= 4 and any(t in WIDER for t in name(s) or ()): n = max(WIDER.get(t, 0) for t in name(s))
    real = lanes(s, ow); n = real or n
    w = n * LW[c] + (0.6 if c != 'service' else 0)
    sp = next((x['max_speed']['value'] for x in s['speed_limits'] or [] if x['max_speed']), None)
    sp = sp or {'service': 20, 'living_street': 20, 'residential': 30}.get(c, 60)
    nm = name(s)
    if nm and nm not in name_id: name_id[nm] = len(names); names.append(nm)
    cs = sorted(s['connectors'], key=lambda q: q['at']); cs = [q for i, q in enumerate(cs) if i in (0, len(cs)-1) or uses[q['connector_id']] > 1]   # footpaths alone do not cut a street
    for a, b in zip(cs, cs[1:]):
        if b['at'] - a['at'] < 1e-6: continue
        g = substring(L, a['at'], b['at'], normalized=True).simplify(0.25)
        if g.geom_type != 'LineString' or g.length < 0.5 or not g.intersects(AREA): continue
        A, B = nid(a['connector_id'], Point(g.coords[0])), nid(b['connector_id'], Point(g.coords[-1]))
        cut = lambda u: min(1, max(0, (u - a['at'])/(b['at'] - a['at'])))*g.length; lv = [(cut(u), cut(v), r['value']) for r in s['level_rules'] or [] if r['value'] for u, v in [r['between'] or (0, 1)] if cut(v) - cut(u) > .5]; tn = [(cut(u), cut(v)) for f in s['road_flags'] or [] if f['values'] and 'is_tunnel' in f['values'] for u, v in [f['between'] or (0, 1)] if cut(v) - cut(u) > .5]
        if ow < 0: g = LineString(list(g.coords)[::-1]); A, B = B, A; lv = [(g.length - v, g.length - u, r) for u, v, r in lv]; tn = [(g.length - v, g.length - u) for u, v in tn]
        edges.append(dict(lv=lv, tn=tn, a=A, b=B, c=c, g=g, ow=int(ow != 0), n=n, w=w, sp=int(sp), nm=name_id.get(nm, -1), lk=lk, sid=s['id'], real=bool(real)))
MAIN = {'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street'}
say('edges', len(edges), 'nodes', len(nodes))

# Keep opposing carriageways from swallowing the median between them.
big = [e for e in edges if e['c'] in ('trunk', 'primary', 'secondary', 'tertiary') and e['ow'] and e['g'].length > 12]
T = STRtree([e['g'] for e in big])
def facing(e):
    """The roadway beside this one, and how far apart the middles of the two are: the closest of five places along it."""
    best = (1e9, None)
    for at in (.1, .3, .5, .7, .9):
        a, m, b = (e['g'].interpolate(min(1, max(0, at + d)), normalized=True) for d in (-.02, 0, .02)); L = math.hypot(b.x-a.x, b.y-a.y) or 1
        for j in T.query(m, 'dwithin', 26):
            o = big[j]
            if o is e: continue
            s = o['g'].project(m); p, q, r = (o['g'].interpolate(min(o['g'].length, max(0, s + d))) for d in (-1, 0, 1)); l = math.hypot(r.x-p.x, r.y-p.y) or 1
            if not 0 < s < o['g'].length: continue
            side = ((b.y-a.y)*(q.x-m.x) - (b.x-a.x)*(q.y-m.y))/L                # the oncoming side is on the left
            if ((b.x-a.x)*(r.x-p.x) + (b.y-a.y)*(r.y-p.y))/(L*l) < -.93 and side > 3: best = min(best, (side, id(o), o), key=lambda t: t[0])
    return best[0], best[-1]
pairs = [(e, *facing(e)) for e in big]; fit = collections.Counter()
# Many pairs are drawn closer together than their lanes are wide. Then the two lines are not where the middles of the roadways are, and each moves outwards, at most 3.5 m.
for e, d, o in pairs:
    if o is not None: e['out'] = min(3.5, max(0, ((e['n'] + o['n'])*3.2/2 + .6 + .5 - d)/2))
_at = collections.defaultdict(list)
def right(e, end):
    g = e['g']; L = g.length; a, b = (g.interpolate(max(0, min(L, q))) for q in ((0, 8) if end == 0 else (L - 8, L))); l = math.hypot(b.x-a.x, b.y-a.y) or 1; return np.array([-(b.y-a.y)/l, (b.x-a.x)/l])
for e in edges:
    e['g0'] = e['g']
    if e['ow'] and 'out' in e: _at[e['a']].append(right(e, 0)*e['out']); _at[e['b']].append(right(e, 1)*e['out'])
_at = {k: v for k, v in ((k, np.mean(v, 0)) for k, v in _at.items()) if np.hypot(*v) > .05}
for e in edges:
    A, B, own = _at.get(e['a']), _at.get(e['b']), e.get('out', 0)
    if A is None and B is None and own < .05: continue
    A, B = (np.zeros(2) if v is None else v for v in (A, B)); P = np.array(shapely.segmentize(e['g'], 6).coords); L = e['g'].length; t = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); t *= L/t[-1]
    T_ = np.gradient(P, axis=0); T_ /= np.hypot(T_[:, 0], T_[:, 1])[:, None] + 1e-9; N = np.stack([-T_[:, 1], T_[:, 0]], 1)*own; r = min(30, L/2); u, v = np.clip(1 - t/r, 0, 1)[:, None], np.clip(1 - (L - t)/r, 0, 1)[:, None]; u, v = u*u*(3 - 2*u), v*v*(3 - 2*v)
    g = LineString(P + A*u + B*v + N*np.clip(1 - u - v, 0, 1)).simplify(.12)
    if g.is_simple: e['g'] = g
    else: g = LineString([P[0] + A, *P[1:-1], P[-1] + B]); e['g'] = g
nodes = [tuple(np.array(n[:2]) + _at[k]) if k in _at else n for k, n in enumerate(nodes)]
say('roadways moved apart', sum(e.get('out', 0) > .05 for e in edges), 'streets')
T = STRtree([e['g'] for e in big]); pairs = [(e, *facing(e)) for e in big]
for e, d, o in pairs:                              # the lanes grow narrower first, down to 2.8 m; only then a guessed one goes
    if o is None: continue
    while (e['w'] + o['w'])/2 > d - .5:
        k = (d - .5 - .6)/((e['w'] + o['w'])/2 - .6)
        lw = min((x['w'] - .6)/x['n'] for x in (e, o))*k
        cut = [x for x in (e, o) if not x['real'] and x['n'] > 2] if lw < 2.8 else []
        if cut: x = max(cut, key=lambda x: x['n']); x['n'] -= 1; x['w'] = x['n']*LW[x['c']] + .6; fit['a lane less'] += 1; continue
        for x in (e, o): x['w'] = max(x['n']*2.6, (x['w'] - .6)*k) + .6
        fit['narrower' if lw >= 2.6 else 'too close'] += 1; break
say('roadways side by side', dict(fit), 'lanes counted on', round(sum(e['g'].length for e in edges if e['real'])/1000), 'km')

# ---------------------------------------------------------------- buildings
cols = ['id', 'names', 'class', 'height', 'num_floors', 'roof_shape', 'is_underground']
blds = [b for b in load('building', cols) if not b['is_underground'] and b['class'] != 'roof' and b['g'].geom_type in ('Polygon', 'MultiPolygon') and AREA.intersects(b['g'])]
blds = [b for b in blds if b['g'].area > 400 or not any(b['g'].contains(Point(p)) for p in byhand.GONE)]
EMPTY = unary_union([Polygon(p).buffer(0) for p in byhand.EMPTY]); blds = [b for b in blds if b['g'].area > 900 or not EMPTY.contains(b['g'].centroid)]
NO_TREES = unary_union([Polygon(p).buffer(0) for p in byhand.BARE])                  # streets whose trees are set out by hand
CLEARED = unary_union([Polygon(p).buffer(0) for p in byhand.PAVE])                  # a house without a known height there is one of those pulled down
blds = [b for b in blds if b['height'] or b['num_floors'] or not CLEARED.contains(b['g'].centroid)]
for n, (h, p) in enumerate(byhand.HOUSES):          # drawn by hand, in place of what the map has there
    p = Polygon(p).buffer(0); blds = [b for b in blds if str(b['id']).startswith('byhand') or not (b['g'].intersects(p) and b['g'].intersection(p).area > .3*b['g'].area)]
    blds.append(dict(id=f'byhand-{n}', names=None, height=h, num_floors=max(1, round(h/3.3)), roof_shape=None, is_underground=False, g=p) | {'class': 'commercial'})
bfoot = list(shapely.buffer(np.array([b['g'] for b in blds]), 0))
BT = STRtree(bfoot); say('buildings', len(blds))
for b, g in zip(blds, bfoot):                     # a small house of a mahalla, by the same signs as in style()
    n = b['num_floors'] or (max(1, round(b['height']/3.3)) if b['height'] else 1 if g.area < 340 else 3); b['small'] = b['class'] in ('house', 'detached') or g.area < 340 and n <= 2
gone = set()
for e in edges:                                   # a small house in the way of a big street is a mistake of the map: machines drew many of them from old pictures. The lanes only grow narrower, to 2.8 m
    if e['c'] not in ('trunk', 'primary', 'secondary') or e['lk']: continue
    near = BT.query(e['g'], 'dwithin', e['w']/2); near = [j for j in near if j not in gone and not str(blds[j]['id']).startswith('byhand')]
    if not near or min(bfoot[j].distance(e['g']) for j in near) > e['w']/2 - .2: continue
    least = min(e['w'], e['n']*2.8 + .6); gone |= {j for j in near if bfoot[j].area < 250 and bfoot[j].distance(e['g']) < least/2 + .3}
    e['w'] = max(least, min(e['w'], 2*min((bfoot[j].distance(e['g']) for j in near if j not in gone), default=99)))
if gone: blds = [b for j, b in enumerate(blds) if j not in gone]; bfoot = [b for j, b in enumerate(bfoot) if j not in gone]; BT = STRtree(bfoot); say('houses in the way of streets', len(gone))
for e in edges:                                   # narrow lanes squeezed between houses
    near = BT.query(e['g'], 'dwithin', e['w']/2)
    if len(near):
        d = min(bfoot[j].distance(e['g']) for j in near)
        if d < e['w']/2 - .2:
            e['w'] = max(3.2 if e['c'] in ('service', 'living_street') else 5.5, 2*d)
            while e['n'] > 1 and e['n']*2.7 > e['w']: e['n'] -= 1
lanes = [e for e in edges if e['c'] != 'service' and not e['lv']]; LANES = shapely.buffer(np.array([e['g'] for e in lanes]), np.array([e['w']/2 + .2 for e in lanes]), cap_style='flat', quad_segs=2)
cut = {}                                          # what still stands out into the roadway of a street loses that corner: the wall of a small house runs along the kerb
for j, i in zip(*BT.query(LANES, 'intersects')[::-1]):
    if blds[j]['small'] and not str(blds[j]['id']).startswith('byhand'): cut.setdefault(j, []).append(LANES[i])
out = set(); corners = 0; biggest = lambda g: max(polys(g), key=lambda p: p.area, default=None)
for j, l in cut.items():
    g = bfoot[j]; r = biggest(shapely.difference(g, unary_union(l)))
    if r is not None and .3 < g.area - r.area: r = biggest(r.buffer(-.6, join_style='mitre').buffer(.6, join_style='mitre').simplify(.15))
    elif r is not None: continue
    if r is None or r.area < max(12, .35*g.area): out.add(j)
    else: bfoot[j] = blds[j]['g'] = r; corners += 1
blds = [b for j, b in enumerate(blds) if j not in out]; bfoot = [b for j, b in enumerate(bfoot) if j not in out]; BT = STRtree(bfoot); say('house corners cut off by streets', corners, 'houses gone', len(out))
G = np.array([e['g'] for e in edges]); WID = np.array([e['w'] for e in edges]); ISMAIN = np.array([e['c'] in MAIN for e in edges])
E_T = STRtree(G); say('streets narrowed')
# ---------------------------------------------------------------- bridges and underpasses
from heights import Heights, height
_rails = [r for r in load('segment', ['subtype', 'class', 'rail_flags', 'level_rules']) if r['subtype'] == 'rail' and r['class'] in ('standard_gauge', 'narrow_gauge') and not any('is_tunnel' in f['values'] for f in r['rail_flags'] or []) and not any(l['value'] for l in r['level_rules'] or []) and AREA.intersects(r['g'])]
LIFT = Heights(edges, [r['g'] for r in _rails]); say('streets off the ground', len(LIFT.raised), 'level bridges', len(LIFT.flat))
RIM = .45                                         # the same as in src/world/decks.ts
def stretch(e, ok):
    """The parts of a street where the height passes a test."""
    ln = e['g'].length; at = np.linspace(0, ln, max(2, math.ceil(ln/2)) + 1); out, a = [], None
    for s in at:
        good = ok(height(e, s))
        if good and a is None: a = s
        if a is not None and (not good or s == ln):
            if s - a > .5: out.append(substring(e['g'], a, s))
            a = None
    return out
ONGROUND = [[e['g']] if 'h' not in e else stretch(e, lambda h: -.06 <= h <= .3) for e in edges]
ALOFT = [(j, g) for j in LIFT.raised for g in stretch(edges[j], lambda h: h > .3)]; BANKED = [(j, g) for j in LIFT.raised for g in stretch(edges[j], lambda h: .3 < h < 3.3)]; SUNK = [(j, g) for j in LIFT.raised for g in stretch(edges[j], lambda h: h < -.06)]
strips = lambda l, extra: shapely.buffer(np.array([g for _, g in l] or [Point(1e7, 1e7)]), np.array([WID[j]/2 + RIM + extra for j, _ in l] or [1.]), cap_style='flat')
OFF_T = STRtree(np.concatenate([strips(ALOFT, 0), strips(SUNK, 0)])); OFF_G = OFF_T.geometries
def on_deck(x, z, gap=0):
    """Which of these points lie on or under a raised roadway, or in a cutting."""
    P = shapely.points(x, z); hit = np.zeros(len(P), bool); hit[OFF_T.query(P, 'dwithin', gap)[0]] = True; return hit
def lids(j, g):
    """The streets on the ground that pass over a sunken one."""
    e = edges[j]; a0 = e['g'].project(Point(g.coords[0])); b0 = a0 + g.length
    return [substring(e['g'], max(a, a0), min(b, b0)).buffer(WID[j]/2 + RIM + .5, cap_style='flat') for a, b in e['tn'] if min(b, b0) - max(a, a0) > .5] + [g2.buffer(WID[k]/2 + .4, cap_style='flat') for k in E_T.query(g, 'crosses') if k != j and edges[k]['c'] != 'service' for g2 in ONGROUND[k] if g2.crosses(g)]
for j in LIFT.raised: edges[j]['under'] = []
for j, g in SUNK:                                 # where a sunken street is covered, metres along it
    a0 = edges[j]['g'].project(Point(g.coords[0])); l = lids(j, g)
    for c in getattr(q := g.intersection(unary_union(l)) if l else Point(), 'geoms', [q]):
        if c.geom_type == 'LineString' and c.length > .3: edges[j]['under'].append(sorted(a0 + g.project(Point(c.coords[k])) for k in (0, -1)))
_cut = [shapely.difference(b, unary_union(lids(j, g) or [Point(1e7, 1e7)])) for (j, g), b in zip(SUNK, strips(SUNK, .3))]
def clear_of_roads(x, z, gap):
    """Which of these points stand more than `gap` metres off every carriageway."""
    P = shapely.points(x, z); q, j = E_T.query(P, 'dwithin', float(WID.max())/2 + gap); ok = np.ones(len(P), bool)
    ok[q[shapely.distance(P[q], G[j]) < WID[j]/2 + gap]] = False; return ok

# ---------------------------------------------------------------- signals, crossings
infra = load('infrastructure', ['class', 'names', 'source_tags'])
def near_edges(p, r, main=True):
    return [(edges[j]['g'].distance(p), j) for j in E_T.query(p, 'dwithin', r) if not main or edges[j]['c'] in MAIN]
E0_T = STRtree([e['g0'] for e in edges])                                             # signals and crossings lie on the lines as the map draws them
def on_line(p, r): return [(edges[j]['g0'].distance(p), j) for j in E0_T.query(p, 'dwithin', r) if edges[j]['c'] in MAIN]
def along0(e, p): return e['g0'].project(p)*e['g'].length/e['g0'].length
raw = [r['g'] for r in infra if r['class'] == 'traffic_signals' and r['g'].geom_type == 'Point' and AREA.contains(r['g'])]
sig = {}
for p in raw:
    for d, j in on_line(p, 1.5):
        e = edges[j]; s = along0(e, p); ln = e['g'].length
        if abs(height(e, s)) > .5: continue
        if s > .5 and (e['ow'] or s > ln/2): sig[(j, 0)] = max(sig.get((j, 0), 0), s)
        if not e['ow'] and s < ln - .5 and s <= ln/2: sig[(j, 1)] = max(sig.get((j, 1), 0), ln - s)
def head(j, dr, s):
    g = edges[j]['g']; ln = g.length
    a, b = (g.interpolate(max(0, s-8)), g.interpolate(s)) if dr == 0 else (g.interpolate(min(ln, ln-s+8)), g.interpolate(ln-s))
    return math.atan2(b.y-a.y, b.x-a.x), b
S = []
for (j, dr), s in sorted(sig.items()):
    h, p = head(j, dr, s); S.append(dict(e=j, d=dr, s=s, h=h, p=p))
grp = list(range(len(S)))
def find(i):
    while grp[i] != i: i = grp[i]
    return i
for i, k in STRtree([q['p'] for q in S]).query([q['p'] for q in S], 'dwithin', 48).T:
    if k < i: grp[find(i)] = find(k)
groups = collections.defaultdict(list)
for i in range(len(S)): groups[find(i)].append(S[i])
signals = []
for gi, m in enumerate(groups.values()):
    for q in m: signals.append([q['e'], q['d'], dm(q['s']), gi, 0 if abs(math.cos(q['h']-m[0]['h'])) > .7 else 1])
say('signals', len(signals), 'junctions', len(groups))
crossings = []
for r in infra:
    if r['class'] != 'crossing' or r['g'].geom_type != 'Point' or not AREA.contains(r['g']): continue
    ne = on_line(r['g'], 1.5)
    if not ne: continue
    e = edges[min(ne)[1]]; s = along0(e, r['g'])
    if e['w'] < 6 or abs(height(e, s)) > .1 or not 1 < s < e['g'].length-1 and e['g'].length > 6: continue
    a, b = e['g'].interpolate(max(0, s-2)), e['g'].interpolate(min(e['g'].length, s+2))
    c_ = e['g'].interpolate(s); crossings.append([dm(c_.x), dm(c_.y), int(math.degrees(math.atan2(b.y-a.y, b.x-a.x))), dm(e['w'])])

# ---------------------------------------------------------------- names: one trilingual entry per street
def tidy(names):
    import re, collections
    lat = dict(zip('абвгдежзийклмнопрстуфхцчшъыьэюя', ['a','b','v','g','d','e','j','z','i','y','k','l','m','n','o','p','r','s','t','u','f','x','s','ch','sh','','i','','e','yu','ya'])); lat.update({'ё':'yo','ў':'oʻ','қ':'q','ғ':'gʻ','ҳ':'h'})
    fix = {'Srkver': ('Amir Temur xiyoboni', 'Сквер Амира Темура', 'Amir Temur Square'), 'Navoiy strato': ('Alisher Navoiy koʻchasi', 'Алишера Навои улица', 'Alisher Navoiy Street'), 'Дорога ведущая к 2 мойкам и автосервису': ('Xizmat yoʻli', 'Служебный проезд', 'Service road')}
    cyr = lambda t: bool(re.search('[а-яё]', t.lower())); out = []
    for uz, ru, en in names:
        uz, ru, en = (re.sub('[\u200b]', '', t) for t in (uz, ru, en))
        if uz in fix: out.append(list(fix[uz])); continue
        if cyr(uz):
            lane = 'переулок' in uz; core = re.sub('улица+|переулок|проезд', '', uz).strip(); core = re.sub('ская$', '', core)
            t = ''.join(lat.get(c.lower(), c) if c.islower() else lat.get(c.lower(), c).capitalize() for c in core); uz = t + (' tor koʻchasi' if lane else ' koʻchasi')
        uz = re.sub("([OoGg])['’‘ʼ]", '\\1ʻ', uz); uz = re.sub("ʻko", 'ʻ ko', re.sub("['’‘]", 'ʼ', uz)); uz = re.sub('koʻcha$', 'koʻchasi', uz).replace('-otish', '-oʻtish').replace('Navoiy koʻchasi', 'Alisher Navoiy koʻchasi').replace('Alisher Alisher', 'Alisher').replace('Yaʼxyo', 'Yahyo').replace('Yaxʼyo', 'Yahyo').replace('Yaxyo', 'Yahyo').replace('Maxatma', 'Mahatma')
        for a, b in {'Ulmasa Umarbekova': 'Oʻlmas Umarbekov', 'Xamidulli Aripova': 'Hamidulla Oripov', 'Djavaxarlala Neru': 'Javoharlal Neru', 'Maxatmi Gandi': 'Mahatma Gandi', 'Lva Tolstogo': 'Lev Tolstoy', 'Xodjent': 'Xoʻjand', 'Samarkand': 'Samarqand', 'Dostaevskiy Street': 'Dostoyevskiy koʻchasi', 'Niazbek Street': 'Niyozbek yoʻli koʻchasi', 'Niyozbek yulli': 'Niyozbek yoʻli', 'Niyozbek Yuli': 'Niyozbek yoʻli', 'Alay koʻ': 'Oloy koʻ', 'Alleya Paradov koʻchasi': 'Paradlar xiyoboni', 'Anxor Buyi': 'Anhor boʻyi', 'Xamid': 'Hamid', 'kochasi': 'koʻchasi', 'ko`chasi': 'koʻchasi'}.items(): uz = uz.replace(a, b)
        if uz.startswith('Movarounnahr') or uz.startswith('Hamid Olimjon'): en = uz.replace(' koʻchasi', ' Street').replace(' maydoni', ' Square')
        out.append([uz, ru.replace('улицаа', 'улица'), en])
    pick = collections.defaultdict(lambda: (collections.Counter(), collections.Counter()))
    for uz, ru, en in out:
        if cyr(ru): pick[uz][0][ru] += 1
        if not cyr(en) and not re.search("ko.?chasi|улица", en): pick[uz][1][en[0].upper() + en[1:].replace(' street', ' Street').replace(' avenue', ' Avenue')] += 1
    plain = lambda uz: re.sub(' ?(shoh )?koʻchasi$', '', uz)
    return [[uz, (pick[uz][0].most_common(1) or [(plain(uz),)])[0][0], (pick[uz][1].most_common(1) or [(plain(uz) + (' Street' if uz.endswith('koʻchasi') else ''),)])[0][0]] for uz, ru, en in out]
names = tidy(names); same, first = {}, []            # different spellings of one street become one
for n in names: first.append(same.setdefault(n[0], len(same)))
names = [names[first.index(k)] for k in range(len(same))]
for e in edges:
    if e['nm'] >= 0: e['nm'] = first[e['nm']]

# ---------------------------------------------------------------- places for the map search (public landmarks only, no company names)
places = [[u, r, e, x*10, z*10, k] for u, r, e, x, z, k in [
    ("Amir Temur xiyoboni", "Сквер Амира Темура", "Amir Temur Square", 0, 0, 'p'),
    ("Oʻzbekiston mehmonxonasi", "Гостиница «Узбекистан»", "Hotel Uzbekistan", 254, -27, 'b'),
    ("Temuriylar tarixi muzeyi", "Музей истории Темуридов", "Museum of the Temurids", -60, -287, 'b'),
    ("Oʻzbekiston xalqaro anjumanlar saroyi", "Дворец форумов", "Forums Palace", 241, 173, 'b'),
    ("Toshkent kurantlari", "Ташкентские куранты", "Tashkent Chimes", 12, 166, 'b'),
    ("Toshkent davlat yuridik universiteti", "Юридический университет", "University of Law", -175, 2, 'b'),
    ("Fotografiya uyi", "Дом фотографии", "House of Photography", 132, 222, 'b'),
    ("Navoiy teatri", "Театр имени Навои", "Navoi Theatre", -683, 209, 'b'),
    ("Rus akademik drama teatri", "Русский драматический театр", "Russian Drama Theatre", -596, 86, 'b'),
    ("Oʻzbekiston tarixi muzeyi", "Музей истории Узбекистана", "Museum of the History of Uzbekistan", -865, -51, 'b'),
    ("Davlat sanʼat muzeyi", "Музей искусств", "State Museum of Arts", -147, 923, 'b'),
    ("Tasviriy sanʼat galereyasi", "Галерея изобразительного искусства", "Fine Arts Gallery", -706, -491, 'b'),
    ("Milliy kutubxona", "Национальная библиотека", "National Library", -433, -668, 'b'),
    ("Toshkent univermagi", "Ташкентский ЦУМ", "Central Department Store", -877, 311, 'b'),
    ("Oloy bozori", "Алайский базар", "Alay Bazaar", 417, -859, 'b'),
    ("Turkiston saroyi", "Дворец «Туркистон»", "Turkiston Palace", -847, -1096, 'b'),
    ("Lyuteran cherkovi", "Лютеранская церковь", "Lutheran Church", 1062, 24, 'b'),
    ("Moviy gumbazlar xiyoboni", "Парк «Голубые купола»", "Blue Domes Park", -1021, 519, 'p'),
    ("Kosmonavtlar maydoni", "Площадь Космонавтов", "Cosmonauts Square", -1270, 664, 'p'),
    ("Gogol xiyoboni", "Аллея Гоголя", "Gogol Alley", 588, -549, 'p'),
    ("Bobur ekobogʻi", "Экопарк имени Бабура", "Babur Eco Park", 1325, 153, 'p'),
    ("Amir Temur xiyoboni metrosi", "Метро «Амир Темур хиёбони»", "Amir Temur Xiyoboni metro", 298, -175, 'm'),
    ("Yunus Rajabiy metrosi", "Метро «Юнус Раджаби»", "Yunus Rajabiy metro", 318, -310, 'm'),
    ("Mustaqillik maydoni metrosi", "Метро «Мустакиллик майдони»", "Mustaqillik Maydoni metro", -722, -427, 'm'),
    ("Abdulla Qodiriy metrosi", "Метро «Абдулла Кадыри»", "Abdulla Qodiriy metro", 172, -1010, 'm'),
    ("Mingoʻrik metrosi", "Метро «Мингурик»", "Mingorik metro", -442, 1271, 'm'),
    ("Kosmonavtlar metrosi", "Метро «Космонавтлар»", "Kosmonavtlar metro", -1252, 660, 'm'),
    ("Hamid Olimjon metrosi", "Метро «Хамид Олимжон»", "Hamid Olimjon metro", 1341, -785, 'm')]]
KIND = {'subway_station': 'm', 'railway_station': 't'}
METRO = (' metrosi', 'Метро «{}»', '{} metro')
taken = [(p[0], p[3]/10, p[4]/10) for p in places]
def place(uz, ru, en, p, k):
    """Adds a place unless the list above or an earlier row already has it."""
    if any(math.hypot(a-p.x, b-p.y) < (260 if k == 'm' and 'metro' in u else 60) for u, a, b in taken) or not AREA.contains(p): return
    places.append([uz, ru, en, dm(p.x), dm(p.y), k]); taken.append((uz, p.x, p.y))
def one(t): return tidy([t])[0]
seen = set()
for r in infra:
    if r['class'] not in KIND or not name(r): continue
    n = list(name(r)); k = KIND[r['class']]; n = one(n) if re.search('[а-яё]', n[0].lower()) else n
    core = re.sub("([OoGg])['’‘ʻ`]", '\\1ʻ', n[0].replace(' koʻchasi', '')).replace("'", 'ʼ')
    if (core, k) in seen: continue
    seen.add((core, k)); p = r['g'].centroid; ru = n[1] if re.search('[а-яё]', n[1].lower()) else core
    place(*((core + METRO[0], METRO[1].format(ru), METRO[2].format(n[2])) if k == 'm' else (core + ' stansiyasi', f'Станция «{ru}»', f'{core} station')), p, k)
DISTRICTS = {'Bektemir Tumani': ('Bektemir', 'Бектемир'), 'Sergeli tumani': ('Sergeli', 'Сергели'), 'Yashnobod Tumani': ('Yashnobod', 'Яшнабад'), 'Mirobod Tumani': ('Mirobod', 'Мирабад'), 'Yakkasaroy Tumani': ('Yakkasaroy', 'Яккасарай'),
    'Chilonzor Tumani': ('Chilonzor', 'Чиланзар'), 'Uchtepa Tumani': ('Uchtepa', 'Учтепа'), 'Shayhontohur Tumani': ('Shayxontohur', 'Шайхантахур'), 'Mirzo Ulug‘bek Tumani': ('Mirzo Ulugʻbek', 'Мирзо Улугбек'), 'Yunusobod Tumani': ('Yunusobod', 'Юнусабад'),
    'Olmazor Tumani': ('Olmazor', 'Алмазар'), 'Yangi hayot Tumani': ('Yangihayot', 'Янгихаёт')}
found = {(r['names'] or {}).get('primary'): r['g'] for r in load('division', ['subtype', 'names']) if r['subtype'] == 'county'}
for raw_name, (uz, ru) in DISTRICTS.items(): p = found[raw_name]; places.append([f'{uz} tumani', f'{ru} район', f'{uz} district', dm(p.x), dm(p.y), 'd'])
say('places', len(places), collections.Counter(p[5] for p in places))

# ---------------------------------------------------------------- ground cover, as features; the shapes are worked out square by square
seg = [s for s in seg if s['class'] in ('footway', 'pedestrian', 'path', 'steps', 'cycleway') and not has_flag(s, 'is_tunnel') and AREA.intersects(s['g'])]
lu, land, water = load('land_use', ['class', 'subtype']), load('land', ['class', 'subtype']), load('water', ['class', 'level'])
areal = lambda r: r['g'].geom_type in ('Polygon', 'MultiPolygon')
WET = {'canal': 7, 'river': 9, 'stream': 3, 'ditch': 1.6, 'drain': 1.6}
fount = [r['g'] for r in infra if r['class'] == 'fountain']
class Layer:
    def __init__(self, shapes): self.g = np.array(list(shapes) or [Point(1e7, 1e7).buffer(1)]); self.t = STRtree(self.g)
    def near(self, w): return both(*[within(g, w) for g in shapely.buffer(self.g[self.t.query(w, 'intersects')], 0)])
every = np.arange(len(edges)); walkw = {'trunk': 6.4, 'primary': 6.4, 'secondary': 5.2, 'tertiary': 3.8}
L_hole, L_bank, L_deck = Layer(_cut), Layer(strips(BANKED, .5)), Layer(strips(ALOFT, 0))
def buffers(e, extra):
    extra = np.broadcast_to(extra, len(e)); w = [(g, WID[k]/2 + x) for k, x in zip(e, extra) for g in ONGROUND[k]]
    return shapely.buffer(np.array([g for g, _ in w] or [Point(1e7, 1e7)]), np.array([v for _, v in w] or [1.]), cap_style='round', quad_segs=5)
L_main, L_serv = Layer(buffers(every[ISMAIN], 0)), Layer(buffers(every[~ISMAIN], 0))
ISLANE = ISMAIN & np.array([e['c'] in ('residential', 'unclassified', 'living_street') for e in edges])
# In the planned mahallas the houses stand back from the asphalt, and before every wall there is a little garden. In the old ones the asphalt goes on to the walls.
# How far back they stand is told by the houses themselves: a fifth of those along the lane may stand nearer.
GARDEN = np.zeros(len(edges)); _e, _b = BT.query(G[every[ISLANE]], 'dwithin', 14); _e = every[ISLANE][_e]
_ok = np.array([b['small'] for b in blds])[_b]; _e, _b = _e[_ok], _b[_ok]; _d = shapely.distance(G[_e], np.array(bfoot)[_b]) - WID[_e]/2
_ok = _d > .5; _e, _d = _e[_ok], _d[_ok]; _o = np.argsort(_e, kind='stable'); _e, _d = _e[_o], _d[_o]
for k, s in zip(*np.unique(_e, return_index=True)):
    own = _d[s:np.searchsorted(_e, k, 'right')]; back = np.percentile(own, 20)
    if len(own) > 4 and back > 3: GARDEN[k] = min(back - .3, 4.6)
_w = every[ISMAIN & (GARDEN == 0)]; L_walk = Layer(buffers(_w, np.array([walkw.get(edges[k]['c'], 2) for k in _w])))
L_lane = Layer(buffers(every[ISLANE & (GARDEN == 0)], 2.05)); L_garth = Layer(buffers(every[GARDEN > 0], GARDEN[GARDEN > 0])); say('lanes', int(ISLANE.sum()), 'with gardens', int((GARDEN > 0).sum()))
L_wat = Layer([r['g'] for r in water if areal(r) and r['class'] not in ('swimming_pool', 'wastewater')] + [g for g in fount if g.geom_type in ('Polygon', 'MultiPolygon')]
              + [r['g'].buffer(WET.get(r['class'], 2)/2, cap_style='flat') for r in water if r['g'].geom_type.endswith('LineString') and (r['level'] or 0) >= 0])
L_paved = Layer([r['g'] for r in lu if areal(r) and r['class'] in ('pedestrian', 'plaza')] + [Polygon(p).buffer(0) for p in byhand.BANKS])
L_foot = Layer([s['g'].buffer({'pedestrian': 3.5, 'steps': 1.3}.get(s['class'], 1.25), cap_style='round', quad_segs=3) for s in seg])
turf = lambda r: r['class'] == 'pitch' and areal(r) and r['g'].area > 700        # football is played on green here, big and small
GREEN = ('park', 'grass', 'garden', 'flowerbed', 'recreation_ground', 'farmland', 'orchard', 'meadow', 'vineyard', 'allotments', 'cemetery', 'green', 'fairway')
L_park = Layer([r['g'] for r in lu if areal(r) and (r['class'] in GREEN or turf(r))] + [r['g'] for r in land if areal(r) and r['subtype'] in ('forest', 'grass', 'shrub', 'wetland')])
L_pave, L_bed, L_pool = (Layer([Polygon(p).buffer(0) for p in q]) for q in (byhand.PAVE + byhand.GROUND, byhand.LAWN, byhand.POOL))
L_pitch = Layer([r['g'] for r in lu if areal(r) and r['class'] in ('pitch', 'track', 'playground', 'stadium') and not turf(r)])
# Lawn between the pavement of a main street and the houses behind it.
wide_ = np.array([e['c'] in ('trunk', 'primary', 'secondary') and not e['lk'] for e in edges])
L_cars = Layer([r['g'].buffer(0) for r in infra if r['class'] == 'parking' and areal(r) and dict(r['source_tags'] or []).get('parking', 'surface') in ('surface', 'street_side', 'lane') and r['g'].area > 60])
L_lawn = Layer(buffers(every[wide_], 11))
# Around the square every fence is the low one with red-brown posts.
fences = [[*r['g'].coords[0], flat(r['g'].simplify(.2).coords) + [4 if r['class'] == 'fence' and r['g'].distance(Point(0, 0)) < 260 else 0 if r['class'] == 'fence' else 1 if r['class'] == 'wall' else 2]]
          for r in infra if r['class'] in ('fence', 'wall', 'hedge') and r['g'].geom_type == 'LineString' and AREA.contains(r['g']) and not len(L_main.t.query(r['g'], 'intersects'))]
fences += [[*l[0], flat(l) + [2]] for l in byhand.HEDGE] + [[*p[k], flat([p[k], p[(k + 1) % len(p)]]) + [1]] for p in byhand.EMPTY for k in range(len(p))]
furn = [[r['class'], r['g']] for r in infra if r['class'] in ('bench', 'bus_stop', 'waste_basket') and r['g'].geom_type == 'Point' and AREA.contains(r['g'])]
furniture = []
for (c, p), ok in zip(furn, clear_of_roads([p.x for _, p in furn], [p.y for _, p in furn], 0) & ~on_deck([p.x for _, p in furn], [p.y for _, p in furn], .5)):
    if not ok: continue
    n = near_edges(p, 40); q = n and edges[min(n)[1]]['g']; h = 0
    if n: t = q.interpolate(q.project(p)); h = math.atan2(t.y-p.y, t.x-p.x)
    furniture.append([c, dm(p.x), dm(p.y), int(math.degrees(h))])
fountains = [[dm(g.centroid.x), dm(g.centroid.y), dm(math.sqrt(max(g.area, 3)/math.pi))] for g in fount if AREA.contains(g.centroid)]
say('ground features')

# ---------------------------------------------------------------- the low concrete divider between the two directions of a main street, and the fences along pavements
def runs(e, points, good, least):
    out, cur = [], []
    for p, ok in zip(points, good):
        if ok: cur.append(p); continue
        if len(cur) >= least: out.append(cur)
        cur = []
    return out + [cur] if len(cur) >= least else out
heading = np.array([math.atan2(e['g'].coords[-1][1]-e['g'].coords[0][1], e['g'].coords[-1][0]-e['g'].coords[0][0]) for e in edges])
X_T = STRtree([Point(c[0]/10, c[1]/10) for c in crossings]); medians = []
# Streets whose lamps stand on the divider and light both sides: seen in panoramas. Kind 3 is green with a golden cone, 4 white with a blue foot and flowers, 5 the same without them.
MIDDLE = {'Mustaqillik shoh koʻchasi': lambda p: 3 if p[0] < 520 else 4,
          'Amir Temur shoh koʻchasi': lambda p: None if p[1] > -150 else 3 if p[1] > -640 else 4 if p[1] > -1250 else 5,
          'Sebzor koʻchasi': lambda p: 3,
          'Nurafshon aylanma koʻchasi': lambda p: 3 if -4300 < p[0] < -2100 and p[1] < -3000 else 4,
          'Shota Rustaveli koʻchasi': lambda p: 3 if p[0] > -4200 else None,
          'Kukcha Darvoza koʻchasi': lambda p: 5 if p[0] > -6500 else None,
          'Yangishahar koʻchasi': lambda p: 5 if p[0] > 2000 else None,
          **{n: lambda p: 5 for n in ('Mirzo Ulugʻbek shoh koʻchasi', 'Muqimiy koʻchasi', 'Lutfiy koʻchasi', 'Samarqand Darvoza koʻchasi', 'Sergeli yoʻli shoh koʻchasi')}}
middle, in_middle = [], lambda e: e['nm'] >= 0 and names[e['nm']][0] in MIDDLE and bool(MIDDLE[names[e['nm']][0]](e['g'].interpolate(.5, normalized=True).coords[0]))
for j, e in enumerate(edges):
    if e['c'] not in ('trunk', 'primary', 'secondary') or not e['ow'] or e['lk'] or e['g'].length < 12: continue
    if not -math.pi/2 < heading[j] <= math.pi/2: continue                    # each pair once, seen from one side
    at = np.arange(1, e['g'].length, 2.5); pts, good, wide = [], [], []
    for s in at:
        a, b, m = e['g'].interpolate(max(0, s-1)), e['g'].interpolate(s+1), e['g'].interpolate(s); L = math.hypot(b.x-a.x, b.y-a.y) or 1; nx, nz = (b.y-a.y)/L, -(b.x-a.x)/L   # to the left of travel
        best = None
        for k in E_T.query(m, 'dwithin', 30):
            o = edges[k]
            if not o['ow'] or o['lk'] or o['c'] not in ('trunk', 'primary', 'secondary') or math.cos(heading[k]-heading[j]) > -.93: continue
            q = o['g'].interpolate(o['g'].project(m)); side = (q.x-m.x)*nx + (q.y-m.y)*nz
            if side > 3 and (best is None or side < best[0]): best = (side, o['w'], o)
        if best is None or best[0] - e['w']/2 - best[1]/2 > 5.5 or best[0] - e['w']/2 - best[1]/2 < -.3: pts.append(None); good.append(False); continue
        gap = best[0] - e['w']/2 - best[1]/2; off = e['w']/2 + gap/2; p = Point(m.x + nx*off, m.y + nz*off)
        cut = any(edges[k]['g'].distance(p) < edges[k]['w']/2 + 5 for k in E_T.query(p, 'dwithin', 18) if edges[k]['c'] in MAIN and abs(math.cos(heading[k]-heading[j])) < .9) or len(X_T.query(p, 'dwithin', 5)) > 0
        cut = cut or any(edges[k]['g'].distance(p) < edges[k]['w']/2 + gap/2 - .3 for k in E_T.query(p, 'dwithin', 16) if k != j and edges[k] is not best[2] and edges[k]['c'] in MAIN)       # nor on a road that runs along between the two
        cut = cut or abs(height(e, s)) > .05
        pts.append((p.x, p.y)); good.append(not cut); wide.append(gap)
    for run in runs(e, pts, good, 5):
        # The two roadways are drawn by different hands, so the middle between them wavers: smooth it over 25 m.
        r_ = np.array(run); k_ = min(5, (len(r_)-1)//2); pad = np.concatenate([2*r_[0]-r_[k_:0:-1], r_, 2*r_[-1]-r_[-2:-k_-2:-1]]) if k_ else r_
        if k_: run = [tuple(v) for v in np.stack([np.convolve(pad[:, d], np.ones(2*k_+1)/(2*k_+1), 'valid') for d in (0, 1)], 1).tolist()]
        paint = PAINTED.get(names[e['nm']][0] if e['nm'] >= 0 else '')
        if in_middle(e):
            ln_ = LineString(run)
            for s in np.arange(6, ln_.length, 33):
                a, b = ln_.interpolate(max(0, s-1)), ln_.interpolate(s+1); q = ln_.interpolate(s); kind = MIDDLE[names[e['nm']][0]]((q.x, q.y))
                if kind: middle.append([q.x, q.y, math.atan2(b.x-a.x, a.y-b.y), kind])
        if AREA.contains(Point(run[0])): medians.append([*run[0], [0 if paint and paint(Point(run[0])) else dm(max(.5, min(wide) - .6 if min(wide) > 1.6 else .5))] + flat(LineString(run).simplify(.08).coords)])
say('dividers', len(medians), round(sum(LineString(np.array(m[2][1:]).reshape(-1, 2)/10).length for m in medians)/1000, 1), 'km')
FENCED = {'Amir Temur shoh koʻchasi': 1500, 'Amir Temur xiyoboni': 1500, 'Mustaqillik shoh koʻchasi': 3500, 'Alisher Navoiy koʻchasi': 1500, 'Nurafshon aylanma koʻchasi': 99999}      # where the panoramas show it, and how far from the centre
STOPS = STRtree([Point(f[1]/10, f[2]/10) for f in furniture if f[0] == 'bus_stop'])
FENCES_LATER = [(j, e) for j, e in enumerate(edges) if e['nm'] >= 0 and names[e['nm']][0] in FENCED and e['c'] in ('trunk', 'primary', 'secondary') and not e['lk'] and e['g'].length > 15 and e['g'].distance(Point(0, 0)) < FENCED[names[e['nm']][0]]]

# ---------------------------------------------------------------- lots for stations, workshops and showrooms: straight kerbs with room behind them
LOT = dict(length=15, depth=9)
def lot_at(p, h, pad=0):
    c, s = math.cos(h), math.sin(h); l = LOT['length']/2 + pad
    return Polygon([(p[0]+c*u-s*v, p[1]+s*u+c*v) for u, v in ((-l, -pad+.4), (l, -pad+.4), (l, LOT['depth']+.8+pad), (-l, LOT['depth']+.8+pad))])
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/places.ts')).read()
lots = [dict(id=i, kind=k, x=float(x), z=float(z), heading=float(h)) for i, k, x, z, h in re.findall(r"\{ id: '([^']+)', kind: '(\w+)', x: ([-\d.]+), z: ([-\d.]+), heading: ([-\d.]+) \}", src)]
assert len(lots) == 16
GAPS = {'station': 1500, 'workshop': 2300, 'showroom': 3600}
# The square of Amir Temur has a low fence of its own, open wherever a path leads in.
square = max((g for r in lu if r['g'].geom_type in ('Polygon', 'MultiPolygon') and r['class'] == 'park' and r['g'].contains(Point(0, 0)) for g in polys(r['g'])), key=lambda g: g.area, default=None)
if square is not None:
    paths = shapely.union_all([s['g'].buffer(3) for s in seg if s['g'].intersects(square.boundary)]); rail = square.buffer(-.6).exterior.simplify(.4).difference(paths)
    for g in getattr(rail, 'geoms', [rail]):
        if g.length > 4: fences.append([*g.coords[0], flat(g.coords) + [3]])
hard = STRtree([f for f in [LineString(np.array(f[2][:-1]).reshape(-1, 2)/10) for f in fences]])
cand = [j for j, e in enumerate(edges) if e['c'] in ('primary', 'secondary', 'tertiary') and not e['lk'] and e['g'].length > 60]
random.shuffle(cand)
for j in cand:
    want = [k for k in ('showroom', 'workshop', 'station') if edges[j]['c'] != 'tertiary' or k == 'workshop']
    e = edges[j]; m = e['g'].interpolate(.5, normalized=True)
    want = [k for k in want if all(math.hypot(l['x']-m.x, l['z']-m.y) > (GAPS[k] if l['kind'] == k else 250) for l in lots)]
    if not want or not CITY.contains(m): continue
    if len(BT.query(m, 'dwithin', 400)) < 25: continue                      # not in the fields
    for s in np.arange(20, e['g'].length - 20, 8):
        a, b, c = (e['g'].interpolate(s + d) for d in (-9, 0, 9)); h = math.atan2(c.y-a.y, c.x-a.x)
        if abs(math.sin(math.atan2(c.y-b.y, c.x-b.x) - math.atan2(b.y-a.y, b.x-a.x))) > .03: continue
        for d in ((0,) if e['ow'] else (0, 1)):
            hh = h + math.pi*d; hh = math.atan2(math.sin(hh), math.cos(hh)); off = e['w']/2; p = (b.x - math.sin(hh)*off, b.y + math.cos(hh)*off); q = lot_at(p, hh)
            if len(BT.query(q, 'dwithin', 1)) or len(L_wat.t.query(q, 'intersects')) or len(hard.query(q, 'dwithin', 1)): continue
            others = [k for k in E_T.query(q, 'intersects') if k != j]
            if others or any(edges[k]['g'].distance(q) < edges[k]['w']/2 + .3 for k in E_T.query(q, 'dwithin', 14) if k != j): continue
            lots.append(dict(id=f'{want[0]}-{len(lots)}', kind=want[0], x=round(p[0], 1), z=round(p[1], 1), heading=round(hh, 3))); break
        else: continue
        break
say('lots', collections.Counter(l['kind'] for l in lots))
LOTS = STRtree([lot_at((l['x'], l['z']), l['heading'], .6) for l in lots])
in_lot = lambda x, z: np.isin(np.arange(len(x)), LOTS.query(shapely.points(x, z), 'intersects')[0])
furniture = [f for f, no in zip(furniture, in_lot([f[1]/10 for f in furniture], [f[2]/10 for f in furniture])) if not no]

for j, e in FENCES_LATER:
    for sd in (1,) if e['ow'] else (1, -1):
        off = e['w']/2 + 3.7; pts, good = [], []
        for s in np.arange(1, e['g'].length, 1.5):
            a, b, m = e['g'].interpolate(max(0, s-1)), e['g'].interpolate(s+1), e['g'].interpolate(s); L = math.hypot(b.x-a.x, b.y-a.y) or 1; p = Point(m.x - (b.y-a.y)/L*sd*off, m.y + (b.x-a.x)/L*sd*off); pts.append((p.x, p.y))
            good.append(AREA.contains(p) and not any(edges[k]['g'].distance(p) < edges[k]['w']/2 + 2.4 for k in E_T.query(p, 'dwithin', 16) if k != j) and not len(X_T.query(p, 'dwithin', 7)) and not len(STOPS.query(p, 'dwithin', 9))
                        and not len(BT.query(p, 'dwithin', 1.5)) and not len(LOTS.query(p, 'dwithin', 1.5)) and not len(hard.query(p, 'dwithin', 3)))
        for run in runs(e, pts, good, 6): fences.append([*run[0], flat(LineString(run).simplify(.08).coords) + [4]])
say('fences', len(fences))

# ---------------------------------------------------------------- lamps and plane trees along the streets
cl, cp = [], []
for e, garden in zip(edges, GARDEN > 0):
    if e['c'] == 'service' or e['g'].length < 14: continue
    big_, lane_ = e['c'] in ('trunk', 'primary', 'secondary'), e['c'] == 'living_street'; step = 30 if big_ else 46 if lane_ else 34; ln = e['g'].length
    sides = (1,) if not big_ or (e['ow'] and e['w'] < 9.5) else (1, -1); todo = []
    mid_ = 10*in_middle(e)
    for sd in sides: todo += [(s, sd, e['w']/2 + .8, None) for s in (np.arange(step/2, ln, step) if ln > step else [ln/2])]
    if not e['lk']:
        for sd in (1, -1) if not e['ow'] else (1,):
            # Old planes and oaks whose crowns meet over the main streets, a second row behind the pavement, smaller trees elsewhere.
            # Every street has dice of its own: a change in one place must not replant the whole city.
            random.seed(dm(e['g'].coords[0][0])*100003 + dm(e['g'].coords[0][1])*17 + sd); s = 4
            while s < ln: todo.append((s, sd, e['w']/2 + (2.1 if big_ else 1.7), 3 if big_ else 2 if not garden else 4 if random.random() < .1 else 5)); s += random.uniform(8.5, 12.5) if big_ else random.uniform(5, 9) if garden else random.uniform(8, 12) * (2.4 if lane_ else 1)
    if not todo: continue
    at = np.array([t[0] for t in todo]); A, B, M = (shapely.get_coordinates(shapely.line_interpolate_point(e['g'], np.clip(at + d, 0, ln))) for d in (-1, 1, 0))
    D = B - A; D /= np.hypot(D[:, 0], D[:, 1])[:, None] + 1e-9
    for (s, sd, off, tree), (dx, dz), (mx, mz) in zip(todo, D.tolist(), M.tolist()):
        nx, nz = -dz*sd, dx*sd; (cp if tree else cl).append((mx+nx*off, mz+nz*off, math.atan2(-nz, -nx), tree - 1 if tree else int(big_) + mid_))
cl, cp = np.array(cl), np.array(cp)
# Where the lamps on the divider light the street there are none at its sides.
lit = STRtree([Point(m[0], m[1]) for m in middle]); dark = np.ones(len(cl), bool); dark[np.unique(lit.query(shapely.points(cl[:, 0], cl[:, 1]), 'dwithin', 38)[0])] = False; cl = cl[(cl[:, 3] < 10) | dark]; cl[:, 3] %= 10
# Places the panoramas show open to the street: the chimes and the lawn of the palace of forums.
OPEN = [(62, 146, 48), (235, 95, 42)]
BARE = np.array(OPEN, float)
open_to_street = lambda x, z: (np.hypot(x[:, None] - BARE[:, 0], z[:, None] - BARE[:, 1]) < BARE[:, 2]).any(1)
def standing(c, gap): return c[clear_of_roads(c[:, 0], c[:, 1], gap) & shapely.contains_xy(AREA, c[:, 0], c[:, 1]) & ~in_lot(c[:, 0], c[:, 1]) & ~on_deck(c[:, 0], c[:, 1], 1.2)]
class Spread:
    """Keeps things of one kind at least `r` metres apart."""
    def __init__(self, r): self.r, self.c = r, collections.defaultdict(list)
    def add(self, x, z):
        i, j = int(x // self.r), int(z // self.r)
        if any(math.hypot(a-x, b-z) < self.r for u in (-1, 0, 1) for v in (-1, 0, 1) for a, b in self.c.get((i+u, j+v), ())): return False
        self.c[i, j].append((x, z)); return True
sp = Spread(17); lamps = [l for l in middle if sp.add(l[0], l[1])] + [l for l in standing(cl, .35).tolist() if sp.add(l[0], l[1])]
# The trees that really stand there, from the canopy height map: tools/fetch-canopy.py. A tree is written as its kind and five times its height in metres.
class Canopy:
    def __init__(self, f):
        c = np.load(f); x, z, h = (c[k].astype(float) for k in 'xzh'); ok = shapely.contains_xy(AREA, x, z); x, z, h = x[ok], z[ok], h[ok]
        for _ in range(2):                       # the crown reaches over the road, the trunk stands beside it
            P = shapely.points(x, z); q, j = E_T.query(P, 'dwithin', float(WID.max())/2 + 1); d = shapely.distance(P[q], G[j]) - WID[j]/2; bad = d < .9; q, j, d = q[bad], j[bad], d[bad]
            o = np.argsort(d); q, first = np.unique(q[o], return_index=True); j = j[o][first]; m = shapely.get_coordinates(shapely.line_interpolate_point(G[j], shapely.line_locate_point(G[j], P[q])))
            v = np.stack([x[q], z[q]], 1) - m; l = np.hypot(v[:, 0], v[:, 1]); l[l < .05] = 1; x[q], z[q] = (m + v/l[:, None]*(WID[j]/2 + 1.4)[:, None]).T
        P = shapely.points(x, z); q, j = BT.query(P, 'dwithin', 1.3); q, first = np.unique(q, return_index=True); j = j[first]; g = shapely.get_exterior_ring(shapely.convex_hull(np.array([bfoot[k] for k in range(len(bfoot))])[j]))    # and over the roof of the house it shades
        m = shapely.get_coordinates(shapely.line_interpolate_point(g, shapely.line_locate_point(g, P[q]))); v = m - shapely.get_coordinates(shapely.centroid(g)); l = np.hypot(v[:, 0], v[:, 1]); l[l < .05] = 1; x[q], z[q] = (m + v/l[:, None]*2).T
        ok = clear_of_roads(x, z, .8) & ~on_deck(x, z, 1.2) & ~in_lot(x, z); x, z, h = x[ok], z[ok], h[ok]; self.t = STRtree(shapely.points(x, z)); self.x, self.z, self.h = x, z, h
        H = np.maximum(3, np.rint(h*TALLER + GROWN)).astype(int); dice = (np.rint(x*10).astype(np.int64)*73856093 ^ np.rint(z*10).astype(np.int64)*19349663) % 97/97
        kind = np.where(H < 6, 4, np.where((dice < .07) & (H < 18), 3, np.where(H >= 14, 2, np.where((H >= 9) & (dice < .6), 1, 0)))); self.all = list(zip(x.tolist(), z.tolist(), (kind + 5*H).tolist()))
    def bare(self, x, z, r): q, _ = self.t.query(shapely.points(x, z), 'dwithin', r); ok = np.ones(len(x), bool); ok[q] = False; return ok
TALLER = 1.3                                      # the map takes tall trees for lower than they are
GROWN = 2                                         # and it was photographed about eight years ago
CAN = Canopy(RAW + 'canopy.npz')
# The map melts a row of trees into a few blobs. Where it shows enough of a row beside a main street, the whole row stands there, as tall as what it shows;
# elsewhere young trees have been set since then, more on the main streets, fewer before the houses of the lanes.
cp = cp[CAN.bare(cp[:, 0], cp[:, 1], 6)]; cp = standing(cp[~open_to_street(cp[:, 0], cp[:, 1])], 1)
wide_ = STRtree([e['g'].buffer(e['w']/2 + 9, cap_style='flat') for e in edges if e['c'] in ('trunk', 'primary', 'secondary') and not e['lk']]); row = np.unique(wide_.query(shapely.points(CAN.x, CAN.z), 'intersects')[0])
q, j = STRtree(shapely.points(CAN.x[row], CAN.z[row])).query(shapely.points(cp[:, 0], cp[:, 1]), 'dwithin', 90); seen = np.bincount(q, minlength=len(cp)); by = np.split(CAN.h[row][j][np.argsort(q, kind='stable')], np.cumsum(seen)[:-1])
away = CAN.bare(cp[:, 0], cp[:, 1], 9); young = []
for i, (x, z, _, k) in enumerate(cp.tolist()):
    d = (dm(x)*73856093 ^ dm(z)*19349663) % 97
    if k == 2 and seen[i] >= 5 and d < 97*min(1, seen[i]/10):
        H = int(max(5, min(22, np.percentile(by[i], 60 + d % 5*8)*TALLER + GROWN))); young.append((x, z, (4 if H < 6 else 2 if H >= 14 else 1 if d % 3 == 0 and H > 8 else 0) + 5*H))
    elif away[i] and d < (45 if k == 2 else 22): young.append((x, z, (4 if d % 3 else 0) + 5*(3 + d % 3)))
full = [i for i in range(len(cp)) if cp[i, 3] == 2]; say('rows', len(full), 'of them whole', int((seen[full] >= 10).sum()), 'none', int((seen[full] < 5).sum()))
# In a wood the crowns close, and the map shows only the highest of them: the trees between those are filled in. By a pond some of them are willows.
woods = [r_['g'] for r_ in lu if areal(r_) and r_['class'] in ('park', 'garden', 'recreation_ground', 'cemetery')] + [r_['g'] for r_ in land if areal(r_) and r_['subtype'] == 'forest']
u = np.concatenate([np.stack(np.meshgrid(np.arange(b_[0], b_[2], 6.4), np.arange(b_[1], b_[3], 6.4)), -1).reshape(-1, 2) for b_ in (g.bounds for g in woods)]); u = np.unique(np.rint(u/6.4), axis=0)
w_ = ((u[:, 0].astype(np.int64)*73856093 ^ u[:, 1].astype(np.int64)*19349663) % 1009)/1009; u = u*6.4 + np.stack([np.sin(w_*77), np.cos(w_*51)], 1)*2.1
inside = np.zeros(len(u), bool); inside[np.unique(STRtree(woods).query(shapely.points(u), 'intersects')[0])] = True; u = u[inside]; u = standing(np.column_stack([u, w_[inside], w_[inside]]), 2)
u = u[CAN.bare(u[:, 0], u[:, 1], 4.6)]; q, j = CAN.t.query(shapely.points(u[:, :2]), 'dwithin', 22); seen = np.bincount(q, minlength=len(u)); mean = np.bincount(q, CAN.h[j], len(u))/np.maximum(1, seen); u, mean = u[seen >= 2], mean[seen >= 2]
inner = [(x, z, (1 if a > .6 else 0) + 5*int(max(6, min(14, m*TALLER + GROWN - 1)))) for (x, z, a, _), m in zip(u.tolist(), mean.tolist()) if a < .85]
plane = CAN.all + young + inner
lakes = [g for g in L_wat.g if 150 < g.area < 60000 and g.area > .25*g.minimum_rotated_rectangle.area]; ponds = STRtree([lakes[i] for i in np.unique(STRtree(lakes).query(np.array(woods), 'intersects')[1])]); near_ = np.zeros(len(plane), bool); near_[np.unique(ponds.query(shapely.points([(p[0], p[1]) for p in plane]), 'dwithin', 13)[0])] = True
plane = [(x, z, 5*(200 + max(6, min(12, k // 5)))) if n and (dm(x) ^ dm(z)) % 5 < 3 else (x, z, k) for (x, z, k), n in zip(plane, near_.tolist())]; say('filled in', len(inner), 'by ponds', int(near_.sum()))
say('lamps', len(lamps), 'trees', len(CAN.all), 'young ones', len(young))
wild = [(r['g'].x, r['g'].y) for r in land if r['class'] == 'tree' and r['g'].geom_type == 'Point']
for r in land:
    if r['class'] == 'tree_row' and r['g'].geom_type == 'LineString': wild += [tuple(q.coords[0]) for q in shapely.line_interpolate_point(r['g'], np.arange(0, r['g'].length, 8))]
def by_tile(items, at):
    d = collections.defaultdict(list)
    for q in items:
        t = tile_of(*at(q))
        if t in INSIDE: d[t].append(q)
    return d
xy = lambda q: (q[0], q[1]); xy10 = lambda q: (q[0]/10, q[1]/10)
T_med = by_tile(medians, xy)
from railways import Railways
RAILS = Railways(load('segment', ['subtype', 'class', 'rail_flags']), [r['g'].centroid for r in infra if r['class'] == 'subway_station'], AREA, G, WID)
lamps = [l for l in lamps if not RAILS.under.contains(Point(l[0], l[1]))]; say('railways', len(RAILS.ground), 'bridges', len(RAILS.high), 'pillars', len(RAILS.piers), 'stations', len(RAILS.halls))
T_lamps, T_plane, T_wild, T_cross, T_fount, T_fence = by_tile(lamps, xy), by_tile(plane, xy), by_tile(wild, xy), by_tile(crossings, xy10), by_tile(fountains, xy10), by_tile(fences, xy)
T_furn = by_tile(furniture, lambda f: (f[1]/10, f[2]/10))
centres = shapely.get_coordinates(shapely.centroid(np.array([b['g'] for b in blds])))
T_bld = by_tile(range(len(blds)), lambda i: centres[i])
parts = collections.defaultdict(list)
for p in load('building_part', ['building_id', 'height', 'num_floors', 'min_height', 'is_underground']): parts[p['building_id']].append(p)

LAND = {'Temuriylar Tarixi Davlat Muzeyi': 'timurid', "O'zbekiston mehmonxonasi": 'hotel', 'Temuriylar tarixi davlat muzeyi': 'timurid', 'Oʻzbekiston xalqaro anjumanlar saroyi': 'forum', 'Ташкентские куранты': 'chimes'}
WORKS = Layer([r['g'] for r in lu if areal(r) and r['class'] in ('industrial', 'works', 'garages', 'farmyard', 'railway', 'depot')])
GLASS_LAND = Layer([r['g'] for r in lu if areal(r) and r['class'] == 'greenhouse_horticulture'])
TAUGHT = Layer([r['g'] for r in lu if areal(r) and r['subtype'] in ('education', 'medical', 'military', 'religious')])
SCHOOL = Layer([r['g'] for r in lu if areal(r) and r['class'] in ('school', 'college')])
def inside(layer, p): return len(layer.t.query(p, 'within')) > 0
def style(cls, a, fl, h, at, named):
    """What a building looks like by what the map tells of it. The numbers are STYLES of src/world/city.ts."""
    if cls == 'greenhouse' or cls is None and a > 60 and inside(GLASS_LAND, at): return 13
    if cls in ('industrial', 'warehouse', 'factory', 'hangar', 'manufacture') and a > 200: return 12
    if h <= 17.5 and not named and (cls is None and a > 2400 or cls in (None, 'commercial', 'retail', 'service', 'roof') and a > 420 and inside(WORKS, at)) and not inside(TAUGHT, at): return 12
    if cls in ('school', 'college') and a > 300 or cls is None and a > 420 and h < 18 and inside(SCHOOL, at): return 14
    if cls in ('house', 'detached') or (a < 260 and fl <= 2): return 0          # mahalla house
    if cls in ('apartments', 'residential') and fl >= 7: return 2                # panel tower
    if cls in ('apartments', 'residential') or (cls is None and 3 <= fl <= 5 and a < 1500): return 1     # brick/panel mid-rise
    if h > 28: return 4                                                          # glass
    if cls in ('commercial', 'retail', 'office'): return 3 if a < 1800 or fl < 4 else 4
    return 5                                                                     # stone public building
def emit(out, g, h, mh, st, rs, key):
    for p in polys(g.buffer(0)):
        p = p.simplify(.15)
        if p.area < 6: continue
        p = shapely.geometry.polygon.orient(p)
        rings = [deltas(flat(list(p.exterior.coords)[:-1]))] + [deltas(flat(list(i.coords)[:-1])) for i in p.interiors if Polygon(i).area > 8]
        out.append([dm(h), dm(mh), st, rs, -1, key % 9973, rings])

# Everything on a grid of a centimetre: exact overlays of so many touching shapes fail now and then.
GRID = .01
def areas(g): return shapely.MultiPolygon(polys(g)) if g.geom_type == 'GeometryCollection' else g
def both(*g): return areas(shapely.union_all([areas(q) for q in g], grid_size=GRID))
def joined(*g): return areas(shapely.union_all([areas(q) for q in g if not q.is_empty]))      # quicker, for shapes that are never drawn
def within(a, b): return areas(shapely.intersection(areas(a), b, grid_size=GRID))
def less(a, *b):
    for q in b: a = areas(shapely.difference(a, areas(q), grid_size=GRID))
    return a

def bays(lot):
    """Rows of marked bays, 5 m deep: where a row begins, which way it runs and how long it is."""
    out = []
    for p in polys(lot):
        r = list(p.minimum_rotated_rectangle.exterior.coords)[:4]; u, v = (np.array(r[1]) - r[0], np.array(r[3]) - r[0])
        if np.hypot(*u) < np.hypot(*v): u, v = v, u
        L, S = np.hypot(*u), np.hypot(*v); u, v = u/L, v/S; free = p.buffer(-.25); shapely.prepare(free)
        if S < 5.2 or L < 6: continue
        d, up = .3, []                                                       # rows in pairs back to back, six metres to drive between pairs
        while d + 5 < S: up.append(d); d += 5 if len(up) % 2 == 0 else 11
        for d in up:
            n = int((L - .6) // 2.5); k = np.arange(n + 1)*2.5 + .3; base = np.array(r[0]) + k[:, None]*u + d*v
            ok = shapely.contains(free, shapely.linestrings(np.stack([base, base + 5*v], 1))); a = None
            for i in range(n + 2):
                if i <= n and ok[i]: a = i if a is None else a; continue
                if a is not None and i - a >= 3: out.append([dm(base[a][0]), dm(base[a][1]), int(round(math.degrees(math.atan2(u[1], u[0])))), int(i - a), int(u[0]*v[1] - u[1]*v[0] > 0)])
                a = None
    return out

def straight(g): return [l for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and l.length > .3]
def quarter(T, W, near, road, held, rnd):
    """A mahalla as one sees it from its lanes: the ground of its blocks, the walls along them, and low houses where walls would run on for long.
    `held` is what a block may not cover: pavements, parks, water, car parks and everything that is not a small house."""
    low = [bfoot[k] for k in near if blds[k]['small']]
    if len(low) < 5: return Polygon(), [], []
    zone = areas(shapely.union_all(shapely.buffer(np.array(low), 20, quad_segs=2)).buffer(-18.5, quad_segs=2)); zone = both(*[p for p in polys(zone) if p.area > 1500])
    if zone.is_empty: return zone, [], []
    block = areas(within(less(zone, road.buffer(1.2, quad_segs=2), held), T).buffer(-1.6, join_style='mitre').buffer(1.6, join_style='mitre')); block = both(*[p.simplify(.35) for p in polys(block) if p.area > 90])
    if block.is_empty: return block, [], []
    houses = shapely.union_all(np.array([bfoot[k] for k in near])); inside = T.buffer(-.4); shapely.prepare(block)
    def open_side(gone): return [l for p in polys(block) for ring in (p.exterior, *p.interiors) for l in straight(shapely.line_merge(LineString(ring.coords).intersection(inside).difference(gone)))]
    # low houses with their backs to the lane, wall to wall as they stand there
    rooms, gone = [], houses.buffer(2.2); shapely.prepare(houses)
    for l in open_side(gone):
        c = np.array(l.coords)
        for a, b in zip(c[:-1], c[1:]):
            L = math.dist(a, b); u = (b - a)/max(L, .01); n = np.array([-u[1], u[0]]); m = (a + b)/2 + n*.5; n = n if block.contains(Point(m)) else -n; at = rnd.uniform(0, 3)
            while L - at > 5.5:
                w = min(L - at, rnd.uniform(6, 13)); deep = rnd.uniform(4.4, 6.2)
                if rnd.random() < .72:
                    q = [a + u*at, a + u*(at + w), a + u*(at + w) + n*deep, a + u*at + n*deep]; r = Polygon(q)
                    if block.contains(r.buffer(-.05)) and not houses.intersects(r.buffer(.3)) and not any(r.buffer(-.1).intersects(o) for o in rooms): rooms.append(r)
                at += w + (0 if rnd.random() < .5 else rnd.uniform(2.5, 5))
    # behind them sheds, kitchens and summer rooms, of which only the roofs are ever seen
    full = shapely.union_all([houses, *rooms]).buffer(1.2, quad_segs=1)
    for p in polys(block.buffer(-.8).difference(full)):
        if p.area < 60: continue
        x0, z0, x1, z1 = p.bounds; c = shapely.get_coordinates(p.minimum_rotated_rectangle); turn = math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]); own = []; shapely.prepare(p)
        for _ in range(int(p.area/45)):
            x, z = rnd.uniform(x0, x1), rnd.uniform(z0, z1); w, d, a = rnd.uniform(6, 12), rnd.uniform(4.5, 6.5), turn + (0 if rnd.random() < .5 else math.pi/2)
            if not p.contains(Point(x, z)): continue
            r = shapely.affinity.translate(shapely.affinity.rotate(box(-w/2, -d/2, w/2, d/2), a, origin=(0, 0), use_radians=True), x, z)
            if p.contains(r) and not any(r.distance(o) < 1.2 for o in own): own.append(r)
        rooms += own
    walls, hard = [], shapely.union_all([houses, *rooms]); shapely.prepare(hard)
    for l in open_side(shapely.union_all([gone, *[r.buffer(.05, join_style='mitre') for r in rooms]])):
        c = [tuple(p) for p in l.coords]
        for end in (0, -1):                              # the wall turns in to meet a house that stands back from it
            q = shapely.ops.nearest_points(hard, Point(c[end]))[0]; d = q.distance(Point(c[end]))
            if .1 < d < 3: c = [(q.x, q.y)] + c if end == 0 else c + [(q.x, q.y)]
        if LineString(c).length < .8: continue
        for a, b in zip(c[:-1], c[1:]):
            n = max(1, round(math.dist(a, b)/9)); P = [(a[0] + (b[0]-a[0])*k/n, a[1] + (b[1]-a[1])*k/n) for k in range(n + 1)]
            walls += [flat([p, q]) for p, q in zip(P[:-1], P[1:])]
    return block, walls, rooms

def bake(tile):
    i, j = tile; T = box(i*TILE, j*TILE, (i+1)*TILE, (j+1)*TILE); W = T.buffer(AROUND, join_style='mitre'); rnd = random.Random(i*1009 + j)
    main = L_main.near(W); hole, bank = L_hole.near(W), L_bank.near(W); near = BT.query(W, 'intersects'); low = [bfoot[k] for k in near if blds[k]['small']]
    if len(low) > 4:                                # in a mahalla the asphalt goes on to the walls, there is no pavement
        lane = within(L_lane.near(W), shapely.union_all(shapely.buffer(np.array(low), 12, quad_segs=1)).buffer(-3, quad_segs=1).simplify(1))
        lane = less(lane, both(L_foot.near(W), L_pave.near(W), L_park.near(W), L_wat.near(W), L_cars.near(W), *[bfoot[k].buffer(6) for k in near if not blds[k]['small']], *[LOTS.geometries[k].buffer(4) for k in LOTS.query(W, 'intersects')]))
        main = both(main, lane)
    main = both(main.buffer(3, quad_segs=5).buffer(-6, quad_segs=5).buffer(3, quad_segs=5), main)       # round the kerb corners
    road = less(both(main, L_serv.near(W)), hole).simplify(.06) if not hole.is_empty else both(main, L_serv.near(W)).simplify(.06)
    road = both(*[p for p in polys(road) if p.area > 30])
    road = within(both(*[Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 14]) for p in polys(road)]), T)   # no slivers of pavement inside junctions
    bun = both(*[bfoot[k] for k in near]); foot = L_foot.near(W)
    cars = less(L_cars.near(W), hole, bank, road, bun, L_wat.near(W), L_walk.near(W)); cars = both(*[p for p in polys(areas(cars.buffer(-.7, quad_segs=2)).buffer(.7, quad_segs=2)) if p.area > 30]); cars = less(cars, road, bun); lot = within(cars, T).simplify(.05)
    pave, bed = L_pave.near(W), L_bed.near(W); wat = within(less(both(less(L_wat.near(W), pave), L_pool.near(W)), road, bun, hole), T)
    walk = within(less(both(L_walk.near(W), L_paved.near(W), foot, pave, L_deck.near(W)), road, wat, cars, bed, hole).simplify(.08), T)
    walk = both(*[p for p in polys(walk) if p.area > 3])
    pitch = less(L_pitch.near(T), hole, road, walk, wat, lot)
    park = less(both(L_park.near(T), within(bed, T), less(L_lawn.near(T), bun)), hole, road, walk, wat, pitch, lot).simplify(.1)
    garth = within(less(L_garth.near(W), main, bun, hole), T) if len(low) > 4 else Polygon()
    held = joined(walk.buffer(.3), hole, bank, garth, EMPTY, L_park.near(T), L_lawn.near(T), wat, pitch, lot, pave, bed, foot.buffer(.4), *[bfoot[k].buffer(5) for k in near if not blds[k]['small']], *[LOTS.geometries[k].buffer(4) for k in LOTS.query(W, 'intersects')])
    # every ten metres or so a drive crosses the garden to a gate
    if not garth.is_empty:
        cuts = [Point(x, z).buffer(1.9, quad_segs=1) for x in np.arange(i*TILE, (i+1)*TILE, 13.) for z in np.arange(j*TILE, (j+1)*TILE, 13.)]
        cuts = shapely.union_all(cuts); walk = both(walk, less(within(garth, both(cuts, less(W, both(main, L_serv.near(W)).buffer(1.5, quad_segs=2)))), wat, pitch, lot)); garth = less(garth, walk, wat, pitch, lot).simplify(.15); 
        # some of the beds are green, more of them are bare earth with a tree or two
        green = [box(x, z, x + 19, z + 19) for x in np.arange(i*TILE, (i+1)*TILE, 19.) for z in np.arange(j*TILE, (j+1)*TILE, 19.) if (int(x*7 + z*13) ^ int(x) >> 2) % 5 < 2]
        garth = within(garth, shapely.union_all(green)); garth = both(*[p for p in polys(garth) if p.area > 3]); park = both(park, garth)
    court, walls, rooms = quarter(T, W, near, both(road, main, L_serv.near(W)), held, rnd)
    # a rough edge between trodden ground and grass is enough, it lies behind the walls
    trod, zone = court, court.buffer(9, quad_segs=1).buffer(-5, quad_segs=1).simplify(3); yard = less(T, hole, road, walk, wat, park, pitch, lot).simplify(.1)
    court, yard = within(yard, zone), less(yard, zone)
    ground = {k: tri(v) for k, v in dict(road=road, walk=walk, park=park, court=court, yard=yard, water=wat, pitch=pitch, lot=lot).items()}
    kerbs, inner = [], less(T.buffer(-.05), hole.buffer(.25), bank)
    for p in polys(both(road, lot)):
        for ring in [p.exterior, *p.interiors]:
            ls = LineString(ring.coords).intersection(inner)
            for l in getattr(ls, 'geoms', [ls]):
                if l.geom_type == 'LineString' and l.length > 1: kerbs.append([int(ring.is_ccw == (ring is p.exterior))] + deltas(flat(l.coords)))   # the raised side lies outside the road
    # trees: those on the map, those of the canopy map, and those set by hand
    spots = [(x, z, 0, False) for x, z in T_wild[tile]] + [(x, z, k, 2) for x, z, k in T_plane[tile]]
    spots = [q for q in spots if not NO_TREES.contains(Point(q[0], q[1])) and not RAILS.space.contains(Point(q[0], q[1])) and not on_deck([q[0]], [q[1]], 1)[0]]
    for a in (within(Polygon(p).buffer(-1.5), T) for p in byhand.GROVE):
        if a.is_empty: continue
        x0, z0, x1, z1 = a.bounds
        for _ in range(int((x1-x0)*(z1-z0)/45)):
            x, z = rnd.uniform(x0, x1), rnd.uniform(z0, z1)
            if a.contains(Point(x, z)): spots.append((x, z, 3 if rnd.random() < .4 else 1, False))
    for a, b, step, *kind in byhand.ROWS:
        n = int(math.dist(a, b)//step); spots += [(x, z, *(kind or [1]), False) for x, z in ((a[0] + (b[0]-a[0])*q/max(n, 1), a[1] + (b[1]-a[1])*q/max(n, 1)) for q in range(n + 1)) if i*TILE <= x < (i+1)*TILE and j*TILE <= z < (j+1)*TILE]
    trees, lamps = [], [l[:] for l in T_lamps[tile]]
    pl = Spread(27); [pl.add(l[0], l[1]) for l in lamps]
    for pg in polys(park):                          # lamps along the park paths
        if pg.area < 250 or foot.is_empty or pg.distance(foot) > 1: continue
        for ip in polys(pg.buffer(-.5)):
            c = shapely.get_coordinates(shapely.line_interpolate_point(ip.exterior, np.arange(6, ip.exterior.length, 7)))
            if not len(c): continue
            P = shapely.points(c); ok = (shapely.distance(P, foot) < .8) & (shapely.distance(P, road) > 6 if not road.is_empty else True)
            for (x, z), q in zip(c[ok].tolist(), P[ok]):
                if pl.add(x, z): t = foot.boundary.interpolate(foot.boundary.project(q)); lamps.append([x, z, math.atan2(t.y-z, t.x-x), 0])
    if spots:
        X, Z = np.array([s[0] for s in spots]), np.array([s[1] for s in spots]); chk = np.array([s[3] for s in spots], int); P = shapely.points(X, Z)
        nogo = unary_union([road.buffer(.5), wat, foot, lot, pave]); shapely.prepare(nogo); shapely.prepare(road)
        soak = unary_union([wat, lot, pave]); shapely.prepare(soak); ok = ~shapely.contains(road, P) & ~((chk == 1) & shapely.contains(nogo, P)) & ~((chk == 2) & shapely.contains(soak, P)) & ~in_lot(X, Z)
        q, _ = BT.query(P, 'dwithin', 1.2); hit = np.zeros(len(P), bool); hit[q] = True; ok &= ~(hit & (chk > 0))
        gap, post = Spread(3.4), STRtree(shapely.points([l[0] for l in lamps], [l[1] for l in lamps])) if lamps else None
        if post is not None: q, _ = post.query(P, 'dwithin', 2.2); ok[q] = False
        for (x, z, k, _), good in zip(spots, ok):
            if good and gap.add(x, z): trees.append((dm(x), dm(z), k))
    trees.sort(key=lambda t: (t[0]//200, t[1]))     # neighbours next to each other pack better
    B, special = [], {}
    for n in T_bld[tile]:
        b = blds[n]; g = b['g']; nm = name(b); a = g.area; cls = b['class']
        if nm and (nm[0] in LAND or nm[1] in LAND):
            special[LAND.get(nm[0]) or LAND[nm[1]]] = dict(ring=flat(list(g.minimum_rotated_rectangle.exterior.coords)[:-1]), foot=flat(list(polys(g)[0].exterior.coords)[:-1]), h=b['height']); continue
        key = int(abs(centres[n][0]*31 + centres[n][1]*17)); r = random.Random(key).random(); fl = b['num_floors']
        if fl is None and b['height']: fl = max(1, round(b['height']/3.3))
        if fl is None:
            fl = 1 if a < 170 else (1 if r < .6 else 2) if a < 340 else (4 if r < .55 else 3) if a < 1300 else (4 if r < .4 else 3 if r < .7 else 2)
            if cls in ('garages', 'garage', 'service', 'shelter', 'greenhouse', 'hangar', 'warehouse', 'industrial'): fl = 1 if a < 1300 else 2
            if a/(g.length+1) < 2.4: fl = min(fl, 2)
        h = b['height'] or fl*3.25 + (1.0 if fl > 2 else .5); st = style(cls, a, fl, h, g.representative_point(), bool(nm)); h = 3.6 if st == 13 else h
        rs = 1 if (b['roof_shape'] in ('hipped', 'gabled', 'mansard') or st == 0 and r < .75) else 0; ps = parts.get(b['id'])
        if ps:
            for p in ps:
                if p['g'].geom_type in ('Polygon', 'MultiPolygon') and not p['is_underground']: emit(B, p['g'], p['height'] or (p['num_floors'] or fl)*3.25+.6, p['min_height'] or 0, st, 0, key)
            if unary_union([p['g'].buffer(0) for p in ps if p['g'].geom_type != 'Point']).area < a*.7: emit(B, g, h, 0, st, rs, key)
        else: emit(B, g, h, 0, st, rs, key)
    for r in rooms: key = int(abs(r.centroid.x*31 + r.centroid.y*17)); emit(B, r, 3 + key % 7*.12, 0, 0, 1, key)
    fu = collections.defaultdict(list)
    for c, x, z, h in T_furn[tile]: fu[c].append([x, z, h])
    data = dict(ground=ground, kerbs=kerbs, crossings=T_cross[tile], trees=deltas([v for t in trees for v in t], 3), lamps=deltas([v for l in lamps for v in (dm(l[0]), dm(l[1]), int(math.degrees(l[2])), l[3])], 4),
                furniture=fu, fountains=T_fount[tile], fences=[f[2] for f in T_fence[tile]], walls=deltas([v for w in sorted(walls, key=lambda w: (w[0]//500, w[1])) for v in w[:2] + [w[2] - w[0], w[3] - w[1]]], 4), medians=[m[2] for m in T_med[tile]], bays=bays(lot), buildings=B, special=special, **RAILS.square(T, road))
    return tile, write(f'{i}_{j}', f'{i}_{j}', data), len(B), len(trees), len(lamps), {k: len(v['i'])//3 for k, v in ground.items()}, len(road.bounds)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); todo = [t for t in TILES if not ONLY or t in ONLY]; total = collections.Counter(); biggest = (0,)
    with mp.get_context('fork').Pool(4) as pool:
        for n, (tile, size, b, t, l, g, _) in enumerate(pool.imap_unordered(bake, todo, chunksize=2), 1):
            total.update(bytes=size, buildings=b, trees=t, lamps=l, triangles=sum(g.values())); biggest = max(biggest, (size, tile, b, g))
            if n % 100 == 0 or n == len(todo): say(n, 'of', len(todo), dict(total), 'largest', biggest)
    C = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service']
    # outlines for the map on the screen
    def outline(shapes, least, fine): return [deltas(flat(list(r.coords)[:-1])) for p in polys(shapely.union_all(shapes, grid_size=.1).simplify(fine)) if p.area > least for r in (p.exterior, *(h for h in p.interiors if Polygon(h).area > least))]
    wide = [g for g in L_wat.g if g.area > 400]
    cover = dict(park=outline(shapely.buffer(L_park.g, 0), 2500, 5), water=outline(shapely.buffer(np.array(wide), 0), 400, 2)); say('outlines', {k: len(v) for k, v in cover.items()})
    size = write('city', 'city', dict(version=2, half=max(abs(v) for v in AREA.bounds), tile=TILE, tiles=[v for t in TILES for v in t], source='© OpenStreetMap contributors (ODbL), Microsoft (ODbL), via Overture Maps 2026-12-16', names=names, cover=cover,
        nodes=deltas(flat(nodes)), edges=[[e['a'], e['b'], C.index(e['c']), e['ow'], e['n'], dm(e['w']), e['sp'], e['nm'], int(e['lk']), deltas(flat(e['g'].coords)), *([[dm(v) for v in e['h']], *([[dm(v) for c in sorted(e['under']) for v in c]] if e['under'] else [])] if 'h' in e else [])] for e in edges],
        signals=signals, places=places, lots=lots, drivable=round(sum(e['g'].length for e in edges)/1000)))
    say('city file', size, 'edges', len(edges), 'nodes', len(nodes), 'names', len(names), 'places', len(places))
