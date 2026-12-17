# Layout → GLB tests (16 Dec 2026)
`gen.py out.dxf scale insunits [odd]` (needs `pip install ezdxf`) draws a typical HVAC floor: AHU, trunk with reducer and elbow, branches, dampers, diffusers (some mirrored), return duct, FCU, VAV.
Variants: `1000 4` mm · `1 4` drawn in metres but marked mm · `1000 1 odd` mm marked inches, unusual layer names · `39.37007874 4` inches marked mm. All four must give the same floor (12 walls, 14 fittings, 19 diffusers, 15 units).
`serve.py` = server on 8766; `lay.py` / `lay3.py` / `lay4.py` load the drawings in the real page (copy next to `../catalogue/ae.py`); `perf.js` = 1.2 million lines.
`electrical_floor.py` = the sample office floor (two DXF files in `examples/`): sample button, build, export, main-window example, walk inside. Expected: 1 transformer, 1 MV and 1 LV board, 7 distribution boards, 87 m of tray, 142 lights, 38 sockets, 27 floor boxes, 26 detectors.

## Scanned plans
`L2G.scan` reads a PDF/JPG/PNG plan: it lines the picture up with the walls of the drawings, or by hand with two pairs of points, and traces solid grey areas into walls and columns. It only lines up by itself when the drawings contain at least 80 m of wall lines: grid and furniture alone can match one bay off. Real site plans are private: keep them outside the repo.

## Floor checks after a change to `src/layout.js`
The sample floor must give 39 wall pieces, 15 glazing panels, 16 doors, 22 ducts sized from their texts, 38 sockets, 14 switches. Look at it from inside (ceiling on): lights below the ceiling, no ceiling in the AHU and electrical rooms, nothing above the slab.
