# The site's own pictures for sharing: the front page on Facebook and WhatsApp (1200 by 630), and cover and profile picture of the page on Facebook.
# Facebook cuts the cover differently: a computer shows nearly all of it, a phone only the middle 1110 pixels, and the round profile picture lies over the
# lower middle or the lower left. So the words stand in the upper half of the middle, and below them there is nothing that has to be seen.
import os, base64; from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; S=HERE+'../src/'; OUT=HERE+'out/'; os.makedirs(OUT,exist_ok=True)
b=lambda p:base64.b64encode(open(S+p,'rb').read()).decode(); m=lambda n:f"data:image/webp;base64,{b('3d/m-'+n+'.webp')}"; BIG=f"data:image/png;base64,{b('img/static/icon-512.png')}"
CSS=f'''@font-face{{font-family:D;src:url(data:font/woff2;base64,{b('fonts/display.woff2')});font-weight:400 800}}*{{margin:0;box-sizing:border-box}}
body{{position:relative;overflow:hidden;font-family:D;color:#0a1431;background:radial-gradient(60% 70% at 86% 0,#d6e4ff 0,transparent 70%),radial-gradient(46% 70% at 4% 100%,#dcefff 0,transparent 72%),#fff}}
.w{{position:absolute;left:0;right:0;display:flex;justify-content:center;align-items:baseline;font-weight:800;letter-spacing:-.045em;line-height:1}}.w img{{width:.76em;height:.76em;margin:0 .035em;align-self:center;transform:translateY(.022em);filter:drop-shadow(0 .06em .07em rgba(20,40,120,.28))}}
.r{{transform:scaleY(-1);opacity:.2;-webkit-mask:linear-gradient(0deg,#000 8%,transparent 52%)}}.r img{{filter:none}}p{{position:absolute;left:0;right:0;text-align:center;font-weight:520;letter-spacing:-.015em;color:#34436f}}p b{{color:#0b5cff;font-weight:680}}
.b{{position:absolute}}.b img{{display:block;width:100%;filter:drop-shadow(0 14px 14px rgba(16,32,90,.26))}}.b i{{position:absolute;left:0;top:97%;width:100%;height:100%;background-size:100% 100%;transform:scaleY(-1);opacity:.22;-webkit-mask:linear-gradient(0deg,#000,transparent 46%)}}'''
word=lambda top,size:''.join(f'<div class="w {c}" style="top:{t}px;font-size:{size}px">m<img src="{BIG}">ndovelle</div>' for c,t in (('',top),('r',top+size*.835)))
ball=lambda n,x,y,d:f'<div class="b" style="left:{x}px;top:{y-d}px;width:{d}px;height:{d}px"><img src="{m(n)}"><i style="background-image:url({m(n)})"></i></div>' # y is the floor
SECTIONS=['world','politics','business','science','environment','health','culture']
PICS={
 'og':(1200,630,'jpeg',S+'img/static/og.jpg',word(176,178)+'<p style="top:438px;font-size:44px">News from Haiti and the world</p>'+''.join(ball(n,338+78*i,580,56) for i,n in enumerate(SECTIONS))),
 'facebook-cover':(1640,624,'png',OUT+'facebook-cover.png',word(58,172)+'<p style="top:292px;font-size:42px">News from Haiti and the world at <b>mondovelle.com</b></p>'+''.join(ball(*q) for q in (('politics',120,548,104),('business',296,560,150),('science',470,540,92),('environment',1086,540,92),('health',1204,560,150),('culture',1420,548,104)))),
 'facebook-profile':(720,720,'png',OUT+'facebook-profile.png',f'<img src="{BIG}" style="position:absolute;left:96px;top:88px;width:528px;filter:drop-shadow(0 26px 26px rgba(16,32,90,.24))">'),
}
with sync_playwright() as p:
    x=p.chromium.launch()
    for n,(w,h,k,to,html) in PICS.items():
        g=x.new_page(viewport={'width':w,'height':h}); g.set_content(f'<style>{CSS}body{{width:{w}px;height:{h}px}}</style>{html}'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300); g.screenshot(path=to,type=k,**({'quality':88} if k=='jpeg' else {})); print(n,os.path.getsize(to)); g.close()
    x.close()
