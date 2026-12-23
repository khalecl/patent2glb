"""The guide's spoken sentences. Microsoft neural voices through edge-tts (the engine K used in know3).
python3 tools/make_voice.py            -> voice/<id>/<part>.mp3 for every example that has meta.tour, and voice/voice.json
voice.json: {id: {part: [file, seconds, mouth opening 0-9 at 20 per second, text, [[start, length, word], ...]]}}; only changed sentences are spoken again (--all: all again)
VOICE below = the voice. Run it after a gen_*.py that changed a tour, then tools/build.py."""
import asyncio,json,os,re,subprocess,sys,certifi
CA=os.path.expanduser('~/.ccr/ca-bundle.crt')
if os.path.exists(CA):certifi.where=lambda:CA      # Claude's workspace goes through a proxy with its own certificate
import edge_tts,numpy as np
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));VOICE='en-US-AndrewMultilingualNeural';RATE='-6%'
SAY=[('°C','degrees Celsius')]
EX={'ca':'compressed-air.json'}
def env(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'<f4');n=800;m=len(a)//n;r=np.sqrt((a[:m*n].reshape(m,n)**2).mean(1));r=np.clip(r/(np.percentile(r,92)+1e-6),0,1)**.8
    return len(a)/16000,''.join(str(int(round(v*9))) for v in r)
async def speak(text,voice,rate,out):
    for i in range(5):                              # the free service sometimes closes the line: wait, then try again
        try:
            W=[];f=open(out,'wb')                   # sound, and the moment of every word (the mouth follows them)
            async for c in edge_tts.Communicate(text,voice,rate=rate,boundary='WordBoundary').stream():
                if c['type']=='audio':f.write(c['data'])
                elif c['type']=='WordBoundary':W.append([round(c['offset']/1e7,2),round(c['duration']/1e7,2),c['text']])
            f.close();return W
        except Exception as e:
            if i==4:raise
            await asyncio.sleep(6*(i+1))
async def main():
    J=R+'/voice/voice.json';D=json.load(open(J)) if os.path.exists(J) else {};O={}
    for k,f in EX.items():
        O[k]={};os.makedirs(R+'/voice/'+k,exist_ok=True)
        for s in json.load(open(R+'/examples/'+f))['meta'].get('tour',[]):
            p,t='voice/%s/%s.mp3'%(k,s['part']),s['say'];old=D.get(k,{}).get(s['part'])
            if old and len(old)>4 and old[3]==t and '--all' not in sys.argv and os.path.exists(R+'/'+p):O[k][s['part']]=old;continue
            q=t
            for a,b in SAY:q=q.replace(a,b)
            w=await speak(q,VOICE,RATE,R+'/'+p);d,e=env(R+'/'+p);O[k][s['part']]=[p,round(d,2),e,t,w];print(p,round(d,2),'s')
    json.dump(O,open(J,'w'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':asyncio.run(main())
