"""What he says after the panel job -> voice/panel/<en|ar>.mp3 and worker/panel.json"""
import asyncio,json,os,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[H,os.path.dirname(H)]
import make_voice as V
from texts import VOICE
R=V.R
T={'en':'The breaker is back in service. First I switched it off. Then I pulled it out, and I pushed it in again. Never pull out a breaker while it is on.',
   'ar':'عاد القاطع إلى الخدمة. أولاً فصلت القاطع، ثم سحبته، ثم أدخلته مرة أخرى. لا تسحب القاطع أبداً وهو في وضع التشغيل.'}
async def main():
    os.makedirs(R+'/voice/panel',exist_ok=True);o={}
    for L,t in T.items():
        p='voice/panel/%s.mp3'%L
        for n in range(6):
            try:w=await asyncio.wait_for(V.speak(t,*VOICE[L],R+'/'+p),40);break
            except Exception:
                if n==5:raise
                await asyncio.sleep(3)
        d,e=V.env(R+'/'+p);o[L]=dict(say=t,audio=p,secs=round(d,2),words=w,mouth=e)
    json.dump(o,open(R+'/worker/panel.json','w'),ensure_ascii=False,separators=(',',':'))
asyncio.run(main())
