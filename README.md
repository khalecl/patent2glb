# Patent2GLB

Turn a 2D engineering or patent drawing (PNG, JPG or a PDF page) into an animated 3D model you can orbit in the browser and download as **.glb**.

**Live tool:** https://khalecl.github.io/patent2glb/

Built-in examples (load instantly, no AI call):

- **US 3,910,236 — Economizer for steam boiler** (J. H. Merritt Jr., 1975): finned serpentine coil, headers, by-pass valve, controls. 4 animations.
- **US 4,040,477 — Heat recovery apparatus** (T. K. Garberick, 1977): exhaust and fresh-air sections, 45° heat-pipe units, louvers, blowers. Hand-made test model, sizes guessed. 3 animations (no water).
- **Gas turbine — generic single-shaft** (illustration, not a patent): built only from the general shapes — cut-away revolved casings, 10 compressor stages, 8 combustor cans, 3 turbine stages, diffuser, skid, platform and stairs. Air → combustion → exhaust flows; rotor spins.
- **Office floor — HVAC, power & lighting** (`examples/office-floor.glb`, fetched when chosen): a made-up floor, drawn by `tools/gen_office_dxf.py` as two CAD files (`examples/office-floor-hvac.dxf`, `office-floor-electrical.dxf`) and built with Layout → GLB: rooms and glazing, air-handling unit, ducts and diffusers, electrical room (13.8 kV switchgear, 1000 kVA transformer, main board, capacitor bank), UPS, distribution boards, cable trays, lights, sockets, switches, detectors. “Walk inside” to visit it. The same drawings open in Layout → GLB with “Try the sample floor”.
- **Electric arc furnace — operating cycle** (generic 3-electrode AC furnace with eccentric bottom tapping, not a specific maker's furnace; layout and movements from Karbowniczek, *Electric Arc Furnace Steelmaking*, and *The Making, Shaping and Treating of Steel*, ch. 10). The **Operating cycle** animation plays one heat in 42 s: electrodes up, roof lifts and swings, the clamshell basket drops the scrap, roof back, arcs strike, scrap melts with an oxy-fuel burner and off-gas leaves through the 4th-hole elbow, the furnace tilts 12° and taps into the ladle, hot heel stays. Link: `#ex=eaf` (generator `tools/gen_eaf.py`).
- **Electric arc furnace — detailed** (`#ex=eafd`, generator `tools/gen_eaf_detail.py`): the same furnace with the steel-course details, run as a DRI-fed heat: no scrap basket and the roof stays closed, DRI runs in through the 5th hole onto a hot heel while the arcs burn, the furnace tilts back 15° to pour the slag into a slag pot, then tilts forward to tap while the ladle car comes in and leaves. The cooling water now runs from real pump and motor builders (two end-suction pumps on IEC 250M motors), through the panels and roof, to a cooling tower whose fan pulls air up through the falling water. **Show only** (top left of the viewer) picks one topic: DRI feeding through the 5th hole, foaming slag, lances and deslagging, cooling water, the off-gas line (4th hole → post-combustion chamber → bag filter → chimney), electricity and the arcs (current path from the transformer to the bath) or the energy balance (600 kWh/t). The rest of the furnace turns faint, the colour key explains that topic, the exploded view opens that topic only, and Download .glb / AR use the topic shown.
- **Direct reduction (DRI) plant — MIDREX-type** (generic gas-based shaft furnace module, not Midrex drawings; sizes and temperatures from published sources listed in the model). Shaft furnace with cut-away (pre-heat, reduction, transition and cooling zones), bustle, reformer with catalyst tubes and floor burners, energy recovery, hot fan and stack, top gas scrubber, process gas compressors, cooling gas loop, cold DRI silo and a hot DRI option to the melt shop. The **Gas and solids flow** animation runs the whole gas loop and the pellets turning into DRI; "What am I seeing?" explains the colours. Made by `tools/gen_dri.py`. Link: `#ex=dri`.
- **EAF off-gas heat recovery and hot DRI charging** (`#ex=whr`, `tools/gen_whr.py`): evaporative cooling duct and waste heat boiler make steam from the off-gas; a steam drum, circulation pump, feedwater tank and a Ruths steam accumulator that evens out the furnace's on–off pattern; hot DRI (about 700 °C) from the DR shaft by an insulated, inerted conveyor and surge bin into the 5th roof hole. Topics: steam side, hot DRI.
- **Ladle preheater with recuperator** (`#ex=lp`, `tools/gen_ladle.py`): ladle car comes in, the lid swings over and lowers, the gas burner fires into the ladle, and the flue gas leaves through a counter-flow recuperator that preheats the combustion air. Topics: burner and lining, recuperator.
- **Compressed air system with leaks** (`#ex=ca`, `tools/gen_air.py`): two screw compressors, receiver, dryer, filter, header and four users; leaks L1–L3 and a timer drain keep blowing when production stops at 14 s (the after-hours leak test). Topics: leaks, supply side, demand side.
- **Plant Q site overview with energy meters** (`#ex=site`, `tools/gen_site.py`): teaching layout of a gas DRI-EAF site with electricity, gas, oxygen, water and material flows, the main meters and sub-meters (M, G, O, W, D, T) and meter data going to the energy management system. No Plant Q readings are shown. Topics: meters, electricity, gas/oxygen/materials.
- The four generators share `tools/gen_common.py`; `tools/build.py` puts their JSON into the page as `EXX` (`/*EXAMPLESX*/`), so a new example needs only its JSON file name in `build.py` and an `<option>` in the two example lists.
- **Course page for trainees** (`course/index.html`, short link `khalecl.github.io/patent2glb/course`): phone-friendly list of the five days, seven modules and their sections, each with the 3D models (and "Show only" view) that fit it and one line on why to look. Tapping a model opens a viewer built on the same engine (`src/model.js`, the model JSON from `examples/`): exploded view, running, flows, operating cycle, pause, X-ray, wireframe, labels, reset view and the AR short link. Only the course models appear. Links: `course/#d=2` opens a day; `course/#v=eafd.slag.3.1.0` opens a model (id, topic, section, item). To change which model goes with which section, edit `COURSE` at the top of the page's script.
- **AR on iPhone and Android, with short links.** `python3 tools/make_ar.py` builds `ar/<id>/` for the course models (eafd, eaf, dri, whr, lp, ca, site, pm): a phone page (`index.html`, Google `<model-viewer>`) that shows the model in 3D (turn, zoom, zoom inside) and opens AR with **View in your space** — Apple AR Quick Look on iPhone (`explode.usdz` / `run.usdz`), Scene Viewer or WebXR on Android (`model.glb`, both animations). Short link: `khalecl.github.io/patent2glb/ar/<id>`; `ar/` itself lists every model with a QR code for printing. Files are rebuilt only when the model changes. In the tool, **AR on phone** now works on Android too (the model is built on the phone and opened in WebXR), there is a **Download AR .glb**, and for these models the QR code on a computer is the short link.
- **Reset view** now goes back to the whole model with nothing selected (it also leaves "This part alone" and "Show only"); **New empty** (next to Open) clears the parts, drawings and photo to start a new model.

- **Effects** (`effect` parts: fire, smoke, steam, explosion, sparks, water jet, spray, leaks, spills, molten steel): living pictures on web pages, simple moving shapes in `.glb` and AR. See `fx/README.md`; example `#ex=fx`. The worker’s coverall: “elvs_male_coveralls_1” by Elvaerwyn (MakeHuman community, CC BY), changed.
- **Real objects** (`prop` parts, about 120: trucks, cranes, fences, signs, hand tools, racks, tanks, control desk, and 10 × 10 m pieces of an industrial hall) from NVIDIA SimReady Assets, CC BY 4.0, changed: see `props/README.md`. In the assembly editor: palette groups *Safety*, *Lifting & moving*, *Hand tools*, *Storage*, *Office & hall*, *Workshop*. Example: **Workshop hall** (`#ex=hall`, `tools/gen_hall.py`); the *Hall* button shows or hides the building.

Parts are labelled with each patent's reference numbers.

## What it does

1. **Add drawings** — several images and/or PDFs (up to 16 sheets). For a PDF, pick pages with "PDF pages to use" (e.g. `1-5`); remove any sheet with ×.
2. **Claude reads it** into an editable parts list: type, label, reference number, size, position, connections, params.
3. **Correct the table**, then **Build 3D**.
4. **Orbit viewer** with label and wireframe toggles; click a part to find its row.
5. **Download .glb** with four animations kept in the file:
   - `Exploded` — exploded view
   - `FlueGas` — hot gas (orange) and fresh/warm air (blue) streams; fans and blower wheels spin
   - `WaterFlow` — liquid flowing through the pipes and tube passes in order, plus the by-pass (only when the design has a liquid route)
   - `ValveTurn` — the three-way valve turning and louver vanes opening/closing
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

## General shapes

For equipment the specific types don't cover:

| type | what it makes | key params |
|---|---|---|
| `revolve` | anything round: casings (with **cut-away** and drawn section faces), shafts, drums, discs, vessels, nozzles, cones, bellmouths, diffusers | `stations: [[axial, rOuter, rInner], …]` or `profile`, `axis`, `cutaway` (degrees) |
| `extrude` | plates, flanges, brackets, base plates | `outline`, `holes`, `circles`, `depth`, `axis` |
| `blade_row` | compressor/turbine stages, stator vanes, axial fans | `count`, `hub`, `tip`, `chord`, `twist`, `stagger`, `rotor:false`, `hot`, `shroud` |
| `array` | copies of any part around a circle or along a line | `of` (part template), `count`, `radius`+`axis` or `step` |
| `structure` | steel frame, platform with handrails, stairs, ladder (with cage), handrail | `kind`, `bays`, `levels`, `member`, `rails`, `legs`, `dir` |

Any part: `params.parent` (belongs to an assembly — moves and explodes with it) and `params.motion` (`spin` in the running animation, `swing` / `slide` in the moving-parts animation). Revolved parts have `end+` / `end-` ports for pipes.

## Look & flows

The **Look & flows** panel (under the viewer) changes appearance live; everything goes into the .glb, the AR file and the QR link (`style`, part `finish`/`color`/`opacity`, and flow fields in the parts JSON).

- **Whole model:** X-ray (see-through casings, ducts, pipes, housings; liquids are then drawn inside the pipes), exploded-view distance, flow speed.
- **Finish by part type:** painted grey/blue/green/red, safety yellow, galvanized, stainless, carbon steel, cast iron, aluminium, copper, brass, insulation cladding, refractory, concrete, rubber, glass.
- **Per part** (parts table, "look" column): finish, colour, opacity.
- **Per flow:** what it looks like — water, cold/hot/chilled water, steam, air, warm/cold air, hot flue gas, exhaust (hot → cooled), smoke, fuel gas, oil, fuel oil, refrigerant, slurry; colour in and out (for liquid routes, *where* it changes: e.g. inside the coil); bubbles; amount; particle size; speed.

How it is drawn (glTF and USDZ can only animate position, rotation and size): liquids are translucent droplets with wobbling bubbles, sized from the pipe diameter; air is stretched streaks turned along the flow; gas, smoke and steam are puffs that grow as they rise. A colour change is made by giving each particle one child per colour band and switching which one is visible as the particle passes.

## AR on iPhone / iPad (Apple AR Quick Look)

Press **AR on iPhone**:

- **On a computer** the page shows a QR code. Scan it with the iPhone camera: it opens this tool on GitHub Pages with the model inside the link (deflate-compressed, packed into the QR code's alphanumeric mode — nothing is uploaded), builds the model on the phone and offers **Open in AR**. Built-in examples get a short link.
- **On the iPhone** the page builds a `.usdz` (three.js r186 USDZExporter) and opens Apple's AR viewer.

Apple's viewer plays one animation per file, so choose:
- **Exploded view** — a 12-second assemble → explode animation. Because it is longer than 10 s, Quick Look shows its timeline slider: drag it to take the model apart and put it back together on your table.
- **Running** — gas/air particles, water flow, fans and valves merged into one 12-second loop.

Labels in AR: **tags with number and name** (two-sided signs on leader lines, turned toward the viewer, that move with their parts in the exploded view), **number tags + a legend board** standing beside the model (patent-figure style, good for quizzing students), or none. All tags share one texture sheet. The **Labels in .glb** toggle bakes the same tags into the downloaded .glb.

Size: 60 cm, 30 cm, 1.2 m or real size; the model sits on the floor plane, and you can pinch to resize. **Download .usdz** saves the file for AirDrop. Page buttons are not available inside Apple's viewer, and the tags don't turn to follow you (Quick Look has no billboarding) — they are readable from front, back and at an angle. (Safari on iOS has no WebXR AR, so page-controlled AR is not possible on iPhone.)

## How the reading works

1. **Step 1 — reference legend.** The reader lists every reference number on the sheets with the patent's own name for it (`21 — inlet header`) and a sentence on what flows where. The legend appears in an editable panel; correct it against the patent if needed. Untick "Two steps" to skip this.
2. **Step 2 — parts list.** The reader gets the legend and must use exactly those numbers. "Make parts list from this legend" re-runs only this step after you edit the legend.
3. **Pipes are routed by the builder.** The reader says what a pipe connects (`"from": "h21.end+", "to": "v30.in1"`); the builder draws it with elbows so it always meets the parts. Ports: header `end+`/`end-`; valve3 `in1`/`in2`/`out`; pipe `start`/`end`/`mid` (tee); finned_coil `in`/`out`; every part `top`/`bottom`/`left`/`right`/`front`/`back`. Explicit `points` still work.
3b. **3D pictures (renders, cut-aways, photos)** — "What to read" → *A 3D picture…* (the whole-drawing mode switches to it by itself when step 1 finds only perspective views). Vision models name parts well but cannot measure depth from one perspective picture, so: **step 1** the vision model only *describes* (names, outline boxes, which way each part faces, what is drawn over / in front of / attached to what, what connects to what); **step 2** a *second, text-only model* (field "Second model"; NVIDIA default `nvidia/nemotron-3-ultra-550b-a55b`) checks it like an engineer — builder types, real sizes, the real circuit order, hidden parts such as a water pump; **step 3** the program places the parts: left/right and up/down from the picture, depth from the relations, sizes checked against the picture, hose chains joined and routed between real ports, flow circuits made from the engineer's paths. Code: `scenePrompt`, `engineerPrompt`, `arrangeScene`, `runPicture`, `applyPlan` in `src/page.html`. New part type `radiator` (finned core between two tanks, hose necks, cap, drain).
4. **Checks** under the 3D view: pipe ends that float (ends within 0.3 m of a port are snapped and reported as fixed), pipes whose ends name unknown parts, water routes that jump between parts, a reference number used for different kinds of part, legend numbers with no part, and parts with numbers not in the legend.

The worked example inside the reader's instructions is a made-up air preheater (`examples/prompt-example.json`), so readers cannot copy the real examples' numbers or coordinates.

## Reading drawings with NVIDIA's free endpoints

On the GitHub Pages version choose **Reader → NVIDIA build**, then fill in:

- **Proxy base URL** — a CORS proxy that forwards to `https://integrate.api.nvidia.com/v1` (default: the `nvidia-proxy` Cloudflare Worker; `http://localhost:8080/v1` works with a local `proxy1.mjs`). NVIDIA's API cannot be called from a web page directly.
- **API key** — your `nvapi-…` key from build.nvidia.com. Stored only in this browser's localStorage.
- **Vision model** — must accept images. Default `nvidia/nemotron-3.5-super-vl-120b-a12b`. Text-only models (Kimi, GLM, MiniMax, Mistral …) cannot read drawings.

Thinking is switched off by default (`chat_template_kwargs: {enable_thinking: false}`), because reasoning models such as Nemotron 3.5 otherwise spend the whole token budget thinking and never write the parts list. Tick **Let the model think** to allow it (slower, larger budget). If an answer is cut off mid-JSON, the page keeps the complete parts; the raw answer is always shown under **Last answer**, where you can fix it and press **Use this answer**.

All sheets are sent in one request. If the model accepts only one image, the page tiles the sheets into one picture and retries — small text on scanned pages becomes hard to read then, so prefer fewer, drawing-only pages for NVIDIA.

**Test connection** sends a tiny image and shows the model's answer. The drawing is re-encoded as JPEG under ~175 KB for NVIDIA's inline-image limit; if the model refuses a second image (the photo), the page retries with the drawing only. Free-tier models can queue; the page gives up after 3 minutes without data. Errors 404 "Function not found" (no free endpoint for your key) and 410 (retired) mean: pick another model.

## Part types

`duct`, `casing`, `finned_coil` (serpentine finned tube bank with U-bends, or straight heat pipes with `serpentine:false`, `tubeAxis`, `tilt`), `header`, `pipe` (polyline with automatic elbows), `valve3`, `box` (`plain:true` for platforms, partitions, filters), `fan`, `blower` (scroll housing + spinning wheel), `louver` (animated dampers), `sensor`, `tank`, `boiler`, `arrow`. Gas/air flow can be several streams, each `kind: gas|air`. Size and params per type are listed in the page under "Size and params by type". Units are metres, +Y up.

See [ROADMAP.md](ROADMAP.md) for the next steps.

## Repository layout

```
index.html          built single-file page (served by GitHub Pages)
src/page.html       page template (UI, viewer, Claude reading, export)
src/model.js        parametric builder: P2G.build(THREE, data) -> { root, clips, labels }
src/example.json    the economizer parts list (read from US 3,910,236 + photo)
examples/           US 4,040,477 heat recovery parts list; eaf-operating-cycle.json (EAF with a timed sequence, made by tools/gen_eaf.py); eaf-detailed.json (EAF with DRI feed, slag, cooling water and off-gas, made by tools/gen_eaf_detail.py); dri-plant.json (DRI plant, made by tools/gen_dri.py); prompt-example.json (made-up format example given to the reader)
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

## Assembly editor
Press **Assembly editor** above the 3D view. Add components (the current model, examples, parts JSON files, any .glb), select them with a click (Shift+click for more), move or turn them with the gizmo, group them, snap one component's connection point onto another's and add pipes. Choose which animations each component keeps, preview them, then **Send to main view**. Download .glb saves everything as one file.

## Readers
Claude (inside Claude) or any AI provider with your own key: NVIDIA, OpenRouter, Gemini, Groq, Together, Mistral, OpenAI, Anthropic API, or a local model through Ollama / LM Studio. **Read in tiles** reads each sheet in high-resolution close-ups, one request per tile, so free-tier image limits are respected.

## Layout → GLB (building floors)
A separate editor (button **Layout → GLB**) for building floor drawings. Add the DWG files of one floor (HVAC, lighting, architecture); they are read in the browser with [libredwg-web](https://github.com/mlightcad/libredwg-web) (WASM, from jsdelivr) in a Web Worker, with blocks and bound xrefs expanded and frozen/off layers left out.
1. **Area:** an automatic box around the floor plate, or drag your own on the plan.
2. **Heights:** ceiling, bottom of ducts, slab above, and a wall cut height so the services stay visible.
3. **Layer roles:** walls, glazing, columns, supply/return/fresh/exhaust ducts, diffusers, grilles, lights, linear lights, equipment, sprinklers, duct tags, room names. Guessed from layer names and, for layers named only by pen width, from the geometry (many parallel lines 90–450 mm apart = walls).
4. **Build 3D:** double-line walls and ducts are paired into solids; duct height and bottom level come from the nearest tag (`SAD 800X700 3880 L/S`, `BOD +3.10`); joints follow the SMACNA 500 Pa rectangular duct schedule (S-slip ≤ 400 mm, 35 mm slide-on flange to 1524 mm, companion angle above, every 1.2 m). Animations: **Exploded** (by trade: floor + walls / ceiling, lights, diffusers / ducts, equipment) and **FlueGas** (airflow along each duct network from the widest duct outwards; puffs at diffusers and grilles).
5. **Download .glb** or **Open in Assembly editor** (then *Send to main view* for the iPhone AR file).

Scanned PDFs have no lines to read; use the DWG of the same sheet. Node check: `node tools/layout_glb.js floor.dwg out.glb [settings.json]` (settings saved from the editor).

## Reading in phases (6 Dec 2026)
In **AI reader → What to read**:
- **Phase 1 — overall layout:** add overview pictures (aerial, top or side views, renders, a flowsheet). The reader places the main units as simple blocks with realistic sizes and stands them on the ground.
- **Phase 2 — detail one unit:** clear the drawings, paste close-ups of one unit, pick the unit (or click it in 3D) and read. The detail is modelled inside the unit's space (its ids start with the unit's id), attached to the unit, and the unit's block becomes a faint outline. Works on any model — layouts, the examples, imported .glb. Reading the same unit again replaces its detail.
- **Description / notes:** paste the patent text, a data sheet or your notes; the reader trusts them over guesses.
- **Fix it:** sends the Checks list (plus layout overlaps and detail size checks) back to the reader. One round runs automatically after a read; a round that makes things worse is undone.

## Equipment templates (6 Dec 2026)
One part expands into a fully detailed unit with its own animated flows, so a reader (or a person) only picks the template and a few numbers:
`shaft_furnace`, `reformer`, `vessel` (scrubber, column, tank, silo), `stack`, `compressor_group`, `heat_recovery`, `conveyor` (from/to points).
Example: `{"id":"r1","type":"reformer","label":"Reformer","pos":[26,2,0],"params":{"length":24,"rows":3,"tubes":16}}`.
Templates turn with `"rot":[0,deg,0]`; pipes connect to their sub-parts (`r1_out`, `shaft_bustle`, `scr_in` …). Parameters are listed in `P2G.TEMPLATES` (src/model.js), which is also what the AI reader is shown.

