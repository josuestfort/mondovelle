import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh
def vane(R,phase,twist,cols,w=.92,rin=0.0,th=.03):
    """twisted cat's-eye blade through the middle of the marble, colored along its width"""
    me=bpy.data.meshes.new('v'); bm=bmesh.new(); N,M=120,28; grid=[]
    for i in range(N+1):
        z=-1+2*i/N; z*=.93; lim=math.sqrt(max(0,1-z*z))*.9; row=[]
        for j in range(M+1):
            t=-1+2*j/M; prof=math.cos(z*math.pi/2)**.75; r=t*w*prof*lim*.98; a=phase+twist*z+.25*math.sin(t*2.2)*(1-abs(z)); row.append(bm.verts.new((r*math.cos(a)*R,r*math.sin(a)*R,z*R)))
        grid.append(row)
    for i in range(N):
        for j in range(M):
            f=bm.faces.new((grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1])); f.material_index=min(len(cols)-1,int((j+.5)/M*len(cols))); f.smooth=True
    bm.to_mesh(me); o=bpy.data.objects.new('v',me); bpy.context.collection.objects.link(o)
    for c in cols: m=mat('lacquer',c,r=.4,em=.42); me.materials.append(m)
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=th*R; s.offset=0
    return o
def marble(name,cols,res=420,tilt=(62,18,24),glass='#ffffff',samples=110):
    s=reset(res,samples); bright(); s.cycles.film_transparent_glass=False
    area((-2.6,-3.4,4.2),(0,0,0),2.0,420,sy=2.3); area((3.8,-1.6,.6),(0,0,0),.55,120,sy=2.6); area((.2,3.6,2.6),(0,0,0),3,160,sy=2.2)
    ball(1,mat('glass',glass,ior=1.42),seg=160)
    import random; n=len(cols)
    H=bpy.data.objects.new('h',None); bpy.context.collection.objects.link(H)
    for k,c in enumerate(cols): v=vane(1,math.pi*k/n,1.5,c); v.parent=H
    H.rotation_euler=[math.radians(a) for a in tilt]
    camera((0,0,0),7.6,0,8,118); shoot(name)
SETS={
 'mondo':[['#0036e6','#1f8bff','#0036e6'],['#ffffff','#ff8a1f','#ff5a00'],['#0a49ff','#7fd0ff','#0a49ff']],
 'world':[['#0b5cff','#7cc4ff','#0b5cff'],['#ffffff','#0b5cff','#bfe1ff'],['#003bd1','#4aa3ff','#003bd1']],
 'politics':[['#6a2bff','#c3a6ff','#6a2bff'],['#ffffff','#8c4dff','#ffffff'],['#4310c9','#a46bff','#4310c9']],
 'business':[['#ffb300','#ffe27a','#ff8a00'],['#ffffff','#ffb300','#ffffff'],['#ff8a00','#ffd23f','#ff8a00']],
 'science':[['#00b8d9','#a6f3ff','#00b8d9'],['#ffffff','#00c9e8','#ffffff'],['#0089b3','#4fe3ff','#0089b3']],
 'environment':[['#12b347','#a8f06a','#12b347'],['#ffffff','#2fd05f','#ffffff'],['#00863a','#6fe36a','#00863a']],
 'health':[['#ff2d55','#ffb3c1','#ff2d55'],['#ffffff','#ff4d6d','#ffffff'],['#d9003c','#ff7a93','#d9003c']],
 'culture':[['#ff4fd8','#ffd0f3','#ff7a00'],['#ffffff','#ff5fc8','#ffffff'],['#d017a5','#ff9be3','#ff5a1f']]}
SETS['wild']=[['#e8112d','#ff8a96','#e8112d'],['#1c49d8','#7fb0ff','#1c49d8'],['#ff8a00','#ffd23f','#ff8a00'],['#0c9a45','#8fe06a','#0c9a45']] # the eight in Crazy Eights; render it with 200 pixels
if __name__=='__main__':
    q='-q' in sys.argv
    for n in ([a for a in sys.argv[1:] if a[0]!='-'] or SETS): marble('m-'+n,SETS[n],res=240 if q else 560 if n=='mondo' else 200 if n=='wild' else 320,samples=40 if q else 110)
