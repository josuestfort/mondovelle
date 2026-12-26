# The 42 faces of the mahjong tiles as one drawing: circles, bamboo, characters, winds, dragons, flowers and seasons. Brush characters from Yuji Boku (SIL Open Font License).
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import math
from fontTools.ttLib import TTFont; from fontTools.pens.svgPathPen import SVGPathPen; from fontTools.pens.boundsPen import BoundsPen
F=TTFont(HERE+'font/YujiBoku-Regular.ttf'); GS=F.getGlyphSet(); CM=F.getBestCmap(); D=TTFont(HERE+'font/wix800.ttf'); DS=D.getGlyphSet(); DM=D.getBestCmap()
W,H=150,200; NAVY,RED,GREEN,BLUE='#17256e','#d90d2b','#0a8a3c','#1450dc'
def glyph(ch,cx,cy,size,fill,gs=GS,cm=CM): # fitted into a square of this size around cx, cy
    g=gs[cm[ord(ch)]]; b=BoundsPen(gs); g.draw(b); x0,y0,x1,y1=b.bounds; k=size/max(x1-x0,y1-y0); p=SVGPathPen(gs,ntos=lambda v:str(round(v))); g.draw(p); return f'<path transform="translate({cx-k*(x0+x1)/2:.1f} {cy+k*(y0+y1)/2:.1f}) scale({k:.4f} {-k:.4f})" d="{p.getCommands()}" fill="{fill}"/>'
def dot(x,y,r,c,big=False):
    o=f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#g{c})"/><circle cx="{x}" cy="{y}" r="{r*.74:.1f}" fill="none" stroke="#fffaf0" stroke-width="{r*.13:.1f}"/><circle cx="{x}" cy="{y}" r="{r*.42:.1f}" fill="#fffaf0"/><circle cx="{x}" cy="{y}" r="{r*.26:.1f}" fill="url(#g{c})"/>'
    if big: o=f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#gg)"/><circle cx="{x}" cy="{y}" r="{r*.88:.1f}" fill="#fffaf0"/>'+''.join(f'<ellipse cx="{x}" cy="{y-r*.6:.1f}" rx="{r*.17:.1f}" ry="{r*.25:.1f}" fill="url(#g{"rb"[i%2]})" transform="rotate({i*30} {x} {y})"/>' for i in range(12))+f'<circle cx="{x}" cy="{y}" r="{r*.36:.1f}" fill="url(#gg)"/><circle cx="{x}" cy="{y}" r="{r*.22:.1f}" fill="#fffaf0"/><circle cx="{x}" cy="{y}" r="{r*.13:.1f}" fill="url(#gr)"/>'
    return o+f'<ellipse cx="{x-r*.3:.1f}" cy="{y-r*.52:.1f}" rx="{r*.36:.1f}" ry="{r*.17:.1f}" fill="#fff" opacity=".62" transform="rotate(-28 {x-r*.3:.1f} {y-r*.52:.1f})"/>'
def stick(x,y,h,c,a=0,w=17):
    q=h/2; return f'<g transform="translate({x} {y}) rotate({a})"><rect x="{-w*.4}" y="{-q}" width="{w*.8}" height="{h}" rx="{w*.4}" fill="url(#s{c})"/><rect x="{-w/2}" y="{-q}" width="{w}" height="{w*.55:.1f}" rx="{w*.27:.1f}" fill="url(#s{c})"/><rect x="{-w/2}" y="{q-w*.55:.1f}" width="{w}" height="{w*.55:.1f}" rx="{w*.27:.1f}" fill="url(#s{c})"/><rect x="{-w/2}" y="{-w*.28:.1f}" width="{w}" height="{w*.55:.1f}" rx="{w*.27:.1f}" fill="url(#s{c})"/><rect x="{-w*.22:.1f}" y="{-q+w*.2:.1f}" width="{w*.16:.1f}" height="{h-w*.4:.1f}" rx="{w*.08:.1f}" fill="#fff" opacity=".7"/></g>'
def bird(): # one bamboo is a bird
    o=''.join(f'<path d="M66 132 C{40+i*12} {150+abs(i-2)*-4} {24+i*16} 172 {20+i*19} {184-abs(i-2)*4}" stroke="url(#s{"gbrbg"[i]})" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="{20+i*19}" cy="{184-abs(i-2)*4}" r="8.500" fill="url(#g{"rgbgr"[i]})"/>' for i in range(5))
    return o+'<path d="M104 50 C124 62 122 108 96 130 C80 144 56 142 50 126 C44 108 62 104 74 90 C84 78 84 60 104 50Z" fill="url(#gg)"/><path d="M58 122 C62 100 84 96 96 82 C104 104 92 130 72 132 C64 132 58 128 58 122Z" fill="url(#gb)"/><circle cx="100" cy="44" r="19" fill="url(#gg)"/><path d="M116 40 L138 46 L116 52Z" fill="url(#gy)"/><circle cx="105" cy="40" r="5" fill="#fff"/><circle cx="106.500" cy="40" r="2.600" fill="#17256e"/><path d="M92 28 C86 14 92 10 96 22 C98 8 106 10 104 24 C112 12 118 18 108 28Z" fill="url(#gr)"/><ellipse cx="92" cy="36" rx="7" ry="4" fill="#fff" opacity=".55" transform="rotate(-35 92 36)"/>'
def petals(x,y,n,r0,rx,ry,c,a0=0): return ''.join(f'<ellipse cx="{x}" cy="{y-r0}" rx="{rx}" ry="{ry}" fill="url(#g{c})" stroke="#fff" stroke-width="1.500" transform="rotate({a0+i*360/n:.1f} {x} {y})"/>' for i in range(n))
def panel(c): return f'<rect x="13" y="13" width="124" height="174" rx="16" fill="{c}"/>'
def flower(i):
    o=panel('#ffe3ec'); leaf='<path d="M75 184 C74 160 76 140 75 118" stroke="#0a8a3c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M75 160 C52 160 40 146 36 132 C58 130 72 142 75 160Z M75 168 C96 166 110 152 114 138 C92 136 78 148 75 168Z" fill="url(#gg)"/>'
    if i==0: o+=leaf+petals(75,80,5,30,23,27,'p')+'<circle cx="75" cy="80" r="14" fill="url(#gy)"/>'
    if i==1: o+=leaf+petals(75,80,6,31,14,32,'v')+petals(75,80,3,15,9,16,'p',60)+'<circle cx="75" cy="80" r="8" fill="url(#gy)"/>'
    if i==2: o+=leaf+petals(75,80,14,36,8.5,22,'y')+petals(75,80,10,21,8,16,'o',18)+'<circle cx="75" cy="80" r="11" fill="url(#gr)"/>'
    if i==3: o+=''.join(stick(x,y,h,'g',a,15) for x,y,h,a in ((52,112,130,3),(98,120,112,-4)))+''.join(f'<path d="M0 0 C14 -16 38 -18 50 -8 C36 8 14 10 0 0Z" fill="url(#gg)" transform="translate({x} {y}) rotate({a}) scale({s})"/>' for x,y,a,s in ((54,66,-20,1),(52,90,196,.8),(98,84,-30,.8),(100,110,10,.8),(54,130,-14,.8),(96,140,200,.8)))
    return o
def season(i):
    o=panel('#ddeaff')
    if i==0: o+='<path d="M75 176 C75 140 75 120 75 96" stroke="#0a8a3c" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M75 112 C74 72 44 58 26 62 C28 92 48 114 75 112Z" fill="url(#gg)"/><path d="M75 100 C78 56 104 36 126 38 C128 74 106 102 75 100Z" fill="url(#gg)"/><ellipse cx="75" cy="178" rx="38" ry="7" fill="#a4683a"/>'
    if i==1: o+=''.join(f'<rect x="69" y="32" width="12" height="26" rx="6" fill="url(#go)" transform="rotate({k*36} 75 100)"/>' for k in range(10))+'<circle cx="75" cy="100" r="33" fill="url(#gy)"/><ellipse cx="66" cy="84" rx="14" ry="7" fill="#fff" opacity=".65" transform="rotate(-28 66 84)"/>'
    if i==2: o+='<path d="M75 176 L75 128" stroke="#a4461a" stroke-width="8" stroke-linecap="round"/><path d="M75 32 L88 62 L106 50 L102 82 L130 82 L112 104 L124 118 L94 124 L75 142 L56 124 L26 118 L38 104 L20 82 L48 82 L44 50 L62 62Z" fill="url(#go)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M75 134 L75 62 M75 112 L50 92 M75 112 L100 92" stroke="#fff" stroke-width="3.500" opacity=".75" stroke-linecap="round"/>'
    if i==3: o+=''.join(f'<g transform="rotate({k*60} 75 100)" stroke="url(#sb)" stroke-width="9" stroke-linecap="round" fill="none"><path d="M75 100 L75.010 42 M75 62 L58 48 M75 62 L92 48"/></g>' for k in range(6))+'<circle cx="75" cy="100" r="11" fill="url(#gb)"/>'
    return o
def small(ch,c=NAVY): return glyph(ch,23,26,17,c,DS,DM)
def face(f):
    if f<9:
        P=[[(75,102,56,'g',1)],[(75,56,33,'g'),(75,146,33,'b')],[(42,48,26,'b'),(75,102,26,'r'),(108,156,26,'g')],[(46,56,27,'b'),(106,56,27,'g'),(46,146,27,'g'),(106,146,27,'b')],[(42,52,24,'b'),(108,52,24,'g'),(75,101,24,'r'),(42,150,24,'g'),(108,150,24,'b')],[(48,46,23,'g'),(102,46,23,'g'),(48,102,23,'r'),(102,102,23,'r'),(48,155,23,'r'),(102,155,23,'r')],[(44,34,17,'g'),(76,54,17,'g'),(108,74,17,'g'),(50,112,21,'r'),(100,112,21,'r'),(50,162,21,'r'),(100,162,21,'r')],[(x,y,19.5,'b') for y in (34,78,122,166) for x in (52,98)],[(x,y,19.5,c) for y,c in ((42,'b'),(100,'r'),(158,'g')) for x in (33,75,117)]][f]
        return ''.join(dot(*p) for p in P)+(small(str(f+1)) if f not in(6,7,8) else '')
    if f==9: return bird()+small('1')
    if f<18:
        n=f-8; S={2:[(75,58,72,'b'),(75,142,72,'g')],3:[(75,58,72,'r'),(48,142,72,'g'),(102,142,72,'b')],4:[(48,58,72,'b'),(102,58,72,'g'),(48,142,72,'g'),(102,142,72,'b')],5:[(42,56,70,'g'),(108,56,70,'b'),(75,100,72,'r'),(42,144,70,'b'),(108,144,70,'g')],6:[(x,y,72,c) for y,c in ((58,'g'),(142,'b')) for x in (40,75,110)],7:[(75,38,50,'r')]+[(x,y,50,c) for y,c in ((100,'g'),(158,'b')) for x in (40,75,110)],8:[(30,58,68,'g'),(60,58,72,'b',-24),(90,58,72,'b',24),(120,58,68,'g'),(30,142,68,'b'),(60,142,72,'g',24),(90,142,72,'g',-24),(120,142,68,'b')],9:[(x,y,50,c) for x,c in ((40,'g'),(75,'r'),(110,'b')) for y in (42,100,158)]}[n]
        return ''.join(stick(*(s if len(s)>4 else s+(0,))) for s in S)+(small(str(n)) if n not in(6,8,9) else '')
    if f<27: n=f-18; return glyph('一二三四五六七八九'[n],82,58,72 if n not in(0,) else 66,NAVY)+glyph('萬',78,144,80,RED)+small(str(n+1))
    if f<31: return glyph('東南西北'[f-27],78,106,108,NAVY)+small('ESWN'[f-27])
    if f==31: return glyph('中',75,102,128,RED)
    if f==32: return glyph('發',75,102,118,GREEN)
    if f==33: return '<rect x="30" y="30" width="90" height="140" rx="12" fill="none" stroke="url(#sb)" stroke-width="11"/><rect x="47" y="47" width="56" height="106" rx="6" fill="none" stroke="#1450dc" stroke-width="4"/>'+''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="url(#gb)"/>' for x in (30,120) for y in (30,170))
    return flower(f-34) if f<38 else season(f-38)
G={'r':('#ff6a78',RED,'#8f0018'),'g':('#4fd37e',GREEN,'#045a24'),'b':('#6aa0ff',BLUE,'#062c9c'),'y':('#ffe27a','#ffb300','#c96f00'),'o':('#ffb06a','#ff7a00','#b84600'),'p':('#ffc2d6','#ff5c93','#c01858'),'v':('#d0b4ff','#8a4dff','#4c14bd')}
defs=''.join(f'<radialGradient id="g{k}" cx=".36" cy=".28" r=".82"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient><linearGradient id="s{k}" x1="0" x2="1"><stop offset="0" stop-color="{c}"/><stop offset=".38" stop-color="{a}"/><stop offset=".62" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient>' for k,(a,b,c) in G.items())
def sheet(cols=7):
    rows=6; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W*cols} {H*rows}" width="{W*cols}" height="{H*rows}"><defs>{defs}</defs>'+''.join(f'<g transform="translate({f%cols*W} {f//cols*H})">{face(f)}</g>' for f in range(42))+'</svg>'
if __name__=='__main__': open(HERE+'out/faces.svg','w').write(sheet())
