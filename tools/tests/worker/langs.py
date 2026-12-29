# Four languages: python3 langs.py [id] : the menu of the AR page and of the main page, voice, captions, names, pictures /tmp/lang_*.png
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ar_server import *
I=sys.argv[1] if len(sys.argv)>1 else 'lp'
with sync_playwright() as p:
    b,g=page(p,412,820);g.set_default_timeout(200000);g.goto(f'http://localhost:{P}/ar/{I}/');g.wait_for_function("document.querySelector('#bMan')&&!document.querySelector('#bMan').hidden");S=g.evaluate
    for L in('hi','zh','ar','en'):
        g.select_option('#lang',L);print(L,S("[ttl.textContent,bMan.textContent,document.documentElement.dir,note.textContent.length,Object.keys(C[LG].labels).length]"))
    g.select_option('#lang','hi');S("bMan.onclick()");g.wait_for_timeout(2500);S("gd.go(3)");g.wait_for_timeout(16000)
    for L in('hi','zh'):
        g.select_option('#lang',L);g.wait_for_timeout(16000);print(' guide',L,S("[capT.textContent,capS.textContent,gd.G.now.said]"));g.screenshot(path=f'/tmp/lang_{L}.png')
    b.close();b,g=page(p,900,700);g.set_default_timeout(200000);g.goto(f'http://localhost:{P}/index.html#ex={I}&g=1');g.wait_for_function("window.P2G&&P2G.filmNow&&P2G.filmNow()");S=g.evaluate
    print('main menu hidden?',S("document.querySelector('#gLang').hidden"));g.select_option('#gLang','zh');g.wait_for_timeout(9000);print(' main',S("[document.querySelector('#gText').textContent,P2G.filmNow().stops[0].say.slice(0,20)]"));g.screenshot(path='/tmp/lang_main.png');b.close()
