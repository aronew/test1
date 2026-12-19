#!/usr/bin/env python3
"""
Colour-grades a place's platform art toward its ground (CIE Lab, D65).

The body of each sprite is turned toward the ground's hue and its saturation raised to the ground's; the lights
(bright, saturated pixels) are turned to the ground's glow colour instead, where the place names one. Lightness and
alpha are kept. The numbers in GRADE were measured from each place's terrain.png and plates/ (median hue and chroma of
the lit faces, and the hue of their glow).

    python3 tools/art/grade_platforms.py <in.png> <out.png> <windward-heath|glimmer-hollows|drowned-fen>
"""
import sys
import numpy as np
def srgb_to_lin(c):
    c=c/255.0; return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def lin_to_srgb(c):
    c=np.clip(c,0,1); return np.where(c<=0.0031308,c*12.92,1.055*c**(1/2.4)-0.055)*255
M=np.array([[0.4124564,0.3575761,0.1804375],[0.2126729,0.7151522,0.0721750],[0.0193339,0.1191920,0.9503041]])
Mi=np.linalg.inv(M); WP=np.array([0.95047,1.0,1.08883])
def f(t): return np.where(t>216/24389,np.cbrt(t),(24389/27*t+16)/116)
def fi(t): return np.where(t**3>216/24389,t**3,(116*t-16)/(24389/27))
def rgb2lab(rgb):
    xyz=srgb_to_lin(rgb.astype(np.float64))@M.T/WP; fx,fy,fz=f(xyz[...,0]),f(xyz[...,1]),f(xyz[...,2])
    return np.stack([116*fy-16,500*(fx-fy),200*(fy-fz)],-1)
def lab2rgb(lab):
    fy=(lab[...,0]+16)/116; fx=fy+lab[...,1]/500; fz=fy-lab[...,2]/200
    xyz=np.stack([fi(fx),fi(fy),fi(fz)],-1)*WP; return lin_to_srgb(xyz@Mi.T)
from PIL import Image
GRADE={ # body hue turn (deg), chroma scale, light hue target (deg or None)
 'windward-heath': (19, 1.7, 67),
 'glimmer-hollows': (-2, 1.3, None),
 'drowned-fen': (-28, 1.6, 88),
}
def ss(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1); return t*t*(3-2*t)
def grade(src,dst,place):
    im=np.array(Image.open(src).convert('RGBA')).astype(np.float64); rgb=im[...,:3]; lab=rgb2lab(rgb)
    L,a,b=lab[...,0],lab[...,1],lab[...,2]; C=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))
    dh,s,lt=GRADE[place]
    m=ss(16,30,C)*ss(42,58,L)  # how much a pixel is a light
    if lt is None: dl=np.zeros_like(h)
    else: dl=((lt-h+180)%360)-180
    turn=(1-m)*dh+m*dl; sc=(1-m)*s+m*1.0
    h2=np.radians(h+turn); C2=C*sc
    out=np.stack([L,C2*np.cos(h2),C2*np.sin(h2)],-1)
    o=np.clip(np.round(lab2rgb(out)),0,255)
    res=np.concatenate([o,im[...,3:4]],-1).astype(np.uint8)
    Image.fromarray(res,'RGBA').save(dst)
if __name__ == '__main__':
    grade(sys.argv[1],sys.argv[2],sys.argv[3])
