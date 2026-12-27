"""Sorts the triangles of the four downloaded cars into the parts of src/car/body.ts.

python3 tools/cars/sort.py <folder with the .glb files> <folder for the parts>, then node tools/cars/pack.mjs <folder with the parts>.
README.md names the models and their authors.
"""
from model import *
def area(P): return np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2
def cen(P): return P.mean(1)
def hubs(P):
    # wheel centres from the tyres: [front/rear][z>0]
    c=cen(P); out={}
    for fx in(1,-1):
        for s in(1,-1):
            q=P[(np.sign(c[:,0])==fx)&(np.sign(c[:,2])==s)].reshape(-1,3); out[fx,s]=((q.min(0)+q.max(0))/2,(q[:,0].max()-q[:,0].min())/2,q[:,2].min(),q[:,2].max())
    return out
def outward(P,N,zm=0):
    """Turns loose sheets that were modelled inside out."""
    l=comps(P)*2; c=cen(P); l+=c[:,2]>zm; ax=np.stack([np.clip(c[:,0],-1.2,.9),np.full(len(c),.75),np.zeros(len(c))],1)
    f=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); v=(f*(c-ax)).sum(1); neg=(np.bincount(l,v)<0)[l]
    P=P.copy(); N=N.copy(); P[neg]=P[neg][:,::-1]; N[neg]=-N[neg][:,::-1]; return P,N
def arch(c,P):
    """Which triangles line the wheel houses."""
    g=cen(P); t=np.zeros(len(P),bool)
    for (h,R,_,_) in c.h.values(): t|=(np.hypot(g[:,0]-h[0],g[:,1]-h[1])<R*1.45)&(abs(g[:,2]-h[2])<.35)&(abs(g[:,2]-c.zm)<abs(h[2]-c.zm)+.02)
    return t
class Car:
    def __init__(s,n,tyre):
        s.n=n; s.o=normed(n); T=np.concatenate([q[2] for q in s.o if tyre(q)]); s.h=hubs(T); s.parts={}; s.wheel={}; s.uv={}
        s.xf=(s.h[1,1][0][0]+s.h[1,-1][0][0])/2; s.xr=(s.h[-1,1][0][0]+s.h[-1,-1][0][0])/2; s.mid=(s.xf+s.xr)/2; s.zm=(s.h[1,1][0][2]+s.h[1,-1][0][2])/2; s.R=s.h[1,1][1]
        print(n,'wheelbase',round(s.xf-s.xr,3),'R',[round(h[1],3) for h in s.h.values()],'hub y',[round(h[0][1],3) for h in s.h.values()],'z',[(round(h[2],3),round(h[3],3)) for h in s.h.values()])
    def put(s,k,P,N,U=None):
        if len(P): s.parts.setdefault(k,[]).append((P-[s.mid,0,s.zm],N,np.zeros((len(P),3,2)) if U is None else U))
    def wheels(s,P,N,kind):
        """Takes out what turns with a wheel; returns the rest."""
        l=comps(P); keep=np.ones(len(P),bool)
        v=P.reshape(-1,3); L=np.repeat(l,3); n=l.max()+1
        lo=np.full((n,3),9.);hi=np.full((n,3),-9.); np.minimum.at(lo,L,v); np.maximum.at(hi,L,v)
        for key,(c,R,z0,z1) in s.h.items():
            ins=(lo[:,0]>c[0]-R*1.03)&(hi[:,0]<c[0]+R*1.03)&(lo[:,1]>c[1]-R*1.03)&(hi[:,1]<c[1]+R*1.03)&(lo[:,2]>min(z0,z1)-.07)&(hi[:,2]<max(z0,z1)+.05)
            t=ins[l]; keep&=~t
            if key==(1,1) and t.any(): s.wheel.setdefault(kind,[]).append((P[t]-[c[0],c[1],(z0+z1)/2],N[t],np.zeros((t.sum(),3,2))))
        return keep
    def sides(s,k,P,N):
        z=cen(P)[:,2]-s.zm; s.put(k+'L',P[z<0],N[z<0]); s.put(k+'R',P[z>=0],N[z>=0])
def steering(c,near,parts=('cabin',)):
    """Takes the steering wheel, the pieces whose middle is `near`, out of the cabin and lays it flat around its own axis."""
    got=[]
    for part in parts:
        P,N,U=[np.concatenate([q[i] for q in c.parts[part]]) for i in range(3)]; l=comps(P); t=np.zeros(len(P),bool)
        for k in range(l.max()+1):
            q=P[l==k].reshape(-1,3); lo,hi=q.min(0),q.max(0); m=(lo+hi)/2
            if np.abs(m-near).max()<.09 and .15<(hi-lo).max()<.45: t|=l==k
        got.append((P[t],N[t])); c.parts[part]=[(P[~t],N[~t],U[~t])]
    P=np.concatenate([g[0] for g in got]); N=np.concatenate([g[1] for g in got]); v=P.reshape(-1,3); L=comps(P); big=v[np.repeat(L==np.bincount(L).argmax(),3)]
    w=np.linalg.svd(big-big.mean(0),full_matrices=False)[2][2]; w=w if w[0]<0 else -w; side=np.array([0,0,1.]); side-=w*side@w; side/=np.linalg.norm(side); up=np.cross(w,side); M=np.stack([side,up,w]) # rows: the wheel's own x, y and z
    b=(big@M.T); mid=(b.min(0)+b.max(0))/2@M; print('steering wheel',mid.round(3),'axis',w.round(3),len(P)); c.steer=dict(at=mid.tolist(),axes=M.tolist()); c.wheel['steer']=[((P-mid)@M.T,N@M.T,np.zeros((len(P),3,2)))]
def clip(P,N,ax,v):
    """Splits triangles at a plane; returns (below, above)."""
    A=([],[])
    for p,n in zip(P,N):
        d=p[:,ax]-v
        for side in(0,1):
            e=-d if side==0 else d; pts=[];ns=[]
            for i in range(3):
                j=(i+1)%3
                if e[i]>=0: pts.append(p[i]);ns.append(n[i])
                if (e[i]>=0)!=(e[j]>=0): t=e[i]/(e[i]-e[j]); pts.append(p[i]+(p[j]-p[i])*t); ns.append(n[i]+(n[j]-n[i])*t)
            for i in range(1,len(pts)-1): A[side].append(([pts[0],pts[i],pts[i+1]],[ns[0],ns[i],ns[i+1]]))
    return [(np.array([a[0] for a in q]).reshape(-1,3,3),np.array([a[1] for a in q]).reshape(-1,3,3)) for q in A]
def malibu():
    c=Car('malibu',lambda q:q[0]=='malibutyre' and '.001' not in q[1]); X=c.mid
    for m,nm,P,N,U in c.o:
        if 'wheel' in nm:
            if nm.startswith('front right') and P[...,2].mean()>0 and '.00' not in nm: c.wheels(P,N,{'malibutyre':'tyre','white':'rim','malibuchrome':'rim','malibu_blackmetal':'dark'}[m])
            continue
        g=cen(P); x,y,z=g[:,0],g[:,1],abs(g[:,2])
        if m=='malibupaint': c.put('paint',P,N)
        elif m in('malibuchrome','malibu_blackmetal','malibu_rim'):
            l=comps(P); keep=np.ones(len(P),bool)
            for k in range(l.max()+1):
                t=l==k; q=P[t].reshape(-1,3); lo,hi=q.min(0),q.max(0)
                if (hi-lo).max()<.2 and ((2.25<lo[0]<2.4 and .6<lo[1]<.63 and max(abs(lo[2]),abs(hi[2]))<.07 and hi[1]>.7) or (lo[0]>2.2 and abs(hi[2]+lo[2])<.06 and (lo[1]+hi[1])/2>.55) or (hi[0]<-2.1 and lo[1]>.75) and abs((lo[2]+hi[2])/2)<.57 or (abs(lo[2])>.8 and (hi[0]-lo[0])<.2 and .55<(lo[1]+hi[1])/2<.85 and lo[0]>0.2 and hi[2]-lo[2]<.03)): keep&=~t
            c.put('chrome' if m!='malibu_blackmetal' else 'trim',P[keep],N[keep])
        elif m=='malibured': c.put('tail',P,N)
        elif m=='tled': c.put('brake',P,N)
        elif m=='material': c.put('head',P,N)
        elif m=='malibuorange': c.sides('amber',P,N)
        elif m=='malibuleather': c.put('cabin',P,N)
        elif m=='malibuglass': t=((x>1.7)&(y<.85))|((x<-1.95)&(y<.95)); c.put('lens',P[t],N[t]); c.put('glass',P[~t],N[~t])
    steering(c,[.37,.9,-.366])
    return c
def damas():
    c=Car('damas1',lambda q:q[0]=='.001')
    M={'material':'chrome','material_2':'tail','material_11':'reverse','material_12':'brake','.001':'tyre','material_3':'paint','material_4':'cabin','material_6':'cabin','material_7':'trim','material_8':'silver','material_10':'trim','material_13':'lampBowl','material_14':'gap','material_15':'rim'}
    for m,nm,P,N,U in c.o:
        if m in('material_5','material_8','material_7'): P,N=outward(P,N,c.zm)
        g=cen(P); x,y,z=g[:,0],g[:,1],abs(g[:,2])
        if m in('.001','material_15','material_7'):
            k=c.wheels(P,N,{'material_7':'dark'}.get(m,M[m])); P,N=P[k],N[k]; c.put('trim' if m!='.001' else 'gap',P,N)
        elif m=='material_5': t=(x>1.2)&(y<.95); c.put('lens',P[t],N[t]); c.put('glass',P[~t],N[~t])
        elif m=='material_9': c.sides('amber',*outward(P,N,c.zm))
        elif m=='material_13':
            l=comps(P)
            for k in range(l.max()+1):
                t=l==k; q=P[t].reshape(-1,3); lo,hi=q.min(0),q.max(0)
                if lo[0]>1 and lo[1]>.7: r=q[abs(q[:,2])<.435]; mc=(r.min(0)+r.max(0))/2; d=np.hypot(g[t][:,1]-mc[1],abs(g[t][:,2])-abs(mc[2]))<.042; c.put('head',P[t][d],N[t][d]); c.put('lampBowl',P[t][~d],N[t][~d])
                else: c.put('lampBowl',P[t],N[t])
        elif m in('material_3','material_4'):
            t=arch(c,P)
            if m=='material_3': P,N=outward(P,N,c.zm)
            c.put('gap',P[t],N[t]); c.put(M[m],P[~t],N[~t])
        else: c.put(M[m],*outward(P,N,c.zm))
    steering(c,[1.17,1.117,-.331])
    return c
def tlamp(c,P,N):
    P,N=outward(P,N,c.zm); zc=c.zm; q=P.copy(); q[...,2]=abs(q[...,2]-zc)
    for s in(1,-1):
        t=np.sign(cen(P)[:,2]-zc)==s; p,n=P[t],N[t]; edge=.555
        A,B=clip(p,n,2,zc+s*edge); inner,outer=(A,B) if s>0 else (B,A)
        c.put('amber'+('R' if s>0 else 'L'),*outer); c.put('lens',*inner); v=inner[0].reshape(-1,3); lo,hi=v.min(0),v.max(0)
        back=inner[0]-[.03,0,0]; c.put('lampBowl',back,inner[1]); m=[0,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2]
        # the bulb: a flat disc standing in the bowl
        near=v[np.argsort(np.hypot(v[:,1]-m[1],v[:,2]-m[2]))[:12],0].mean(); T=np.linspace(0,2*np.pi,29); R=.045
        d=np.array([[[near-.012,m[1],m[2]],[near-.012,m[1]+R*np.cos(a),m[2]+R*np.sin(a)],[near-.012,m[1]+R*np.cos(b),m[2]+R*np.sin(b)]] for a,b in zip(T[:-1],T[1:])]); c.put('head',d,np.tile([1.,0,0],(len(d),3,1)))
def ttail(c,P,N):
    P,N=outward(P,N,c.zm); y=P[...,1]; lo,hi=y.min(),y.max()
    a,r=clip(P,N,1,lo+(hi-lo)*.24); b,r=clip(*r,1,lo+(hi-lo)*.5); t,u=clip(*r,1,lo+(hi-lo)*.74); c.put('reverse',*a); c.put('brake',*b); c.put('tail',*t); c.sides('amber',*u)
def tico():
    c=Car('tico',lambda q:q[0]=='Tires'); hub=c.h[1,1][0][1]; o=[]
    for m,nm,P,N,U in c.o: # the model sits lower than the real car, whose roof is at 1.395 m
        if m not in('Tires','Rims'): P=P.copy(); N=N/[1,1.08,1]; N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-12; P[...,1]=hub+(P[...,1]-hub)*np.where(P[...,1]>hub,1.08,1)
        o.append((m,nm,P,N,U))
    c.o=o
    for m,nm,P,N,U in c.o:
        g=cen(P); x,y,z=g[:,0],g[:,1],abs(g[:,2])
        if m in('Tires','Rims'): k=c.wheels(P,N,'tyre' if m=='Tires' else 'rim'); P,N=P[k],N[k]; c.put('trim',P,N)
        elif m=='RandomColor_3': k=c.wheels(P,N,'dark'); P,N=outward(P[k],N[k],c.zm); t=arch(c,P); c.put('gap',P[t],N[t]); c.put('paint',P[~t],N[~t])
        elif m=='RandomColor_4': c.put('glass',P,N)
        elif m=='RandomColor_5': t=x>.8; c.put('trim',P[t],N[t]); c.put('cabin',P[~t],N[~t])
        elif m.startswith('s_MLV'): tlamp(c,P,N)
        elif m.startswith('222'): ttail(c,P,N)
        else: c.put('trim',P,N)
    return c
def islands(P,U):
    """The Nexia is one mesh with one photo of a rusty car on it. Returns the patches of that photo and the middle colour of each triangle."""
    T=picture('nexia',3); cs=[]
    for a in np.linspace(.05,.9,5):
        for b in np.linspace(.05,.95-a if a<.9 else .05,4):
            w=np.array([a,b,1-a-b]); u=(U*w[None,:,None]).sum(1); cs.append(T[np.clip((u[:,1]%1*1024).astype(int),0,1023),np.clip((u[:,0]%1*1024).astype(int),0,1023)])
    key=np.concatenate([np.round(P*2000),np.round(U*4096)],2).reshape(-1,5).astype(np.int64); return groups(key),np.median(cs,0)
def nexia():
    c=Car('nexia',lambda q:q[0]=='Wheel')
    for m,nm,P,N,U in c.o:
        g=cen(P); x,y,z=g[:,0],g[:,1],abs(g[:,2])
        if m=='Wheel':
            if nm!='Tire_Low.002_Wheel_0': continue
            h,R,z0,z1=c.h[1,1]; r=np.hypot(g[:,0]-h[0],g[:,1]-h[1]); t=r>R*.66
            for k,s in(('tyre',t),('rim',~t)): c.wheel.setdefault(k,[]).append((P[s]-[h[0],h[1],(z0+z1)/2],N[s],np.zeros((s.sum(),3,2))))
        elif nm.startswith('Plane.001_G'): c.put('lens',P,N)
        elif m=='Glass': t=y<.62; c.put('chrome',P[t],N[t]); c.put('glass',P[~t],N[~t])
        elif nm.startswith('Disk'): c.put('gap',P,N)
        else:
            l,col=islands(P,U); a=area(P)*2; main=comps(P); n=l.max()+1; w=np.bincount(l,a,n)+1e-12
            blue=np.bincount(l,a*(col[:,2]>col[:,0]+4),n)/w; lum=np.bincount(l,a*col.mean(1),n)/w; mx=np.array([np.bincount(l,a*g[:,i],n)/w for i in range(3)]).T
            cls=[]
            for k in range(n):
                X,Y,Z=mx[k][0],mx[k][1],abs(mx[k][2]); 
                if k in(35,36): r='lamp'
                elif X>1.9 and .56<Y<.76 and Z>.36: r='bowl'
                elif blue[k]>.4 : r='trim' if .4<X<1.1 and .8<Y<1.06 and Z<.6 and w[k]<.03 else 'paint'
                elif X>1.95 and .56<Y<.74 and Z<=.36: r='chrome' if lum[k]>110 else 'gap'
                elif lum[k]>125 and Y>.4 and (X>1.4 or X<-1.4 or Z>.8): r='chrome'
                elif Y<.5 and Z<.6 and -2.0<X<2.0: r='gap'
                elif Z<.76 and Y>.4 and -1.7<X<1.05 and lum[k]<60: r='cabin'
                else: r='trim'
                cls.append(r)
            cls=np.array(cls)[l]
            for r in set(cls):
                t=cls==r
                if r=='lamp':
                    (lp,ln),(up,un)=clip(P[t],N[t],1,.845); (a0,b0),(a1,b1)=clip(lp,ln,1,.775); c.put('brake',a0,b0); c.put('tail',a1,b1); c.sides('amber',up,un)
                elif r=='bowl':
                    ll=main[t]; pt,nt=P[t],N[t]; sz=np.array([np.ptp(pt[ll==q].reshape(-1,3),0).max() for q in ll]); s=sz<.09; c.put('head',pt[s],nt[s]); c.put('lampBowl',pt[~s],nt[~s])
                else: c.put(r,P[t],N[t])
    steering(c,[.434,.895,-.392])
    return c
if __name__=='__main__':
    import json,os
    for id,f in(('malibor',malibu),('damdor',damas),('tikan',tico),('naqsh',nexia)):
        c=f(); d=f'{sys.argv[2]}/{id}'; os.makedirs(d,exist_ok=True); [os.remove(d+'/'+x) for x in os.listdir(d)]
        A=np.concatenate([q[0].reshape(-1,3) for v in c.parts.values() for q in v]); meta=dict(wheelbase=c.xf-c.xr,R=c.R,track=c.h[1,1][0][2]-c.h[1,-1][0][2],lo=A.min(0).tolist(),hi=A.max(0).tolist(),steer=getattr(c,'steer',None))
        for g,D in(('p',c.parts),('w',c.wheel)):
            for k,v in D.items():
                P,N,U=[np.concatenate([q[i] for q in v]) for i in range(3)]; fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); ok=np.linalg.norm(fn,axis=1)>1e-9; P,N,U,fn=P[ok],N[ok],U[ok],fn[ok]; bad=(fn*N.sum(1)).sum(1)<0; P[bad]=P[bad][:,::-1]; N[bad]=N[bad][:,::-1]; U[bad]=U[bad][:,::-1]
                np.concatenate([P.reshape(-1,3),N.reshape(-1,3),U.reshape(-1,2)],1).astype('<f4').tofile(f'{d}/{g}-{k}.f32'); print('  ',g,k,len(P),'flipped',int(bad.sum()))
        json.dump(meta,open(d+'/meta.json','w')); print(meta)
