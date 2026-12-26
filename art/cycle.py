import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import icons as I; from icons import *
def drop(R0,d,m,loc=(0,0,0)): # a ball that runs out into a point
    a=math.asin(R0/d); p=[(0,-R0)]+[(R0*math.cos(math.radians(t)),R0*math.sin(math.radians(t))) for t in range(-84,int(math.degrees(a)),6)]+[(R0*math.cos(a),R0*math.sin(a))]
    x0,z0=p[-1]; p+=[(x0*(1-u)**1.12,z0+(d-z0)*u) for u in [i/12 for i in range(1,12)]]+[(0,d)]
    return lathe(p,m,loc=loc)
def seg(a0,a1,m,Rg,r,z): # a rounded piece of the ring
    arc(Rg,a0,a1,r,m,z)
    for a in (a0,a1): ball(r*.9995,m,loc=(Rg*math.cos(R(a)),0,z+Rg*math.sin(R(a))))
def cycle():
    z,Rg,r=1.12,.88,.2; pink,teal,pale=L('#ff2a6d'),L('#00b3a4'),L('#cdbdff')
    seg(56,124,pink,Rg,r,z); seg(-32,24,pale,Rg,r,z); seg(-150,-64,teal,Rg,r,z); seg(156,178,pale,Rg,r,z)
    a=R(-107); ball(.3,L('#ffb300'),loc=(Rg*math.cos(a),-.07,z+Rg*math.sin(a)))
    drop(.34,.76,pink,(0,0,z-.13))
if __name__=='__main__':
    q='-q' in sys.argv; reset(230 if q else 760,24 if q else 96); bright(.62,.5,.28); studio(); cycle(); ground(); camera(target=(0,0,1.1)); shoot('i-cycle'); clean(HERE+'out/i-cycle.png')
