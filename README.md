# Patent2GLB

Turn a 2D engineering or patent drawing (PNG, JPG or a PDF page) into an animated 3D model you can orbit in the browser and download as **.glb**.

**Live tool:** https://khalecl.github.io/patent2glb/

Built-in example: **US 3,910,236 — Economizer for steam boiler** (J. H. Merritt Jr., 1975). Parts are labelled with the patent's reference numbers (11 coil, 20 tubes, 21/22 headers, 30 three-way valve, 36 actuator, 40/42 sensor, 44/45 control unit, D duct, FS, FC …).

## What it does

1. **Upload a drawing** — image, or pick a page from a PDF.
2. **Claude reads it** into an editable parts list: type, label, reference number, size, position, connections, params.
3. **Correct the table**, then **Build 3D**.
4. **Orbit viewer** with label and wireframe toggles; click a part to find its row.
5. **Download .glb** with four animations kept in the file:
   - `Exploded` — exploded view
   - `FlueGas` — hot flue gas rising through the duct (fan spinning)
   - `WaterFlow` — feedwater flowing through the pipes and tube passes in order, plus the by-pass
   - `ValveTurn` — the three-way valve turning
6. **Download the parts JSON** to keep or re-load the model.

Node names in the .glb start with the drawing's reference numbers; each part node carries `extras` with `id`, `type`, `ref`, `label`.

## Where each feature works

| | GitHub Pages | Inside Claude (artifact) |
|---|---|---|
| Built-in example, 3D viewer, animations | ✓ | ✓ |
| Edit parts list, Build 3D | ✓ | ✓ |
| Download .glb | ✓ plain `.glb` | ✓ `.glb` inside a `.zip` |
| Read a drawing with Claude | — | ✓ (no API key; uses the viewer's Claude access) |
| Read a drawing with NVIDIA (free key) | ✓ via your CORS proxy | — (outside calls are blocked inside Claude) |

## Reading drawings with NVIDIA's free endpoints

On the GitHub Pages version choose **Reader → NVIDIA build**, then fill in:

- **Proxy base URL** — a CORS proxy that forwards to `https://integrate.api.nvidia.com/v1` (default: the `nvidia-proxy` Cloudflare Worker; `http://localhost:8080/v1` works with a local `proxy1.mjs`). NVIDIA's API cannot be called from a web page directly.
- **API key** — your `nvapi-…` key from build.nvidia.com. Stored only in this browser's localStorage.
- **Vision model** — must accept images. Default `nvidia/nemotron-3.5-super-vl-120b-a12b`. Text-only models (Kimi, GLM, MiniMax, Mistral …) cannot read drawings.

**Test connection** sends a tiny image and shows the model's answer. The drawing is re-encoded as JPEG under ~175 KB for NVIDIA's inline-image limit; if the model refuses a second image (the photo), the page retries with the drawing only. Free-tier models can queue; the page gives up after 3 minutes without data. Errors 404 "Function not found" (no free endpoint for your key) and 410 (retired) mean: pick another model.

## Part types

`duct`, `casing`, `finned_coil` (serpentine finned tube bank with U-bends), `header`, `pipe` (polyline with automatic elbows), `valve3`, `box`, `fan`, `sensor`, `tank`, `boiler`, `arrow`. Size and params per type are listed in the page under "Size and params by type". Units are metres, +Y up.

## Repository layout

```
index.html          built single-file page (served by GitHub Pages)
src/page.html       page template (UI, viewer, Claude reading, export)
src/model.js        parametric builder: P2G.build(THREE, data) -> { root, clips, labels }
src/example.json    the economizer parts list (read from US 3,910,236 + photo)
src/img/            example drawing sheet, Fig. 2 and unit photo
tools/build.py      inlines src/ into index.html
tools/export_glb.js builds a parts JSON in Node and exports a .glb (same exporter as the page)
tools/validate.js   runs the Khronos glTF validator and lists the animations
```

```bash
npm install
npm run build      # rebuild index.html after editing src/
npm test           # export the example and validate the .glb
node tools/export_glb.js my-parts.json my-model.glb   # any parts JSON
```

Uses three.js r147 (UMD build with GLTFExporter) and pdf.js 3.11.174 from CDNs.

## Known limits of the drawing-reading step

- Patents rarely give dimensions, so sizes are estimates — expect to correct them.
- Pipe end points do not always land exactly on ports; check `params.points`.
- One view at a time: depth comes from inference or the optional photo.
- Dense hatching, poor scans and handwritten numerals cause misread or misplaced reference numbers. Parts Claude marks as guesses get an amber edge.
- Anything that is not one of the part types above becomes a plain box.
- In the viewer, the exploded view moves parts but not the flow particles.
