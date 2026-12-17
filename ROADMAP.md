# Patent2GLB roadmap

## Done — 3D pictures: two models, then the program arranges (10 Dec 2026)
- Problem (K's engine-cooling picture): the vision model named the parts but put every part at z = 0 ("as if it made the 3D in a 2D way"), turned the fan the wrong way and wired the top hose to the expansion tank.
- New reading mode *A 3D picture…*; "whole drawing" switches to it when step 1 reports only perspective views.
- Step 1 vision model describes (no coordinates). Step 2 a second text model (NVIDIA: Nemotron 3 Ultra 550B) fixes the circuit and picks types and sizes. Step 3 `arrangeScene` places, turns, sizes, connects.
- Tested with K's key on the cooling picture: the engineer step added the hidden water pump, put the circuit in the real order (pump → block → thermostat → top hose → radiator → bottom hose → pump) and the heater, oil-cooler and EGR loops; the program built 11 parts and 11 hoses with 0 checks.
- New `radiator` type; engines are `piston` (not a box); "Use this answer" also accepts an edited step-2 plan.
- Next: drag-to-move and port-to-port wiring in the main view (Simulink-style), belts wrapped round chosen pulleys.

## Done
- Drawing reading (Claude inside claude.ai, NVIDIA free endpoints on GitHub Pages), two-step legend → parts list, routed pipes, checks
- Animated .glb export; AR Quick Look (.usdz) with QR link; baked 3D labels
- **Step 1 — Look & flows:** finishes, per-part colour/opacity, X-ray, fluid styles (water with bubbles, air streaks, gas/smoke/steam puffs, colour change along a route), explode distance, flow speed

## Step 2 — general shapes (done 2026-11-30)
- Revolve a profile (with cut-away angle): casings, rotors, vessels, nozzles, cones, bellmouths, diffusers
- Extrude an outline with holes: plates, brackets, frames, skids
- Blade row: count, hub/tip radius, chord, twist, lean — compressor and turbine stages
- Arrays: radial (bolts, burners, combustor cans) and linear (stages, legs, fans)
- Steel structure: columns, beams, braces, grating floors, handrails, ladders, stairs
- Parent/child assemblies; animation settings on any part (spin, swing, slide)
- Proof: generic gas turbine example built only from these shapes

## Step 3 — industrial parts built from step 2 (next)
Requirements from K (2026-11-30):
- **Centrifugal pumps:** single-stage *and multi-stage* (number of stages as a parameter: impellers, diffusers and casing length follow), and *several sizes* (impeller diameter, flow/head class, suction/discharge nozzle sizes). End-suction, inline and between-bearings / ring-section multistage layouts. Animation: impellers spin; liquid swirls through the volute / stages.
- **Turbines:** number of stages and size as parameters (gas turbine: compressor stages, combustor ring, turbine stages, shaft and bearings; steam turbine: HP/IP/LP stages with growing blade height). Cut-away casing.
- **Electric motors:** different sizes (frame size / power class → body diameter and length, shaft height, cooling fins, terminal box, foot or flange mounting). Shaft and fan spin; coupling to the driven machine.
- Also: compressor, shell-and-tube heat exchanger, cooling tower, fin-fan air cooler, vessel / distillation column with nozzles and trays, cyclone, filter, stack with platform, gas-turbine package enclosure.

## Done — before step 3: flames and motions
- `flame` part: nested glowing shells (gas: blue root → yellow → orange → red tip; oil, hydrogen, flare schemes), flicker and sparks in the running animation. Gas-turbine example: a flame in each of the 8 cans, cans cut away 150°.
- Motion engine: `params.motion` = one motion or a list — rotate, pendulum, reciprocate, travel, orbit (running animation), swing, slide (moving-parts animation); pivot, cycles, phase. Old spin/swing/slide forms still work.
- Look & flows → Motions card: edit or add motions per part.
- Oil-well pump jack example: motor and cranks rotate, walking beam rocks, pitman arms and polished rod reciprocate in step.

## Done — step 3: pumps, motors, turbines
Researched from manufacturer and standards pages (API 610 types, KSB ring-section / BB3 notes, vertical in-line pump patents, IEC 60072-1 Table 1).
- `pump`: kind end_suction (OH1, spiral volute, back pull-out) · ring_section (stage casings, diffusers, tie bolts, balance drum) · split_case (BB3, opposed impeller groups, crossover, upper half lifts) · vertical_inline (foot with in-line nozzles, sleeve, chamber stack, motor stool); impeller diameter and stages; ports suction / discharge / shaft; water flows through the stages.
- `motor`: TEFC, IEC frame 56–400 (H, A, B, C, shaft D/E from IEC 60072-1) or kW (typical 4-pole frame); foot, flange or vertical mount; fan cover, end shield and rotor come out in the exploded view.
- `turbine`: steam turbine with stages, horizontally split casing, nozzle diaphragms, blades lengthening to the exhaust.
- Example: four drive trains (pumps-motors.json).
- Open: labels of internal parts are many at overview zoom; gas-turbine type; NEMA frames.

## Done — any AI provider, tiled reading, assembly editor
- Reader "Other AI provider": presets for NVIDIA (proxy), OpenRouter, Gemini (OpenAI-compatible), Groq, Together, Mistral, OpenAI, Anthropic API (own adapter), Ollama and LM Studio on your computer, or any OpenAI-compatible URL. One saved profile per provider (key stays in the browser); "List models" fills the model box from the provider, vision models first.
- Read in tiles: each sheet is cut into 2×2 / 3×3 / 4×4 overlapping close-ups at up to 4000 px, one request per tile (blank tiles skipped, waits on 429), merged by reference number into editable "close-up readings" that guide the legend and parts steps.
- Assembly editor (separate full-screen workspace): add the current model, examples, parts JSON files and any .glb; click / Shift+click to select, move and turn with the gizmo (snap 0.05 m / 15°), group, duplicate, sit on floor; connect two components point-to-point (snap, optional turn) and add pipes; choose each component's animations (or, for a .glb, what each of its animations joins); preview; send to the main view. The result keeps a workspace so it can be re-opened.
- Model: `assemblies` (placement per component) + `asm` on parts, `glb` part type with `assets`, per-component animation switches.

## Done — timed sequences and the EAF example
- Motion type `keys` (timed sequence): `{type:"keys", move:"+y" | turn:"y" + pivot | scale:"xyz"/"y", keys:[[seconds, value], …], ease?}`; offsets from the drawn pose, smooth between keys; the part rests at its 0 s pose. All sequences play in a new **Operation** animation ("Operating cycle" chip), length = last key or `style.cycle`. AR "Running" mode stretches to the cycle length.
- Flow routes may use `points` (no parts needed) and `follow` (particles ride on a part, so they move and hide with it).
- Finishes graphite, scrap, molten_steel, slag (glowing), water_cooled; fluids molten_steel, off_gas; flame scheme `arc`.
- Example `eaf-operating-cycle.json` (`#ex=eaf`): charge → melt → tap, all from general shapes.
- Open: flexible cables do not follow the swinging arms; tilt cylinder does not stretch; no slag skimming (backward tilt) yet; cooling-water routes in the panels not shown.

## Done — labels, exploded view, EAF detail (2 Dec 2026)
- Page labels no longer pile up: bigger parts keep their label; an overlapping label steps up or down once, otherwise waits until you zoom in. Labels of hidden parts (scale 0 in a sequence) are hidden.
- Baked 3D labels (.glb with labels, iPhone AR) hang from the model root and are carried by position tracks sampled from each animation, so they follow their part but never turn or tilt with it.
- Exploded view plays on its own (the other animations pause, their chips dim) and explode vectors are world directions even for child parts.
- `pipe` `params.ribs` (ring pitch, for tubular water-cooled elbows and ducts); `array` `sweep` and `faceOut`.
- EAF example: tube coils on the wall panels, concentric roof tubes and water connections, stepped brick courses in the hearth (Fig. 3.6), shell ribs and split-shell flange, electrode joints and consumed tips, electrode glands, ladle bands and trunnions, transformer radiators; an exploded view that stacks the furnace from the bottom up.

## Done — Layout → GLB (2 Dec 2026)
- `src/layout.js` (L2G: flatten, merge, roles, pair finder, SMACNA schedule, build) and `src/layout-ui.js` (editor overlay); DWG read in a module Web Worker with libredwg-web 0.9.7.
- Tested on the KAFD P3.04 3rd-floor HVAC and lighting DWGs (not in the repo): 1,618 wall pieces, 284 duct runs (156 sized from tags, 49 at their BOD level), 827 diffusers/grilles, 345 light fittings, 18 FCUs; glTF validator 0 errors.
- Open: doors and stairs, duct fittings (elbows, tees, transitions are left as gaps), round/flex ducts, columns drawn only as hatches, room-by-room ceiling heights, DXF input (not yet tested), baked labels in the floor .glb, reading inside Claude (the worker loads from jsdelivr).

## Done — office floor example and walking (2 Dec 2026)
- **Walk inside** (main view, any model): eye height 1.6 m, drag to look, W A S D / arrows / on-screen pad, Shift faster, Esc stops; walls stop you (ray at 1.0 m); starts at the most open spot near the middle.
- Layout → GLB: duct ends carried into elbows and tees, 600 mm floor-tile joints and ceiling T-bar grid clipped to the floor plate, floor finish and core colours, `ceilingOpacity`.
- Example `examples/office-floor.glb` (`#ex=floor`): made-up floor from `tools/gen_office_dxf.py`; loaded on demand so the page stays light.

## Done — colour key and lighting cables (2 Dec 2026)
- "What am I seeing?" key in the main view for models with `meta.legend` ([[colour, text], …]) and in Layout → GLB (built from what the floor contains).
- Layout → GLB roles `cable` and `cable_emergency`: the drawn lighting circuit lines become cables just above the ceiling (orange normal, red emergency) with sparks running along them in the running animation. Office floor example rebuilt with 619 cable pieces.

## Done — app layout (2 Dec 2026)
- One-screen app: top bar (examples, Layout → GLB, Assembly editor, AR, Download), left rail with numbered panels (Drawing → AI reader → Parts → Look & flows → Motions), viewer filling the rest; Parts opens wide; panel can be hidden; phone layout stacks viewer, tabs, panel.
- AI reader panel shows which reader, model, endpoint and whether a key is saved.
- Viewer toolbar grouped (Animations / View); animation buttons the model lacks are hidden; status messages shown on the viewer and cleared after a few seconds.
- Layout → GLB empty state: big file button, drag-and-drop, and a link to the finished office floor.
- Walk inside collides only with building meshes (faster).

## Done — DRI plant example (6 Dec 2026)
- `#ex=dri`: generic MIDREX-type direct reduction module for the steel course (Day 1 1.2–2.2, Day 2 3.2 and 3.4, Day 3 4.2–4.3). Generator `tools/gen_dri.py`.
- New fluids (reducing_gas, top_gas, process_gas, cooling_gas, burden) and finishes (iron_oxide, dri). Routes may set `bands` (fewer colour steps, smaller files).
- The flow chip now says what flows (Water / Liquid and gas / Gas and solids flow).
- Fixes: "Hide" no longer empties the viewer; labels stay under the "What am I seeing?" box.
- Open items: real reformers have several hundred tubes (48 drawn); no HBI briquetting machine; product routes show both cold and hot DRI at once.

## Done — Two EAF examples, part focus and "This part alone" (6 Dec 2026)
- The EAF is two examples again: `#ex=eaf` is the operating cycle with the scrap bucket (as on 4 Dec, `tools/gen_eaf.py`); `#ex=eafd` is the detailed furnace (`tools/gen_eaf_detail.py`, `examples/eaf-detailed.json`, `/*EXAMPLE8*/`).
- Detailed EAF: the cooling-water pumps are real `pump` + `motor` parts (duty and standby, plinth, suction header, discharge); the cooling tower has a fill, a fan stack and a turning fan, with water falling and air rising; DRI runs along the conveyor into the day bin.
- Clicking a part (in 3D, in the parts table or in the checks) centres the view on it and frames it; **Follow** keeps it in the middle while it moves.
- **This part alone** shows only the selected part and what is fixed to it, with its own animations; its parent chain stays as faint ghosts so it still moves the way it does in the whole model. Pumps and turbines get their internal flow, and machines open in X-ray with the rotor kept solid.
- X-ray now also works on pumps, turbines and motors (casing see-through, rotor solid).

## Done — EAF details and the topic view (6 Dec 2026)
- EAF: 5th roof hole with DRI day bin, weigh feeder, fixed chute and telescopic chute end (raised while the roof swings); DRI fed 21.5–30.5 s.
- EAF: slag layer that foams about 3× over the arcs (22–31 s); door manipulator with two oxygen lances and a carbon lance; slag door opens; electrodes bore deeper into the foam.
- EAF: cooling water — supply and return rings, four wall panels (in at the bottom, out at the top), two roof circuits, mains, pumps and a cooling tower.
- EAF: off-gas line from Karbowniczek Fig. 7.2 — air gap and sliding sleeve, post-combustion chamber with CO flame, water-cooled duct, duct, mixing point, bag filter with bags and hoppers, induced-draft fans, chimney, canopy hood and its duct.
- Topic view: `topics[]` in the parts JSON (`id, name, note, parts, flows, see, tint, explode, key`). `P2G.topic(data, id)` ghosts every other part (faint grey, no label, no explode), keeps only the topic's flows and uses its key and note. "Show only" picker in the viewer; Download .glb and AR use the topic shown.
- Open items: the whole-furnace AR "running" file is about 40 MB (pick a topic first for a smaller one); water routes are drawn on four panels and two roof circuits only; the supply and return mains are fixed and do not tilt with the furnace.


## Done — detailed EAF as a DRI-fed heat, deslagging and electricity (6 Dec 2026)
- `#ex=eafd`: removed the scrap basket, clamshell bottom, crane ropes, falling scrap and the scrap charge; Plant Q feeds DRI automatically through the 5th hole, so the roof stays closed and the gantry no longer lifts or swings in the cycle. `#ex=eaf` (scrap bucket cycle) is unchanged.
- New 42 s cycle: hot heel → electrodes down (2–4 s) → power on 4–28.5 s with DRI feeding, lances in, slag foaming and a rising bath → electrodes up → back tilt 15° with slag pouring into a new slag pot (Fruehan 10.1.1.7; Karbowniczek p.206) → ladle car in → tilt 12° forward and tap → ladle car out.
- Oxy-fuel burner kept on standby (low flame): burners serve cold spots in scrap practice (Fruehan 10.7.2).
- Masts now move with their arms; each flexible cable has a vertical leg that stretches and shrinks with the arm, so cable and arm stay joined.
- Electricity: new fluid `electric_current`; current dots along cables, arms and electrodes and between the arcs in the bath, shown only while the power is on; new topic "Electricity and the arcs" (Karbowniczek ch. 4; Fruehan 10.1.1.9–10.2, Table 10.18).
- Lance carriage pulls back before the furnace tilts; telescopic chute end lifts after power off.
- Open: cables and cooling mains do not tilt with the furnace (joints open slightly during tilting); the bath surface tilts with the vessel instead of staying level.

## Done — four steel-course models, Reset view, New empty (6 Dec 2026)
- New examples: EAF off-gas heat recovery + hot DRI (`whr`), ladle preheater with recuperator (`lp`), compressed air with leaks (`ca`), Plant Q site overview with meters (`site`). Shared helpers in `tools/gen_common.py`; extra examples are bundled as one JSON object (`EXX`).
- Fix: flow routes that follow a moving part are now measured in the drawn pose (every keyed part is put back to its drawn pose while the routes are built). Before, routes on parts whose motion did not start at zero were shifted (the EAF current dots were 2.2 m low; dots on the swinging ladle lid were off to the side).
- EAF current dots run on the outside of the cables, arms and electrodes (inside, they were hidden), and up the cable legs.
- Ghosted parts no longer show their builder sub-labels in a topic view.
- Reset view clears the selection, Follow, "This part alone" and "Show only"; New empty starts an empty model.
- Open: no Plant Q figures yet in the site overview; flows on the site model are small at full-site zoom.

## Done — AR on Android and short links (7 Dec 2026)
- `tools/make_ar.py` → `ar/<id>/index.html`, `model.glb`, `explode.usdz`, `run.usdz` (0.6 m, full labels) and `ar/index.html` (QR sheet). Uses the page's own exporters through `window.P2G_AR` (`makeARGLB`, `makeUSDZ`).
- In the tool: Android path (model-viewer 4.4.0, WebXR with a file made on the phone), Download AR .glb, QR = short link for examples that have an AR page and no "Show only" topic. The loaded example is tracked by id (`src.exId`) instead of comparing the whole model.
- Open: about 257 MB of AR files in the repo (eafd run.usdz alone is 44 MB); Scene Viewer cannot open a model made on the phone (only WebXR can); topic views have no short link yet.
