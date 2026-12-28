# A video straight from the film director: python3 movie_video.py <id> <scene> -> the page's own video sheet and file. Real time.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ar_server import *
I,N=sys.argv[1],sys.argv[2]
with sync_playwright() as p:
    b,g=page(p,760,620);g.set_default_timeout(300000);g.goto(f'http://localhost:{P}/ar/{I}/');g.wait_for_function("document.querySelector('#bMan')&&!document.querySelector('#bMan').hidden");g.wait_for_timeout(1500);g.keyboard.press('Alt+Shift+V');S=g.evaluate
    S("bDir.onclick()");S(f"gd.edit.enter('{N}')");S("gd.edit.useOwn(false)");S("gd.edit.useOwn(true)")
    g.click('text="🎬 Video of this scene"');g.wait_for_timeout(9000);print('recording:',S("[gd.recording>0,!document.querySelector('.mvd'),!!gd.G.director.custom,gd.index,bVid.textContent]"))
    g.wait_for_selector('#vsheet:not([hidden])',timeout=280000);print('ready:',S("[vP.textContent,vSa.download,vD.hidden]"));g.wait_for_timeout(1500);print('length:',S("vV.duration"),S("vV.videoWidth+'x'+vV.videoHeight"))
    with g.expect_download() as d:S("vSa.click()")
    d.value.save_as('/tmp/mv/'+d.value.suggested_filename);print(d.value.suggested_filename);S("vX.onclick()");S("bDir.onclick()");print('Director again, same scene:',S("gd.edit.state.id"));b.close()
