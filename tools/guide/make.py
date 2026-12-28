"""texts.py -> voice/tour/<id>/<en|ar>/<number>.mp3 and ar/<id>/guide.json (the guide person of the AR pages). Only changed sentences are spoken again."""
import asyncio,hashlib,json,os,re,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[H,os.path.dirname(H)]
import make_voice as V
from texts import T,VOICE,WHOLE,END,READ,PLAY,SHORT
R=V.R
async def main():
    sem=asyncio.Semaphore(int(os.environ.get('N',3)))
    async def one(i,s,L,k,old):
        p='voice/tour/%s/%s/%s.mp3'%(i,L,s[0]);t=s[k]
        if not t:return None
        if old and old.get('say')==t and old.get('voice')==VOICE[L][0] and os.path.exists(R+'/'+p):return old
        C='/tmp/p2gv_'+hashlib.md5((t+VOICE[L][0]+VOICE[L][1]).encode()).hexdigest()+'.json'     # spoken already in a run that was stopped
        if os.path.exists(C) and os.path.exists(R+'/'+p):return json.load(open(C))
        async with sem:
            os.makedirs(os.path.dirname(R+'/'+p),exist_ok=True);
            for n in range(40):                      # the free service sometimes hangs: give up after 150 s and ask again
                try:w=await asyncio.wait_for(V.speak(t,*VOICE[L],R+'/'+p),150);break
                except Exception:
                    if n==39:raise
                    await asyncio.sleep(4+n)
            d,e=V.env(R+'/'+p);print(p,round(d,1),len(w),flush=True)
            r=dict(say=t,voice=VOICE[L][0],audio=p,secs=round(d,2),words=w,mouth=e);json.dump(r,open(C,'w'));return r
    for i,S in T.items():
        if sys.argv[1:] and i not in sys.argv[1:]:continue
        f=R+'/ar/%s/guide.json'%i;D=json.load(open(f)) if os.path.exists(f) else {};O={x['ref']:x for x in D.get('stops',[])}
        LK=(('en',1),('ar',2));RD=[(s[0]+'-read',)+READ[(i,s[0])][:2] if (i,s[0]) in READ else ('x','','') for s in S];W=WHOLE[i]
        res=await asyncio.gather(*[one(i,s,L,k,O.get(s[0],{}).get(L)) for s in S for L,k in LK])
        rd=await asyncio.gather(*[one(i,r,L,k,O.get(s[0],{}).get('read',{}).get(L)) for s,r in zip(S,RD) for L,k in LK])
        wh=await asyncio.gather(*[one(i,('whole',)+W[:2],L,k,D.get('whole',{}).get(L)) for L,k in LK])
        en=await asyncio.gather(*[one('end',('end',)+END,L,k,D.get('end',{}).get(L)) for L,k in LK]) if i==next(iter(T)) or not D.get('end') else [D['end']['en'],D['end']['ar']]
        ST=[]
        for n,s in enumerate(S):
            x=dict(s[4]);nm=x.pop('names',None);q=dict(ref=s[0],en=res[n*2],ar=res[n*2+1],src=s[3],**x)
            if (i,s[0]) in PLAY:q['play']=PLAY[(i,s[0])]
            if nm:q['names']=[dict(**({'play':PLAY[(i,s[0],r)]} if (i,s[0],r) in PLAY else {}),ref=r,en=[a,cue(res[n*2],a)],ar=[b,cue(res[n*2+1],b)]) for r,a,b in nm]
            if rd[n*2]:
                q['read']=dict(en=rd[n*2],ar=rd[n*2+1])
                if READ[(i,s[0])][2]:q['show']=READ[(i,s[0])][2]
            ST.append(q)
        json.dump({**{k:D[k] for k in('movie','movieV') if k in D},**({'play':PLAY[i]} if i in PLAY else {}),'whole':dict(en=wh[0],ar=wh[1],names=[dict(ref=r,en=[a,cue(wh[0],a)],ar=[b,cue(wh[1],b)]) for r,a,b in W[2]]),'end':dict(en=en[0],ar=en[1]),'stops':ST,'short':short(i,wh,ST)},open(f,'w'),ensure_ascii=False,separators=(',',':'))
def cue(v,name):
    '''second in which he says this name'''
    t=v['say'].lower();F=[x for x in(t.find(' '+name.lower()),t.find(' و'+name.lower())) if x>=0];i=min(F) if F else -1
    if i<0:raise SystemExit('name not in the text: '+name+' | '+v['say'][:60])
    n=len(t[:i+1].split());W=v['words'];tot=len(t.split());return W[min(len(W)-1,round(n*len(W)/tot))][0]
def cut(v,n):
    '''the first n sentences: [number of sentences, second in which the last word is over]; n = None: what fits into ten seconds, no question at the end'''
    S=re.split(r'(?<=[.!?\u061f])\s+',v['say']);W=v['words'];tot=len(v['say'].split());best=None
    for k in range(1,len(S)+1):
        c=sum(len(x.split()) for x in S[:k]);j=min(len(W),round(c*len(W)/tot));e=W[j-1][0]+W[j-1][1];nx=W[j][0] if j<len(W) else v['secs']
        key=lambda x:re.sub(r'\W','',x.lower());last=key(S[k-1].split()[-1])
        if n==k and key(W[j-1][2])!=last:raise SystemExit('short: the words do not fit: '+S[k-1])
        r=[k,round(min(v['secs'],max(e+.02,min(e+.18,nx-.03))),2)]
        if n==k or (n is None and (best is None or (r[1]<=10 and S[k-1][-1] not in '?\u061f'))):best=r
    return best
def short(i,wh,ST):
    '''the short film: which stops, and how much of each text'''
    w,L=SHORT[i];N={r:(a,b) for r,a,b in L};R0=[x['ref'] for x in ST];assert set(N)<=set(R0),(i,N)
    return dict(whole=dict(en=cut(wh[0],w[0]),ar=cut(wh[1],w[1])),stops=[r for r,_,_ in L],n={x['ref']:dict(en=cut(x['en'],N.get(x['ref'],(None,)*2)[0]),ar=cut(x['ar'],N.get(x['ref'],(None,)*2)[1])) for x in ST})
asyncio.run(main())
