# The bell for notifications: blue lacquer with gold, and a red ball that says "something new". Also the small one-color picture that Android shows at the top of the screen.
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys; sys.path.insert(0,HERE)
from pieces import *
def soft(P,n=9): # a smooth line through the points
    o=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for k in range(n): t=k/n; o.append(tuple(max(0,.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3)) for j in (0,1)))
    return o+[P[-1]]
def i_bell():
    out=soft([(0,1.62),(.17,1.60),(.34,1.53),(.47,1.40),(.545,1.22),(.58,1.02),(.605,.82),(.65,.64),(.74,.48),(.86,.37),(.935,.30),(.955,.235),(.93,.17),(.87,.145)]); inn=soft([(.87,.145),(.80,.17),(.70,.32),(.58,.52),(.52,.80),(.48,1.10),(.34,1.34),(0,1.42)])
    o=[lathe(out+inn[1:],L('#0b5cff',r=.2)), ring(.80,.030,GOLD(),loc=(0,0,.435)), ring(.135,.048,GOLD(),loc=(0,0,1.72),rot=(90,0,0)), ball(.235,GOLD(),loc=(0,0,-.03))]
    turn(o,(10,-15,0),(-.02,0,.33),1.0); ball(.27,L('#ff2745',r=.18),loc=(.45,-.62,1.64))
ICONS['bell']=(i_bell,dict(target=(.0,0,1.02),dist=6.5,az=-14,el=3))
def badge(px=96): # only its shape counts: Android paints it in one color
    from PIL import Image,ImageDraw
    k=8; n=px*k; m=Image.new('L',(n,n),0); d=ImageDraw.Draw(m); u=n/24
    P=[(4.6,17.2),(5.9,15.2),(6.3,12.6),(6.5,9.6),(7.4,6.9),(9.6,5.1),(12,4.6),(14.4,5.1),(16.6,6.9),(17.5,9.6),(17.7,12.6),(18.1,15.2),(19.4,17.2)]; Q=[]
    for i in range(len(P)-1):
        a,b,c,e=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for s in range(12): t=s/12; Q.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-e[j])*t*t+(3*b[j]-a[j]-3*c[j]+e[j])*t**3)*u for j in (0,1)))
    d.polygon(Q+[(P[-1][0]*u,P[-1][1]*u)],fill=255); d.ellipse([10.6*u,2.2*u,13.4*u,5.4*u],fill=255); d.pieslice([9.1*u,16.2*u,14.9*u,22*u],0,180,fill=255); d.rectangle([4.6*u,17.0*u,19.4*u,18.1*u],fill=255); d.rectangle([4*u,18.1*u,20*u,19.1*u],fill=0)
    m=m.resize((px,px),Image.LANCZOS); w=Image.new('RGBA',(px,px),(255,255,255,0)); w.putalpha(m); return w
def pack():
    from PIL import Image
    g=ROOT+'src/3d/i-bell.webp'; a=Image.open(f'{OUT}/i-bell.png').convert('RGBA'); x,y,X,Y=a.getchannel('A').point(lambda v:255*(v>90)).getbbox(); r=max(X-x,Y-y)//2+12; c,d=(x+X)//2,(y+Y)//2; a.crop((c-r,d-r,c+r,d+r)).resize((240,240),Image.LANCZOS).save(g,quality=88,method=6); b=ROOT+'src/img/static/badge.png'; badge().save(b,optimize=True); print('bell',os.path.getsize(g)//1024,'KB, badge',os.path.getsize(b),'bytes')
if __name__=='__main__':
    q='-q' in sys.argv; icon('bell',260 if q else 480,28 if q else 96)
    if not q: pack()
