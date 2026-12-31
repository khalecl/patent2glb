"""cement/scenario.py -> cement/film.json (shots, people, words with their seconds, real objects) and cement/voice/*.mp3. Only changed scenes are spoken again."""
import asyncio, hashlib, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, 'props'), os.path.join(H, '..', 'cement')]
import make_voice as V
from scenario import SCENES, CREW, VOICE
from items import SHOW
C = os.path.join(V.R, 'cement') + '/'; F = C + 'film.json'; OLD = json.load(open(F)) if os.path.exists(F) else {}
SPLIT = lambda t: [q for q in re.split(r'(?<=[.!?؟])\s+', t) if q.strip()]
async def main():
    sem = asyncio.Semaphore(2); old = {s['id']: s for s in OLD.get('scenes', [])}
    async def one(s, l):
        text = ' '.join(q[l] for q in s['shots']); os.makedirs(C+'voice',exist_ok=True); assert SPLIT(text) == [q[l] for q in s['shots']], (s['id'], l, 'one sentence = one shot')
        f = f"voice/{s['id']}-{l}.mp3"; o = old.get(s['id'], {}).get('voice', {}).get(l)
        if o and o['text'] == text and os.path.exists(C + f): return o
        async with sem:
            w = await V.speak(text, *VOICE[l], C + f); d, _ = V.env(C + f)
        n, at, tot = 0, [], len(text.split())
        for q in s['shots']: at.append(w[min(len(w) - 1, round(n * len(w) / tot))][0]); n += len(q[l].split())
        print(s['id'], l, round(d, 1), 's', flush=True); return dict(file=f, v=hashlib.md5(open(C + f, 'rb').read()).hexdigest()[:6], text=text, secs=round(d, 2), at=at, words=w)
    out = []
    for s in SCENES:
        a, b = await asyncio.gather(one(s, 'en'), one(s, 'ar')); out.append(dict(id=s['id'], name={'en': s['en'], 'ar': s['ar']}, voice={'en': a, 'ar': b}, shots=s['shots']))
    plant = json.load(open(V.R + '/examples/cement-plant.json')); used = {p['params']['item'] for p in plant['parts'] if p['type'] == 'prop'}; X = json.load(open(V.R + '/props/index.json'))
    pd = {k: dict(name=n, size=X[k]['size'], turn=t, wall=w, paint=c, v=hashlib.md5(open(f'{V.R}/props/{k}.glb', 'rb').read()).hexdigest()[:6]) for k, (n, t, w, c, tip) in SHOW.items() if k in used}
    json.dump(dict(scenes=out, crew=[dict(zip(('name', 'person', 'wear', 'en', 'ar', 'act', 'at', 'turn', 'o'), c)) for c in CREW], props=pd), open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('film.json', os.path.getsize(F) // 1024, 'kB')
asyncio.run(main())
