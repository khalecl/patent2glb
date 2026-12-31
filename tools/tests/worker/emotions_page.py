# he reads a text and his face and body follow the words: python3 emotions_page.py -> /tmp/emo.jpg (pictures at each emotional word) and /tmp/emo/*.jpg (film)
import os,sys,base64
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ar_server.py')).read())
TXT=sys.argv[1] if len(sys.argv)>1 else 'Good morning, my dear friends! Yesterday we saved a million riyals. Wow, that is incredible! But unfortunately, one worker was badly injured. I am very angry, because somebody ignored the rules. Stop! Never open this valve under pressure. The tank can explode! Do not worry. Today the system is safe. Why did it happen? Let us think.'
with sync_playwright() as p:
    b,g=page(p,1300,900);g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.add_init_script('window.STOP=1');g.goto(f'http://localhost:{P}/worker/index.html',wait_until='commit');g.wait_for_function('!!(window.W&&window.tick)',timeout=90000,polling=500)
    g.evaluate('''(t)=>{window.CLK=performance.now();const N0=CLK;performance.now=()=>window.CLK;document.querySelector('#tabs button[data-t=s]').click();const T=document.querySelector('#tx');T.value=t;T.dispatchEvent(new Event('input'));document.querySelector('#vo').value='mute';document.querySelector('#vo').dispatchEvent(new Event('change'))}''',TXT);g.wait_for_timeout(300);g.screenshot(path='/tmp/emo_ui.png',timeout=90000)
    g.evaluate("()=>{document.querySelector('[data-c=bust]').click();document.querySelector('#say').click()}");g.wait_for_timeout(200)
    os.makedirs('/tmp/emo',exist_ok=True);[os.remove('/tmp/emo/'+f) for f in os.listdir('/tmp/emo')]
    ev=g.evaluate("SP.plan.ev.map(e=>[+e.t.toFixed(2),e.feel,+e.k.toFixed(2),e.word||''])");print(ev);T=g.evaluate("SP.words[SP.words.length-1][0]+1.2")
    fps=12;n=int(T*fps)
    for i in range(n):
        u=g.evaluate('''([i,fps])=>{for(let k=0;k<3;k++){CLK+=1000/fps/3;const r=G.R.render;if(k<2)G.R.render=()=>{};tick(CLK);G.R.render=r}const c=document.querySelector('#c');return [c.toDataURL('image/jpeg',.9),W.mus,document.querySelector('#em mark.on')?.textContent||'']}''',[i,fps]);open(f'/tmp/emo/{i:04d}.jpg','wb').write(base64.b64decode(u[0].split(',')[1]))
    print('pictures',n,'seconds',round(T,1));open('/tmp/emo_ev.json','w').write(__import__('json').dumps(ev));b.close()
