# The hidden film director: python3 movie.py <id> [scene ...] ; OUT=dir ; SIZE=1100x760. Searches the path of each scene, checks that it plays, saves pictures and movie_<id>.json
import sys,os,re,json,base64,time
H=os.path.dirname(os.path.abspath(__file__));A=sys.argv[1:];I=A[0];SC=A[1:];OUT=os.environ.get('OUT','/tmp/mv');os.makedirs(OUT,exist_ok=True);w,h=map(int,os.environ.get('SIZE','1100x760').split('x'))
s=open(H+'/film.py').read().replace("os.path.dirname(os.path.abspath(__file__))",repr(H));s=s[:s.index("    P=[];Q={};t=0")]+'''    exec(BODY)
'''
BODY=r'''
g.on('pageerror',lambda e:print('PAGE ERR',str(e)[:400]))
g.evaluate("sessionStorage.setItem('p2g-video','1')")
g.evaluate("async()=>{T.hold=true;window.Ed=await T.movie();window.AUTO=()=>{const D=T.G.director;return [T.G.director.cam.p.toArray(),T.G.director.cam.t.toArray()]}}")
st=lambda:g.evaluate("({...Ed.state,mov:0,last:0})")
names=g.evaluate("[...document.querySelectorAll('.mvd select option')].map(o=>o.value)");print('scenes',names)
for n in (SC or [q for q in names if not (os.environ.get('CMP') and q in('whole','end'))]):
    g.evaluate("n=>Ed.enter(n)",n);x=st()
    if x['bad']:print(n,'BAD',x['res']);continue
    t=time.time();g.evaluate("()=>{window.fin=0;Ed.best().then(()=>{window.fin=1})}")
    while not g.evaluate("()=>{const t=performance.now();while(!window.fin&&Ed.state.busy&&performance.now()-t<3000)Ed.tick();return window.fin}"):pass
    x=g.evaluate("Ed.state");print(n,x['res'],[round(q['q']) for q in x['last']['shots']],'| cost',x['last']['cost'],'|',round(time.time()-t,1),'s |',len(x['mov']['scenes'][n]['keys']),'keys',flush=True)
    if os.environ.get('CMP'):
        # the same scene played with the automatic camera and with the path: share of what he explains that can be seen, every half second
        R2=[]
        for own in(0,1):
            g.evaluate("o=>Ed.useOwn(!!o)",own);v=g.evaluate('Ed.sample()')
            a=[r[1] for r in v];R2.append((round(sum(a)/max(1,len(a)),2),round(min(a or[0]),2),round(sum(x<.5 for x in a)/max(1,len(a)),2),round(sum(r[2] for r in v)/max(1,len(v)))))
        A1,P1=R2;ok=P1[3]>=A1[3]-1 and P1[1]>=min(A1[1],.5)-.1 and P1[0]>=A1[0]-.05;print('   KEEP' if ok else '   AUTO',end='')
        if not ok:g.evaluate("Ed.useOwn(false)")
        print('   automatic / path: [mean seen, worst, share of time under half, score]',R2,flush=True)
    json.dump(g.evaluate('Ed.state.mov'),open(f'{OUT}/movie_{I}.json','w'))
    for k,u in enumerate((.4,) if os.environ.get('CMP') else (0,.33,.66,.97)):
        g.evaluate("u=>{Ed.seek(u);T.step(1e-3);Ed.tick();T.step(1e-3)}",u);g.screenshot(path=f'{OUT}/{I}_{n}_{k}.png',timeout=90000)
g.evaluate('Ed.enter("whole")');json.dump(g.evaluate("Ed.state.mov"),open(f'{OUT}/movie_{I}.json','w'))
b.close()
'''
sys.argv=['x',I,'en','2',str(w),str(h)];exec(compile(s,'movie','exec'))
