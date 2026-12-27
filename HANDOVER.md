# Patent2GLB — handover (8 Dec 2026, OLD)

> Newer: the project doc `claude/HANDOFF_next_chat.md` (27 Dec 2026) and `worker/HOW-TO-CALL-HIM.md`. This file explains only the state of 8 Dec.

This handover replaces the one dated 6 Dec (`claude/HANDOFF_patent2glb_2026-12-01.md` in the "code smith!" project). It covers everything up to commit `4ac5612`. It is written for K (Dr. Khaled Diab) and for the next Claude session.

The older handover still holds the deep detail on the earlier work: the AI readers, Layout → GLB, the office floor, the KAFD files and the walk mode. This file repeats only what you need to find things, and adds everything from 6–8 Dec.

---

## 1. What exists today

| Thing | Link | For whom |
|---|---|---|
| **Main tool** (drawings → 3D, editors, all examples) | https://khalecl.github.io/patent2glb/ | K / trainers |
| **Course page** (days → modules → sections → models) | https://khalecl.github.io/patent2glb/course | Trainees, on a phone |
| **AR page for one model** | `https://khalecl.github.io/patent2glb/ar/<id>` (ids below) | Trainees: 3D view and AR on iPhone and Android |
| **QR sheet** (every AR model with its QR code, printable) | https://khalecl.github.io/patent2glb/ar/ | Trainer, to print |
| Repo | `khalecl/patent2glb`, branch `main`, HEAD `4ac5612` | |
| Artifact copy of the main tool | https://claude.ai/artifact/Ld5wcNBDwh8HCEwo4s51AQ (slug `9ee774a1-f91c-4b80-861f-e343e1973241`, version `1796604184-f11e`) | K only (private) |

The course page and the AR pages are **only on GitHub Pages**. The artifact holds just the main tool (`index.html` plus the DWG reader in `vendor/`).

### Model ids (used everywhere: `#ex=`, `ar/<id>`, course page)

| id | Model | Generator (edit this, not the JSON) | JSON | AR page |
|---|---|---|---|---|
| `eco` | Economizer, US 3,910,236 | hand-made | `src/example.json` | – |
| `hr` | Heat recovery, US 4,040,477 | hand-made | `examples/us4040477-heat-recovery.json` | – |
| `gt` | Generic gas turbine | hand-made | `examples/gas-turbine-generic.json` | – |
| `pj` | Pump jack | hand-made | `examples/pump-jack.json` | – |
| `pm` | Pumps, motors and a steam turbine | hand-made | `examples/pumps-motors.json` | yes |
| `eaf` | EAF, scrap-bucket operating cycle | `tools/gen_eaf.py` | `examples/eaf-operating-cycle.json` | yes |
| `eafd` | EAF, detailed DRI-fed heat (6 topics) | `tools/gen_eaf_detail.py` | `examples/eaf-detailed.json` | yes |
| `dri` | DRI plant, MIDREX-type | `tools/gen_dri.py` | `examples/dri-plant.json` | yes |
| `whr` | EAF off-gas heat recovery and hot DRI (2 topics) | `tools/gen_whr.py` | `examples/eaf-heat-recovery.json` | yes |
| `lp` | Ladle preheater with recuperator (2 topics) | `tools/gen_ladle.py` | `examples/ladle-preheater.json` | yes |
| `ca` | Compressed air with leaks (3 topics) | `tools/gen_air.py` | `examples/compressed-air.json` | yes |
| `site` | Plant Q site overview with meters (3 topics) | `tools/gen_site.py` | `examples/plant-q-site.json` | yes |
| `floor` | Office floor, HVAC, power and lighting (made-up) | `tools/gen_office_dxf.py` → Layout → GLB, walls not cut, ceiling on | `examples/office-floor.glb` | – |
| `chain` | Power chain, 132 kV line to motor | – | `examples/power-chain.json` | – |

`whr`, `lp`, `ca` and `site` use the shared helpers in `tools/gen_common.py`.

---

## 2. Map: "I want to change …" → where

Every change ends with the same three steps, so they are listed once here:

- **A. Rebuild the page:** `python3 tools/build.py` (writes `index.html`).
- **B0. Light copies of the real objects** (needed before B): `LITE=2500 python3 tools/props/convert.py <ids>` writes `props/lite/` (not in the repository). `make_ar.py --whole` rebuilds only the whole models, not the section views.
- **B. Rebuild the AR files:** `python3 tools/make_ar.py` (rebuilds only the models that changed).
- **C. Commit and push** (§7), then check that Pages is live.

| I want to change … | Edit | Then |
|---|---|---|
| **Which model appears under which course section**, or its "why look" line | `course/index.html` → `COURSE` array at the top of the script. Each entry is `m('<id>', '<topic id or empty>', 'why …')`. Use `models: []` for "No 3D model for this section" | C only |
| A day, module or section title on the course page | `course/index.html` → `COURSE` (titles copied from `all_days_material.md`) | C |
| The name of a model on the course page | `course/index.html` → `MODELS` (id → file and name) | C |
| Add a model to the course page | `MODELS` (add id and JSON file), then use it in `COURSE`. Add it to `MODELS` in `tools/make_ar.py` too if it should have an AR page | B, C |
| Course page look (colours, sizes, chips) | `course/index.html` → `<style>` | C |
| Course page viewer behaviour (which animations start on, how labels are shortened, camera fit) | `course/index.html` → `st` (start state), `shortLabel()`, `fitView()`, `build()`, `syncClips()` | C |
| **A part of a model** (size, position, label, colour, motion, timing) | That model's `tools/gen_*.py` (see §1), then run it, e.g. `python3 tools/gen_ladle.py` | A, B, C |
| A model's **"Show only" views** (name, note, parts, flows, explode, key) | `TOPICS` / `topics` list in the same generator | A, B, C |
| A model's colour key, notes, sources, cycle table | `save(...)` call at the end of the generator (`meta`: `key`, `notes`, `source`, `exNote`, `cycle`) | A, B, C |
| The animation timeline of a model | The generator: `ON`, `UPK`, `LIN` and the `keys(...)` lists (seconds, offset). Cycle length = `style.cycle` (`cycle=` in `save`) | A, B, C |
| A flow (moving dots): path, colour, size, when it shows | Generator: `route(name, kind, points, color, colorOut, follow='<marker>', radius, spacing)`. A flow shows only while its `follow` marker has scale 1 (markers made with `mark(...)`) | A, B, C |
| AR page text, buttons or look | `tools/make_ar.py` → `page_html()` (one page per model) and `index_html()` (QR sheet) | B, C |
| AR model size or labels | `tools/make_ar.py` → `SIZE` (0.6 m) and `LABELS` (`full`). Changing them rebuilds every model | B, C |
| Which models get an AR page | `tools/make_ar.py` → `MODELS` | B, A (so the tool's QR uses the short link), C |
| The main tool's example list | `src/page.html` → the two `<option>` lists (`#exSel` and the Assembly "add" list). For a new example: add its JSON to the `EXX` loop in `tools/build.py` | A, C |
| How parts are drawn (a builder, finish, fluid colour, X-ray) | `src/model.js` (`B.<type>`, `P2G.FINISHES`, `P2G.FLUIDS`) | A, B (all models), C |
| Main tool buttons (Reset view, New empty, AR dialog) | `src/page.html` → `resetView()`, `#bNew` handler, `phoneLink()`, `prepareAR()`, `androidAR()`, `makeARGLB()` | A, C |

---

## 3. The course page (`course/index.html`)

One self-contained HTML file, about 410 lines.
- It loads Three.js r147 from jsDelivr, plus `../src/model.js` (the same engine as the tool).
- It fetches each model's JSON from `../examples/` only when the model is tapped, so a phone downloads only what it opens.
- Nothing is built by `tools/build.py`; the page is used exactly as committed.

**Structure of the script**

| Name | What it is |
|---|---|
| `MODELS` | id → `{file, name}` for the 8 course models |
| `COURSE` | `[{day, title, modules:[{no, title, sections:[{no, title, models:[{ex, topic, why}]}]}]}]` — the whole course map |
| `drawDays()`, `drawList()` | Day buttons and the list for the chosen day. Topic names are read from the model files (`fillTopicNames()`) |
| `loadModel(ex)` | Fetches and caches a model JSON |
| `initViewer()` | Renderer, camera, OrbitControls, labels layer, lights, grid (made once) |
| `build(keepCam)` | `P2G.topic` (if a topic) → `P2G.build` → labels (number and name only, via `shortLabel()`) → mixer → note, key, sources |
| `syncClips()` | Exploded view plays alone (like the tool); `ValveTurn` always runs except during Exploded |
| `fitView()` | Fits the camera to the topic's parts, or to the whole model |
| `route()` | Hash routing: `#d=3` opens a day; `#v=<id>.<topic>.<section>.<item>` opens a model, e.g. `#v=eafd.slag.3.1.0` (the topic can be empty: `#v=dri..1.2.0`) |

**Viewer controls:**
- **Animations:** Exploded view, Running (`FlueGas`), Flows (`WaterFlow`), Operating cycle (`Operation`), Pause.
- **View:** X-ray (rebuilds with `style.xray`), Wireframe, Labels, Reset view.
- **AR on your phone:** goes to `../ar/<id>/`, always the whole model.

**Current mapping (summary):**

| Day / Module | Sections and models |
|---|---|
| Day 1 / M01 | 1.2 dri, eafd · 1.3 eaf, eafd–DRI feeding · 1.4 eafd–energy balance |
| Day 1 / M02 | 2.1 site–electricity, site–gas, eafd–energy · 2.2 eafd–electricity, dri, pm, ca–supply · 2.3 and 2.4 site–meters · 2.5 ca–leaks, eafd–off-gas, eafd–cooling water |
| Day 2 / M03 | 3.1 eafd–slag, ca–demand · 3.2 whr–steam, lp–recuperator, eafd–off-gas · 3.3 whr–steam, pm · 3.4 whr–hot DRI, eafd–slag, eafd, lp–ladle |
| Day 3 / M04 | 4.1 eafd, eafd–electricity, eafd–slag, eafd–energy · 4.2 dri, whr–hot DRI · 4.3 dri · 4.4 eafd–slag · 4.5 eaf · 4.6 eafd–off-gas |
| Day 4 / M05 | 5.1, 5.2, 5.4 site–meters · 5.3 ca–leaks |
| Day 4 / M06 | 6.1 site, ca · 6.2 eafd–energy · 6.3 ca–leaks, whr–steam · 6.4 eafd–slag, ca–supply, lp–ladle |
| Day 5 / M07 | 7.2 ca–leaks, lp–recuperator, whr · 7.4 site–meters · 7.6 site |

**Sections with no model:** 1.1, 1.5, 1.6, 5.5, 6.5, 7.1, 7.3 and 7.5.

---

## 4. AR on iPhone and Android

### Short-link pages (`ar/<id>/`, built by `tools/make_ar.py`)

Each folder holds:

| File | What it is |
|---|---|
| `index.html` | Phone page with Google `<model-viewer>` 4.4.0 (from jsDelivr): 3D view (turn, zoom, zoom inside), buttons for Exploded view / Running / Pause, **View in your space (AR)**, the model's note, colour key and sources |
| `model.glb` | Android (Scene Viewer or WebXR) and the 3D view: about 60 cm, full labels, two animations named `Exploded view` and `Running` |
| `explode.usdz`, `run.usdz` | iPhone Quick Look. The page switches `ios-src` when Running is chosen |
| `.hash` | sha256 of the model JSON + `src/model.js` + settings. The model is skipped when it hasn't changed |

**How `make_ar.py` works:**
- It runs the real page in headless Chromium (Playwright, swiftshader) and calls `window.P2G_AR.makeARGLB()` and `makeUSDZ()`, so the files match what the tool exports.
- Offline, it needs Three r186 locally for the USDZ exporter: set `THREE186=/path/to/node_modules/three`. The default is `/home/claude/work/t186/node_modules/three`.

**Sizes:** about 257 MB in all. eafd is 80 MB (its `run.usdz` alone is 44 MB), dri 42, pm 40, whr 35, eaf 26, lp 16, site 12, ca 9.5. Each page shows its download sizes. Every rebuild adds to the repo's history, so rebuild only when needed.

### In the main tool ("AR on phone" button)

| Where the tool is open | What happens |
|---|---|
| iPhone | Builds a `.usdz` on the phone → **Open in AR** (Quick Look), as before |
| Android | `androidAR()` builds an AR `.glb` on the phone (`makeARGLB`) and loads model-viewer in the dialog; **Open in AR** starts WebXR. Scene Viewer cannot open a file made on the phone, so a phone without WebXR shows a message |
| Computer | QR code. For a model with an AR page and no "Show only" topic, the QR is the **short link**. Otherwise it is the long `#ex=…&ar=…` or `#n=…` link |
| Any | New **Download AR .glb** next to Download .usdz |

**How the tool knows which example is open:** `showExample()` sets `src.exPending`. The build wrapper turns that into `src.exId`, plus a snapshot of the model. If the model is edited, the snapshot no longer matches and the long link is used instead.

---

## 5. What was done 6–8 Dec (in order)

| Commit | What |
|---|---|
| `2e961f8` | **Detailed EAF as a DRI-fed heat** (`eafd`). Removed the scrap basket, clamshell, ropes and scrap; the roof stays closed. New 42 s cycle: hot heel → electrodes down → power on 4–28.5 s with DRI through the 5th hole, lances, foaming slag and a rising bath → back tilt 15° with slag into a new slag pot → ladle car in → 12° tap → car out. Burner on standby. Masts move with the arms; cable legs stretch. New fluid `electric_current` and topic **Electricity and the arcs**. Sources: Fruehan §10.1.1.7, §10.2, §10.7.2; Karbowniczek ch. 4 and p.206; Kieush et al. 2024 |
| `fe0a871` | **Four new models:** `whr`, `lp`, `ca`, `site` (§6). **Reset view** now returns to the whole model with nothing selected (clears Follow, "This part alone" and "Show only"). **New empty** button. Extra examples are bundled as one JSON object `EXX` (`/*EXAMPLESX*/`). **Route pose fix** in `model.js`: flows that follow a moving part are measured in the drawn pose (before, the EAF current dots were 2.2 m low). Current dots run on the outside of cables, arms and electrodes. Ghosted parts no longer show sub-labels |
| `f9e5548`, `f9703ba` | **AR on iPhone and Android**: `ar/<id>/` pages, `make_ar.py`, QR sheet, Android path and AR .glb in the tool, short-link QR (`/*ARPAGES*/` in `build.py`) |
| `4ac5612` | **Course page** `course/index.html` |

---

## 6. The four new models (sources and open points)

| Model | Sources | Cycle and topics | Open points |
|---|---|---|---|
| `lp` | Fruehan §4.5 and §11.2.1 (vertical and horizontal preheaters; hot face about 1000–1100 °C; cold face under 100 °C after about 5.5 h; bricks absorb heat up to 12 h); Fruehan §6 Fig. 6.4 (recuperator types, saving vs. preheat); Energy Management Handbook §8.8.2 | 30 s: ladle car in → lid swings over and lowers → burner 7.5–23.5 s → lid away → ladle out. Topics `ladle`, `recup` | Upright (vertical) preheater drawn; K may want Plant Q's real type (photo) |
| `ca` | Energy Management Handbook ch. 22 (about 20% leaks without a programme; 0.17–0.24 kW/scfm; leak-cost example $139,810/y; 10 psi rule; 3 gal/scfm storage; 1/8-in open tube about 26 scfm vs. 9 with a nozzle) | 24 s: production 0–14 s, then only the leaks L1–L3 and the timer drain L4 take air. Topics `leaks`, `supply`, `demand` | Layout is generic; a Plant Q compressor-house photo would help |
| `whr` | Tenova iRecovery (ECS + waste heat boiler + Ruths accumulator, about 1,700 → 200 °C); AIST news on Siemens EAF steam (22.5 kWh/t); Energy Management Handbook §8.8.8; Kieush et al. 2024 (hot DRI about 700 °C, 20–30% less electricity, 55 vs 34 kg/(min·MW), no DRI above 65 °C in ordinary bins) | 40 s: power on 3–31 s; steam into the accumulator only while power is on, steam to the users all the time. Topics `steam`, `hotdri` | Simplified furnace |
| `site` | Energy Management Handbook ch. 12 (meters and sub-meters to an EMS); ISO 50001; CBAM guidance. Plant Q = 220 kt/y gas DRI-EAF (course scope) | No cycle; flows run all the time. 12 meters (M1–M5, G1–G3, O1, W1, D1, T1); meter data goes to the EnMS. Topics `meters`, `elec`, `gas` | **No Plant Q figures.** [DATA NEEDED: Plant Q plot plan, meter schedule and monthly readings] |

Helpers in `tools/gen_common.py`:
- `part`, `box`, `pipe` and `mark(id, label, pos, keys, parent)`: a tiny marker scaled 0/1 to switch flows on and off.
- `route(...)` and `keys(...)`.
- `P3(r, y, angle)`: a point on a circle.
- `save(file, meta, topics, cycle)`.

---

## 7. Conventions (K's)

**Commits and pushing**
- **Commit author:** `git -c user.name="Khaled Diab" -c user.email="khalecl@users.noreply.github.com" commit …`.
- **Message ends with the two lines:**
  - `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  - `Claude-Session: <session url>`
- **Before committing:** run `python3 tools/build.py`. If the models changed, also run `python3 tools/make_ar.py`.
- **Push:** `git -c push.negotiate=true push origin main`, retried in a loop. Check with `git ls-remote origin main`.
- **Start from the latest remote:** `git fetch origin main`. Other sessions do commit (on 6 Dec one split the EAF into `eaf` and `eafd` while another was working).

**Checking**
- **Pages live:** compare the sha256 of `curl https://khalecl.github.io/patent2glb/?v=$RANDOM` with the local `index.html`. For the course page, compare `course/?v=…` with `course/index.html`.
- **Artifact:** call `list_files` first, then `publish_files` in mode `patch` with `index.html` only and `base_version` = the latest version.
- **For each change:**
  - glTF validator: 0 errors.
  - USD validation: 0 issues.
  - Screenshots.
  - Playwright on the flows the change touches. A phone-sized page is used for the course page and the AR pages.

**Content rules**
- Never commit symlinks, client drawings, or files with client names.
- **Numbers:**
  - Every number in a model note needs a source.
  - Plant Q data is never invented: use [DATA NEEDED: …].
  - Teaching layouts are labelled as such.

**What K wants**
- Plain English for non-native speakers.
- Research before modelling.
- Do multi-part requests in one go.
- Keep the trainee views simple.
- Things that need explaining get an explanation on screen.

---

## 8. Data format reminders (for editing generators)

- **Motion `keys`:**
  - `{type:'keys', move:'+y'|turn:'z'+pivot|scale:'y'|'xyz', keys:[[t, offset], …]}`.
  - Offsets are measured from the drawn pose; the value at 0 s is the rest pose.
  - Smoothstep between keys.
- **`params.parent`:** the part moves with its parent. Explode vectors are world directions and add up along the chain.
- **Flow routes:**
  - `{name, kind, points, color, colorOut, bands, radius, spacing, speed, follow}`.
  - `follow` attaches the dots to a part: they move with it and show only while its scale is 1.
  - Points are given in the drawn pose (fixed on 7 Dec).
- **Topics:** `{id, name, note, parts, see, flows, explode, tint, key}`.
  - `P2G.topic(data, id)` ghosts every other part.
  - `see` makes listed parts see-through.
  - `explode` replaces the explode vectors for this topic.
- **Fluids added:** `reducing_gas`, `top_gas`, `process_gas`, `cooling_gas`, `burden`, `electric_current`. Finishes added: `iron_oxide`, `dri`.

---

## 9. Testing recipes (workspace)

- **Install:**
  - `npm install --no-save three@0.147.0 gltf-validator`.
  - Three r186 in a separate folder, for USDZ.
  - `pip install --break-system-packages playwright usd-core`.
- **Serving files from file://:**
  - In Playwright, route `three@0.147.0/…` and `three@0.186.1/…` to the local packages, and model-viewer to a local copy.
  - Use `--allow-file-access-from-files` for the course and AR pages, which fetch JSON and GLB.
- **Inspecting a model:**
  - The Exploded clip is 6 s (out, hold, back). Screenshot it at 3 s and play it alone.
  - In Node, don't play all clips at once: Exploded blends with Operation and gives wrong positions.

---

## 10. Open items and ideas

- **Needed from K:**
  - Plant Q plot plan, meter list and readings (site model).
  - A photo of Plant Q's ladle preheater and of its compressor house.
  - A real-phone test of AR on one iPhone and one Android.
  - Real AI-provider keys for the readers.
- **EAF (`eafd`):**
  - Cables and cooling mains don't tilt with the furnace.
  - The bath surface tilts with the vessel.
  - The tilt cylinder doesn't stretch.
- **AR:**
  - Topic views have no short link (they use the long link).
  - The repo is about 257 MB heavier.
- **Course page:** the section-to-model pairings are a first draft for K to review.
- **Ideas:** a hydrogen-DRI variant; HBI briquetting; a switch between cold and hot DRI routes; a "Plant Q" version of `site` once data arrives.

## Guide person on the AR pages

He walks through each AR model and explains it in English or Arabic. Words, voices, scaffold and how to change them: `worker/HOW-TO-CALL-HIM.md`, last section. He stays on the web page: K decided that he does not need to be inside the phone's own AR view.
