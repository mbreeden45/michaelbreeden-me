import numpy as np, cv2
rng=np.random.default_rng(7)
def lownoise(h,w,scale,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    n=r.standard_normal((max(2,int(h/scale)+2),max(2,int(w/scale)+2))).astype('f4')
    n=cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC); return n/ (n.std()+1e-6)
def wobble(g,amp,scale):
    h,w=g.shape; y,x=np.mgrid[0:h,0:w].astype('f4')
    return cv2.remap(g,x+amp*lownoise(h,w,scale),y+amp*lownoise(h,w,scale),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def copy(g,gens=2,blur=1.4,noise=.10,thr=.5,patch=.05,speck=.00012):
    """g: 0 black .. 1 white. Each generation blurs, adds toner noise and re-thresholds."""
    h,w=g.shape
    for i in range(gens):
        g=cv2.GaussianBlur(g,(0,0),blur)
        g=g+noise*cv2.GaussianBlur(rng.standard_normal((h,w)).astype('f4'),(0,0),.8)*1.6+patch*lownoise(h,w,38)
        g=np.clip((g-thr)*5+.5,0,1).astype('f4')
    s=cv2.GaussianBlur((rng.random((h,w))<speck).astype('f4'),(0,0),1.1)
    g=np.clip(g-np.clip(s*9,0,1),0,1)
    return g
