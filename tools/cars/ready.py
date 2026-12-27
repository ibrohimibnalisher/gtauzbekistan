"""Turns downloaded car models into the parts the game draws, without help for most of them.

python3 -I tools/cars/ready.py <folder with .glb files> <folder for the parts> [car ...]
tools/cars/list.json says which file each car comes from, how long the real one is, and what the rules below get wrong.
Out come triangle soups of eleven floats a corner (place, normal, texture place, colour), pictures, and meta.json.
Afterwards tools/cars/pack-ready.mjs thins them out and writes public/cars/.
"""
import io,json,os,re,struct,sys
import numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import cabin as cabins
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def load(path):
    b=open(path,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); b=b[20+l+8:]
    def acc(i):
        a=j['accessors'][i]; c=NC[a['type']]; dt=np.dtype(CT[a['componentType']])
        if 'bufferView' not in a: return np.zeros((a['count'],c))
        v=j['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or c*dt.itemsize
        r=np.ndarray((a['count'],c),dt,b,off,(st,dt.itemsize)).copy(); return r/np.iinfo(dt).max if a.get('normalized') else r
    def picture(i):
        v=j['bufferViews'][j['images'][i]['bufferView']]; at=v.get('byteOffset',0); return Image.open(io.BytesIO(b[at:at+v['byteLength']]))
    out=[]
    def walk(i,M):
        nd=j['nodes'][i]; L=np.eye(4)
        if 'matrix' in nd: L=np.array(nd['matrix']).reshape(4,4).T
        else:
            x,y,z,w=nd.get('rotation',[0,0,0,1]); L[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(nd.get('scale',[1,1,1])); L[:3,3]=nd.get('translation',[0,0,0])
        M=M@L
        if 'mesh' in nd and abs(np.linalg.det(M[:3,:3]))>1e-30:
            for p in j['meshes'][nd['mesh']]['primitives']:
                if p.get('mode',4)!=4: continue
                at=p['attributes']; P=acc(at['POSITION']).astype(float); I=acc(p['indices']).ravel().astype(int) if 'indices' in p else np.arange(len(P)); I=I[:len(I)//3*3]
                P=P@M[:3,:3].T+M[:3,3]; U=acc(at['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in at else np.zeros((len(P),2)); I=I.reshape(-1,3)
                if 'NORMAL' in at: N=acc(at['NORMAL']).astype(float)@np.linalg.inv(M[:3,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; N=N[I]
                else: f=np.cross(P[I][:,1]-P[I][:,0],P[I][:,2]-P[I][:,0]); N=np.repeat((f/(np.linalg.norm(f,axis=1,keepdims=True)+1e-20))[:,None],3,1)
                C=acc(at['COLOR_0'])[:,:3].astype(float) if 'COLOR_0' in at else np.ones((len(P),3))
                if np.linalg.det(M[:3,:3])<0: I2=I[:,::-1]; N=N[:,::-1]
                else: I2=I
                out.append((p.get('material',-1),nd.get('name','')+'|'+j['meshes'][nd['mesh']].get('name',''),P[I2],N,U[I2],C[I2]))
        for c in nd.get('children',[]): walk(c,M)
    for r in j['scenes'][j.get('scene',0)]['nodes']: walk(r,np.eye(4))
    return j,out,picture
def comps(P,grid):
    """Numbers the pieces that hang together, for every triangle."""
    _,v=np.unique(np.round(P.reshape(-1,3)/grid).astype(np.int64),axis=0,return_inverse=True); v=v.reshape(-1,3); lab=np.arange(v.max()+1)
    while True:
        m=lab[v].min(1); new=lab.copy(); np.minimum.at(new,v.ravel(),np.repeat(m,3)); new=new[new]; new=new[new]
        if (new==lab).all(): break
        lab=new
    return np.unique(lab[v[:,0]],return_inverse=True)[1]
def boxes(P,l):
    n=l.max()+1; L=np.repeat(l,3); v=P.reshape(-1,3); lo=np.full((n,3),1e9); hi=-lo; np.minimum.at(lo,L,v); np.maximum.at(hi,L,v); return lo,hi
def areas(P): return np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def linear(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def dots(P,step,rnd):
    """Points strewn evenly over the triangles, and the triangle each lies on."""
    n=np.minimum(400,np.ceil(areas(P)/step**2)).astype(int)+1; t=np.repeat(np.arange(len(P)),n); a=rnd.random((len(t),2)); f=a.sum(1)>1; a[f]=1-a[f]; p=P[t]; return p[:,0]+(p[:,1]-p[:,0])*a[:,:1]+(p[:,2]-p[:,0])*a[:,1:],t
def seen(D,T,solid,n,step):
    """Which triangles can be made out from outside, through whatever is not solid."""
    out=np.zeros(n,bool); first=np.zeros(n)
    dirs=[(np.cos(a)*np.cos(e),np.sin(e),np.sin(a)*np.cos(e)) for e,k in((-.06,12),(.25,16),(.7,10),(1.2,4)) for a in np.arange(k)*2*np.pi/k+e]+[(0,1,0)]
    for d in dirs:
        d=np.array(d); s=np.cross(d,[0,1,0]) if abs(d[1])<.99 else np.array([1.,0,0]); s/=np.linalg.norm(s); u=np.cross(s,d); x=np.floor(D@s/(step*1.7)).astype(np.int64); y=np.floor(D@u/(step*1.7)).astype(np.int64); k=(x-x.min())*(y.max()-y.min()+1)+y-y.min(); z=-(D@d)
        near=np.full(k.max()+1,1e9); np.minimum.at(near,k[solid],z[solid]); out[T[z<=near[k]+step*2.2]]=True; first+=np.bincount(T[z<=near[k]+.004],minlength=n)
    return out,first
def seen_from(eye,D,T,solid,n):
    v=D-eye; r=np.linalg.norm(v,axis=1); k=(np.floor((np.arctan2(v[:,2],v[:,0])+np.pi)*110).astype(np.int64)*700+np.floor(np.arccos(np.clip(v[:,1]/r,-1,1))*110).astype(np.int64)); near=np.full(k.max()+1,1e9); np.minimum.at(near,k[solid],r[solid]); out=np.zeros(n,bool); out[T[(r<=near[k]*1.05+.02)&(r<3)]]=True; return out
GLASS=re.compile(r'glass|vitre|window|windshield|windscreen|fenster|kaca|vetri|vetro|steklo|cristal|vidrio',re.I)
OFF=re.compile(r'logo|emblem|badge|plate|nomer|licen[cs]e|shadow|zemin|ground|floor_plane|edge_color|cutter',re.I)
HEAD=re.compile(r'head.?li?gh?t|head.?lamp|front.?li?gh?t|front.?lamp|\bfar\b|phare|reflector|bulb|led_|headl|focus',re.I)
DARKNAME=re.compile(r'plastic|black|rubber|tire|tyre|chrome?|interior|inside|salon|under|bottom|chassis|seat|leather|metal\b|grill|engine|wheel|rim|carpet|floor',re.I)
def run(id,c,src,dst,gives=False):
    j,o,picture=load(f"{src}/{c['file']}.glb"); mats=j.get('materials',[])+[{}]; drop=re.compile(c['drop'],re.I) if 'drop' in c else None; kind=c.get('kind','car')
    keep=[]
    for q in o:
        nm=mats[q[0]].get('name','')
        if OFF.search(nm) and nm not in c.get('keep',[]) or drop and (drop.search(nm) or drop.search(q[1])): continue
        keep.append(q)
    P,N,U,C=[np.concatenate([q[k] for q in keep]) for k in(2,3,4,5)]; mi=np.concatenate([np.full(len(q[2]),q[0]) for q in keep])
    # long side along x, nose forwards, y up, right-hand side at positive z
    v=P.reshape(-1,3); 
    if 'turn' in c: a=np.radians(c['turn']); R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]); P=P@R.T; N=N@R.T; v=P.reshape(-1,3)
    s=np.percentile(v,99.9,0)-np.percentile(v,.1,0); f=c.get('front') or ('x' if s[0]>s[2] else 'z')
    if c.get('flip'): f=f[1:] if f[0]=='-' else '-'+f
    rot={'x':[[1,0,0],[0,1,0],[0,0,1]],'-x':[[-1,0,0],[0,1,0],[0,0,-1]],'z':[[0,0,1],[0,1,0],[-1,0,0]],'-z':[[0,0,-1],[0,1,0],[1,0,0]]}[f]; P=P@np.array(rot).T; N=N@np.array(rot).T
    raw=np.ptp(P[...,0]); k=c['length']/raw; P=(P-[(P[...,0].min()+P[...,0].max())/2,P[...,1].min(),(P[...,2].min()+P[...,2].max())/2])*k
    for b in c.get('cut',[]): # boxes of things that do not belong to the car
        g=P.mean(1); t=((g>b[0])&(g<b[1])).all(1); P,N,U,C,mi=[a[~t] for a in(P,N,U,C,mi)]
    if 'cut' in c: k=c['length']/np.ptp(P[...,0]); P=(P-[(P[...,0].min()+P[...,0].max())/2,P[...,1].min(),0])*k
    P[...,1]+=c.get('lift',0)
    ok=areas(P)>1e-9; P,N,U,C,mi=[a[ok] for a in(P,N,U,C,mi)]
    q=np.sort(np.round(P*400).astype(np.int64)@np.array([1,100003,10000600009]),axis=1); _,same=np.unique(q,axis=0,return_inverse=True); fc=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); g=P.mean(1); out_=(fc*(g-[0,P[...,1].max()*.45,0])*[.3,1,1]).sum(1)>0; skin=np.isin([mats[i].get('name','') for i in mi],c.get('paint',[])); order=np.lexsort((~out_,~skin,same)); good=np.zeros(len(P),bool); good[order[np.r_[True,np.diff(same[order])>0]]]=True; twins=int((~good).sum()); P,N,U,C,mi=[a[good] for a in(P,N,U,C,mi)]
    if 'mirror' in c: # one side is better made than the other: use it twice
        g=P.mean(1)[:,2]*c['mirror']; mid_=abs(P[...,2]).max(1)<.02; t=(g>0)|mid_; m=(g>0)&~mid_; P,N,U,C,mi=[np.concatenate([a[t],b]) for a,b in((P,(P[m]*[1,1,-1])[:,::-1]),(N,(N[m]*[1,1,-1])[:,::-1]),(U,U[m][:,::-1]),(C,C[m][:,::-1]),(mi,mi[m]))]
    L=c['length']; l=comps(P,.0006); lo,hi=boxes(P,l); d=hi-lo; mid=(lo+hi)/2; W=np.ptp(P[...,2]); H=P[...,1].max()
    # wheels: round pieces that stand on the ground, away from the middle
    big=1.42 if kind!='car' else .95; D=(d[:,0]+d[:,1])/2; t=(abs(d[:,0]-d[:,1])<.07*D)&(D>(.48 if kind=='car' else .6))&(D<big)&(d[:,2]<D*.9)&(lo[:,1]<.12*D+.03)&(abs(mid[:,2])>.22*W)
    hubs=[]
    for i in np.flatnonzero(t)[np.argsort(-D[t])]:
        for h in hubs:
            if abs(h[0]-mid[i,0])<.2*D[i] and (h[2]>0)==(mid[i,2]>0): h[4]=min(h[4],lo[i,2]); h[5]=max(h[5],hi[i,2]); break
        else: hubs.append([mid[i,0],mid[i,1],mid[i,2],D[i]/2,lo[i,2],hi[i,2]])
    if 'borrow' in c: b=c['borrow']; hubs=[[x,b['r'],s*b['z'],b['r'],s*b['z']-.1,s*b['z']+.1] for x in b['x'] for s in(1,-1)]
    if 'hubs' in c: hubs=[[x,r,s*(z0+z1)/2,r]+sorted([s*z0,s*z1]) for x,r,z0,z1 in c['hubs'] for s in(1,-1)]
    xs=sorted({round(h[0],1) for h in hubs},reverse=True); axles=[]
    for x in sorted([h[0] for h in hubs],reverse=True):
        if not axles or axles[-1][0]-x>.35: axles.append([x])
        else: axles[-1].append(x)
    ax=[float(np.mean(a)) for a in axles]; say=[f"{id} {c['name']}: {len(P)} tris, {twins} twins, axles {np.round(ax,2)} hubs {len(hubs)}"]
    if len(ax)<2: print(say[0],'NO WHEELS',[ (np.round(mid[i],2).tolist(),np.round(d[i],2).tolist()) for i in np.argsort(-D)[:0]]); return
    zc=float(np.mean([np.mean([h[2] for h in hubs if (h[2]>0)==s]) for s in(True,False)])) if any(h[2]>0 for h in hubs) and any(h[2]<0 for h in hubs) else 0.
    pair=[h[2] for h in hubs if abs(h[0]-ax[0])<.3]; zc=float(np.mean(pair)) if len(pair)==2 and pair[0]*pair[1]<0 else zc # the back wheels are often double and found one half at a time
    R=float(np.median([h[3] for h in hubs])); ground=float(np.median([h[1]-h[3] for h in hubs])); front,rear=ax[0],ax[1] if kind=='car' else float(np.mean(ax[1:])); 
    if c.get('rear'): front,rear=c['rear']
    o0=np.array([(front+rear)/2,ground,zc]); P=P-o0; lo-=o0; hi-=o0; mid-=o0
    for h in hubs: h[0]-=o0[0]; h[1]-=o0[1]; h[2]-=zc; h[4]-=zc; h[5]-=zc
    ax=[a-o0[0] for a in ax]; s_=dots(P,.05,np.random.default_rng(2))[0]; H=np.percentile(s_[abs(s_[:,2])<.3*W][:,1],99.7) if 'height' not in c else c['height']; nose=P[...,0].max(); tail=P[...,0].min()
    wheel=np.full(len(P),-1)
    for i,h in enumerate(hubs):
        r=h[3]*1.04; s=np.sign(h[2]); a,b=(h[4]-.16,h[5]+.05) if s>0 else (h[4]-.05,h[5]+.16)
        ins=(lo[:,0]>h[0]-r)&(hi[:,0]<h[0]+r)&(lo[:,1]>h[1]-r)&(hi[:,1]<h[1]+r)&(lo[:,2]>a)&(hi[:,2]<b); wheel[ins[l]]=i
    # materials
    G=P.mean(1); x,y,z=G.T; col=np.zeros((len(P),3)); tex=np.full(len(P),-1); part=np.full(len(P),'skin',dtype='U8'); A=areas(P); pics={}; names=[m.get('name','') for m in mats]
    see=np.zeros(len(P),bool)
    for m in np.unique(mi):
        mt=mats[m]; p=mt.get('pbrMetallicRoughness',{}); t=mi==m; f=p.get('baseColorFactor',[1,1,1,1]); nm=names[m]; bt=p.get('baseColorTexture'); alpha=f[3]
        named=re.search('__([0-9A-F]{2})([0-9A-F]{6})(_|$)',nm) # some exports keep the colour only in the name
        if named: f=linear(np.array([int(named[2][i:i+2],16)/255 for i in(0,2,4)])).tolist()+[int(named[1],16)/255]; alpha=f[3]
        col[t]=f[:3]
        mean=np.array(f[:3])*C[t].mean((0,1))
        if bt:
            im=j['textures'][bt['index']].get('source'); 
            if im is None: im=next(iter(j['textures'][bt['index']].get('extensions',{}).values())).get('source')
            tr=bt.get('extensions',{}).get('KHR_texture_transform')
            if tr: a=tr.get('rotation',0); u=U[t]*tr.get('scale',[1,1]); U[t]=u@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])+tr.get('offset',[0,0])
            if im not in pics: pics[im]=picture(im)
            tex[t]=im; a=np.asarray(pics[im].convert('RGBA').resize((64,64)))/255.; mean=mean*linear(a[...,:3]).mean((0,1)); 
            if mt.get('alphaMode')=='BLEND': alpha*=a[...,3].mean()
        blend=mt.get('alphaMode')=='BLEND' or 'KHR_materials_transmission' in mt.get('extensions',{})
        metal,rough=p.get('metallicFactor',1),p.get('roughnessFactor',1); textured='metallicRoughnessTexture' in p
        part[t]='chrome' if not bt and not textured and metal>.6 and rough<.55 and mean.min()>.2 else 'gloss' if not textured and rough<.45 else 'skin'
        if nm in c.get('glass',[]) or nm not in c.get('solid',[]) and (((blend or named) and alpha<.93) or (GLASS.search(nm) and not re.search('frame|trim|wiper|mirror|rubber|gum',nm,re.I))): part[t]='glass'
        elif nm in c.get('as',{}): part[t]=c['as'][nm]
        if nm in c.get('colors',{}): col[t]=c['colors'][nm]
    glass=part=='glass'; rnd=np.random.default_rng(1); step=.013*max(1,L/6); D0,T0=dots(P,step,rnd); outside,first=seen(D0,T0,np.ones(len(D0),bool),len(P),step); clear,_=seen(D0,T0,~glass[T0],len(P),step); skin_=first/(np.bincount(T0,minlength=len(P))*41+1)
    body=wheel<0
    def sample(t,n=5):
        """The colour of each triangle, off its picture."""
        out=np.ones((len(t),3)); 
        for im in np.unique(tex[t]):
            if im<0: continue
            q=np.flatnonzero(tex[t]==im); a=linear(np.asarray(pics[im].convert('RGB').resize([min(1024,s) for s in pics[im].size]))/255.); w=rnd.dirichlet([1.2]*3,n); s=[]
            for ww in w: u=(U[t[q]]*ww[None,:,None]).sum(1)%1; s.append(a[(u[:,1]*(a.shape[0]-1)).astype(int),(u[:,0]*(a.shape[1]-1)).astype(int)])
            out[q]=np.median(s,0)
        return out
    face=sample(np.arange(len(P)))*col*C.mean(1)
    def like_windows(where):
        # the look, material and colour, that covers most of each side of the glasshouse at the height of the eyes
        x,y,z=P.mean(1).T; n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); n=abs(n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)); shell=outside&body&~glass&(part!='chrome'); near=kind in('car','van'); low,high=(.72,.88) if near else (.55,.75); h=min(H,2.0 if kind=='van' else 9) if near else min(H,3.1); level=shell&(y>low*h)&(y<high*h); got=np.zeros(len(P),bool); cab=nose-(3.2 if near else 2.6)
        if not isinstance(where[0],str): # the colours themselves
            for v in where: got|=body&(part!='chrome')&(abs(face-v).max(1)<.06)
            return got&(x>cab-1.5)
        for side,t in(('front',level&(abs(z)<.28*W)&(n[:,0]>.2)&(x>cab)&(x<nose)),('left',level&(n[:,2]>.55)&(z<-.2*W)&(x>cab-1)),('right',level&(n[:,2]>.55)&(z>.2*W)&(x>cab-1)),('back',level&near&(abs(z)<.28*W)&(n[:,0]>.2)&(x<cab))):
            if side not in where or not t.any(): continue
            if side=='front': t&=x<x[t].max()+.1
            m=np.bincount(mi[t],A[t]).argmax(); q=t&(mi==m); f=face[q]; near_=np.array([A[q][abs(f-v).max(1)<.05].sum() for v in f[np.argsort(-A[q])[:40]]]); v=f[np.argsort(-A[q])[:40]][near_.argmax()]
            say.append(f'{side}: {names[m]} {np.round(v,2)}'); got|=(mi==m)&(abs(face-v).max(1)<.05+.12*v.max()+.1*(tex>=0)*(side=='front')*('front' in where and len(where)==1))&(x>(cab-9 if side!='front' else cab-.5))
        return got
    if 'windows' in c: # painted black instead of left open
        tinted=isinstance(c['windows'],list) and not isinstance(c['windows'][0],str)
        w=face.max(1); lb=comps(P,.0006); dark=(w<c['windows'] if isinstance(c['windows'],float) else like_windows(c['windows']))&(outside|tinted)&body&(y>(.62 if kind in('car','van') else .52 if tinted else .4)*H)&(y<H-.05)&(x<nose-(.2*L if kind=='car' else .3 if kind=='van' else .04))&(x>tail+.05*L)&(abs(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])[:,1])<1.96*A); piece=np.unique(lb*1000+mi,return_inverse=True)[1]; big_=np.bincount(piece,A*dark)[piece]>.04; dark&=big_
        part[dark]='glass'; glass|=dark; tex[dark]=-1; col[dark]=.02; say.append(f'windows {dark.sum()} {A[dark].sum():.1f} m2')
    # the paint: the plain material with the most to show
    if 'paint' in c: paint=[i for i,n in enumerate(names) if n in c['paint']]
    else:
        score={m:(A*skin_)[(mi==m)&body&~glass].sum()*(.25 if DARKNAME.search(names[m]) else 1)*(1.5 if re.search('paint|body|boya|carros|kuzov|livrea',names[m],re.I) else 1) for m in np.unique(mi) if (tex[mi==m]<0).all()}; best=max(score,key=score.get) if score else -1
        total=(A*skin_)[body&~glass].sum(); paint=[best] if best>=0 and score[best]>.2*total else []
    pm=np.isin(mi,paint)&~glass; hue=[1,1,1]
    if pm.any(): hue=np.average(face[pm],axis=0,weights=A[pm]+1e-9); part[pm&(wheel<0)]='paint'; col[pm&(wheel<0)]=1; tex[pm&(wheel<0)]=-1
    # lamps, by colour and place
    w=face; red=(w[:,0]>.1)&(w[:,1]<.32*w[:,0])&(w[:,2]<.32*w[:,0]); amber=(w[:,0]>.3)&(w[:,1]>.1*w[:,0])&(w[:,1]<.55*w[:,0])&(w[:,2]<.2*w[:,0]); fixed=part!='paint'
    painted_red=hue[0]>.1 and hue[1]<.4*hue[0] and hue[2]<.4*hue[0]; hdl=np.array([bool(HEAD.search(n)) for n in names])[mi]
    middle=(abs(x)<.28*L)&outside&body&~glass&(tex>=0); reddish=(w[:,0]>.08)&(w[:,1]<.5*w[:,0])&(w[:,2]<.4*w[:,0]); redcar=A[middle&reddish].sum()>.12*A[middle].sum() if middle.any() else False; plainred={m for m in np.unique(mi) if A[(mi==m)&outside&(abs(x)<.28*L)].sum()>.25}
    back=(x<tail+.16*L)&(y>.18*H)&(y<.8*H)&(abs(z)>.2*W/2)&body&fixed&outside if kind!='truck' else (x<tail+.08*L)&body&fixed&outside
    ahead=(x>nose-.2*min(L,5))&(y<.62*min(H,2.2))&(y>.12*H)&body&fixed&outside
    t=back&red&np.where(tex<0,~np.isin(mi,list(plainred)),not redcar); 
    if c.get('tail') is not False: part[t]='brake'; col[t]=np.maximum(face[t],[.25,0,0]); tex[t]=-1
    t=(back|ahead)&amber&(part!='brake')&(tex<0); part[t&(z<0)]='amberL'; part[t&(z>=0)]='amberR'
    t=ahead&hdl&~glass&(part!='amberL')&(part!='amberR')&(w.min(1)>.05); part[t]='head'; col[t]=face[t]; tex[t]=-1
    for nm,pt in c.get('parts',{}).items(): t=np.array([n==nm for n in names])[mi]&body; part[t]=pt; tex[t]=-1
    t=(part=='glass')&(((x>nose-.17*L)&(y<.62*min(H,1.9)))|((x<tail+.1*L)&(y<.62*H)&~(w.max(1)<.02)))&(kind=='car'); part[t]='lens'
    # small pieces in the middle of nose and tail are badges
    if c.get('badges') is not True:
        g=(abs(mid[:,2])<.05)&(hi[:,2]-lo[:,2]<.24)&(hi[:,1]-lo[:,1]<.2)&(hi[:,0]-lo[:,0]<.2)&((mid[:,0]>nose-.35)|(mid[:,0]<tail+.3))&(mid[:,1]>.28*min(H,1.6)); t=g[l]&body&(part!='brake')&(part!='paint'); say.append(f'badges {t.sum()}'); mask=~t
    else: mask=np.ones(len(P),bool)
    # the driver's place
    gl=(part=='glass')&(G[:,0]>front-o0[0]-1.6 if kind=='car' else True)&(abs(z)<.3*W)&(y>.6*H); base=c.get('base') or (float(np.percentile(P[gl][...,0],97)) if gl.any() else nose-1.3); W2=W/2
    st=(hi[:,1]-lo[:,1]>.12)&(np.maximum(hi[:,2]-lo[:,2],hi[:,1]-lo[:,1])<.56)&(hi[:,2]-lo[:,2]>.28)&(abs(abs(mid[:,2])-.22*W)<.16)&(mid[:,0]<base+.1)&(mid[:,0]>base-1.3)&(mid[:,1]>.4*H)&(mid[:,1]<.8*H)&(hi[:,0]-lo[:,0]<.4)
    n=np.bincount(l,minlength=len(lo)); st&=n>150; steer=mid[np.flatnonzero(st)[np.argmax(n[st])]] if st.any() else None
    if kind=='car': eye=[(steer[0]-.52) if steer is not None else base-(1.12 if H<1.7 else .85),H-.29 if H<1.62 else min(H-.38,1.5),float(steer[2]) if steer is not None else -.215*W]
    else: eye=[(steer[0]-.5) if steer is not None else base-.95,(steer[1]+.45) if steer is not None else .72*min(H,3.4),float(steer[2]) if steer is not None else -.26*W]
    if 'cabin' in c and kind!='car' and kind!='van': far=-.33*min(W,2.5); eye=[nose-1.15,min(1.95,H*.66),far] if kind=='bus' else [nose-1.35,min(2.5,H*.7),far] if c.get('cab') else [eye[0],eye[1],far]; base=nose-.2 if kind=='bus' or c.get('cab') else base
    eye=c.get('eye',eye); fromseat=seen_from(np.array(eye),D0,T0,~glass[T0],len(P)); inside=(G[:,0]<base+.2)&(abs(z)<W2*.8)&(y>.3)&(y<eye[1]-.1)&~outside&body; room=A[inside&(G[:,0]>eye[0]-1)&(G[:,0]<eye[0]+1)&(clear|fromseat)].sum(); cab=~outside&(clear|fromseat)&body&(part!='paint')
    say.append(f'eye {np.round(eye,2)} base {base:.2f} steer {None if steer is None else np.round(steer,2)} room {room:.1f} m2 paint {[names[m] for m in paint]}')
    turning=None
    if steer is not None:
        near=(abs(mid-steer).max(1)<.09)&(d.max(1)<.56)&(d.max(1)>.03); turning=near[l]&body; v=P[turning&(l==np.flatnonzero(st)[np.argmax(n[st])])].reshape(-1,3); axis=np.linalg.svd(v[::max(1,len(v)//4000)]-v.mean(0),full_matrices=False)[2][2]; axis=axis if axis[0]<0 else -axis
        if axis[0]>-.35: turning=None
        else: side=np.array([0,0,1.]); side-=axis*side@axis; side/=np.linalg.norm(side); up=np.cross(axis,side); frame=np.stack([side,up,axis]); q=v@frame.T; hub=(q.min(0)+q.max(0))/2@frame; tex[turning]=-1; col[turning]=face[turning]; part[turning]='steer'
    part[cab&np.isin(part,['skin','gloss','chrome'])&(tex<0)]='cabin'
    show=(outside|clear|fromseat|~body)&mask; out=f'{dst}/{id}'; os.makedirs(out,exist_ok=True)
    for f in os.listdir(out): os.remove(f'{out}/{f}')
    if gives: cabins.take(f'{dst}/../cabins/{id}',P,N,U,C,G,col,tex,part,pics,face,glass,body,outside,wheel,outside|clear|fromseat,eye,base,H,W,kind,hub if turning is not None else np.array([eye[0]+.5,eye[1]-.35,eye[2]]),frame if turning is not None else np.array([[0,0,1.],[.53,.848,0],[-.848,.53,0]]),np.unique(l*1000+mi,return_inverse=True)[1],c.get('grey',False),D0,T0)
    lent=None
    if 'cabin' in c: turning=None; part[part=='steer']='cabin'; *lent,away=cabins.lend(f"{dst}/../cabins/{c['cabin']}",out,P,N,G,part,outside,body,eye,base,H,W,kind,D0,T0,c); show&=~away
    def soup(t,cc): return np.concatenate([P[t]-at,N[t],U[t],np.repeat(cc[t][:,None],3,1)*(C[t] if cc is col else 1)],2).astype('<f4')
    at=np.zeros(3); used=set()
    if turning is not None:
        q=np.flatnonzero(turning); s=soup(q,col); s[...,:3]=(P[q]-hub)@frame.T; s[...,3:6]=N[q]@frame.T; s.tofile(f'{out}/fine-steer.f32')
    for pt in np.unique(part[part!='steer']):
        t=show&body&(part==pt); flat=t&(tex<0)
        if flat.any(): soup(np.flatnonzero(flat),col).tofile(f'{out}/fine-{pt}.f32')
        for im in np.unique(tex[t&(tex>=0)]): 
            q=np.flatnonzero(t&(tex==im)); soup(q,col).tofile(f"{out}/fine-{'glass' if pt in('glass','lens') else 'tex'+str(im)}.f32") if pt not in('glass','lens') or not os.path.exists(f'{out}/fine-{pt}.f32') else None
            if pt not in('glass','lens'): used.add(int(im))
    # one mesh may hold several finishes of the same picture; the last one written would win, so write those again together
    for im in used: q=np.flatnonzero(show&body&(tex==im)&~np.isin(part,['glass','lens'])); soup(q,col).tofile(f'{out}/fine-tex{im}.f32')
    for pt in('glass','lens'):
        q=np.flatnonzero(show&body&(part==pt)); 
        if len(q): soup(q,col).tofile(f'{out}/fine-{pt}.f32')
    lite=((first>0)|outside&(A>.002))&body&mask&(part!='steer'); plain=np.where(np.isin(part,['paint','glass','brake','head']),part,'skin'); shown=[(A[lite&(tex==im)].sum(),im) for im in used if np.asarray(pics[im].convert('L').resize((48,48))).std()>9]; shown=[im for a,im in sorted(shown)[::-1][:3] if a>.07*A[lite].sum()]
    for im in shown: plain[(tex==im)&(part!='glass')&(part!='brake')&(part!='head')]=f'tex{im}'; a=pics[im].convert('RGB'); a.thumbnail((256,256),Image.LANCZOS); a.save(f'{out}/light-tex{im}.webp',quality=78,method=6)
    fc=face.copy(); fc[part=='paint']=1
    # corners take the colour of the picture where they lie
    for pt in np.unique(plain[lite]):
        q=np.flatnonzero(lite&(plain==pt)); s=soup(q,col if pt.startswith('tex') else fc)
        if pt=='skin':
            for im in np.unique(tex[q]):
                if im<0: continue
                b=np.flatnonzero(tex[q]==im); a=linear(np.asarray(pics[im].convert('RGB').resize((128,128),Image.LANCZOS))/255.); u=U[q[b]]%1; s[b,:,8:]=a[(u[...,1]*127).astype(int),(u[...,0]*127).astype(int)]*col[q[b]][:,None]
        s.tofile(f'{out}/light-{pt}.f32')
    # wheels: the narrowest is not steered; lorries have others behind
    wm=[]; right=[i for i,h in enumerate(hubs) if h[2]>0 and (wheel==i).sum()>30] or list(range(len(hubs)))
    pick=[] if 'borrow' in c else [min(right,key=lambda i:(round(hubs[i][5]-hubs[i][4],2),-(wheel==i).sum()))] if kind=='car' else [max(right,key=lambda i:hubs[i][0]),min(right,key=lambda i:hubs[i][0])]
    if 'wheel' in c: pick=[right[c['wheel']]]
    for n_,i in enumerate(pick):
        h=hubs[i]; at=np.array([h[0],h[1],(h[4]+h[5])/2]); t=wheel==i; sg=h[2]<0
        for pt in np.unique(np.where(tex[t]>=0,np.char.add('tex',tex[t].astype(str)),np.where(np.isin(part[t],['chrome','gloss']),part[t],'skin'))):
            q=np.flatnonzero(t&(np.where(tex>=0,np.char.add('tex',tex.astype(str)),np.where(np.isin(part,['chrome','gloss']),part,'skin'))==pt)); s=soup(q,col)
            if sg: s[...,[0,2,3,5]]*=-1
            s.tofile(f'{out}/wheel{n_}-{pt}.f32'); used|={int(pt[3:])} if pt.startswith('tex') else set()
        s=soup(np.flatnonzero(t),face); 
        if sg: s[...,[0,2,3,5]]*=-1
        s.tofile(f'{out}/lightwheel{n_}-skin.f32')
    if 'borrow' in c:
        b=c['borrow']; k=b['r']/json.load(open(f"{dst}/{b['from']}/meta.json"))['radius']
        for g in os.listdir(f"{dst}/{b['from']}"):
            if re.match('(light)?wheel0',g) and 'tex' not in g: s=np.fromfile(f"{dst}/{b['from']}/{g}",'<f4').reshape(-1,11); s[:,:3]*=k; s.tofile(f'{out}/{g}')
    for im in used:
        a=pics[im].convert('RGB'); m=c.get('picture',1024 if len(used)<4 else 512); a.thumbnail((m,m),Image.LANCZOS); a.save(f'{out}/tex{im}.webp',quality=80,method=6)
    solid=outside&body&(part!='glass'); wide=float(np.percentile(abs(P[solid&(y<.55*H)][...,2]),99.5)*2)
    def face_x(y0,s): t=solid&(abs(G[:,2])<.3)&(P[...,1].min(1)<y0+.05)&(P[...,1].max(1)>y0-.05); return float((P[t][...,0].max() if s>0 else P[t][...,0].min()) if t.any() else (nose if s>0 else tail))
    py=c.get('plates',[.4,.72] if kind=='car' else [.6,.75]); head=c.get('lamps',[.44*min(H,1.75) if kind=='car' else .85,.36*W])
    def lamp_x(y0,z0,s): t=solid&(abs(abs(G[:,2])-z0)<.12)&(abs(G[:,1]-y0)<.12); return float((P[t][...,0].max() if s>0 else P[t][...,0].min()) if t.any() else (nose if s>0 else tail))
    meta=dict(name=c['name'],length=round(float(nose-tail),3),width=round(wide,3),height=round(float(np.percentile(P[solid][...,1],99.9)),3),nose=round(float(nose),3),wheelbase=round(front-rear,3),radius=round(R,3),track=round(float(np.mean([abs(h[4]+h[5]) for h in hubs])),3),axles=[round(a,3) for a in ax],
        eye=lent[0] if lent else [round(float(e),3) for e in eye],base=round(base,3),room=round(float(room),2),steer=None if steer is None else [round(float(e),3) for e in steer],plates=[[round(face_x(py[0],1)+.012,3),py[0]],[round(face_x(py[1],-1)-.012,3),py[1]]],
        glow=None if (part=='head').any() else [round(lamp_x(*head,1)+.01,3),head[0],head[1]],glowback=None if (part=='brake').any() else [round(lamp_x(head[0]*1.25,.38*W,-1)-.01,3),head[0]*1.25,.38*W],steering=lent[1] if lent else None if turning is None else dict(at=hub.round(4).tolist(),axes=frame.round(5).tolist()),paint=bool(pm.any()),hue=srgb(np.array(hue)).round(3).tolist())
    json.dump(meta,open(f'{out}/meta.json','w')); print('\n   '.join(say),'\n   L W H',meta['length'],meta['width'],meta['height'],'wb',meta['wheelbase'],'R',meta['radius'],'parts',{p:int((show&body&(part==p)).sum()) for p in np.unique(part[show&body])},'light',int(lite.sum()),'pics',len(used),flush=True)
if __name__=='__main__':
    src,dst,*ids=sys.argv[1:]; cars=json.load(open(f'{HERE}/list.json'))
    for id in ids or cars:
        try: run(id,cars[id],src,dst,any(o.get('cabin')==id for o in cars.values()))
        except Exception as e: import traceback; print(id,'FAILED',repr(e)); traceback.print_exc()
