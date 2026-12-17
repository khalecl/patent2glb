# MAP of Patent2GLB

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


## 4. Screen elements (ids)

### src/page.html

| Id | Line | Tag | Text |
|---|---|---|---|
| `#exSel` | 167 | select | Example |
| `#bExample` | 167 | button | Open |
| `#bNew` | 167 | button | New empty |
| `#bLay` | 169 | button | Layout → GLB |
| `#bAsm` | 170 | button | Assembly editor |
| `#bAR` | 171 | button | AR on phone |
| `#bGlb` | 172 | button | Download .glb |
| `#app` | 175 | div |  |
| `#bHide` | 182 | button | Hide the panel |
| `#panel` | 184 | aside |  |
| `#drop` | 190 | div | Drop a drawing here |
| `#srcImg` | 191 | img |  |
| `#exThumbs` | 193 | div |  |
| `#photoImg` | 194 | img |  |
| `#fig2Img` | 195 | img |  |
| `#strip` | 197 | div | Loaded drawing sheets |
| `#fDraw` | 198 | input | Add drawings — several images and/or PDFs (they are added to the list) |
| `#pgWrap` | 199 | div |  |
| `#pdfPages` | 199 | input | all, or e.g. 1-5, 7 |
| `#bPages` | 199 | button | Use these pages |
| `#bPaste` | 200 | button | Paste copied picture |
| `#drawCount` | 200 | span |  |
| `#bClear` | 200 | button | Clear drawings |
| `#fPhoto` | 201 | input | Optional photo of the real unit |
| `#aiWho` | 207 | p |  |
| `#rdMode` | 208 | select | What to read |
| `#modeNote` | 214 | p |  |
| `#unitBox` | 215 | div |  |
| `#unitSel` | 216 | select | Unit to detail (any part of the current model — also examples and imported .glb) |
| `#unitGhost` | 217 | input | Turn the unit's block into a faint outline |
| `#unitInfo` | 218 | p |  |
| `#notes` | 220 | textarea | e.g. the patent description: “a coil 11 between an inlet header 21 and an exit header 22 … |
| `#hints` | 221 | textarea | e.g. exhaust and fresh air sections side by side; heat pipes at 45°; unit about 3 m long |
| `#reader` | 222 | select | Reader |
| `#nvBox` | 223 | div |  |
| `#nvProv` | 224 | select | Provider |
| `#nvNote` | 225 | p |  |
| `#nvBase` | 226 | input | Base URL |
| `#nvKey` | 227 | input | API key (kept only in this browser) |
| `#nvPick` | 228 | select | Choose a model |
| `#nvModel` | 229 | input | Model name (filled by the list; you can also type one) |
| `#nvModel2` | 230 | input | e.g. a strong text model from the same provider |
| `#bNvModels` | 231 | button | List models |
| `#bNvTest` | 231 | button | Test connection |
| `#bRead` | 234 | button | Read drawing with Claude |
| `#bFix` | 234 | button | Fix it |
| `#bStop` | 234 | button | Stop |
| `#autoFix` | 235 | input | After reading, run one “Fix it” round automatically when there are checks |
| `#aiStatus` | 236 | div |  |
| `#legWrap` | 237 | details |  |
| `#legText` | 237 | textarea |  |
| `#legFlow` | 237 | textarea | What flows where |
| `#bLegRun` | 237 | button | Make parts list from this legend |
| `#ansWrap` | 238 | details |  |
| `#ansInfo` | 238 | p |  |
| `#ansText` | 238 | textarea |  |
| `#bUseAns` | 238 | button | Use this answer |
| `#pNote` | 244 | div | Built-in reading of US 3,910,236 — no AI call. Edit any cell, then Build 3D. |
| `#fJson` | 245 | input | Open parts JSON |
| `#bAdd` | 245 | button | Add part |
| `#bBuild` | 245 | button | Build 3D |
| `#checks` | 247 | div |  |
| `#tbl` | 248 | table |  |
| `#flows` | 249 | textarea |  |
| `#raw` | 250 | textarea |  |
| `#bRaw` | 250 | button | Apply JSON |
| `#bCopy` | 250 | button | Copy JSON |
| `#lookTitle` | 275 | h2 | Look &amp; flows |
| `#sXray` | 278 | input | X-ray: see-through casings, ducts, pipes |
| `#sExplodeV` | 279 | span | Exploded view distance |
| `#sExplode` | 279 | input |  |
| `#sSpeed` | 280 | select | Flow speed |
| `#sReset` | 281 | button | Reset look to defaults |
| `#sFinishes` | 283 | div |  |
| `#sFlows` | 284 | div |  |
| `#sMotions` | 290 | div |  |
| `#mAddPart` | 290 | select | Part to animate |
| `#mAddType` | 290 | select | Motion type |
| `#mAdd` | 290 | button | Add motion |
| `#stage` | 294 | section | 3D viewer |
| `#legend` | 295 | div |  |
| `#walkPad` | 296 | div | Walk controls |
| `#mTitle` | 298 | b | Economizer |
| `#mStats` | 298 | span | — |
| `#topicRow` | 298 | label | Show only: |
| `#topicSel` | 298 | select | Show only one topic of this model |
| `#selBar` | 298 | div |  |
| `#selName` | 298 | b | Selected: |
| `#bSelFocus` | 298 | button | Centre |
| `#tFollow` | 298 | input | Follow |
| `#bAlone` | 298 | button | This part alone |
| `#bWhole` | 298 | button | Back to whole model |
| `#bSelX` | 298 | button | × |
| `#bJson` | 300 | button | Parts JSON |
| `#anims` | 303 | div |  |
| `#wfLab` | 306 | span | Water flow |
| `#tLabels` | 310 | input | Labels |
| `#tWalk` | 311 | input | Walk inside |
| `#tWire` | 312 | input | Wireframe |
| `#tXray` | 313 | input | X-ray |
| `#tGlbLabels` | 314 | input | Labels in .glb |
| `#bFit` | 315 | button | Reset view |
| `#bStatus` | 317 | div |  |
| `#asm` | 321 | div |  |
| `#asmTitle` | 323 | h2 | Assembly editor |
| `#aReset` | 325 | button | Start over |
| `#aApply` | 325 | button | Send to main view |
| `#aClose` | 325 | button | Close |
| `#aAddSel` | 331 | select | Component to add |
| `#aAdd` | 331 | button | Add |
| `#aFile` | 332 | input | Add files — parts JSON from this tool, or any .glb model |
| `#aList` | 333 | div |  |
| `#aSelBox` | 335 | section |  |
| `#aSelTitle` | 336 | h3 | Selected |
| `#aSel` | 337 | div | Nothing selected. |
| `#aCA` | 342 | select |  |
| `#aPA` | 342 | select | A's point |
| `#aCB` | 343 | select | B (moves) |
| `#aPB` | 343 | select | B's point |
| `#aGap` | 344 | input | Gap (m) |
| `#aTurn` | 344 | input | Turn B to face A |
| `#aSnap` | 345 | button | Snap B to A |
| `#aDia` | 345 | input | Pipe Ø (m) |
| `#aPipe` | 345 | button | Pipe A → B |
| `#aLinks` | 346 | div |  |
| `#aStatus` | 348 | p |  |
| `#asmView` | 350 | div |  |
| `#aMove` | 352 | button | Move |
| `#aRot` | 352 | button | Turn |
| `#aSnapOn` | 352 | input | Snap 0.05 m / 15° |
| `#aGroup` | 353 | button | Group |
| `#aUngroup` | 353 | button | Ungroup |
| `#aFloor` | 353 | button | Sit on floor |
| `#aDup` | 353 | button | Duplicate |
| `#aDel` | 353 | button | Remove |
| `#aFit` | 353 | button | Frame all |
| `#aPrev` | 355 | select | Preview animation |
| `#lay` | 360 | div |  |
| `#layTitle` | 362 | h2 | Layout → GLB |
| `#lProj` | 363 | input | Project name |
| `#lNew` | 363 | button | New / clear |
| `#lSaveP` | 363 | button | Save |
| `#lSaveAs` | 363 | button | Save as… |
| `#lOpenP` | 363 | button | My projects |
| `#lDirty` | 363 | span |  |
| `#lAsm` | 364 | button | Open in Assembly editor |
| `#lGlb` | 364 | button | Download .glb |
| `#lClose` | 364 | button | Close |
| `#lFile` | 371 | input | Add DWG or DXF files, and scanned plans of the same floor (PDF, JPG, PNG). They are read … |
| `#lDrawings` | 372 | div |  |
| `#lCrop` | 376 | b | — |
| `#lBox` | 377 | button | Draw the area |
| `#lAuto` | 377 | button | Automatic |
| `#lFitPlan` | 377 | button | Fit plan |
| `#lUnit` | 378 | select | Drawing unit |
| `#lUnitNote` | 379 | p |  |
| `#lCeil` | 383 | input | Ceiling |
| `#lDuct` | 383 | input | Bottom of ducts |
| `#lSlab` | 384 | input | Slab above |
| `#lCut` | 384 | input | Cut walls at (0 = full) |
| `#lHsock` | 385 | input | Sockets |
| `#lHsw` | 385 | input | Switches |
| `#lHcall` | 385 | input | Fire call points |
| `#lHexit` | 385 | input | Exit signs on walls |
| `#lHdoor` | 385 | input | Door height |
| `#lLayerNote` | 389 | p |  |
| `#lFilter` | 390 | input | Find a layer |
| `#lLayers` | 391 | div |  |
| `#lBuild` | 394 | button | Build 3D |
| `#lWarn` | 395 | ul |  |
| `#lStatus` | 405 | p |  |
| `#lPlanWrap` | 408 | div |  |
| `#lPlan` | 408 | canvas | Plan of the drawing |
| `#lEmpty` | 409 | div |  |
| `#lFile2` | 412 | input | Choose DWG, PDF or picture files |
| `#lSample` | 412 | button | No DWG at hand? Try the sample floor |
| `#lView` | 415 | div |  |
| `#lLegend` | 416 | div |  |
| `#lTabPlan` | 417 | button | Plan |
| `#lTab3d` | 417 | button | 3D |
| `#lExplode` | 419 | input | Exploded by trade |
| `#lAir` | 419 | input | Flow |
| `#lCeilOn` | 420 | input | Ceiling |
| `#lLabels` | 420 | input | Tags &amp; rooms |
| `#lStats` | 421 | span |  |
| `#lPrj` | 430 | dialog |  |
| `#lPrjT` | 431 | h2 | My projects |
| `#lPrjX` | 431 | button | Close |
| `#lPrjL` | 433 | div |  |
| `#lPrjF` | 434 | input | Open a project file |
| `#lPrjS` | 434 | span |  |
| `#lAsk` | 436 | dialog |  |
| `#lAskT` | 436 | h2 |  |
| `#lAskP` | 436 | p |  |
| `#lAskN` | 436 | label | Name |
| `#lAskI` | 436 | input | Name |
| `#lAskB` | 436 | div |  |
| `#arDlg` | 437 | dialog |  |
| `#arTitle` | 439 | h2 | Put it on your table |
| `#arLabels` | 444 | select | Labels in AR |
| `#arSize` | 445 | select | Size on the table |
| `#arPhone` | 446 | div |  |
| `#arGo` | 446 | button | Prepare AR |
| `#arMV` | 446 | div |  |
| `#arDesk` | 447 | div |  |
| `#qrBox` | 447 | div |  |
| `#qrNote` | 447 | p |  |
| `#qrUrl` | 448 | input | Link for the phone |
| `#qrCopy` | 448 | button | Copy link |
| `#arUsdz` | 449 | button | Download .usdz |
| `#arGlb` | 449 | button | Download AR .glb |
| `#arStatus` | 450 | p |  |
| `#example-data` | 454 | script | /*EXAMPLE*/ |
| `#example2-data` | 455 | script | /*EXAMPLE2*/ |
| `#example3-data` | 456 | script | /*EXAMPLE3*/ |
| `#example4-data` | 457 | script | /*EXAMPLE4*/ |
| `#example5-data` | 458 | script | /*EXAMPLE5*/ |
| `#example6-data` | 459 | script | /*EXAMPLE6*/ |
| `#example8-data` | 460 | script | /*EXAMPLE8*/ |
| `#examplesx-data` | 461 | script | /*EXAMPLESX*/ |
| `#arpages-data` | 462 | script | /*ARPAGES*/ |
| `#example7-data` | 463 | script | /*EXAMPLE7*/ |
| `#promptex-data` | 464 | script | /*PROMPTEX*/ |

### src/ae.html

| Id | Line | Tag | Text |
|---|---|---|---|
| `#app` | 247 | div |  |
| `#snapOn` | 254 | input | Snap |
| `#undo` | 255 | button | ↶ |
| `#redo` | 255 | button | ↷ |
| `#showMenu` | 258 | details |  |
| `#showAll` | 267 | button | Show all hidden parts |
| `#cleanBtn` | 270 | button | ⤢ Clean view |
| `#fileMenu` | 271 | details |  |
| `#exList` | 276 | div |  |
| `#sendBack` | 284 | button | Send to Patent2GLB |
| `#count` | 289 | span |  |
| `#regroup` | 289 | button | Re-sort families |
| `#find` | 290 | input | Find a part |
| `#tree` | 291 | div |  |
| `#stage` | 294 | section | 3D view |
| `#pal` | 295 | div | Palette |
| `#fly` | 296 | div |  |
| `#cube` | 297 | div | Click a face to look from that side |
| `#chips` | 298 | div |  |
| `#isoBar` | 299 | div |  |
| `#isoTxt` | 299 | span | Showing one part |
| `#isoExit` | 299 | button | Show all (Esc) |
| `#hidBar` | 300 | div |  |
| `#hidTxt` | 300 | span |  |
| `#hidShow` | 300 | button | Show all |
| `#linkHint` | 301 | div |  |
| `#linkTxt` | 301 | span |  |
| `#linkCancel` | 301 | button | Cancel (Esc) |
| `#measBar` | 302 | div |  |
| `#measTxt` | 302 | span |  |
| `#measClear` | 302 | button | Clear |
| `#cleanBar` | 303 | div |  |
| `#cleanExit` | 303 | button | Back (Z) |
| `#link` | 305 | div |  |
| `#cut` | 306 | div |  |
| `#clip` | 307 | select | Play an animation |
| `#proj` | 310 | button | Flat |
| `#frame` | 310 | button | Frame |
| `#tlBtn` | 310 | button | ⏱ Timeline |
| `#empty` | 312 | div |  |
| `#emptyEx` | 315 | button | Add an example |
| `#tl` | 317 | div |  |
| `#toast` | 318 | div |  |
| `#props` | 320 | div |  |
| `#tip` | 323 | div |  |
| `#myIn` | 324 | input |  |
| `#fileIn` | 325 | input |  |
| `#types-doc` | 326 | script | /*TYPESDOC*/ |
| `#pal-def` | 327 | script | /*PALDEF*/ |

## 5. Part types (`src/model.js`)

### 109 types

| Type | Line of `B.<type>` | Description, size and settings (full text: `TYPES_DOC`) |
|---|---|---|
| `acb` | 3417 | low-voltage air circuit breaker, front +z, pos = floor of the compartment; params {poles: 3\|4, amps: 1600, drawout:true\|false, cutaway}. Moving parts: trips, draws out, spring is … |
| `ahu` | 2313 | air-handling unit made of sections in a row, air flows along +x, size [width z, casing height, total length (optional)]; pos = floor centre; params {sections: ordered list of … |
| `air_duct` | 2447 | straight air duct along x, pos = centre, with a window that shows the air; params {shape:"rect"\|"round"\|"flex", insulation: thickness m, window:true\|false, drop: height lost by a flex … |
| `air_separator` | 2788 | tangential air and dirt separator, half section, size [pipe outside diameter]; pos = floor centre. Running: water swirls, bubbles rise to the vent. Ports in (high, −x), out (low, +x), … |
| `air_terminal` | 2547 | diffuser or grille; params {kind:"square"\|"round"\|"linear"\|"swirl"\|"supply_grille"\|"return_grille"\|"jet", neck: duct connection diameter, slots (linear, 2), plenum:true, … |
| `array` | 450 | copies of one part. params {of:{type, size, params, pos}, count, and radius + axis (ring, e.g. combustor cans, bolts) or step:[dx,dy,dz] (row)}. |
| `arrow` | 3641 | flow arrow; size [length]; params {dir:"+y" or [x,y,z], kind:"gas"\|"water"\|"air" or a fluid kind}. |
| `battery` | 3043 | lead-acid (VRLA) battery cut open, size [w,h,d] optional; params {volts: 2\|4\|6\|12 (one cell for each 2 V), cutaway}. Ports plus, minus. |
| `bellows` | 1696 | metallic expansion joint between flanges; size [pipe OD, overall length]; params {convolutions, tieRods:true}. Ports in, out. |
| `belt` | 1016 | belt or chain drive between two parallel shafts along z (driver at −x, driven at +x); size [centre distance, driver diameter, driven diameter]; params … |
| `blade_row` | 429 | ring of twisted blades. params {axis, count, hub, tip (radii), chord, twist, stagger, thickness, rotor:false for stator vanes, hot:true for turbine blades, shroud}. Compressor and turbine … |
| `blower` | 367 | centrifugal blower; size [wheel diameter, width]; params {axis:"x"\|"y"\|"z" (shaft)}. |
| `boiler` | 3634 |  |
| `bolt` | 893 | size [nominal diameter, length]; params {head:"hex"\|"socket"\|"none" (stud), nut:true, washer:true\|"head"\|"both", grip (head to joint face)}; axis +y, head on top, pos = middle of the … |
| `box` | 348 | size [w,h,d] controllers, transducers, control boxes; params {dial:true\|false}. With {plain:true, material:"steel"\|"dark"\|"box"} for platforms, roofs, partitions, filters, plates. |
| `bucket_trap` | 1960 | inverted-bucket steam trap, half section (red cut faces), size [pipe bore]; params {cutaway:"half"\|"none"}. Running: bucket sinks (valve open, condensate out) → steam floats it (valve … |
| `busbar` | 3119 | params {kind:"tubular" (outdoor, three phases on post insulators; size [length]; kv, support, diameter) \| "flat" (low-voltage copper bars L1 L2 L3 N PE with bolted joint; size [length, … |
| `cable_drum` | 3199 | cable drum on jacks, size [flange diameter, width]; params {cable_diameter, layers, material:"wood"\|"steel", stand:true\|false}. Turns, layers and length are calculated. Port cable. |
| `cable_gland` | 3156 | gland for steel-wire-armoured cable, cut open, size [thread size in metres, 0.025 = M25]; enclosure wall at x = 0, cable towards +x. Ports cable, cores. |
| `cable_tray` | 3176 | cable support, pos = centre of the bottom, along x; params {kind:"ladder"\|"perforated"\|"basket"\|"trunking", shape:"straight"\|"elbow"\|"riser"\|"tee", cables: number, … |
| `cap` | 1689 | pipe cap (ellipsoidal); size [pipe OD]; port in (−x). |
| `capacitor_bank` | 1566 | automatic power-factor correction cubicle (controller, step contactors, capacitor cans, detuning reactors); size [w,h,d]; params {steps, kvar (per step), reactors:false}. Port supply. |
| `casing` | 233 | size [w,h,d] walls around a coil; params {wall, openFront:true}. |
| `chiller` | 2799 | complete water chiller, size [length]; pos = floor centre; params {kind:"screw"\|"centrifugal"\|"air_cooled", cutaway:true\|false}. Screw and centrifugal are water-cooled (evaporator + … |
| `contactor` | 1293 | IEC 3-pole contactor (default 45 × 85 × 100 mm); params {overload:true (thermal overload relay below), rail:false (no DIN rail)}. Ports line, load. Pulls in in the moving-parts animation. |
| `conveyor` | 942 | detailed belt conveyor (head drive pulley at +x, tail at −x, belt top at pos); size [length, belt width, height of the belt above the floor]; params {load:"boxes"\|"bulk"\|"none", trough … |
| `cooling_tower` | 2074 | mechanical induced-draught cooling tower, size [width x, depth z, height]; params {kind:"counterflow"\|"crossflow", eliminator:"blade"\|"cellular", cutaway:true\|false, turns}. pos = … |
| `crane` | 3530 | electric overhead travelling crane (runway beams on columns along z, bridge girders across x, trolley, hoist, hook); size [span, rail height, runway length]; params {capacity (t), … |
| `current_transformer` | 3465 | low-voltage CT, conductor along z; params {kind:"moulded"\|"split_core"\|"ring", amps (primary), cutaway}. Ports s1, s2. |
| `damper` | 2507 | duct damper, pos = centre, air along +x; params {kind:"volume"\|"motorized"\|"fire"\|"smoke"\|"backdraft", shape:"rect"\|"round", blades:"opposed"\|"parallel", wall:true\|false (fire-rated … |
| `disconnector` | 3091 | outdoor disconnector (isolator) with earth switch, current along x, poles along z, pos = ground; params {kv, kind:"centre_break"\|"double_break", poles: 3\|1, earth_switch:true\|false, … |
| `distribution_board` | 2996 | final distribution board, door open, size [width, height, depth] optional, pos = centre of the bottom; params {kind:"tpn" (three-phase, MCBs both sides of vertical busbars, 4-pole MCCB … |
| `duct` | 222 | size [w,h,d], thin open sheet duct; gas flows along it. |
| `duct_fitting` | 2473 | duct fitting, inlet end at pos, air enters along +x; params {kind:"elbow"\|"tee"\|"wye"\|"reducer"\|"transition"\|"offset"\|"cap", shape:"rect"\|"round", angle (elbow), radius, vanes:true … |
| `earthing_grid` | 3127 | buried earthing grid with rods in a cut block of soil, size [width, depth], pos = bottom of the block; params {spacing (3), depth (0.6), rod_length (3)}. Running: fault current spreads … |
| `elbow` | 1652 | butt-weld elbow; size [pipe OD]; params {angle:90\|45\|any, radius:"long" (1.5 × NPS) \| "short" \| metres, ends:"weld"\|"flanged", insulation (m)}. Inlet at pos flowing +x, turns towards … |
| `energy_meter` | 3076 | power / energy meter with three ring CTs; params {kind:"panel" (96 × 96 mm) \| "din", ct:true\|false, reading:"0482.6"}. |
| `expansion_tank` | 2777 | closed expansion tank, half section, size [diameter, height], pos = floor centre; params {kind:"bladder"\|"diaphragm", cutaway}. Running: water expands into the tank and compresses the … |
| `expansion_valve` | 2691 | thermostatic expansion valve (TXV), half section, size [liquid connection diameter 0.012]; power head, diaphragm, transmission plate, push rods, valve core, adjusting spring and screw, … |
| `extrude` | 418 | flat outline with thickness. params {outline:[[x,y],…], holes:[[[x,y],…]], circles:[[cx,cy,r]], depth, axis}. Plates, flanges, brackets, base plates. |
| `fan` | 357 | axial fan; size [diameter]; params {axis, blades}. |
| `fcu` | 2605 | fan-coil unit; params {kind:"horizontal"\|"cassette", rows (3), cutaway:true\|false}. horizontal (ceiling concealed): size [width z], pos = centre, air along +x; filter, centrifugal fans, … |
| `filter_drier` | 2729 | refrigerant filter-drier along x, half section, size [pipe diameter 0.016]. Ports in, out. |
| `finned_coil` | 244 | finned tube bank. size [straight tube length along X, vertical span from first to last pass, depth span of parallel circuits]; params {passes, circuits, tubeOD, finOD, finPitch, stub (tube … |
| `fire_tube_boiler` | 2745 | three-pass wet-back fire-tube package boiler, half section, burner at −x, size [shell diameter, shell length]; pos = floor centre; params {medium:"steam"\|"hot_water", fuel:"gas"\|"oil", … |
| `flame` | 519 | burner or combustor flame; size [length, diameter]; params {dir, fuel:"gas"\|"oil"\|"hydrogen"\|"flare", sparks}. Put flames inside combustor cans (array with the same radius), furnaces, … |
| `flange` | 1628 | ASME B16.5 flanged joint at pos, flow along x; size [pipe OD]; params {kind:"weld_neck"\|"slip_on"\|"blind"\|"spectacle", class:150\|300\|600, pair:true (mating flange, gasket, stud … |
| `flowmeter` | 1840 | in-line flow meter between flanges with transmitter head; size [pipe OD]; params {kind:"magnetic"\|"vortex"\|"turbine"\|"coriolis"}. Ports in, out. |
| `gauge` | 1796 | Bourdon pressure gauge on a root valve; pos = process connection, dial faces +z; size [dial diameter]; params {max, unit:"bar", reading (0–1), valve:true, siphon:false (steam)}. Port … |
| `gear` | 1878 | spur gear; size [pitch diameter, face width]; params {teeth (20), axis:"x"\|"y"\|"z" (shaft direction, default z), bore, offset (degrees, turns the teeth so a pair meshes), turns}. Ports … |
| `genset` | 2904 | diesel generator set, engine along x, radiator at −x, alternator at +x; size [] (real size comes from the cylinders); pos = floor centre under the engine; params {cylinders: 4\|6 (in line) … |
| `gis_bay` | 3314 | gas-insulated switchgear, one double-busbar cable bay 0.8 m wide, depth along x, pos = floor; params {kv, cutaway}. Put bays next to each other along z every 0.8 m. Moving parts: breaker, … |
| `glb` | 3667 |  |
| `header` | 294 | size [length, diameter]; params {axis:"x"\|"y"\|"z"}. |
| `heat_exchanger` | 1409 | shell-and-tube (horizontal along x, channel at −x); size [length, shell diameter]; params {passes:1\|2\|4, baffles, flows:false to hide its own flows}. Ports tube_in, tube_out, shell_in, … |
| `junction_box` | 3169 | params {kind:"ip66"\|"exd" (flameproof, threaded cover), terminals, glands, material:"steel"}; size [width, height, depth] (exd: [diameter]). Moving parts: the cover closes. |
| `level_gauge` | 1862 | magnetic level gauge (float chamber, red/white flaps) beside a vessel; size [centre-to-centre height]; params {level (0–1)}. Side connections point −z; ports nozzle_top, nozzle_bottom. |
| `light_fitting` | 3230 | LED light; params {kind:"panel"\|"batten"\|"highbay"\|"flood"\|"street"\|"bulkhead"\|"downlight"\|"exit", beam:true\|false}; size: panel [width, length], batten [length], highbay / … |
| `louver` | 379 | louver/damper with pivoted vanes; size [width, height, depth]; params {facing:"+x" etc. (air flow direction through it), blades, angle}. |
| `mccb` | 3442 | moulded-case circuit breaker, front +z, line side up, pos = bottom edge; params {poles: 1\|2\|3\|4, amps: 250, cutaway:true (last pole open), exploded:true\|false}. Ports line_L1…, … |
| `motor` | 726 | electric motor (TEFC induction). params {frame: IEC frame such as "132M", "160L", "250M" — or kw: rated power, mount:"foot"\|"flange"\|"vertical"}. pos = shaft centre (vertical: flange … |
| `nut` | 922 |  |
| `orifice` | 1822 | orifice plate between class 300 orifice flanges with flange taps; size [pipe OD]; params {beta (0.2–0.75)}. Ports in, out, tap_high, tap_low. |
| `pipe` | 300 | size [diameter]; params {from, to, via, material:"pipe"\|"hot"\|"signal"\|"air", flanges:true\|false}. "signal" for electrical lines, "air" for pneumatic lines. |
| `piston` | 1184 | working reciprocating engine — use it for a whole ENGINE (diesel or petrol) rather than a plain box (cylinders in a row along x, crank along x, pistons up +y); size [bore, stroke]; params … |
| `plate_hx` | 1456 | plate heat exchanger; size [plate width, plate height, pack length]; params {plates}. Ports hot_in, hot_out, cold_in, cold_out (route side:"hot"\|"cold"). |
| `plc_panel` | 3059 | PLC control panel, door open, size [width, height, depth], pos = centre of the bottom; params {io: number of I/O cards (8)}. Ports supply, field. |
| `post_insulator` | 3086 | outdoor post insulator, size [height] optional, pos = base; params {kv: 11\|33\|69\|132\|230\|380, material:"porcelain"\|"silicone"}. Height follows the IEC 60273 series. Ports top, base. |
| `power_cable` | 3143 | cable stripped back layer by layer along x; params {kind:"lv" (cores 1–5, armour:true\|false)\|"mv_1c"\|"mv_3c"\|"hv_1c"\|"control" (cores 2–37)}; size [outside diameter, length]. Ports … |
| `pump` | 593 | centrifugal pump. params {kind:"end_suction" (single stage, volute, ISO 2858 / API OH1) \| "ring_section" (multistage, stage casings clamped by tie bolts, balance drum) \| "split_case" … |
| `pv_array` | 3210 | solar; params {kind:"table" (modules on purlins and piles; rows, cols, tilt, clearance) \| "module" (one 144-half-cell module, layers pulled apart; exploded:true\|false)}; modules are … |
| `pv_inverter` | 3223 | solar string inverter (100 kW class), cover off; size [width 1.05]; params {mppt: number of MPPT inputs (10)}. Ports dc_in, ac_out. |
| `radiator` | 3596 | vehicle or engine radiator: finned core between two tanks, air passes through its face (+z front); size [width, height, core thickness]; params {tanks:"top" (default) \| "side", cap, … |
| `receiver` | 2718 | liquid refrigerant receiver, half section, size [diameter, length or height]; params {horizontal:true\|false, cutaway}. pos = floor centre. Ports in, out. |
| `reducer` | 1678 | size [large OD, small OD, length]; params {kind:"concentric"\|"eccentric", flat:"top"\|"bottom" (eccentric: top flat on pump suctions)}. Large end at −x; ports large, small. |
| `refrigerant_compressor` | 2635 | refrigeration compressor, half section; scroll ports suction and discharge both at −x (discharge higher); params {kind:"scroll"\|"reciprocating", cutaway:"half"\|"none"}. scroll: size … |
| `revolve` | 395 | round part turned about an axis. params {axis:"x"\|"y"\|"z", stations:[[axial position, outer radius, inner radius (0 = solid)], …] — positions relative to pos —, cutaway: degrees removed … |
| `safety_valve` | 2006 | spring-loaded safety / relief valve, half section, size [inlet bore]; params {cutaway:"half"\|"none", material}. Inlet flange at the bottom (pos), outlet to +x. Running: closed → simmer → … |
| `screw_compressor` | 1486 | oil-injected rotary screw air compressor package (motor, two meshing rotors, oil separator, cooler, fan, controller); size [w,h,d] (grows to fit the motor); params {kw, enclosure:false}. … |
| `sensor` | 3622 | rod sensor such as an averaging thermocouple; size [length, diameter]; params {axis, head:true\|false}. |
| `sf6_breaker` | 3275 | outdoor SF6 circuit breaker, poles along z, pos = ground; params {kind:"live_tank" (interrupter on top of the insulator) \| "dead_tank" (interrupter in an earthed tank, ring CTs at the … |
| `shaft` | 1903 | transmission shaft with flanged couplings and keys; size [length, diameter]; params {axis:"x"\|"y"\|"z" (default x), coupling:true, keys:true, turns}. Ports end1, end2. |
| `sight_glass` | 2736 | liquid-line sight glass with moisture indicator, along x, glass to +z, size [pipe diameter 0.016]. Running: bubbles and the indicator colour show low charge / moisture. Ports in, out. |
| `spark_plug` | 1156 | size [overall length] (0.079 for M14); electrodes down. |
| `steam_trap` | 3566 | size [pipe bore]; params {kind:"float" \| "thermodynamic" \| "inverted_bucket"}. Ports in, out. |
| `strainer` | 1708 | size [pipe OD]; params {kind:"y"\|"basket"}. Flanged; ports in, out. |
| `structure` | 468 | params {kind:"frame" (size w,h,d; bays:[nx,nz], levels, member, braces) \| "platform" (size w, rail height, d; rails, legs) \| "stairs" (size run, rise, width; dir) \| "ladder" (size … |
| `support` | 1730 | pipe support, pos = pipe centre, pipe along x; size [pipe OD]; params {kind:"shoe"\|"guide"\|"anchor"\|"u_bolt"\|"spring_hanger"\|"rod_hanger", height (pipe centre to the steel, m), … |
| `surge_arrester` | 3498 | outdoor metal-oxide surge arrester (line to earth), pos = ground; params {kv: 132 (network voltage: 13.8 … 230; height, number of ZnO blocks and grading ring follow it), poles: 1\|3, … |
| `surge_protector` | 3485 | low-voltage surge protective device (SPD) T1 + T2 on a DIN rail, front +z; params {phases: 3\|1, cutaway}. Ports L1, L2, L3, N, PE. |
| `switch` | 1256 | size [w,h,d]; params {kind:"isolator" (rotary handle) \| "breaker" (moulded-case circuit breaker) \| "knife" (open knife switch)}. Ports line (top), load (bottom). Switches in the … |
| `switchgear` | 1321 | a lineup of cubicles, front +z; size [total width, height, depth]; params {panels, kind:"mv" (withdrawable vacuum breakers) \| "lv" (ACB incomer + feeder modules), names:["Incomer", …], … |
| `synchronous_generator` | 3355 | large brushless synchronous generator (no engine), shaft along x, drive end −x, pos = floor; params {kva (5000), kv (13.8), poles: 4\|6\|8 (speed = 120 × hz / poles), hz: 60\|50, cutaway}. … |
| `tank` | 3628 | size [diameter, height]. boiler: size [diameter, length]; params {axis}. |
| `tee` | 1667 | butt-weld tee, run along x, branch up +y; size [run OD, branch OD (smaller = reducing tee)]; params {insulation}. Ports run1, run2, branch. |
| `thermowell` | 1809 | thermowell into a pipe or vessel (well points −y); size [insertion length, OD]; params {head:"gauge"\|"transmitter"\|"none", connection:"flanged"\|"threaded", max (°C)}. Port process. |
| `transformer` | 1523 | oil-immersed power transformer with radiators, conservator, Buchholz relay, bushings, tap changer, core and windings inside; size [w,h,d] of the tank; params {kva, kind:"dry" for … |
| `transmitter` | 1853 | pressure or DP transmitter; params {kind:"pressure"\|"dp" (with 3-valve manifold), stand:false (2" pipe stand)}. Ports process (pressure) or high, low (dp). |
| `tray_column` | 2170 | distillation tray column, quarter cut-away, size [diameter, tangent-to-tangent height]; params {trays (6), tray:"valve"\|"bubble_cap"\|"sieve"\|"fixed_valve", … |
| `turbine` | 764 | steam turbine. params {stages, length, diameter (exhaust end)}. Ports steam_in, exhaust, shaft (+x). For gas turbines use revolve, blade_row and array instead. |
| `ups` | 3046 | double-conversion UPS + battery cabinet, pos = floor; params {mode:"normal"\|"battery"\|"bypass", batteries: number of 12 V blocks (40)}. Ports line, load. |
| `valve` | 1068 | in-line valve; size [bore diameter m]; params {kind:"gate"\|"globe"\|"ball"\|"butterfly"\|"check"\|"control", operator:"handwheel"\|"lever"\|"gear"\|"actuator"\|"motor"\|"none" (default by … |
| `valve3` | 326 | three-way valve; size [body size]; params {ports:{in1:"-x",in2:"-y",out:"+x"}, portRefs:{in1:"29",...}, actuator:"+y", actuatorRef:"36"}. |
| `vav_box` | 2582 | variable-air-volume terminal box, size [round inlet diameter], pos = centre, air along +x; params {reheat:true\|false, cutaway:true\|false}. Flow cross, damper + actuator, controller, … |
| `voltage_transformer` | 3475 | cast-resin single-pole voltage transformer (VT / PT), pos = base; params {kv: 13.8 (3–36), secondary: 110, cutaway}. Ports hv, a, n, da, dn. |
| `vsd` | 3025 | variable-speed drive / frequency converter (VFD), cover off, size [width 0.33], pos = centre of the bottom; params {waves:true (small pictures of supply, DC and PWM voltage)}. Rectifier, … |
| `washer` | 932 |  |
| `wind_turbine` | 3388 | direct-drive wind turbine, wind from −x, pos = ground at the tower; params {kind:"turbine" (full height) \| "nacelle" (cut open), rotor_diameter (82), hub_height (85), rpm (17.3), poles … |
| `wiring_device` | 3515 | small electrical device of a building; params {kind:"socket" (gangs 1\|2) \| "switch" (gangs 1–4) \| "data" \| "floor_box" (open:true\|false) \| "smoke_detector" \| "call_point"}. Wall … |

## 6. Layer roles of Layout → GLB

### `L2G.ROLES`

| Role | Name in the list |
|---|---|
| `ignore` | — |
| `wall` | Walls |
| `glazing` | Glazing / curtain wall |
| `column` | Columns and concrete core (closed outlines) |
| `facade` | Façade details, slab edge (building outline only) |
| `solid` | Solid walls and columns (filled areas) |
| `door` | Doors (swing arcs) |
| `furniture` | Furniture |
| `duct_supply` | Supply air duct |
| `duct_return` | Return air duct |
| `duct_fresh` | Fresh air duct |
| `duct_exhaust` | Exhaust air duct |
| `duct_mixed` | Ducts, several systems (read from the tags) |
| `flex` | Flexible ducts |
| `damper` | Dampers (blocks) |
| `pipe_chws` | Chilled water supply pipe |
| `pipe_chwr` | Chilled water return pipe |
| `pipe_drain` | Condensate drain pipe |
| `pipe_other` | Other water pipe |
| `diffuser_supply` | Supply diffusers (blocks) |
| `diffuser_return` | Return / exhaust grilles (blocks) |
| `light` | Light fittings (blocks) |
| `light_linear` | Linear lights (lines) |
| `equipment` | Equipment: HVAC units, electrical boards (blocks) |
| `tray` | Cable trays, ladders, busbar trunking |
| `device` | Sockets, switches, detectors (blocks) |
| `cable` | Circuits: lighting and power (cable lines) |
| `cable_emergency` | Emergency lighting circuits |
| `sprinkler` | Sprinklers (blocks) |
| `tag` | Duct tags (text) |
| `room` | Room names (text) |

## 7. Functions

### src/layout.js (122)

| Name | Line | What it does |
|---|---|---|
| `L2G.unitScale` | 8 |  |
| `L2G.unitOf` | 9 | metres per drawing unit; flat.u = checked or chosen by the user |
| `L2G.detectUnits` | 12 | the header unit is often wrong (inches or mm in a file drawn in metres). Check it against the duct tags (the drawn width must equal the tag) and the … |
| `L2G.flatten` | 28 | 1. flatten: blocks expanded, everything as segments / inserts / texts in drawing units |
| `arc` | 33 |  |
| `poly` | 40 |  |
| `clean` | 50 |  |
| `walk` | 53 |  |
| `L2G.merge` | 105 | several drawings of the same floor (architecture, HVAC, lighting): one set, layers tagged by drawing, all in the first drawing's units |
| `has` | 155 |  |
| `L2G.guessRole` | 156 |  |
| `L2G.layerStats` | 209 |  |
| `L2G.suggestWalls` | 217 | layers that look like double-line walls (many parallel pairs 90–450 mm apart), for drawings whose layer names say nothing |
| `L2G.suggestDucts` | 233 | layers with nameless ducts: parallel lines whose distance equals a duct tag (900x400) written next to them |
| `sysOf` | 242 |  |
| `L2G.blockKind` | 244 | what a block is, from its name (works whatever layer it sits on); null = the name says nothing |
| `L2G.autoCrop` | 264 | the floor plate: the densest area of the drawing (drops title blocks, far-away details and stray points) |
| `L2G.refineCrop` | 282 | second look once the layers are known: the sheet often also holds details, a legend and a key plan. Keep the area around the main cluster of ducts / … |
| `maps` | 296 | dark pixels (lines) and flat mid-grey pixels (solid fill), as small maps |
| `align` | 302 | S = reference lines in metres (y up), mmpp = millimetres of paper per pixel (0 = unknown). Returns M: metres = [a, b, c, d, e, f] · (px, py, 1) |
| `blur` | 316 |  |
| `score` | 317 |  |
| `avg` | 320 |  |
| `solids` | 327 | solid grey areas → outlines in pixels (outer edges and holes) |
| `pass` | 329 |  |
| `simp` | 334 |  |
| `bb` | 337 | paper folds: a thin strip that touches the sheet edge, and every thin strip on the same line |
| `area` | 342 | box (in pixels) around the largest group of solids, so the key plan, the legend and the title block are left out |
| `square` | 348 | edges close to horizontal or vertical on the sheet are made exactly so; steps smaller than e disappear |
| `grp` | 350 |  |
| `flat` | 358 | a drawing made of the solid outlines, in the drawing unit of the reference (u metres) |
| `ref` | 359 | too few walls: grid and furniture alone can match one bay off, so the user lines it up by hand |
| `pairs` | 363 | 3. parallel-pair finder (double-line walls and ducts) |
| `tidy` | 399 | duct pairs → clean runs: no "ducts" in the gap between two ducts, centre lines understood, pieces of one duct joined |
| `other` | 403 |  |
| `len` | 406 |  |
| `bundles` | 423 | bundles of parallel lines drawn close together (a pipe with its insulation and centre line, a slot diffuser): one centre line + total width. gap = … |
| `cov` | 432 |  |
| `clusters` | 439 | groups of touching lines → box turned along its longest line |
| `outline` | 446 | outline of the building from its wall lines: cells within reach of walls, gaps up to ~6 m closed, holes filled |
| `dist` | 451 | distance to the nearest set cell (two-pass, near-Euclidean) |
| `flood` | 452 |  |
| `simp` | 459 |  |
| `L2G.smacna` | 474 |  |
| `L2G.build` | 478 |  |
| `inC` | 482 |  |
| `near` | 493 |  |
| `effRole` | 495 |  |
| `Mesh` | 504 | merged-mesh builder |
| `ring` | 529 |  |
| `add` | 557 |  |
| `keyP` | 577 |  |
| `ringsOf` | 593 |  |
| `inPoly` | 594 |  |
| `nest` | 595 |  |
| `outside` | 602 | legends and details next to the plan |
| `busy` | 606 |  |
| `clip` | 618 | clip a line to the convex floor plate (Cyrus–Beck) |
| `inside` | 620 |  |
| `lines` | 621 |  |
| `level` | 629 | a level text → metres above the floor: +3.28 = from the floor, -650 = below the slab above |
| `away` | 643 |  |
| `hit` | 684 |  |
| `ahuSize` | 691 | the unit and the duct above it must fit under the slab |
| `bb` | 701 | blocks: diffusers, lights, equipment, sprinklers |
| `findDoors` | 806 | doors: a swing arc on a door, wall or glazing layer gives the hinge, the width and the side it opens to |
| `fit` | 813 | the closed leaf lies in the line of a wall or a glass partition; the other end of the arc is the open leaf |
| `openWall` | 821 | the wall or glass is opened where the door stands, and closed again above it |
| `liftDoors` | 826 |  |
| `buildDoors` | 829 |  |
| `plantRooms` | 840 | plant rooms (AHU, chiller, boiler, transformer, boards): no suspended ceiling there, walls up to the slab |
| `put` | 844 |  |
| `has` | 854 |  |
| `lightField` | 858 | light on the floor and on the walls: every fitting is a downward lamp, E = flux/π · h²/(h² + r²)², walls give shadow. Fluxes are typical values per … |
| `free` | 863 |  |
| `blur` | 867 | reflected light: a wide blur of the direct light |
| `floorFinish` | 873 | the floor finish with the light on it, or the scanned plan with the light on it |
| `finishShell` | 881 | everything that waits for the doors, the plant rooms and the light |
| `long` | 884 |  |
| `tall` | 885 |  |
| `top` | 886 |  |
| `lineEquipment` | 902 | equipment drawn with plain lines (no block): touching lines on an equipment layer, named by the layer or the text inside |
| `lineTerminals` | 910 | slot diffusers and grilles drawn as long parallel lines (flow arrows around them are skipped) |
| `flexDrawn` | 915 | flexible ducts as drawn: from the duct to the diffuser |
| `sect` | 917 |  |
| `pipework` | 927 | water pipes as one connected network: 1–5 parallel lines = one pipe; elbows, tees, unit connections and risers close the gaps the drafting leaves |
| `isDr` | 932 |  |
| `dir` | 939 |  |
| `touch` | 942 |  |
| `inB` | 946 |  |
| `cost` | 958 |  |
| `piece` | 960 | straight piece between two points, in the system of p |
| `pass` | 961 |  |
| `tube` | 1003 | round tube through 3D points |
| `ball` | 1004 |  |
| `place` | 1023 | a block on the plan: centre, size along its own axes, angle (about y) |
| `terminal` | 1025 | ceiling terminals with their real faces: louvred square, round cones, slots, egg crate; face at the ceiling, box or neck above |
| `bar` | 1027 |  |
| `nearRun` | 1034 | nearest point of the duct runs of the given systems |
| `equipmentList` | 1036 | what each equipment block is, where it stands and which way it faces |
| `ductwork` | 1046 | ducts with fittings: radius elbows, reducers and branch take-offs between the drawn runs |
| `trim` | 1053 |  |
| `arrow` | 1054 | air leaves through this end |
| `joinAHU` | 1074 | riser from each air-handling unit on the floor to the nearest free end of its supply duct |
| `connectTerminals` | 1085 | flexible ducts from the diffuser necks to the nearest duct of the same air |
| `placeEquipment` | 1098 | real parts from the catalogue (P2G): AHU, FCU, VAV, chiller, dampers …; merged per material, fans keep turning |
| `face` | 1100 |  |
| `out` | 1116 |  |
| `wallAt` | 1137 | the wall face nearest to a point: where a board or a socket is fixed, and the direction it looks |
| `roofed` | 1139 | inside the building? (walls on at least three of the four sides) |
| `lightFitting` | 1141 | light fittings with frame, glowing face and driver; exit signs and high bays from the catalogue |
| `instance` | 1151 |  |
| `placeDevices` | 1153 | sockets, switches, data outlets, call points on the nearest wall; floor boxes in the floor; detectors on the ceiling |
| `cableTrays` | 1162 | cable trays: two parallel lines (or one closed strip) become a ladder with cables, joined at corners and tees, under the slab |
| `trayDrop` | 1172 | cables from the nearest tray down to a board |
| `placeFurniture` | 1174 | furniture: blocks by name, size and shape; loose closed outlines become tables and counters |
| `drum` | 1177 |  |
| `hit` | 1182 |  |
| `deep` | 1210 | pale greys and whites of a unit → steel blue; other colours a little deeper |
| `bake` | 1211 |  |
| `orient` | 1225 | orient duct runs: connect run ends that touch, start from the widest run of each network |
| `hull2` | 1250 |  |

### src/layout-ui.js (44)

| Name | Line | What it does |
|---|---|---|
| `lSt` | 6 |  |
| `lWorker` | 7 |  |
| `readDrawing` | 15 |  |
| `lUnits` | 25 |  |
| `lKeep` | 27 |  |
| `lMerge` | 28 |  |
| `lDrop3D` | 42 |  |
| `renderDrawings` | 43 |  |
| `renderLayers` | 60 | layers, one group for each thing they are; what is not used stays folded at the end |
| `layerRow` | 71 |  |
| `open` | 84 |  |
| `state` | 86 |  |
| `lTouch` | 88 |  |
| `lAsk` | 89 |  |
| `lSaveProject` | 94 |  |
| `lLeave` | 99 |  |
| `lClear` | 100 |  |
| `lRestore` | 101 |  |
| `b64` | 102 |  |
| `lToFile` | 103 |  |
| `lFromFile` | 104 |  |
| `lListProjects` | 105 |  |
| `planPaths` | 121 | plan view |
| `fitPlan` | 128 |  |
| `drawPlan` | 132 |  |
| `showCrop` | 146 |  |
| `initPlan` | 147 |  |
| `toW` | 149 |  |
| `init3D` | 161 | 3D view |
| `build3D` | 171 |  |
| `lSync` | 194 |  |
| `showTab` | 199 |  |
| `lGlb` | 200 |  |
| `lName` | 208 |  |
| `openLay` | 209 |  |
| `closeLay` | 210 |  |
| `lReadScan` | 216 |  |
| `lPlace` | 225 | place a scan on the drawings: scale and position are found by matching walls, columns and glazing with the dark lines of the picture |
| `lAlign` | 226 |  |
| `addScan` | 233 |  |
| `lPickSay` | 238 |  |
| `lPick` | 239 |  |
| `lFloorPic` | 244 |  |
| `addDrawings` | 249 |  |

### src/page.html (221)

| Name | Line | What it does |
|---|---|---|
| `clone` | 481 |  |
| `declutter` | 507 | keep labels readable: bigger parts first; a label that would overlap one already shown moves up or down one step, or waits until you zoom in |
| `paneTab` | 521 | panels: Drawing · AI reader · Parts · Look & flows · Motions |
| `aiWho` | 530 |  |
| `walkSet` | 539 |  |
| `free` | 548 |  |
| `walkStep` | 564 |  |
| `typing` | 581 |  |
| `fit` | 594 |  |
| `partBox` | 604 |  |
| `focusPart` | 605 |  |
| `focusStep` | 613 |  |
| `showSelBar` | 618 |  |
| `disposeBuilt` | 624 |  |
| `showKey` | 631 | "What am I seeing?" — a colour key for models that carry meta.key [[colour, text], …] |
| `syncTopics` | 640 | topic view: a model can list data.topics; the picker shows one topic and ghosts the rest |
| `viewData` | 647 |  |
| `partAlone` | 650 | (so the part still moves the way it moves in the whole model); every other part and flow is left out |
| `par` | 652 |  |
| `keepRoute` | 657 |  |
| `build` | 674 |  |
| `legendChecks` | 700 |  |
| `renderChecks` | 710 |  |
| `playClip` | 724 |  |
| `syncClips` | 726 | The exploded view plays on its own: the parts spread from their resting places, so the running and operating animations wait until it is switched off. |
| `applyWire` | 735 |  |
| `resetView` | 741 | Reset view: back to the whole model with nothing selected (stops Follow, leaves "This part alone" and "Show only") |
| `select` | 771 |  |
| `fmt` | 785 | parts table |
| `nums` | 786 |  |
| `markDirty` | 787 |  |
| `cell` | 788 |  |
| `inp` | 789 |  |
| `finishOptions` | 790 |  |
| `lookCell` | 791 |  |
| `liveBuild` | 805 |  |
| `styleOf` | 806 |  |
| `tidyStyle` | 807 |  |
| `flowsList` | 808 | [{kind:'gas'\|'water', i, obj}] |
| `renderLook` | 815 |  |
| `apply` | 868 |  |
| `motionsOf` | 887 |  |
| `renderMotions` | 892 |  |
| `apply` | 929 |  |
| `renderTable` | 952 |  |
| `renameId` | 982 |  |
| `setStatus` | 997 |  |
| `liftParts` | 999 |  |
| `isList` | 1002 |  |
| `normalize` | 1030 |  |
| `b64Blob` | 1071 | drawing input |
| `floorData` | 1074 |  |
| `loadFloor` | 1082 |  |
| `showExample` | 1086 |  |
| `loadScript` | 1099 |  |
| `canvasBlob` | 1102 |  |
| `renderPdfPage` | 1103 |  |
| `downscale` | 1110 |  |
| `parsePages` | 1116 |  |
| `renderStrip` | 1122 |  |
| `show` | 1135 |  |
| `turnBlob` | 1142 |  |
| `turnSheet` | 1147 |  |
| `leaveExample` | 1152 |  |
| `addPdfPages` | 1153 |  |
| `setBusy` | 1162 |  |
| `addFiles` | 1163 |  |
| `addFilesNow` | 1167 |  |
| `pastedFile` | 1202 |  |
| `addPasted` | 1203 |  |
| `use` | 1230 |  |
| `loadProv` | 1254 |  |
| `fillPick` | 1260 |  |
| `add` | 1262 |  |
| `saveProv` | 1271 |  |
| `readerUI` | 1279 |  |
| `sheetsLine` | 1292 |  |
| `legendPrompt` | 1297 |  |
| `gridBox` | 1318 | step 1 positions: boxes on a 0–1000 grid over each sheet |
| `legendItem` | 1319 |  |
| `sheetSizes` | 1327 |  |
| `viewKind` | 1329 |  |
| `legendWhere` | 1334 |  |
| `legendLines` | 1339 |  |
| `parseLegend` | 1340 |  |
| `notesBlock` | 1345 |  |
| `promptFor` | 1455 |  |
| `layoutPrompt` | 1494 |  |
| `unitSpace` | 1513 |  |
| `unitScope` | 1524 |  |
| `mergeDetail` | 1534 |  |
| `fixRef` | 1539 |  |
| `groundUnits` | 1564 |  |
| `detailChecks` | 1574 |  |
| `layoutChecks` | 1587 |  |
| `slim` | 1591 | conveyors, pipe racks and stacks may cross other units |
| `openChecks` | 1600 |  |
| `fixPrompt` | 1604 |  |
| `cleanAnswer` | 1613 |  |
| `salvageJSON` | 1618 |  |
| `fixClosers` | 1632 |  |
| `extractJSON` | 1645 |  |
| `repairJSON` | 1657 | small slips that smaller models make: "plain:true, unquoted keys, trailing commas, single-quoted strings, NaN |
| `smallJpeg` | 1666 |  |
| `nvError` | 1676 |  |
| `isAnth` | 1687 |  |
| `aiHeaders` | 1688 |  |
| `toAnth` | 1696 | OpenAI-style content parts -> Anthropic content blocks |
| `nvChat` | 1697 |  |
| `onAbort` | 1702 |  |
| `kick` | 1703 |  |
| `tile` | 1764 |  |
| `readWithNvidia` | 1771 |  |
| `progress` | 1775 |  |
| `ask` | 1776 |  |
| `refused` | 1777 |  |
| `showAnswer` | 1798 |  |
| `placeFromDrawing` | 1808 |  |
| `med` | 1823 |  |
| `shiftOf` | 1851 |  |
| `applyAnswer` | 1868 |  |
| `facingOf` | 1905 |  |
| `axisTypes` | 1906 |  |
| `scenePrompt` | 1907 |  |
| `engineerPrompt` | 1925 |  |
| `askText` | 1947 |  |
| `probePart` | 1957 | builds one part by itself at the origin: its real outline (after turning) and its ports |
| `arrangeScene` | 1967 |  |
| `norm` | 1991 | relations, from the plan and from the description (the plan wins when both name the same pair) |
| `addRel` | 1994 |  |
| `partner` | 1998 | a part the picture hides starts at the part it is attached to (left/right/up/down are then kept from that part) |
| `ov2` | 2001 | LEFT/RIGHT and UP/DOWN come from the picture; the relations only decide DEPTH (toward / away from the viewer) |
| `area` | 2002 |  |
| `ahead` | 2003 |  |
| `gapOf` | 2004 |  |
| `overlap` | 2007 |  |
| `endSpec` | 2044 |  |
| `dname` | 2054 |  |
| `runPicture` | 2076 |  |
| `applyPlan` | 2089 |  |
| `askReader` | 2096 |  |
| `showLegend` | 2104 |  |
| `runReading` | 2108 |  |
| `applyDetail` | 2160 | phases: overall layout, then detail one unit at a time; "Fix it" rounds |
| `fixUI` | 2171 |  |
| `runFix` | 2172 |  |
| `refreshUnits` | 2213 |  |
| `unitInfo` | 2221 |  |
| `modeUI` | 2222 |  |
| `crc32` | 2237 |  |
| `zip` | 2238 |  |
| `slug` | 2253 |  |
| `exportGLB` | 2254 |  |
| `glbSummary` | 2255 |  |
| `browserSave` | 2256 |  |
| `save` | 2260 |  |
| `arMode` | 2287 |  |
| `arSize` | 2288 |  |
| `arLabels` | 2289 |  |
| `b64u` | 2290 |  |
| `unb64u` | 2291 |  |
| `enc42` | 2294 |  |
| `dec42` | 2295 |  |
| `deflate` | 2296 |  |
| `inflate` | 2297 |  |
| `unsqueeze` | 2298 |  |
| `slim` | 2299 |  |
| `phoneLink` | 2300 | -> { url, segs: [[text, QR mode], ...] } |
| `drawQR` | 2309 |  |
| `makeUSDZ` | 2319 |  |
| `arGLBWrap` | 2330 | AR .glb (Android Scene Viewer / WebXR, or any viewer): table size, baked labels, two animations |
| `makeARGLB` | 2335 |  |
| `prepareGLB` | 2350 |  |
| `androidAR` | 2358 | in-page WebXR through &lt;model-viewer>: works with a file made on the phone (no upload) |
| `prepareAR` | 2371 |  |
| `arLink` | 2379 |  |
| `resetAR` | 2384 |  |
| `arPrepareButton` | 2385 |  |
| `fromHash` | 2422 |  |
| `dataURLBuf` | 2451 |  |
| `parseGLB` | 2452 |  |
| `loadAssets` | 2453 |  |
| `missingAssets` | 2457 |  |
| `aSt` | 2473 |  |
| `initAsm` | 2474 |  |
| `compById` | 2504 |  |
| `nextId` | 2505 |  |
| `compMatrix` | 2506 |  |
| `placeObj` | 2507 |  |
| `compData` | 2508 |  |
| `buildComp` | 2509 |  |
| `addComp` | 2519 |  |
| `renderList` | 2525 |  |
| `selectComp` | 2537 |  |
| `attachGizmo` | 2542 |  |
| `startDrag` | 2551 |  |
| `dragMove` | 2552 |  |
| `endDrag` | 2557 |  |
| `setMode` | 2562 |  |
| `snapUI` | 2563 |  |
| `renderSel` | 2564 |  |
| `compForm` | 2575 |  |
| `compPorts` | 2601 | connection points: named ports of each part (built in the component's own frame) + the component's six faces |
| `worldPort` | 2611 |  |
| `fillSel` | 2612 |  |
| `connLists` | 2613 |  |
| `portLists` | 2618 |  |
| `renderLinks` | 2619 |  |
| `drawLinks` | 2627 |  |
| `preview` | 2632 |  |
| `fitAll` | 2643 |  |
| `snapBtoA` | 2649 | snap B onto A: optional turn about the vertical so B's point faces A's, then move B's group so the points meet |
| `prefixRefs` | 2663 | merge components into one parts list (ids get the component prefix; references follow) |
| `spec` | 2665 |  |
| `asmToData` | 2670 |  |
| `end` | 2686 |  |
| `stripWs` | 2694 |  |
| `openAsm` | 2695 |  |
| `closeAsm` | 2708 |  |
| `openAE` | 2718 |  |
| `fromAE` | 2726 |  |

### src/ae.html (233)

| Name | Line | What it does |
|---|---|---|
| `clone` | 342 |  |
| `toast` | 348 |  |
| `emptyData` | 362 |  |
| `index` | 363 |  |
| `parentOf` | 369 |  |
| `kidsOf` | 370 |  |
| `subtree` | 371 |  |
| `ancestors` | 372 |  |
| `rootOf` | 373 |  |
| `topOnly` | 374 |  |
| `nameOf` | 375 |  |
| `routed` | 376 |  |
| `nk` | 381 | It only organises — it does not change how parts are built. Attached parts (params.parent) always show under the part they are attached to. |
| `treeOf` | 382 |  |
| `cleanTree` | 383 |  |
| `walk` | 385 |  |
| `tIndex` | 398 |  |
| `sibs` | 399 |  |
| `tDetach` | 400 |  |
| `tIsDesc` | 401 |  |
| `partsIn` | 402 |  |
| `nodeOfPart` | 403 |  |
| `newGid` | 404 |  |
| `tPath` | 405 |  |
| `autoTree` | 410 |  |
| `conn` | 414 |  |
| `vol` | 415 |  |
| `upChain` | 418 |  |
| `root` | 432 |  |
| `touch` | 435 | A big slab does not pull in everything standing on it: families more than 20× apart in footprint stay separate. |
| `famOf` | 436 |  |
| `famBox` | 458 | connectors: pipes by their ends (both ends in one family, or only one end in a family), arrows by where they are |
| `whose` | 459 |  |
| `put` | 460 |  |
| `assign` | 461 |  |
| `end` | 464 |  |
| `node` | 483 |  |
| `nameFam` | 485 |  |
| `shortName` | 497 |  |
| `sortFamilies` | 498 |  |
| `snap` | 508 | undo / redo: snapshots of the parts JSON (imported .glb assets are kept aside, they never change) |
| `pushUndo` | 509 |  |
| `restore` | 510 |  |
| `doUndo` | 511 |  |
| `doRedo` | 512 |  |
| `undoUI` | 513 |  |
| `save` | 515 |  |
| `edit` | 517 | every edit: snapshot, change, rebuild |
| `editTree` | 519 | tree-only edits (no rebuild needed) |
| `fitGrid` | 530 | grid of 1 m squares (10 m on big sites), a little bigger than the model |
| `halfTan` | 544 |  |
| `resize` | 545 |  |
| `curDist` | 552 | "distance": how far a perspective camera would be — kept the same when switching to flat views |
| `setProj` | 553 |  |
| `placeCam` | 561 |  |
| `flyTo` | 568 |  |
| `view` | 580 |  |
| `boxOf` | 581 |  |
| `frame` | 585 |  |
| `cubePick` | 606 |  |
| `renderCube` | 610 |  |
| `parseGLB` | 614 |  |
| `dataURLBuf` | 615 |  |
| `loadAssets` | 616 |  |
| `dispose` | 617 |  |
| `resolveId` | 619 |  |
| `rebuild` | 620 |  |
| `hiddenEff` | 638 | hide / show only (editor view only — not saved in the model) |
| `inIso` | 639 |  |
| `applyVis` | 640 |  |
| `setHidden` | 645 |  |
| `showAll` | 646 |  |
| `isolate` | 647 |  |
| `select` | 655 | ================= selection ================= |
| `selectNode` | 664 |  |
| `pickUp` | 666 | U: pick the family around what is picked (again: the next family up) |
| `syncHelpers` | 671 |  |
| `syncGizmo` | 678 |  |
| `setTool` | 686 |  |
| `snapUI` | 688 |  |
| `isIdentity` | 711 |  |
| `asmM` | 715 | A part's world matrix is (assembly matrix) × translate(pos) × rotate(rot°, XYZ). Attached parts keep their own world pos, so they move too. |
| `eul` | 719 |  |
| `localM` | 720 |  |
| `applyD` | 721 |  |
| `moveParts` | 734 |  |
| `setPlace` | 735 | typed position / turn: the part and everything attached to it move |
| `uniqueId` | 742 | ================= part operations ================= |
| `remove` | 743 |  |
| `duplicate` | 748 |  |
| `attach` | 768 | attach = physical: the part moves, explodes and animates with the part it is attached to |
| `free` | 775 |  |
| `groupSel` | 779 |  |
| `ungroup` | 789 |  |
| `renderTree` | 796 |  |
| `eyeBtn` | 799 |  |
| `isoBtn` | 800 |  |
| `dnd` | 801 |  |
| `caret` | 808 |  |
| `partRow` | 809 |  |
| `groupRow` | 827 |  |
| `addNode` | 839 |  |
| `moveNode` | 847 |  |
| `renameRow` | 856 |  |
| `finish` | 860 |  |
| `field` | 872 |  |
| `sec` | 873 |  |
| `xyz` | 874 |  |
| `sel_` | 879 |  |
| `txt` | 880 |  |
| `setP` | 881 |  |
| `FINISH_OPTS` | 882 |  |
| `crumbFor` | 883 |  |
| `renderProps` | 887 |  |
| `togetherSec` | 976 |  |
| `renderFamilyProps` | 986 |  |
| `renderMultiProps` | 1003 |  |
| `renderModelProps` | 1018 |  |
| `rayAt` | 1045 |  |
| `hitAt` | 1046 |  |
| `vis` | 1048 |  |
| `pickAt` | 1051 |  |
| `docLine` | 1078 |  |
| `defPart` | 1079 |  |
| `thumbOf` | 1082 |  |
| `renderThumb` | 1086 |  |
| `queueThumb` | 1100 |  |
| `pumpThumbs` | 1101 |  |
| `showTip` | 1105 |  |
| `hideTip` | 1106 |  |
| `esc` | 1107 |  |
| `buildPalette` | 1109 |  |
| `open` | 1116 |  |
| `openFly` | 1124 |  |
| `loadMy` | 1148 |  |
| `saveMy` | 1149 |  |
| `bakeAsm` | 1150 | parts placed by an assembly transform get plain world pos / rot |
| `saveToMy` | 1155 |  |
| `addMy` | 1173 |  |
| `openMyFly` | 1192 |  |
| `closeFly` | 1221 |  |
| `addPart` | 1232 |  |
| `s` | 1237 | land on the snap grid |
| `linkPick` | 1248 | A is the part that moves; B stays. Attach: A moves with B. Snap: A's point goes onto B's point (then attached). Pipe: a pipe from A's point to B's. |
| `portsOf` | 1254 |  |
| `bestPair` | 1255 |  |
| `openLink` | 1256 |  |
| `way` | 1265 |  |
| `rotM` | 1292 |  |
| `turnsOfP` | 1293 |  |
| `setTurnsP` | 1294 |  |
| `gcd` | 1295 |  |
| `AXL` | 1296 |  |
| `eulerDeg` | 1298 |  |
| `shaftPort` | 1299 |  |
| `driveForm` | 1300 |  |
| `portOf` | 1325 |  |
| `familyAdd` | 1326 |  |
| `doBelt` | 1327 |  |
| `doGears` | 1344 |  |
| `doShaft` | 1366 |  |
| `closeLink` | 1377 |  |
| `clearPorts` | 1378 |  |
| `showPorts` | 1379 |  |
| `pickPort` | 1388 |  |
| `doAttach` | 1392 |  |
| `doSnap` | 1393 |  |
| `doPipe` | 1409 |  |
| `canCut` | 1424 |  |
| `hasMesh` | 1429 |  |
| `piecesOf` | 1430 |  |
| `own` | 1432 |  |
| `splitKind` | 1439 |  |
| `split` | 1440 |  |
| `splitTemplate` | 1445 |  |
| `b64` | 1456 |  |
| `splitPieces` | 1457 |  |
| `nid` | 1466 |  |
| `cutFrame` | 1502 | the cut: axis and length in the part's own frame |
| `pathLen` | 1509 |  |
| `pathAt` | 1510 |  |
| `openCut` | 1511 |  |
| `closeCut` | 1530 |  |
| `clearCutPlane` | 1531 |  |
| `cutPreview` | 1532 |  |
| `doCut` | 1543 |  |
| `measPoint` | 1574 |  |
| `mDot` | 1581 |  |
| `measR` | 1582 |  |
| `clearMeasTemp` | 1583 |  |
| `measureClick` | 1584 |  |
| `placeMeasLabels` | 1595 |  |
| `clearMeasures` | 1599 |  |
| `measUI` | 1600 |  |
| `betweenSec` | 1602 |  |
| `tlSpeed` | 1618 |  |
| `keyMotions` | 1619 |  |
| `kindTxt` | 1620 |  |
| `motionsOf` | 1621 |  |
| `tlRows` | 1622 |  |
| `tlDur` | 1627 |  |
| `toggleTL` | 1628 |  |
| `tlUnbind` | 1634 |  |
| `tlBind` | 1635 |  |
| `tlSeek` | 1640 |  |
| `tlPlay` | 1641 |  |
| `tlX` | 1642 | % across the lane, with a little room at both ends |
| `tlT` | 1643 |  |
| `tlHead` | 1644 |  |
| `tlRender` | 1645 |  |
| `scrub` | 1664 |  |
| `motionAt` | 1695 |  |
| `keyEditor` | 1696 |  |
| `keyValAt` | 1702 | the same curve as the builder (smooth unless ease:"linear") |
| `tNow` | 1708 |  |
| `setKey` | 1709 |  |
| `addKey` | 1710 |  |
| `delKey` | 1715 |  |
| `keyHere` | 1716 |  |
| `addKeyMotion` | 1717 |  |
| `recordKey` | 1725 | the drag becomes a key instead of a move |
| `stopClip` | 1736 | ================= animation preview ================= |
| `applyShow` | 1747 |  |
| `setClean` | 1755 |  |
| `addExample` | 1772 |  |
| `tidy` | 1776 | light clean-up of a loaded parts JSON |
| `setData` | 1784 |  |
| `merge` | 1795 | add a model beside the current one; ids that clash get a suffix; it becomes one family |
| `act` | 1822 |  |
| `slug` | 1841 |  |
| `download` | 1842 |  |
| `exportGLB` | 1843 |  |
| `fromMain` | 1852 | from the main page: it saves the design under "p2g:toAE" and opens ae/#from=main&t=… |

### src/model.js (254)

| Name | Line | What it does |
|---|---|---|
| `P2G.motorFrame` | 13 |  |
| `P2G.fluid` | 78 |  |
| `P2G.topic` | 81 | (faint, no label, no explode); the topic's own explode vectors, see-through parts, tints, flows and colour key apply. |
| `P2G.build` | 93 |  |
| `num` | 96 |  |
| `mat` | 109 |  |
| `mesh` | 122 |  |
| `fluidMat` | 123 |  |
| `merge` | 133 | geometry helpers |
| `sweep` | 153 | sweep a circle along a polyline (parallel-transport frames) |
| `roundPath` | 188 | round the corners of a polyline with elbow arcs of radius rad |
| `cyl` | 207 |  |
| `box` | 212 |  |
| `dirVec` | 213 |  |
| `alignY` | 218 |  |
| `axisTo` | 389 | geometry built around +Y -> turn to axis ('x' \| 'y' \| 'z'), keeping the cut-away facing front/up |
| `bar` | 470 |  |
| `tube` | 471 |  |
| `rails` | 473 |  |
| `shellGeo` | 536 | ring / shell of revolution about Y: stations [[axial, rOut, rIn]], between angles phi0 .. phi0+phiLen (lathe angle: x = r sin, z = r cos) |
| `toX` | 547 | Y-axis geometry -> X axis (lathe x -> -y) |
| `shellX` | 549 | horizontal shell along X; half: 'all' \| 'upper' \| 'lower' |
| `cylX` | 555 |  |
| `boltFlanges` | 557 | bolts on every flange disc of a machine that has none yet (cylinders named '…flange' along x, y or z) |
| `flangeY` | 561 |  |
| `impeller` | 563 | closed impeller along Y, eye (inlet) towards -Y: shrouds, backward-curved vanes, hub |
| `vaneRing` | 574 | stationary vane ring (diffuser / guide vanes) about Y |
| `bladeGeo` | 578 | twisted blades about Y (like blade_row) |
| `rotorX` | 587 | a rotor that spins about the machine axis: wrapper (aligned to +x, moves in the exploded view) > spinning node (local Y) |
| `at` | 589 | positions on the rotor node: a point at axial x maps to local Y = x (alignY(+x) maps local Y -> world x) |
| `lab` | 590 |  |
| `piece` | 591 |  |
| `vec` | 598 |  |
| `end` | 633 |  |
| `nzz` | 670 |  |
| `blen` | 768 |  |
| `ped` | 782 |  |
| `lowerOnly` | 789 | after toX: y = -r cos(a) |
| `put` | 821 |  |
| `upDown` | 823 | 0 → 1 → 0 |
| `pFmt` | 824 |  |
| `cycleAnim` | 826 | open–close sequence for the "moving parts" animation: [{node, move:[dir, metres], rot:[axis, radians], shape(u)}], in the node's own frame |
| `isoPitch` | 840 |  |
| `threadGeo` | 842 | right-hand helical thread ridge around Y from y0 to y1 |
| `hexGeo` | 847 |  |
| `hexNutGeo` | 848 |  |
| `ringGeo` | 855 |  |
| `polyPath` | 857 | samples a closed or open polyline by arc length: {L, at(d) -> {p, t}} |
| `rideTracks` | 863 | objects that ride a path and move `shift` spacings in one animation cycle (seamless loop); closed paths wrap, open paths grow in and shrink out at … |
| `rideStart` | 881 | place a set of objects at their t = 0 positions on a path (so the still view shows them) |
| `turnTrack` | 885 |  |
| `runT` | 890 |  |
| `pul` | 956 | pulleys (turning about z) |
| `wpt` | 1007 |  |
| `loopAt` | 1022 |  |
| `wheel` | 1025 | pulleys / sprockets (turning about z) |
| `run` | 1080 |  |
| `yoke` | 1082 |  |
| `pose` | 1226 |  |
| `door` | 1333 |  |
| `boltRing` | 1364 | studs with hex nuts on a bolt circle: ring around `axis` ('x'\|'y'\|'z') at centre c, radius R; nuts on the +axis side (both: also on the -axis side) |
| `boltHeads` | 1375 | a row of hex bolt heads (for covers, lids, splice plates): points along a list, head axis = dir |
| `nozzle` | 1380 | flange with bolts on a nozzle: disc of radius rf on axis `dir` at point p |
| `flowDots` | 1389 | coloured dots that flow along a path; the colour changes in steps from cA to cB (seamless loop in the running animation) |
| `iBeam` | 1399 |  |
| `bushing` | 1401 | porcelain bushing with sheds along +y from 0 to h |
| `rotorGeo` | 1479 | oil-injected rotary screw compressor package (enclosure see-through); motor drives the airend along x |
| `rad` | 1481 |  |
| `flg` | 1601 |  |
| `npsTxt` | 1606 |  |
| `flangeG` | 1608 | one flange: joint face at x0, the body runs towards `side` (−1 = −x, +1 = +x) |
| `flangeBolts` | 1623 |  |
| `gasket` | 1624 |  |
| `ringX` | 1625 |  |
| `pipeStub` | 1626 |  |
| `insul` | 1627 |  |
| `endG` | 1659 |  |
| `beam` | 1734 |  |
| `shoe` | 1736 |  |
| `dialMat` | 1769 |  |
| `dialFace` | 1785 |  |
| `converter` | 1835 |  |
| `top` | 1844 |  |
| `axisHolder` | 1877 |  |
| `hole` | 1889 |  |
| `ext` | 1893 |  |
| `matD` | 1920 |  |
| `cutOf` | 1922 |  |
| `revCut` | 1924 | revolve a closed (r, y) profile about y; the cut removes the +x/+z quarter (or the +z half) and shows red section faces |
| `tube` | 1939 |  |
| `revX` | 1941 | same, revolved about x (the cut stays on the +z side) |
| `fluidRev` | 1942 | the two cut faces look opposite ways: double-sided, or one half of the liquid is missing |
| `keyAnim` | 1944 | sampled keyframes: list of {node, y:(u)=>dy, sy:(u)=>scale y, s:(u)=>uniform scale, rz:(u)=>angle about z} |
| `ramp` | 1957 | piecewise-linear [[u, v], ...] with smooth steps |
| `fillMat` | 2048 |  |
| `fillBox` | 2064 |  |
| `bladePack` | 2066 | blade (chevron) drift eliminator pack, blades run along x, rows across z; at height y |
| `panel` | 2086 |  |
| `louvres` | 2087 |  |
| `sideWall` | 2090 | axis 'x' → wall at x = sg*W/2 (normal x); half: true → only z&lt;0 half |
| `pos` | 2092 |  |
| `fillQ` | 2110 |  |
| `head` | 2178 |  |
| `plan` | 2182 |  |
| `clip` | 2183 |  |
| `slab` | 2184 |  |
| `inKept` | 2185 |  |
| `LINC` | 2238 | colours are plain sRGB; every page sets THREE.ColorManagement.legacyMode = false, so they show as written |
| `clampN` | 2241 |  |
| `kit` | 2243 | building kit: everything is drawn at a nominal size in S and scaled by k; labels and ports are given in nominal metres too |
| `openWheel` | 2256 | semi-open centrifugal wheel about x, eye towards −x, back disc at x = 0: curved hub + twisted blades |
| `orbitAnim` | 2263 | sampled position track from a function u → v3 offset |
| `tubeAlong` | 2264 |  |
| `revXT` | 2266 | revX whose quarter cut opens the TOP-front quarter (easier to look into); z offset allowed |
| `levelFill` | 2268 | liquid lying in a horizontal shell along x, up to height h above the axis; half = keep only z &lt; 0 (flush with the cut face) |
| `tubeBundle` | 2277 | bundle of straight tubes along x, inside radius R (optionally only where keep(y, z)) |
| `framePanel` | 2279 | rectangular wall panel normal to x with a rectangular hole (hy, hz = hole centre; hh × hw) |
| `holePanel` | 2283 | panel normal to x with a round hole |
| `bladeSet` | 2285 | multi-blade damper in the y–z plane (flow along x); returns the blade nodes; opposed = neighbours turn against each other |
| `finCoil` | 2288 | plate-fin coil block: air along x, tubes along z; returns a group centred at the origin. rows deep, height h, width w |
| `canvasMat` | 2301 |  |
| `wheelMat` | 2302 |  |
| `springIso` | 2304 | spring isolator, small electric motor, control box |
| `motorX` | 2305 |  |
| `ctrlBox` | 2306 |  |
| `ctrlValve` | 2308 | valve actuator on a small pipe (control valve) |
| `bar` | 2319 |  |
| `casing` | 2321 | double-skin casing of one section between x0 and x1; y0 = bottom of the deck, hh = its height |
| `deck` | 2332 | names in airflow order; xs = x where the air enters |
| `through` | 2340 |  |
| `osc` | 2349 |  |
| `collar` | 2409 |  |
| `loftDuct` | 2427 | station {c, u (height direction), v (width direction), a (half height), b (half width), r (0 = rectangular … 1 = round)} |
| `winCut` | 2436 | the window: ring angle t where the surface faces +z (v = +z → t ≈ 0): keep the lower and upper lips |
| `stX` | 2437 |  |
| `ductEnd` | 2438 | flange at the origin, normal x |
| `airPath` | 2443 |  |
| `AIRCOL` | 2444 |  |
| `dirAt` | 2452 |  |
| `end` | 2476 |  |
| `scrollFan` | 2599 | fan coil unit: horizontal (ceiling concealed, air +x) or 4-way cassette. size [length / panel side] |
| `involuteWall` | 2633 | involute ribbon (plan view) as an extruded wall from y0 to y0 + h |
| `behind` | 2634 | liquid / gas fills sit a hair behind the metal cut faces |
| `dome` | 2639 |  |
| `ring` | 2671 | crankcase: open front plane at zP[0], motor barrel behind |
| `keep2` | 2755 | tubes: 2nd pass (reversal → front box), 3rd pass (front box → rear smoke box) |
| `nz` | 2768 | mountings: steam outlet / flow, safety valves, gauge glass, feed, blowdown, panel, skid |
| `barrel` | 2802 | horizontal shell-and-tube barrel along x with a cut window in the middle; returns nothing, adds tubes, tube sheets, water boxes |
| `wdots` | 2808 | two-pass water: in low at `side`, back high — drawn just in front of the cut |
| `twinScrew` | 2811 | casing: figure-of-eight, upper half and back kept, front cut |
| `cas` | 2812 |  |
| `shell2` | 2829 |  |
| `cog` | 2848 |  |
| `glow` | 2887 |  |
| `digits` | 2892 | seven-segment figures, height h, centred, facing +z |
| `mover` | 2894 | sampled motion: pos(u) → offset [x,y,z] in the parent frame, rot(u) → angle about axis; scale(u) |
| `turbo` | 2945 | V: exhaust manifold, after-cooler, turbochargers |
| `cabinet` | 2986 | sheet-steel box standing on y0, front open, door hinged on the left |
| `dinRail` | 2990 |  |
| `wire` | 2991 |  |
| `trunking` | 2992 |  |
| `trip` | 2993 |  |
| `igbt` | 3015 | power-semiconductor module on a heatsink, capacitor can, inductor: shared by drives, UPS and solar inverters |
| `capCan` | 3016 |  |
| `choke` | 3017 |  |
| `heatsink` | 3018 |  |
| `pcb` | 3019 |  |
| `boxFan` | 3020 |  |
| `scope` | 3022 | small scope picture of a voltage: kind 'ac' \| 'rect' \| 'dc' \| 'pwm' |
| `vrla` | 3039 | VRLA battery: 2 V per cell, so 12 V = 6 cells; one long side open |
| `sec` | 3048 |  |
| `hvOf` | 3083 |  |
| `postIns` | 3085 | alternating-shed post insulator from y = 0 to h, metal fittings at both ends |
| `hvStand` | 3089 | lattice-free tubular/channel support, top at y = h |
| `opn` | 3093 |  |
| `move` | 3094 |  |
| `col` | 3099 |  |
| `term` | 3101 |  |
| `strands` | 3138 | power and control cables, stripped back step by step so every layer shows |
| `conductor` | 3140 | stranded round conductor, outer radius r, along x from a to b, centre (y, z) |
| `wiresOn` | 3142 |  |
| `glandSimple` | 3168 | junction box: sheet-steel / plastic IP66, or flameproof Ex d with a threaded cover |
| `ribbon` | 3182 |  |
| `bar` | 3185 |  |
| `rails` | 3186 |  |
| `pvCells` | 3209 |  |
| `seg01` | 3245 |  |
| `hollowIns` | 3247 | hollow insulator with alternating sheds along y from 0 to h, outer radius r0 (bottom) → r1 (top) |
| `ribFlange` | 3248 |  |
| `interrupter` | 3253 |  |
| `arcOn` | 3266 | arc from the pin tip to the moving arcing contact, then gas blast |
| `springCoil` | 3271 | outdoor SF6 circuit breaker: live tank (interrupter on top of the insulator) or dead tank (interrupter in an earthed tank) |
| `CBO` | 3272 |  |
| `springDrive` | 3274 | spring drive behind an open door: closing spring, opening spring, charging motor, coils; inner box w × h × d, centre given |
| `shellX` | 3303 | cylindrical shell along x with round openings {x, th (0 = up, towards +z), r}; half = only the z &lt; 0 half with red cut faces |
| `smoothN` | 3309 |  |
| `fluidXh` | 3310 |  |
| `flY` | 3320 | flange pair with barrier insulator; gas-tight = dark, gas-permeable = white |
| `cond` | 3321 |  |
| `es` | 3335 | earthing switches: pins that slide from the earthed wall to the conductor |
| `wtBlade` | 3387 | blade from root (y = 0) to tip (y = L): round root → airfoil, chord along z (rotor plane), twist towards the wind |
| `chute` | 3413 | arc chute: n steel plates with a V slot, stacked along dir 'y' or along x; returns a merged mesh |
| `LVO` | 3414 |  |
| `face` | 3517 |  |
| `neck` | 3609 |  |
| `warn` | 3656 |  |
| `pid` | 3657 |  |
| `asmOf` | 3665 |  |
| `buildPart` | 3686 |  |
| `routed` | 3700 |  |
| `toW` | 3712 |  |
| `axisName` | 3715 | ports: named connection points on every part |
| `facePorts` | 3716 |  |
| `portsOf` | 3722 |  |
| `centreOf` | 3736 |  |
| `resolveEnd` | 3737 |  |
| `route` | 3747 |  |
| `isWaiting` | 3763 |  |
| `depsOf` | 3764 |  |
| `inRotor` | 3870 |  |
| `own` | 3891 |  |
| `keyList` | 3914 | times in seconds; smooth between keys (ease:"linear" for constant speed); all play in the "Operation" animation (length = last key, or style.cycle) |
| `smooth` | 3915 |  |
| `keyVal` | 3916 |  |
| `keyPose` | 3922 |  |
| `glbInto` | 3960 | imported-model animations: mode per clip run \| moving \| explode (stretched to that animation's length) \| own (kept as its own animation) \| off |
| `lerpHex` | 3987 |  |
| `fluidGeo` | 3990 |  |
| `along` | 4001 | o: { geo, bands:[{u0,u1,mat}], loops, phase, scaleFn(u), wobble:{amp,freq}, orient } |
| `tan` | 4006 |  |
| `uAt` | 4014 |  |
| `makeBands` | 4053 | colour bands along a route: before u0 colour in, from u0 to u1 a gradient in nb steps, after u1 colour out |
| `motionList` | 4065 |  |
| `buildMotion` | 4073 |  |
| `piv` | 4081 |  |
| `turnsOf` | 4087 |  |
| `rotAbout` | 4097 |  |
| `spin` | 4144 |  |
| `P2G.arClip` | 4303 | 'run': flows, fans and valves merged into one 12 s loop. |
| `P2G.addTags` | 4339 | turned to face outward from the model. mode 'full' = "21 · Inlet header", 'num' = "21" plus a legend board beside the model. |
| `srgb` | 4345 |  |
| `texCanvas` | 4347 |  |
| `plate` | 4359 |  |
| `tagMesh` | 4390 |  |
| `boxAt` | 4403 |  |
| `P2G.tagTracks` | 4440 | Position (and show/hide) tracks that carry each baked tag along with its part in `clip`, sampled from the clip itself. |
| `P2G.arWrap` | 4460 | Wrap the model for AR: sitting on the floor (y = 0), centred, scaled so its longest side is `size` metres (0 = real size). |
| `P2G.isTemplate` | 4494 | a conveyor with params.from / params.to is the plant-scale gallery template; without them it is the detailed belt conveyor (B.conveyor) |
| `P2G.expand` | 4495 |  |
| `num` | 4498 |  |
| `W` | 4503 | local -> world (turn about +y, then move) |
| `D` | 4504 | directions |
| `sub` | 4507 |  |
| `route` | 4518 |  |

## 8. Files

### All files except AR models

| File | What it is |
|---|---|
| `.gitignore` |  |
| `.nojekyll` |  |
| `HANDOVER.md` | Patent2GLB — handover (8 Dec 2026) |
| `MAP.md` |  |
| `README.md` | Turn a 2D engineering or patent drawing (PNG, JPG or a PDF page) into an animated 3D model you can orbit in the browser and download as **.glb**. |
| `ROADMAP.md` | Patent2GLB roadmap |
| `ae/index.html` | Assembly editor, **built**: do not edit |
| `capstone/README.md` | Plant Q roadmap capstone (Day 5, Section 7.6) |
| `capstone/config.js` | Plant Q roadmap capstone settings. Edit these values; no other file needs to change. |
| `capstone/data.js` | Plant Q measure cards and calculations, shared by the team page and the trainer page. |
| `capstone/index.html` |  |
| `capstone/trainer.html` |  |
| `course/index.html` | course page for trainees |
| `examples/compressed-air.json` | Compressed air system with leaks |
| `examples/dri-plant.json` | Direct reduction (DRI) plant — MIDREX-type gas loop and shaft furnace |
| `examples/eaf-detailed.json` | Electric arc furnace (EAF) — detailed: DRI-fed heat |
| `examples/eaf-heat-recovery.json` | EAF off-gas heat recovery (steam) and hot DRI charging |
| `examples/eaf-operating-cycle.json` | Electric arc furnace (EAF) — tap-to-tap operating cycle |
| `examples/gas-turbine-generic.json` | Gas turbine — generic single-shaft (illustration) |
| `examples/ladle-caster.json` | After the EAF: twin ladle furnace, vacuum degasser and billet caster |
| `examples/ladle-preheater.json` | Ladle preheater with recuperator (vertical) |
| `examples/office-floor-electrical.dxf` |  |
| `examples/office-floor-hvac.dxf` |  |
| `examples/office-floor.glb` |  |
| `examples/parts-library.json` | Parts library — mechanical and electrical components |
| `examples/plant-q-site.json` | Plant Q site overview with energy meters |
| `examples/plant-substation.json` | Plant electrical system: grid, 33 kV switchboard, SVC and variable-speed drives |
| `examples/power-chain.json` | Power chain: from the 132 kV line to the motor |
| `examples/prompt-example.json` | Air preheater (made-up example) |
| `examples/pump-jack.json` | Oil well pump jack (beam pumping unit) |
| `examples/pumps-motors.json` | Pumps, motors and a steam turbine (step 3) |
| `examples/us4040477-heat-recovery.json` | Heat recovery apparatus — US 4,040,477 |
| `index.html` | main page, **built**: do not edit |
| `package.json` |  |
| `src/ae.html` | Assembly editor page |
| `src/example.json` | first example (economizer) |
| `src/img/fig2.jpg` |  |
| `src/img/hr-sheets.jpg` |  |
| `src/img/photo.jpg` |  |
| `src/img/sheet.jpg` |  |
| `src/layout-ui.js` | Layout → GLB: panel, plan view, projects, scans |
| `src/layout.js` | Layout → GLB: reads drawings and builds the floor |
| `src/model.js` | all part types and the builder `P2G.build` |
| `src/page.html` | main page: CSS, HTML, viewer, parts table, AI reader, export, AR |
| `tools/build.py` | builds both pages, palette defaults (`OVR`, `PRE`), then this map |
| `tools/export_glb.js` | FileReader:class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend&&this.onloadend()})}readAsDataURL(b){b.arrayBuffer().then … |
| `tools/gen_air.py` | Generator for examples/compressed-air.json — a compressed air system with leaks (supply side, header, users). |
| `tools/gen_caster.py` | Generator for examples/ladle-caster.json: after tapping, a twin ladle furnace, a twin-tank vacuum degasser and a |
| `tools/gen_common.py` | Small helpers shared by the steel-course generators (ladle preheater, compressed air, EAF heat recovery, site overview). |
| `tools/gen_dri.py` | Generator for examples/dri-plant.json — a generic MIDREX-type gas-based direct reduction (DR) module. |
| `tools/gen_eaf.py` | def part(id,type,label,ref='',size=None,pos=(0,0,0),params=None,finish=None,explode=None,rot=None,**kw): |
| `tools/gen_eaf_detail.py` | def part(id,type,label,ref='',size=None,pos=(0,0,0),params=None,finish=None,explode=None,rot=None,**kw): |
| `tools/gen_ladle.py` | Generator for examples/ladle-preheater.json — vertical ladle preheater with a recuperator. |
| `tools/gen_library.py` | Parts library example (#ex=lib): one of each new component type at its real size. |
| `tools/gen_office_dxf.py` | A made-up office floor with its own small substation, drawn the way a CAD office does it: two DXF files with the same origin. |
| `tools/gen_site.py` | Generator for examples/plant-q-site.json — Plant Q site overview with energy meters (teaching layout, not the real plot plan). |
| `tools/gen_substation.py` | Generator for examples/plant-substation.json: plant electrical system of an EAF steel plant, drawn as a single-line |
| `tools/gen_whr.py` | Generator for examples/eaf-heat-recovery.json — EAF off-gas heat recovery (evaporative cooling + waste heat boiler + steam |
| `tools/layout_glb.js` | Node check for Layout → GLB: node tools/layout_glb.js drawing.dwg out.glb [settings.json] |
| `tools/make_ar.py` | Make the short-link AR pages: ar/&lt;id>/index.html + model.glb (Android, 3D view) + explode.usdz / run.usdz (iPhone), |
| `tools/make_direct.py` | Direct model pages for QR codes: m/&lt;id>/ opens straight on the model, full screen, already running. |
| `tools/make_map.py` | Writes MAP.md: every file, screen element, function and part type of this repository, with line numbers. |
| `tools/tests/README.md` | Browser tests (Playwright, Python) — reference scripts |
| `tools/tests/ar_usdz.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'; N186='/home/claude/work/t186/node_modules/three/' |
| `tools/tests/baked_tags.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/' |
| `tools/tests/catalogue/README.md` | Part-catalogue tests (HVAC set, 15 Dec 2026) |
| `tools/tests/catalogue/ae.py` | NM='/home/claude/nm/node_modules/three/' |
| `tools/tests/catalogue/electrical2_check.js` | checks the counts and speeds that must follow the parameters (run: node electrical2_check.js &lt;path to three.cjs>) |
| `tools/tests/catalogue/genset_check.js` | every rod stays on its crank pin, pistons reach the top when the cylinder fires, order = published firing order |
| `tools/tests/catalogue/node_t.js` | for(const [n,p] of V){const t0=Date.now();const r=P2G.build(THREE,{parts:[Object.assign({id:'x'},p)],flows:{}});let … |
| `tools/tests/catalogue/p.json` |  |
| `tools/tests/catalogue/sheet.py` | jobs=json.load(open(sys.argv[1]));out=sys.argv[2];w,h,c=map(int,sys.argv[3:6]) |
| `tools/tests/catalogue/sheetd.py` | jobs=json.load(open(sys.argv[1]));out=sys.argv[2];w,h,c=map(int,sys.argv[3:6]) |
| `tools/tests/catalogue/t16.py` | with sync_playwright() as p: |
| `tools/tests/catalogue/t18.py` | main page: aliases -> types, build, clips; GLB export; old examples; editor save/undo; phone width |
| `tools/tests/catalogue/t19.py` | with sync_playwright() as p: |
| `tools/tests/catalogue/t22.py` | electrical set: palette, aliases from loose names, GLB export, phone |
| `tools/tests/catalogue/variants.py` | def a(n,t,size,**q): V.append([n,{'type':t,'size':size,'params':q}]) |
| `tools/tests/catalogue/view.html` |  |
| `tools/tests/catalogue/viewd.html` |  |
| `tools/tests/evalrun.py` | One scored real read. env: TWO, THINK, FIX, TILES (0/1), NOTES file, OUT name. Prints JSON scores (with placement on and off).""" |
| `tools/tests/glb_shot.py` | async def main(): |
| `tools/tests/glb_view.html` |  |
| `tools/tests/layout/README.md` | Layout → GLB tests (16 Dec 2026) |
| `tools/tests/layout/electrical_floor.py` | u=r.request.url |
| `tools/tests/layout/gen.py` | typical HVAC floor, drawn the way a CAD drafter does it. python3 gen.py out.dxf scale insunits [style] |
| `tools/tests/layout/lay.py` | u=r.request.url |
| `tools/tests/layout/lay3.py` | close looks at the 3D result |
| `tools/tests/layout/lay4.py` | with sync_playwright() as p: |
| `tools/tests/layout/perf.js` | for(const f of ['model','layout'])new … |
| `tools/tests/layout/serve.py` | class H(http.server.SimpleHTTPRequestHandler): |
| `tools/tests/layout/t21_projects.py` | W=lambda pg,s:pg.wait_for_function("s=>document.querySelector('#lStatus').textContent.includes(s)",arg=s,timeout=120000) |
| `tools/tests/layout_ui.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/' |
| `tools/tests/live_pages.py` | async def main(): |
| `tools/tests/main_shots.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/' |
| `tools/tests/main_ui.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/' |
| `tools/tests/part_shots.py` | Screenshots of single parts from an example JSON at given animation moments, combined into contact sheets. |
| `tools/tests/part_view.html` |  |
| `tools/tests/reader_mock.py` | Drive the real page against a fake NVIDIA endpoint (routed in Playwright) to test the |
| `tools/tests/real_read.py` | Run the real page with the real NVIDIA proxy (forwarded through Python, since the browser here |
| `tools/tests/smoke.py` | NM='/home/claude/patent2glb/node_modules/' |
| `tools/tests/ui_shots.py` | NM='/home/claude/patent2glb/node_modules/' |
| `tools/tests/walk.py` | NM='/home/claude/patent2glb/node_modules/' |
| `tools/usdz_shrink.py` | Shrink a three.js USDZ: geometry files .usda -> binary .usdc; model.usda stays text (the phone page edits its ARsize scale).""" |
| `tools/validate.js` | v.validateBytes(buf).then(r=>{const i=r.issues;console.log('errors',i.numErrors,'warnings',i.numWarnings,'infos',i.numInfos,'hints',i.numHints); |

### AR models (`tools/make_ar.py`): each folder has the phone page, `model.glb` and `.usdz` files

| Folder | Address |
|---|---|
| `ar/ca/` | https://khalecl.github.io/patent2glb/ar/ca/ |
| `ar/ca/demand/` | https://khalecl.github.io/patent2glb/ar/ca/demand/ |
| `ar/ca/leaks/` | https://khalecl.github.io/patent2glb/ar/ca/leaks/ |
| `ar/ca/supply/` | https://khalecl.github.io/patent2glb/ar/ca/supply/ |
| `ar/dri/` | https://khalecl.github.io/patent2glb/ar/dri/ |
| `ar/eaf/` | https://khalecl.github.io/patent2glb/ar/eaf/ |
| `ar/eafd/` | https://khalecl.github.io/patent2glb/ar/eafd/ |
| `ar/eafd/dri/` | https://khalecl.github.io/patent2glb/ar/eafd/dri/ |
| `ar/eafd/energy/` | https://khalecl.github.io/patent2glb/ar/eafd/energy/ |
| `ar/eafd/offgas/` | https://khalecl.github.io/patent2glb/ar/eafd/offgas/ |
| `ar/eafd/power/` | https://khalecl.github.io/patent2glb/ar/eafd/power/ |
| `ar/eafd/slag/` | https://khalecl.github.io/patent2glb/ar/eafd/slag/ |
| `ar/eafd/water/` | https://khalecl.github.io/patent2glb/ar/eafd/water/ |
| `ar/eco/` | https://khalecl.github.io/patent2glb/ar/eco/ |
| `ar/lfc/` | https://khalecl.github.io/patent2glb/ar/lfc/ |
| `ar/lfc/billets/` | https://khalecl.github.io/patent2glb/ar/lfc/billets/ |
| `ar/lfc/lf/` | https://khalecl.github.io/patent2glb/ar/lfc/lf/ |
| `ar/lfc/vtd/` | https://khalecl.github.io/patent2glb/ar/lfc/vtd/ |
| `ar/lp/` | https://khalecl.github.io/patent2glb/ar/lp/ |
| `ar/lp/ladle/` | https://khalecl.github.io/patent2glb/ar/lp/ladle/ |
| `ar/lp/recup/` | https://khalecl.github.io/patent2glb/ar/lp/recup/ |
| `ar/site/` | https://khalecl.github.io/patent2glb/ar/site/ |
| `ar/site/elec/` | https://khalecl.github.io/patent2glb/ar/site/elec/ |
| `ar/site/gas/` | https://khalecl.github.io/patent2glb/ar/site/gas/ |
| `ar/site/meters/` | https://khalecl.github.io/patent2glb/ar/site/meters/ |
| `ar/sub/` | https://khalecl.github.io/patent2glb/ar/sub/ |
| `ar/sub/bus/` | https://khalecl.github.io/patent2glb/ar/sub/bus/ |
| `ar/sub/grid/` | https://khalecl.github.io/patent2glb/ar/sub/grid/ |
| `ar/sub/pq/` | https://khalecl.github.io/patent2glb/ar/sub/pq/ |
| `ar/sub/vfd/` | https://khalecl.github.io/patent2glb/ar/sub/vfd/ |
| `ar/whr/` | https://khalecl.github.io/patent2glb/ar/whr/ |
| `ar/whr/hotdri/` | https://khalecl.github.io/patent2glb/ar/whr/hotdri/ |
| `ar/whr/steam/` | https://khalecl.github.io/patent2glb/ar/whr/steam/ |
| `ar/whr/users/` | https://khalecl.github.io/patent2glb/ar/whr/users/ |
