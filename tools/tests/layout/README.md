# Layout → GLB tests (16 Dec 2026)
`gen.py out.dxf scale insunits [odd]` (needs `pip install ezdxf`) draws a typical HVAC floor: AHU, trunk with reducer and elbow, branches, dampers, diffusers (some mirrored), return duct, FCU, VAV.
Variants: `1000 4` mm · `1 4` drawn in metres but marked mm · `1000 1 odd` mm marked inches, unusual layer names · `39.37007874 4` inches marked mm. All four must give the same floor (12 walls, 14 fittings, 19 diffusers, 15 units).
`serve.py` = server on 8766; `lay.py` / `lay3.py` / `lay4.py` load the drawings in the real page (copy next to `../catalogue/ae.py`); `perf.js` = 1.2 million lines.
