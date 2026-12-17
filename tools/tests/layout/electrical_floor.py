import sys
from ae import *
import ae
def r2(r):
    u=r.request.url
    if 'libredwg' in u and 'localhost' not in u: return r.fulfill(path='/home/claude/nm/node_modules/@mlightcad/libredwg-web/'+u.split('@0.9.7/')[1])
    if 'p2g/index.html' in u: return r.fulfill(body=open('/home/claude/p2g/index.html').read().replace('let lR, lScene, lCam, lCtl,','setTimeout(()=>{window.LY=LY;window.lGlbT=lGlb;for(const [k,f] of [["lCam",()=>lCam],["lCtl",()=>lCtl],["lScene",()=>lScene]])Object.defineProperty(window,k,{get:f})},0);\nlet lR, lScene, lCam, lCtl,',1),content_type='text/html')
    return ae.route0(r)
ae.route0=ae.route; ae.route=r2
D='/home/claude/lay/of/'

import base64,json
# sample button → build with full walls → write examples/office-floor.glb; then open it in the main window
with sync_playwright() as p:
    b,pg,E=start(p,'index.html',1500,900); pg.click('#bLay'); pg.click('#lSample')
    for _ in range(60):
        pg.wait_for_timeout(1000)
        if pg.inner_text('#lStatus').startswith('Built'): break
    print('sample button:',pg.inner_text('#lStatus')[:60],'|',pg.input_value('#lProj')); pg.wait_for_timeout(1500); pg.screenshot(path='out/s0.png'); print(pg.inner_text('#lStats'), pg.inner_text('#lWarn'))
    pg.fill('#lCut','0'); pg.click('#lBuild'); pg.wait_for_timeout(3000)
    if not pg.is_checked('#lCeilOn'): pg.click('#lCeilOn')
    s=pg.evaluate("async()=>{LY.built.root.name='Office floor';const g=await lGlbT(false);const u=new Uint8Array(g);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}")
    d=base64.b64decode(s); print('glb MB',len(d)/1e6); open('/home/claude/p2g/examples/office-floor.glb','wb').write(d); print('E',E); b.close()
    b,pg,E=start(p,'index.html#ex=floor',1500,900); pg.wait_for_timeout(9000); pg.screenshot(path='out/s1.png'); print(pg.inner_text('#pNote')[:80]); 
    pg.click('label:has(#tWalk)'); pg.wait_for_timeout(3000); pg.screenshot(path='out/s2.png')
    for k in range(14): pg.keyboard.down('w'); pg.wait_for_timeout(250)
    pg.keyboard.up('w'); pg.screenshot(path='out/s3.png'); print('E',E); b.close()
