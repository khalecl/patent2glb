import sys
from ae import *
import ae
def r2(r):
    u=r.request.url
    if 'libredwg' in u and 'localhost' not in u: return r.fulfill(path='/home/claude/nm/node_modules/@mlightcad/libredwg-web/'+u.split('@0.9.7/')[1])
    return ae.route0(r)
ae.route0=ae.route; ae.route=r2
def run(files,tag,views=1,w=1500,h=900):
    with sync_playwright() as p:
        b,pg,E=start(p,'index.html',w,h); pg.click('#bLay'); pg.set_input_files('#lFile',files)
        for _ in range(60):
            pg.wait_for_timeout(1000); t=pg.inner_text('#lStatus')
            if 'read in' in t or 'ould' in t or 'rror' in t: break
        print(tag,t); pg.screenshot(path=f'out/{tag}_plan.png'); pg.click('#lBuild'); pg.wait_for_timeout(4000); pg.screenshot(path=f'out/{tag}_3d.png'); print(pg.inner_text('#lStats')); print('E',E[:4]); b.close()
if __name__=='__main__':
    for f in sys.argv[2:]: run(['/home/claude/lay/'+f],sys.argv[1]+f.split('.')[0])
