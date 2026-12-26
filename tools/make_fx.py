"""Moving pictures for fire, smoke, explosion and water (folder fx/).
Fire, smoke and explosion: Unity Labs VFX image sequences (CC0), made smaller. Water, sparks and liquids need no pictures: src/fx.js calculates them.
Run: python3 tools/make_fx.py <folder with the unpacked Unity sheets>"""
import sys,os,glob,numpy as np,cv2
from PIL import Image
S=sys.argv[1];O=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'fx')
def sheet(src,out,size,q,cols,rows):
    a=np.asarray(Image.open(glob.glob(S+'/'+src+'/*.tga')[0]).convert('RGBA')).astype('f4');h,w=a.shape[:2];al=a[...,3:]/255
    # colours under transparent points are taken from the neighbours, so that edges have no dark line
    p=np.dstack([a[...,:3]*al,al]);p=cv2.resize(p,size,interpolation=cv2.INTER_AREA);b=cv2.GaussianBlur(p,(0,0),5);A=p[...,3:];c=np.where(A>.02,p[...,:3]/np.maximum(A,.02),b[...,:3]/np.maximum(b[...,3:],1e-3))
    # empty border of each frame, so frames do not mix
    fw,fh=size[0]//cols,size[1]//rows;al=(A[...,0]*255);
    for i in range(cols):al[:,i*fw]=al[:,i*fw+fw-1]=0
    for j in range(rows):al[j*fh]=al[j*fh+fh-1]=0
    Image.fromarray(np.dstack([np.clip(c,0,255),al]).astype('u1')).save(O+'/'+out,quality=q,alpha_quality=80,method=6);print(out,os.path.getsize(O+'/'+out)//1024,'KB')
sheet('Flame02','flame.webp',(2048,1024),72,16,4)
sheet('WispySmoke01','smoke.webp',(1024,1024),70,8,8)
sheet('Explosion02HD','explosion.webp',(1280,1280),74,5,5)
