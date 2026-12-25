"""Bake the raw Overture/OSM extract into the compact file the game loads.

usage: python3 tools/bake-map.py <raw dir> <out.json>
World axes: x = east, z = south, metres, origin = centre of Amir Temur square.
Coordinates are written as integer decimetres.
"""
import sys, json, math, random, collections
import pyarrow.parquet as pq, shapely
from shapely import affinity
from shapely.geometry import Point, Polygon, LineString, MultiPolygon, box
from shapely.ops import unary_union, substring, linemerge
from shapely.strtree import STRtree

RAW, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
LON0, LAT0 = 69.2797, 41.3111
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111133
HALF = 1400
AREA = box(-HALF, -HALF, HALF, HALF)
VIEW = box(-HALF - 150, -HALF - 150, HALF + 150, HALF + 150)
random.seed(7)

def load(n):
    rows = pq.read_table(RAW + n + '.parquet').to_pylist()
    for r in rows:
        g = shapely.from_wkb(r['geometry'])
        r['g'] = shapely.transform(g, lambda a: [[(x - LON0) * KX, -(y - LAT0) * KY] for x, y in a])
    return rows

def name(r):
    n = r.get('names')
    if not n: return None
    c = dict(n['common'] or [])
    return c.get('uz') or n['primary'], c.get('ru') or n['primary'], c.get('en') or n['primary']

def dm(v): return int(round(v * 10))
def flat(cs): return [dm(v) for p in cs for v in p[:2]]
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def tri(g):
    """Triangulate; returns {v:[x,z..], i:[..]} with shared vertices."""
    vs, idx, out = {}, [], []
    for p in polys(g):
        if p.area < 0.5: continue
        for t in shapely.constrained_delaunay_triangles(p).geoms:
            c = list(t.exterior.coords)[:3]
            a = (c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[1][1]-c[0][1])*(c[2][0]-c[0][0])
            if a > 0: c.reverse()          # up-facing in x/z with y up
            k = []
            for q in c:
                key = (dm(q[0]), dm(q[1]))
                if key not in vs: vs[key] = len(vs); out.extend(key)
                k.append(vs[key])
            if len(set(k)) == 3: idx += k
    return {'v': out, 'i': idx}

# ---------------------------------------------------------------- roads
seg = [s for s in load('segment') if s['subtype'] == 'road']
con = {c['id']: c['g'] for c in load('connector')}
LANES = {'trunk': (4, 6), 'primary': (4, 6), 'secondary': (3, 4), 'tertiary': (2, 2),
         'unclassified': (1, 2), 'residential': (1, 2), 'living_street': (1, 2), 'service': (1, 1)}
LW = {'trunk': 3.5, 'primary': 3.5, 'secondary': 3.4, 'tertiary': 3.4, 'unclassified': 3.3,
      'residential': 3.2, 'living_street': 2.8, 'service': 4.2}
DRIVE = set(LANES)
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
for s in seg:
    c = s['class']
    if c not in DRIVE or has_flag(s, 'is_tunnel') or has_flag(s, 'is_indoor'): continue
    ow, L = oneway(s), s['g']
    lk = has_flag(s, 'is_link')
    n = LANES[c][0 if ow else 1]
    if lk: n = 2 if c in ('trunk', 'primary') and ow else (1 if ow else 2)
    w = n * LW[c] + (0.6 if c != 'service' else 0)
    sp = next((x['max_speed']['value'] for x in s['speed_limits'] or [] if x['max_speed']), None)
    sp = sp or {'service': 20, 'living_street': 20, 'residential': 30}.get(c, 60)
    nm = name(s)
    if nm and nm not in name_id: name_id[nm] = len(names); names.append(nm)
    cs = sorted(s['connectors'], key=lambda q: q['at'])
    for a, b in zip(cs, cs[1:]):
        if b['at'] - a['at'] < 1e-6: continue
        g = substring(L, a['at'], b['at'], normalized=True).simplify(0.25)
        if g.geom_type != 'LineString' or g.length < 0.5 or not g.intersects(AREA): continue
        A, B = nid(a['connector_id'], Point(g.coords[0])), nid(b['connector_id'], Point(g.coords[-1]))
        if ow < 0: g = LineString(list(g.coords)[::-1]); A, B = B, A
        edges.append(dict(a=A, b=B, c=c, g=g, ow=int(ow != 0), n=n, w=w, sp=int(sp), nm=name_id.get(nm, -1), lk=lk, sid=s['id']))
MAIN = {'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street'}
print('edges', len(edges), 'nodes', len(nodes))

# Keep opposing carriageways from swallowing the median between them.
big = [e for e in edges if e['c'] in ('trunk', 'primary', 'secondary') and e['ow'] and e['g'].length > 12]
T = STRtree([e['g'] for e in big])
for e in big:
    m = e['g'].interpolate(.5, normalized=True)
    d0 = (e['g'].coords[-1][0]-e['g'].coords[0][0], e['g'].coords[-1][1]-e['g'].coords[0][1])
    for j in T.query(m.buffer(26)):
        o = big[j]
        if o is e or o['a'] in (e['a'], e['b']) or o['b'] in (e['a'], e['b']): continue
        d1 = (o['g'].coords[-1][0]-o['g'].coords[0][0], o['g'].coords[-1][1]-o['g'].coords[0][1])
        cosv = (d0[0]*d1[0]+d0[1]*d1[1])/(math.hypot(*d0)*math.hypot(*d1)+1e-9)
        if abs(cosv) > .93:
            gap = o['g'].distance(m) - 1.2
            while e['n'] > 1 and gap < e['w'] and gap > 3: e['n'] -= 1; e['w'] = e['n']*LW[e['c']]+.6

blds = load('building')
def solid(b): return not b['is_underground'] and (b['class'] != 'roof') and b['g'].geom_type in ('Polygon', 'MultiPolygon')
bfoot = [b['g'].buffer(0) for b in blds if solid(b) and b['g'].intersects(VIEW)]
BT = STRtree(bfoot)
for e in edges:                                   # narrow lanes squeezed between houses
    near = BT.query(e['g'].buffer(e['w']/2))
    if len(near):
        d = min(bfoot[j].distance(e['g']) for j in near)
        if d < e['w']/2 - .2:
            e['w'] = max(3.2 if e['c'] in ('service', 'living_street') else 5.5, 2*d)
            while e['n'] > 1 and e['n']*2.7 > e['w']: e['n'] -= 1

def buf(e, extra=0): return e['g'].buffer(e['w']/2 + extra, cap_style='round', quad_segs=5)
main = unary_union([buf(e) for e in edges if e['c'] in MAIN])
main = main.buffer(3, quad_segs=5).buffer(-6, quad_segs=5).buffer(3, quad_segs=5).union(main)   # round the kerb corners
serv = unary_union([buf(e) for e in edges if e['c'] == 'service'])
bunion = unary_union(bfoot)
road = main.union(serv).simplify(.06).intersection(VIEW)
road = unary_union([p for p in polys(road) if p.area > 30])
# drop slivers of pavement trapped inside junctions
road = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 14]) for p in polys(road)])
walkw = {'trunk': 5, 'primary': 5, 'secondary': 4, 'tertiary': 3.2}
walk = unary_union([buf(e, walkw.get(e['c'], 2)) for e in edges if e['c'] in MAIN])

# ---------------------------------------------------------------- ground cover
lu, land, water, infra = load('land_use'), load('land'), load('water'), load('infrastructure')
def U(rows, f): return unary_union([r['g'].buffer(0) for r in rows if r['g'].geom_type in ('Polygon', 'MultiPolygon') and f(r)])
WET = {'canal': 7, 'river': 9, 'stream': 3, 'ditch': 1.6, 'drain': 1.6}
wat = U(water, lambda r: r['class'] != 'swimming_pool')
wat = wat.union(unary_union([r['g'].buffer(WET.get(r['class'], 2)/2, cap_style='flat') for r in water if r['g'].geom_type.endswith('LineString') and (r['level'] or 0) >= 0]))
fount = [r['g'] for r in infra if r['class'] == 'fountain']
wat = wat.union(unary_union([g.buffer(0) for g in fount if g.geom_type in ('Polygon', 'MultiPolygon')] or [Point(0, 0).buffer(.01)]))
paved = U(lu, lambda r: r['class'] in ('pedestrian', 'plaza'))
foot = unary_union([s['g'].buffer({'pedestrian': 3.5, 'steps': 1.3}.get(s['class'], 1.25), cap_style='round', quad_segs=3)
                    for s in seg if s['class'] in ('footway', 'pedestrian', 'path', 'steps', 'cycleway') and not has_flag(s, 'is_tunnel')])
park = U(lu, lambda r: r['class'] in ('park', 'grass', 'garden', 'flowerbed', 'recreation_ground')).union(U(land, lambda r: r['subtype'] in ('forest', 'grass', 'shrub')))
pitch = U(lu, lambda r: r['class'] in ('pitch', 'track', 'playground', 'stadium'))
wat = wat.difference(road).difference(bunion).intersection(VIEW)
walk = walk.union(paved).union(foot).difference(road).difference(wat).intersection(VIEW).simplify(.08)
walk = unary_union([p for p in polys(walk) if p.area > 3])
pitch = pitch.difference(road).difference(walk).difference(wat).intersection(VIEW)
park = park.difference(road).difference(walk).difference(wat).difference(pitch).intersection(VIEW).simplify(.1)
yard = VIEW.difference(road).difference(walk).difference(wat).difference(park).difference(pitch).simplify(.1)

def segmentize(g): return g.segmentize(24)
ground = {k: tri(segmentize(v)) for k, v in dict(road=road, walk=walk, park=park, yard=yard, water=wat, pitch=pitch).items()}
for k, v in ground.items(): print(k, len(v['v'])//2, len(v['i'])//3)
kerb = []
for p in polys(road):
    for ring in [p.exterior, *p.interiors]:
        for ls in [LineString(ring.coords).intersection(VIEW.buffer(-1))]:
            for l in getattr(ls, 'geoms', [ls]):
                if l.geom_type == 'LineString' and l.length > 1:
                    # material on the raised side always lies outside the road polygon
                    kerb.append((l, ring.is_ccw == (ring is p.exterior)))
kerbs = [[int(f)] + flat(l.coords) for l, f in kerb]

# ---------------------------------------------------------------- signals, crossings
E_T = STRtree([e['g'] for e in edges])
def near_edges(p, r, classes=MAIN):
    return [(edges[j]['g'].distance(p), j) for j in E_T.query(p.buffer(r)) if edges[j]['c'] in classes and edges[j]['g'].distance(p) <= r]
raw = [r['g'] for r in infra if r['class'] == 'traffic_signals' and r['g'].geom_type == 'Point' and AREA.contains(r['g'])]
sig = {}
for p in raw:
    for d, j in near_edges(p, 1.5):
        e = edges[j]; s = e['g'].project(p); ln = e['g'].length
        if s > .5 and (e['ow'] or s > ln/2): sig[(j, 0)] = max(sig.get((j, 0), 0), s)
        if not e['ow'] and s < ln - .5 and s <= ln/2: sig[(j, 1)] = max(sig.get((j, 1), 0), ln - s)
def head(j, dr, s):
    g = edges[j]['g']; ln = g.length
    a, b = (g.interpolate(max(0, s-8)), g.interpolate(s)) if dr == 0 else (g.interpolate(min(ln, ln-s+8)), g.interpolate(ln-s))
    return math.atan2(b.y-a.y, b.x-a.x), b
S = []
for (j, dr), s in sig.items():
    h, p = head(j, dr, s); S.append(dict(e=j, d=dr, s=s, h=h, p=p))
grp = list(range(len(S)))
def find(i):
    while grp[i] != i: i = grp[i]
    return i
for i in range(len(S)):
    for k in range(i):
        if S[i]['p'].distance(S[k]['p']) < 48: grp[find(i)] = find(k)
G = collections.defaultdict(list)
for i in range(len(S)): G[find(i)].append(S[i])
signals = []
for gi, (_, m) in enumerate(G.items()):
    ref = m[0]['h']
    for q in m:
        phase = 0 if abs(math.cos(q['h']-ref)) > .7 else 1
        signals.append([q['e'], q['d'], dm(q['s']), gi, phase])
print('signals', len(signals), 'groups', len(G))
crossings = []
for r in infra:
    if r['class'] != 'crossing' or r['g'].geom_type != 'Point' or not AREA.contains(r['g']): continue
    ne = near_edges(r['g'], 1.5)
    if not ne: continue
    e = edges[min(ne)[1]]; s = e['g'].project(r['g'])
    if e['w'] < 6 or not 1 < s < e['g'].length-1 and e['g'].length > 6: continue
    a, b = e['g'].interpolate(max(0, s-2)), e['g'].interpolate(min(e['g'].length, s+2))
    crossings.append([dm(r['g'].x), dm(r['g'].y), int(math.degrees(math.atan2(b.y-a.y, b.x-a.x))), dm(e['w'])])

# ---------------------------------------------------------------- trees, lamps, street furniture
free = walk.union(park).union(yard)
nogo = shapely.prepared.prep(unary_union([road.buffer(.5), bunion.buffer(1.2), wat, foot]))
shapely.prepare(road)
trees = []
def add_tree(p, k=0, chk=True):
    if AREA.buffer(100).contains(p) and not (chk and nogo.contains(p)): trees.append((p.x, p.y, k))
for r in land:
    if r['class'] == 'tree' and r['g'].geom_type == 'Point': add_tree(r['g'], chk=False) if not road.contains(r['g']) else None
    if r['class'] == 'tree_row' and r['g'].geom_type == 'LineString':
        for i in range(int(r['g'].length//8)+1): add_tree(r['g'].interpolate(i*8+random.uniform(-1, 1)))
    if r['subtype'] == 'forest' and r['g'].geom_type in ('Polygon', 'MultiPolygon'):
        x0, y0, x1, y1 = r['g'].bounds; pg = shapely.prepared.prep(r['g'])
        for _ in range(int(r['g'].area/95)):
            p = Point(random.uniform(x0, x1), random.uniform(y0, y1))
            if pg.contains(p): add_tree(p)
for q in polys(U(lu, lambda r: r['class'] == 'park')):
    x0, y0, x1, y1 = q.bounds; pg = shapely.prepared.prep(q)
    for _ in range(int((x1-x0)*(y1-y0)/170)):
        p = Point(random.uniform(x0, x1), random.uniform(y0, y1))
        if pg.contains(p): add_tree(p)
lamps, plane = [], []
for e in edges:                                   # lamps and plane trees along the streets
    if e['c'] not in ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified') or e['g'].length < 14: continue
    big_ = e['c'] in ('trunk', 'primary', 'secondary'); step = 30 if big_ else 34
    sides = (1,) if not big_ or (e['ow'] and e['w'] < 9.5) else (1, -1)
    ln = e['g'].length
    for sd in sides:
        off = e['w']/2 + .8
        s = step/2 if ln > step else ln/2
        while s < ln:
            a, b = e['g'].interpolate(max(0, s-1)), e['g'].interpolate(min(ln, s+1)); h = math.atan2(b.y-a.y, b.x-a.x)
            nx, ny = -math.sin(h)*sd, math.cos(h)*sd              # right-hand side for z-south axes
            m = e['g'].interpolate(s); p = Point(m.x+nx*off, m.y+ny*off)
            if AREA.contains(p) and road.distance(p) > .35 and all(p.distance(Point(l[0], l[1])) > 17 for l in lamps[-400:]): lamps.append((p.x, p.y, math.atan2(-ny, -nx), int(big_)))
            s += step
    if not e['lk']:
        for sd in (1, -1) if not e['ow'] else (1,):
            s = 5
            while s < ln:
                a, b = e['g'].interpolate(max(0, s-1)), e['g'].interpolate(min(ln, s+1)); h = math.atan2(b.y-a.y, b.x-a.x)
                m = e['g'].interpolate(s); o = e['w']/2 + (2.6 if big_ else 1.6)
                plane.append(Point(m.x-math.sin(h)*sd*o, m.y+math.cos(h)*sd*o)); s += random.uniform(8, 12)
park_l = []                                       # lamps along the park paths
for pg in polys(park):
    if pg.area < 250: continue
    inner = pg.buffer(-.5)
    for ip in polys(inner):
        s = 6; ring = ip.exterior
        while s < ring.length:
            p = ring.interpolate(s); s += 7
            if not AREA.contains(p) or road.distance(p) < 6 or walk.distance(p) > .8 or any(abs(p.x-l[0]) < 27 and abs(p.y-l[1]) < 27 and math.hypot(p.x-l[0], p.y-l[1]) < 27 for l in lamps + park_l): continue
            q = walk.boundary.interpolate(walk.boundary.project(p)); park_l.append((p.x, p.y, math.atan2(q.y-p.y, q.x-p.x), 0))
lamps += park_l
for p in plane:
    if road.distance(p) > 1 and random.random() < .8: add_tree(p, 1)
cell, keep = set(), []
lamp_t = STRtree([Point(l[0], l[1]) for l in lamps])
for t in trees:                                   # thin out overlaps
    k = (round(t[0]/3.6), round(t[1]/3.6))
    if k in cell or len(lamp_t.query(Point(t[0], t[1]).buffer(2.2))): continue
    cell.add(k); keep.append([dm(t[0]), dm(t[1]), t[2]])
trees = keep
print('trees', len(trees), 'lamps', len(lamps))
furn = collections.defaultdict(list)
for r in infra:
    if r['class'] in ('bench', 'bus_stop', 'waste_basket') and r['g'].geom_type == 'Point' and AREA.contains(r['g']) and not road.contains(r['g']):
        n = near_edges(r['g'], 40); h = 0
        if n:
            q = edges[min(n)[1]]['g']; c = q.interpolate(q.project(r['g'])); h = math.atan2(c.y-r['g'].y, c.x-r['g'].x)
        furn[r['class']].append([dm(r['g'].x), dm(r['g'].y), int(math.degrees(h))])
fountains = [[dm(g.centroid.x), dm(g.centroid.y), dm(math.sqrt(max(g.area, 3)/math.pi))] for g in fount if AREA.contains(g.centroid) and not road.contains(g.centroid)]
fences = [flat(r['g'].simplify(.2).coords) + [0 if r['class'] == 'fence' else 1 if r['class'] == 'wall' else 2]
          for r in infra if r['class'] in ('fence', 'wall', 'hedge') and r['g'].geom_type == 'LineString' and r['g'].intersects(AREA) and not r['g'].crosses(main)]

# ---------------------------------------------------------------- buildings
LAND = {'Temuriylar Tarixi Davlat Muzeyi': 'timurid', "O'zbekiston mehmonxonasi": 'hotel', 'Temuriylar tarixi davlat muzeyi': 'timurid', 'Oʻzbekiston xalqaro anjumanlar saroyi': 'forum',
        'Ташкентские куранты': 'chimes'}
parts = collections.defaultdict(list)
for p in load('building_part'): parts[p['building_id']].append(p)
B, special = [], {}
def style(cls, a, fl, h):
    if cls in ('house', 'detached') or (a < 260 and fl <= 2): return 0          # mahalla house
    if cls in ('apartments', 'residential') and fl >= 7: return 2                # panel tower
    if cls in ('apartments', 'residential') or (cls is None and 3 <= fl <= 5 and a < 1500): return 1     # brick/panel mid-rise
    if h > 28: return 4                                                          # glass
    if cls in ('commercial', 'retail', 'office'): return 3 if a < 1800 or fl < 4 else 4
    return 5                                                                     # stone public building
def emit(g, h, mh, st, nm, rs, key):
    for p in polys(g.buffer(0)):
        p = p.simplify(.15)
        if p.area < 6: continue
        rings = [flat(list(shapely.geometry.polygon.orient(p).exterior.coords)[:-1])] + [flat(list(i.coords)[:-1]) for i in shapely.geometry.polygon.orient(p).interiors if Polygon(i).area > 8]
        B.append([dm(h), dm(mh), st, rs, nm, key % 9973, rings])
bn = []
for i, b in enumerate(blds):
    g = b['g']
    if not solid(b) or not VIEW.contains(g.centroid): continue
    nm = name(b); a = g.area; cls = b['class']
    if nm and nm[0] in LAND or nm and nm[1] in LAND:
        k = LAND.get(nm[0]) or LAND[nm[1]]; c = g.minimum_rotated_rectangle
        special[k] = dict(ring=flat(list(c.exterior.coords)[:-1]), foot=flat(list(polys(g)[0].exterior.coords)[:-1]), h=b['height']); continue
    rnd = random.random(); fl = b['num_floors']
    if fl is None and b['height']: fl = max(1, round(b['height']/3.3))
    if fl is None:
        fl = 1 if a < 170 else (1 if rnd < .6 else 2) if a < 340 else (4 if rnd < .55 else 3) if a < 1300 else (4 if rnd < .4 else 3 if rnd < .7 else 2)
        if cls in ('garages', 'service', 'shelter'): fl = 1
        if a/(g.length+1) < 2.4: fl = min(fl, 2)
    h = b['height'] or fl*3.25 + (1.0 if fl > 2 else .5)
    st = style(cls, a, fl, h)
    rs = 1 if (b['roof_shape'] in ('hipped', 'gabled', 'mansard') or st == 0 and rnd < .75) else 0
    key = int(abs(g.centroid.x*31+g.centroid.y*17))
    ps = parts.get(b['id'])
    if ps:
        for p in ps:
            ph = p['height'] or (p['num_floors'] or fl)*3.25+.6
            if p['g'].geom_type in ('Polygon', 'MultiPolygon') and not p['is_underground']: emit(p['g'], ph, p['min_height'] or 0, st, -1, 0, key)
        if unary_union([p['g'].buffer(0) for p in ps if p['g'].geom_type != 'Point']).area < a*.7: emit(g, h, 0, st, -1, rs, key)
    else: emit(g, h, 0, st, -1, rs, key)
print('buildings', len(B), 'special', {k: (v['h'], len(v['foot'])//2) for k, v in special.items()})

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

# ---------------------------------------------------------------- tidy street names: one trilingual entry per street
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
names = tidy(names)

C = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service']
out = dict(version=1, half=HALF, source='© OpenStreetMap contributors (ODbL), via Overture Maps 2026-12-16', names=names,
    nodes=flat(nodes), edges=[[e['a'], e['b'], C.index(e['c']), e['ow'], e['n'], dm(e['w']), e['sp'], e['nm'], int(e['lk']), flat(e['g'].coords)] for e in edges],
    ground=ground, kerbs=kerbs, signals=signals, crossings=crossings, trees=[v for t in trees for v in t],
    lamps=[v for l in lamps for v in (dm(l[0]), dm(l[1]), int(math.degrees(l[2])), l[3])], furniture=furn, fountains=fountains, fences=fences,
    buildings=B, special=special, places=places)
s = json.dumps(out, separators=(',', ':'), ensure_ascii=False, default=int)
open(OUT, 'w').write(s); print('MB', len(s)/1e6)
