"""Gives a car that came as an empty shell the cabin of another one.

ready.py calls `take` for the cars named in "cabin" of list.json, which puts their dashboard, seats, doors and steering wheel
aside, and `lend` for the cars that get them: the cabin is stretched to the new car and kept inside its walls.
"""
import json,os
import numpy as np
from PIL import Image

def rear_window(P,G,part,kind,eye,H,W):
    """Where the cabin ends: the foot of the rear window, or a little behind the driver of a lorry."""
    if kind=='truck': return eye[0]-.75
    if kind=='bus': return eye[0]-1.1
    t=(part=='glass')&(abs(G[:,2])<.3*W)&(G[:,1]>.55*H)&(G[:,0]<eye[0]-.5)
    return float(np.clip(np.percentile(P[t][...,0],4) if t.sum()>3 else eye[0]-1.75,eye[0]-2.4,eye[0]-.75))

def profile(D,T,shell,x0,x1,H):
    """Half the width of the shell at each place along and up, and its height along the middle."""
    d=D[shell[T]]; d=d[(d[:,0]>x0-.4)&(d[:,0]<x1+.8)]; g=.08; nx=int((x1-x0+1.2)/g)+2; ny=int(H/g)+2; wide=np.full((nx,ny),np.nan); top=np.full(nx,np.nan)
    i=((d[:,0]-x0+.4)/g).astype(int); j=np.clip((d[:,1]/g).astype(int),0,ny-1); z=abs(d[:,2]); most=np.percentile(z[(d[:,1]>.33*H)&(d[:,1]<.5*H)],90); o=np.argsort(i*ny+j,kind='stable'); k=(i*ny+j)[o]; cut=np.r_[0,np.flatnonzero(np.diff(k))+1,len(k)]
    for a,b in zip(cut[:-1],cut[1:]):
        q=z[o[a:b]]; wide[k[a]//ny,k[a]%ny]=min(np.percentile(q,85),most) # mirrors and arches stand out further
    m=z<.35
    for a in range(nx):
        q=d[m&(i==a)][:,1]
        if len(q): top[a]=np.percentile(q,97)
    # cells without a wall of their own take the next one below
    for a in range(nx):
        w=wide[a]; ok=~np.isnan(w)
        if ok.any(): wide[a]=np.interp(np.arange(ny),np.flatnonzero(ok),w[ok])
    ok=~np.isnan(wide[:,0]); 
    for b in range(ny): wide[:,b]=np.interp(np.arange(nx),np.flatnonzero(ok),wide[ok,b])
    m=int((x1-x0+.1)/g); wide[:m]=np.maximum(wide[:m],.88*np.median(wide[4:m],0)) # a hole in the wall is not a narrow place
    ok=~np.isnan(top); top=np.interp(np.arange(nx),np.flatnonzero(ok),top[ok])
    # the narrowest of the neighbours, so that nothing sticks out between two cells
    p=np.pad(wide,1,mode='edge'); wide=np.minimum.reduce([p[a:a+nx,b:b+ny] for a in range(3) for b in range(3)]); p=np.pad(top,1,mode='edge'); top=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    return lambda x,y:wide[np.clip(((x-x0+.4)/g).astype(int),0,nx-1),np.clip((y/g).astype(int),0,ny-1)],lambda x:top[np.clip(((x-x0+.4)/g).astype(int),0,nx-1)]

def take(out,P,N,U,C,G,col,tex,part,pics,face,glassy,body,outside,wheel,show,eye,base,H,W,kind,hub,frame,piece,grey,D,T):
    """Puts the cabin aside in the folder `out`."""
    os.makedirs(out,exist_ok=True); [os.remove(f'{out}/{f}') for f in os.listdir(out)]
    back=rear_window(P,G,part,kind,eye,H,W); x,y,z=G.T; near=(kind in('truck','bus'))
    A=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)+1e-12; share=lambda what:(np.bincount(piece,A*what)/np.bincount(piece,A))[piece] # of the piece that a triangle belongs to
    wide,top=profile(D,T,outside&body,back,base,H)
    t=body&~np.isin(part,['glass','lens','brake','head','amberL','amberR','steer'])&(abs(z)<wide(x,y)-.03)&(y<top(x)-.03)&(share(show)>.12)&(x<base+.2)&(x>back-.15)&(y>(eye[1]-1.35 if near else .14))&(y<H-.12)&~((y>eye[1]+.02)&(abs(z)>.27*W))
    t&=~((y>eye[1]-.03)&(x>eye[0]+.3))&~((y>eye[1]-.2)&(abs(z)>.35*W)) # nor what is fixed to the windscreen and the pillars
    if near: t&=(x>eye[0]-.62)&(part!='paint')&~((face[:,2]>.25)&(face[:,2]>3*face[:,0]))&(y>eye[1]-(1.25 if kind=='bus' else 1.)); t&=(share((y>eye[1]-.25)&(x>eye[0]+.55))<.9)&(share(x<eye[0]-.45)<.5) # of a lorry only what belongs to the driver, not its bright blue paint
    # what hangs from the roof stays with it
    t&=~((y>eye[1]+.06)&(x>eye[0]-.3))
    p=np.where(np.isin(part,['chrome','gloss']),part,'cabin'); cc=col.copy(); cc[part=='paint']=.045; cc=np.where(grey,cc.mean(1,keepdims=True)*.92+cc*.08,cc); face=np.where(grey,face.mean(1,keepdims=True),face)
    np.savez(f'{out}/cabin.npz',P=P[t].astype('f4'),N=N[t].astype('f4'),U=U[t].astype('f4'),C=(cc[t][:,None]*C[t]).astype('f4'),tex=tex[t],part=p[t],steer=0)
    s=part=='steer'; np.savez(f'{out}/steer.npz',P=((P[s]-hub)@frame.T).astype('f4'),N=(N[s]@frame.T).astype('f4'),C=np.repeat(face[s][:,None],3,1).astype('f4'))
    for im in np.unique(tex[t]):
        if im>=0: a=pics[im].convert('RGB'); a=Image.blend(a,a.convert('L').convert('RGB'),.9) if grey else a; a.thumbnail((512,512)); a.save(f'{out}/{im}.webp',quality=80,method=6)
    json.dump(dict(eye=list(map(float,eye)),base=float(base),back=back,H=float(H),W=float(W),hub=list(map(float,hub)),frame=np.asarray(frame).tolist(),triangles=int(t.sum())),open(f'{out}/cabin.json','w')); print('   cabin put aside:',int(t.sum()),'triangles, back',round(back,2))

def lend(lent,out,P,N,G,part,outside,body,eye,base,H,W,kind,D,T,c):
    """Writes the lent cabin into the parts of this car. Returns the new eye and steering, and which triangles of the car make way."""
    m=json.load(open(f'{lent}/cabin.json')); q=np.load(f'{lent}/cabin.npz'); s=np.load(f'{lent}/steer.npz'); back=c.get('back') or rear_window(P,G,part,kind,eye,H,W); big=kind in('truck','bus'); back=back if big else max(back,float(P[...,0].min())+.62) # not into the tail lamps
    wide,top=profile(D,T,outside&body,back,base,H); V=q['P'].astype(float); e0=np.array(m['eye']); e1=np.array(eye,float)
    fore=np.clip((base-e1[0])/(m['base']-e0[0]),.75,1.25); aft=np.clip((e1[0]-back)/(e0[0]-m['back']),.8,1.2) if not big else 1.; up=1. if big else np.clip(H/m['H'],.92,1.12)
    if c.get('open'): top=lambda x:np.full(np.shape(x),9.) # no roof
    if big: low_=top; roof=float(np.max(low_(np.linspace(e1[0]-.3,e1[0]+.3,7)))); top=lambda x:np.where(np.asarray(x)<base,np.maximum(low_(x),roof),low_(x)) # a windscreen may be missing
    if 'narrow' in c: full=wide; wide=lambda x,y:np.minimum(full(x,y),c['narrow']) # wings that stand apart from the cabin
    lit=lambda y:e1[1]+(y-e0[1])*up
    w0=np.percentile(abs(V[(V[...,1]<e0[1]-.25)&(abs(V[...,0]-e0[0])<.5)][:,2]),98); w1=float(wide(np.array([e1[0]]),np.array([e1[1]-.35]))[0])-.05; side=np.clip(w1/w0,.75,1.3)
    if e0[2]*e1[2]<0: raise SystemExit('the steering wheels are on different sides')
    def put(v):
        x=v[...,0]-e0[0]; r=np.stack([e1[0]+np.where(x>0,x*fore,x*aft),lit(v[...,1]),v[...,2]*side],-1); lim=np.maximum(wide(r[...,0],r[...,1])-.065,.05); r[...,2]=np.clip(r[...,2],-lim,lim); r[...,1]=np.minimum(r[...,1],top(r[...,0])-.05); return r
    R=put(V); n=q['N']/np.array([fore,up,side]); n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9; g=R.mean(1); ok=(g[:,0]>back-.02)&(g[:,0]<base+.3)&(np.linalg.norm(np.cross(R[:,1]-R[:,0],R[:,2]-R[:,0]),axis=1)>1e-8)
    def write(name,t,uv=None): np.concatenate([R[t],n[t],q['U'][t],q['C'][t]],2).astype('<f4').tofile(f'{out}/inner-{name}.f32')
    for pt in np.unique(q['part'][ok&(q['tex']<0)]): write(pt,ok&(q['tex']<0)&(q['part']==pt))
    for im in np.unique(q['tex'][ok&(q['tex']>=0)]): write(f'tex{100+im}',ok&(q['tex']==im)); open(f'{out}/tex{100+im}.webp','wb').write(open(f'{lent}/{im}.webp','rb').read())
    zero=np.zeros((*s['P'].shape[:2],2)); np.concatenate([s['P']*min(side,1.08),s['N'],zero,s['C']],2).astype('<f4').tofile(f'{out}/fine-steer.f32'); hub=put(np.array(m['hub'])[None])[0]; eye=put(e0[None])[0]
    # the lining: the inside of the walls and the roof, a finger's breadth from the sheet metal
    x,y,z=G.T; belt=e1[1]-.22; w=wide(x,y); inside=(x>e1[0]-.6)&(x<base)&(y>.35 if not big else y>e1[1]-.8)&(abs(z)<w-.13)&(y<top(x)-.06)&(part!='paint')
    Y=P[...,1]; inside|=(x>e1[0]-.4)&((P[...,0]>back)&(P[...,0]<base-.1)&(Y>(.35 if not big else e1[1]-.8))&(Y<top(P[...,0])-.1)&(abs(P[...,2])<wide(P[...,0],Y)-.17)).any(1)&~np.isin(part,['paint','glass','lens']) # what reaches into the cabin
    wall=outside&body&~inside&~np.isin(part,['glass','lens'])&(x>back-.35)&(x<base+(.2 if not big else .1))&(P[...,0].max(1)<base+.35)&(y>np.where(x>base-.1,belt+.05,.3 if not big else belt))&(abs(z)<w+.07)&((abs(z)>.62*w)|(y>top(x)-.13)&(x<base-.35))
    mid=np.stack([np.clip(P[wall][...,0],back+.3,base-.5),np.full(P[wall].shape[:2],e1[1]-.1),np.zeros(P[wall].shape[:2])],-1); d=mid-P[wall]; d/=np.linalg.norm(d,axis=2,keepdims=True); low=y[wall]<belt; L=P[wall]+d*np.where(low,.03,.024)[:,None,None]; ln=-N[wall]; ln=np.where((ln*d).sum(2,keepdims=True)<0,-ln,ln)
    grey=np.repeat(np.where(low,.02,c.get('lining',.13))[:,None,None],3,1).repeat(3,2); np.concatenate([L,ln,np.zeros((*L.shape[:2],2)),grey],2).astype('<f4').tofile(f'{out}/lining-cabin.f32')
    if not big: # a mirror under the roof
        at=np.array([e1[0]+.56,0,0]); at[1]=min(float(top(at[:1])[0])-.1,eye[1]+(.13 if not c.get('open') else .02)); box=[]
        for a in range(3):
            for g in(-1,1):
                u,v=[i for i in range(3) if i!=a]; f=np.zeros((4,3)); f[:,a]=g; f[:,u]=[-1,1,1,-1]; f[:,v]=[-1,-1,1,1]; nn=np.zeros(3); nn[a]=g; f=at+f*[.012,.032,.11]; shade=.5 if (a,g)==(0,-1) else .015; box+=[np.r_[f[i],nn,0,0,[shade]*3] for i in(0,1,2,0,2,3)]
        np.array(box,'<f4').tofile(f'{out}/lining-gloss.f32')
    within=(~outside)&(abs(z)<w-.05)&(y<top(x)-.04)&(x>max(back-.1,e1[0]-1.9)) if not big else ~outside
    away=(within|inside)&body&~np.isin(part,['glass','lens','brake','head','amberL','amberR'])&(x>back-.3)&(x<base+.15)&(y>.22 if not big else y>e1[1]-1.2)&(y<H)&(abs(z)<W/2)
    print(f'   cabin of {os.path.basename(lent)}: along {fore:.2f}/{aft:.2f} up {up:.2f} across {side:.2f}, back {back:.2f}, {int(ok.sum())} triangles, lining {int(wall.sum())}'); return [round(float(v),3) for v in eye],dict(at=hub.round(4).tolist(),axes=np.array(m['frame']).round(5).tolist()),away
