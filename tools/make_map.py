# Writes MAP.md: every file, screen element, function and part type of this repository, with line numbers.
# Runs at the end of tools/build.py, so the numbers follow the code. The hand-written part is GUIDE below.
import os, re, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = lambda f: os.path.join(ROOT, f)
rd = lambda f: open(S(f), encoding='utf-8').read()
esc = lambda s: re.sub(r'\s+', ' ', str(s)).replace('|', '\\|').replace('<', '&lt;').strip()
cut = lambda s, n=150: (s[:n-1].rsplit(' ', 1)[0]+' …') if len(s) > n else s
GUIDE = '''# MAP of Patent2GLB

Where everything is and which place to change. **Edit only files in `src/`, `tools/` and `examples/`; `index.html` and `ae/index.html` are built from them.** After a change: `python3 tools/build.py`, then test, then push. This file is written by `tools/make_map.py` on every build.

## 1. I want to change … → go to

| What | Where |
|---|---|
| Text, buttons, layout or CSS of the main page | `src/page.html`: CSS at the top, the HTML of the screens after it (section 4 lists every element id) |
| Assembly editor page (`/ae/`) | `src/ae.html` |
| Layout → GLB: the left panel, drawing list, projects, plan view, 3D view | HTML in `src/page.html` (`<div id="lay">`), behaviour in `src/layout-ui.js` |
| Layout → GLB: how drawings are read and what is built | `src/layout.js` |
| Which layer name means what (walls, ducts, doors, lights …) | `src/layout.js`: `L2G.ROLES` (list), `L2G.guessRole` (names), `L2G.suggestWalls`, `L2G.suggestDucts` |
| Which block name is which unit or device | `src/layout.js`: `L2G.blockKind` |
| Default heights (ceiling, ducts, slab, sockets, switches, exit signs, doors) | `L2G.DEFAULTS` in `src/layout.js` and the input boxes `#lCeil … #lHdoor` in `src/page.html`; their saved order is `L_H` in `src/layout-ui.js` (add new ones at the end) |
| Colours of floor, walls, doors, glass, ceiling, ducts, furniture | `const mats = {` inside `L2G.build` (`src/layout.js`); HVAC units are tinted by `deep()` |
| Brightness of the 3D views | `toneMappingExposure` in `src/layout-ui.js`, `src/page.html`, `src/ae.html` |
| Light on the floor and walls | `lightField()` (amount, shadows, lamp fluxes) and `floorFinish()` in `src/layout.js` |
| Doors | `findDoors()`, `openWall()`, `buildDoors()`, `liftDoors()` in `src/layout.js` |
| Rooms without ceiling (AHU, transformer …) | `plantRooms()` and `finishShell()` in `src/layout.js` |
| Duct sizes from the texts | the `tags` block and `tagFor` in `L2G.build`; units to leave out are in the long word test next to it |
| AHU, FCU, VAV, boards on the floor: size and height | `placeEquipment()` and `ahuSize` in `src/layout.js` |
| Sockets, switches, detectors, call points | `placeDevices()`; light fittings: `lightFitting()` |
| Furniture | `placeFurniture()` |
| Scanned plans (PDF, JPG) | `L2G.scan` in `src/layout.js`; `addScan`, `lAlign`, `lPick` in `src/layout-ui.js` |
| The look or animation of one part type (pump, AHU, breaker …) | `B.<type>` in `src/model.js` (section 5 gives the line) |
| A new part type | 1 `B.<type>` and `P2G.TYPES` in `src/model.js`; 2 `TYPES_DOC` and `TYPE_ALIAS` in `src/page.html`; 3 `OVR` (and `PRE` for variants) in `tools/build.py`; 4 `TNAME`, `TYPE_N`, `CATS` in `src/ae.html` |
| Materials and finishes (steel, copper, paint …) | the finish table near the top of `src/model.js` |
| What the AI is told when it reads a drawing | `src/page.html`: `TYPES_DOC` and the functions under "Claude reads the drawing" |
| Examples in the main window | JSON in `examples/`, names in `tools/build.py`, `<option>` in the two example lists of `src/page.html` |
| The sample office floor | `tools/gen_office_dxf.py` draws it; `tools/tests/layout/electrical_floor.py` writes `examples/office-floor.glb` |
| AR pages for phones | `tools/make_ar.py` writes `ar/<id>/`; `m/<id>/` are short links |
| Course page for trainees | `course/index.html` |

## 2. How a drawing becomes a floor (`src/layout.js`)

1. `L2G.flatten` turns the DWG/DXF into `flat`: `layers`, `seg` + `segL` (lines and their layer), `ins` (blocks), `txt`, `ring` (closed outlines), `u` (metres per drawing unit).
2. `L2G.merge` puts the drawings of one floor together; `autoCrop` / `refineCrop` find the plan area.
3. `guessRole` + `suggestDucts` + `suggestWalls` give each layer a role; the user can change it in step 4 of the panel.
4. `L2G.build(THREE, flat, cfg)` makes the model. Order: walls and glass found → columns → core → solids → `findDoors`/`openWall` → floor outline → size texts → ducts → equipment list → `plantRooms` → duct fittings → pipes → grilles → lights → `lightField` → `finishShell` (floor, walls, glass, doors, ceiling) → units, devices, furniture → animations → legend and warnings.
5. Result: `{ root, clips, labels, stats, warn, runs, legend, groups, eqParts }`. Clips: `Exploded`, `FlueGas` (air and current), `Equipment` (fans).

`cfg`: `crop`, `roles`, `heights`, `cutWalls` (0 = full), `floorPic`, `P2G`, `lightPools:false`, `facade:false`, `grids:false`, `blocks:false`, `maxParticles`, `explode`.

## 3. Rules

- Never commit private drawings, their names, texts or pictures, nor any API key.
- `git fetch` and rebase before pushing: other sessions push AR work.
- Colours are plain sRGB hex (`THREE.ColorManagement.legacyMode = false`).
'''
out = [GUIDE]
def funcs(f, text, pats):
    L = text.split('\n'); R = []
    for i, l in enumerate(L):
        for p in pats:
            for m in re.finditer(p, l):
                n = m.group(1); c = ''
                t = re.search(r'//\s(.{8,})$', l)
                for k in (1, 2):
                    if i-k < 0: break
                    q = L[i-k].strip()
                    if q.startswith('//') or q.startswith('/*') or q.endswith('*/'): c = re.sub(r'^/[/*]+|\*/$|-{4,}', '', q).strip(' -*'); break
                    if q: break
                if not c and t and '://' not in t.group(0): c = t.group(1)
                R.append((n, i+1, cut(esc(c))))
    seen = set(); return [r for r in R if not (r[0], r[1]) in seen and not seen.add((r[0], r[1]))]
def table(title, rows, head=('Name', 'Line', 'What it does')):
    out.append(f'\n### {title}\n\n| {" | ".join(head)} |\n|{"---|"*len(head)}'); out.extend('| '+' | '.join(str(c) for c in r)+' |' for r in rows)
page, ae, lay, lui, mod, bld = (rd(x) for x in ('src/page.html', 'src/ae.html', 'src/layout.js', 'src/layout-ui.js', 'src/model.js', 'tools/build.py'))
# ---- screen elements
out.append('\n## 4. Screen elements (ids)')
for f, t in (('src/page.html', page), ('src/ae.html', ae)):
    body = t[:t.index('<script src=')] if '<script src=' in t else t; R = []
    for i, l in enumerate(body.split('\n')):
        for m in re.finditer(r'<([a-z0-9]+)\b([^>]*?)\sid="([\w-]+)"([^>]*)>([^<]*)', l):
            at = m.group(2)+m.group(4); tx = m.group(5).strip() or next((x.group(2) for x in [re.search(r'(aria-label|title|placeholder)="([^"]+)"', at)] if x), '') or (lambda q: q.group(1).strip() if q else '')(re.search(r'>([^<>]{3,})<'+m.group(1)+r'\b[^>]*id="'+m.group(3), l))
            R.append(('`#'+m.group(3)+'`', i+1, m.group(1), cut(esc(tx), 90)))
    table(f, R, ('Id', 'Line', 'Tag', 'Text'))
# ---- part types
out.append('\n## 5. Part types (`src/model.js`)')
types = re.findall(r"'([\w]+)'", re.search(r'P2G\.TYPES = \[(.*?)\]', mod, re.S).group(1)); doc = re.search(r'const TYPES_DOC = `(.*?)`;', page, re.S).group(1); docl = doc.split('\n')
ln = {}
for i, l in enumerate(mod.split('\n')):
    for m in re.finditer(r'\bB\.(\w+)\s*=', l): ln.setdefault(m.group(1), i+1)
    m = re.match(r'\s*(?:TPL|T)\.(\w+)\s*=', l)
    if m: ln.setdefault(m.group(1), i+1)
R = []
for t in sorted(types):
    d = next((l for l in docl if re.match(r'-\s*(?:[\w/, ]*\b)?'+t+r'\b', l)), ''); R.append((f'`{t}`', ln.get(t, '—'), cut(esc(re.sub(r'^-\s*[\w/, ]+:\s*', '', d)), 190)))
table(f'{len(types)} types', R, ('Type', 'Line of `B.<type>`', 'Description, size and settings (full text: `TYPES_DOC`)'))
# ---- roles
R = [(f'`{a}`', b) for a, b in re.findall(r"^    (\w+): \{ label: '([^']+)'", lay[lay.index('L2G.ROLES = {'):lay.index('L2G.guessRole')], re.M)]
out.append('\n## 6. Layer roles of Layout → GLB'); table('`L2G.ROLES`', R, ('Role', 'Name in the list'))
# ---- functions
out.append('\n## 7. Functions')
FN = [r'^\s*(?:async )?function\*? (\w+)\s*\(', r'^\s*(?:const|let) (\w+) = (?:async )?(?:\([^()]*(?:\([^()]*\)[^()]*)*\)|\w+) =>', r'^\s*((?:L2G|P2G)(?:\.\w+)+) = (?:async )?(?:function|\(|\w+ =>)']
SUB = {'src/layout.js': [r'^    (\w+)\((?:[^()]*)\) \{'], 'src/layout-ui.js': [r'^  (?:async )?(\w+)\((?:[^()]*)\) \{']}
for f, t in (('src/layout.js', lay), ('src/layout-ui.js', lui), ('src/page.html', page), ('src/ae.html', ae), ('src/model.js', mod)):
    R = [r for r in funcs(f, t, FN+SUB.get(f, [])) if (len(r[0]) > 2 or r[2]) and r[0] not in ('if', 'for', 'while', 'switch', 'catch')]; table(f'{f} ({len(R)})', [(f'`{a}`', b, c) for a, b, c in R])
# ---- files
out.append('\n## 8. Files')
fl = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
def first(f):
    if not f.endswith(('.py', '.js', '.md')) or f == 'MAP.md': return ''
    for l in rd(f).split('\n')[:6]:
        q = re.sub(r'^[#/*"\'\s-]+|\*/$', '', l).strip()
        if len(q) > 12 and not re.match(r'(import|from|const|let|exec|var)\b', q): return cut(esc(q))
    return ''
NOTE = {'index.html': 'main page, **built**: do not edit', 'ae/index.html': 'Assembly editor, **built**: do not edit', 'src/page.html': 'main page: CSS, HTML, viewer, parts table, AI reader, export, AR', 'src/ae.html': 'Assembly editor page', 'src/layout.js': 'Layout → GLB: reads drawings and builds the floor', 'src/layout-ui.js': 'Layout → GLB: panel, plan view, projects, scans', 'src/model.js': 'all part types and the builder `P2G.build`', 'src/example.json': 'first example (economizer)', 'course/index.html': 'course page for trainees', 'tools/build.py': 'builds both pages, palette defaults (`OVR`, `PRE`), then this map'}
def exname(f):
    try: j = json.loads(rd(f)); return cut(esc(j.get('title') or j.get('name') or (j.get('meta') or {}).get('title') or f"{len(j.get('parts', []))} parts"))
    except Exception: return ''
R = [(f'`{f}`', NOTE.get(f) or (exname(f) if f.startswith('examples/') and f.endswith('.json') else first(f))) for f in sorted(fl) if f and not f.startswith(('ar/', 'm/', 'vendor/')) and os.path.exists(S(f))]
table('All files except AR models', R, ('File', 'What it is'))
A = sorted({os.path.dirname(f) for f in fl if f.startswith('ar/') and f.endswith('model.glb')}); table('AR models (`tools/make_ar.py`): each folder has the phone page, `model.glb` and `.usdz` files', [(f'`{a}/`', f'https://khalecl.github.io/patent2glb/{a}/') for a in A], ('Folder', 'Address'))
open(S('MAP.md'), 'w', encoding='utf-8').write('\n'.join(out)+'\n'); print('MAP.md', len('\n'.join(out).split('\n')), 'lines')
