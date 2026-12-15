from lay import *
import ae,base64,os
with sync_playwright() as p:
    for f in ['HVAC_odd.dxf','HVAC_inch.dxf','example_2000.dwg','sample_2018.dwg']:
        b,pg,E=ae.start(p,'index.html',1500,950); pg.click('#bLay'); pg.set_input_files('#lFile','/home/claude/lay/'+f)
        for _ in range(60):
            pg.wait_for_timeout(700); t=pg.inner_text('#lStatus')
            if 'read in' in t or 'not be' in t: break
        print('==',f,t[:120],'|',pg.inner_text('#lCrop'),pg.inner_text('#lUnitNote')); pg.click('#lBuild'); pg.wait_for_timeout(2500); print(pg.inner_text('#lStats')[:500]); print(pg.inner_text('#lWarn')); pg.screenshot(path=f'out/w_{f}.png')
        if f=='HVAC_odd.dxf':
            with pg.expect_download() as d: pg.click('#lGlb')
            d.value.save_as('out/floor.glb'); print('glb',os.path.getsize('out/floor.glb'))
            with pg.context.expect_page() as n: pg.click('#lAsm')
            q=n.value; q.on('pageerror',lambda e:E.append('ae '+str(e))); q.route('**/*',r2); q.wait_for_timeout(9000); q.set_viewport_size({'width':1500,'height':900}); print('editor parts',q.evaluate("S.data.parts.map(p=>p.type+':'+p.label).join(' | ')")); q.wait_for_timeout(1500); q.screenshot(path='out/handoff.png')
            # second drawing, other place
            pg.set_input_files('#lFile','/home/claude/lay/HVAC_mm.dxf'); pg.wait_for_timeout(2500); print('2nd:',pg.inner_text('#lStatus'))
        print('E',E[:5]); b.close()
