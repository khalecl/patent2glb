"""cvd/texts.json -> cvd/voice/*.mp3 and cvd/tour.json (words with their seconds). Only changed sentences are spoken again."""
import asyncio,json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import make_voice as V
C=V.R+'/cvd/';T=json.load(open(C+'texts.json'));OLD=json.load(open(C+'tour.json')) if os.path.exists(C+'tour.json') else {'lines':{}}
def cue(q,name):
    i=q['say'].find(name);assert i>=0,name
    n=len(q['say'][:i].split());W=q['words'];return W[min(len(W)-1,round(n*len(W)/len(q['say'].split())))][0]
async def main():
    os.makedirs(C+'voice',exist_ok=True);S=asyncio.Semaphore(3)
    async def one(k,t):
        o=OLD['lines'].get(k)
        if o and o['say']==t and os.path.exists(C+o['audio']):return k,o
        async with S:
            f='voice/%s.mp3'%k;w=await V.speak(t,*T['voice'],C+f);d,_=V.env(C+f);print(k,round(d,1),len(w),flush=True);return k,dict(say=t,audio=f,secs=round(d,2),words=w)
    J=[('whole',T['whole']),('end',T['end'])]+[(s['id'],s['say']) for s in T['stops']]+[(s['id']+'-read',s['read']) for s in T['stops'] if s.get('read')]
    L=dict(await asyncio.gather(*[one(*j) for j in J]))
    st=[]
    for s in T['stops']:
        q={k:s[k] for k in('id','object','tag','stand','act','with') if k in s};q['names']=[[g,n,cue(L[s['id']],n)] for g,n in s.get('names',[])];q['read']=bool(s.get('read'));st.append(q)
    json.dump(dict(lines=L,stops=st,names=[[g,n,cue(L['whole'],n)] for g,n in T['wholeNames']]),open(C+'tour.json','w'),separators=(',',':'))
asyncio.run(main())
