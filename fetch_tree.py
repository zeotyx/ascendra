"""Fetch the original CC0 Poly Haven tree into a staging directory."""
import hashlib, json, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
name=sys.argv[2] if len(sys.argv)>2 else 'tree_small_02'
root=pathlib.Path(sys.argv[1])
def get(url):
    return subprocess.check_output(['curl','-fsSL','--retry','2',url])
data=json.loads(get('https://api.polyhaven.com/files/'+name))['gltf']['1k']['gltf']
def fetch(item):
    filename,spec=item
    path=root/filename
    assert path.resolve().is_relative_to(root.resolve()) and spec['url'].startswith('https://dl.polyhaven.org/')
    path.parent.mkdir(parents=True,exist_ok=True)
    b=path.read_bytes() if path.exists() else get(spec['url'])
    if hashlib.md5(b).hexdigest()!=spec['md5']:raise ValueError(filename)
    path.write_bytes(b)
    print(filename,len(b))
with ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch,[(name+'.gltf',data),*data['include'].items()]))
