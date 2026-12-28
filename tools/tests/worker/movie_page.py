# The film director on the real AR page: hidden button, dragging, cut, undo, his place, file, close. python3 movie_page.py [id] ; PHONE=1 for a phone window
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ar_server import *
I=sys.argv[1] if len(sys.argv)>1 else 'lp';PH=os.environ.get('PHONE');w,h=(390,780) if PH else (1000,700)
with sync_playwright() as p:
    b,g=page(p,w,h);g.set_default_timeout(150000);g.goto(f'http://localhost:{P}/ar/{I}/');g.wait_for_function("document.querySelector('#bMan')&&!document.querySelector('#bMan').hidden");g.wait_for_timeout(1500)
    print('hidden for trainees:',g.evaluate("[bVid.hidden,bDir.hidden]"));g.keyboard.press('Alt+Shift+V');print('after the shortcut:',g.evaluate("[bVid.hidden,bDir.hidden]"))
    g.evaluate("bDir.onclick()");E="gd.edit";S=lambda x:g.evaluate(x)
    print('open:',S("[!!document.querySelector('.mvd'),gd.edit.state.id]"));S("gd.hold=true")
    ref=S("gd.list[1].ref");S(f"gd.edit.enter('{ref}')");print('automatic, own?',S("gd.edit.state.own"));g.click('text="My camera"');print('own:',S("[gd.edit.state.own,gd.edit.state.mov.scenes[gd.edit.state.id].keys.length]"))
    # the time line, a second and a third point, a cut
    B=g.locator('.tl').bounding_box();g.mouse.click(B['x']+B['width']*.5,B['y']+36);g.click('text="＋ Camera point here"');g.mouse.click(B['x']+B['width']*.8,B['y']+36);g.click('text="＋ Camera point here"');g.click('text="Cut: jump to this point"')
    K="gd.edit.state.mov.scenes[gd.edit.state.id].keys";print('points:',S(K+".map(k=>[k.u,k.cut||0])"))
    S("gd.step(1e-3);gd.edit.tick();gd.step(1e-3)")
    n=g.locator('.mvd input[type=number]').nth(1);a=S(K+"[2].p");n.fill('3.5');n.press('Enter');print('height by number:',a[1],'->',S(K+"[2].p")[1]);
    # turn the camera in the film picture
    F=g.locator('.flm').bounding_box();l=S(K+"[2].l");g.mouse.move(F['x']+F['width']/2,F['y']+F['height']/2);g.mouse.down();g.mouse.move(F['x']+F['width']/2+40,F['y']+F['height']/2+10,steps=4);g.mouse.up();print('turned in the picture:',l,'->',S(K+"[2].l"),'place same:',S(K+"[2].p"))
    # the arrow of the gizmo: from the middle of the camera up
    q=S("""()=>{const o=[];gd.G.group.parent.traverse(x=>{if(x.name==='film camera')o.push(x)});return o.length}""");print('camera objects in the scene:',q)
    k0=S(K+".length");S("document.activeElement.blur()");g.keyboard.press('Control+z');print('undo:',S(K+"[2].l"));g.click('text="look point" >> nth=0') if 0 else g.click('text="Move look point"');g.click('text="both"')
    # his place
    m=S("gd.G.body.getWorldPosition(new gd.THREE.Vector3()).toArray()");g.click('text="Move him"');n=g.locator('.mvd input[type=number]').nth(0);n.fill(str(round(m[0]+.5,2)));n.press('Enter');print('he moved:',[round(x,2) for x in m],'->',[round(x,2) for x in S("gd.G.body.getWorldPosition(new gd.THREE.Vector3()).toArray()")],S("gd.edit.state.res"))
    n=g.locator('.mvd input[type=number]').nth(0);n.fill('0.0');n.press('Enter');print('into the machine:',[round(x,2) for x in S('gd.G.body.getWorldPosition(new gd.THREE.Vector3()).toArray()')],S('gd.edit.state.res'));S('gd.step(1e-3)')
    S("()=>{let k=0;while(k++<4000&&!gd.edit.state.scan.length)gd.edit.tick()}") if 0 else g.wait_for_timeout(2500);S("()=>{for(let i=0;i<300&&!gd.edit.state.scan.length;i++)gd.edit.tick();gd.step(1e-3);gd.edit.tick();gd.step(1e-3)}");print('strip:',S("gd.edit.state.scanLast"));g.screenshot(path='/tmp/mv/page_%s.png'%('phone' if PH else 'wide'))
    if PH:print('wider than the phone:',S("document.querySelector('.mvd').scrollWidth>innerWidth"))
    with g.expect_download() as d:g.click('text="Save file"')
    d.value.save_as('/tmp/mv/'+d.value.suggested_filename);print('file:',d.value.suggested_filename,len(open('/tmp/mv/'+d.value.suggested_filename).read()))
    S("gd.hold=false");g.click('text="✕ Close"');g.wait_for_timeout(1500);print('closed:',S("[!document.querySelector('.mvd'),gd.edit===null,gd.paused,document.querySelector('.wrap canvas')!==null,gd.C.aspect.toFixed(2)]"));print('draft used in his own guide:',S(f"!!gd.G.stops[1].scene"));b.close()
