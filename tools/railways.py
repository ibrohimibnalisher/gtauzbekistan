"""Railway lines, and the metro where it runs above the ground. Metres; the parts that go into a square's file are in decimetres."""
import math
import numpy as np, shapely, shapely.affinity, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Point

DECK, RAMP, TWIN = 10, 200, 11          # the deck above the ground, the length of a slope down to it, how far apart two tracks of one bridge may lie
YELLOW, TEAL = 1, 2                     # colours: the bridge through Sergeli, and the pillars in Yashnobod; 0 is bare concrete
MISSING = [[(-4976, 11783), (-4874, 11744), (-4683, 11637)]]       # the map has a gap at Qipchok station

def dm(v): return int(round(v*10))
def lines(g): return [l for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and l.length > 2]
def parts(row, flag):
    """What of a line carries a flag, and what does not."""
    on = [tuple(f['between'] or (0, 1)) for f in row['rail_flags'] or [] if flag in f['values']]; on = sorted(on); off, at = [], 0
    for a, b in on:
        if a > at: off.append((at, a))
        at = max(at, b)
    if at < 1: off.append((at, 1))
    cut = lambda s: [shapely.ops.substring(row['g'], a, b, normalized=True) for a, b in s if b - a > 1e-6]
    return cut(on), cut(off)

class Railways:
    def __init__(self, rows, stations, area, streets, widths):
        rail = [r for r in rows if r['subtype'] == 'rail' and r['g'].geom_type == 'LineString' and area.intersects(r['g'])]
        gone = ('is_under_construction', 'is_abandoned'); ground, high = [], [LineString(p) for p in MISSING]
        for r in rail:
            if any(f['values'] and set(f['values']) & set(gone) and not f['between'] for f in r['rail_flags'] or []): continue
            if r['class'] == 'subway':
                on, off = parts(r, 'is_bridge'); high += on; tunnels = shapely.union_all([g.buffer(1) for g in parts(r, 'is_tunnel')[0]]) if parts(r, 'is_tunnel')[0] else None
                ground += [l for g in off for l in lines(g.difference(tunnels) if tunnels is not None else g)]
            else: ground += lines(shapely.union_all(parts(r, 'is_tunnel')[1]))
        merged = lines(shapely.line_merge(MultiLineString([l for l in high if l.length > 1]))); self.high = merged
        self.ground = [l.simplify(.12) for l in ground]; self.gt = STRtree(self.ground)
        # where a line ends beside the end of another, one bridge goes on
        ends = [(k, Point(l.coords[e])) for k, l in enumerate(merged) for e in (0, -1)]; self.decks, self.piers, self.halls = [], [], []
        joined = lambda k, p: any(o != k and p.distance(q) < 14 and not self.twins(merged[k], merged[o]) for o, q in ends)
        tree, piers = STRtree(merged), []
        self.levels = []
        for k, l in enumerate(merged):
            slope = min(RAMP, l.length*.3); low = [not joined(k, Point(l.coords[0])), not joined(k, Point(l.coords[-1]))]
            def level(s, l=l, low=low, slope=slope):
                t = min(1, *([s/slope] if low[0] else [1]), *([(l.length - s)/slope] if low[1] else [1])); return 1 + (DECK - 1)*t*t*(3 - 2*t)
            self.levels.append(level)
        st = STRtree([g.buffer(w/2 + .8) for g, w in zip(streets, widths)])
        for k, l in enumerate(merged):
            tone = self.tone(l); n = max(1, round(l.length/13)); S = sorted({*np.linspace(0, l.length, n + 1).tolist(), *(l.project(Point(c)) for c in l.simplify(.2).coords)}); row = []
            for s in S:
                p, (dx, dz) = l.interpolate(s), self.along(l, s); w = [2.7, 2.7]
                for o in tree.query(p, 'dwithin', TWIN):
                    if o == k: continue
                    q = merged[o].interpolate(merged[o].project(p)); d = p.distance(q)
                    if .5 < d < TWIN: w[0 if (q.x - p.x)*dz - (q.y - p.y)*dx > 0 else 1] = d/2
                row.append((p.x, p.y, self.levels[k](s), *w))
            self.decks.append((tone, row))
            for s in np.arange(9, l.length - 5, 27):
                for shift in (0, 4, -4, 8, -8):
                    p, (dx, dz) = l.interpolate(s + shift), self.along(l, s + shift); wide = 5.4
                    for o in tree.query(p, 'dwithin', TWIN):
                        if o == k: continue
                        q = merged[o].interpolate(merged[o].project(p))
                        if p.distance(q) > .5: wide = 5.4 + p.distance(q); p = Point((p.x + q.x)/2, (p.y + q.y)/2); break
                    if any(math.hypot(p.x - a, p.y - b) < 15 for a, b, *_ in piers): break
                    if len(st.query(p, 'within')): continue
                    h = self.levels[k](s + shift)
                    if h > 4: piers.append((p.x, p.y, math.degrees(math.atan2(dz, dx)), h, wide, tone or (TEAL if p.x > 3900 and p.y < 5800 else 0)))
                    break
        self.piers = piers
        for g in stations:
            near = tree.query(g, 'dwithin', 45)
            if not len(near): continue
            k = min(near, key=lambda k: merged[k].distance(g)); l = merged[k]; s = l.project(g); p, (dx, dz) = l.interpolate(s), self.along(l, s)
            for o in tree.query(p, 'dwithin', 30):
                q = merged[o].interpolate(merged[o].project(p))
                if o != k and p.distance(q) > .5: p = Point((p.x + q.x)/2, (p.y + q.y)/2); break
            if all(math.hypot(p.x - a, p.y - b) > 200 for a, b, *_ in self.halls): 
                room = shapely.affinity.translate(shapely.affinity.rotate(shapely.box(-22, -7.5, 22, 7.5), math.atan2(dz, dx), origin=(0, 0), use_radians=True), p.x, p.y)
                self.halls.append((p.x, p.y, math.degrees(math.atan2(dz, dx)), self.levels[k](s), self.tone(l), int(self.levels[k](s) > 7 and not len(st.query(room, 'intersects')))))
        self.space = shapely.union_all([*[l.buffer(8, quad_segs=2) for l in merged], *[l.buffer(3, quad_segs=1) for l in self.ground]]); shapely.prepare(self.space)
        self.under = shapely.union_all([l.buffer(6.5, quad_segs=2) for l in merged]); shapely.prepare(self.under)
    @staticmethod
    def along(l, s):
        a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); d = a.distance(b) or 1; return (b.x - a.x)/d, (b.y - a.y)/d
    @staticmethod
    def twins(a, b): m = a.interpolate(.5, normalized=True); return b.distance(m) < 14 or a.distance(b.interpolate(.5, normalized=True)) < 14
    @staticmethod
    def tone(l): x, z = l.interpolate(.5, normalized=True).coords[0]; return YELLOW if x < -4700 and z > 6000 else 0
    def square(self, T, road):
        """What of all this lies in one square: tracks on the ground, stretches of deck, pillars and station roofs."""
        x0, z0, x1, z1 = T.bounds; holds = lambda x, z: x0 <= x < x1 and z0 <= z < z1; out = {}
        own = [l for k in self.gt.query(T, 'intersects') for l in lines(self.ground[k].intersection(T))]
        tracks = [(kind, [dm(v) for p in q.coords for v in p]) for l in own for kind, g in ((0, l.difference(road)), (1, l.intersection(road))) for q in lines(g)]       # across a street the rails lie in the asphalt
        if tracks: out['tracks'] = [[kind, *(v - t[i - 2] if i > 1 else v for i, v in enumerate(t))] for kind, t in tracks]
        decks = [[tone, *(dm(v) for p in (a, b) for v in p)] for tone, row in self.decks for a, b in zip(row[:-1], row[1:]) if holds((a[0] + b[0])/2, (a[1] + b[1])/2)]
        if decks: out['decks'] = decks
        piers = [[dm(x), dm(z), round(a), dm(h), dm(w), t] for x, z, a, h, w, t in self.piers if holds(x, z)]
        if piers: out['piers'] = piers
        halls = [[dm(x), dm(z), round(a, 1), dm(h), t, r] for x, z, a, h, t, r in self.halls if holds(x, z)]
        if halls: out['halls'] = halls
        return out
