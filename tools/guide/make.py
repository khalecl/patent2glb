"""texts.py -> voice/tour/<id>/<en|ar>/<number>.mp3 and ar/<id>/guide.json (the guide person of the AR pages). Only changed sentences are spoken again."""
import asyncio,json,os,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[H,os.path.dirname(H)]
import make_voice as V
from texts import T,VOICE
R=V.R
async def main():
    sem=asyncio.Semaphore(3)
    async def one(i,s,L,k,old):
        p='voice/tour/%s/%s/%s.mp3'%(i,L,s[0]);t=s[k]
        if old and old.get('say')==t and old.get('voice')==VOICE[L][0] and os.path.exists(R+'/'+p):return old
        async with sem:
            os.makedirs(os.path.dirname(R+'/'+p),exist_ok=True);
            for n in range(6):                      # the free service sometimes hangs: give up after 40 s and ask again
                try:w=await asyncio.wait_for(V.speak(t,*VOICE[L],R+'/'+p),40);break
                except Exception:
                    if n==5:raise
                    await asyncio.sleep(3)
            d,e=V.env(R+'/'+p);print(p,round(d,1),len(w),flush=True)
            return dict(say=t,voice=VOICE[L][0],audio=p,secs=round(d,2),words=w,mouth=e)
    for i,S in T.items():
        if sys.argv[1:] and i not in sys.argv[1:]:continue
        f=R+'/ar/%s/guide.json'%i;D=json.load(open(f)) if os.path.exists(f) else {};O={x['ref']:x for x in D.get('stops',[])}
        res=await asyncio.gather(*[one(i,s,L,k,O.get(s[0],{}).get(L)) for s in S for L,k in(('en',1),('ar',2))])
        json.dump({'stops':[dict(ref=s[0],en=res[n*2],ar=res[n*2+1],src=s[3],**s[4]) for n,s in enumerate(S)]},open(f,'w'),ensure_ascii=False,separators=(',',':'))
asyncio.run(main())
