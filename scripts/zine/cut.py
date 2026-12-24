import cv2,numpy as np
from xerox import *
im=cv2.imread('head.png'); h,w=im.shape[:2]
m=np.full((h,w),cv2.GC_BGD,'u1')
outer=np.array([[375,250],[380,130],[440,70],[540,70],[612,150],[640,260],[620,350],[600,440],[690,470],[790,540],[895,830],[840,875],[840,999],[175,999],[190,890],[130,850],[230,570],[330,500],[430,440],[395,340],[365,300]])
inner=np.array([[400,235],[405,140],[450,95],[530,95],[590,150],[595,240],[590,330],[560,430],[600,470],[740,540],[850,810],[740,850],[760,960],[700,999],[320,999],[290,900],[190,820],[270,580],[420,480],[430,420],[405,330]])
cv2.fillPoly(m,[outer],cv2.GC_PR_FGD); cv2.fillPoly(m,[inner],cv2.GC_FGD)
b=np.zeros((1,65));f=np.zeros((1,65)); cv2.grabCut(im,m,None,b,f,6,cv2.GC_INIT_WITH_MASK)
a=((m==1)|(m==3)).astype('u1')
n,l,s,_=cv2.connectedComponentsWithStats(a); a=(l==1+np.argmax(s[1:,4])).astype('f4')
a=(cv2.GaussianBlur(a,(0,0),3)>.5).astype('f4')
S=1.8; im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC); a=cv2.resize(a,(im.shape[1],im.shape[0]))
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
g=cv2.createCLAHE(2.2,(6,6)).apply(g).astype('f4')/255
g=np.clip(g+1.1*(g-cv2.GaussianBlur(g,(0,0),9)),0,1)
np.save('g.npy',g); np.save('a.npy',a)
out=[]
for thr in (.40,.48,.56):
    x=copy(g,gens=2,blur=1.0,noise=.14,thr=thr,patch=.03)
    bg=np.full_like(x,.06); out.append((x*(a>.5)+bg*(a<=.5))[100:,150:1650])
cv2.imwrite('cut.png',cv2.resize((np.hstack(out)*255).astype('u1'),None,fx=.42,fy=.42,interpolation=cv2.INTER_AREA))
