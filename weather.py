import bpy,numpy as np,os
rng=np.random.default_rng(108)
n=1024
y,x=np.mgrid[:n,:n]/n
def noise(x,y,f):
    field=rng.random((f,f))
    X=x*f;Y=y*f
    i=X.astype(int)%f;j=Y.astype(int)%f
    a=X%1;b=Y%1
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return (field[j,i]*(1-a)+field[j,(i+1)%f]*a)*(1-b)+(field[(j+1)%f,i]*(1-a)+field[(j+1)%f,(i+1)%f]*a)*b
u=x+noise(x,y,4)*.17
v=y+noise(x,y,5)*.11
a=sum((noise(u,v,6*2**i)-.5)*.59**i for i in range(8))
m=np.clip(.51+a*.91,0,1)
im=bpy.data.images.new("Wind",width=n,height=n,alpha=False)
im.colorspace_settings.name='Non-Color'
im.pixels.foreach_set(np.stack([m,m,m,np.ones_like(m)],axis=2).astype('f').ravel())
im.filepath_raw=os.path.abspath('public/wind.png')
im.file_format='PNG'
im.save()
