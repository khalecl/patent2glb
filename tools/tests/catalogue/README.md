# Part-catalogue tests (HVAC set, 15 Dec 2026)
Cloud workspaces are wiped between sessions, so these live here. Setup: repo at `/home/claude/p2g`, `npm i three@0.147` in `/home/claude/nm`, copy this folder to `/home/claude/tests_ae` (with an `out/` folder) and `variants.py`, `node_t.js` to `/home/claude/work`;
serve `/home/claude` on port 8766 with `/nm/` mapped to `/home/claude/nm/node_modules/`.
- `variants.py` → `variants.json` (every type and kind); `node node_t.js` builds each one: meshes, triangles, size, clips, ports, warnings, NaN and bad tracks.
- `sheet.py JOBS.json OUT.jpg w h cols` contact sheet (`sheetd.py` = dark background). Job: {name, part, dir, u (0–1 of the Running clip), pad, off, labels}.
- `t16.py` palette lists + every palette item builds; `t18.py` aliases, GLB export, old examples, editor add / undo; `t19.py` phone palette.
- `process_check.js`: gear, worm, bevel and bearing ratios of the process / mechanical set. `t24.py`: its aliases, GLB export and re-import, palette.
