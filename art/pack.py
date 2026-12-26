# Packs the rendered pieces into small sheets for the site (src/play in the repository) and the icons into src/3d.
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import sys,os; from PIL import Image,ImageFilter,ImageEnhance; import numpy as np
P=HERE+'out/'; OUT=sys.argv[1] if len(sys.argv)>1 else ROOT+'src/'
os.makedirs(OUT+'play',exist_ok=True)
def op(n): return Image.open(P+n+'.png').convert('RGBA')
def rim(im,w=2,a=.5,c=(20,30,78)): # a thin dark line around the piece, so that white stands out on white
    al=np.asarray(im.getchannel('A')).astype(np.float32)/255; solid=Image.fromarray(((al>.86)*255).astype(np.uint8)); big=solid.filter(ImageFilter.MaxFilter(2*w+1)).filter(ImageFilter.GaussianBlur(.8)); b=np.asarray(big).astype(np.float32)/255*a; A=np.maximum(al,b); o=np.asarray(im).astype(np.float32); k=np.where(A>0,al/np.maximum(A,1e-6),0)[...,None]; rgb=o[...,:3]*k+np.array(c,np.float32)*(1-k); return Image.fromarray(np.dstack([rgb,A*255]).clip(0,255).astype(np.uint8),'RGBA')
def sheet(name,rows,w,h,q=88,f=lambda n,i:i):
    W=Image.new('RGBA',(w*max(map(len,rows)),h*len(rows)),(0,0,0,0))
    for y,r in enumerate(rows):
        for x,n in enumerate(r):
            if n: W.paste(f(n,op(n)).resize((w,h),Image.LANCZOS),(x*w,y*h))
    W.save(f'{OUT}play/{name}.webp',quality=q,method=6,alpha_quality=92); print(name,W.size,os.path.getsize(f'{OUT}play/{name}.webp')//1024,'KB')
def deep(im,g=1.55): a=np.asarray(im).astype(np.float32); a[...,:3]=255*(a[...,:3]/255)**(g*np.array([.9,1.06,1.42],np.float32)); return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA') # more shape for white things
sheet('chess',[[f'c-{c}{p}' for p in 'pnbrqk'] for c in 'wb'],176,200,f=lambda n,i: rim(deep(i),2,.62) if n[2]=='w' else rim(i,1,.35))
sheet('checkers',[['d-rm','d-rk','d-wm','d-wk']],176,176,f=lambda n,i: rim(deep(i,1.35) if n[2]=='w' else i,2,.5))
sheet('ludo',[['l-b','l-r','l-g','l-y']],110,156,f=lambda n,i: rim(i,2,.5))
sheet('dice',[[f'x-{i}' for i in range(1,7)]+['x-t0','x-t1'],[f'x-t{i}' for i in range(2,10)]],160,160,f=lambda n,i: rim(i,2,.35))
def half(n,i): return i.resize((170,170),Image.LANCZOS) if i.size[0]>=170 else (lambda W:(W.paste(i,(10,10)),W)[1])(Image.new('RGBA',(170,170),(0,0,0,0)))
sheet('cards',[[f'k-{s}{x}' for x in ('','two','skip','turn','J','Q','K')] for s in 'shdc']+[['k-dr','k-cn','m-wild']],150,150,f=half)
t=op('m-tile'); b=t.getbbox(); t=ImageEnhance.Brightness(t.crop(b)).enhance(1.03); t.save(f'{OUT}play/tile.webp',quality=92,method=6,alpha_quality=95); print('tile',b,t.size)
i=op('faces').resize((840,960),Image.LANCZOS); i.save(f'{OUT}play/faces.webp',quality=86,method=6,alpha_quality=90); print('faces',os.path.getsize(f'{OUT}play/faces.webp')//1024,'KB')
for n in 'chess checkers ludo eights mahjong solitaire'.split(): op('i-'+n).resize((320,320),Image.LANCZOS).save(f'{OUT}3d/i-{n}.webp',quality=86,method=6); print('icon',n,os.path.getsize(f'{OUT}3d/i-{n}.webp')//1024,'KB')
