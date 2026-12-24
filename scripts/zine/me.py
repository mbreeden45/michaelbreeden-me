from letters import *
g0=cv2.cvtColor(cv2.imread('head.png'),cv2.COLOR_BGR2GRAY)
a=np.load('a.npy'); S=3.2
# chest-up crop so the face is large
x0,x1,y0,y1=130,900,60,790
g=cv2.resize(g0[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_LANCZOS4).astype('f4')/255
A=cv2.resize(a,(1000,1000))[y0:y1,x0:x1]; A=cv2.resize(A,(g.shape[1],g.shape[0]),interpolation=cv2.INTER_CUBIC); A=(cv2.GaussianBlur(A,(0,0),4)>.5).astype('f4')
h,w=g.shape; yy,xx=np.mgrid[0:h,0:w].astype('f4')
# lift the cap shadow across the face only
fx,fy=(500-x0)*S,(320-y0)*S; f=np.exp(-(((xx-fx)/(120*S))**2+((yy-fy)/(120*S))**2)**2)
lift=g**.62; g1=g*(1-f)+lift*f
cl=cv2.createCLAHE(2.0,(5,5)).apply((np.clip(g1,0,1)*255).astype('u1')).astype('f4')/255
g1=.45*g1+.55*cl; g1=g1+.8*(g1-cv2.GaussianBlur(g1,(0,0),7)); g1=np.clip((g1-.10)/.74,0,1)
def halftone(g,cell,ang=45):
    t=np.radians(ang); u=(xx*np.cos(t)+yy*np.sin(t))*np.pi/cell; v=(-xx*np.sin(t)+yy*np.cos(t))*np.pi/cell
    s=(np.cos(u)*np.cos(v)+1)/2; return np.clip((g-(.06+.88*s))*6+.5,0,1).astype('f4')
opts={}
opts['dots']=halftone(g1,9.5)
gr=cv2.GaussianBlur(rng.standard_normal((h,w)).astype('f4'),(0,0),1.5); gr/=gr.std()
opts['grain']=np.clip((g1-.47+.17*gr)*5+.5,0,1)
opts['mix']=np.clip(.0+np.where(g1<.2,np.clip(g1*2-.0,0,1)*0,halftone(g1,8)),0,1)
c,_=cv2.findContours((cv2.GaussianBlur(grow(A,20),(0,0),4)>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
al=np.zeros((h,w),'u1'); cv2.fillPoly(al,[cv2.approxPolyDP(max(c,key=len),6,True)],255,cv2.LINE_AA)
r=[]
for k,x in opts.items():
    x=cv2.GaussianBlur(x.astype('f4'),(0,0),.8); x=np.clip((x+.10*rng.standard_normal((h,w)).astype('f4')+.05*lownoise(h,w,50)-.5)*3+.5,0,1).astype('f4')
    lum=np.where(A>.5,x,1).astype('f4'); print(k,save('me-'+k,lum,al/255.,width=1400)); r.append(np.where(al>127,lum,.07))
cv2.imwrite('me.png',cv2.resize((np.hstack(r)*255).astype('u1'),None,fx=.27,fy=.27,interpolation=cv2.INTER_AREA))
