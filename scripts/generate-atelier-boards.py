from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(42)
N=2048
out=Path('boards/atelier');out.mkdir(parents=True,exist_ok=True)
def noise(w,h):
    a=Image.fromarray(rng.integers(0,256,(h,w),dtype=np.uint8))
    return np.asarray(a.resize((N,N),Image.Resampling.BICUBIC),dtype=np.float32)/255-.5
y,x=np.mgrid[0:N,0:N].astype(np.float32)
themes=[('ice-classic',(222,236,241),(112,157,181),0,1),('ice-soft',(228,234,235),(157,182,194),0,.55),('walnut-deluxe',(224,190,143),(117,76,48),1,1),('smoked-oak',(207,194,174),(112,101,87),1,.8),('natural-wood',(229,208,174),(170,132,91),1,.32)]
themes += [('emerald',(227,229,214),(84,133,116),2,0.85),('slate',(217,220,223),(133,142,151),3,0.8),('botanical',(238,232,215),(155,168,138),4,0.75),('ruby',(240,223,214),(179,107,112),2,0.8),('royal-blue',(229,226,213),(100,127,169),3,0.8)]
for name,light,dark,wood,strength in themes:
    cloud=noise(12,12)*.55+noise(38,38)*.28+noise(100,100)*.17
    if wood == 4:
        weave=np.sin(x*1.1)*np.sin(y*1.1)*2.5+np.sin(x*1.1)*1.8+np.sin(y*1.1)*1.8
        texture=cloud*18+weave+noise(500,500)*5
    elif wood == 3:
        texture=cloud*35+noise(30,180)*12+noise(400,400)*7
    elif wood == 1:
        warp=noise(9,12)*28+noise(20,25)*7
        grain=np.sin((y+warp)*.38+np.sin(x/170)*1.5)*.12+noise(12,600)*.65+noise(25,150)*.35
        texture=cloud*18+grain*35
    else:
        vein=np.exp(-np.abs(np.sin((x+y*.6)/95+noise(16,16)*5))*18)
        texture=cloud*42+vein*12+noise(220,220)*5
    mask=((x//256+y//256)%2).astype(bool)
    base=np.where(mask[:,:,None],np.array(dark),np.array(light)).astype(np.float32)
    variation=rng.uniform(-3,3,(8,8))
    base+=(texture*strength+variation[(y//256).astype(int),(x//256).astype(int)])[:,:,None]
    im=Image.fromarray(np.uint8(np.clip(base,0,255)))
    im.save(out/(name+'.png'))
    im.save(out/(name+'.webp'),quality=92)
