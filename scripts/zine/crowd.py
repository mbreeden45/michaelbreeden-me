# Photocopies the crowd photo for the poster. The source photo is not in the repo.
import cv2,numpy as np
rng=np.random.default_rng(3)
src=cv2.imread('crowd-source.jpg')
K=3;W,H=1080*K,1110*K;s=1.04*1600/2061*K;tx,ty=-300*K,44*K
M=np.float32([[s,0,tx],[0,s,ty]])
# green and blue hold the skin detail that the flash burned out of red
f=src.astype('f4');g=(.5*f[...,0]+.45*f[...,1]+.05*f[...,2])/255
g=cv2.GaussianBlur(g,(0,0),1.3)
g=cv2.warpAffine(g,M,(W,H),flags=cv2.INTER_CUBIC,borderValue=0).clip(0,1)
cl=cv2.createCLAHE(3.0,(8,8)).apply((g*255).astype('u1')).astype('f4')/255
g=.5*g+.5*cl
g=g+1.0*(g-cv2.GaussianBlur(g,(0,0),5*K))+.9*(g-cv2.GaussianBlur(g,(0,0),1.8*K))
g=np.clip((g-.16)/.84,0,1)**1.4
yy,xx=np.mgrid[0:H,0:W].astype('f4')
# let the ceiling fall to toner black behind the title
g*=np.clip((yy/K-400)/110,0,1)**.8
c=4.6*K; t=np.radians(45); u=(xx*np.cos(t)+yy*np.sin(t))*np.pi/c*1.0; v=(-xx*np.sin(t)+yy*np.cos(t))*np.pi/c
d=(np.cos(u)*np.cos(v)+1)/2
x=np.clip((g-(.06+.88*d))*6+.5,0,1)
x=cv2.resize(x.astype('f4'),(W//K,H//K),interpolation=cv2.INTER_AREA)
x=np.clip((x+.06*rng.standard_normal(x.shape)-.5)*1.5+.5,0,1)[...,None]
ink=np.array([20,18,19.]);pap=np.array([237,241,242.])
cv2.imwrite('crowd.webp',(ink*(1-x)+pap*x).astype('u1'))
