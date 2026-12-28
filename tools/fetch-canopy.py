"""Finds the real trees of the city in the canopy height map of Meta and the World Resources Institute (CC BY 4.0).

usage: python3 tools/fetch-canopy.py <raw dir> [canopy.tif]      (needs rasterio and scipy)
The map gives the height of the leaves over every 0.9 m of ground, as satellites saw it around 2019. A tree stands where they
are highest. Writes canopy.npz: x, z in metres (see bake-city.py) and the height of each tree, the tallest first.
"""
import sys, os, math, urllib.request
import numpy as np, rasterio
from rasterio.windows import Window
from scipy import ndimage

RAW = sys.argv[1].rstrip('/') + '/'; TIF = sys.argv[2] if len(sys.argv) > 2 else RAW + 'canopy.tif'
URL = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/121322232.tif'
LON0, LAT0, R = 69.2797, 41.3111, 6378137
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111133
if not os.path.exists(TIF): urllib.request.urlretrieve(URL, TIF)
src = rasterio.open(TIF); T = src.transform
def pixel(x, z): return (R*math.radians(LON0 + x/KX) - T.c)/T.a, (R*math.asinh(math.tan(math.radians(LAT0 - z/KY))) - T.f)/T.e
(c0, r0), (c1, r1) = pixel(-21000, -21000), pixel(21000, 21000); c0, r0, c1, r1 = map(int, (c0, r0, c1, r1))
out = []
for r in range(r0, r1, 4000):                    # in strips, with a little of the next one so that no tree is cut in two
    n = min(4000, r1 - r); a = src.read(1, window=Window(c0, r - 8, c1 - c0, n + 16)); s = ndimage.gaussian_filter(a.astype(np.float32), .9)
    top = (ndimage.maximum_filter(s, 5) == s) & (s > 1.8); top[:8] = top[8+n:] = False; i, j = np.nonzero(top); out.append(np.stack([j + c0 + .5, i + r - 8 + .5, s[i, j]], 1))
P = np.concatenate(out); P = P[np.argsort(-P[:, 2], kind='stable')]
lon = np.degrees((P[:, 0]*T.a + T.c)/R); lat = np.degrees(np.arctan(np.sinh((P[:, 1]*T.e + T.f)/R)))
x, z, h = (lon - LON0)*KX, -(lat - LAT0)*KY, P[:, 2]
keep, near = np.zeros(len(x), bool), {}           # a tall tree has a wide crown, so its neighbours stand further off
for k, (a, b, c) in enumerate(zip(x.tolist(), z.tolist(), h.tolist())):
    d = max(3.6, .62*c); i, j = int(a // 12), int(b // 12)
    if any((a-u)**2 + (b-v)**2 < max(d, e)**2 for p in (-1, 0, 1) for q in (-1, 0, 1) for u, v, e in near.get((i+p, j+q), ())): continue
    keep[k] = True; near.setdefault((i, j), []).append((a, b, d))
np.savez_compressed(RAW + 'canopy.npz', x=x[keep].astype(np.float32), z=z[keep].astype(np.float32), h=h[keep].astype(np.float32)); print('trees', keep.sum(), 'of', len(x), np.percentile(h[keep], [10, 50, 90, 99]).round(1))
