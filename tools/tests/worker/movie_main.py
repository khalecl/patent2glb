# The film director on the MAIN page. python3 movie_main.py <example> [scene] : fits the movie of the AR page here? own path, search, close; pictures /tmp/mm_<id>_*.png
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ar_server import *
I=sys.argv[1];N=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
    b,g=page(p,1000,700);g.set_default_timeout(240000);g.on('console',lambda m:m.type in('error','warning') and not re.search('GPU|GL Driver|fallback|404|Multiple',m.text) and print(' ',m.type,m.text[:250]))
    g.add_init_script("sessionStorage.setItem('p2g-video','1')");g.goto(f'http://localhost:{P}/index.html#ex={I}&g=1');g.wait_for_function("window.P2G&&P2G.filmNow&&P2G.filmNow()");S=g.evaluate
    print(I,'fit:',S("[P2G.filmNow().mov&&P2G.filmNow().mov.fit,P2G.filmNow().stops.map(s=>s.ref+(s.path?'+':'-')).join(' '),P2G.filmNow().G.group.getWorldScale(new THREE.Vector3()).x]"))
    S("document.querySelector('#gDir').onclick;document.querySelector('#gDir').click()");g.wait_for_selector('.mvd');A="P2G.filmNow().api";S(A+".hold=true");n=N or S("P2G.filmNow().stops[1].ref");S(f"n=>{A}.edit.enter(n)",n)
    for k,u in enumerate((0,.4,.8)):S(f"u=>{{{A}.edit.seek(u);{A}.step(1e-3);{A}.edit.tick();{A}.step(1e-3)}}",u);g.screenshot(path=f'/tmp/mm_{I}_{k}.png')
    print('scene',S(f"({{...{A}.edit.state,mov:0,last:0,scan:0}})"))
    if os.environ.get('BEST'):
        S("()=>{window.f=0;"+A+".edit.best().then(()=>window.f=1)}")
        while not S("()=>{const t=performance.now();while(!window.f&&"+A+".edit.state.busy&&performance.now()-t<3000)"+A+".edit.tick();return window.f}"):pass
        print('search here:',S(A+".edit.state.res"))
    S(A+".hold=false");g.click('text="✕ Close"');g.wait_for_timeout(1500);print('closed, tour goes on:',S("[!document.querySelector('.mvd'),!!P2G.filmNow(),document.querySelector('#stage canvas')!==null]"));b.close()
