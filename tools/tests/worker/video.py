# Makes a real video from a guide tour in the page, with the buttons a person uses. python3 video.py <id> [en|ar] [tall] -> /tmp/tour_<id>.*
import sys,os,json,re,http.server,threading,time
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/');I=sys.argv[1];L=sys.argv[2] if len(sys.argv)>2 else 'en';TALL='tall' in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):return R+p.split('?')[0].replace('/patent2glb','')
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
def route(r):
    u=r.request.url;m=re.search(r'npm/three@0\.147\.0/(.*?)(\?|$)',u)
    if m:return r.fulfill(path=NM+'three/'+m[1],content_type='application/javascript')
    if 'localhost' in u or u.startswith(('blob','data')):return r.continue_()
    m=re.search(r'npm/@google/model-viewer[^/]*/(.*?)(\?|$)',u)
    if m and os.path.exists(NM+'@google/model-viewer/'+m[1]):return r.fulfill(path=NM+'@google/model-viewer/'+m[1],content_type='application/javascript')
    return r.fulfill(status=200,body='',content_type='application/javascript')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport=dict(width=412,height=800),accept_downloads=True);g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type in('error','warning') and not re.search('GPU|GL Driver|fallback|preload',m.text) and print(m.type,m.text[:300]))
    g.route('**/*',route);g.goto(f'http://localhost:{srv.server_port}/ar/{I}/');g.wait_for_timeout(3000)
    if L=='ar':g.click('#lang')
    g.evaluate("for(const k of['pause','play'])if(!mv[k])mv[k]=()=>{};document.querySelector('#bVid').hidden=document.querySelector('#bMan').hidden=false")   # shown when the viewer has loaded
    g.evaluate("vShow=true;vBtn()");g.screenshot(path=f'/tmp/v0_{I}.png');g.click('#bVid');g.wait_for_selector('#vsheet:not([hidden])',timeout=200000);print(g.inner_text('#vP'));g.screenshot(path=f'/tmp/v1_{I}.png');g.click('#vTall' if TALL else '#vWide');t=time.time()
    lim=int(os.environ.get('LIMIT','0'))
    if lim:g.wait_for_timeout(lim*1000);g.screenshot(path=f'/tmp/v2_{I}.png');g.evaluate("gd.end()")
    g.wait_for_selector('#vV:not([hidden])',timeout=900000);print('took',round(time.time()-t),'s;',g.inner_text('#vP'));g.wait_for_timeout(1000);g.screenshot(path=f'/tmp/v3_{I}.png')
    with g.expect_download() as d:g.click('#vSa')
    f=f'/tmp/tour_{I}.'+d.value.suggested_filename.split('.')[-1];d.value.save_as(f);print(f,os.path.getsize(f)//1024,'KB');print(g.evaluate('vF.youtube'));b.close()
