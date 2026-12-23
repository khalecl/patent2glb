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
| `#exSel` | 169 | select | Example |
| `#bExample` | 169 | button | Open |
| `#bNew` | 169 | button | New empty |
| `#bLay` | 171 | button | Layout → GLB |
| `#bAsm` | 172 | button | Assembly editor |
| `#bAR` | 173 | button | AR on phone |
| `#bGlb` | 174 | button | Download .glb |
| `#app` | 177 | div |  |
| `#bHide` | 184 | button | Hide the panel |
| `#panel` | 186 | aside |  |
| `#drop` | 192 | div | Drop a drawing here |
| `#srcImg` | 193 | img |  |
| `#exThumbs` | 195 | div |  |
| `#photoImg` | 196 | img |  |
| `#fig2Img` | 197 | img |  |
| `#strip` | 199 | div | Loaded drawing sheets |
| `#fDraw` | 200 | input | Add drawings — several images and/or PDFs (they are added to the list) |
| `#pgWrap` | 201 | div |  |
| `#pdfPages` | 201 | input | all, or e.g. 1-5, 7 |
| `#bPages` | 201 | button | Use these pages |
| `#bPaste` | 202 | button | Paste copied picture |
| `#drawCount` | 202 | span |  |
| `#bClear` | 202 | button | Clear drawings |
| `#fPhoto` | 203 | input | Optional photo of the real unit |
| `#aiWho` | 209 | p |  |
| `#rdMode` | 210 | select | What to read |
| `#modeNote` | 216 | p |  |
| `#unitBox` | 217 | div |  |
| `#unitSel` | 218 | select | Unit to detail (any part of the current model — also examples and imported .glb) |
| `#unitGhost` | 219 | input | Turn the unit's block into a faint outline |
| `#unitInfo` | 220 | p |  |
| `#notes` | 222 | textarea | e.g. the patent description: “a coil 11 between an inlet header 21 and an exit header 22 … |
| `#hints` | 223 | textarea | e.g. exhaust and fresh air sections side by side; heat pipes at 45°; unit about 3 m long |
| `#reader` | 224 | select | Reader |
| `#nvBox` | 225 | div |  |
| `#nvProv` | 226 | select | Provider |
| `#nvNote` | 227 | p |  |
| `#nvBase` | 228 | input | Base URL |
| `#nvKey` | 229 | input | API key (kept only in this browser) |
| `#nvPick` | 230 | select | Choose a model |
| `#nvModel` | 231 | input | Model name (filled by the list; you can also type one) |
| `#nvModel2` | 232 | input | e.g. a strong text model from the same provider |
| `#bNvModels` | 233 | button | List models |
| `#bNvTest` | 233 | button | Test connection |
| `#bRead` | 236 | button | Read drawing with Claude |
| `#bFix` | 236 | button | Fix it |
| `#bStop` | 236 | button | Stop |
| `#autoFix` | 237 | input | After reading, run one “Fix it” round automatically when there are checks |
| `#aiStatus` | 238 | div |  |
| `#legWrap` | 239 | details |  |
| `#legText` | 239 | textarea |  |
| `#legFlow` | 239 | textarea | What flows where |
| `#bLegRun` | 239 | button | Make parts list from this legend |
| `#ansWrap` | 240 | details |  |
| `#ansInfo` | 240 | p |  |
| `#ansText` | 240 | textarea |  |
| `#bUseAns` | 240 | button | Use this answer |
| `#pNote` | 246 | div | Built-in reading of US 3,910,236 — no AI call. Edit any cell, then Build 3D. |
| `#fJson` | 247 | input | Open parts JSON |
| `#bAdd` | 247 | button | Add part |
| `#bBuild` | 247 | button | Build 3D |
| `#checks` | 249 | div |  |
| `#tbl` | 250 | table |  |
| `#flows` | 251 | textarea |  |
| `#raw` | 252 | textarea |  |
| `#bRaw` | 252 | button | Apply JSON |
| `#bCopy` | 252 | button | Copy JSON |
| `#lookTitle` | 277 | h2 | Look &amp; flows |
| `#sXray` | 280 | input | X-ray: see-through casings, ducts, pipes |
| `#sExplodeV` | 281 | span | Exploded view distance |
| `#sExplode` | 281 | input |  |
| `#sSpeed` | 282 | select | Flow speed |
| `#sReset` | 283 | button | Reset look to defaults |
| `#sFinishes` | 285 | div |  |
| `#sFlows` | 286 | div |  |
| `#sMotions` | 292 | div |  |
| `#mAddPart` | 292 | select | Part to animate |
| `#mAddType` | 292 | select | Motion type |
| `#mAdd` | 292 | button | Add motion |
| `#stage` | 296 | section | 3D viewer |
| `#legend` | 297 | div |  |
| `#gCap` | 298 | div |  |
| `#gText` | 298 | p |  |
| `#gPrev` | 298 | button | ◀ |
| `#gPause` | 298 | button | ❚❚ |
| `#gNext` | 298 | button | ▶ |
| `#gSnd` | 298 | button | 🔊 |
| `#walkPad` | 299 | div | Walk controls |
| `#mTitle` | 301 | b | Economizer |
| `#mStats` | 301 | span | — |
| `#topicRow` | 301 | label | Show only: |
| `#topicSel` | 301 | select | Show only one topic of this model |
| `#selBar` | 301 | div |  |
| `#selName` | 301 | b | Selected: |
| `#bSelFocus` | 301 | button | Centre |
| `#tFollow` | 301 | input | Follow |
| `#bAlone` | 301 | button | This part alone |
| `#bWhole` | 301 | button | Back to whole model |
| `#bSelX` | 301 | button | × |
| `#bJson` | 303 | button | Parts JSON |
| `#tGuide` | 306 | input |  |
| `#gLab` | 306 | span | Guide person |
| `#anims` | 306 | div |  |
| `#wfLab` | 309 | span | Water flow |
| `#tLabels` | 313 | input | Labels |
| `#tWalk` | 314 | input | Walk inside |
| `#tWire` | 315 | input | Wireframe |
| `#tXray` | 316 | input | X-ray |
| `#tGlbLabels` | 317 | input | Labels in .glb |
| `#bFit` | 318 | button | Reset view |
| `#bStatus` | 320 | div |  |
| `#asm` | 324 | div |  |
| `#asmTitle` | 326 | h2 | Assembly editor |
| `#aReset` | 328 | button | Start over |
| `#aApply` | 328 | button | Send to main view |
| `#aClose` | 328 | button | Close |
| `#aAddSel` | 334 | select | Component to add |
| `#aAdd` | 334 | button | Add |
| `#aFile` | 335 | input | Add files — parts JSON from this tool, or any .glb model |
| `#aList` | 336 | div |  |
| `#aSelBox` | 338 | section |  |
| `#aSelTitle` | 339 | h3 | Selected |
| `#aSel` | 340 | div | Nothing selected. |
| `#aCA` | 345 | select |  |
| `#aPA` | 345 | select | A's point |
| `#aCB` | 346 | select | B (moves) |
| `#aPB` | 346 | select | B's point |
| `#aGap` | 347 | input | Gap (m) |
| `#aTurn` | 347 | input | Turn B to face A |
| `#aSnap` | 348 | button | Snap B to A |
| `#aDia` | 348 | input | Pipe Ø (m) |
| `#aPipe` | 348 | button | Pipe A → B |
| `#aLinks` | 349 | div |  |
| `#aStatus` | 351 | p |  |
| `#asmView` | 353 | div |  |
| `#aMove` | 355 | button | Move |
| `#aRot` | 355 | button | Turn |
| `#aSnapOn` | 355 | input | Snap 0.05 m / 15° |
| `#aGroup` | 356 | button | Group |
| `#aUngroup` | 356 | button | Ungroup |
| `#aFloor` | 356 | button | Sit on floor |
| `#aDup` | 356 | button | Duplicate |
| `#aDel` | 356 | button | Remove |
| `#aFit` | 356 | button | Frame all |
| `#aPrev` | 358 | select | Preview animation |
| `#lay` | 363 | div |  |
| `#layTitle` | 365 | h2 | Layout → GLB |
| `#lProj` | 366 | input | Project name |
| `#lNew` | 366 | button | New / clear |
| `#lSaveP` | 366 | button | Save |
| `#lSaveAs` | 366 | button | Save as… |
| `#lOpenP` | 366 | button | My projects |
| `#lDirty` | 366 | span |  |
| `#lAsm` | 367 | button | Open in Assembly editor |
| `#lGlb` | 367 | button | Download .glb |
| `#lClose` | 367 | button | Close |
| `#lFile` | 374 | input | Add DWG or DXF files, and scanned plans of the same floor (PDF, JPG, PNG). They are read … |
| `#lDrawings` | 375 | div |  |
| `#lCrop` | 379 | b | — |
| `#lBox` | 380 | button | Draw the area |
| `#lAuto` | 380 | button | Automatic |
| `#lFitPlan` | 380 | button | Fit plan |
| `#lUnit` | 381 | select | Drawing unit |
| `#lUnitNote` | 382 | p |  |
| `#lCeil` | 386 | input | Ceiling |
| `#lDuct` | 386 | input | Bottom of ducts |
| `#lSlab` | 387 | input | Slab above |
| `#lCut` | 387 | input | Cut walls at (0 = full) |
| `#lHsock` | 388 | input | Sockets |
| `#lHsw` | 388 | input | Switches |
| `#lHcall` | 388 | input | Fire call points |
| `#lHexit` | 388 | input | Exit signs on walls |
| `#lHdoor` | 388 | input | Door height |
| `#lLayerNote` | 392 | p |  |
| `#lFilter` | 393 | input | Find a layer |
| `#lLayers` | 394 | div |  |
| `#lBuild` | 397 | button | Build 3D |
| `#lWarn` | 398 | ul |  |
| `#lStatus` | 408 | p |  |
| `#lPlanWrap` | 411 | div |  |
| `#lPlan` | 411 | canvas | Plan of the drawing |
| `#lEmpty` | 412 | div |  |
| `#lFile2` | 415 | input | Choose DWG, PDF or picture files |
| `#lSample` | 415 | button | No DWG at hand? Try the sample floor |
| `#lView` | 418 | div |  |
| `#lLegend` | 419 | div |  |
| `#lTabPlan` | 420 | button | Plan |
| `#lTab3d` | 420 | button | 3D |
| `#lExplode` | 422 | input | Exploded by trade |
| `#lAir` | 422 | input | Flow |
| `#lCeilOn` | 423 | input | Ceiling |
| `#lLabels` | 423 | input | Tags &amp; rooms |
| `#lStats` | 424 | span |  |
| `#lPrj` | 433 | dialog |  |
| `#lPrjT` | 434 | h2 | My projects |
| `#lPrjX` | 434 | button | Close |
| `#lPrjL` | 436 | div |  |
| `#lPrjF` | 437 | input | Open a project file |
| `#lPrjS` | 437 | span |  |
| `#lAsk` | 439 | dialog |  |
| `#lAskT` | 439 | h2 |  |
| `#lAskP` | 439 | p |  |
| `#lAskN` | 439 | label | Name |
| `#lAskI` | 439 | input | Name |
| `#lAskB` | 439 | div |  |
| `#arDlg` | 440 | dialog |  |
| `#arTitle` | 442 | h2 | Put it on your table |
| `#arLabels` | 447 | select | Labels in AR |
| `#arSize` | 448 | select | Size on the table |
| `#arPhone` | 449 | div |  |
| `#arGo` | 449 | button | Prepare AR |
| `#arMV` | 449 | div |  |
| `#arDesk` | 450 | div |  |
| `#qrBox` | 450 | div |  |
| `#qrNote` | 450 | p |  |
| `#qrUrl` | 451 | input | Link for the phone |
| `#qrCopy` | 451 | button | Copy link |
| `#arUsdz` | 452 | button | Download .usdz |
| `#arGlb` | 452 | button | Download AR .glb |
| `#arStatus` | 453 | p |  |
| `#example-data` | 457 | script | /*EXAMPLE*/ |
| `#example2-data` | 458 | script | /*EXAMPLE2*/ |
| `#example3-data` | 459 | script | /*EXAMPLE3*/ |
| `#example4-data` | 460 | script | /*EXAMPLE4*/ |
| `#example5-data` | 461 | script | /*EXAMPLE5*/ |
| `#example6-data` | 462 | script | /*EXAMPLE6*/ |
| `#example8-data` | 463 | script | /*EXAMPLE8*/ |
| `#examplesx-data` | 464 | script | /*EXAMPLESX*/ |
| `#arpages-data` | 465 | script | /*ARPAGES*/ |
| `#example7-data` | 466 | script | /*EXAMPLE7*/ |
| `#promptex-data` | 467 | script | /*PROMPTEX*/ |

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

### 137 types

| Type | Line of `B.<type>` | Description, size and settings (full text: `TYPES_DOC`) |
|---|---|---|
| `acb` | 3439 | low-voltage air circuit breaker, front +z, pos = floor of the compartment; params {poles: 3\|4, amps: 1600, drawout:true\|false, cutaway}. Moving parts: trips, draws out, spring is … |
| `ahu` | 2335 | air-handling unit made of sections in a row, air flows along +x, size [width z, casing height, total length (optional)]; pos = floor centre; params {sections: ordered list of … |
| `air_dryer` | 3833 | compressed-air dryer, size [height], pos = floor centre; params {kind:"desiccant"\|"refrigerated"}. Desiccant: two towers change over. Ports in, out. |
| `air_duct` | 2469 | straight air duct along x, pos = centre, with a window that shows the air; params {shape:"rect"\|"round"\|"flex", insulation: thickness m, window:true\|false, drop: height lost by a flex … |
| `air_separator` | 2810 | tangential air and dirt separator, half section, size [pipe outside diameter]; pos = floor centre. Running: water swirls, bubbles rise to the vent. Ports in (high, −x), out (low, +x), … |
| `air_terminal` | 2569 | diffuser or grille; params {kind:"square"\|"round"\|"linear"\|"swirl"\|"supply_grille"\|"return_grille"\|"jet", neck: duct connection diameter, slots (linear, 2), plenum:true, … |
| `array` | 472 | copies of one part. params {of:{type, size, params, pos}, count, and radius + axis (ring, e.g. combustor cans, bolts) or step:[dx,dy,dz] (row)}. |
| `arrow` | 4198 | flow arrow; size [length]; params {dir:"+y" or [x,y,z], kind:"gas"\|"water"\|"air" or a fluid kind}. |
| `baghouse` | 3760 | pulse-jet bag filter for dusty gas, open to the front, size [length, total height, width], pos = floor centre; params {rows, bags (per row), duct: gas duct diameter, inletY, … |
| `battery` | 3065 | lead-acid (VRLA) battery cut open, size [w,h,d] optional; params {volts: 2\|4\|6\|12 (one cell for each 2 V), cutaway}. Ports plus, minus. |
| `bearing` | 3868 | rolling bearing on a shaft along x, quarter cut, size [bore, outside diameter, width]; params {kind:"ball"\|"roller"\|"pillow_block", balls: number, shaft:true\|false, cutaway}. pos = … |
| `bellows` | 1718 | metallic expansion joint between flanges; size [pipe OD, overall length]; params {convolutions, tieRods:true}. Ports in, out. |
| `belt` | 1038 | belt or chain drive between two parallel shafts along z (driver at −x, driven at +x); size [centre distance, driver diameter, driven diameter]; params … |
| `blade_row` | 451 | ring of twisted blades. params {axis, count, hub, tip (radii), chord, twist, stagger, thickness, rotor:false for stator vanes, hot:true for turbine blades, shroud}. Compressor and turbine … |
| `blower` | 374 | centrifugal fan / blower: spiral casing, backward-curved wheel, motor; size [casing size, width]; pos = shaft centre; params {axis:"x"\|"y"\|"z" (shaft), base: height of the shaft above … |
| `boiler` | 4176 | lying drum; size [diameter, overall length]; pos = centre; params {axis, kind:"shell" (boiler shell with burner) \| "drum" (steam drum) \| "accumulator" (Ruths steam accumulator), … |
| `bolt` | 915 | size [nominal diameter, length]; params {head:"hex"\|"socket"\|"none" (stud), nut:true, washer:true\|"head"\|"both", grip (head to joint face)}; axis +y, head on top, pos = middle of the … |
| `box` | 348 | size [w,h,d] controllers, transducers, control boxes; params {dial:true\|false}. With {plain:true, material:"steel"\|"dark"\|"box"} for platforms, roofs, partitions, filters, plates. |
| `bucket_trap` | 1982 | inverted-bucket steam trap, half section (red cut faces), size [pipe bore]; params {cutaway:"half"\|"none"}. Running: bucket sinks (valve open, condensate out) → steam floats it (valve … |
| `busbar` | 3141 | params {kind:"tubular" (outdoor, three phases on post insulators; size [length]; kv, support, diameter) \| "flat" (low-voltage copper bars L1 L2 L3 N PE with bolted joint; size [length, … |
| `cable_drum` | 3221 | cable drum on jacks, size [flange diameter, width]; params {cable_diameter, layers, material:"wood"\|"steel", stand:true\|false}. Turns, layers and length are calculated. Port cable. |
| `cable_gland` | 3178 | gland for steel-wire-armoured cable, cut open, size [thread size in metres, 0.025 = M25]; enclosure wall at x = 0, cable towards +x. Ports cable, cores. |
| `cable_tray` | 3198 | cable support, pos = centre of the bottom, along x; params {kind:"ladder"\|"perforated"\|"basket"\|"trunking", shape:"straight"\|"elbow"\|"riser"\|"tee", cables: number, … |
| `cap` | 1711 | pipe cap (ellipsoidal); size [pipe OD]; port in (−x). |
| `capacitor_bank` | 1588 | automatic power-factor correction cubicle (controller, step contactors, capacitor cans, detuning reactors); size [w,h,d]; params {steps, kvar (per step), reactors:false}. Port supply. |
| `casing` | 233 | size [w,h,d] walls around a coil; params {wall, openFront:true}. |
| `chiller` | 2821 | complete water chiller, size [length]; pos = floor centre; params {kind:"screw"\|"centrifugal"\|"air_cooled", cutaway:true\|false}. Screw and centrifugal are water-cooled (evaporator + … |
| `contactor` | 1315 | IEC 3-pole contactor (default 45 × 85 × 100 mm); params {overload:true (thermal overload relay below), rail:false (no DIN rail)}. Ports line, load. Pulls in in the moving-parts animation. |
| `conveyor` | 964 | detailed belt conveyor (head drive pulley at +x, tail at −x, belt top at pos); size [length, belt width, height of the belt above the floor]; params {load:"boxes"\|"bulk"\|"none", trough … |
| `cooling_tower` | 2096 | mechanical induced-draught cooling tower, size [width x, depth z, height]; params {kind:"counterflow"\|"crossflow", eliminator:"blade"\|"cellular", cutaway:true\|false, turns}. pos = … |
| `crane` | 4060 | electric overhead travelling crane (runway beams on columns along z, bridge girders across x, trolley, hoist, hook); size [span, rail height, runway length]; params {capacity (t), … |
| `current_transformer` | 3487 | low-voltage CT, conductor along z; params {kind:"moulded"\|"split_core"\|"ring", amps (primary), cutaway}. Ports s1, s2. |
| `cyclone` | 3626 | gas cyclone (dust collector), size [body diameter], all other sizes follow the Stairmand high-efficiency proportions; pos = floor centre; params {cutaway}. Ports in, out, dust. |
| `cylinder` | 3907 | hydraulic or pneumatic cylinder, half section, size [bore, stroke], along x, pos = floor; params {kind:"hydraulic"\|"pneumatic"}. Running: the piston moves out and back. Ports port_a, … |
| `damper` | 2529 | duct damper, pos = centre, air along +x; params {kind:"volume"\|"motorized"\|"fire"\|"smoke"\|"backdraft", shape:"rect"\|"round", blades:"opposed"\|"parallel", wall:true\|false (fire-rated … |
| `deaerator` | 3802 | spray and tray deaerator on its storage tank, half section, size [tank diameter, tank length], pos = floor centre. Ports water_in, steam_in, vent, feedwater. |
| `decanter` | 3741 | decanter centrifuge with see-through bowl and screw conveyor, size [bowl diameter, bowl length], pos = floor centre. Ports feed, liquid_out, solids_out. |
| `directional_valve` | 3951 | 4/3 hydraulic directional control valve, tandem centre (P to T, A and B closed), spring centred, two solenoids, half section; size [body length 0.27], pos = floor; params {circuit:true … |
| `disconnector` | 3113 | outdoor disconnector (isolator) with earth switch, current along x, poles along z, pos = ground; params {kv, kind:"centre_break"\|"double_break", poles: 3\|1, earth_switch:true\|false, … |
| `distribution_board` | 3018 | final distribution board, door open, size [width, height, depth] optional, pos = centre of the bottom; params {kind:"tpn" (three-phase, MCBs both sides of vertical busbars, 4-pole MCCB … |
| `duct` | 222 | size [w,h,d], thin open sheet duct; gas flows along it. |
| `duct_fitting` | 2495 | duct fitting, inlet end at pos, air enters along +x; params {kind:"elbow"\|"tee"\|"wye"\|"reducer"\|"transition"\|"offset"\|"cap", shape:"rect"\|"round", angle (elbow), radius, vanes:true … |
| `earthing_grid` | 3149 | buried earthing grid with rods in a cut block of soil, size [width, depth], pos = bottom of the block; params {spacing (3), depth (0.6), rod_length (3)}. Running: fault current spreads … |
| `elbow` | 1674 | butt-weld elbow; size [pipe OD]; params {angle:90\|45\|any, radius:"long" (1.5 × NPS) \| "short" \| metres, ends:"weld"\|"flanged", insulation (m)}. Inlet at pos flowing +x, turns towards … |
| `energy_meter` | 3098 | power / energy meter with three ring CTs; params {kind:"panel" (96 × 96 mm) \| "din", ct:true\|false, reading:"0482.6"}. |
| `expansion_tank` | 2799 | closed expansion tank, half section, size [diameter, height], pos = floor centre; params {kind:"bladder"\|"diaphragm", cutaway}. Running: water expands into the tank and compresses the … |
| `expansion_valve` | 2713 | thermostatic expansion valve (TXV), half section, size [liquid connection diameter 0.012]; power head, diaphragm, transmission plate, push rods, valve core, adjusting spring and screw, … |
| `extrude` | 440 | flat outline with thickness. params {outline:[[x,y],…], holes:[[[x,y],…]], circles:[[cx,cy,r]], depth, axis}. Plates, flanges, brackets, base plates. |
| `fan` | 357 | axial fan; size [diameter]; params {axis, blades}. |
| `fcu` | 2627 | fan-coil unit; params {kind:"horizontal"\|"cassette", rows (3), cutaway:true\|false}. horizontal (ceiling concealed): size [width z], pos = centre, air along +x; filter, centrifugal fans, … |
| `feedwater_heater` | 3812 | closed high-pressure feedwater heater, half section, with desuperheating, condensing and drain-cooling zones, size [length], pos = floor centre. Ports steam_in, drains_in, drain_out, … |
| `filter_drier` | 2751 | refrigerant filter-drier along x, half section, size [pipe diameter 0.016]. Ports in, out. |
| `filter_vessel` | 3639 | liquid filter, size [diameter], pos = floor centre; params {kind:"cartridge"\|"bag"\|"sand", cutaway}. Ports in, out. |
| `fin_fan_cooler` | 3652 | air-cooled heat exchanger, size [tube length, width], pos = ground centre; params {draft:"forced"\|"induced", fans: 1–4, rows: 2–8}. The number of tubes follows the width and the rows. … |
| `finned_coil` | 244 | finned tube bank. size [straight tube length along X, vertical span from first to last pass, depth span of parallel circuits]; params {passes, circuits, tubeOD, finOD, finPitch, stub (tube … |
| `fire_tube_boiler` | 2767 | three-pass wet-back fire-tube package boiler, half section, burner at −x, size [shell diameter, shell length]; pos = floor centre; params {medium:"steam"\|"hot_water", fuel:"gas"\|"oil", … |
| `flame` | 541 | burner or combustor flame; size [length, diameter]; params {dir, fuel:"gas"\|"oil"\|"hydrogen"\|"flare", sparks}. Put flames inside combustor cans (array with the same radius), furnaces, … |
| `flange` | 1650 | ASME B16.5 flanged joint at pos, flow along x; size [pipe OD]; params {kind:"weld_neck"\|"slip_on"\|"blind"\|"spectacle", class:150\|300\|600, pair:true (mating flange, gasket, stud … |
| `flowmeter` | 1862 | in-line flow meter between flanges with transmitter head; size [pipe OD]; params {kind:"magnetic"\|"vortex"\|"turbine"\|"coriolis"}. Ports in, out. |
| `gauge` | 1818 | Bourdon pressure gauge on a root valve; pos = process connection, dial faces +z; size [dial diameter]; params {max, unit:"bar", reading (0–1), valve:true, siphon:false (steam)}. Port … |
| `gear` | 1900 | spur gear; size [pitch diameter, face width]; params {teeth (20), axis:"x"\|"y"\|"z" (shaft direction, default z), bore, offset (degrees, turns the teeth so a pair meshes), turns}. Ports … |
| `gear_pair` | 3892 | worm gear or bevel gears on bearings, size [wheel diameter], pos = floor; params {kind:"worm"\|"bevel", teeth: wheel teeth, starts: 1–4 (worm), pinion: pinion teeth (bevel)}. Ports input, … |
| `gearbox` | 3879 | helical gearbox with the cover off, size [centre distance of the last stage], pos = floor; params {stages: 2\|1, teeth:[z1, z2, z3, z4], turns}. The ratio follows the tooth numbers. Ports … |
| `genset` | 2926 | diesel generator set, engine along x, radiator at −x, alternator at +x; size [] (real size comes from the cylinders); pos = floor centre under the engine; params {cylinders: 4\|6 (in line) … |
| `gis_bay` | 3336 | gas-insulated switchgear, one double-busbar cable bay 0.8 m wide, depth along x, pos = floor; params {kv, cutaway}. Put bays next to each other along z every 0.8 m. Moving parts: breaker, … |
| `glb` | 4231 |  |
| `header` | 294 | size [length, diameter]; params {axis:"x"\|"y"\|"z"}. |
| `heat_exchanger` | 1431 | shell-and-tube (horizontal along x, channel at −x); size [length, shell diameter]; params {passes:1\|2\|4, baffles, flows:false to hide its own flows}. Ports tube_in, tube_out, shell_in, … |
| `heat_pump` | 3848 | air-to-water heat pump, front open, size [width], pos = floor centre; params {mode:"heating"\|"cooling"}. Ports water_in, water_out. |
| `hrsg` | 3822 | heat recovery steam generator behind a gas turbine, open side, size [length], gas flows along +x, pos = ground centre. Ports gas_in, gas_out, feedwater, steam_out. |
| `junction_box` | 3191 | params {kind:"ip66"\|"exd" (flameproof, threaded cover), terminals, glands, material:"steel"}; size [width, height, depth] (exd: [diameter]). Moving parts: the cover closes. |
| `kettle_reboiler` | 3666 | kettle reboiler (TEMA K) with U-tube bundle, weir and vapour space, size [bundle shell diameter, shell length], pos = floor centre; params {cutaway}. Ports steam_in, condensate, feed, … |
| `level_gauge` | 1884 | magnetic level gauge (float chamber, red/white flaps) beside a vessel; size [centre-to-centre height]; params {level (0–1)}. Side connections point −z; ports nozzle_top, nozzle_bottom. |
| `light_fitting` | 3252 | LED light; params {kind:"panel"\|"batten"\|"highbay"\|"flood"\|"street"\|"bulkhead"\|"downlight"\|"exit", beam:true\|false}; size: panel [width, length], batten [length], highbay / … |
| `louver` | 401 | louver/damper with pivoted vanes; size [width, height, depth]; params {facing:"+x" etc. (air flow direction through it), blades, angle}. |
| `mccb` | 3464 | moulded-case circuit breaker, front +z, line side up, pos = bottom edge; params {poles: 1\|2\|3\|4, amps: 250, cutaway:true (last pole open), exploded:true\|false}. Ports line_L1…, … |
| `motor` | 748 | electric motor (TEFC induction). params {frame: IEC frame such as "132M", "160L", "250M" — or kw: rated power, mount:"foot"\|"flange"\|"vertical"}. pos = shaft centre (vertical: flange … |
| `nut` | 944 |  |
| `orifice` | 1844 | orifice plate between class 300 orifice flanges with flange taps; size [pipe OD]; params {beta (0.2–0.75)}. Ports in, out, tap_high, tap_low. |
| `packed_column` | 3570 | packed column, cut open, size [diameter, height], pos = bottom of the skirt; params {packing:"structured"\|"random", beds: 1–4, cutaway}. Distributors, support and hold-down grids, … |
| `pd_pump` | 3701 | positive-displacement pump, opened, size [port diameter], pos = floor centre; params {kind:"gear"\|"lobe"\|"progressive_cavity"\|"diaphragm" (metering), teeth (gear, 12), lobes (2–4)}. … |
| `pipe` | 300 | size [diameter]; params {from, to, via, material:"pipe"\|"hot"\|"signal"\|"air", flanges:true\|false}. "signal" for electrical lines, "air" for pneumatic lines. |
| `piston` | 1206 | working reciprocating engine — use it for a whole ENGINE (diesel or petrol) rather than a plain box (cylinders in a row along x, crank along x, pistons up +y); size [bore, stroke]; params … |
| `plate_hx` | 1478 | plate heat exchanger; size [plate width, plate height, pack length]; params {plates}. Ports hot_in, hot_out, cold_in, cold_out (route side:"hot"\|"cold"). |
| `plc_panel` | 3081 | PLC control panel, door open, size [width, height, depth], pos = centre of the bottom; params {io: number of I/O cards (8)}. Ports supply, field. |
| `post_insulator` | 3108 | outdoor post insulator, size [height] optional, pos = base; params {kv: 11\|33\|69\|132\|230\|380, material:"porcelain"\|"silicone"}. Height follows the IEC 60273 series. Ports top, base. |
| `power_cable` | 3165 | cable stripped back layer by layer along x; params {kind:"lv" (cores 1–5, armour:true\|false)\|"mv_1c"\|"mv_3c"\|"hv_1c"\|"control" (cores 2–37)}; size [outside diameter, length]. Ports … |
| `pump` | 615 | centrifugal pump. params {kind:"end_suction" (single stage, volute, ISO 2858 / API OH1) \| "ring_section" (multistage, stage casings clamped by tie bolts, balance drum) \| "split_case" … |
| `pv_array` | 3232 | solar; params {kind:"table" (modules on purlins and piles; rows, cols, tilt, clearance) \| "module" (one 144-half-cell module, layers pulled apart; exploded:true\|false)}; modules are … |
| `pv_inverter` | 3245 | solar string inverter (100 kW class), cover off; size [width 1.05]; params {mppt: number of MPPT inputs (10)}. Ports dc_in, ac_out. |
| `radiator` | 4126 | vehicle or engine radiator: finned core between two tanks, air passes through its face (+z front); size [width, height, core thickness]; params {tanks:"top" (default) \| "side", cap, … |
| `receiver` | 2740 | liquid refrigerant receiver, half section, size [diameter, length or height]; params {horizontal:true\|false, cutaway}. pos = floor centre. Ports in, out. |
| `reducer` | 1700 | size [large OD, small OD, length]; params {kind:"concentric"\|"eccentric", flat:"top"\|"bottom" (eccentric: top flat on pump suctions)}. Large end at −x; ports large, small. |
| `refrigerant_compressor` | 2657 | refrigeration compressor, half section; scroll ports suction and discharge both at −x (discharge higher); params {kind:"scroll"\|"reciprocating", cutaway:"half"\|"none"}. scroll: size … |
| `revolve` | 417 | round part turned about an axis. params {axis:"x"\|"y"\|"z", stations:[[axial position, outer radius, inner radius (0 = solid)], …] — positions relative to pos —, cutaway: degrees removed … |
| `safety_valve` | 2028 | spring-loaded safety / relief valve, half section, size [inlet bore]; params {cutaway:"half"\|"none", material}. Inlet flange at the bottom (pos), outlet to +x. Running: closed → simmer → … |
| `screw_compressor` | 1508 | oil-injected rotary screw air compressor package (motor, two meshing rotors, oil separator, cooler, fan, controller); size [w,h,d] (grows to fit the motor); params {kw, enclosure:false}. … |
| `sensor` | 4152 | rod sensor such as an averaging thermocouple; size [length, diameter]; params {axis, head:true\|false}. |
| `separator` | 3608 | oil / gas / water separator drum, size [diameter, length (or height)], pos = floor centre; params {phases: 3\|2, orientation:"horizontal"\|"vertical", cutaway}. Ports in, gas_out, … |
| `sf6_breaker` | 3297 | outdoor SF6 circuit breaker, poles along z, pos = ground; params {kind:"live_tank" (interrupter on top of the insulator) \| "dead_tank" (interrupter in an earthed tank, ring CTs at the … |
| `shaft` | 1925 | transmission shaft with flanged couplings and keys; size [length, diameter]; params {axis:"x"\|"y"\|"z" (default x), coupling:true, keys:true, turns}. Ports end1, end2. |
| `sight_glass` | 2758 | liquid-line sight glass with moisture indicator, along x, glass to +z, size [pipe diameter 0.016]. Running: bubbles and the indicator colour show low charge / moisture. Ports in, out. |
| `solar_thermal` | 3857 | solar heat collector, size [height along the slope] (trough: [aperture width]), pos = ground centre; params {kind:"flat_plate"\|"evacuated"\|"trough", tilt: degrees (35), risers, tubes}. … |
| `spark_plug` | 1178 | size [overall length] (0.079 for M14); electrodes down. |
| `spray_dryer` | 3752 | spray dryer with rotary atomizer and cyclone, size [chamber diameter], pos = ground centre. Ports feed, air_in, air_out, powder. |
| `spring` | 3917 | size [outside diameter, free length, wire diameter]; params {kind:"compression"\|"extension"\|"torsion"\|"disc", coils: working coils, discs}. pos = bottom. |
| `sprocket` | 3930 | roller-chain sprocket, size [chain pitch], axis z; params {teeth (19), rows: 1–3, bore, chain:true\|false}. The diameter follows pitch and teeth. A whole chain drive is belt with kind … |
| `steam_ejector` | 3733 | steam jet ejector, half section, size [length], axis x, pos = floor centre. Ports steam, suction, out. |
| `steam_trap` | 4096 | size [pipe bore]; params {kind:"float" \| "thermodynamic" \| "inverted_bucket"}. Ports in, out. |
| `stirred_reactor` | 3589 | stirred tank reactor with jacket, size [diameter, straight height], pos = floor centre; params {impeller:"pitched"\|"rushton"\|"anchor", jacket:"plain"\|"half_pipe", baffles: 0–4, … |
| `storage_tank` | 3680 | storage tank, size [diameter, height] (bullet: [diameter, length]), pos = ground centre; params {kind:"cone_roof"\|"floating_roof"\|"sphere"\|"bullet", level: 0–0.92, cutaway}. Running: … |
| `strainer` | 1730 | size [pipe OD]; params {kind:"y"\|"basket"}. Flanged; ports in, out. |
| `structure` | 490 | params {kind:"frame" (size w,h,d; bays:[nx,nz], levels, member, braces) \| "platform" (size w, rail height, d; rails, legs) \| "stairs" (size run, rise, width; dir) \| "ladder" (size … |
| `support` | 1752 | pipe support, pos = pipe centre, pipe along x; size [pipe OD]; params {kind:"shoe"\|"guide"\|"anchor"\|"u_bolt"\|"spring_hanger"\|"rod_hanger", height (pipe centre to the steel, m), … |
| `surface_condenser` | 3788 | steam surface condenser under a turbine, two water passes, half section, size [shell length], pos = floor centre. Ports steam (top), condensate, water_in, water_out, air_out. |
| `surge_arrester` | 3520 | outdoor metal-oxide surge arrester (line to earth), pos = ground; params {kv: 132 (network voltage: 13.8 … 230; height, number of ZnO blocks and grading ring follow it), poles: 1\|3, … |
| `surge_protector` | 3507 | low-voltage surge protective device (SPD) T1 + T2 on a DIN rail, front +z; params {phases: 3\|1, cutaway}. Ports L1, L2, L3, N, PE. |
| `switch` | 1278 | size [w,h,d]; params {kind:"isolator" (rotary handle) \| "breaker" (moulded-case circuit breaker) \| "knife" (open knife switch)}. Ports line (top), load (bottom). Switches in the … |
| `switchgear` | 1343 | a lineup of cubicles, front +z; size [total width, height, depth]; params {panels, kind:"mv" (withdrawable vacuum breakers) \| "lv" (ACB incomer + feeder modules), names:["Incomer", …], … |
| `synchronous_generator` | 3377 | large brushless synchronous generator (no engine), shaft along x, drive end −x, pos = floor; params {kva (5000), kv (13.8), poles: 4\|6\|8 (speed = 120 × hz / poles), hz: 60\|50, cutaway}. … |
| `tank` | 4159 | upright tank or pressure vessel with dished heads; size [diameter, straight height]; pos = middle of the straight part; params {kind:"receiver" (compressed-air receiver: safety valve, … |
| `tee` | 1689 | butt-weld tee, run along x, branch up +y; size [run OD, branch OD (smaller = reducing tee)]; params {insulation}. Ports run1, run2, branch. |
| `thermowell` | 1831 | thermowell into a pipe or vessel (well points −y); size [insertion length, OD]; params {head:"gauge"\|"transmitter"\|"none", connection:"flanged"\|"threaded", max (°C)}. Port process. |
| `transformer` | 1545 | oil-immersed power transformer with radiators, conservator, Buchholz relay, bushings, tap changer, core and windings inside; size [w,h,d] of the tank; params {kva, kind:"dry" for … |
| `transmitter` | 1875 | pressure or DP transmitter; params {kind:"pressure"\|"dp" (with 3-valve manifold), stand:false (2" pipe stand)}. Ports process (pressure) or high, low (dp). |
| `tray_column` | 2192 | distillation tray column, quarter cut-away, size [diameter, tangent-to-tangent height]; params {trays (6), tray:"valve"\|"bubble_cap"\|"sieve"\|"fixed_valve", … |
| `turbine` | 786 | steam turbine. params {stages, length, diameter (exhaust end)}. Ports steam_in, exhaust, shaft (+x). For gas turbines use revolve, blade_row and array instead. |
| `ups` | 3068 | double-conversion UPS + battery cabinet, pos = floor; params {mode:"normal"\|"battery"\|"bypass", batteries: number of 12 V blocks (40)}. Ports line, load. |
| `valve` | 1090 | in-line valve; size [bore diameter m]; params {kind:"gate"\|"globe"\|"ball"\|"butterfly"\|"check"\|"control", operator:"handwheel"\|"lever"\|"gear"\|"actuator"\|"motor"\|"none" (default by … |
| `valve3` | 326 | three-way valve; size [body size]; params {ports:{in1:"-x",in2:"-y",out:"+x"}, portRefs:{in1:"29",...}, actuator:"+y", actuatorRef:"36"}. |
| `vav_box` | 2604 | variable-air-volume terminal box, size [round inlet diameter], pos = centre, air along +x; params {reheat:true\|false, cutaway:true\|false}. Flow cross, damper + actuator, controller, … |
| `voltage_transformer` | 3497 | cast-resin single-pole voltage transformer (VT / PT), pos = base; params {kv: 13.8 (3–36), secondary: 110, cutaway}. Ports hv, a, n, da, dn. |
| `vsd` | 3047 | variable-speed drive / frequency converter (VFD), cover off, size [width 0.33], pos = centre of the bottom; params {waves:true (small pictures of supply, DC and PWM voltage)}. Rectifier, … |
| `washer` | 954 |  |
| `wind_turbine` | 3410 | direct-drive wind turbine, wind from −x, pos = ground at the tower; params {kind:"turbine" (full height) \| "nacelle" (cut open), rotor_diameter (82), hub_height (85), rpm (17.3), poles … |
| `wiring_device` | 3537 | small electrical device of a building; params {kind:"socket" (gangs 1\|2) \| "switch" (gangs 1–4) \| "data" \| "floor_box" (open:true\|false) \| "smoke_detector" \| "call_point"}. Wall … |
| `worker` | 4224 | a person in an orange coverall, 1.75 m tall, who looks around, blinks, smiles and nods; size [height], pos = floor between the feet, faces +z (turn with rot [0, deg, 0]); params … |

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

### src/page.html (245)

| Name | Line | What it does |
|---|---|---|
| `clone` | 484 |  |
| `declutter` | 510 | keep labels readable: bigger parts first; a label that would overlap one already shown moves up or down one step, or waits until you zoom in |
| `paneTab` | 524 | panels: Drawing · AI reader · Parts · Look & flows · Motions |
| `aiWho` | 533 |  |
| `walkSet` | 542 |  |
| `free` | 551 |  |
| `walkStep` | 567 |  |
| `typing` | 584 |  |
| `fit` | 597 |  |
| `partBox` | 607 |  |
| `focusPart` | 608 |  |
| `focusStep` | 616 |  |
| `showSelBar` | 621 |  |
| `disposeBuilt` | 627 |  |
| `showKey` | 634 | "What am I seeing?" — a colour key for models that carry meta.key [[colour, text], …] |
| `syncTopics` | 643 | topic view: a model can list data.topics; the picker shows one topic and ghosts the rest |
| `viewData` | 653 |  |
| `guideOf` | 654 |  |
| `guideStart` | 655 | after each build |
| `guideView` | 662 | where to look from: a side that nothing solid blocks, as near as possible to the usual side |
| `guideCam` | 668 | the camera goes with him; once the user turns or zooms, only the place follows |
| `guideStep` | 677 |  |
| `guideHush` | 686 |  |
| `guideUnlock` | 687 | phones allow sound only after a tap |
| `sndLabel` | 688 |  |
| `guideVoice` | 689 |  |
| `guideHeld` | 697 |  |
| `guideGo` | 698 |  |
| `guideJump` | 699 |  |
| `viewData0` | 700 |  |
| `partAlone` | 703 | (so the part still moves the way it moves in the whole model); every other part and flow is left out |
| `par` | 705 |  |
| `keepRoute` | 710 |  |
| `P2G.onWorker` | 727 |  |
| `build` | 728 |  |
| `legendChecks` | 755 |  |
| `renderChecks` | 765 |  |
| `playClip` | 779 |  |
| `syncClips` | 781 | The exploded view plays on its own: the parts spread from their resting places, so the running and operating animations wait until it is switched off. |
| `applyWire` | 791 |  |
| `resetView` | 801 | Reset view: back to the whole model with nothing selected (stops Follow, leaves "This part alone" and "Show only") |
| `own` | 827 |  |
| `select` | 832 |  |
| `fmt` | 846 | parts table |
| `nums` | 847 |  |
| `markDirty` | 848 |  |
| `cell` | 849 |  |
| `inp` | 850 |  |
| `finishOptions` | 851 |  |
| `lookCell` | 852 |  |
| `liveBuild` | 866 |  |
| `styleOf` | 867 |  |
| `tidyStyle` | 868 |  |
| `flowsList` | 869 | [{kind:'gas'\|'water', i, obj}] |
| `renderLook` | 876 |  |
| `apply` | 929 |  |
| `motionsOf` | 948 |  |
| `renderMotions` | 953 |  |
| `apply` | 990 |  |
| `renderTable` | 1013 |  |
| `renameId` | 1043 |  |
| `setStatus` | 1058 |  |
| `liftParts` | 1060 |  |
| `isList` | 1063 |  |
| `normalize` | 1097 |  |
| `b64Blob` | 1138 | drawing input |
| `floorData` | 1141 |  |
| `loadFloor` | 1149 |  |
| `showExample` | 1153 |  |
| `loadScript` | 1166 |  |
| `canvasBlob` | 1169 |  |
| `renderPdfPage` | 1170 |  |
| `downscale` | 1177 |  |
| `parsePages` | 1183 |  |
| `renderStrip` | 1189 |  |
| `show` | 1202 |  |
| `turnBlob` | 1209 |  |
| `turnSheet` | 1214 |  |
| `leaveExample` | 1219 |  |
| `addPdfPages` | 1220 |  |
| `setBusy` | 1229 |  |
| `addFiles` | 1230 |  |
| `addFilesNow` | 1234 |  |
| `pastedFile` | 1269 |  |
| `addPasted` | 1270 |  |
| `use` | 1297 |  |
| `loadProv` | 1321 |  |
| `fillPick` | 1327 |  |
| `add` | 1329 |  |
| `saveProv` | 1338 |  |
| `readerUI` | 1346 |  |
| `sheetsLine` | 1359 |  |
| `legendPrompt` | 1364 |  |
| `gridBox` | 1385 | step 1 positions: boxes on a 0–1000 grid over each sheet |
| `legendItem` | 1386 |  |
| `sheetSizes` | 1394 |  |
| `viewKind` | 1396 |  |
| `legendWhere` | 1401 |  |
| `legendLines` | 1406 |  |
| `parseLegend` | 1407 |  |
| `notesBlock` | 1412 |  |
| `promptFor` | 1551 |  |
| `layoutPrompt` | 1590 |  |
| `unitSpace` | 1609 |  |
| `unitScope` | 1620 |  |
| `mergeDetail` | 1630 |  |
| `fixRef` | 1635 |  |
| `groundUnits` | 1660 |  |
| `detailChecks` | 1670 |  |
| `layoutChecks` | 1683 |  |
| `slim` | 1687 | conveyors, pipe racks and stacks may cross other units |
| `openChecks` | 1696 |  |
| `fixPrompt` | 1700 |  |
| `cleanAnswer` | 1709 |  |
| `salvageJSON` | 1714 |  |
| `fixClosers` | 1728 |  |
| `extractJSON` | 1741 |  |
| `repairJSON` | 1753 | small slips that smaller models make: "plain:true, unquoted keys, trailing commas, single-quoted strings, NaN |
| `smallJpeg` | 1762 |  |
| `nvError` | 1772 |  |
| `isAnth` | 1783 |  |
| `aiHeaders` | 1784 |  |
| `toAnth` | 1792 | OpenAI-style content parts -> Anthropic content blocks |
| `nvChat` | 1793 |  |
| `onAbort` | 1798 |  |
| `kick` | 1799 |  |
| `tile` | 1860 |  |
| `readWithNvidia` | 1867 |  |
| `progress` | 1871 |  |
| `ask` | 1872 |  |
| `refused` | 1873 |  |
| `showAnswer` | 1894 |  |
| `placeFromDrawing` | 1904 |  |
| `med` | 1919 |  |
| `shiftOf` | 1947 |  |
| `applyAnswer` | 1964 |  |
| `facingOf` | 2001 |  |
| `axisTypes` | 2002 |  |
| `scenePrompt` | 2003 |  |
| `engineerPrompt` | 2021 |  |
| `askText` | 2043 |  |
| `probePart` | 2053 | builds one part by itself at the origin: its real outline (after turning) and its ports |
| `arrangeScene` | 2063 |  |
| `norm` | 2087 | relations, from the plan and from the description (the plan wins when both name the same pair) |
| `addRel` | 2090 |  |
| `partner` | 2094 | a part the picture hides starts at the part it is attached to (left/right/up/down are then kept from that part) |
| `ov2` | 2097 | LEFT/RIGHT and UP/DOWN come from the picture; the relations only decide DEPTH (toward / away from the viewer) |
| `area` | 2098 |  |
| `ahead` | 2099 |  |
| `gapOf` | 2100 |  |
| `overlap` | 2103 |  |
| `endSpec` | 2140 |  |
| `dname` | 2150 |  |
| `runPicture` | 2172 |  |
| `applyPlan` | 2185 |  |
| `askReader` | 2192 |  |
| `showLegend` | 2200 |  |
| `runReading` | 2204 |  |
| `applyDetail` | 2256 | phases: overall layout, then detail one unit at a time; "Fix it" rounds |
| `fixUI` | 2267 |  |
| `runFix` | 2268 |  |
| `refreshUnits` | 2309 |  |
| `unitInfo` | 2317 |  |
| `modeUI` | 2318 |  |
| `crc32` | 2333 |  |
| `zip` | 2334 |  |
| `slug` | 2349 |  |
| `exportGLB` | 2350 |  |
| `glbSummary` | 2351 |  |
| `browserSave` | 2352 |  |
| `save` | 2356 |  |
| `arMode` | 2383 |  |
| `arSize` | 2384 |  |
| `arLabels` | 2385 |  |
| `b64u` | 2386 |  |
| `unb64u` | 2387 |  |
| `enc42` | 2390 |  |
| `dec42` | 2391 |  |
| `deflate` | 2392 |  |
| `inflate` | 2393 |  |
| `unsqueeze` | 2394 |  |
| `slim` | 2395 |  |
| `phoneLink` | 2396 | -> { url, segs: [[text, QR mode], ...] } |
| `drawQR` | 2405 |  |
| `makeUSDZ` | 2415 |  |
| `arGLBWrap` | 2426 | AR .glb (Android Scene Viewer / WebXR, or any viewer): table size, baked labels, two animations |
| `makeARGLB` | 2431 |  |
| `makePhoneGLB` | 2448 | assembled pose, because Android's viewer plays the first animation on its own. |
| `makePhoneUSDZ` | 2459 | iPhone: still model, no labels; ARsize node lets the page set 30 cm / 60 cm / real size |
| `makePhoneRunGLB` | 2468 | AR "Running" files for phones: Android gets a glb whose only clip is Running (Google's viewer plays it), iPhone a usdz with it |
| `makePhoneRunUSDZ` | 2474 |  |
| `phoneTour` | 2486 | side so the camera flows along a route; 'arc' is how far it may sweep while staying free. |
| `dirOf` | 2492 |  |
| `vis` | 2500 |  |
| `makeARFile` | 2519 | the page's list). kind 'glb' (Android) or 'usdz' (iPhone); run: the Running animation, else a still model; rtl: Arabic board. |
| `setTexts` | 2532 |  |
| `prepareGLB` | 2538 |  |
| `androidAR` | 2546 | in-page WebXR through &lt;model-viewer>: works with a file made on the phone (no upload) |
| `prepareAR` | 2559 |  |
| `arLink` | 2567 |  |
| `resetAR` | 2572 |  |
| `arPrepareButton` | 2573 |  |
| `fromHash` | 2610 |  |
| `dataURLBuf` | 2640 |  |
| `parseGLB` | 2641 |  |
| `loadAssets` | 2642 |  |
| `missingAssets` | 2646 |  |
| `aSt` | 2662 |  |
| `initAsm` | 2663 |  |
| `compById` | 2693 |  |
| `nextId` | 2694 |  |
| `compMatrix` | 2695 |  |
| `placeObj` | 2696 |  |
| `compData` | 2697 |  |
| `buildComp` | 2698 |  |
| `addComp` | 2708 |  |
| `renderList` | 2714 |  |
| `selectComp` | 2726 |  |
| `attachGizmo` | 2731 |  |
| `startDrag` | 2740 |  |
| `dragMove` | 2741 |  |
| `endDrag` | 2746 |  |
| `setMode` | 2751 |  |
| `snapUI` | 2752 |  |
| `renderSel` | 2753 |  |
| `compForm` | 2764 |  |
| `compPorts` | 2790 | connection points: named ports of each part (built in the component's own frame) + the component's six faces |
| `worldPort` | 2800 |  |
| `fillSel` | 2801 |  |
| `connLists` | 2802 |  |
| `portLists` | 2807 |  |
| `renderLinks` | 2808 |  |
| `drawLinks` | 2816 |  |
| `preview` | 2821 |  |
| `fitAll` | 2832 |  |
| `snapBtoA` | 2838 | snap B onto A: optional turn about the vertical so B's point faces A's, then move B's group so the points meet |
| `prefixRefs` | 2852 | merge components into one parts list (ids get the component prefix; references follow) |
| `spec` | 2854 |  |
| `asmToData` | 2859 |  |
| `end` | 2875 |  |
| `stripWs` | 2883 |  |
| `openAsm` | 2884 |  |
| `closeAsm` | 2897 |  |
| `openAE` | 2907 |  |
| `fromAE` | 2915 |  |

### src/ae.html (234)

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
| `P2G.onWorker` | 620 |  |
| `rebuild` | 621 |  |
| `hiddenEff` | 639 | hide / show only (editor view only — not saved in the model) |
| `inIso` | 640 |  |
| `applyVis` | 641 |  |
| `setHidden` | 646 |  |
| `showAll` | 647 |  |
| `isolate` | 648 |  |
| `select` | 656 | ================= selection ================= |
| `selectNode` | 665 |  |
| `pickUp` | 667 | U: pick the family around what is picked (again: the next family up) |
| `syncHelpers` | 672 |  |
| `syncGizmo` | 679 |  |
| `setTool` | 687 |  |
| `snapUI` | 689 |  |
| `isIdentity` | 712 |  |
| `asmM` | 716 | A part's world matrix is (assembly matrix) × translate(pos) × rotate(rot°, XYZ). Attached parts keep their own world pos, so they move too. |
| `eul` | 720 |  |
| `localM` | 721 |  |
| `applyD` | 722 |  |
| `moveParts` | 735 |  |
| `setPlace` | 736 | typed position / turn: the part and everything attached to it move |
| `uniqueId` | 743 | ================= part operations ================= |
| `remove` | 744 |  |
| `duplicate` | 749 |  |
| `attach` | 769 | attach = physical: the part moves, explodes and animates with the part it is attached to |
| `free` | 776 |  |
| `groupSel` | 780 |  |
| `ungroup` | 790 |  |
| `renderTree` | 797 |  |
| `eyeBtn` | 800 |  |
| `isoBtn` | 801 |  |
| `dnd` | 802 |  |
| `caret` | 809 |  |
| `partRow` | 810 |  |
| `groupRow` | 828 |  |
| `addNode` | 840 |  |
| `moveNode` | 848 |  |
| `renameRow` | 857 |  |
| `finish` | 861 |  |
| `field` | 873 |  |
| `sec` | 874 |  |
| `xyz` | 875 |  |
| `sel_` | 880 |  |
| `txt` | 881 |  |
| `setP` | 882 |  |
| `FINISH_OPTS` | 883 |  |
| `crumbFor` | 884 |  |
| `renderProps` | 888 |  |
| `togetherSec` | 977 |  |
| `renderFamilyProps` | 987 |  |
| `renderMultiProps` | 1004 |  |
| `renderModelProps` | 1019 |  |
| `rayAt` | 1046 |  |
| `hitAt` | 1047 |  |
| `vis` | 1049 |  |
| `pickAt` | 1052 |  |
| `docLine` | 1082 |  |
| `defPart` | 1083 |  |
| `thumbOf` | 1086 |  |
| `renderThumb` | 1090 |  |
| `queueThumb` | 1104 |  |
| `pumpThumbs` | 1105 |  |
| `showTip` | 1109 |  |
| `hideTip` | 1110 |  |
| `esc` | 1111 |  |
| `buildPalette` | 1113 |  |
| `open` | 1120 |  |
| `openFly` | 1128 |  |
| `loadMy` | 1152 |  |
| `saveMy` | 1153 |  |
| `bakeAsm` | 1154 | parts placed by an assembly transform get plain world pos / rot |
| `saveToMy` | 1159 |  |
| `addMy` | 1177 |  |
| `openMyFly` | 1196 |  |
| `closeFly` | 1225 |  |
| `addPart` | 1236 |  |
| `s` | 1241 | land on the snap grid |
| `linkPick` | 1252 | A is the part that moves; B stays. Attach: A moves with B. Snap: A's point goes onto B's point (then attached). Pipe: a pipe from A's point to B's. |
| `portsOf` | 1258 |  |
| `bestPair` | 1259 |  |
| `openLink` | 1260 |  |
| `way` | 1269 |  |
| `rotM` | 1296 |  |
| `turnsOfP` | 1297 |  |
| `setTurnsP` | 1298 |  |
| `gcd` | 1299 |  |
| `AXL` | 1300 |  |
| `eulerDeg` | 1302 |  |
| `shaftPort` | 1303 |  |
| `driveForm` | 1304 |  |
| `portOf` | 1329 |  |
| `familyAdd` | 1330 |  |
| `doBelt` | 1331 |  |
| `doGears` | 1348 |  |
| `doShaft` | 1370 |  |
| `closeLink` | 1381 |  |
| `clearPorts` | 1382 |  |
| `showPorts` | 1383 |  |
| `pickPort` | 1392 |  |
| `doAttach` | 1396 |  |
| `doSnap` | 1397 |  |
| `doPipe` | 1413 |  |
| `canCut` | 1428 |  |
| `hasMesh` | 1433 |  |
| `piecesOf` | 1434 |  |
| `own` | 1436 |  |
| `splitKind` | 1443 |  |
| `split` | 1444 |  |
| `splitTemplate` | 1449 |  |
| `b64` | 1460 |  |
| `splitPieces` | 1461 |  |
| `nid` | 1470 |  |
| `cutFrame` | 1506 | the cut: axis and length in the part's own frame |
| `pathLen` | 1513 |  |
| `pathAt` | 1514 |  |
| `openCut` | 1515 |  |
| `closeCut` | 1534 |  |
| `clearCutPlane` | 1535 |  |
| `cutPreview` | 1536 |  |
| `doCut` | 1547 |  |
| `measPoint` | 1578 |  |
| `mDot` | 1585 |  |
| `measR` | 1586 |  |
| `clearMeasTemp` | 1587 |  |
| `measureClick` | 1588 |  |
| `placeMeasLabels` | 1599 |  |
| `clearMeasures` | 1603 |  |
| `measUI` | 1604 |  |
| `betweenSec` | 1606 |  |
| `tlSpeed` | 1622 |  |
| `keyMotions` | 1623 |  |
| `kindTxt` | 1624 |  |
| `motionsOf` | 1625 |  |
| `tlRows` | 1626 |  |
| `tlDur` | 1631 |  |
| `toggleTL` | 1632 |  |
| `tlUnbind` | 1638 |  |
| `tlBind` | 1639 |  |
| `tlSeek` | 1644 |  |
| `tlPlay` | 1645 |  |
| `tlX` | 1646 | % across the lane, with a little room at both ends |
| `tlT` | 1647 |  |
| `tlHead` | 1648 |  |
| `tlRender` | 1649 |  |
| `scrub` | 1668 |  |
| `motionAt` | 1699 |  |
| `keyEditor` | 1700 |  |
| `keyValAt` | 1706 | the same curve as the builder (smooth unless ease:"linear") |
| `tNow` | 1712 |  |
| `setKey` | 1713 |  |
| `addKey` | 1714 |  |
| `delKey` | 1719 |  |
| `keyHere` | 1720 |  |
| `addKeyMotion` | 1721 |  |
| `recordKey` | 1729 | the drag becomes a key instead of a move |
| `stopClip` | 1740 | ================= animation preview ================= |
| `applyShow` | 1751 |  |
| `setClean` | 1759 |  |
| `addExample` | 1776 |  |
| `tidy` | 1780 | light clean-up of a loaded parts JSON |
| `setData` | 1788 |  |
| `merge` | 1799 | add a model beside the current one; ids that clash get a suffix; it becomes one family |
| `act` | 1826 |  |
| `slug` | 1845 |  |
| `download` | 1846 |  |
| `exportGLB` | 1847 |  |
| `fromMain` | 1856 | from the main page: it saves the design under "p2g:toAE" and opens ae/#from=main&t=… |

### src/model.js (294)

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
| `side` | 380 |  |
| `wall` | 383 |  |
| `axisTo` | 411 | geometry built around +Y -> turn to axis ('x' \| 'y' \| 'z'), keeping the cut-away facing front/up |
| `bar` | 492 |  |
| `tube` | 493 |  |
| `rails` | 495 |  |
| `shellGeo` | 558 | ring / shell of revolution about Y: stations [[axial, rOut, rIn]], between angles phi0 .. phi0+phiLen (lathe angle: x = r sin, z = r cos) |
| `toX` | 569 | Y-axis geometry -> X axis (lathe x -> -y) |
| `shellX` | 571 | horizontal shell along X; half: 'all' \| 'upper' \| 'lower' |
| `cylX` | 577 |  |
| `boltFlanges` | 579 | bolts on every flange disc of a machine that has none yet (cylinders named '…flange' along x, y or z) |
| `flangeY` | 583 |  |
| `impeller` | 585 | closed impeller along Y, eye (inlet) towards -Y: shrouds, backward-curved vanes, hub |
| `vaneRing` | 596 | stationary vane ring (diffuser / guide vanes) about Y |
| `bladeGeo` | 600 | twisted blades about Y (like blade_row) |
| `rotorX` | 609 | a rotor that spins about the machine axis: wrapper (aligned to +x, moves in the exploded view) > spinning node (local Y) |
| `at` | 611 | positions on the rotor node: a point at axial x maps to local Y = x (alignY(+x) maps local Y -> world x) |
| `lab` | 612 |  |
| `piece` | 613 |  |
| `vec` | 620 |  |
| `end` | 655 |  |
| `nzz` | 692 |  |
| `blen` | 790 |  |
| `ped` | 804 |  |
| `lowerOnly` | 811 | after toX: y = -r cos(a) |
| `put` | 843 |  |
| `upDown` | 845 | 0 → 1 → 0 |
| `pFmt` | 846 |  |
| `cycleAnim` | 848 | open–close sequence for the "moving parts" animation: [{node, move:[dir, metres], rot:[axis, radians], shape(u)}], in the node's own frame |
| `isoPitch` | 862 |  |
| `threadGeo` | 864 | right-hand helical thread ridge around Y from y0 to y1 |
| `hexGeo` | 869 |  |
| `hexNutGeo` | 870 |  |
| `ringGeo` | 877 |  |
| `polyPath` | 879 | samples a closed or open polyline by arc length: {L, at(d) -> {p, t}} |
| `rideTracks` | 885 | objects that ride a path and move `shift` spacings in one animation cycle (seamless loop); closed paths wrap, open paths grow in and shrink out at … |
| `rideStart` | 903 | place a set of objects at their t = 0 positions on a path (so the still view shows them) |
| `turnTrack` | 907 |  |
| `runT` | 912 |  |
| `pul` | 978 | pulleys (turning about z) |
| `wpt` | 1029 |  |
| `loopAt` | 1044 |  |
| `wheel` | 1047 | pulleys / sprockets (turning about z) |
| `run` | 1102 |  |
| `yoke` | 1104 |  |
| `pose` | 1248 |  |
| `door` | 1355 |  |
| `boltRing` | 1386 | studs with hex nuts on a bolt circle: ring around `axis` ('x'\|'y'\|'z') at centre c, radius R; nuts on the +axis side (both: also on the -axis side) |
| `boltHeads` | 1397 | a row of hex bolt heads (for covers, lids, splice plates): points along a list, head axis = dir |
| `nozzle` | 1402 | flange with bolts on a nozzle: disc of radius rf on axis `dir` at point p |
| `flowDots` | 1411 | coloured dots that flow along a path; the colour changes in steps from cA to cB (seamless loop in the running animation) |
| `iBeam` | 1421 |  |
| `bushing` | 1423 | porcelain bushing with sheds along +y from 0 to h |
| `rotorGeo` | 1501 | oil-injected rotary screw compressor package (enclosure see-through); motor drives the airend along x |
| `rad` | 1503 |  |
| `flg` | 1623 |  |
| `npsTxt` | 1628 |  |
| `flangeG` | 1630 | one flange: joint face at x0, the body runs towards `side` (−1 = −x, +1 = +x) |
| `flangeBolts` | 1645 |  |
| `gasket` | 1646 |  |
| `ringX` | 1647 |  |
| `pipeStub` | 1648 |  |
| `insul` | 1649 |  |
| `endG` | 1681 |  |
| `beam` | 1756 |  |
| `shoe` | 1758 |  |
| `dialMat` | 1791 |  |
| `dialFace` | 1807 |  |
| `converter` | 1857 |  |
| `top` | 1866 |  |
| `axisHolder` | 1899 |  |
| `hole` | 1911 |  |
| `ext` | 1915 |  |
| `matD` | 1942 |  |
| `cutOf` | 1944 |  |
| `revCut` | 1946 | revolve a closed (r, y) profile about y; the cut removes the +x/+z quarter (or the +z half) and shows red section faces |
| `tube` | 1961 |  |
| `revX` | 1963 | same, revolved about x (the cut stays on the +z side) |
| `fluidRev` | 1964 | the two cut faces look opposite ways: double-sided, or one half of the liquid is missing |
| `keyAnim` | 1966 | sampled keyframes: list of {node, y:(u)=>dy, sy:(u)=>scale y, s:(u)=>uniform scale, rz:(u)=>angle about z} |
| `ramp` | 1979 | piecewise-linear [[u, v], ...] with smooth steps |
| `fillMat` | 2070 |  |
| `fillBox` | 2086 |  |
| `bladePack` | 2088 | blade (chevron) drift eliminator pack, blades run along x, rows across z; at height y |
| `panel` | 2108 |  |
| `louvres` | 2109 |  |
| `sideWall` | 2112 | axis 'x' → wall at x = sg*W/2 (normal x); half: true → only z&lt;0 half |
| `pos` | 2114 |  |
| `fillQ` | 2132 |  |
| `head` | 2200 |  |
| `plan` | 2204 |  |
| `clip` | 2205 |  |
| `slab` | 2206 |  |
| `inKept` | 2207 |  |
| `LINC` | 2260 | colours are plain sRGB; every page sets THREE.ColorManagement.legacyMode = false, so they show as written |
| `clampN` | 2263 |  |
| `kit` | 2265 | building kit: everything is drawn at a nominal size in S and scaled by k; labels and ports are given in nominal metres too |
| `openWheel` | 2278 | semi-open centrifugal wheel about x, eye towards −x, back disc at x = 0: curved hub + twisted blades |
| `orbitAnim` | 2285 | sampled position track from a function u → v3 offset |
| `tubeAlong` | 2286 |  |
| `revXT` | 2288 | revX whose quarter cut opens the TOP-front quarter (easier to look into); z offset allowed |
| `levelFill` | 2290 | liquid lying in a horizontal shell along x, up to height h above the axis; half = keep only z &lt; 0 (flush with the cut face) |
| `tubeBundle` | 2299 | bundle of straight tubes along x, inside radius R (optionally only where keep(y, z)) |
| `framePanel` | 2301 | rectangular wall panel normal to x with a rectangular hole (hy, hz = hole centre; hh × hw) |
| `holePanel` | 2305 | panel normal to x with a round hole |
| `bladeSet` | 2307 | multi-blade damper in the y–z plane (flow along x); returns the blade nodes; opposed = neighbours turn against each other |
| `finCoil` | 2310 | plate-fin coil block: air along x, tubes along z; returns a group centred at the origin. rows deep, height h, width w |
| `canvasMat` | 2323 |  |
| `wheelMat` | 2324 |  |
| `springIso` | 2326 | spring isolator, small electric motor, control box |
| `motorX` | 2327 |  |
| `ctrlBox` | 2328 |  |
| `ctrlValve` | 2330 | valve actuator on a small pipe (control valve) |
| `bar` | 2341 |  |
| `casing` | 2343 | double-skin casing of one section between x0 and x1; y0 = bottom of the deck, hh = its height |
| `deck` | 2354 | names in airflow order; xs = x where the air enters |
| `through` | 2362 |  |
| `osc` | 2371 |  |
| `collar` | 2431 |  |
| `loftDuct` | 2449 | station {c, u (height direction), v (width direction), a (half height), b (half width), r (0 = rectangular … 1 = round)} |
| `winCut` | 2458 | the window: ring angle t where the surface faces +z (v = +z → t ≈ 0): keep the lower and upper lips |
| `stX` | 2459 |  |
| `ductEnd` | 2460 | flange at the origin, normal x |
| `airPath` | 2465 |  |
| `AIRCOL` | 2466 |  |
| `dirAt` | 2474 |  |
| `end` | 2498 |  |
| `scrollFan` | 2621 | fan coil unit: horizontal (ceiling concealed, air +x) or 4-way cassette. size [length / panel side] |
| `involuteWall` | 2655 | involute ribbon (plan view) as an extruded wall from y0 to y0 + h |
| `behind` | 2656 | liquid / gas fills sit a hair behind the metal cut faces |
| `dome` | 2661 |  |
| `ring` | 2693 | crankcase: open front plane at zP[0], motor barrel behind |
| `keep2` | 2777 | tubes: 2nd pass (reversal → front box), 3rd pass (front box → rear smoke box) |
| `nz` | 2790 | mountings: steam outlet / flow, safety valves, gauge glass, feed, blowdown, panel, skid |
| `barrel` | 2824 | horizontal shell-and-tube barrel along x with a cut window in the middle; returns nothing, adds tubes, tube sheets, water boxes |
| `wdots` | 2830 | two-pass water: in low at `side`, back high — drawn just in front of the cut |
| `twinScrew` | 2833 | casing: figure-of-eight, upper half and back kept, front cut |
| `cas` | 2834 |  |
| `shell2` | 2851 |  |
| `cog` | 2870 |  |
| `glow` | 2909 |  |
| `digits` | 2914 | seven-segment figures, height h, centred, facing +z |
| `mover` | 2916 | sampled motion: pos(u) → offset [x,y,z] in the parent frame, rot(u) → angle about axis; scale(u) |
| `turbo` | 2967 | V: exhaust manifold, after-cooler, turbochargers |
| `cabinet` | 3008 | sheet-steel box standing on y0, front open, door hinged on the left |
| `dinRail` | 3012 |  |
| `wire` | 3013 |  |
| `trunking` | 3014 |  |
| `trip` | 3015 |  |
| `igbt` | 3037 | power-semiconductor module on a heatsink, capacitor can, inductor: shared by drives, UPS and solar inverters |
| `capCan` | 3038 |  |
| `choke` | 3039 |  |
| `heatsink` | 3040 |  |
| `pcb` | 3041 |  |
| `boxFan` | 3042 |  |
| `scope` | 3044 | small scope picture of a voltage: kind 'ac' \| 'rect' \| 'dc' \| 'pwm' |
| `vrla` | 3061 | VRLA battery: 2 V per cell, so 12 V = 6 cells; one long side open |
| `sec` | 3070 |  |
| `hvOf` | 3105 |  |
| `postIns` | 3107 | alternating-shed post insulator from y = 0 to h, metal fittings at both ends |
| `hvStand` | 3111 | lattice-free tubular/channel support, top at y = h |
| `opn` | 3115 |  |
| `move` | 3116 |  |
| `col` | 3121 |  |
| `term` | 3123 |  |
| `strands` | 3160 | power and control cables, stripped back step by step so every layer shows |
| `conductor` | 3162 | stranded round conductor, outer radius r, along x from a to b, centre (y, z) |
| `wiresOn` | 3164 |  |
| `glandSimple` | 3190 | junction box: sheet-steel / plastic IP66, or flameproof Ex d with a threaded cover |
| `ribbon` | 3204 |  |
| `bar` | 3207 |  |
| `rails` | 3208 |  |
| `pvCells` | 3231 |  |
| `seg01` | 3267 |  |
| `hollowIns` | 3269 | hollow insulator with alternating sheds along y from 0 to h, outer radius r0 (bottom) → r1 (top) |
| `ribFlange` | 3270 |  |
| `interrupter` | 3275 |  |
| `arcOn` | 3288 | arc from the pin tip to the moving arcing contact, then gas blast |
| `springCoil` | 3293 | outdoor SF6 circuit breaker: live tank (interrupter on top of the insulator) or dead tank (interrupter in an earthed tank) |
| `CBO` | 3294 |  |
| `springDrive` | 3296 | spring drive behind an open door: closing spring, opening spring, charging motor, coils; inner box w × h × d, centre given |
| `shellX` | 3325 | cylindrical shell along x with round openings {x, th (0 = up, towards +z), r}; half = only the z &lt; 0 half with red cut faces |
| `smoothN` | 3331 |  |
| `fluidXh` | 3332 |  |
| `flY` | 3342 | flange pair with barrier insulator; gas-tight = dark, gas-permeable = white |
| `cond` | 3343 |  |
| `es` | 3357 | earthing switches: pins that slide from the earthed wall to the conductor |
| `wtBlade` | 3409 | blade from root (y = 0) to tip (y = L): round root → airfoil, chord along z (rotor plane), twist towards the wind |
| `chute` | 3435 | arc chute: n steel plates with a V slot, stacked along dir 'y' or along x; returns a merged mesh |
| `LVO` | 3436 |  |
| `face` | 3539 |  |
| `rnd3` | 3556 |  |
| `vesP` | 3558 | wall of a vessel with two elliptical heads, from a to b along its axis (tangent lines), closed (r, y) profile; and what fills it |
| `fillP` | 3559 |  |
| `noz` | 3560 |  |
| `band` | 3562 | liquid layer between two heights in a horizontal half shell (z &lt; 0), along x |
| `saddle` | 3563 |  |
| `legs3` | 3564 |  |
| `vMotor` | 3565 |  |
| `crossPlate` | 3567 | plate or ring standing across a horizontal vessel, back half only, between two heights |
| `bed` | 3575 |  |
| `distr` | 3578 |  |
| `hel` | 3632 | the gas turns the same way going down and going up |
| `rAt` | 3633 |  |
| `gearShape` | 3694 | involute spur gear outline (pressure angle 20°), z teeth, module m; returns a THREE.Shape with a tooth centred on +x |
| `holeP` | 3695 |  |
| `gearMesh` | 3697 | gear as a mesh about z, width b; helix = twist over the width (radians) |
| `ballCheck` | 3698 |  |
| `rotor` | 3707 |  |
| `pan` | 3762 |  |
| `nest` | 3792 |  |
| `mod` | 3826 |  |
| `bev` | 3899 |  |
| `wire` | 3920 |  |
| `helix` | 3921 |  |
| `tab` | 3963 |  |
| `track` | 3965 |  |
| `slide` | 3966 |  |
| `stretch` | 3967 |  |
| `show` | 3969 | show a node only while on(spool) is true (glTF cannot change colours, so each colour is its own copy) |
| `oil` | 3972 |  |
| `ring` | 3974 |  |
| `vert` | 3975 |  |
| `open` | 3985 |  |
| `bars` | 4015 | letters and symbols drawn with thin bars, so they are in the file even without labels |
| `letter` | 4016 |  |
| `dots` | 4020 |  |
| `neck` | 4139 |  |
| `warn` | 4213 |  |
| `pid` | 4214 |  |
| `asmOf` | 4222 |  |
| `buildPart` | 4250 |  |
| `routed` | 4264 |  |
| `toW` | 4276 |  |
| `axisName` | 4279 | ports: named connection points on every part |
| `facePorts` | 4280 |  |
| `portsOf` | 4286 |  |
| `centreOf` | 4300 |  |
| `resolveEnd` | 4301 |  |
| `route` | 4311 |  |
| `isWaiting` | 4327 |  |
| `depsOf` | 4328 |  |
| `inRotor` | 4435 |  |
| `own` | 4456 |  |
| `keyList` | 4479 | times in seconds; smooth between keys (ease:"linear" for constant speed); all play in the "Operation" animation (length = last key, or style.cycle) |
| `smooth` | 4480 |  |
| `keyVal` | 4481 |  |
| `keyPose` | 4487 |  |
| `glbInto` | 4525 | imported-model animations: mode per clip run \| moving \| explode (stretched to that animation's length) \| own (kept as its own animation) \| off |
| `lerpHex` | 4552 |  |
| `fluidGeo` | 4555 |  |
| `along` | 4566 | o: { geo, bands:[{u0,u1,mat}], loops, phase, scaleFn(u), wobble:{amp,freq}, orient } |
| `tan` | 4571 |  |
| `uAt` | 4579 |  |
| `makeBands` | 4618 | colour bands along a route: before u0 colour in, from u0 to u1 a gradient in nb steps, after u1 colour out |
| `motionList` | 4630 |  |
| `buildMotion` | 4638 |  |
| `piv` | 4646 |  |
| `turnsOf` | 4652 |  |
| `rotAbout` | 4662 |  |
| `spin` | 4709 |  |
| `P2G.arClip` | 4871 | 'run': flows, fans and valves merged into one 12 s loop. |
| `P2G.addTags` | 4912 | turned to face outward from the model. mode 'full' = "21 · Inlet header", 'num' = "21" plus a legend board beside the model. |
| `srgb` | 4918 |  |
| `texCanvas` | 4920 |  |
| `plate` | 4932 |  |
| `tagMesh` | 4963 |  |
| `boxAt` | 4976 |  |
| `fitFont` | 4995 |  |
| `sh` | 5004 | o.rtl: Arabic board, read from the right; o.short: name only (text before "(" or ":"), so the board stays light |
| `P2G.tagTracks` | 5024 | Position (and show/hide) tracks that carry each baked tag along with its part in `clip`, sampled from the clip itself. |
| `P2G.arWrap` | 5044 | Wrap the model for AR: sitting on the floor (y = 0), centred, scaled so its longest side is `size` metres (0 = real size). |
| `P2G.isTemplate` | 5079 | a conveyor with params.from / params.to is the plant-scale gallery template; without them it is the detailed belt conveyor (B.conveyor) |
| `P2G.expand` | 5080 |  |
| `num` | 5083 |  |
| `W` | 5088 | local -> world (turn about +y, then move) |
| `D` | 5089 | directions |
| `sub` | 5092 |  |
| `route` | 5103 |  |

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
| `examples/directional-valve.json` | 4/3 directional valve moving a hydraulic cylinder |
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
| `examples/worker-closes-valve.json` | Worker closes the valve of a pump |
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
| `src/worker.js` | Worker: a jointed person with continuous skin (63 bones), K's own face, used by the part type "worker". |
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
| `tools/gen_worker.py` | Example "Worker closes the valve of a pump": examples/worker-closes-valve.json (run: python3 tools/gen_worker.py) |
| `tools/i18n/ar/compressed-air.json` |  |
| `tools/i18n/ar/dri-plant.json` |  |
| `tools/i18n/ar/eaf-detailed.json` |  |
| `tools/i18n/ar/eaf-heat-recovery.json` |  |
| `tools/i18n/ar/eaf-operating-cycle.json` |  |
| `tools/i18n/ar/example.json` |  |
| `tools/i18n/ar/ladle-caster.json` |  |
| `tools/i18n/ar/ladle-preheater.json` |  |
| `tools/i18n/ar/plant-q-site.json` |  |
| `tools/i18n/ar/plant-substation.json` |  |
| `tools/layout_glb.js` | Node check for Layout → GLB: node tools/layout_glb.js drawing.dwg out.glb [settings.json] |
| `tools/make_ar.py` | Make the short-link AR pages: ar/&lt;id>/index.html + model.glb (Android and the 3D view) + model.usdz (iPhone, still model), |
| `tools/make_direct.py` | Direct model pages for QR codes: m/&lt;id>/ opens straight on the model, full screen, already running. |
| `tools/make_map.py` | Writes MAP.md: every file, screen element, function and part type of this repository, with line numbers. |
| `tools/make_voice.py` | The guide's spoken sentences. Microsoft neural voices through edge-tts (the engine K used in know3). |
| `tools/tests/README.md` | Browser tests (Playwright, Python) — reference scripts |
| `tools/tests/ar_usdz.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'; N186='/home/claude/work/t186/node_modules/three/' |
| `tools/tests/baked_tags.py` | ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/' |
| `tools/tests/catalogue/README.md` | Part-catalogue tests (HVAC set, 15 Dec 2026) |
| `tools/tests/catalogue/ae.py` | NM='/home/claude/nm/node_modules/three/' |
| `tools/tests/catalogue/dcv_check.js` | 4/3 directional valve: which ports are joined in each spool position, and does the piston follow the pump flow? |
| `tools/tests/catalogue/electrical2_check.js` | checks the counts and speeds that must follow the parameters (run: node electrical2_check.js &lt;path to three.cjs>) |
| `tools/tests/catalogue/fans_check.js` | the fan and the blower must push the gas the right way, the pulsed bags swell one row at a time, the dust stays in the casing |
| `tools/tests/catalogue/genset_check.js` | every rod stays on its crank pin, pistons reach the top when the cylinder fires, order = published firing order |
| `tools/tests/catalogue/node_t.js` | for(const [n,p] of V){const t0=Date.now();const r=P2G.build(THREE,{parts:[Object.assign({id:'x'},p)],flows:{}});let … |
| `tools/tests/catalogue/p.json` |  |
| `tools/tests/catalogue/process_check.js` | checks ratios and counts that must follow the parameters (run: node process_check.js &lt;path to three.cjs> &lt;path to src/model.js>) |
| `tools/tests/catalogue/sheet.py` | jobs=json.load(open(sys.argv[1]));out=sys.argv[2];w,h,c=map(int,sys.argv[3:6]) |
| `tools/tests/catalogue/sheetd.py` | jobs=json.load(open(sys.argv[1]));out=sys.argv[2];w,h,c=map(int,sys.argv[3:6]) |
| `tools/tests/catalogue/t16.py` | with sync_playwright() as p: |
| `tools/tests/catalogue/t18.py` | main page: aliases -> types, build, clips; GLB export; old examples; editor save/undo; phone width |
| `tools/tests/catalogue/t19.py` | with sync_playwright() as p: |
| `tools/tests/catalogue/t22.py` | electrical set: palette, aliases from loose names, GLB export, phone |
| `tools/tests/catalogue/t24.py` | process, utilities and mechanical set: aliases, GLB export and re-import (springs use morph targets), palette, phone |
| `tools/tests/catalogue/variants.py` | def a(n,t,size,**q): V.append([n,{'type':t,'size':size,'params':q}]) |
| `tools/tests/catalogue/variants_process.py` | variants of the process, utilities and mechanical set (same format as variants.py) |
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
| `tools/tests/worker/actions.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/gestures.html` |  |
| `tools/tests/worker/gestures.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/guide.py` | the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/guide_clicks.py` | real clicks: the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/guide_files.py` | NM='/home/claude/wk/nm/node_modules/three/';T6='/tmp/t186/node_modules/three/' |
| `tools/tests/worker/guide_voice.py` | voice and mouth of the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/his_page.py` | NM='/home/claude/wk/nm/node_modules/three/' |
| `tools/tests/worker/iphone_check.py` | F=sys.argv[1];s=Usd.Stage.Open(F);print('times',s.GetStartTimeCode(),s.GetEndTimeCode(),'fps',s.GetTimeCodesPerSecond()) |
| `tools/tests/worker/iphone_make.py` | NM='/home/claude/wk/nm/node_modules/three/';T6='/tmp/t186/node_modules/three/' |
| `tools/tests/worker/iphone_view.html` |  |
| `tools/tests/worker/iphone_view.py` | sys.argv=['x'];src=open('/tmp/tt.py').read();exec(src[:src.index("c=[2.6")]) |
| `tools/tests/worker/jobs.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/pages.py` | NM='/home/claude/wk/nm/node_modules/three/' |
| `tools/tests/worker/view.html` |  |
| `tools/usdz_pack.py` | iPhone AR files: turn the exporter's usdz (one usda + hundreds of small geometry files) into |
| `tools/usdz_shrink.py` | Shrink a three.js USDZ: geometry files .usda -> binary .usdc; model.usda stays text (the phone page edits its ARsize scale).""" |
| `tools/validate.js` | v.validateBytes(buf).then(r=>{const i=r.issues;console.log('errors',i.numErrors,'warnings',i.numWarnings,'infos',i.numInfos,'hints',i.numHints); |
| `tools/worker/README.md` | How the worker is made |
| `tools/worker/body.py` | rng=np.random.default_rng(4) |
| `tools/worker/head.py` | L=np.array(json.load(open('lm.json')));P=L*[1,-1,-1] |
| `valve/directional-valve-4-3.glb` |  |
| `valve/index.html` |  |
| `valve/model.js` |  |
| `voice/ca/comp2.mp3` |  |
| `voice/ca/dryer.mp3` |  |
| `voice/ca/leakL2.mp3` |  |
| `voice/ca/leakL3.mp3` |  |
| `voice/ca/wetrx.mp3` |  |
| `voice/voice.json` |  |
| `worker/head.jpg` |  |
| `worker/index.html` |  |
| `worker/stage.js` | props + scene shared by the viewer and the test pictures |
| `worker/suit.jpg` |  |
| `worker/suit_n.jpg` |  |
| `worker/worker.json` |  |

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
