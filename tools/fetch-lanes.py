"""Take the number of lanes of every bigger street out of the OpenStreetMap planet file, without downloading the 97 GB.

usage: python3 tools/fetch-lanes.py <raw dir> [tags.json]      writes tools/lanes.json: {number of the way: lanes}
The file lies on S3 sorted by number, so a few thousand range requests find the ways that Overture names as its sources. About 5 minutes.
"""
import urllib.request, zlib, struct, json, sys, time, os, multiprocessing as mp
from concurrent.futures import ThreadPoolExecutor
import pyarrow.parquet as pq, shapely
from concurrent.futures import ThreadPoolExecutor
U='https://osm-pds.s3.amazonaws.com/planet-latest.osm.pbf'; SIZE=96568245666
def get(a,n):
    for k in range(5):
        try: return urllib.request.urlopen(urllib.request.Request(U,headers={'Range':f'bytes={a}-{min(SIZE,a+n)-1}'}),timeout=40).read()
        except Exception as e: err=e; time.sleep(.5*(k+1))
    raise err
def var(b,i):
    r=s=0
    while True:
        c=b[i]; i+=1; r|=(c&127)<<s
        if c<128: return r,i
        s+=7
def fields(b):
    i=0; n=len(b)
    while i<n:
        k,i=var(b,i); w=k&7
        if w==0: v,i=var(b,i)
        elif w==2: l,i=var(b,i); v=b[i:i+l]; i+=l
        elif w==1: v=b[i:i+8]; i+=8
        else: v=b[i:i+4]; i+=4
        yield k>>3,v
def packed(b):
    i=0; o=[]
    while i<len(b): v,i=var(b,i); o.append(v)
    return o
def block(off):
    """The first whole block of data at or after `off`: its place, kind (n, w, r), ids and raw ways."""
    n=300000; b=get(off,n); p=0
    while True:
        p=b.find(b'\x0a\x07OSMData',p)
        if p<4: 
            if p<0: off+=len(b)-20; b=get(off,n); p=0
            else: p+=1
            continue
        hl=struct.unpack('>I',b[p-4:p])[0]
        if hl>64: p+=1; continue
        h=dict(fields(b[p:p+hl])); size=h[3]; s=p+hl
        if s+size>len(b): b+=get(off+len(b),s+size-len(b)+10)
        blob=dict(fields(b[s:s+size])); break
    raw=zlib.decompress(blob[3]) if 3 in blob else blob[1] if 1 in blob else None
    if raw is None: raise Exception(f'pack {list(blob)}')
    tab=None; ways={}; kind='?'; first=None
    for f,v in fields(raw):
        if f==1: tab=v
        elif f==2:
            for g,x in fields(v):
                if g in(1,2): kind='n'; break
                if g==3: kind='w'; i,_=var(x,1); ways[i]=x
                elif g==4: kind='r'; break
    return off+p-4,off+s+size,kind,tab,ways
def tags(tab,x):
    S=[v for f,v in fields(tab)]; k=v=b''
    for f,q in fields(x):
        if f==2: k=q
        elif f==3: v=q
    return {S[a].decode():S[c].decode() for a,c in zip(packed(k),packed(v))}
LO,HI=int(SIZE*.66),int(SIZE*.995)
def work(job):
    ids,lo,hi,a,b=job; got={}; todo=[job]; n=0
    while todo:
        ids,lo,hi,a,b=todo.pop()
        if not ids or hi-lo<1000: continue
        m=ids[len(ids)//2]; g=int(lo+(hi-lo)*max(0,min(1,(m-a)/max(1,b-a)))-1000000); g=max(lo,min(hi-1,g))
        try: s,e,k,tab,w=block(g)
        except Exception as x: print('ERR',x,flush=True); continue
        n+=1
        if n>4000: break
        if k=='n': todo.append((ids,e,hi,a,b)); continue
        if k!='w' or s>=hi: 
            # nothing between g and hi: look lower
            if g<=lo: continue
            todo.append((ids,lo,g,a,b)); continue
        i0,i1=min(w),max(w)
        for i in ids:
            if i in w: got[i]=tags(tab,w[i])
        L=[i for i in ids if i<i0]; R=[i for i in ids if i>i1]
        if L and s>lo: todo.append((L,lo,g if g>lo else lo,a,i0)) if g>lo else None
        if R: todo.append((R,e,hi,i1,b))
    return got,n
def ways():
    out = set()
    for r in pq.read_table(sys.argv[1].rstrip('/') + '/segment.parquet', columns=['class', 'sources', 'geometry']).to_pylist():
        x, y = shapely.from_wkb(r['geometry']).coords[0]
        if r['class'] in ('trunk', 'primary', 'secondary', 'tertiary', 'unclassified') and 69.1 < x < 69.45 and 41.18 < y < 41.42: out |= {int(s['record_id'][1:].split('@')[0]) for s in r['sources'] if (s['record_id'] or '')[:1] == 'w'}
    return sorted(out)
if __name__ == '__main__':
    t = time.time(); want = ways(); OUT = sys.argv[2] if len(sys.argv) > 2 else os.devnull; cuts=[(.7,84038726),(.75,240310742),(.8,432541346),(.9,1013319879),(.95,1318098209)]
    pts=[(LO,0)]+[(int(SIZE*f),i) for f,i in cuts]+[(HI,1620000000)]; jobs=[]
    for (o0,i0),(o1,i1) in zip(pts,pts[1:]):
        ids=[i for i in want if i0<=i<i1]; jobs.append((ids,o0,min(HI,o1+3000000),i0,i1))
    # split each part further with blocks fetched at even steps
    fine=[]
    def cut(j,k):
        ids,lo,hi,a,b=j; c=[(lo,a)]
        for q in range(1,k):
            o=lo+(hi-lo)*q//k; s,e,kd,tab,w=block(o)
            if kd=='w': c.append((o,min(w)))
        c.append((hi,b)); return [([i for i in ids if x[1]<=i<y[1]],x[0],y[0],x[1],y[1]) for x,y in zip(c,c[1:])]
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda j:cut(j,24),jobs): fine+=r
    print('cut',len(fine),round(time.time()-t),flush=True); got={}; n=0
    with mp.Pool(24) as p:
        for q,(g,k) in enumerate(p.imap_unordered(work,fine)):
            got.update(g); n+=k
            if q%10==0: print(q,len(got),n,round(time.time()-t),flush=True); json.dump(got,open(OUT,'w'))
    json.dump(got,open(OUT,'w')); print('done',len(got),'of',len(want),n,round(time.time()-t),flush=True)
    lanes = {str(i): int(v['lanes']) for i, v in sorted(got.items(), key=lambda q: int(q[0])) if v.get('lanes', '').isdigit() and 0 < int(v['lanes']) < 10}
    json.dump(lanes, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lanes.json'), 'w'), separators=(',', ':')); print(len(lanes), 'streets with a number of lanes')
