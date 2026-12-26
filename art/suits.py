# The four suits as small, sharp signs: spades, hearts, diamonds, clubs, then red diamonds and dark clubs for solitaire. Writes src/play/suits.svg.
import os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; os.makedirs(HERE+'out',exist_ok=True)
import textwrap
src=open(HERE+'pieces.py').read(); a=src.index('def bez('); b=src.index('SUIT={'); ns={}; exec(src[a:b],ns); bez=ns['bez']
k=src.index('    H=bez('); exec(textwrap.dedent(src[k:src.index('    def draw(d,P,k):',k)]),ns); H,stem=ns['H'],ns['stem']
path=lambda pts,st=3:'<path d="M'+'L'.join(f'{50+x*46:.1f} {50-y*46:.1f}' for x,y in pts[::st])+'Z"/>'
D=bez([(0,1.02),(.2,.62),(.5,.24),(.8,0),(.5,-.24),(.2,-.62),(0,-1.02),(-.2,-.62),(-.5,-.24),(-.8,0),(-.5,.24),(-.2,.62),(0,1.02)])
S=path([(x*.98,-y*.86+.18) for x,y in H])+path(stem); C=''.join(f'<circle cx="{50+x*46:.1f}" cy="{50-y*46:.1f}" r="21.600"/>' for x,y in((0,.52),(-.5,-.2),(.5,-.2)))+path([(-.3,.2),(.3,.2),(.2,-.3),(-.2,-.3)],1)+path(stem)
g=[(S,'#17256e'),(path(H),'#d90d2b'),(path(D),'#e86a00'),(C,'#0a8a3c'),(path(D),'#d90d2b'),(C,'#17256e')]
open(ROOT+'src/play/suits.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 100">'+''.join(f'<g transform="translate({i*100})" fill="{f}">{d}</g>' for i,(d,f) in enumerate(g))+'</svg>')
