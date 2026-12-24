import numpy as np, cv2, random
from xerox import *
L={
'A':(.8,[[(0,1),(.42,0),(.58,0),(1,1)],[(.18,.68),(.82,.64)]]),
'B':(.72,[[(.08,0),(.08,1)],[(.08,.02),(.7,.05),(.86,.24),(.66,.45),(.08,.5)],[(.66,.47),(.95,.72),(.76,.96),(.08,.98)]]),
'C':(.72,[[(.95,.2),(.7,.02),(.3,.02),(.04,.3),(.04,.7),(.3,.98),(.7,.98),(.96,.8)]]),
'D':(.76,[[(.08,0),(.08,1)],[(.08,.02),(.6,.05),(.95,.36),(.93,.66),(.58,.96),(.08,.98)]]),
'E':(.66,[[(.92,.02),(.08,.02),(.08,.98),(.96,.98)],[(.08,.5),(.78,.48)]]),
'F':(.64,[[(.95,.02),(.08,.02),(.08,1)],[(.08,.5),(.8,.48)]]),
'G':(.76,[[(.94,.2),(.7,.02),(.3,.02),(.04,.3),(.04,.7),(.3,.98),(.72,.98),(.95,.8),(.95,.56),(.55,.56)]]),
'H':(.76,[[(.06,0),(.06,1)],[(.94,0),(.94,1)],[(.06,.52),(.94,.48)]]),
'I':(.22,[[(.5,0),(.5,1)]]),
'J':(.6,[[(.85,0),(.85,.7),(.6,.97),(.25,.97),(.02,.72)]]),
'K':(.76,[[(.06,0),(.06,1)],[(.95,0),(.1,.55),(.98,1)]]),
'L':(.62,[[(.08,0),(.08,.98),(.96,.96)]]),
'M':(.98,[[(.02,1),(.1,0),(.5,.62),(.9,0),(.98,1)]]),
'N':(.78,[[(.06,1),(.06,0),(.94,1),(.94,0)]]),
'O':(.8,[[(.5,.01),(.14,.12),(.03,.5),(.16,.9),(.5,.99),(.86,.88),(.97,.5),(.84,.1),(.5,.01)]]),
'P':(.7,[[(.08,1),(.08,.02),(.72,.04),(.94,.28),(.72,.54),(.08,.56)]]),
'R':(.76,[[(.08,1),(.08,.02),(.7,.04),(.92,.26),(.7,.5),(.08,.54)],[(.4,.54),(.98,1)]]),
'S':(.7,[[(.92,.16),(.66,.02),(.28,.03),(.07,.22),(.26,.45),(.74,.54),(.95,.76),(.7,.97),(.3,.98),(.04,.82)]]),
'T':(.76,[[(0,.03),(1,.03)],[(.5,.03),(.5,1)]]),
'U':(.76,[[(.06,0),(.06,.68),(.3,.97),(.7,.97),(.94,.68),(.94,0)]]),
'V':(.78,[[(0,0),(.5,1),(1,0)]]),
'W':(1.1,[[(0,0),(.24,1),(.5,.35),(.76,1),(1,0)]]),
'X':(.76,[[(0,0),(1,1)],[(1,0),(0,1)]]),
'Y':(.76,[[(0,0),(.5,.52),(1,0)],[(.5,.52),(.48,1)]]),
'Z':(.74,[[(.02,.03),(.95,.03),(.05,.97),(.98,.97)]]),
}
def core(line,H=360,thick=.21,seed=1,jit=.03,rot=5,bob=.05,track=.13,slope=0):
    r=random.Random(seed); T=thick*H; pad=int(H*.55)
    W=int(sum((L[c][0]+track)*H if c!=' ' else .4*H for c in line)+T)+2*pad
    m=np.zeros((int(H*1.0)+2*pad+int(abs(slope)*W),W),'u1'); x=pad+T/2
    for c in line:
        if c==' ': x+=.4*H; continue
        w,st=L[c]; w*=H; a=np.radians(r.uniform(-rot,rot)); hs=r.uniform(.94,1.08); dy=r.uniform(-bob,bob)*H+slope*(x-pad)+(abs(slope)*W if slope<0 else 0)
        cx,cy=x+w/2,pad+H/2+dy
        def P(p):
            px=x+(p[0]+r.uniform(-jit,jit))*w; py=pad+dy+((p[1]+r.uniform(-jit,jit)-.5)*hs+.5)*H
            dx,dyy=px-cx,py-cy; return np.array([cx+dx*np.cos(a)-dyy*np.sin(a),cy+dx*np.sin(a)+dyy*np.cos(a)])
        for s in st:
            pts=[P(p) for p in s]; ws=[T*r.uniform(.86,1.16) for _ in pts]
            for i in range(len(pts)-1):
                p,q=pts[i],pts[i+1]; d=q-p; d/=np.linalg.norm(d)+1e-6; n=np.array([-d[1],d[0]])
                e0=p-d*(ws[i]*.32 if i==0 else 0); e1=q+d*(ws[i+1]*.32 if i==len(pts)-2 else 0)
                sk=d*T*r.uniform(-.12,.12)
                cv2.fillPoly(m,[np.array([e0+n*ws[i]/2+sk,e1+n*ws[i+1]/2-sk,e1-n*ws[i+1]/2+sk,e0-n*ws[i]/2-sk]).astype('i4')],255,cv2.LINE_AA)
                if i>0: cv2.circle(m,tuple(int(v) for v in p),int(ws[i]*.5),255,-1,cv2.LINE_AA)
        x+=w+track*H
    return m.astype('f4')/255
def grow(m,r):
    d=cv2.distanceTransform((m<.5).astype('u1'),cv2.DIST_L2,5); return np.clip(r-d+.5,0,1)
def stack(rows,gap=-.02,align='c',offs=None):
    W=max(r.shape[1] for r in rows); 
    ys=[];y=0
    for r in rows: ys.append(y); y+=r.shape[0]
    return rows
def letter(m,style='threat',H=360,halo=.085,gens=2):
    """returns lum, alpha"""
    m=wobble(m,H*.006,H*.12); W=lambda x:wobble(x,H*.008,H*.10)
    if style=='threat':      # black core, white gap, black outline, white cut edge
        g=W(grow(m,H*.045)); k=W(grow(m,H*.085)); h=cv2.GaussianBlur(grow(m,H*(.085+halo)),(0,0),2)
        lum=np.ones_like(m); lum=lum*(1-k); lum=np.maximum(lum,g); lum=np.minimum(lum,1-m)
    elif style=='bubble':    # white letters, thin line inside, on white cut paper
        k=W(grow(m,H*.028)); h=grow(m,H*(.05+halo)); lum=1-k; lum=np.maximum(lum,m)
    elif style=='solid':     # just black ink
        h=grow(m,H*.03); lum=1-m
    elif style=='white':     # just white paper letters
        h=m; lum=np.ones_like(m)
    lum=copy(lum,gens=gens,blur=1.5,noise=.13,patch=.07)
    if style=='solid': return np.zeros_like(lum),1-lum
    if style=='white':
        t=copy(1-m,gens=gens,blur=1.6,noise=.15,patch=.10); return np.ones_like(lum),1-t
    # scissor cut: simplify the halo contour into straight snips
    c,_=cv2.findContours((h>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    a=np.zeros(m.shape,'u1'); cv2.fillPoly(a,[cv2.approxPolyDP(x,H*.018,True) for x in c],255,cv2.LINE_AA)
    return lum,a.astype('f4')/255
def save(name,lum,alpha,crop=True,width=None,paper=(238,241,243),ink=(18,17,19)):
    if crop:
        ys,xs=np.where(alpha>.05); s=np.s_[max(0,ys.min()-2):ys.max()+3,max(0,xs.min()-2):xs.max()+3]; lum,alpha=lum[s],alpha[s]
    p=np.array(paper,'f4'); i=np.array(ink,'f4')
    rgb=i+(p-i)*lum[...,None]; o=np.dstack([rgb,alpha*255])
    o=np.where(alpha[...,None]<.02,0,o)
    if width: o=cv2.resize(o.astype('f4'),(width,round(o.shape[0]*width/o.shape[1])),interpolation=cv2.INTER_AREA)
    o=np.clip(o,0,255).astype('u1')
    from PIL import Image
    im=Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)); im.save(f'out/{name}.webp',quality=72,alpha_quality=80,method=6); im.save(f'out/{name}.png'); return im.size
