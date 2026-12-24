from letters import *
from PIL import Image
B='/home/user/michaelbreeden-me/public/builds/'
for n,thr in (('gf-beer',.62),('tickets',.55),('mileage',.72),('agentforce',.17)):
    im=np.array(Image.open(B+n+'.webp').convert('L').resize((1500,938),3)).astype('f4')/255
    g=im+.9*(im-cv2.GaussianBlur(im,(0,0),6)); g=np.clip(g-thr+.5,0,1).astype('f4')
    l=copy(g,gens=1,blur=.8,noise=.16 if n!='agentforce' else .07,patch=.04 if n!='agentforce' else .012); print(save('x-'+n,l,np.ones_like(l),width=900,crop=False))
# textures
S=700; n=lownoise(S,S,90)*.5+lownoise(S,S,14)*.3
def tile(x):
    k=90; w=np.linspace(0,1,k)
    x[:,:k]=x[:,:k]*w+x[:,-k:]*(1-w); x=x[:,:-k]; x[:k]=x[:k]*w[:,None]+x[-k:]*(1-w[:,None]); return x[:-k]
st=cv2.GaussianBlur(rng.standard_normal((S,S)).astype('f4'),(0,0),sigmaX=26,sigmaY=.6); st/=st.std()
gr=rng.standard_normal((S,S)); b=22+3.2*n+2.6*st+4*gr; b=tile(b); sp=rng.random(b.shape)<.0007; b=np.where(cv2.GaussianBlur(sp.astype('f4'),(0,0),.8)>.12,190,b)
Image.fromarray(np.clip(b,0,255).astype('u1')).save('out/toner.webp',quality=60)
p=240+1.6*n+2.2*rng.standard_normal((S,S)); p=tile(p); sp=rng.random(p.shape)<.0005; p=np.where(cv2.GaussianBlur(sp.astype('f4'),(0,0),.7)>.14,60,p)
Image.fromarray(np.clip(p,0,255).astype('u1')).save('out/paper.webp',quality=60)
# fold creases (white scratches, transparent)
def crease(W,H,vs,hs,name):
    a=np.zeros((H,W),'f4')
    for v in vs:
        x=v*W+np.cumsum(rng.normal(0,.35,H)); inten=np.clip(.45+.5*lownoise(1,H,60)[0,:H],0,1)
        for yy in range(H): a[yy,int(np.clip(x[yy],1,W-3)):int(np.clip(x[yy],1,W-3))+(3 if rng.random()<.25 else 2)]=inten[yy]*rng.uniform(.4,1)
    for h in hs:
        y=h*H+np.cumsum(rng.normal(0,.3,W)); inten=np.clip(.45+.5*lownoise(1,W,60)[0,:W],0,1)
        for xx in range(W): a[int(np.clip(y[xx],1,H-3)):int(np.clip(y[xx],1,H-3))+(3 if rng.random()<.25 else 2),xx]=inten[xx]*rng.uniform(.4,1)
        for v in vs:
            cx,cy=int(v*W),int(h*H); Y,X=np.mgrid[0:H,0:W]; d=np.hypot(X-cx,Y-cy); a=np.maximum(a,((d<26)&(rng.random((H,W))<np.exp(-d/9))).astype('f4'))
    o=np.dstack([np.full((H,W,3),238,'u1'),(np.clip(a,0,1)*230).astype('u1')]); Image.fromarray(o,'RGBA').save(f'out/{name}.webp',quality=70,method=6)
crease(900,1400,[.5],[.25,.5,.75],'crease-p'); crease(1600,900,[.25,.5,.75],[.5],'crease-l')
