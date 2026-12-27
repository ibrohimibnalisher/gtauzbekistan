"""python3 tools/bake-venues.py <raw dir> <map dir>: puts the real shops, cafés and other public places of the city on the fronts of
its houses and adds them to city.js. Run it after bake-city.py. Names are written out in our own lettering; no logos are taken."""
import base64, collections, json, math, os, re, sys, time, unicodedata, zlib
import numpy as np, pandas as pd, shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
RAW, OUT = sys.argv[1:3]; T0 = time.time()
def say(*a): print(f'{time.time()-T0:6.0f}s', *a, flush=True)
LON0, LAT0 = 69.2797, 41.3111; KX, KY = 111320 * math.cos(math.radians(LAT0)), 111133
def read(name): s = open(f'{OUT}/{name}.js', encoding='utf8').read(); return json.loads(zlib.decompress(base64.b64decode(s.split('"')[3]), -15))
def undo(a, step=2): b = list(a); [b.__setitem__(i, b[i] + b[i - step]) for i in range(step, len(b))]; return b

# ── which places, and what they are ──
KINDS = ['market', 'food', 'cafe', 'pharmacy', 'clothes', 'tech', 'goods', 'beauty', 'bank', 'hotel', 'gym', 'clinic', 'school', 'culture', 'mall']
OF = {k: v for v, ks in {
    'market': 'food_and_beverage_store convenience_store warehouse_club_store grocery_store supermarket',
    'food': 'restaurant casual_eatery fast_food_restaurant food_service bar lounge food_and_drink pizzaria pizza_restaurant',
    'cafe': 'cafe coffee_shop bakery dessert_shop ice_cream_shop tea_house', 'pharmacy': 'pharmacy_and_drug_store pharmacy',
    'clothes': 'fashion_and_apparel_store shoe_store jewelry_store sporting_goods_store', 'tech': 'electronics_store technical_service',
    'goods': 'hardware_home_and_garden_store shopping flowers_and_gifts_store books_music_and_video_store toys_and_games_store arts_crafts_and_hobby_store specialty_store vehicle_parts_store office_supply_store pet_store printing_service',
    'beauty': 'personal_or_beauty_service personal_care_and_beauty_store wellness_service', 'bank': 'bank_or_credit_union', 'hotel': 'hotel lodging', 'gym': 'gym sport_or_fitness_facility swimming_pool',
    'clinic': 'hospital dental_clinic diagnostics_imaging_or_lab_service outpatient_care_facility health_care', 'school': 'place_of_learning college_university specialty_school preschool tutoring_service elementary_school middle_school high_school library',
    'culture': 'museum theatre_venue movie_theater art_gallery', 'mall': 'shopping_mall'}.items() for k in ks.split()}
# Chains go by one name on the sign, however the source spells the branch.
CHAINS = [(re.compile(p, re.I), sign, kind) for p, sign, kind in [
    (r'\bkorzinka', 'Korzinka', 'market'), (r'\bfeed ?up', 'Feed Up', 'food'), (r'\bevos\b', 'EVOS', 'food'), (r'\bhavas\b', 'Havas', 'market'), (r'\bmakro\b', 'Makro', 'market'), (r'baraka market', 'Baraka Market', 'market'),
    (r'\bkfc\b', 'KFC', 'food'), (r'wendy.?s', "Wendy's", 'food'), (r'papa john', "Papa John's", 'food'), (r'\bdodo\b|\bдодо\b', 'Dodo Pizza', 'food'), (r'chopar', 'Chopar Pizza', 'food'), (r'bellissimo pizza', 'Bellissimo Pizza', 'food'),
    (r'oqtepa lavash', 'Oqtepa Lavash', 'food'), (r'les ailes', 'Les Ailes', 'food'), (r'max ?way', 'MaxWay', 'food'), (r'yaponamama', 'Yaponamama', 'food'), (r'sariq bola', 'Sariq Bola', 'food'), (r'^safia\b(?!.*(home|tex))', 'Safia', 'cafe'), (r'b&b coffee', 'B&B Coffee House', 'cafe'),
    (r'black bear', 'Black Bear Kofi', 'cafe'), (r'baskin', 'Baskin Robbins', 'cafe'), (r'аптек.*999', 'Dorixona 999', 'pharmacy'), (r'аптек.*\+?03\b', 'Dorixona 03', 'pharmacy'), (r'аптек таблетка', 'Tabletka', 'pharmacy'), (r'texnomart', 'Texnomart', 'tech'), (r'mediapark', 'Mediapark', 'tech')]]
NOT = re.compile(r'shtab|штаб|\bhr\b|korzinka_|savat|delivery|доставк|office\b|офис|склад|warehouse|vakans|kohnur|\.com\b', re.I)
# Pages of a whole city or trade, addresses and firms, which hang no sign.
GENERIC = re.compile(r'(г\.? ?)?(ташкент|toshkent|tashkent)( city| shahri| hotels| uzbekistan)?|(ресторан|кафе|отель|гостиница|рестораны|restaurant|cafe|hotel)s?( (в|in) \w+)?|.*(\bул\.|улиц|\bдом ?\d|studio.?estate|\bestate\b|development|\bgroup$).*', re.I)
def clean(s):
    s = unicodedata.normalize('NFKC', s); s = ''.join(c for c in s if unicodedata.category(c)[0] in 'LNPZS' and unicodedata.category(c) not in ('So', 'Sk', 'Cf')); s = re.split(r'\s*[|•/(,]\s*|\s+[-–—]\s+|:\s', s.strip())[0]
    s = re.sub(r'\s+', ' ', s).strip(' .-"«»\'“”'); return s[:1].upper() + s[1:]
d = pd.read_parquet(f'{RAW}/place.parquet'); rows = []
for n, b, k, c, g, o in zip(d.names, d.brand, d.basic_category, d.confidence, d.geometry, d.operating_status):
    if o == 'permanently_closed' or not n: continue
    full = n['primary']; brand = ((b or {}).get('names') or {}).get('primary') or ''; p = shapely.from_wkb(g); x, z = (p.x - LON0) * KX, -(p.y - LAT0) * KY; kind = OF.get(k)
    chain = next(((s, q) for r, s, q in CHAINS if r.search(full) or r.search(brand)), None)
    if chain:
        if NOT.search(full) or (kind and kind not in ('market', 'food', 'cafe', 'pharmacy', 'tech', 'mall', 'goods')): continue
        rows.append((3 + c, chain[0], chain[1], x, z, clean(full))); continue
    if not kind or c < .5 or '_' in full or '@' in full: continue
    s = clean(full)
    s = re.sub(r'["«»“”]', '', s) if len(re.findall(r'["«»“”]', s)) != 2 else s
    if GENERIC.fullmatch(s): continue
    if not 3 <= len(s) <= 30 or not re.search(r'[^\W\d]{3}', s) or not re.fullmatch(r"[\w\s&'’ʻʼ`+.\-!№\"«»]+", s) or re.search(r'[^\u0000-\u04ff\u2019\u02bb\u02bc№]', s): continue
    rows.append((c + (1 if kind in ('mall', 'market') else 0), s, kind, x, z, s))
rows.sort(key=lambda r: (-r[0], r[1], r[3])); near = collections.defaultdict(list); keep = []
for r in rows:
    q = near[r[1].lower()]
    if all(math.hypot(r[3] - a, r[4] - b) > 130 for a, b in q): q.append((r[3], r[4])); keep.append(r)
say('places', len(d), 'of use', len(rows), 'single', len(keep), collections.Counter(r[2] for r in keep))

# ── the houses and streets around them ──
city = read('city'); TILE = city['tile']; tiles = {(city['tiles'][i], city['tiles'][i + 1]) for i in range(0, len(city['tiles']), 2)}; houses, top = [], []
want = {(int((x + a) // TILE), int((z + b) // TILE)) for _, _, _, x, z, _ in keep for a in (-60, 60) for b in (-60, 60)} & tiles
for i, j in sorted(want):
    for h, mh, st, pitched, nm, key, rings in read(f'{i}_{j}')['buildings']:
        if mh >= 25: continue
        r = np.array(undo(rings[0]), float).reshape(-1, 2) / 10
        if len(r) > 2: houses.append(Polygon(r)); top.append(h / 10)
houses = np.array(houses); H = STRtree(houses); say('houses', len(houses))
lines, extra = [], []
for e in city['edges']:
    if (e[2] < 7 or e[5] > 40) and len(e[9]) >= 4: lines.append(LineString(np.array(undo(e[9]), float).reshape(-1, 2) / 10)); extra.append(e[5] / 20 + (14 if e[2] == 7 else 0))
S = STRtree(lines); extra = np.array(extra)
def street(p, r=70):
    q = S.query(p.buffer(r)); return min((shapely.distance([lines[i] for i in q], p) + extra[q]).min(), 90) if len(q) else 90
lots = [(l['x'], l['z']) for l in city['lots']]

# ── a stretch of wall for each ──
WIDE = {'market': 13, 'mall': 18, 'food': 9, 'cafe': 7.5, 'hotel': 9, 'culture': 9, 'school': 8, 'clinic': 8}; taken = collections.defaultdict(list); fronts = {}; out, lost, bare = [], collections.Counter(), 0
def sides(i):
    """Walls of a house one can walk up to: start, direction, length and how far the street is."""
    if i in fronts: return fronts[i]
    g = shapely.make_valid(houses[i]); r = np.array(houses[i].exterior.coords); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r[:-1], r[1:])); s = 1 if area > 0 else -1; res = []
    for a, b in zip(r[:-1], r[1:]):
        L = math.hypot(*(b - a))
        if L < 4.6: continue
        u = (b - a) / L; n = np.array([u[1], -u[0]]) * s; m = (a + b) / 2
        if len(H.query(Point(*(m + n * 2.2)), 'intersects')): continue
        res.append((a, u, n, L, street(Point(*(m + n * 1)))))
    fronts[i] = res; return res
for score, sign, kind, x, z, label in keep:
    p = Point(x, z); near = H.query(p.buffer(45)); best = None
    for i in near:
        if top[i] < 2.7: continue
        gap = houses[i].distance(p)
        if gap > 45: continue
        for k, (a, u, n, L, far) in enumerate(sides(i)):
            t = float(np.dot(np.array([x, z]) - a, u)); off = max(0, -t, t - L); cost = gap * 2.2 + far * .9 + off * .35 + (12 if kind in ('market', 'mall') and houses[i].area < 220 else 0) + (6 if L < 6 else 0)
            w = min(WIDE.get(kind, 6.2), L - .5, 12 if top[i] < 4 else 99); used = taken[i, k]
            if w < 4: continue
            lo, hi = w / 2 + .2, L - w / 2 - .2; spots = [min(hi, max(lo, t))] + [v for c, q in used for v in (c - (q + w) / 2 - .3, c + (q + w) / 2 + .3) if lo <= v <= hi]
            free = [v for v in spots if all(abs(v - c) >= (q + w) / 2 + .25 for c, q in used)]
            if not free: continue
            v = min(free, key=lambda v: abs(v - t)); cost += abs(v - min(hi, max(lo, t))) * .3
            if best is None or cost < best[0]: best = (cost, i, k, v, w, a + u * v, n)
    if not best or best[0] > 150: lost[kind] += 1; bare += score > 3; continue
    _, i, k, v, w, q, n = best
    if any(math.hypot(q[0] - a, q[1] - b) < 13 for a, b in lots): lost[kind] += 1; continue
    taken[i, k].append((v, w)); rec = [sign, KINDS.index(kind), round(q[0] * 10), round(q[1] * 10), round(math.degrees(math.atan2(n[1], n[0])) * 10), round(w * 10), round(top[i] * 10)]
    if label.lower() != sign.lower(): rec.append(label)
    out.append(rec)
say('on walls', len(out), 'no wall', dict(lost), 'of chains', bare); say(collections.Counter(KINDS[r[1]] for r in out)); say({s: sum(r[0] == s for r in out) for s in sorted({c[1] for c in CHAINS})})
# ── no yard wall of a mahalla may stand before a door ──
def pack(name, data): raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(); z = zlib.compressobj(9, zlib.DEFLATED, -15); open(f'{OUT}/{name}.js', 'w').write(f'mapFile("{name}","{base64.b64encode(z.compress(raw) + z.flush()).decode()}")\n')
before = collections.defaultdict(list); cut = 0
for r in out:
    x, z, a = r[2] / 10, r[3] / 10, math.radians(r[4] / 10); path = LineString([(x + math.cos(a) * .5, z + math.sin(a) * .5), (x + math.cos(a) * 8, z + math.sin(a) * 8)]).buffer(r[5] / 20, cap_style='flat')
    for i in range(int((x - 12) // TILE), int((x + 12) // TILE) + 1):
        for j in range(int((z - 12) // TILE), int((z + 12) // TILE) + 1):
            if (i, j) in tiles: before[i, j].append(path)
for (i, j), paths in before.items():
    d = read(f'{i}_{j}'); S2 = STRtree(paths); w = undo(d['walls'], 4); w = [w[k:k + 4] for k in range(0, len(w), 4)]; kept = [f for f in w if not len(S2.query(LineString([(f[0] / 10, f[1] / 10), ((f[0] + f[2]) / 10, (f[1] + f[3]) / 10)]), 'intersects'))]
    if len(kept) < len(w): cut += len(w) - len(kept); q = [v for f in kept for v in f]; d['walls'] = [v - (q[k - 4] if k > 3 else 0) for k, v in enumerate(q)]; pack(f'{i}_{j}', d)
say('walls taken away before doors', cut)
city['venues'] = out; raw = json.dumps(city, ensure_ascii=False, separators=(',', ':')).encode(); z = zlib.compressobj(9, zlib.DEFLATED, -15); body = base64.b64encode(z.compress(raw) + z.flush()).decode()
open(f'{OUT}/city.js', 'w').write(f'mapFile("city","{body}")\n'); say('city.js', round(len(body) / 1e6, 1), 'MB')
