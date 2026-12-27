"""Brings the first four cars, sorted by sort.py, into the shape that pack-ready.mjs reads.

python3 tools/cars/four.py <folder that sort.py wrote> <folder for the parts>
The donors in LENT must have been put aside by ready.py first.
"""
import json,os,sys
import numpy as np
import cabin as cabins
from ready import dots,seen
SRC,DST=sys.argv[1:3]
lin=lambda h:[(lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)((h>>s&255)/255) for s in(16,8,0)]
# finish and colour of what used to be a part of its own
AS={'paint':('paint',0xffffff),'trim':('skin',0x0a0b0c),'gap':('skin',0x050607),'inner':('skin',0x3a3b3e),'cabin':('cabin',0x57524c),'silver':('skin',0x8b8e90),'chrome':('chrome',0xd5d9dc),'lampBowl':('chrome',0xb9c2c8),'rim':('chrome',0xc4c9cd),'tyre':('skin',0x141416),'dark':('skin',0x0c0d0e),'steer':('steer',0x0a0b0c),
    'glass':('glass',0xffffff),'lens':('lens',0xffffff),'head':('head',0xf5f7f8),'tail':('tail',0x8d0f12),'brake':('brake',0xa81417),'reverse':('reverse',0xe6e6e2),'amberL':('amberL',0xd87414),'amberR':('amberR',0xd87414)}
CARS={'naqsh':(4.48,1.66,1.4,2.509,.919,.288,1.514,[-.1,1.12,-.39],[.6,.93,.12,.33],[[2.19,.42],[-2.3,.72]]),'malibor':(4.93,1.86,1.46,2.852,1.022,.331,1.606,[-.26,1.17,-.37],[.5,.985,.2,.24],[[2.46,.42],[-2.46,.78]]),
    'damdor':(3.485,1.4,1.9,1.869,.928,.282,1.221,[.62,1.42,-.33],[1.31,1.16,.3,.28],[[1.885,.49],[-1.63,.6]]),'tikan':(3.34,1.4,1.395,2.308,.577,.26,1.214,[.05,1.12,-.31],[.625,.925,.12,.25],[[1.74,.4],[-1.62,.6]])}
LENT={'tikan':'vaz2105'} # cars without a cabin of their own, and whose they get
def borrow(id,out,meta):
    names=sorted(f for f in os.listdir(out) if f.startswith('fine-')); raw=[np.fromfile(f'{out}/{f}','<f4').reshape(-1,3,11) for f in names]; part=np.concatenate([[f[5:-4]]*len(r) for f,r in zip(names,raw)]); soup=np.concatenate(raw); P,N=soup[...,:3].astype(float),soup[...,3:6].astype(float)
    D,T=dots(P,.013,np.random.default_rng(1)); outside,_=seen(D,T,np.ones(len(D),bool),len(P),.013); body=np.ones(len(P),bool)
    eye,steering,away=cabins.lend(f'{DST}/../cabins/{LENT[id]}',out,P,N,P.mean(1),part,outside,body,meta['eye'],meta['base'],meta['height'],meta['width'],'car',D,T,{})
    for f in names: t=(part==f[5:-4])&~away; soup[t].astype('<f4').tofile(f'{out}/{f}') if t.any() else os.remove(f'{out}/{f}')
    meta.update(eye=eye,steering=steering,room=9)
for id,(length,width,height,wb,fo,r,track,eye,gauges,plates) in CARS.items():
    out=f'{DST}/{id}'; os.makedirs(out,exist_ok=True); [os.remove(f'{out}/{f}') for f in os.listdir(out)]; got={}; old=json.load(open(f'{SRC}/{id}/meta.json'))
    def put(name,s,color): got.setdefault(name,[]).append(np.concatenate([s[:,:8],np.tile(np.float32(color),(len(s),1))],1).astype('<f4'))
    for f in sorted(os.listdir(f'{SRC}/{id}')):
        if not f.endswith('.f32'): continue
        g,part=f[:-4].split('-'); s=np.fromfile(f'{SRC}/{id}/{f}','<f4').reshape(-1,8); to,hexa=AS[part]; c=lin(hexa)
        if part=='steer': put('fine-steer',s,c); continue
        put(('fine-' if g=='p' else 'wheel0-')+to,s,c)
        if to in('cabin','lens','amberL','amberR'): continue
        put('light-'+(to if to in('paint','glass','brake','head') else 'brake' if to=='tail' else 'skin') if g=='p' else 'lightwheel0-skin',s,c)
    for k,v in got.items(): np.concatenate(v).tofile(f'{out}/{k}.f32')
    meta=dict(name=id,length=length,width=width,height=height,nose=wb/2+fo,wheelbase=wb,radius=r,track=track,axles=[wb/2,-wb/2],eye=eye,base=gauges[0]+.3,room=9,gauges=gauges,steering=old.get('steer'),plates=plates,glow=None,glowback=None,paint=True,hue=[1,1,1])
    if id in LENT: borrow(id,out,meta)
    json.dump(meta,open(f'{out}/meta.json','w'))
