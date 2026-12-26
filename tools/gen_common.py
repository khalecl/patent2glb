"""Small helpers shared by the steel-course generators (ladle preheater, compressed air, EAF heat recovery, site overview).
Each generator builds a parts list P and a list of flow routes W, then calls save()."""
import json, math, os

P, W = [], []


def part(id, type, label, ref='', size=None, pos=(0, 0, 0), params=None, finish=None, explode=None, rot=None, **kw):
    d = {'id': id, 'type': type, 'label': label, 'ref': ref, 'size': size or [], 'pos': [round(v, 3) for v in pos],
         'connections': [], 'params': params or {}}
    if rot: d['rot'] = list(rot)
    if finish: d['finish'] = finish
    d['explode'] = list(explode) if explode else [0, 0, 0]
    d.update(kw); P.append(d); return d


def keys(**k):
    m = {'type': 'keys'}; m.update(k); return m


def conv(id, label, ref, a, b, W, explode=None, **params):
    """real belt conveyor (type conveyor) from the feed point a to the discharge point b; carried by the plant structure (no legs)"""
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]; hz = math.hypot(dx, dz)
    L = math.hypot(hz, dy); inc = math.degrees(math.atan2(dy, hz)); yaw = math.degrees(math.atan2(-dz, dx))
    pr = {'load': 'bulk', 'legs': False, 'incline': round(inc, 2)}; pr.update(params)
    return part(id, 'conveyor', label, ref, [round(L, 2), W, 1.0], ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.3, (a[2] + b[2]) / 2), pr, None, explode, rot=[0, round(yaw, 2), 0] if abs(yaw) > 0.01 else None)


def pipe(id, label, ref, dia, pts, finish='carbon_steel', explode=None, **q):
    prm = {'points': [[round(v, 3) for v in p] for p in pts], 'material': 'steel', 'bendRadius': q.pop('bend', max(0.3, dia * 1.5))}
    color = q.pop('color', None); opacity = q.pop('opacity', None)
    prm.update(q)
    kw = {}
    if color: kw['color'] = color
    if opacity is not None: kw['opacity'] = opacity
    return part(id, 'pipe', label, ref, [dia], (0, 0, 0), prm, finish, explode, **kw)


def box(id, label, ref, size, pos, finish=None, explode=None, **kw):
    prm = {'plain': True}
    for k in ('parent', 'motion'):
        if k in kw: prm[k] = kw.pop(k)
    return part(id, 'box', label, ref, list(size), pos, prm, finish, explode, **kw)


def prop(id, item, pos, turn=0, label='', ref='', **params):
    """ready-made real object (props/, names in tools/props/items.py); wall items: pos = middle, back to the wall"""
    import sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'props'))
    from items import SHOW
    return part(id, 'prop', label or SHOW[item][0], ref, [], pos, dict(item=item, **params), None, None, rot=[0, turn, 0] if turn else None)


def mark(id, label, pos, kk, parent=None):
    """tiny invisible marker scaled 0/1: flows that 'follow' it only show while it is 1"""
    prm = {'plain': True, 'explode': None, 'motion': keys(scale='xyz', keys=kk)}
    if parent: prm['parent'] = parent
    part(id, 'box', label, '', [0.02, 0.02, 0.02], pos, prm)


def route(name, kind, pts, color=None, colorOut=None, **kw):
    r = {'name': name, 'kind': kind, 'points': [[round(v, 3) for v in p] for p in pts]}
    if color: r['color'] = color
    if colorOut: r['colorOut'] = colorOut; r.setdefault('bands', 3)
    r.update({k: v for k, v in kw.items() if v is not None}); W.append(r); return r


def P3(r, y, a, cx=0.0, cz=0.0):
    return [round(cx + r * math.cos(math.radians(a)), 3), round(y, 3), round(cz + r * math.sin(math.radians(a)), 3)]


def save(fname, meta, topics=None, cycle=None):
    data = {'meta': meta, 'parts': P, 'flows': {'gas': [], 'water': W}, 'style': {'cycle': cycle} if cycle else {}}
    if topics: data['topics'] = topics
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'examples', fname)
    json.dump(data, open(out, 'w'), indent=1, ensure_ascii=False)
    print(fname, len(P), 'parts', len(W), 'routes')
