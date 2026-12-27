import sys,time,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.parquet as pq
from pyarrow import fs
W,S,E,N=69.112,41.150,69.536,41.430
s3=fs.S3FileSystem(anonymous=True,region='us-west-2')
f=(pc.field('bbox','xmin')<E)&(pc.field('bbox','xmax')>W)&(pc.field('bbox','ymin')<N)&(pc.field('bbox','ymax')>S)
for t in sys.argv[2:]:
    th,ty=t.split('/'); t0=time.time()
    d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=s3,format='parquet')
    tb=d.to_table(filter=f,columns=['id','subtype','class','country','geometry'] if ty=='division_area' else None); pq.write_table(tb,f'{sys.argv[1]}/{ty}.parquet'); print(t,tb.num_rows,round(time.time()-t0),tb.schema.names,flush=True)
