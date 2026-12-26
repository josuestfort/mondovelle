# Three skies with real cloud volumes: rays are followed through noise, once, here. The game only loads the finished pictures.
import sys, math, base64, io, time
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
W, H = 4096, 768  # all around, and from the horizon (with a little below it) up to the zenith
FRAG = '''#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform vec3 S; uniform vec3 SUN, ZEN, MID, HOR, GLOW; uniform float COVER, BASE, THICK, SEED, HAZE, SOFT, SIZE; uniform vec2 OFF;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float worley(vec3 p){vec3 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=g+vec3(h13(i+g),h13(i+g+17.3),h13(i+g+41.7))-f;d=min(d,dot(c,c));}return sqrt(d);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float wf(vec3 p){return (1.-worley(p))*.62+(1.-worley(p*2.17+5.))*.26+(1.-worley(p*4.6+9.))*.12;}
float rm(float v,float a,float b){return clamp((v-a)/(b-a),0.,1.);}
// where clouds may stand, and how tall they grow there
vec2 plan(vec2 q){float a=fbm(vec3(q*.00027,SEED)),b=fbm(vec3(q*.00066+7.,SEED+4.));float c=smoothstep(1.-COVER,1.-COVER+.17,a*.74+b*.34)*smoothstep(1500.,4600.,length(q))*(1.-smoothstep(.945,.99,dot(normalize(vec3(q.x,BASE+THICK*.25,q.y)),S)));return vec2(c,mix(.22,1.,smoothstep(.15,.95,c))*mix(.6,1.1,b));}
float dens(vec3 p,bool fine){float h=(p.y-BASE)/THICK;if(h<0.||h>1.05)return 0.;vec2 m=plan(p.xz);if(m.x<.02)return 0.;float t=h/max(.05,m.y);if(t>1.)return 0.;vec3 q=p/SIZE+SEED*3.;float w=wf(q),n=fbm(q*1.3+2.),s=rm(n,w*.0+(1.-w)*.62-.10,1.);float g=smoothstep(0.,.055,h)*(1.-smoothstep(.30,1.,t));float d=rm(s*g*(.55+.75*m.x)+w*.42*g,.52-.16*m.x,1.);if(d<=0.)return 0.;if(fine){vec3 e=p/SIZE*5.3+vec3(0.,-h*1.4,0.);float x=wf(e)*.7+fbm(e*2.3)*.3;x=mix(1.-x,x,clamp(h*5.,0.,1.));d=rm(d,(1.-x)*.34*(1.-.5*d),1.);}return d*SOFT;}
vec3 sky(vec3 d){float e=max(d.y,0.);vec3 c=mix(HOR,MID,smoothstep(0.,.20,e));c=mix(c,ZEN,smoothstep(.10,.85,e));float a=max(dot(d,S),0.);c+=GLOW*(.55*pow(a,5.)*(1.-.5*e)+.9*pow(a,40.)+3.2*pow(a,420.));return c;}
void main(){vec2 uv=(gl_FragCoord.xy+OFF)/R;float az=(uv.x-.5)*6.2831853,el=-.035+pow(uv.y,1.55)*1.606;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));vec3 c=sky(d);
 if(d.y>.008){float t0=BASE/d.y,t1=min((BASE+THICK)/d.y,t0+14000.);if(t0<70000.){const int N=110;float dt=(t1-t0)/float(N),T=1.,j=h13(vec3(gl_FragCoord.xy+OFF,3.));vec3 L=vec3(0.);float mu=dot(d,S),at=0.,aw=0.;
   for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dt;vec3 p=d*t;p.y=t*d.y+t*t/12742000.;float q=dens(p,true);if(q>0.){float ld=0.,st=34.;vec3 lp=p;for(int k=0;k<7;k++){lp+=S*st;ld+=dens(lp,k<3)*st;st*=1.55;}float h=(p.y-BASE)/THICK;vec3 lit=vec3(0.);float A=1.,B=1.,C=1.;for(int k=0;k<4;k++){float gg=.72*C,ph=(1.-gg*gg)/pow(max(1e-3,1.+gg*gg-2.*gg*mu),1.5)*.28+.24*(1.-.5*C)+.16;lit+=SUN*A*ph*exp(-ld*.030*B);A*=.58;B*=.34;C*=.45;}lit+=mix(HOR*.30+MID*.16,ZEN*1.0+MID*.62,smoothstep(0.,.8,h))*(.55+.45*exp(-q*3.));float a=1.-exp(-q*dt*.034);L+=T*a*lit;at+=T*a*t;aw+=T*a;T*=1.-a;if(T<.01)break;}}
   float far=aw>0.?at/aw:0.,f=1.-exp(-far*HAZE);vec3 hz=sky(normalize(vec3(d.x,.03,d.z)));c=c*T+mix(L,hz*(1.-T),f);}
   float ci=fbm(vec3(d.xz/(d.y+.16)*1.7,SEED))*fbm(vec3(d.xz/(d.y+.16)*vec2(5.,1.3)+4.,SEED+2.));c+=smoothstep(.20,.52,ci)*.16*(HOR+SUN*.12)*smoothstep(.05,.35,d.y);}
 c=max(c,0.);vec3 s=c/(1.+c);s=pow(s,vec3(1./2.2));float n=(h13(vec3(gl_FragCoord.xy+OFF,9.))-.5)/255.;o=vec4(s+n,1.);}'''
MOODS = {  # sun: height and direction in degrees (0 is straight ahead, right is positive)
  'coast': dict(sun=(34, 38), SUN=(3.5, 3.2, 2.75), ZEN=(.075, .22, .62), MID=(.24, .52, .98), HOR=(.80, .98, 1.12), GLOW=(1.1, .95, .7), COVER=.475, BASE=1100., THICK=2100., SEED=33.4, HAZE=.000040, SOFT=1.3, SIZE=1700.),
  'valley': dict(sun=(24, -42), SUN=(3.9, 3.0, 2.0), ZEN=(.085, .20, .50), MID=(.33, .50, .80), HOR=(1.10, .98, .82), GLOW=(1.7, 1.15, .55), COVER=.49, BASE=1200., THICK=2500., SEED=18.4, HAZE=.000042, SOFT=1.3, SIZE=1900.),
  'pass': dict(sun=(10.5, -26), SUN=(5.0, 2.55, 1.15), ZEN=(.075, .125, .36), MID=(.50, .36, .50), HOR=(1.65, .82, .42), GLOW=(2.6, 1.15, .36), COVER=.50, BASE=1500., THICK=2000., SEED=4.1, HAZE=.000034, SOFT=1.2, SIZE=1600.) }
PAGE = '''<canvas id=c></canvas><script>
function run(src,U,W,H,x0,y0,w,h){const c=document.getElementById('c');if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=window.g||(window.g=c.getContext('webgl2',{preserveDrawingBuffer:true}));if(!window.p){const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,'#version 300 es\\nvoid main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0,1);}'],[g.FRAGMENT_SHADER,src]]){const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(q));g.attachShader(p,q)}g.linkProgram(p);g.useProgram(p);window.p=p}g.viewport(0,0,w,h);const u=n=>g.getUniformLocation(window.p,n);g.uniform2f(u('R'),W,H);g.uniform2f(u('OFF'),x0,y0);for(const k in U){const v=U[k];Array.isArray(v)?g.uniform3f(u(k),...v):g.uniform1f(u(k),v)}g.drawArrays(g.TRIANGLES,0,3);const px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';for(let i=0;i<px.length;i+=8192)s+=String.fromCharCode.apply(null,px.subarray(i,i+8192));return btoa(s)}</script>'''
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.set_content(PAGE); want = [a for a in sys.argv[1:] if '=' not in a] or list(MOODS); over = {a.split('=')[0]: float(a.split('=')[1]) for a in sys.argv[1:] if '=' in a}; small = over.pop('small', 0); W, H = (1024, 256) if small else (W, H)
    for name in want:
        m = {**MOODS[name], **over}; el, az = (math.radians(x) for x in m.pop('sun')); m['S'] = [math.sin(az) * math.cos(el), math.sin(el), -math.cos(az) * math.cos(el)]; t = time.time(); im = np.zeros((H, W, 3), np.uint8); q = 128
        for y in range(0, H, q):
            for x in range(0, W, q):
                d = np.frombuffer(base64.b64decode(g.evaluate('([s,u,W,H,x,y,w,h])=>run(s,u,W,H,x,y,w,h)', [FRAG, {k: (list(v) if isinstance(v, (tuple, list)) else v) for k, v in m.items()}, W, H, x, y, q, q])), np.uint8).reshape(q, q, 4); im[y:y + q, x:x + q] = d[..., :3]
        i = Image.fromarray(im[::-1]); tag = f'-{int(over.get("SEED", 0) * 10)}' if small else ''; small or i.save(f'src/assets/sky-{name}.webp', quality=84, method=6); i.save(f'/tmp/sky-{name}{tag}.png'); f = io.BytesIO(); i.save(f, 'webp', quality=84, method=6); print(name, 'sun', [round(x, 3) for x in m['S']], f'{time.time() - t:.0f}s', len(f.getvalue()) // 1024, 'KB')
    b.close()
