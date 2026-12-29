"""Put a movie file of the film director (button "Director" on the AR pages) on the site: python3 tools/guide/add_movie.py movie_<id>.json [author|trainees]
It checks the file, writes ar/<id>/movie.json and marks it in guide.json ("movie": 1 = only for the author, 2 = trainees too). `remove <id>` takes it away."""
import hashlib, json, math, os, sys
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
def num(v, n): return isinstance(v, list) and len(v) == n and all(isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and abs(x) < 1e4 for x in v)
def guide(i): return f'{R}/ar/{i}/guide.json'
def write(i, D): json.dump(D, open(guide(i), 'w'), ensure_ascii=False, separators=(',', ':'))
if len(sys.argv) < 2: raise SystemExit(__doc__)
if sys.argv[1] == 'remove':
    i = sys.argv[2]; D = json.load(open(guide(i))); D.pop('movie', None); D.pop('movieV', None); write(i, D)
    if os.path.exists(f'{R}/ar/{i}/movie.json'): os.remove(f'{R}/ar/{i}/movie.json')
    print('removed', i); sys.exit()
M = json.load(open(sys.argv[1])); i = str(M.get('id', ''))
if not i.isalnum() or not os.path.exists(guide(i)): raise SystemExit('unknown model: ' + i)
D = json.load(open(guide(i))); ok = {'whole', 'end'} | {s['ref'] for s in D['stops']}; out = {}
for n, s in M.get('scenes', {}).items():
    if n not in ok: raise SystemExit(f'scene {n} does not exist in {i}')
    if s.get('on') is False: continue
    K = []
    for k in s.get('keys', []):
        if not (num(k.get('p'), 3) and num(k.get('l'), 3) and num([k.get('u')], 1) and 0 <= k['u'] <= 1): raise SystemExit(f'scene {n}: a camera point is not complete')
        if math.dist(k['p'], k['l']) < 0.05: raise SystemExit(f'scene {n}: the camera stands on the point it looks at')
        K.append({'u': k['u'], 'p': k['p'], 'l': k['l'], **({'cut': 1} if k.get('cut') else {})})
    if not K: continue
    K.sort(key=lambda k: k['u']); K[0].pop('cut', None); out[n] = {'keys': K, **({'side': s['side']} if num([s.get('side')], 1) else {}), **({'open': 1} if s.get('open') else {}), **({'any': 1} if s.get('any') else {})}
    if s.get('stand') is not None:
        if not num(s['stand'], 2): raise SystemExit(f'scene {n}: his place is wrong')
        out[n]['stand'] = s['stand']
if not out: raise SystemExit('no scene with an own camera')
who = sys.argv[2] if len(sys.argv) > 2 else ('trainees' if M.get('trainees') else 'author')
t = json.dumps({'v': 1, 'id': i, 'trainees': who == 'trainees', **({'anchors': M['anchors']} if isinstance(M.get('anchors'), dict) else {}), 'scenes': out}, separators=(',', ':')); open(f'{R}/ar/{i}/movie.json', 'w').write(t)
D['movie'] = 2 if who == 'trainees' else 1; D['movieV'] = hashlib.md5(t.encode()).hexdigest()[:8]; write(i, D)
print(i, len(out), 'scenes for', who, 'automatic camera:', sorted(ok - set(out)) or 'none')
