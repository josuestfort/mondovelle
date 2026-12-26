# Pieces for the board games: chess, checkers, Ludo, dice. Rendered with the kit that made the icons of the site.
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from icons import *
import bmesh, numpy as np
OUT=HERE+'out'
def ortho(target,el,az,scale,rx,ry):
    a,e=R(az),R(el); d=bpy.data.cameras.new('c'); d.type='ORTHO'; d.ortho_scale=scale; o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o)
    o.location=V(target)+V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*12; o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler(); s=bpy.context.scene; s.camera=o; s.render.resolution_x=rx; s.render.resolution_y=ry
def lights(k=1.0):
    area((-3.4,-3.4,6.0),(0,0,.8),2.6,560*k,sy=3.0); area((4.4,-2.2,3.0),(0,0,.9),.8,210*k,(1,.97,.93),sy=3.6); area((.4,4.4,4.0),(0,0,1.0),3.2,300*k,(.9,.95,1),sy=1.6); area((0,-5.4,1.2),(0,0,.9),3.6,130*k,sy=2)
def smooth(p,n=10):
    q=[]; P=[p[0]]+list(p)+[p[-1]]
    for i in range(1,len(P)-2):
        a,b,c,d=[np.array(x,float) for x in P[i-1:i+3]]
        for j in range(n): t=j/n; q.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return q+[tuple(p[-1])]
def body(pts,m): return lathe([(0,pts[0][1])]+[(max(r,.001),z) for r,z in smooth(pts)]+[(0,pts[-1][1])],m)
def disc(r,h,z,m,b=.05): return cyl(r,h,m,b,loc=(0,0,z))
def cut(o,c):
    b=o.modifiers.new('x','BOOLEAN'); b.operation='DIFFERENCE'; b.solver='EXACT'; b.object=c; bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data=me; bpy.data.objects.remove(c)
    w=o.modifiers.new('e','EDGE_SPLIT'); w.split_angle=R(35); return o
def base(m,g=None): disc(1,.34,.17,m,.15); disc(.8,.2,.40,m,.09)
def pawn(m,g): base(m); body([(.7,.44),(.5,.62),(.36,.9),(.33,1.12)],m); disc(.52,.13,1.14,m,.06); ball(.47,m,loc=(0,0,1.52))
def rook(m,g):
    base(m); body([(.74,.44),(.58,.62),(.5,.92),(.54,1.24),(.66,1.42)],m); disc(.77,.24,1.46,m,.07)
    for i in range(5):
        a0=i*72+9; a1=a0+52; p=[(.77*math.cos(R(a0+(a1-a0)*t/12)),.77*math.sin(R(a0+(a1-a0)*t/12))) for t in range(13)]+[(.45*math.cos(R(a1-(a1-a0)*t/12)),.45*math.sin(R(a1-(a1-a0)*t/12))) for t in range(13)]
        poly(p,.34,m,bevel=.055,loc=(0,0,1.52))
def bishop(m,g):
    base(m); body([(.7,.44),(.46,.66),(.31,1.04),(.29,1.34)],m); disc(.5,.13,1.36,m,.06); disc(.36,.1,1.47,m,.045)
    h=lathe([(0,1.46)]+[(.47*math.sin(math.pi*min(1,t))**.72*(1-.16*t),1.46+.88*t) for t in [i/48 for i in range(1,48)]]+[(0,2.34)],m)
    c=box(.62,1.4,.1,m,0,loc=(.36,-.3,2.06),rot=(0,-48,-12)); cut(h,c); ball(.12,g,loc=(0,0,2.42))
def queen(m,g):
    base(m); body([(.74,.44),(.5,.68),(.33,1.12),(.31,1.5)],m); disc(.54,.13,1.52,m,.06); disc(.4,.1,1.63,m,.045)
    lathe([(0,1.64),(.3,1.64)]+smooth([(.3,1.64),(.36,1.8),(.5,2.0),(.66,2.16)])+[(.6,2.2),(.44,2.06),(0,2.02)],m); ball(.42,m,loc=(0,0,2.06),scale=(1,1,.86))
    for i in range(8): a=R(i*45+12); ball(.115,g,seg=32,loc=(.63*math.cos(a),.63*math.sin(a),2.24))
    ball(.17,g,loc=(0,0,2.54))
def king(m,g):
    base(m); body([(.76,.44),(.54,.7),(.38,1.14),(.35,1.56)],m); disc(.57,.14,1.58,m,.06); disc(.43,.1,1.7,m,.045)
    lathe([(0,1.72),(.34,1.72)]+smooth([(.34,1.72),(.4,1.9),(.5,2.1),(.56,2.24)])+[(.55,2.3),(0,2.3)],m); disc(.6,.12,2.28,g,.055); ball(.46,m,loc=(0,0,2.3),scale=(1,1,.62))
    box(.17,.17,.56,g,.05,loc=(0,0,2.84)); box(.46,.17,.17,g,.05,loc=(0,0,2.88))
def tube(pts,flat=1.0): # points: x, z, radius; one thick bent sausage, flattened sideways
    c=bpy.data.curves.new('a','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=12; c.use_fill_caps=True; q=smooth(pts,12); s=c.splines.new('POLY'); s.points.add(len(q)-1)
    for p,(x,z,r) in zip(s.points,q): p.co=(x,0,z,1); p.radius=r
    o=bpy.data.objects.new('a',c); bpy.context.collection.objects.link(o); o.scale=(1,flat,1); return o
def blob(x,y,z,sx,sy,sz,rot=0): o=ball(1,None,seg=48,loc=(x,y,z),scale=(sx,sy,sz)); o.rotation_euler=(0,R(rot),0); return o
def fuse(objs,m,voxel=.026,rounds=9):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.join(); o=bpy.context.object
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel; r.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=rounds; o.data.materials.clear(); o.data.materials.append(m); return o
def knight(m,g,ink=None): # the horse looks to the left
    base(m); parts=[tube([(.34,.42,.6),(.36,.8,.56),(.3,1.2,.5),(.12,1.6,.44),(-.1,1.86,.36)],.84), tube([(-.04,1.84,.38),(-.34,1.66,.36),(-.62,1.4,.29),(-.8,1.22,.25)],.8), blob(-.18,0,1.62,.42,.36,.36,35), blob(-.76,0,1.26,.25,.25,.21,35), blob(.1,0,.62,.62,.5,.32)]
    h=fuse(parts,m)
    for y in (-.17,.17): e=lathe([(0,0)]+smooth([(.13,0),(.15,.14),(.09,.34),(.001,.5)]),m,steps=48,loc=(.06,y,2.06),rot=(12 if y<0 else -12,14,0))
    for i,(x,z,a) in enumerate([(.3,2.04,62),(.52,1.84,86),(.68,1.56,102),(.78,1.26,112),(.82,.96,122)]): o=ball(1,g,seg=48,loc=(x,0,z),scale=(.2,.13,.27)); o.rotation_euler=(0,R(a-90),0)
    for y in (-1,1): ball(.066,ink or g,seg=32,loc=(-.3,y*.315,1.76)); ball(.036,ink or g,seg=24,loc=(-.9,y*.13,1.3))
def shot(name,f,cols,view,ground_=True,samples=80,k=1.0):
    reset(256,samples); lights(k); ortho(*view)
    if ground_: ground()
    f(*cols); shoot(name,OUT)
    if ground_: clean(f'{OUT}/{name}.png')
PIECES=dict(p=pawn,r=rook,n=knight,b=bishop,q=queen,k=king)
def gather_up(rz=0,sz=1,skip=()):
    h=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(h)
    for o in list(bpy.context.collection.objects):
        if o.type in('MESH','CURVE','FONT') and not o.is_shadow_catcher and o.parent is None: o.parent=h
    h.rotation_euler=(0,0,R(rz)); h.scale=(1,1,sz); return h
def shade(low=.5): # a darker room below, so that white things show their shape
    e=bpy.context.scene.world.node_tree.nodes['Color Ramp'].color_ramp.elements
    e[0].color=(.13*low*2,.17*low*2,.30*low*2,1); e[1].color=(.42,.5,.68,1)
GOLD=lambda: mat('chrome','#ffc23a',r=.14)
def piece(name,make,view,rz=0,sz=1,samples=80,k=1.0,low=.5,ground_=True):
    reset(256,samples); shade(low); lights(k); ortho(*view); make(); gather_up(rz,sz)
    if ground_: ground()
    shoot(name,OUT)
    if ground_: clean(f'{OUT}/{name}.png')
def chess(names=None,samples=80):
    for c in 'wb':
        for n,f in PIECES.items():
            if names and c+n not in names: continue
            def make():
                M=L('#eef2fd') if c=='w' else L('#17256e'); f(M,GOLD(),L('#14204e')) if n=='n' and c=='w' else f(M,GOLD())
            piece('c-'+c+n,make,((0,0,1.08),28,0,3.02,220,250),rz=-6 if n=='n' else 0,sz=.87,samples=samples,k=.5 if c=='w' else 1.1)
# ---- checkers
CR=[(-.6,-.44),(.6,-.44),(.76,.36),(.37,.02),(0,.52),(-.37,.02),(-.76,.36)]
def relief(sc,z,G,C=None,rot=0): # a crown lying flat, to be read from above
    o=[poly([(x*sc,y*sc) for x,y in CR],.13*sc,G,bevel=.05*sc,loc=(0,0,z))]
    for x,y in ((.76,.4),(0,.56),(-.76,.4)): o.append(ball(.13*sc,G,seg=32,loc=(x*sc,y*sc,z+.09*sc)))
    if C:
        for x in (-.34,0,.34): o.append(ball(.085*sc,C,seg=24,loc=(x*sc,-.24*sc,z+.14*sc)))
    return turn(o,(0,0,rot))
def man(c,ringc,king=False):
    M=L(c); T=L(ringc); top=.44; disc(1,.44,.22,M,.1)
    if king: disc(1,.44,.68,M,.1); top=.9
    ring(.8,.05,T,loc=(0,0,top-.012))
    if king: relief(.86,top-.01,GOLD(),L('#0b5cff'))
    else: ring(.46,.05,T,loc=(0,0,top-.012))
def checkers(samples=80):
    for n,c,t,k in (('w','#eef2fd','#6f97f5',.5),('r','#e8112d','#ffd7dc',.62)):
        for q in (0,1): piece('d-'+n+('k' if q else 'm'),lambda: man(c,t,q),((0,0,.36),52,0,2.5,220,220),samples=samples,k=k)
# ---- Ludo
LUDO={'b':'#0b5cff','r':'#f2203f','y':'#ffb000','g':'#0fa84a'}
def ludo(samples=80):
    for n,c in LUDO.items():
        def make():
            m=L(c); disc(1,.3,.15,m,.13); disc(.84,.16,.36,m,.07); body([(.76,.4),(.56,.66),(.36,1.16),(.3,1.56)],m); disc(.46,.13,1.6,L('#ffffff'),.06); ball(.56,m,loc=(0,0,2.1))
        piece('l-'+n,make,((0,0,1.17),30,0,3.3,168,238),samples=samples,k=.66)
# ---- the die: opposite faces add up to seven
PIP={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,1),(1,1),(-1,-1),(1,-1)],5:[(-1,1),(1,1),(0,0),(-1,-1),(1,-1)],6:[(-1,1),(1,1),(-1,0),(1,0),(-1,-1),(1,-1)]}
FACE={1:(0,0,0),6:(180,0,0),2:(90,0,0),5:(-90,0,0),3:(0,90,0),4:(0,-90,0)}
def die(s=1.0,at=(0,0,0),rot=None):
    W=L('#f4f6ff'); K=L('#14204e',r=.3); A=L('#f2203f',r=.3); o=[box(1.6,1.6,1.6,W,.26,seg=8)]
    for n,r in FACE.items():
        h=bpy.data.objects.new('f',None); bpy.context.collection.objects.link(h); h.rotation_euler=[R(a) for a in r]
        for x,y in PIP[n]: c=cyl(.235 if n==1 else .165,.05,A if n==1 else K,.018,v=48,loc=(x*.42,y*.42,.79)); c.parent=h
        o.append(h)
    h=bpy.data.objects.new('d',None); bpy.context.collection.objects.link(h)
    for x in o: x.parent=h
    h.rotation_mode='QUATERNION' if rot is not None and len(rot)==4 else 'XYZ'
    if rot is not None:
        if len(rot)==4: h.rotation_quaternion=rot
        else: h.rotation_euler=[R(a) for a in rot]
    h.location=at; h.scale=(s,)*3; return h
SHOW={1:(0,0,0),6:(180,0,0),2:(-90,0,0),5:(90,0,0),3:(0,-90,0),4:(0,90,0)} # this turn brings the face to the top
def dice(samples=70,only=None):
    from mathutils import Quaternion,Euler
    view=((0,0,.8),46,0,2.95,220,220)
    for n in range(1,7):
        if only and n not in only: continue
        def make():
            q=Quaternion((0,0,1),R([-28,-24,-30,-22,-27,-25][n-1]))@Euler([R(a) for a in SHOW[n]]).to_quaternion(); die(1,(0,0,.8),q)
        piece(f'x-{n}',make,view,samples=samples,k=.5)
    if only: return
    for i in range(10):
        def make():
            q=Quaternion(V((.62,.5,.6)).normalized(),R(i*36+14)); die(1,(0,0,1.0),q)
        piece(f'x-t{i}',make,((0,0,1.0),46,0,2.95,220,220),samples=44,k=.5,ground_=False)
# ---- cards: pictures seen from the front, soft as pillows
def pillow(draw,m,H=.34,D=.42,size=2.0,res=420,blur=2.2,at=(0,0,0),rot=(0,0,0),s=1): # draw(ImageDraw, scale) paints the shape in white on a canvas from -1.1 to 1.1
    import cv2; from PIL import Image,ImageDraw
    im=Image.new('L',(res*2,res*2),0); k=res*2/2.2; draw(ImageDraw.Draw(im),lambda x,y:((x+1.1)*k,(1.1-y)*k),k); a=cv2.resize(np.asarray(im),(res,res),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    d=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5)*2.2/res; t=np.clip(d/D,0,1); h=H*np.sqrt(np.maximum(0,1-(1-t)**2)); h=cv2.GaussianBlur(h,(0,0),blur)*(a>.5)
    idx=-np.ones((res,res),int); ys,xs=np.nonzero(a>.35); idx[ys,xs]=range(len(ys)); v=[(-1.1+(x+.5)*2.2/res,1.1-(y+.5)*2.2/res,float(h[y,x])) for y,x in zip(ys,xs)]; f=[]
    A,B,C_,E=idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]; ok=(A>=0)&(B>=0)&(C_>=0)&(E>=0); f=np.stack([A[ok],E[ok],C_[ok],B[ok]],1).tolist()
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o); o.scale=(s,)*3; return put(o,m,loc=at,rot=rot)
def bez(p,n=24): # cubic pieces: p0, (c1,c2,p1), ...
    q=[p[0]]
    for i in range(1,len(p),3):
        a,b,c,d=q[-1],p[i],p[i+1],p[i+2]
        for j in range(1,n+1): t=j/n; u=1-t; q.append(tuple(u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k] for k in (0,1)))
    return q
SUIT={'h':'#e8112d','s':'#17256e','d':'#ff7a00','c':'#0c9a45'}
def suit(n):
    H=bez([(0,-.95),(-.3,-.6),(-1.0,-.2),(-1.0,.36),(-1.0,.72),(-.74,.92),(-.48,.92),(-.24,.92),(-.08,.78),(0,.56),(.08,.78),(.24,.92),(.48,.92),(.74,.92),(1.0,.72),(1.0,.36),(1.0,-.2),(.3,-.6),(0,-.95)])
    stem=bez([(-.42,-1.0),(-.16,-.86),(-.08,-.6),(-.07,-.2),(-.02,-.2),(.02,-.2),(.07,-.2),(.08,-.6),(.16,-.86),(.42,-1.0)])
    def draw(d,P,k):
        pol=lambda q: d.polygon([P(*x) for x in q],fill=255)
        if n=='h': pol(H)
        if n=='d': pol(bez([(0,1.02),(.2,.62),(.5,.24),(.8,0),(.5,-.24),(.2,-.62),(0,-1.02),(-.2,-.62),(-.5,-.24),(-.8,0),(-.5,.24),(-.2,.62),(0,1.02)]))
        if n=='s': pol([(x*.98,-y*.86+.18) for x,y in H]); pol(stem)
        if n=='c':
            for x,y in ((0,.52),(-.5,-.2),(.5,-.2)): d.ellipse([*P(x-.47,y+.47),*P(x+.47,y-.47)],fill=255)
            pol([(-.3,.2),(.3,.2),(.2,-.3),(-.2,-.3)]); pol(stem)
    return draw
def front(name,make,px=150,samples=70,k=.72,half=1.14,el=0): # seen from straight above, light from the top left
    reset(px,samples); shade(.5); area((-3.2,3.4,5.6),(0,0,0),2.6,520*k,sy=3.0); area((4.2,1.2,3.4),(0,0,.2),.8,150*k,(1,.97,.93),sy=3.2); area((0,-5,3.0),(0,0,0),3.4,170*k,sy=2)
    d=bpy.data.cameras.new('c'); d.type='ORTHO'; d.ortho_scale=2*half; o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o); o.location=(0,-10*math.sin(R(el)),10*math.cos(R(el))); o.rotation_euler=(R(el),0,0); bpy.context.scene.camera=o; make(); shoot(name,OUT)
def emblem(kind,c): # what the special cards of Crazy Eights do
    M=L(c)
    if kind=='two':
        def draw(d,P,k):
            from PIL import ImageFont
            f=ImageFont.truetype(FONT,int(1.62*k)); d.text(P(0,-.02),'+2',font=f,fill=255,anchor='mm')
        pillow(draw,M,H=.26,D=.17,blur=1.6)
    if kind=='skip':
        def draw(d,P,k):
            d.ellipse([*P(-.96,.96),*P(.96,-.96)],fill=255); d.ellipse([*P(-.6,.6),*P(.6,-.6)],fill=0); w=.17; d.polygon([P(*x) for x in ((-.62-w*.7,.62-w*.7),(-.62+w*.7,.62+w*.7),(.62+w*.7,-.62+w*.7),(.62-w*.7,-.62-w*.7))],fill=255)
        pillow(draw,M,H=.24,D=.18,blur=1.6)
    if kind=='turn':
        def draw(d,P,k):
            for s in (1,-1):
                q=[P(s*(-.86+0),s*(-.06)),P(s*-.86,s*.62),P(s*.2,s*.62),P(s*.2,s*.98),P(s*.98,s*.42),P(s*.2,s*-.14),P(s*.2,s*.2),P(s*-.42,s*.2),P(s*-.42,s*-.06)]; d.polygon(q,fill=255)
        pillow(draw,M,H=.24,D=.17,blur=2.4)
def crownK(c):
    G=GOLD(); C=L(c); o=pillow(lambda d,P,k:d.ellipse([*P(-.72,.62),*P(.72,-.5)],fill=255),C,H=.3,D=.5)
    def cr(d,P,k): d.polygon([P(*x) for x in [(-.74,-.72),(.74,-.72),(.98,.42),(.5,-.02),(0,.66),(-.5,-.02),(-.98,.42)]],fill=255)
    pillow(cr,G,H=.2,D=.16,blur=2.2,at=(0,0,.24))
    for x,y in ((.98,.5),(0,.78),(-.98,.5)): ball(.13,G,seg=32,loc=(x,y,.34))
    for x in (-.42,0,.42): ball(.115 if x else .15,C,seg=32,loc=(x,-.42,.44))
def crownQ(c): # a tiara
    G=GOLD(); C=L(c)
    def band(d,P,k):
        q=[(math.cos(R(a))*1.0,math.sin(R(a))*.42-.42) for a in range(200,341,4)]; d.line([P(*x) for x in q],fill=255,width=int(.2*k),joint='curve')
    pillow(band,G,H=.13,D=.1,blur=1.4)
    for x,y,r in ((0,.1,.5),(-.55,-.12,.32),(.55,-.12,.32),(-.86,-.3,.17),(.86,-.3,.17)):
        h=1.36 if r>.4 else 1.3; o=ring(r*.86,.062,G,loc=(x,y,.1),scale=(.82,h,1)); ball(r*.42,C,loc=(x,y-.04,.12),scale=(.9,1.2,.9)); ball(.085 if r>.2 else .06,G,seg=24,loc=(x,y+r*h*.9+.05,.12))
def shieldJ(c): # a shield over two crossed swords
    C=L(c); G=GOLD(); S=mat('chrome','#eef3ff',r=.16)
    for k in (1,-1):
        sw=[pillow(lambda d,P,q:d.polygon([P(*x) for x in [(-.1,-.62),(.1,-.62),(.1,.86),(0,1.04),(-.1,.86)]],fill=255),S,H=.1,D=.1,blur=1.2),box(.56,.13,.14,G,.05,loc=(0,-.62,.05)),cap(.075,.26,G,loc=(0,-.82,.05),rot=(90,0,0)),ball(.12,G,seg=24,loc=(0,-1.02,.05))]; turn(sw,(0,0,k*41),(0,.02,0),1.04)
    B=bez([(0,.86),(-.3,.7),(-.6,.68),(-.78,.7),(-.82,.0),(-.62,-.62),(0,-1.0),(.62,-.62),(.82,.0),(.78,.7),(.6,.68),(.3,.7),(0,.86)])
    pillow(lambda d,P,q:d.polygon([P(*x) for x in B],fill=255),G,H=.2,D=.16,blur=2,at=(0,0,.14),s=.9); pillow(lambda d,P,q:d.polygon([P(x*.76,y*.76-.01) for x,y in B],fill=255),C,H=.26,D=.4,blur=2,at=(0,0,.26),s=.9)
    pillow(lambda d,P,q:d.polygon([P(.3*(1 if i%2==0 else .46)*math.sin(R(i*36)),.04+.3*(1 if i%2==0 else .46)*math.cos(R(i*36))) for i in range(10)],fill=255),L('#ffffff'),H=.12,D=.12,blur=1.2,at=(0,0,.44))
def cards(samples=70):
    for n,c in SUIT.items():
        k=1.15 if n=='s' else .7
        front('k-'+n,lambda: pillow(suit(n),L(c),H=.36,D=.5),samples=samples,k=k)
        for f,g in (('two','2'),('skip','Q'),('turn','A')): front(f'k-{n}{f}',lambda: emblem(f,c),samples=samples,k=k)
        for f,g in ((shieldJ,'J'),(crownQ,'Q'),(crownK,'K')): front(f'k-{n}{g}',lambda: f(c),px=170,samples=samples,k=k,half=1.2)
    front('k-dr',lambda: pillow(suit('d'),L('#e8112d'),H=.36,D=.5),samples=samples,k=.7); front('k-cn',lambda: pillow(suit('c'),L('#17256e'),H=.36,D=.5),samples=samples,k=1.15) # red diamonds and dark clubs, for solitaire
# ---- the mahjong tile: leaning sideways instead of turned, so that its face stays a true rectangle
def tile(samples=90,name='m-tile'):
    reset(256,samples); shade(.62); s=bpy.context.scene; k=.6
    area((-4,5,8),(0,0,1),3.6,900*k,sy=4); area((6,2,5),(1,0,1),1.2,240*k,(1,.97,.93),sy=4); area((0,-7,4),(0,-1,1),4,420*k,sy=2.4)
    B=slab(3,4,.72,.36,L('#0b5cff'),.13); I=slab(3,4,1.16,.36,L('#fffaf0',r=.3),.17,loc=(0,0,.70)); d=bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get()
    for o in (B,I):
        me=bpy.data.meshes.new_from_object(o.evaluated_get(d)); me.transform(o.matrix_world); o.modifiers.clear(); o.data=me; o.location=(0,0,0); o.rotation_euler=(0,0,0)
        me.transform(Matrix(((1,0,-.20,0),(0,1,.30,0),(0,0,1,0),(0,0,0,1))))
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=4.6; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=(-.188,.282,12); s.camera=o; s.render.resolution_x=182; s.render.resolution_y=246; shoot(name,OUT) # one unit is 53.5 pixels
# ---- icons for the six games
def flat(sh,c,at,rot,s): return pillow(suit(sh),L(c),H=.2,D=.4,at=at,rot=rot,s=s)
def card(sh,label,loc,rot,big=None): # a playing card, standing free, its face to the front
    c=SUIT.get(sh,INK); o=[slab(1.16,1.62,.07,.17,L('#ffffff'),.028)]
    if big: o.append(text(big,1.12,L(c),.06,.022,loc=(0,-.06,.09)))
    else:
        o.append(flat(sh,c,(0,-.14,.075),(0,0,0),.40)); o.append(text(label,.40,L(c),.035,.01,loc=(-.36,.56,.08)))
    return turn(o,rot,loc)
def i_chess():
    M=L('#eef2fd'); knight(M,GOLD(),L('#14204e')); a=gather_up(-14); a.scale=(.72,)*3; a.location=(-.36,.22,0); old=set(bpy.context.collection.objects); N=L('#17256e'); pawn(N,GOLD())
    h=bpy.data.objects.new('h2',None); bpy.context.collection.objects.link(h)
    for o in list(bpy.context.collection.objects):
        if o not in old and o.type=='MESH' and o.parent is None: o.parent=h
    h.scale=(.62,)*3; h.location=(.72,-.72,0)
def i_checkers():
    def disk(c,t,z,king=False,**k):
        M=L(c); T=L(t); o=[cyl(1,.44,M,.1,loc=(0,0,.22)),ring(.8,.05,T,loc=(0,0,.428))]
        if king: o.append(relief(.86,.43,GOLD(),L('#0b5cff'),18))
        else: o.append(ring(.46,.05,T,loc=(0,0,.428)))
        return turn(o,k.get('rot',(0,0,0)),k.get('loc',(0,0,z)),.88)
    disk('#e8112d','#ffd7dc',0,loc=(-.2,.3,0)); disk('#e8112d','#ffd7dc',0,loc=(-.2,.3,.4)); disk('#e8112d','#ffd7dc',0,True,loc=(-.2,.3,.8)); disk('#eef2fd','#6f97f5',0,rot=(68,0,24),loc=(.42,-.62,.83))
def i_ludo():
    def one(c,x,y,s=.5):
        old=set(bpy.context.collection.objects); m=L(c); disc(1,.3,.15,m,.13); disc(.84,.16,.36,m,.07); body([(.76,.4),(.56,.66),(.36,1.16),(.3,1.56)],m); disc(.46,.13,1.6,L('#ffffff'),.06); ball(.56,m,loc=(0,0,2.1)); h=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(h)
        for o in list(bpy.context.collection.objects):
            if o not in old and o.type=='MESH': o.parent=h
        h.scale=(s,)*3; h.location=(x,y,0)
    one('#0b5cff',-.74,.36,.62); one('#f2203f',.02,.72,.62); one('#ffb000',.8,.36,.62); from mathutils import Quaternion,Euler
    die(.56,(-.02,-.72,.45),Quaternion((0,0,1),R(-34))@Euler([R(a) for a in SHOW[6]]).to_quaternion())
def i_eights():
    card('s','7',(-.52,.16,1.02),(84,0,20)); card('d','K',(.56,.10,1.0),(84,0,-18))
    o=[slab(1.2,1.68,.07,.17,L('#ffffff'),.028)]; cols=['#e8112d','#ff7a00','#0c9a45','#1c49d8']
    for i,(x,y) in enumerate(((-.27,.36),(.27,.36),(-.27,-.36),(.27,-.36))): o.append(slab(.5,.68,.03,.1,L(cols[i]),.012,loc=(x,y,.075)))
    o.append(text('8',1.36,L('#ffffff'),.09,.04,loc=(0,-.08,.16))); turn(o,(84,0,0),(0,-.36,1.0))
def i_mahjong():
    B='#0b5cff'; I='#fffaf0'; J=HERE+'font/YujiBoku-Regular.ttf'
    def t(face,loc,rot):
        o=[slab(1.02,1.36,.26,.13,L(B),.05),slab(1.02,1.36,.40,.13,L(I,r=.3),.06,loc=(0,0,.25))]; z=.655
        if face=='dragon': o.append(text('中',.98,L('#e8112d'),.02,.008,font=J,loc=(0,0,z)))
        if face=='dots':
            for i,(x,y) in enumerate(((-.24,.38),(.24,.38),(-.24,0),(.24,0),(-.24,-.38),(.24,-.38))): o.append(cyl(.165,.05,L('#0c9a45' if i<2 else '#e8112d'),.018,loc=(x,y,z))); o.append(cyl(.07,.07,L('#ffffff'),.012,loc=(x,y,z+.01)))
        if face=='bam':
            for x,y,c in ((-.26,.3,'#0c9a45'),(0,.3,'#1c49d8'),(.26,.3,'#0c9a45'),(-.26,-.3,'#0c9a45'),(0,-.3,'#e8112d'),(.26,-.3,'#0c9a45')): o.append(cap(.062,.34,L(c),loc=(x,y,z),rot=(90,0,0))); o.append(ball(.082,L(c),seg=24,loc=(x,y,z)))
        return turn(o,rot,loc)
    t('bam',(-.42,.62,.71),(90,0,14)); t('dots',(.74,.46,.71),(90,0,-14)); t('dragon',(.06,-.52,.02),(0,0,-16))
def i_solitaire():
    card('s','A',(.40,-.5,1.0),(80,0,-8)); card('h','K',(-.44,.32,1.12),(82,0,12)); card('c','Q',(-.02,-.06,1.06),(81,0,2))
ICONS=dict(chess=(i_chess,dict(target=(.06,0,.84),dist=6.0)),checkers=(i_checkers,dict(target=(.02,0,.72),dist=6.2,el=30)),ludo=(i_ludo,dict(target=(0,0,.72),dist=6.3,el=26)),eights=(i_eights,dict(target=(0,0,1.0),dist=5.7,az=-10,el=12)),mahjong=(i_mahjong,dict(target=(.1,0,.66),dist=6.0,az=-14,el=32)),solitaire=(i_solitaire,dict(target=(0,0,1.03),dist=5.8,az=-12,el=12)))
def icon(n,px=480,samples=88):
    f,c=ICONS[n]; reset(px,samples); bright(.62,.5,.28); studio(); f(); ground(); camera(**c); shoot('i-'+n,OUT); clean(f'{OUT}/i-{n}.png')
if __name__=='__main__':
    a=sys.argv[1:]; q=24 if '-q' in a else 80; w=[x for x in a if x[0]!='-']
    for x in w or ['chess','checkers','ludo','dice']:
        if x in('chess','checkers','ludo','cards','tile'): globals()[x](samples=q)
        elif x=='dice': dice(samples=q)
        elif x[:2]=='i-': icon(x[2:],230 if q<30 else 480,24 if q<30 else 88)
        elif x[0]=='x': dice(samples=q,only=[int(x[2:])])
        else: chess([x],samples=q)
