// Klondike solver, three cards at a time, unlimited passes. Reads decks (seed and 52 cards, dealt column by column, then the stock from bottom to top), prints a winning line.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct { uint8_t t[7][20], len[7], dn[7], w[24], n, pos, f[4]; } S;
typedef struct { uint8_t clicks, from, i, to; } M; // from/to: 0-6 columns, 7 waste, 8-11 foundations
#define R(c) ((c)%13+1)
#define U(c) ((c)/13)
#define RED(c) (U(c)==1||U(c)==2)
static uint64_t *H; static size_t HM; static long nodes, LIM; static M path[600]; static int plen;
static uint64_t mixh(uint64_t x){ x^=x>>33; x*=0xff51afd7ed558ccdULL; x^=x>>33; x*=0xc4ceb9fe1a85ec53ULL; return x^x>>33; }
static uint64_t key(const S*s){ uint64_t h=0; for(int k=0;k<7;k++){ uint64_t c=1469598103934665603ULL+s->dn[k]; for(int i=0;i<s->len[k];i++) c=(c^(s->t[k][i]+1))*1099511628211ULL; h+=mixh(c); } uint64_t c=77+s->pos; for(int i=0;i<s->n;i++) c=(c^(s->w[i]+1))*1099511628211ULL; for(int i=0;i<4;i++) c=c*31+s->f[i]; return mixh(h^mixh(c))|1; }
static int seen(uint64_t k){ size_t i=k&HM; while(H[i]){ if(H[i]==k) return 1; i=(i+1)&HM; } H[i]=k; return 0; }
static int fitf(const S*s,int c){ return s->f[U(c)]==R(c)-1; }
static int fitt(const S*s,int c,int k){ if(!s->len[k]) return R(c)==13; int u=s->t[k][s->len[k]-1]; return RED(u)!=RED(c)&&R(u)==R(c)+1; }
static int safe(const S*s,int c){ int r=R(c); if(r<3) return 1; int a,b,o; if(RED(c)){a=0;b=3;o=U(c)==1?2:1;}else{a=1;b=2;o=U(c)==0?3:0;} return s->f[a]>=r-1&&s->f[b]>=r-1&&s->f[o]>=r-3; }
static void pop(S*s,int k,int n){ s->len[k]-=n; if(s->len[k]&&s->dn[k]==s->len[k]) s->dn[k]--; }
static void app(S*s,M m){
  if(m.from==7){ int c=s->w[m.i]; memmove(s->w+m.i,s->w+m.i+1,s->n-m.i-1); s->n--; s->pos=m.i; if(m.to>7) s->f[U(c)]++; else s->t[m.to][s->len[m.to]++]=c; }
  else { int k=m.from,n=s->len[k]-m.i; if(m.to>7) s->f[U(s->t[k][m.i])]++; else { memcpy(s->t[m.to]+s->len[m.to],s->t[k]+m.i,n); s->len[m.to]+=n; } pop(s,k,n); }
}
static int go(S*s,int depth){
  int start=plen; for(;;){ int did=0; for(int k=0;k<7&&!did;k++) if(s->len[k]){ int c=s->t[k][s->len[k]-1]; if(fitf(s,c)&&safe(s,c)){ M m={0,k,s->len[k]-1,8+U(c)}; app(s,m); path[plen++]=m; did=1; } } if(!did) break; }
  int hid=0; for(int k=0;k<7;k++) hid+=s->dn[k]; if(!hid&&!s->n) return 1; if(++nodes>LIM||depth>230){ plen=start; return 0; } if(seen(key(s))){ plen=start; return 0; }
  struct { int v; M m; } L[160]; int n=0;
  #define ADD(val,cl,fr,ix,t_) (L[n].v=(val),L[n].m=(M){cl,fr,ix,t_},n++)
  for(int k=0;k<7;k++) if(s->len[k]){
    int l=s->len[k]-1,c=s->t[k][l],i=s->dn[k]; if(fitf(s,c)) ADD(i==l&&l?86:52,0,k,l,8+U(c));
    for(int j=0;j<7;j++) if(j!=k&&fitt(s,s->t[k][i],j)&&(i||s->len[j])){ int dup=0; if(!s->len[j]) for(int q=0;q<j;q++) if(!s->len[q]&&q!=k) dup=1; if(!dup) ADD(i?90+i:40,0,k,i,j); }
    for(int q=i+1;q<=l;q++) if(fitf(s,s->t[k][q-1])) for(int j=0;j<7;j++) if(j!=k&&s->len[j]&&fitt(s,s->t[k][q],j)) ADD(48,0,k,q,j); // part of a run, to free the card below
  }
  { int cl=0,p=s->pos,did[25]={0}; for(int pass=0;pass<2;pass++){ for(;;){ if(p>0&&!did[p]){ did[p]=1; int c=s->w[p-1]; if(fitf(s,c)) ADD(74-cl/3,cl,7,p-1,8+U(c)); for(int j=0;j<7;j++) if(fitt(s,c,j)){ int dup=0; if(!s->len[j]) for(int q=0;q<j;q++) if(!s->len[q]) dup=1; if(!dup) ADD(60-cl/3-(R(c)==13?0:R(c)<4?8:0),cl,7,p-1,j); } } if(p>=s->n) break; p=p+3>s->n?s->n:p+3; cl++; } if(!s->n) break; p=0; cl++; } }
  for(int a=1;a<n;a++) for(int b=a;b&&L[b].v>L[b-1].v;b--){ __typeof__(L[0]) x=L[b]; L[b]=L[b-1]; L[b-1]=x; }
  for(int a=0;a<n;a++){ S c=*s; app(&c,L[a].m); path[plen++]=L[a].m; if(go(&c,depth+1)) return 1; plen--; if(nodes>LIM) break; } plen=start; return 0;
}
int main(int ac,char**av){ LIM=ac>1?atol(av[1]):60000; HM=(1<<20)-1; H=calloc(HM+1,8); int seed; long tot=0,won=0;
  while(scanf("%d",&seed)==1){ S s; memset(&s,0,sizeof s); for(int k=0;k<7;k++){ s.len[k]=k+1; s.dn[k]=k; for(int i=0;i<=k;i++){ int c; if(scanf("%d",&c)!=1) return 1; s.t[k][i]=c; } } uint8_t st[24]; for(int i=0;i<24;i++){ int c; if(scanf("%d",&c)!=1) return 1; st[i]=c; } for(int i=0;i<24;i++) s.w[i]=st[23-i]; s.n=24; s.pos=0;
    memset(H,0,(HM+1)*8); nodes=0; plen=0; tot++; if(go(&s,0)){ won++; printf("%d",seed); for(int i=0;i<plen;i++) printf(" %d,%d,%d,%d",path[i].clicks,path[i].from,path[i].i,path[i].to); printf("\n"); } }
  fprintf(stderr,"%ld of %ld\n",won,tot); }
