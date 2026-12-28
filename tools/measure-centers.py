from PIL import Image
import numpy as np
for name,scale,box in [('opener-desktop',1,(0,150,1440,750)),('opener-mobile',2,(0,250,390,600))]:
 im=np.array(Image.open(f'docs/screenshots/{name}.png').convert('RGB')).astype(int)
 W,H=im.shape[1],im.shape[0]
 scale=H/844 if 'mobile' in name else 1
 x0,y0,x1,y1=[int(v*scale) for v in box]
 r,g,b=im[:,:,0],im[:,:,1],im[:,:,2]
 # ink is neutral dark; red disk has high R
 mask=(r<90)&(g<90)&(b<90)
 sub=mask[y0:y1,x0:x1]
 rows=sub.sum(axis=1)
 # contiguous rows with dark pixels
 bands=[]; s=None
 for i,c in enumerate(rows):
  if c>0 and s is None: s=i
  if c==0 and s is not None:
   if i-s>2: bands.append((y0+s,y0+i-1))
   s=None
 if s is not None: bands.append((y0+s,y0+len(rows)-1))
 print(name)
 for (a,bb) in bands:
  cols=np.where(mask[a:bb+1,x0:x1].any(axis=0))[0]
  if len(cols)==0: continue
  l,rr=x0+cols.min(),x0+cols.max()
  print('  y',a/scale,bb/scale,'x',l/scale,rr/scale,'cx',round((l+rr)/2/scale,1),'W',W/scale,'offset',round((l+rr)/2/scale-W/scale/2,1))


