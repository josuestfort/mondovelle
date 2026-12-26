import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import bpy,math,sys,os
from mathutils import Vector,Matrix
V=Vector
FONT=HERE+'font/wix800.ttf'
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return [(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c]+[1]
def reset(res=640,samples=72):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=10; c.transmission_bounces=10; c.glossy_bounces=5; c.transparent_max_bounces=10; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=s.render.resolution_y=res; s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.threads_mode='AUTO'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; n.clear()
    o=n.new('ShaderNodeOutputWorld'); b=n.new('ShaderNodeBackground'); r=n.new('ShaderNodeValToRGB'); t=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); m=n.new('ShaderNodeMapRange')
    m.inputs[1].default_value=-1; m.inputs[2].default_value=1; l.new(t.outputs['Generated'],sp.inputs[0]); l.new(sp.outputs[2],m.inputs[0]); l.new(m.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); l.new(b.outputs[0],o.inputs[0])
    e=r.color_ramp.elements; e[0].position=.0; e[0].color=(.30,.33,.40,1); e[1].position=1; e[1].color=(1,1,1,1); x=e.new(.5); x.color=(.62,.66,.74,1); x=e.new(.56); x.color=(.9,.92,.96,1); b.inputs[1].default_value=.62
    return s
def bright(top=1.15,mid=1.0,low=.82):
    e=bpy.context.scene.world.node_tree.nodes['Color Ramp'].color_ramp.elements
    for x,v in zip(e,(low,mid*.93,mid,top)): x.color=(v*.985,v*.99,v,1)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=1
def area(loc,to,size,power,color=(1,1,1),shape='RECTANGLE',sy=None):
    d=bpy.data.lights.new('a','AREA'); d.shape=shape; d.size=size; d.size_y=sy or size; d.energy=power; d.color=color; o=bpy.data.objects.new('a',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); return o
def studio():
    area((-3.0,-3.0,5.0),(0,0,.6),2.2,420,sy=2.8)            # key: big soft window, top left
    area((4.2,-1.8,2.6),(0,0,.7),.8,170,(1,.98,.95),sy=3.4)  # strip on the right
    area((.4,4.2,3.4),(0,0,.8),3.0,260,(.93,.96,1),sy=1.4)    # rim from behind
    area((0,-5,1.0),(0,0,.8),3.4,120,sy=1.8)                   # front fill
def camera(target=(0,0,.78),dist=7.2,az=-24,el=20,lens=70):
    a,e=math.radians(az),math.radians(el); d=bpy.data.cameras.new('c'); d.lens=lens; o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o)
    o.location=V(target)+V((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist; o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o; return o
def ground(size=14):
    bpy.ops.mesh.primitive_plane_add(size=size); o=bpy.context.object; o.is_shadow_catcher=True; o.visible_glossy=False; o.visible_transmission=False; return o
_m={}
def mat(kind,color='#ffffff',**k):
    m=bpy.data.materials.new(kind); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; I=p.inputs; I['Base Color'].default_value=lin(color)
    if kind=='lacquer': I['Roughness'].default_value=k.get('r',.22); I['Coat Weight'].default_value=1; I['Coat Roughness'].default_value=.02; I['Coat IOR'].default_value=1.65; I['Specular IOR Level'].default_value=.6
    if k.get('em'): I['Emission Color'].default_value=lin(color); I['Emission Strength'].default_value=k['em']
    if kind=='pearl': I['Roughness'].default_value=.24; I['Coat Weight'].default_value=1; I['Coat Roughness'].default_value=.03; I['Thin Film Thickness'].default_value=k.get('t',420); I['Thin Film IOR'].default_value=1.45; I['Metallic'].default_value=.25
    if kind=='chrome': I['Metallic'].default_value=1; I['Roughness'].default_value=k.get('r',.07)
    if kind=='glass': I['Transmission Weight'].default_value=1; I['Roughness'].default_value=k.get('r',0); I['IOR'].default_value=k.get('ior',1.45)
    if kind=='glow': I['Emission Color'].default_value=lin(color); I['Emission Strength'].default_value=k.get('s',1.2)
    if kind=='glass':  # let light through to the ground instead of a black shadow
        t=m.node_tree; n=t.nodes; l=t.links; out=n['Material Output']; mx=n.new('ShaderNodeMixShader'); tr=n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=[min(1,x*.55+.4) for x in lin(color)[:3]]+[1]; lp=n.new('ShaderNodeLightPath'); l.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); l.new(p.outputs[0],mx.inputs[1]); l.new(tr.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    return m
def put(o,m,smooth=True,bevel=0,seg=5,loc=None,rot=None,scale=None):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if loc: o.location=loc
    if rot: o.rotation_euler=[math.radians(a) for a in rot]
    if scale: o.scale=scale
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(40); b.harden_normals=False
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
        if bevel: w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    return o
def box(x,y,z,m,bevel=.08,**k): bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.data.transform(Matrix.Diagonal((x,y,z,1))); return put(o,m,bevel=bevel,**k)
def cyl(r,h,m,bevel=.05,v=96,**k): bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=v); return put(bpy.context.object,m,bevel=bevel,**k)
def ball(r,m,seg=96,**k): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=seg,ring_count=seg//2); return put(bpy.context.object,m,**k)
def ring(R,r,m,**k): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=128,minor_segments=40); return put(bpy.context.object,m,**k)
def cap(r,h,m,**k):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=48,ring_count=24); o=bpy.context.object
    for v in o.data.vertices: v.co.z+= h/2 if v.co.z>1e-5 else -h/2 if v.co.z<-1e-5 else 0
    return put(o,m,**k)
def text(s,size,m,depth=.12,bevel=.035,font=FONT,align='CENTER',**k):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(font,check_existing=True); c.size=size; c.extrude=depth/2; c.bevel_depth=bevel; c.bevel_resolution=5; c.align_x=align; c.align_y='CENTER'; c.resolution_u=16; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if k.get('loc'): o.location=k['loc']
    if k.get('rot'): o.rotation_euler=[math.radians(a) for a in k['rot']]
    return o
def lathe(pts,m,steps=128,**k): # pts: (radius,z) profile
    import bmesh; me=bpy.data.meshes.new('l'); bm=bmesh.new(); rings=[]
    for r,z in pts: rings.append([bm.verts.new((r*math.cos(2*math.pi*i/steps),r*math.sin(2*math.pi*i/steps),z)) for i in range(steps)] if r>1e-6 else [bm.verts.new((0,0,z))])
    for a,b in zip(rings,rings[1:]):
        for i in range(steps):
            j=(i+1)%steps
            if len(a)==1 and len(b)==1: continue
            f=[a[0],b[j],b[i]] if len(a)==1 else [a[i],a[j],b[0]] if len(b)==1 else [a[i],a[j],b[j],b[i]]
            try: bm.faces.new(f)
            except ValueError: pass
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o); return put(o,m,**k)
def poly(pts,h,m,bevel=.05,**k): # extruded outline in XY
    import bmesh; me=bpy.data.meshes.new('p'); bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in pts]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,verts=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)],vec=(0,0,h)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o); return put(o,m,bevel=bevel,**k)
def shoot(name,out=HERE+'out'):
    s=bpy.context.scene; s.render.filepath=f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
