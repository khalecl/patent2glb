# close looks at the 3D result
import sys
from lay import *
import ae
def go(f,tag,views):
    with sync_playwright() as p:
        b,pg,E=ae.start(p,'index.html',1500,950); pg.click('#bLay'); pg.set_input_files('#lFile',f)
        for _ in range(90):
            pg.wait_for_timeout(700)
            if 'read in' in pg.inner_text('#lStatus'): break
        print(pg.inner_text('#lCrop'),pg.inner_text('#lUnitNote')); pg.click('#lBuild'); pg.wait_for_timeout(2500); print(pg.inner_text('#lStats')); print(pg.inner_text('#lWarn'))
        for i,(c,t) in enumerate(views):
            pg.evaluate("([c,t])=>{const b=window.__l2g.built;window.__v=[c,t]}",[c,t]); pg.evaluate("([c,t])=>window.__l2g.look(c,t)",[c,t]); pg.wait_for_timeout(900); pg.locator('#lView').screenshot(path=f'out/{tag}_{i}.png')
        print('E',E[:5]); b.close()
if __name__=='__main__': go('/home/claude/lay/HVAC_mm.dxf','v',[([2,26,24],[0,1,0]),([-20,7,9],[-12,2,0]),([5,5.5,6],[-1,2.8,-1.5]),([-6,1.2,8],[-7,3,2])])
