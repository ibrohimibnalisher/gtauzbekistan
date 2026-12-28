"""Bridges and underpasses: how high every street lies above the ground.

The map says only which street passes over which (its level). Where a street crosses another on a higher level it has to be HIGH metres up, below
ground level DEEP metres down; from there it falls or rises back to the ground along the streets joined to it, so that ramps, slip roads and the
street beyond the bridge all fit together. Every raised or sunken edge gets `h`, its height every STEP metres.
"""
import math, heapq, collections
import numpy as np, shapely
from shapely.geometry import Point

HIGH, OVER_RAILS, DEEP, STEP, GRADE, BLEND = 6.2, 7.2, -5.6, 10, .042, 75
def ease(h, top):
    """The straight ramp rounded off at its foot and at its top."""
    t = min(1, abs(h)/abs(top)); return top*(3*t*t - 2*t*t*t)
def level(e, s): return next((v for a, b, v in e['lv'] if a - .5 <= s <= b + .5), 0)

class Heights:
    def __init__(self, edges, rails):
        G = [e['g'] for e in edges]; T = shapely.STRtree(G); R = shapely.STRtree(rails) if len(rails) else None
        up, down, self.crossings, self.flat = collections.defaultdict(list), collections.defaultdict(list), [], []
        for i, e in enumerate(edges):
            if not e['lv']: continue
            done = set()
            for k in T.query(e['g'], 'crosses'):
                o = edges[k]
                for p in points(e['g'].intersection(o['g'])):
                    s, t = e['g'].project(p), o['g'].project(p); a, b = level(e, s), level(o, t)
                    if a == b or min(s, e['g'].length - s) < .5 and min(t, o['g'].length - t) < .5: continue
                    flat = o['w']/2 + 2.5
                    if a > b and a > 0: up[i].append((s, HIGH*min(a, 2) if b > 0 or a < 2 else HIGH, flat)); done.add(1)
                    elif a < b and a < 0 and b <= 0: down[i].append((s, DEEP, flat)); done.add(-1)
                    self.crossings.append((p.x, p.y, i, int(k), a, b))
            for a, b in e['tn']:                                        # under a roof all along
                if level(e, (a + b)/2) < 0: down[i].append(((a + b)/2, DEEP, (b - a)/2 + 1)); done.add(-1)
            if R is not None:
                for k in R.query(e['g'], 'crosses'):
                    for p in points(e['g'].intersection(rails[k])):
                        s = e['g'].project(p); a = level(e, s)
                        if a > 0: up[i].append((s, OVER_RAILS, 5)); done.add(1)
                        elif a < 0: down[i].append((s, DEEP, 5)); done.add(-1)
            if not done: self.flat.append(i)                            # a bridge over water, level with the street
        self.raised = {}
        for sources, sign in ((up, 1), (down, -1)):
            pot, at = self.spread(edges, sources)
            for i in {j for n in pot for j in at[n]} | set(sources):
                e = edges[i]; L = e['g'].length; n = max(1, math.ceil(L/STEP)); own = sources.get(i, [])
                h = []
                for k in range(n + 1):
                    s = L*k/n; v = max([pot.get(e['a'], 0) - GRADE*s, pot.get(e['b'], 0) - GRADE*(L - s), 0] + [abs(H) - GRADE*max(0, abs(s - c) - f) for c, H, f in own])
                    top = HIGH if sign > 0 else DEEP; h.append(ease(v, top) if v <= abs(top) else top + (v - abs(top))*sign)
                if max(map(abs, h)) > .12 and (i not in self.raised or max(map(abs, h)) > max(map(abs, self.raised[i]))): self.raised[i] = h
        self.settle(edges)
        for i, h in self.raised.items(): edges[i]['h'] = h
    def settle(self, edges):
        """Streets that meet at a junction at different heights, such as the foot of a bridge just before an underpass, are brought together
        over the last stretch of each. Where a driveway is too short for that it is left as it is: the game puts a wall across its end."""
        at = collections.defaultdict(list)
        for i, e in enumerate(edges):
            h = self.raised.get(i, [0, 0]); at[e['a']].append((i, 0, h[0])); at[e['b']].append((i, -1, h[-1]))
        for l in at.values():
            if max(v for _, _, v in l) - min(v for _, _, v in l) <= .4: continue
            main = [v for i, _, v in l if edges[i]['c'] != 'service'] or [v for _, _, v in l]; to = main[0] if max(main) - min(main) <= .4 else 0
            for i, end, v in l:
                if i not in self.raised or abs(v - to) < .05: continue
                L = edges[i]['g'].length; reach = min(BLEND, L); h = self.raised[i]; n = len(h) - 1
                if abs(v - to)/reach > .07: continue
                for k in range(n + 1): d = L*k/n if end == 0 else L*(1 - k/n); h[k] -= (v - to)*max(0, 1 - d/reach)
    def spread(self, edges, sources):
        at = collections.defaultdict(list)
        for i, e in enumerate(edges): at[e['a']].append(i); at[e['b']].append(i)
        best, heap = {}, []
        for i, l in sources.items():
            e = edges[i]; L = e['g'].length
            for s, H, f in l:
                for n, d in ((e['a'], s), (e['b'], L - s)): heapq.heappush(heap, (-(abs(H) - GRADE*max(0, d - f)), n))
        while heap:
            v, n = heapq.heappop(heap); v = -v
            if v <= .02 or best.get(n, 0) >= v: continue
            best[n] = v
            for i in at[n]:
                e = edges[i]
                if e['c'] == 'service': continue
                heapq.heappush(heap, (-(v - GRADE*e['g'].length), e['b'] if e['a'] == n else e['a']))
        return best, at
def points(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Point']
def height(e, s):
    h = e.get('h')
    if not h: return 0
    q = max(0, min(1, s/e['g'].length))*(len(h) - 1); i = min(len(h) - 2, int(q)); return h[i] + (h[i+1] - h[i])*(q - i)
