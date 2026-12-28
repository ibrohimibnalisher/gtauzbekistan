"""Reading glTF files and turning bones: shared by pack.py and moves.py."""
import json, struct
import numpy as np

# Our own names of the bones that stay, each after its parent, and what Rocketbox calls them.
BONES = [('hips', None, 'Pelvis'), ('spine', 'hips', 'Spine'), ('chest', 'spine', 'Spine1'), ('ribs', 'chest', 'Spine2'), ('neck', 'ribs', 'Neck'), ('head', 'neck', 'Head')]
for s in 'LR':
    BONES += [(f'{s}collar', 'neck', f'{s} Clavicle'), (f'{s}arm', f'{s}collar', f'{s} UpperArm'), (f'{s}elbow', f'{s}arm', f'{s} Forearm'), (f'{s}hand', f'{s}elbow', f'{s} Hand'),
              (f'{s}leg', 'hips', f'{s} Thigh'), (f'{s}knee', f'{s}leg', f'{s} Calf'), (f'{s}foot', f'{s}knee', f'{s} Foot'), (f'{s}toe', f'{s}foot', f'{s} Toe0')]
NAMES = [b[0] for b in BONES]
PARENT = [NAMES.index(p) if p else -1 for _, p, _ in BONES]
# glTF people look along +z; those of the game look along +x.
FACE = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
KIND = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
        self.json, self.bin = json.loads(b[20:20 + n]), b[28 + n:]
        self.nodes = self.json['nodes']; self.parent = {c: i for i, x in enumerate(self.nodes) for c in x.get('children', [])}

    def view(self, i): v = self.json['bufferViews'][i]; o = v.get('byteOffset', 0); return self.bin[o:o + v['byteLength']], v.get('byteStride')

    def read(self, i):
        a = self.json['accessors'][i]; raw, stride = self.view(a['bufferView']); d = np.dtype(KIND[a['componentType']]); w = WIDE[a['type']]; at = a.get('byteOffset', 0); step = stride or d.itemsize * w
        out = np.ndarray((a['count'], w), d, raw, at, (step, d.itemsize))
        return out.astype(float) / np.iinfo(d).max if a.get('normalized') else out.copy()

    def local(self, i):
        x = self.nodes[i]; m = np.eye(4); m[:3, :3] = turn(np.array(x.get('rotation', [0, 0, 0, 1]), float)) * np.array(x.get('scale', [1, 1, 1]), float); m[:3, 3] = x.get('translation', [0, 0, 0]); return m

    def world(self, i, locals_=None):
        m = locals_[i] if locals_ and i in locals_ else self.local(i); return self.world(self.parent[i], locals_) @ m if i in self.parent else m


def turn(q):
    """Quaternions xyzw to matrices."""
    q = q / np.linalg.norm(q, axis=-1, keepdims=True); x, y, z, w = np.moveaxis(q, -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))


def quat(m):
    """A matrix to a quaternion xyzw."""
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], m[0, 0] + m[1, 1] + m[2, 2]]]) / 3
    v, e = np.linalg.eigh(k); q = e[:, np.argmax(v)]; return q if q[3] >= 0 else -q


def between(a, b):
    """The shortest turn that takes direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)


def pure(m): u, _, v = np.linalg.svd(m[:3, :3]); return u @ v
