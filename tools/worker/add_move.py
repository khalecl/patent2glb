"""Puts movements from the animation studio (worker/studio.html) into the library of the guide person.
   python3 tools/worker/add_move.py file.json [more files]     then: python3 tools/build.py, and make_ar.py --pages"""
import json,math,os,re,sys
PIECES=['helmet','glasses','gloves','muffs','mask','visor','vest']
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');L=os.path.join(R,'worker','moves.json');lib=json.load(open(L))
props=set(json.load(open(os.path.join(R,'props','index.json'))));bones={b[0] for b in json.load(open(os.path.join(R,'worker','worker.json')))['bones']};GEAR={'gear:'+k for k in 'temp radio tablet calculator notebook lock'.split()}
num=lambda v:isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
def check(d):
    n=d.get('name');assert isinstance(n,str) and 0<len(n)<=60 and not set(n)&set('<>'),'name';assert num(d['T']) and .2<=d['T']<=60,'length';assert len(d.get('keys',[]))<=80,'too many poses'
    assert set(d.get('base',{}))<={'act','pose','speed','from'},'base'
    for k in d.get('keys',[])+[dict(d.get('all') or {},t=0)]:
        assert num(k['t']) and -.01<=k['t']<=d['T']+.01,'time of a pose';assert set(k.get('b',{}))<=bones,'unknown bone';assert all(len(q)==4 and all(map(num,q)) and .9<math.hypot(*q)<1.1 for q in k.get('b',{}).values()),'turn';assert all(map(num,k.get('h',[]))),'hips'
    for t in d.get('tools',[]):assert t['item'] in props|GEAR,'unknown tool '+str(t['item']);assert t['hand'] in 'LR'
    return {k:d[k] for k in ('name','about','T','loop','base','replaces','all','keys','tools') if k in d}   # nothing else goes into the library
for f in sys.argv[1:]:
    j=json.load(open(f))
    if j.get('p2g')=='worker-outfits':   # clothes from the dressing room
        for d in j['outfits']:
            n=d['name'];w=d['wear'];assert isinstance(n,str) and 0<len(n)<=40 and not set(n)&set('<>'),'name';assert all(isinstance(w.get(k,False),bool) for k in PIECES),'piece';assert all(w.get(k) is None or re.fullmatch(r'#[0-9a-fA-F]{6}',w[k]) for k in ('suit','hat')),'colour'
            lib['outfits']=[o for o in lib.get('outfits',[]) if o['name']!=n]+[{'name':n,'wear':{k:w[k] for k in PIECES+['suit','hat'] if k in w}}];print('outfit in the library:',n)
        continue
    if j.get('p2g')=='worker-people':   # invented people from the studio; the page checks every value again (P2G.people.clean)
        for d in j['people']:
            n=d['name'];q=d['person'];assert isinstance(n,str) and 0<len(n)<=40 and not set(n)&set('<>'),'name';assert q['sex'] in('f','m') and 1.45<=q['height']<=2.05 and 18<=q['age']<=70,'person';assert len(json.dumps(d))<4000,'too long'
            q['name']=n;w=d.get('wear') or {};lib['people']=[o for o in lib.get('people',[]) if o['name']!=n]+[{'name':n,'person':q,'wear':{k:w[k] for k in PIECES+['suit','hat'] if k in w}}];print('person in the library:',n)
        continue
    assert j.get('p2g')=='worker-moves','not a file from the studio'
    for d in j['moves']:
        d=check(d);lib['moves']=[m for m in lib['moves'] if m['name']!=d['name']]+[d];print('in the library:',d['name'],'(replaces "%s")'%d['replaces'] if d.get('replaces') else '')
if len(sys.argv)>1:json.dump(lib,open(L,'w'),ensure_ascii=False,separators=(',',':'))
print([m['name'] for m in lib['moves']])
