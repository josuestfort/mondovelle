import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
R=math.radians
def clean(f): # keep the contact shadow, drop the wide gray haze
    from PIL import Image; import numpy as np
    a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32); al=a[...,3]/255; sh=(a[...,:3].max(-1)<70)&(al<.97); n=np.clip((al-.2)/.8,0,1)**1.1*.72; a[...,3]=np.where(sh,n,al)*255; a[sh,:3]=(14,24,52); Image.fromarray(a.astype(np.uint8)).save(f)
INK='#101a33'; WHITE='#f7f9ff'
def L(c,**k): return mat('lacquer',c,**k)
def turn(objs,rot=(0,0,0),loc=(0,0,0),scale=1):
    h=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(h)
    for o in objs:
        if o.parent is None: o.parent=h
    h.rotation_euler=[R(a) for a in rot]; h.location=loc; h.scale=(scale,)*3; return h
def arc(R0,a0,a1,r,m,z=0,n=48): # rounded tube along an arc in the XZ plane
    c=bpy.data.curves.new('a','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=10; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(n)
    for i in range(n+1): a=R(a0+(a1-a0)*i/n); s.points[i].co=(R0*math.cos(a),0,R0*math.sin(a)+z,1)
    o=bpy.data.objects.new('a',c); bpy.context.collection.objects.link(o); c.materials.append(m); c.splines[0].use_smooth=True; return o
def rrect(w,h,r,n=10):
    p=[]
    for cx,cy,a in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)): p+=[(cx+r*math.cos(R(a+90*i/n)),cy+r*math.sin(R(a+90*i/n))) for i in range(n+1)]
    return p
def slab(w,h,d,r,m,bevel=.04,**k): return poly(rrect(w,h,r),d,m,bevel=bevel,**k)

def convert(): # tape measure
    b=slab(1.5,1.5,.78,.42,L('#ffb700'),.09,rot=(90,0,0),loc=(-.15,.39,.8)); f=cyl(.47,.1,L(WHITE),.04,rot=(90,0,0),loc=(-.15,-.41,.84)); g=cyl(.34,.1,L('#ff5a1f'),.04,rot=(90,0,0),loc=(-.15,-.46,.84))
    t=box(1.35,.46,.045,L('#fff6cf'),.015,loc=(1.0,0,.13)); e=box(.07,.5,.24,mat('chrome','#dfe6f2'),.02,loc=(1.68,0,.1)); o=[b,f,g,t,e]
    for i in range(9): o.append(box(.026,.26 if i%4==0 else .15,.02,L(INK),.004,loc=(.74+i*.105,-.1 if i%4==0 else -.155,.158)))
    turn(o,(0,0,0),(-.28,0,0),1.02)
def currency(): # coins
    gold=mat('chrome','#ffc02e',r=.16); deep=mat('chrome','#ff9d00',r=.2); o=[]
    for i,(x,y) in enumerate([(0,0),(.05,-.02),(-.03,.03),(.02,0)]): c=cyl(.72,.17,gold if i%2==0 else deep,.045,loc=(-.42+x,.25+y,.1+i*.185)); o.append(c)
    c=cyl(.82,.19,gold,.05); r=ring(.68,.045,gold,loc=(0,0,.095)); t=text('$',1.12,L('#ff7a00'),.12,.03,loc=(0,-.02,.1)); h=turn([c,r,t],(74,0,24),(.55,-.55,.82)); o.append(h)
    for x,y in ((-.6,-.75),(-1.05,-.35)): o.append(cyl(.3,.12,deep,.035,loc=(x,y,.06)))
def clock(): # world clock
    b=cyl(.98,.42,L('#0b5cff'),.13,rot=(90,0,0),loc=(0,0,1.0)); f=cyl(.8,.06,L(WHITE),.02,rot=(90,0,0),loc=(0,-.215,1.0)); o=[b,f]
    for i in range(12):
        a=R(i*30); o.append(box(.055 if i%3 else .08,.03,.1 if i%3 else .17,L(INK if i%3 else '#0b5cff'),.012,loc=(math.sin(a)*.66,-.25,1+math.cos(a)*.66),rot=(0,math.degrees(a),0)))
    for a,l,w,c in ((-52,.42,.09,INK),(62,.58,.07,INK),(178,.5,.03,'#ff4d2e')): aa=R(a); o.append(box(w,.035,l,L(c),.015,loc=(math.sin(aa)*l/2,-.285,1+math.cos(aa)*l/2),rot=(0,a,0)))
    o.append(cyl(.075,.08,L('#ff4d2e'),.02,rot=(90,0,0),loc=(0,-.3,1.0)))
    for x in (-.55,.55): o.append(cap(.11,.24,L('#003bd1'),loc=(x,0,.12),rot=(0,-22 if x<0 else 22,0)))
def dates(): # calendar
    b=slab(1.62,1.62,.34,.24,L(WHITE),.06,rot=(80,0,0),loc=(0,.12,.86)); t=slab(1.64,.5,.38,.2,L('#ff2d46'),.06,rot=(80,0,0),loc=(0,.04,1.45)); o=[b,t]
    o.append(text('22',1.02,L(INK),.05,.018,rot=(80,0,0),loc=(0,-.255,.66)))
    for x in (-.45,.45): o.append(ring(.13,.042,mat('chrome','#e8eefb'),rot=(0,90,0),loc=(x,.0,1.76)))
    turn(o,(0,0,0),(0,0,0),1.0)
def until(): # hourglass
    g=mat('glass','#f2faff',ior=1.3); cap1=L('#7a2bff'); o=[cyl(.78,.18,cap1,.07,loc=(0,0,.1)),cyl(.78,.18,cap1,.07,loc=(0,0,1.86))]
    prof=[]; 
    for i in range(41): z=.18+i/40*1.6; u=(z-.98)/.8; prof.append((.085+.5*(abs(u)**.62)*(1-max(0,abs(u)-.82)*.9),z))
    o.append(lathe([(0,.18)]+prof+[(0,1.78)],g)); sand=L('#ffb300',r=.5,em=.25)
    low=[(0,.62)]; low+=[(.44*(i/14),.62-.36*(i/14)**1.4) for i in range(1,15)]+[(.45,.2),(0,.2)]; o.append(lathe(low,sand)); o.append(lathe([(0,1.02),(.055,1.06),(.2,1.2),(.36,1.36),(.41,1.44),(0,1.40)],sand)); o.append(cyl(.018,.5,sand,0,loc=(0,0,.82)))
    for i in range(3): a=R(30+i*120); o.append(cap(.055,1.55,mat('chrome','#c9a6ff'),loc=(.66*math.cos(a),.66*math.sin(a),.98)))
def moon(): # puffy crescent and stars
    p=[]; R1,R2,dx=.95,.80,.44
    x0=(dx*dx+R1*R1-R2*R2)/(2*dx); y0=math.sqrt(R1*R1-x0*x0); a0=math.atan2(y0,x0); b0=math.atan2(y0,x0-dx)
    for i in range(61): t=a0+(2*math.pi-2*a0)*i/60; p.append((R1*math.cos(t),R1*math.sin(t)))
    for i in range(1,60): t=(2*math.pi-b0)-(2*math.pi-2*b0)*i/60; p.append((dx+R2*math.cos(t),R2*math.sin(t)))
    poly(p,.34,L('#ffc21a'),bevel=.13,rot=(86,-24,0),loc=(-.1,.17,1.0))
    def star(s,m,loc): q=[(s*(1 if i%2==0 else .52)*math.sin(R(i*36)),s*(1 if i%2==0 else .52)*math.cos(R(i*36))) for i in range(10)]; return poly(q,s*.42,m,bevel=s*.13,rot=(90,8,0),loc=loc)
    star(.36,L('#0b5cff'),(.42,-.1,1.12)); star(.2,L('#7fb0ff'),(.88,-.1,1.52)); star(.15,L('#0b5cff'),(.92,-.1,.72))
def sun():
    y=L('#ffb300'); ball(.62,L('#ff9d00'),loc=(0,0,1.0))
    for i in range(10): a=R(i*36); cap(.115,.26,y,loc=(math.sin(a)*.98,0,1+math.cos(a)*.98),rot=(0,i*36,0))
def percent():
    m=L('#00a86b'); n=L('#7be0b8'); ring(.34,.15,m,rot=(90,0,0),loc=(-.5,0,1.42)); ring(.34,.15,m,rot=(90,0,0),loc=(.5,0,.52)); cap(.15,1.75,n,rot=(0,38,0),loc=(0,-.02,.97))
def loan(): # house and key
    w=L(WHITE); o=[box(1.25,1.0,.95,w,.07,loc=(0,0,.5))]
    p=[(-.93,0),(.93,0),(0,.82)]; o.append(poly(p,1.3,L('#ff3b30'),bevel=.12,rot=(90,0,0),loc=(0,.65,.9))); o.append(box(.34,.08,.56,L('#0b5cff'),.05,loc=(.24,-.5,.34))); o.append(ball(.03,mat('chrome','#ffffff'),loc=(.35,-.56,.34)))
    o.append(slab(.34,.34,.07,.07,mat('lacquer','#7fd0ff',r=.05),.02,rot=(90,0,0),loc=(-.3,-.47,.56))); o.append(box(.22,.22,.5,L('#ff3b30'),.04,loc=(-.45,.15,1.52)))
def words(): # Aa
    text('A',1.75,L('#7a2bff'),.34,.07,rot=(84,0,10),loc=(-.42,.12,.86)); text('a',1.6,L('#ff4fa3'),.34,.07,rot=(84,0,-10),loc=(.62,-.28,.72))
def qr():
    P=['1110111','1010101','1110111','0001010','1110110','1010011','1110101']; k=L(INK); b=L('#0b5cff'); o=[slab(1.9,1.9,.22,.26,L(WHITE),.05,loc=(0,0,0))]
    for y,r in enumerate(P):
        for x,c in enumerate(r):
            eye=(x<3 and y<3) or (x>3 and y<3) or (x<3 and y>3)
            if c=='1': o.append(box(.215,.215,.16,k if eye else b,.045,loc=((x-3)*.228,(3-y)*.228,.28)))
    turn(o,(66,0,0),(0,-.1,.98))
def image(): # framed picture
    o=[slab(1.9,1.5,.24,.24,L(WHITE),.06,loc=(0,0,0)),slab(1.62,1.22,.05,.14,L('#8fd3ff'),.01,loc=(0,0,.22))]
    o.append(cyl(.16,.08,L('#ffb300'),.03,loc=(.42,.3,.3)))
    hill=[(-.8,-.6)]+[(-.8+1.6*i/40,-.6+.18+.62*max(0,1-abs((i/40-.36)/.34))**.8) for i in range(41)]+[(.8,-.6)]; o.append(poly(hill,.08,L('#12b347'),.02,loc=(0,0,.27)))
    h2=[(-.1,-.6)]+[(-.1+.9*i/30,-.6+.12+.4*max(0,1-abs((i/30-.6)/.55))**.8) for i in range(31)]+[(.8,-.6)]; o.append(poly(h2,.08,L('#00863a'),.02,loc=(0,0,.33)))
    turn(o,(76,0,0),(0,-.05,.86))
def timer(): # stopwatch
    m=L('#ff3b30'); cyl(.88,.36,m,.12,rot=(90,0,0),loc=(0,0,.92)); cyl(.7,.06,L(WHITE),.02,rot=(90,0,0),loc=(0,-.19,.92)); cyl(.13,.2,mat('chrome','#e8eefb'),.03,loc=(0,0,1.86)); cyl(.22,.17,m,.05,loc=(0,0,2.02))
    cyl(.1,.16,mat('chrome','#e8eefb'),.02,rot=(0,42,0),loc=(.66,0,1.62)); cyl(.13,.1,m,.03,rot=(0,42,0),loc=(.73,0,1.7))
    for i in range(12): a=R(i*30); box(.05,.03,.13,L(INK),.01,loc=(math.sin(a)*.58,-.225,.92+math.cos(a)*.58),rot=(0,i*30,0))
    a=R(48); box(.075,.04,.56,L('#ff3b30'),.02,loc=(math.sin(a)*.2,-.255,.92+math.cos(a)*.2),rot=(0,48,0)); cyl(.09,.08,L(INK),.02,rot=(90,0,0),loc=(0,-.26,.92))
# games
def tile(ch,c,tc=WHITE,s=.86): b=box(s,s,.3,L(c),.1,loc=(0,0,.15)); o=[b]; o+= [text(ch,s*.82,L(tc),.05,.02,loc=(0,-.01,.32))] if ch else []; return o
def gap():
    for x,ch,c in ((-1.0,'N','#0b5cff'),(1.0,'W','#0b5cff')): turn(tile(ch,c),(72,0,0),(x,0,.44))
    b=box(.9,.9,.3,L('#ff6a00'),.1,loc=(0,0,.15)); q=text('?',.74,L(WHITE),.05,.02,loc=(0,-.01,.32)); turn([b,q],(72,0,0),(0,-.14,.9))
def order():
    for i,(x,h,c) in enumerate(((-.82,.72,'#ff8a00'),(0,1.12,'#ffb300'),(.82,1.52,'#ff5a1f'))): box(.74,.74,h,L(c),.09,loc=(x,0,h/2)); text(str(i+1),.6,L(WHITE),.06,.02,rot=(90,0,0),loc=(x,-.4,h-.36))
def hunt():
    for i,(x,y,ch,c) in enumerate(((-.62,.34,'N','#12b347'),(.26,.34,'E','#12b347'),(-.62,-.54,'W','#0fa03f'),(.26,-.54,'S','#0fa03f'))): turn(tile(ch,c,s=.8),(0,0,0),(x,y,0))
    r=ring(.62,.09,L('#101a33'),loc=(0,0,0)); g=cyl(.58,.05,mat('glass','#ffffff',ior=1.03),.02); h=cap(.115,.75,L('#ff3b30'),rot=(90,0,0),loc=(0,-1.12,0)); turn([r,g,h],(24,8,-34),(.36,-.3,.98))
def sunday():
    turn(tile('S','#7a2bff'),(0,0,8),(-.5,.3,0)); turn(tile('F','#0b5cff'),(0,0,-6),(.52,.34,0)); turn(tile('T','#ff8a00'),(0,0,4),(-.45,-.62,0)); a=box(.96,.96,.34,L('#ffc21a'),.12,loc=(0,0,.17)); b=ball(.22,L('#ff6a00'),loc=(0,0,.36)); o=[a,b]
    for i in range(8): t=R(i*45); o.append(cap(.045,.1,L('#ff6a00'),rot=(90,0,math.degrees(-t)),loc=(math.sin(t)*.35,math.cos(t)*.35,.36)))
    turn(o,(24,-6,0),(.52,-.62,.42))
def sudoku():
    D=['5 3','  7','1 8']; o=[slab(2.02,2.02,.18,.22,L('#5b2be0'),.06)]
    for y in range(3):
        for x in range(3): ch=D[y][x]; c=box(.56,.56,.26,L(WHITE if (x+y)%2==0 else '#d9ccff'),.08,loc=((x-1)*.61,(1-y)*.61,.3)); o.append(c); o+= [text(ch,.5,L('#5b2be0'),.04,.014,loc=((x-1)*.61,(1-y)*.61,.445))] if ch!=' ' else []
    turn(o,(58,0,0),(0,0,.94))
def puff(balls,m,loc=(0,0,0)):
    mb=bpy.data.metaballs.new('mb'); mb.resolution=.07; mb.render_resolution=.035; mb.threshold=.5; o=bpy.data.objects.new('mb',mb); bpy.context.collection.objects.link(o); o.location=loc
    for x,y,z,r in balls: e=mb.elements.new(); e.co=(x,y,z); e.radius=r*1.5
    mb.materials.append(m); return o
CLOUD=[(-.58,0,.5,.44),(0,0,.74,.6),(.58,0,.52,.46),(-.2,-.05,.4,.42),(.25,-.05,.4,.42)]
def cloud(): puff(CLOUD,L('#eaf2ff'),(0,0,.35))
def sunny(x,y,z,r):
    ball(r,L('#ff9d00'),loc=(x,y,z))
    for i in range(10): a=R(i*36); cap(r*.18,r*.4,L('#ffb300'),loc=(x+math.sin(a)*r*1.55,y,z+math.cos(a)*r*1.55),rot=(0,i*36,0))
def partly(): sunny(.42,.55,1.42,.42); puff(CLOUD,L('#eaf2ff'),(-.12,-.1,.12))
def rain():
    puff(CLOUD,L('#dbe8ff'),(0,0,.82))
    for x,z in ((-.52,.55),(-.1,.36),(.32,.55),(.62,.3)): cap(.075,.2,L('#0b5cff'),loc=(x,-.1,z),rot=(0,14,0))
def snow():
    puff(CLOUD,L('#dbe8ff'),(0,0,.82))
    for x,z in ((-.52,.56),(-.12,.32),(.3,.56),(.62,.28)): ball(.1,L('#8fc4ff'),loc=(x,-.1,z))
ALL=dict(cloud=cloud,partly=partly,rain=rain,snow=snow,convert=convert,currency=currency,time=clock,dates=dates,until=until,moon=moon,sun=sun,percent=percent,loan=loan,words=words,qr=qr,image=image,timer=timer,gap=gap,order=order,hunt=hunt,sunday=sunday,sudoku=sudoku)
CAM=dict(cloud=dict(target=(0,0,.95),el=10),partly=dict(target=(0,0,1.05),el=10),rain=dict(target=(0,0,1.0),el=8),snow=dict(target=(0,0,1.0),el=8),sudoku=dict(el=16),qr=dict(el=14),gap=dict(target=(0,0,.72),dist=8.6),hunt=dict(el=44,target=(0,-.1,.45),dist=8.2),sunday=dict(el=44,target=(0,-.1,.35),dist=8.0),currency=dict(target=(0,-.1,.72),dist=7.4),order=dict(target=(0,0,.72),dist=7.6),convert=dict(target=(.1,0,.78),dist=7.6),time=dict(target=(0,0,1.0)),timer=dict(target=(0,0,1.05)),until=dict(target=(0,0,.98)),moon=dict(target=(.1,0,1.0)),sun=dict(target=(0,0,1.0),dist=7.6),dates=dict(target=(0,0,.95)),percent=dict(target=(0,0,.98)))
if __name__=='__main__':
    q='-q' in sys.argv
    for n in ([a for a in sys.argv[1:] if a[0]!='-'] or ALL):
        reset(230 if q else 480,24 if q else 88); bright(.62,.5,.28); studio(); ALL[n](); ground(); camera(**CAM.get(n,{})); shoot('i-'+n); clean(HERE+'out/i-'+n+'.png')
