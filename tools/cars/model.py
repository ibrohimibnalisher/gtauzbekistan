"""Reads the downloaded GLB files. Folder with nexia.glb, malibu.glb, damas1.glb and tico.glb comes first on the command line."""
import io,json,struct,sys
import numpy as np
from PIL import Image
FROM=sys.argv[1]
def load(n):
    b=open(f'{FROM}/{n}.glb','rb').read(); l=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+l]), b[20+l+8:]
def picture(n,i):
    j,b=load(n); v=j['bufferViews'][j['images'][i]['bufferView']]; at=v.get('byteOffset',0); return np.array(Image.open(io.BytesIO(b[at:at+v['byteLength']])).convert('RGB')).astype(float)
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def tris(n):
    """Every mesh as (material, node name, corners, normals, uv), one row per triangle."""
    j,b=load(n)
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c=NC[a['type']]; dt=np.dtype(CT[a['componentType']]); st=v.get('byteStride') or c*dt.itemsize; off=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.ndarray((a['count'],c),dt,b,off,(st,dt.itemsize)).copy()
    out=[]
    def walk(i,M):
        nd=j['nodes'][i]; L=np.eye(4)
        if 'matrix' in nd: L=np.array(nd['matrix']).reshape(4,4).T
        else:
            x,y,z,w=nd.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
            L[:3,:3]=R*np.array(nd.get('scale',[1,1,1])); L[:3,3]=nd.get('translation',[0,0,0])
        M=M@L
        if 'mesh' in nd:
            for p in j['meshes'][nd['mesh']]['primitives']:
                if p.get('mode',4)!=4: continue
                P=acc(p['attributes']['POSITION']).astype(float); N=acc(p['attributes']['NORMAL']).astype(float); U=acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(P),2)); I=acc(p['indices']).ravel() if 'indices' in p else np.arange(len(P))
                P=P@M[:3,:3].T+M[:3,3]; N=N@np.linalg.inv(M[:3,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; I=I.reshape(-1,3)
                if np.linalg.det(M[:3,:3])<0: I=I[:,::-1]
                out.append((j['materials'][p['material']]['name'],nd.get('name') or j['meshes'][nd['mesh']]['name'],P[I],N[I],U[I]))
        for c in nd.get('children',[]): walk(c,M)
    for r in j['scenes'][j.get('scene',0)]['nodes']: walk(r,np.eye(4))
    return out
# Which way each model faces; `turn` makes that x forward, y up, z right.
TURN={'malibu':'z','nexia':'z','damas1':'-x','tico':'x'}
def turn(n,A):
    t=TURN[n]; x,y,z=A[...,0],A[...,1],A[...,2]
    return np.stack({'x':(x,y,z),'-x':(-x,y,-z),'z':(z,y,-x),'-z':(-z,y,x)}[t],-1)
LEN={'malibu':4.93,'nexia':4.48,'damas1':3.485,'tico':3.34}
def normed(n):
    """In metres, scaled to the length of the real car, standing on the ground."""
    o=tris(n); o=[(m,nm,turn(n,P),turn(n,N),U) for m,nm,P,N,U in o]
    if n=='tico': # parked askew in its file, and with specks of two unused materials
        o=[q for q in o if len(q[2])>1]; W=np.concatenate([q[2].reshape(-1,3) for q in o if q[0].startswith('RandomColor_6')]); best=None
        for a in np.linspace(-1,1,401):
            z=W[:,0]*np.sin(a)+W[:,2]*np.cos(a); s=np.ptp(z)
            if best is None or s<best[0]: best=(s,a)
        a=best[1]; R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
        o=[(m,nm,P@R.T,N@R.T,U) for m,nm,P,N,U in o]
    A=np.concatenate([q[2].reshape(-1,3) for q in o]); lo,hi=A.min(0),A.max(0); k=LEN[n]/(hi[0]-lo[0]); zc=(lo[2]+hi[2])/2
    return [(m,nm,(P-[ (lo[0]+hi[0])/2,lo[1],zc])*k,N,U) for m,nm,P,N,U in o]
def groups(key):
    """Joins triangles that share a corner; `key` has a row of whole numbers per corner."""
    _,v=np.unique(key,axis=0,return_inverse=True); v=v.reshape(-1,3); par=np.arange(v.max()+1)
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for a,b,c in v:
        r=f(a); par[f(b)]=r; par[f(c)]=r
    r=np.array([f(a) for a in v[:,0]]); _,l=np.unique(r,return_inverse=True); return l
def comps(P):
    """Numbers the pieces that hang together, for every triangle."""
    return groups(np.round(P.reshape(-1,3)*2000).astype(np.int64))
