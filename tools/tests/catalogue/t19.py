from ae import *
with sync_playwright() as p:
    b,pg,E=start(p,'ae/index.html',390,800,has_touch=True,is_mobile=True)
    print(pg.evaluate("()=>{const q=document.querySelector('#pal'),c=getComputedStyle(q);return [c.display,c.height,c.maxHeight,c.overflow,q.scrollHeight,document.querySelector('.catb').offsetHeight]}"))
    pg.locator('.catb[data-cat="Chillers & refrigeration"]').scroll_into_view_if_needed();pg.tap('.catb[data-cat="Chillers & refrigeration"]');pg.wait_for_timeout(700);print('fly hidden',pg.evaluate("document.querySelector('#fly').hidden"));pg.wait_for_timeout(5000);pg.screenshot(path='out/phone.png');print(E);b.close()
    b,pg,E=start(p,'ae/index.html',1280,600);pg.screenshot(path='out/short.png');b.close()
