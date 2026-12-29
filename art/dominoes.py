# The dominoes: seen from above, upright and lying down; their blue back; and the icon of the game. pack.py cuts every picture into two halves, so that seven numbers make all 28 tiles.
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys; sys.path.insert(0,HERE)
from pieces import *
HUE={1:'#0b5cff',2:'#0a9a44',3:'#e8112d',4:'#7a22e8',5:'#f57600',6:'#111c4c'}
SPOT={0:[],1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,1),(1,1),(-1,-1),(1,-1)],5:[(-1,1),(1,1),(0,0),(-1,-1),(1,-1)],6:[(-1,1),(1,1),(-1,0),(1,0),(-1,-1),(1,-1)]}
W,H,T,BLUE=.955,1.955,.44,.17 # width, length, thickness, and how much of it is the blue back
def solid(o): # the shape with everything applied to it, as a plain mesh in the middle of the world
    bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(d)); me.transform(o.matrix_world); o.modifiers.clear(); o.data=me; o.location=(0,0,0); o.rotation_euler=(0,0,0); o.scale=(1,1,1); return o
def domino(a,b,back=False): # a at the top, b at the bottom; lies on the ground, its face up
    top=solid(slab(W,H,T-BLUE,.15,L('#0b5cff' if back else '#fffbf2',r=.26),.055,loc=(0,0,BLUE))); low=solid(slab(W,H,BLUE+.06,.15,L('#fffbf2' if back else '#0b5cff'),.05)); o=[top,low]
    if back: o.append(solid(ring(.3,.018,L('#8db4ff'),loc=(0,0,T),scale=(1,1,.6)))); return o
    pips=[(n,x*.262,y*.262+s*.489) for n,s in ((a,1),(b,-1)) for x,y in SPOT[n]]; r=.112
    for n,x,y in pips: cut(top,cyl(r,.2,None,0,v=48,loc=(x,y,T)))
    for n,x,y in pips: o.append(solid(lathe([(0,-.058),(r*.45,-.05),(r*.8,-.026),(r*1.02,.004),(r*1.1,.004)],L(HUE[n],r=.3),steps=48,loc=(x,y,T))))
    o.append(solid(box(.80,.034,.02,L('#a9b6d8'),.006,loc=(0,0,T-.004)))); o.append(solid(ball(.082,GOLD(),seg=48,loc=(0,0,T-.012),scale=(1,1,.62)))); return o
PX=150; LEAN=.31 # pixels for one unit; how far the tile leans back, so that its front edge shows and its face stays a true rectangle
def flat(name,a,b,lying=False,back=False,samples=90):
    reset(256,samples); shade(.62); s=bpy.context.scene; k=.60
    area((-4,5,8),(0,0,0),3.6,900*k,sy=4); area((6,2,5),(1,0,0),1.2,240*k,(1,.97,.93),sy=4); area((0,-7,4),(0,-1,0),4,430*k,sy=2.4)
    for o in domino(a,b,back):
        if lying: o.data.transform(Matrix.Rotation(R(90),4,'Z'))
        o.data.transform(Matrix(((1,0,0,0),(0,1,LEAN,0),(0,0,1,0),(0,0,0,1))))
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=2.0 if lying else 2.14; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); up=T*LEAN; o.location=(0,up+(.5 if lying else 1)-(1.14 if lying else 2.14)/2,12); s.camera=o
    s.render.resolution_x,s.render.resolution_y=(2*PX,round(1.14*PX)) if lying else (PX,round(2.14*PX)); shoot(name,OUT)
def i_dominoes():
    turn(domino(6,6),(86,0,20),(-.66,.42,1.0),1.0); turn(domino(5,3),(86,0,-20),(.70,.46,1.0),1.0); turn(domino(4,1),(24,0,-64),(.02,-.66,.40),.98)
ICONS['dominoes']=(i_dominoes,dict(target=(.02,0,.80),dist=6.5,az=-12,el=24))
def pack(): # columns: the numbers 0 to 6 and the back. rows: upper half, lower half, left half, right half; each one unit wide and 1.14 high, because the front edge hangs over
    from PIL import Image
    P,Q=PX,round(1.14*PX); S=Image.new('RGBA',(8*P,4*Q),(0,0,0,0)); op=lambda n: Image.open(f'{OUT}/{n}.png').convert('RGBA')
    for v in range(8):
        u=op('o-b' if v==7 else f'o-u{v}'); S.paste(u.crop((0,0,P,Q)),(v*P,0)); S.paste(u.crop((0,P,P,P+Q)),(v*P,Q))
        if v<7: l=op(f'o-l{v}'); S.paste(l.crop((0,0,P,Q)),(v*P,2*Q)); S.paste(l.crop((P,0,2*P,Q)),(v*P,3*Q))
    f=ROOT+'src/play/dominoes.webp'; S.save(f,quality=88,method=6,alpha_quality=92); g=ROOT+'src/3d/i-dominoes.webp'; op('i-dominoes').resize((320,320),Image.LANCZOS).save(g,quality=86,method=6); print(S.size,os.path.getsize(f)//1024,'KB; icon',os.path.getsize(g)//1024,'KB')
if __name__=='__main__':
    a=sys.argv[1:]; q='-q' in a; w=[x for x in a if x[0]!='-'] or ['up','lie','back','icon','pack']; n=24 if q else 90
    if 'up' in w: [flat(f'o-u{i}',i,i,samples=n) for i in ([5] if q else range(7))]
    if 'lie' in w: [flat(f'o-l{i}',i,i,True,samples=n) for i in ([6] if q else range(7))]
    if 'back' in w: flat('o-b',0,0,back=True,samples=n)
    if 'icon' in w: icon('dominoes',230 if q else 480,24 if q else 88)
    if 'pack' in w: pack()
