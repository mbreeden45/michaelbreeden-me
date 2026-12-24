from letters import *
import random
R=random.Random(4)
def poly(img,pts,v): cv2.fillPoly(img,[np.array(pts).astype('i4')],v,cv2.LINE_AA)
def fin(name,g,a,w,gens=2,noise=.13,patch=.07,q=None,cut=True):
    l=copy(g.astype('f4'),gens=gens,blur=1.3,noise=noise,patch=patch); print(name,save(name,l,a.astype('f4'),width=w))
# me
g=np.load('g.npy');a=np.load('a.npy'); h,w=g.shape
y=np.mgrid[0:h,0:w][0]/h; thr=.40+.09*np.clip((y-.45)*6,0,1)
x=np.clip(g-thr+.5,0,1).astype('f4'); x=copy(x,gens=2,blur=1.0,noise=.14,patch=.03)
c,_=cv2.findContours((cv2.GaussianBlur(grow(a,13),(0,0),3)>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
al=np.zeros((h,w),'u1'); cv2.fillPoly(al,[cv2.approxPolyDP(max(c,key=len),4,True)],255,cv2.LINE_AA)
lum=np.where(a>.5,x,1); save('me',lum[:h-14],al[:h-14]/255.,width=1300)
# button with burst
S=1200;g=np.ones((S,S));c=S//2
for i in range(64):
    t=i/64*2*np.pi+R.uniform(-.03,.03); r0=R.uniform(365,400); r1=R.uniform(480,590); wd=R.uniform(.012,.034)
    poly(g,[(c+r0*np.cos(t-wd),c+r0*np.sin(t-wd)),(c+r0*np.cos(t+wd),c+r0*np.sin(t+wd)),(c+r1*np.cos(t),c+r1*np.sin(t))],0)
def ring(r,v,e=1.0,dy=0): cv2.ellipse(g,(c,c+dy),(int(r),int(r*e)),0,0,360,v,-1,cv2.LINE_AA)
ring(345,0);ring(322,1);ring(300,0,1,8);ring(272,1,1,-6);ring(258,0,1,-6)
for i in range(26):
    t=np.radians(200+i*4.6); poly(g,[(c+238*np.cos(t),c-6+238*np.sin(t)),(c+238*np.cos(t+.03),c-6+238*np.sin(t+.03)),(c+R.uniform(150,205)*np.cos(t),c-6+R.uniform(150,205)*np.sin(t))],1)
g=wobble(g.astype('f4'),3,40); l=copy(g,gens=2,blur=1.4,noise=.13,patch=.08); save('burst',np.zeros_like(l),1-l,width=900)
# record
S=1400;c=S//2;yy,xx=np.mgrid[0:S,0:S]; r=np.hypot(xx-c,yy-c); t=np.arctan2(yy-c,xx-c)
g=.14+.10*np.sin(r/3.1)+.05*lownoise(S,S,3)
g+=.75*np.clip(np.cos(2*(t-.75))-.72,0,1)*3.2*(.55+.45*np.sin(r/3.1)); g[r<250]=1; g[r<238]=0;g[r<230]=1; g[r<60]=0; g[r<52]=.97
a=(r<690)*(r>52); l=copy(np.clip(g,0,1).astype('f4'),gens=1,blur=.8,noise=.16,patch=.05); save('record',l,a.astype('f4'),width=1000)
# flag
W,H=1500,900;yy,xx=np.mgrid[0:H,0:W].astype('f4'); u=xx/W; v=(yy-120-70*np.sin(u*7+.4)-40*u)/(560+50*np.cos(u*5))
ch=((np.floor(u*9)+np.floor(v*5))%2); sh=.5+.5*np.cos(u*7+.4)
g=np.where(ch>0,1-.55*np.clip(sh-.55,0,1),.0+.35*np.clip(.4-sh,0,1)); a=((v>0)&(v<1)&(u>.015)&(u<.985)).astype('f4')
l=copy(g.astype('f4'),gens=2,blur=1.4,noise=.17,patch=.08); save('flag',np.zeros_like(l),(1-l)*a,width=1300)
# palms
W,H=1500,1500;g=np.zeros((H,W),'f4')
for bx,by,s,lean in ((230,360,1.0,60),(520,700,.7,-40),(1190,240,1.12,-90),(1400,820,.62,40)):
    pts=[(bx+lean*(k/20)**2,by+(H-by)*k/20) for k in range(21)]
    for k in range(20): cv2.line(g,tuple(map(int,pts[k])),tuple(map(int,pts[k+1])),1,int((13+k*.7)*s),cv2.LINE_AA)
    for k in range(2,60): 
        yk=by+(H-by)*k/60; xk=bx+lean*(k/60)**2; cv2.line(g,(int(xk-16*s),int(yk)),(int(xk+16*s),int(yk+9*s)),0,int(4*s)+1,cv2.LINE_AA)
    for f in range(17):
        an=np.radians(-200+f*13.5+R.uniform(-6,6)); ln=R.uniform(190,250)*s; P=[]
        for k in range(13):
            q=k/12; P.append((bx+np.cos(an)*ln*q,by+np.sin(an)*ln*q+190*s*q**2.2))
        for k in range(12):
            cv2.line(g,tuple(map(int,P[k])),tuple(map(int,P[k+1])),1,max(2,int(7*s*(1-k/14))),cv2.LINE_AA)
            for sd in (-1,1):
                d=np.array(P[k+1])-np.array(P[k]); d/=np.linalg.norm(d)+1e-6; n=np.array([-d[1],d[0]])*sd; e=np.array(P[k])+(n*.75+d*.7+np.array([0,.55]))*R.uniform(34,60)*s*np.sin(.35+k/12*2.4)
                poly(g,[np.array(P[k])-d*5*s,np.array(P[k])+d*5*s,e],1)
l=copy(wobble(g,2.5,30),gens=2,blur=1.5,noise=.16,patch=.10,speck=0); save('palms',np.ones_like(l),l,width=1200,crop=False)
# cassette
W,H=1500,950;g=np.zeros((H,W),'f4');A=np.zeros((H,W),'u1')
def rr(img,x0,y0,x1,y1,r,v):
    cv2.rectangle(img,(x0+r,y0),(x1-r,y1),v,-1,cv2.LINE_AA);cv2.rectangle(img,(x0,y0+r),(x1,y1-r),v,-1,cv2.LINE_AA)
    for X in(x0+r,x1-r):
        for Y in(y0+r,y1-r): cv2.circle(img,(X,Y),r,v,-1,cv2.LINE_AA)
rr(A,10,10,W-10,H-10,44,255)
rr(g,34,34,W-34,H-34,30,.9);rr(g,42,42,W-42,H-42,26,0);rr(g,110,96,W-110,680,22,1)
for k in range(3): cv2.line(g,(150,236+k*62),(W-150,236+k*62),0,3)
rr(g,330,420,W-330,630,90,0);rr(g,560,452,W-560,598,10,.95);rr(g,570,462,W-570,588,6,0)
poly(g,[(600,466),(640,466),(690,584),(600,584)],.75)
for X in(440,W-440):
    cv2.circle(g,(X,525),74,1,-1,cv2.LINE_AA);cv2.circle(g,(X,525),54,0,-1,cv2.LINE_AA)
    for k in range(6):
        t=k*np.pi/3+.2; cv2.line(g,(int(X+52*np.cos(t)),int(525+52*np.sin(t))),(int(X+30*np.cos(t)),int(525+30*np.sin(t))),1,12,cv2.LINE_AA)
poly(g,[(300,H-46),(350,730),(W-350,730),(W-300,H-46)],.9);poly(g,[(312,H-46),(359,738),(W-359,738),(W-312,H-46)],0)
for X in(420,W-420,620,W-620): cv2.circle(g,(X,850),19,1,-1,cv2.LINE_AA)
for X,Y in((74,74),(W-74,74),(74,H-74),(W-74,H-74)): cv2.circle(g,(X,Y),15,.95,-1,cv2.LINE_AA)
l=copy(wobble(g,1.6,60),gens=2,blur=1.3,noise=.14,patch=.08); save('cassette',l,A/255.,width=900)
