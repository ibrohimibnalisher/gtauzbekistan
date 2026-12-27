"""Rewrites the old "specular and glossiness" materials of downloaded .glb files into those that ready.py and three.js read.

python3 -I tools/cars/convert.py <folder with .glb files> <folder for the new ones>
"""
import glob,json,os,struct,sys

def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[20+n+8:]

def save(p,j,data):
    s=json.dumps(j).encode(); s+=b' '*(-len(s)%4); data=bytes(data)+b'\0'*(-len(data)%4)
    with open(p,'wb') as f: f.write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(data))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(data),b'BIN\0')+data)

def fix(j):
    for m in j.get('materials',[]):
        e=m.get('extensions',{}).pop('KHR_materials_pbrSpecularGlossiness',None)
        if not e: continue
        spec=max(e.get('specularFactor',[1,1,1])); p={'baseColorFactor':e.get('diffuseFactor',[1,1,1,1]),'metallicFactor':0.0 if spec<.5 or 'diffuseTexture' in e else .6,'roughnessFactor':max(.08,1-e.get('glossinessFactor',1))}
        if 'diffuseTexture' in e: p['baseColorTexture']=e['diffuseTexture']
        m['pbrMetallicRoughness']=p
    for k in('extensionsUsed','extensionsRequired'):
        if k in j: j[k]=[x for x in j[k] if 'SpecularGloss' not in x]

src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
for f in glob.glob(os.path.join(src,'*.glb')): j,b=load(f); fix(j); save(os.path.join(dst,os.path.basename(f)),j,b)
