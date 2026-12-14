"""Reproduce the supplemental CC0 material set from Poly Haven."""
import hashlib, json,subprocess,pathlib
def get(url):
    return subprocess.check_output(['curl','-fsSL','--retry','2',url])
for name,alias in [('grass_ground','meadow'),('white_stucco_02','stucco')]:
    record=json.loads(get('https://api.polyhaven.com/files/'+name))
    for k,target in [('Diffuse','diff'),('nor_gl','normal'),('arm','arm')]:
        spec=record[k]['1k']['jpg']
        data=get(spec['url'])
        assert hashlib.md5(data).hexdigest()==spec['md5']
        pathlib.Path('public/pbr/'+alias+'-'+target+'.jpg').write_bytes(data)
