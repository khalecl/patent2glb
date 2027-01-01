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
| `#exSel` | 171 | select | Example |
| `#bExample` | 171 | button | Open |
| `#bNew` | 171 | button | New empty |
| `#bLay` | 173 | button | Layout → GLB |
| `#bAsm` | 174 | button | Assembly editor |
| `#bAR` | 175 | button | AR on phone |
| `#bGlb` | 176 | button | Download .glb |
| `#app` | 179 | div |  |
| `#bHide` | 186 | button | Hide the panel |
| `#panel` | 188 | aside |  |
| `#drop` | 194 | div | Drop a drawing here |
| `#srcImg` | 195 | img |  |
| `#exThumbs` | 197 | div |  |
| `#photoImg` | 198 | img |  |
| `#fig2Img` | 199 | img |  |
| `#strip` | 201 | div | Loaded drawing sheets |
| `#fDraw` | 202 | input | Add drawings — several images and/or PDFs (they are added to the list) |
| `#pgWrap` | 203 | div |  |
| `#pdfPages` | 203 | input | all, or e.g. 1-5, 7 |
| `#bPages` | 203 | button | Use these pages |
| `#bPaste` | 204 | button | Paste copied picture |
| `#drawCount` | 204 | span |  |
| `#bClear` | 204 | button | Clear drawings |
| `#fPhoto` | 205 | input | Optional photo of the real unit |
| `#aiWho` | 211 | p |  |
| `#rdMode` | 212 | select | What to read |
| `#modeNote` | 218 | p |  |
| `#unitBox` | 219 | div |  |
| `#unitSel` | 220 | select | Unit to detail (any part of the current model — also examples and imported .glb) |
| `#unitGhost` | 221 | input | Turn the unit's block into a faint outline |
| `#unitInfo` | 222 | p |  |
| `#notes` | 224 | textarea | e.g. the patent description: “a coil 11 between an inlet header 21 and an exit header 22 … |
| `#hints` | 225 | textarea | e.g. exhaust and fresh air sections side by side; heat pipes at 45°; unit about 3 m long |
| `#reader` | 226 | select | Reader |
| `#nvBox` | 227 | div |  |
| `#nvProv` | 228 | select | Provider |
| `#nvNote` | 229 | p |  |
| `#nvBase` | 230 | input | Base URL |
| `#nvKey` | 231 | input | API key (kept only in this browser) |
| `#nvPick` | 232 | select | Choose a model |
| `#nvModel` | 233 | input | Model name (filled by the list; you can also type one) |
| `#nvModel2` | 234 | input | e.g. a strong text model from the same provider |
| `#bNvModels` | 235 | button | List models |
| `#bNvTest` | 235 | button | Test connection |
| `#bRead` | 238 | button | Read drawing with Claude |
| `#bFix` | 238 | button | Fix it |
| `#bStop` | 238 | button | Stop |
| `#autoFix` | 239 | input | After reading, run one “Fix it” round automatically when there are checks |
| `#aiStatus` | 240 | div |  |
| `#legWrap` | 241 | details |  |
| `#legText` | 241 | textarea |  |
| `#legFlow` | 241 | textarea | What flows where |
| `#bLegRun` | 241 | button | Make parts list from this legend |
| `#ansWrap` | 242 | details |  |
| `#ansInfo` | 242 | p |  |
| `#ansText` | 242 | textarea |  |
| `#bUseAns` | 242 | button | Use this answer |
| `#pNote` | 248 | div | Built-in reading of US 3,910,236 — no AI call. Edit any cell, then Build 3D. |
| `#fJson` | 249 | input | Open parts JSON |
| `#bAdd` | 249 | button | Add part |
| `#bBuild` | 249 | button | Build 3D |
| `#checks` | 251 | div |  |
| `#tbl` | 252 | table |  |
| `#flows` | 253 | textarea |  |
| `#raw` | 254 | textarea |  |
| `#bRaw` | 254 | button | Apply JSON |
| `#bCopy` | 254 | button | Copy JSON |
| `#lookTitle` | 279 | h2 | Look &amp; flows |
| `#sXray` | 282 | input | X-ray: see-through casings, ducts, pipes |
| `#sExplodeV` | 283 | span | Exploded view distance |
| `#sExplode` | 283 | input |  |
| `#sSpeed` | 284 | select | Flow speed |
| `#sReset` | 285 | button | Reset look to defaults |
| `#sFinishes` | 287 | div |  |
| `#sFlows` | 288 | div |  |
| `#sMotions` | 294 | div |  |
| `#mAddPart` | 294 | select | Part to animate |
| `#mAddType` | 294 | select | Motion type |
| `#mAdd` | 294 | button | Add motion |
| `#stage` | 298 | section | 3D viewer |
| `#legend` | 299 | div |  |
| `#gCap` | 300 | div |  |
| `#gText` | 300 | p |  |
| `#gPrev` | 300 | button | ◀ |
| `#gPause` | 300 | button | ❚❚ |
| `#gNext` | 300 | button | ▶ |
| `#gSnd` | 300 | button | 🔊 |
| `#gLang` | 300 | select | Language of the guide |
| `#gVid` | 300 | button | 🎬 |
| `#gDir` | 300 | button | 🎥 |
| `#walkPad` | 301 | div | Walk controls |
| `#mTitle` | 303 | b | Economizer |
| `#mStats` | 303 | span | — |
| `#topicRow` | 303 | label | Show only: |
| `#topicSel` | 303 | select | Show only one topic of this model |
| `#selBar` | 303 | div |  |
| `#selName` | 303 | b | Selected: |
| `#bSelFocus` | 303 | button | Centre |
| `#tFollow` | 303 | input | Follow |
| `#bAlone` | 303 | button | This part alone |
| `#bWhole` | 303 | button | Back to whole model |
| `#bSelX` | 303 | button | × |
| `#bJson` | 305 | button | Parts JSON |
| `#tGuide` | 308 | input |  |
| `#gLab` | 308 | span | Guide person |
| `#hallChip` | 308 | label | Shows or hides the building around the machines |
| `#tHall` | 308 | input | Hall |
| `#anims` | 308 | div |  |
| `#wfLab` | 311 | span | Water flow |
| `#tLabels` | 315 | input | Labels |
| `#tWalk` | 316 | input | Walk inside |
| `#tWire` | 317 | input | Wireframe |
| `#tXray` | 318 | input | X-ray |
| `#tGlbLabels` | 319 | input | Labels in .glb |
| `#bFit` | 320 | button | Reset view |
| `#bStatus` | 322 | div |  |
| `#asm` | 326 | div |  |
| `#asmTitle` | 328 | h2 | Assembly editor |
| `#aReset` | 330 | button | Start over |
| `#aApply` | 330 | button | Send to main view |
| `#aClose` | 330 | button | Close |
| `#aAddSel` | 336 | select | Component to add |
| `#aAdd` | 336 | button | Add |
| `#aFile` | 337 | input | Add files — parts JSON from this tool, or any .glb model |
| `#aList` | 338 | div |  |
| `#aSelBox` | 340 | section |  |
| `#aSelTitle` | 341 | h3 | Selected |
| `#aSel` | 342 | div | Nothing selected. |
| `#aCA` | 347 | select |  |
| `#aPA` | 347 | select | A's point |
| `#aCB` | 348 | select | B (moves) |
| `#aPB` | 348 | select | B's point |
| `#aGap` | 349 | input | Gap (m) |
| `#aTurn` | 349 | input | Turn B to face A |
| `#aSnap` | 350 | button | Snap B to A |
| `#aDia` | 350 | input | Pipe Ø (m) |
| `#aPipe` | 350 | button | Pipe A → B |
| `#aLinks` | 351 | div |  |
| `#aStatus` | 353 | p |  |
| `#asmView` | 355 | div |  |
| `#aMove` | 357 | button | Move |
| `#aRot` | 357 | button | Turn |
| `#aSnapOn` | 357 | input | Snap 0.05 m / 15° |
| `#aGroup` | 358 | button | Group |
| `#aUngroup` | 358 | button | Ungroup |
| `#aFloor` | 358 | button | Sit on floor |
| `#aDup` | 358 | button | Duplicate |
| `#aDel` | 358 | button | Remove |
| `#aFit` | 358 | button | Frame all |
| `#aPrev` | 360 | select | Preview animation |
| `#lay` | 365 | div |  |
| `#layTitle` | 367 | h2 | Layout → GLB |
| `#lProj` | 368 | input | Project name |
| `#lNew` | 368 | button | New / clear |
| `#lSaveP` | 368 | button | Save |
| `#lSaveAs` | 368 | button | Save as… |
| `#lOpenP` | 368 | button | My projects |
| `#lDirty` | 368 | span |  |
| `#lAsm` | 369 | button | Open in Assembly editor |
| `#lGlb` | 369 | button | Download .glb |
| `#lBld` | 369 | button | Add to building |
| `#lClose` | 369 | button | Close |
| `#lFile` | 376 | input | Add DWG or DXF files, and scanned plans of the same floor (PDF, JPG, PNG). They are read … |
| `#lDrawings` | 377 | div |  |
| `#lCrop` | 381 | b | — |
| `#lBox` | 382 | button | Draw the area |
| `#lAuto` | 382 | button | Automatic |
| `#lFitPlan` | 382 | button | Fit plan |
| `#lUnit` | 383 | select | Drawing unit |
| `#lUnitNote` | 384 | p |  |
| `#lCeil` | 388 | input | Ceiling |
| `#lDuct` | 388 | input | Bottom of ducts |
| `#lSlab` | 389 | input | Slab above |
| `#lCut` | 389 | input | Cut walls at (0 = full) |
| `#lHsock` | 390 | input | Sockets |
| `#lHsw` | 390 | input | Switches |
| `#lHcall` | 390 | input | Fire call points |
| `#lHexit` | 390 | input | Exit signs on walls |
| `#lHdoor` | 390 | input | Door height |
| `#lLayerNote` | 394 | p |  |
| `#lFilter` | 395 | input | Find a layer |
| `#lLayers` | 396 | div |  |
| `#lBuild` | 399 | button | Build 3D |
| `#lWarn` | 400 | ul |  |
| `#lStatus` | 410 | p |  |
| `#lPlanWrap` | 413 | div |  |
| `#lPlan` | 413 | canvas | Plan of the drawing |
| `#lEmpty` | 414 | div |  |
| `#lFile2` | 417 | input | Choose DWG, PDF or picture files |
| `#lSample` | 417 | button | No DWG at hand? Try the sample floor |
| `#lView` | 420 | div |  |
| `#lLegend` | 421 | div |  |
| `#lTabPlan` | 422 | button | Plan |
| `#lTab3d` | 422 | button | 3D |
| `#lLook` | 422 | span |  |
| `#lExplode` | 424 | input | Exploded by trade |
| `#lAir` | 424 | input | Flow |
| `#lCeilOn` | 425 | input | Ceiling |
| `#lLabels` | 425 | input | Tags &amp; rooms |
| `#lStats` | 426 | span |  |
| `#lPrj` | 435 | dialog |  |
| `#lPrjT` | 436 | h2 | My projects |
| `#lPrjX` | 436 | button | Close |
| `#lPrjL` | 438 | div |  |
| `#lPrjF` | 439 | input | Open a project file |
| `#lPrjS` | 439 | span |  |
| `#lBd` | 441 | dialog |  |
| `#lBdT` | 441 | h2 | Add this floor to the building |
| `#lBdC` | 441 | select | Building |
| `#lBdN` | 441 | input | Floor number |
| `#lBdL` | 441 | input | Floor level in metres (leave empty if you do not know it) |
| `#lBdE` | 441 | p |  |
| `#lBdGo` | 441 | button | Add to building |
| `#lBdX` | 441 | button | Cancel |
| `#lAsk` | 442 | dialog |  |
| `#lAskT` | 442 | h2 |  |
| `#lAskP` | 442 | p |  |
| `#lAskN` | 442 | label | Name |
| `#lAskI` | 442 | input | Name |
| `#lAskB` | 442 | div |  |
| `#arDlg` | 443 | dialog |  |
| `#arTitle` | 445 | h2 | Put it on your table |
| `#arLabels` | 450 | select | Labels in AR |
| `#arSize` | 451 | select | Size on the table |
| `#arPhone` | 452 | div |  |
| `#arGo` | 452 | button | Prepare AR |
| `#arMV` | 452 | div |  |
| `#arDesk` | 453 | div |  |
| `#qrBox` | 453 | div |  |
| `#qrNote` | 453 | p |  |
| `#qrUrl` | 454 | input | Link for the phone |
| `#qrCopy` | 454 | button | Copy link |
| `#arUsdz` | 455 | button | Download .usdz |
| `#arGlb` | 455 | button | Download AR .glb |
| `#arStatus` | 456 | p |  |
| `#example-data` | 460 | script | /*EXAMPLE*/ |
| `#example2-data` | 461 | script | /*EXAMPLE2*/ |
| `#example3-data` | 462 | script | /*EXAMPLE3*/ |
| `#example4-data` | 463 | script | /*EXAMPLE4*/ |
| `#example5-data` | 464 | script | /*EXAMPLE5*/ |
| `#example6-data` | 465 | script | /*EXAMPLE6*/ |
| `#example8-data` | 466 | script | /*EXAMPLE8*/ |
| `#examplesx-data` | 467 | script | /*EXAMPLESX*/ |
| `#arpages-data` | 468 | script | /*ARPAGES*/ |
| `#example7-data` | 469 | script | /*EXAMPLE7*/ |
| `#promptex-data` | 470 | script | /*PROMPTEX*/ |

### src/ae.html

| Id | Line | Tag | Text |
|---|---|---|---|
| `#app` | 248 | div |  |
| `#snapOn` | 255 | input | Snap |
| `#undo` | 256 | button | ↶ |
| `#redo` | 256 | button | ↷ |
| `#showMenu` | 259 | details |  |
| `#showAll` | 268 | button | Show all hidden parts |
| `#cleanBtn` | 271 | button | ⤢ Clean view |
| `#fileMenu` | 272 | details |  |
| `#exList` | 277 | div |  |
| `#sendBack` | 285 | button | Send to Patent2GLB |
| `#count` | 290 | span |  |
| `#regroup` | 290 | button | Re-sort families |
| `#find` | 291 | input | Find a part |
| `#tree` | 292 | div |  |
| `#stage` | 295 | section | 3D view |
| `#pal` | 296 | div | Palette |
| `#fly` | 297 | div |  |
| `#cube` | 298 | div | Click a face to look from that side |
| `#chips` | 299 | div |  |
| `#isoBar` | 300 | div |  |
| `#isoTxt` | 300 | span | Showing one part |
| `#isoExit` | 300 | button | Show all (Esc) |
| `#hidBar` | 301 | div |  |
| `#hidTxt` | 301 | span |  |
| `#hidShow` | 301 | button | Show all |
| `#linkHint` | 302 | div |  |
| `#linkTxt` | 302 | span |  |
| `#linkCancel` | 302 | button | Cancel (Esc) |
| `#measBar` | 303 | div |  |
| `#measTxt` | 303 | span |  |
| `#measClear` | 303 | button | Clear |
| `#cleanBar` | 304 | div |  |
| `#cleanExit` | 304 | button | Back (Z) |
| `#link` | 306 | div |  |
| `#cut` | 307 | div |  |
| `#clip` | 308 | select | Play an animation |
| `#proj` | 311 | button | Flat |
| `#frame` | 311 | button | Frame |
| `#tlBtn` | 311 | button | ⏱ Timeline |
| `#empty` | 313 | div |  |
| `#emptyEx` | 316 | button | Add an example |
| `#tl` | 318 | div |  |
| `#toast` | 319 | div |  |
| `#props` | 321 | div |  |
| `#tip` | 324 | div |  |
| `#myIn` | 325 | input |  |
| `#fileIn` | 326 | input |  |
| `#types-doc` | 327 | script | /*TYPESDOC*/ |
| `#pal-def` | 328 | script | /*PALDEF*/ |

## 5. Part types (`src/model.js`)

### 159 types

| Type | Line of `B.<type>` | Description, size and settings (full text: `TYPES_DOC`) |
|---|---|---|
| `acb` | 3483 | low-voltage air circuit breaker, front +z, pos = floor of the compartment; params {poles: 3\|4, amps: 1600, drawout:true\|false, cutaway}. Moving parts: trips, draws out, spring is … |
| `ahu` | 2379 | air-handling unit made of sections in a row, air flows along +x, size [width z, casing height, total length (optional)]; pos = floor centre; params {sections: ordered list of … |
| `air_dryer` | 3877 | compressed-air dryer, size [height], pos = floor centre; params {kind:"desiccant"\|"refrigerated"}. Desiccant: two towers change over. Ports in, out. |
| `air_duct` | 2513 | straight air duct along x, pos = centre, with a window that shows the air; params {shape:"rect"\|"round"\|"flex", insulation: thickness m, window:true\|false, drop: height lost by a flex … |
| `air_separator` | 2854 | tangential air and dirt separator, half section, size [pipe outside diameter]; pos = floor centre. Running: water swirls, bubbles rise to the vent. Ports in (high, −x), out (low, +x), … |
| `air_terminal` | 2613 | diffuser or grille; params {kind:"square"\|"round"\|"linear"\|"swirl"\|"supply_grille"\|"return_grille"\|"jet", neck: duct connection diameter, slots (linear, 2), plenum:true, … |
| `array` | 472 | copies of one part. params {of:{type, size, params, pos}, count, and radius + axis (ring, e.g. combustor cans, bolts) or step:[dx,dy,dz] (row)}. |
| `arrow` | 4530 | flow arrow; size [length]; params {dir:"+y" or [x,y,z], kind:"gas"\|"water"\|"air" or a fluid kind}. |
| `bag_belt` | 4365 |  |
| `bag_pallet` | 4374 |  |
| `baghouse` | 3804 | pulse-jet bag filter for dusty gas, open to the front, size [length, total height, width], pos = floor centre; params {rows, bags (per row), duct: gas duct diameter, inletY, … |
| `ball_mill` | 4338 | two-chamber ball mill along x, size [diameter, length], pos = floor centre; params {height: axis height, open:"front"\|"back", cutaway}. Ports feed, out, air. |
| `battery` | 3109 | lead-acid (VRLA) battery cut open, size [w,h,d] optional; params {volts: 2\|4\|6\|12 (one cell for each 2 V), cutaway}. Ports plus, minus. |
| `bearing` | 3912 | rolling bearing on a shaft along x, quarter cut, size [bore, outside diameter, width]; params {kind:"ball"\|"roller"\|"pillow_block", balls: number, shaft:true\|false, cutaway}. pos = … |
| `bellows` | 1762 | metallic expansion joint between flanges; size [pipe OD, overall length]; params {convolutions, tieRods:true}. Ports in, out. |
| `belt` | 1082 | belt or chain drive between two parallel shafts along z (driver at −x, driven at +x); size [centre distance, driver diameter, driven diameter]; params … |
| `blade_row` | 451 | ring of twisted blades. params {axis, count, hub, tip (radii), chord, twist, stagger, thickness, rotor:false for stator vanes, hot:true for turbine blades, shroud}. Compressor and turbine … |
| `blending_pile` | 4219 | stockpile with stacker and bridge reclaimer along x, size [length, width, height]. Ports in, out. |
| `blower` | 374 | centrifugal fan / blower: spiral casing, backward-curved wheel, motor; size [casing size, width]; pos = shaft centre; params {axis:"x"\|"y"\|"z" (shaft), base: height of the shaft above … |
| `boiler` | 4508 | lying drum; size [diameter, overall length]; pos = centre; params {axis, kind:"shell" (boiler shell with burner) \| "drum" (steam drum) \| "accumulator" (Ruths steam accumulator), … |
| `bolt` | 959 | size [nominal diameter, length]; params {head:"hex"\|"socket"\|"none" (stud), nut:true, washer:true\|"head"\|"both", grip (head to joint face)}; axis +y, head on top, pos = middle of the … |
| `box` | 348 | size [w,h,d] controllers, transducers, control boxes; params {dial:true\|false}. With {plain:true, material:"steel"\|"dark"\|"box"} for platforms, roofs, partitions, filters, plates. |
| `bucket_elevator` | 4259 | size [height]; params {dir: 1 \| -1 (feed at +x, discharge at -x), content}. Ports feed, discharge. |
| `bucket_trap` | 2026 | inverted-bucket steam trap, half section (red cut faces), size [pipe bore]; params {cutaway:"half"\|"none"}. Running: bucket sinks (valve open, condensate out) → steam floats it (valve … |
| `busbar` | 3185 | params {kind:"tubular" (outdoor, three phases on post insulators; size [length]; kv, support, diameter) \| "flat" (low-voltage copper bars L1 L2 L3 N PE with bolted joint; size [length, … |
| `cable_drum` | 3265 | cable drum on jacks, size [flange diameter, width]; params {cable_diameter, layers, material:"wood"\|"steel", stand:true\|false}. Turns, layers and length are calculated. Port cable. |
| `cable_gland` | 3222 | gland for steel-wire-armoured cable, cut open, size [thread size in metres, 0.025 = M25]; enclosure wall at x = 0, cable towards +x. Ports cable, cores. |
| `cable_tray` | 3242 | cable support, pos = centre of the bottom, along x; params {kind:"ladder"\|"perforated"\|"basket"\|"trunking", shape:"straight"\|"elbow"\|"riser"\|"tee", cables: number, … |
| `cap` | 1755 | pipe cap (ellipsoidal); size [pipe OD]; port in (−x). |
| `capacitor_bank` | 1632 | automatic power-factor correction cubicle (controller, step contactors, capacitor cans, detuning reactors); size [w,h,d]; params {steps, kvar (per step), reactors:false}. Port supply. |
| `casing` | 233 | size [w,h,d] walls around a coil; params {wall, openFront:true}. |
| `chiller` | 2865 | complete water chiller, size [length]; pos = floor centre; params {kind:"screw"\|"centrifugal"\|"air_cooled", cutaway:true\|false}. Screw and centrifugal are water-cooled (evaporator + … |
| `contactor` | 1359 | IEC 3-pole contactor (default 45 × 85 × 100 mm); params {overload:true (thermal overload relay below), rail:false (no DIN rail)}. Ports line, load. Pulls in in the moving-parts animation. |
| `conveyor` | 1008 | detailed belt conveyor (head drive pulley at +x, tail at −x, belt top at pos); size [length, belt width, height of the belt above the floor]; params {load:"boxes"\|"bulk"\|"none", trough … |
| `cooling_tower` | 2140 | mechanical induced-draught cooling tower, size [width x, depth z, height]; params {kind:"counterflow"\|"crossflow", eliminator:"blade"\|"cellular", cutaway:true\|false, turns}. pos = … |
| `crane` | 4392 | electric overhead travelling crane (runway beams on columns along z, bridge girders across x, trolley, hoist, hook); size [span, rail height, runway length]; params {capacity (t), … |
| `current_transformer` | 3531 | low-voltage CT, conductor along z; params {kind:"moulded"\|"split_core"\|"ring", amps (primary), cutaway}. Ports s1, s2. |
| `cyclone` | 3670 | gas cyclone (dust collector), size [body diameter], all other sizes follow the Stairmand high-efficiency proportions; pos = floor centre; params {cutaway}. Ports in, out, dust. |
| `cylinder` | 3951 | hydraulic or pneumatic cylinder, half section, size [bore, stroke], along x, pos = floor; params {kind:"hydraulic"\|"pneumatic"}. Running: the piston moves out and back. Ports port_a, … |
| `damper` | 2573 | duct damper, pos = centre, air along +x; params {kind:"volume"\|"motorized"\|"fire"\|"smoke"\|"backdraft", shape:"rect"\|"round", blades:"opposed"\|"parallel", wall:true\|false (fire-rated … |
| `deaerator` | 3846 | spray and tray deaerator on its storage tank, half section, size [tank diameter, tank length], pos = floor centre. Ports water_in, steam_in, vent, feedwater. |
| `decanter` | 3785 | decanter centrifuge with see-through bowl and screw conveyor, size [bowl diameter, bowl length], pos = floor centre. Ports feed, liquid_out, solids_out. |
| `directional_valve` | 3995 | 4/3 hydraulic directional control valve, tandem centre (P to T, A and B closed), spring centred, two solenoids, half section; size [body length 0.27], pos = floor; params {circuit:true … |
| `disconnector` | 3157 | outdoor disconnector (isolator) with earth switch, current along x, poles along z, pos = ground; params {kv, kind:"centre_break"\|"double_break", poles: 3\|1, earth_switch:true\|false, … |
| `distribution_board` | 3062 | final distribution board, door open, size [width, height, depth] optional, pos = centre of the bottom; params {kind:"tpn" (three-phase, MCBs both sides of vertical busbars, 4-pole MCCB … |
| `drill_rig` | 4149 | crawler blast-hole drill, size [mast height 9]; pos = ground. excavator: hydraulic excavator, size [track length 6.4]; params {dig, dump: angles about y, passes, until: share of the story}. |
| `duct` | 222 | size [w,h,d], thin open sheet duct; gas flows along it. |
| `duct_fitting` | 2539 | duct fitting, inlet end at pos, air enters along +x; params {kind:"elbow"\|"tee"\|"wye"\|"reducer"\|"transition"\|"offset"\|"cap", shape:"rect"\|"round", angle (elbow), radius, vanes:true … |
| `dynamic_separator` | 4351 | cage separator for powder, size [cage diameter], pos = coarse outlet. Ports feed, air, fines, coarse. |
| `earthing_grid` | 3193 | buried earthing grid with rods in a cut block of soil, size [width, depth], pos = bottom of the block; params {spacing (3), depth (0.6), rod_length (3)}. Running: fault current spreads … |
| `effect` | 555 | living fire, smoke, water and similar; pos = where it starts (bottom of the fire, nozzle, or pool level); size [length or height, width]; params {kind:"flame"\|"fire"\|"smoke"\|"steam" … |
| `elbow` | 1718 | butt-weld elbow; size [pipe OD]; params {angle:90\|45\|any, radius:"long" (1.5 × NPS) \| "short" \| metres, ends:"weld"\|"flanged", insulation (m)}. Inlet at pos flowing +x, turns towards … |
| `energy_meter` | 3142 | power / energy meter with three ring CTs; params {kind:"panel" (96 × 96 mm) \| "din", ct:true\|false, reading:"0482.6"}. |
| `excavator` | 4158 |  |
| `expansion_tank` | 2843 | closed expansion tank, half section, size [diameter, height], pos = floor centre; params {kind:"bladder"\|"diaphragm", cutaway}. Running: water expands into the tank and compresses the … |
| `expansion_valve` | 2757 | thermostatic expansion valve (TXV), half section, size [liquid connection diameter 0.012]; power head, diaphragm, transmission plate, push rods, valve core, adjusting spring and screw, … |
| `extrude` | 440 | flat outline with thickness. params {outline:[[x,y],…], holes:[[[x,y],…]], circles:[[cx,cy,r]], depth, axis}. Plates, flanges, brackets, base plates. |
| `fan` | 357 | axial fan; size [diameter]; params {axis, blades}. |
| `fcu` | 2671 | fan-coil unit; params {kind:"horizontal"\|"cassette", rows (3), cutaway:true\|false}. horizontal (ceiling concealed): size [width z], pos = centre, air along +x; filter, centrifugal fans, … |
| `feed_bin` | 4237 | bin with weigh-belt feeder, size [width, height]; params {content:"limestone"\|"clay"\|"sand"\|"iron"\|"clinker"\|"gypsum"\|"coal", name}. Ports in, out. |
| `feedwater_heater` | 3856 | closed high-pressure feedwater heater, half section, with desuperheating, condensing and drain-cooling zones, size [length], pos = floor centre. Ports steam_in, drains_in, drain_out, … |
| `filter_drier` | 2795 | refrigerant filter-drier along x, half section, size [pipe diameter 0.016]. Ports in, out. |
| `filter_vessel` | 3683 | liquid filter, size [diameter], pos = floor centre; params {kind:"cartridge"\|"bag"\|"sand", cutaway}. Ports in, out. |
| `fin_fan_cooler` | 3696 | air-cooled heat exchanger, size [tube length, width], pos = ground centre; params {draft:"forced"\|"induced", fans: 1–4, rows: 2–8}. The number of tubes follows the width and the rows. … |
| `finned_coil` | 244 | finned tube bank. size [straight tube length along X, vertical span from first to last pass, depth span of parallel circuits]; params {passes, circuits, tubeOD, finOD, finPitch, stub (tube … |
| `fire_tube_boiler` | 2811 | three-pass wet-back fire-tube package boiler, half section, burner at −x, size [shell diameter, shell length]; pos = floor centre; params {medium:"steam"\|"hot_water", fuel:"gas"\|"oil", … |
| `flame` | 541 | burner or combustor flame; size [length, diameter]; params {dir, fuel:"gas"\|"oil"\|"hydrogen"\|"flare", sparks}. Put flames inside combustor cans (array with the same radius), furnaces, … |
| `flange` | 1694 | ASME B16.5 flanged joint at pos, flow along x; size [pipe OD]; params {kind:"weld_neck"\|"slip_on"\|"blind"\|"spectacle", class:150\|300\|600, pair:true (mating flange, gasket, stud … |
| `flowmeter` | 1906 | in-line flow meter between flanges with transmitter head; size [pipe OD]; params {kind:"magnetic"\|"vortex"\|"turbine"\|"coriolis"}. Ports in, out. |
| `gauge` | 1862 | Bourdon pressure gauge on a root valve; pos = process connection, dial faces +z; size [dial diameter]; params {max, unit:"bar", reading (0–1), valve:true, siphon:false (steam)}. Port … |
| `gear` | 1944 | spur gear; size [pitch diameter, face width]; params {teeth (20), axis:"x"\|"y"\|"z" (shaft direction, default z), bore, offset (degrees, turns the teeth so a pair meshes), turns}. Ports … |
| `gear_pair` | 3936 | worm gear or bevel gears on bearings, size [wheel diameter], pos = floor; params {kind:"worm"\|"bevel", teeth: wheel teeth, starts: 1–4 (worm), pinion: pinion teeth (bevel)}. Ports input, … |
| `gearbox` | 3923 | helical gearbox with the cover off, size [centre distance of the last stage], pos = floor; params {stages: 2\|1, teeth:[z1, z2, z3, z4], turns}. The ratio follows the tooth numbers. Ports … |
| `genset` | 2970 | diesel generator set, engine along x, radiator at −x, alternator at +x; size [] (real size comes from the cylinders); pos = floor centre under the engine; params {cylinders: 4\|6 (in line) … |
| `gis_bay` | 3380 | gas-insulated switchgear, one double-busbar cable bay 0.8 m wide, depth along x, pos = floor; params {kv, cutaway}. Put bays next to each other along z every 0.8 m. Moving parts: breaker, … |
| `glb` | 4575 |  |
| `grate_cooler` | 4322 | kiln hood and clinker cooler, size [grate length, width]; params {kiln_y: axis height of the kiln outlet, kiln_d}. Ports tertiary, exhaust, clinker. |
| `header` | 294 | size [length, diameter]; params {axis:"x"\|"y"\|"z"}. |
| `heat_exchanger` | 1475 | shell-and-tube (horizontal along x, channel at −x); size [length, shell diameter]; params {passes:1\|2\|4, baffles, flows:false to hide its own flows}. Ports tube_in, tube_out, shell_in, … |
| `heat_pump` | 3892 | air-to-water heat pump, front open, size [width], pos = floor centre; params {mode:"heating"\|"cooling"}. Ports water_in, water_out. |
| `hrsg` | 3866 | heat recovery steam generator behind a gas turbine, open side, size [length], gas flows along +x, pos = ground centre. Ports gas_in, gas_out, feedwater, steam_out. |
| `impact_crusher` | 4200 | tipping hopper, plate feeder and impact crusher, size [height of the hopper edge 8]; pos = floor centre of the hopper. Ports feed, discharge. |
| `junction_box` | 3235 | params {kind:"ip66"\|"exd" (flameproof, threaded cover), terminals, glands, material:"steel"}; size [width, height, depth] (exd: [diameter]). Moving parts: the cover closes. |
| `kettle_reboiler` | 3710 | kettle reboiler (TEMA K) with U-tube bundle, weir and vapour space, size [bundle shell diameter, shell length], pos = floor centre; params {cutaway}. Ports steam_in, condensate, feed, … |
| `level_gauge` | 1928 | magnetic level gauge (float chamber, red/white flaps) beside a vessel; size [centre-to-centre height]; params {level (0–1)}. Side connections point −z; ports nozzle_top, nozzle_bottom. |
| `light_fitting` | 3296 | LED light; params {kind:"panel"\|"batten"\|"highbay"\|"flood"\|"street"\|"bulkhead"\|"downlight"\|"exit", beam:true\|false}; size: panel [width, length], batten [length], highbay / … |
| `louver` | 401 | louver/damper with pivoted vanes; size [width, height, depth]; params {facing:"+x" etc. (air flow direction through it), blades, angle}. |
| `mccb` | 3508 | moulded-case circuit breaker, front +z, line side up, pos = bottom edge; params {poles: 1\|2\|3\|4, amps: 250, cutaway:true (last pole open), exploded:true\|false}. Ports line_L1…, … |
| `motor` | 792 | electric motor (TEFC induction). params {frame: IEC frame such as "132M", "160L", "250M" — or kw: rated power, mount:"foot"\|"flange"\|"vertical"}. pos = shaft centre (vertical: flange … |
| `nut` | 988 |  |
| `orifice` | 1888 | orifice plate between class 300 orifice flanges with flange taps; size [pipe OD]; params {beta (0.2–0.75)}. Ports in, out, tap_high, tap_low. |
| `packed_column` | 3614 | packed column, cut open, size [diameter, height], pos = bottom of the skirt; params {packing:"structured"\|"random", beds: 1–4, cutaway}. Distributors, support and hold-down grids, … |
| `palletizer` | 4377 |  |
| `pd_pump` | 3745 | positive-displacement pump, opened, size [port diameter], pos = floor centre; params {kind:"gear"\|"lobe"\|"progressive_cavity"\|"diaphragm" (metering), teeth (gear, 12), lobes (2–4)}. … |
| `pipe` | 300 | size [diameter]; params {from, to, via, material:"pipe"\|"hot"\|"signal"\|"air", flanges:true\|false}. "signal" for electrical lines, "air" for pneumatic lines. |
| `piston` | 1250 | working reciprocating engine — use it for a whole ENGINE (diesel or petrol) rather than a plain box (cylinders in a row along x, crank along x, pistons up +y); size [bore, stroke]; params … |
| `plate_hx` | 1522 | plate heat exchanger; size [plate width, plate height, pack length]; params {plates}. Ports hot_in, hot_out, cold_in, cold_out (route side:"hot"\|"cold"). |
| `plc_panel` | 3125 | PLC control panel, door open, size [width, height, depth], pos = centre of the bottom; params {io: number of I/O cards (8)}. Ports supply, field. |
| `post_insulator` | 3152 | outdoor post insulator, size [height] optional, pos = base; params {kv: 11\|33\|69\|132\|230\|380, material:"porcelain"\|"silicone"}. Height follows the IEC 60273 series. Ports top, base. |
| `power_cable` | 3209 | cable stripped back layer by layer along x; params {kind:"lv" (cores 1–5, armour:true\|false)\|"mv_1c"\|"mv_3c"\|"hv_1c"\|"control" (cores 2–37)}; size [outside diameter, length]. Ports … |
| `preheater_tower` | 4280 | cyclone preheater with calciner and kiln inlet, pos = ground centre; params {stages: 3-6}. Ports kiln, gas_out, tertiary, meal_in, fuel. |
| `prop` | 4557 | a ready-made real object at its true size, for the surroundings of a machine (safety, handling, tools); size [] (or [height in m]), pos = floor under its middle, front looks to +z; params … |
| `pump` | 659 | centrifugal pump. params {kind:"end_suction" (single stage, volute, ISO 2858 / API OH1) \| "ring_section" (multistage, stage casings clamped by tie bolts, balance drum) \| "split_case" … |
| `pv_array` | 3276 | solar; params {kind:"table" (modules on purlins and piles; rows, cols, tilt, clearance) \| "module" (one 144-half-cell module, layers pulled apart; exploded:true\|false)}; modules are … |
| `pv_inverter` | 3289 | solar string inverter (100 kW class), cover off; size [width 1.05]; params {mppt: number of MPPT inputs (10)}. Ports dc_in, ac_out. |
| `quarry` | 4131 | limestone quarry with benches, faces to +z, size [length x, depth z], pos = middle of the foot; params {benches (3), bench_height (10), base: height of the working floor (8), floor: share … |
| `radiator` | 4458 | vehicle or engine radiator: finned core between two tanks, air passes through its face (+z front); size [width, height, core thickness]; params {tanks:"top" (default) \| "side", cap, … |
| `receiver` | 2784 | liquid refrigerant receiver, half section, size [diameter, length or height]; params {horizontal:true\|false, cutaway}. pos = floor centre. Ports in, out. |
| `reducer` | 1744 | size [large OD, small OD, length]; params {kind:"concentric"\|"eccentric", flat:"top"\|"bottom" (eccentric: top flat on pump suctions)}. Large end at −x; ports large, small. |
| `refrigerant_compressor` | 2701 | refrigeration compressor, half section; scroll ports suction and discharge both at −x (discharge higher); params {kind:"scroll"\|"reciprocating", cutaway:"half"\|"none"}. scroll: size … |
| `revolve` | 417 | round part turned about an axis. params {axis:"x"\|"y"\|"z", stations:[[axial position, outer radius, inner radius (0 = solid)], …] — positions relative to pos —, cutaway: degrees removed … |
| `roller_mill` | 4244 | vertical roller mill with separator (raw mill, coal mill), opened, size [table diameter]; params {fuel:true for coal, cutaway}. Ports feed, gas_in, gas_in2, gas_out. |
| `rotary_kiln` | 4305 | along +x, falling to the outlet, size [diameter, length], pos = ground below the inlet; params {height: axis at the inlet, slope (%), turns, stations:[share of the length], flame, … |
| `rotary_packer` | 4358 | rotary bag filling machine; params {spouts (8), turns}. Ports cement, bags. bag_belt: belt with cement bags; params {points:[[x,y,z],...], bags: number per story, legs: true, false or the … |
| `safety_valve` | 2072 | spring-loaded safety / relief valve, half section, size [inlet bore]; params {cutaway:"half"\|"none", material}. Inlet flange at the bottom (pos), outlet to +x. Running: closed → simmer → … |
| `screw_compressor` | 1552 | oil-injected rotary screw air compressor package (motor, two meshing rotors, oil separator, cooler, fan, controller); size [w,h,d] (grows to fit the motor); params {kw, enclosure:false}. … |
| `sensor` | 4484 | rod sensor such as an averaging thermocouple; size [length, diameter]; params {axis, head:true\|false}. |
| `separator` | 3652 | oil / gas / water separator drum, size [diameter, length (or height)], pos = floor centre; params {phases: 3\|2, orientation:"horizontal"\|"vertical", cutaway}. Ports in, gas_out, … |
| `sf6_breaker` | 3341 | outdoor SF6 circuit breaker, poles along z, pos = ground; params {kind:"live_tank" (interrupter on top of the insulator) \| "dead_tank" (interrupter in an earthed tank, ring CTs at the … |
| `shaft` | 1969 | transmission shaft with flanged couplings and keys; size [length, diameter]; params {axis:"x"\|"y"\|"z" (default x), coupling:true, keys:true, turns}. Ports end1, end2. |
| `sight_glass` | 2802 | liquid-line sight glass with moisture indicator, along x, glass to +z, size [pipe diameter 0.016]. Running: bubbles and the indicator colour show low charge / moisture. Ports in, out. |
| `silo` | 4267 | concrete silo, opened, size [diameter, height]; params {content:"meal"\|"cement"\|"clinker"\|"coal", level 0-1, raised: free height for a truck below, name}. Ports fill, out. |
| `solar_thermal` | 3901 | solar heat collector, size [height along the slope] (trough: [aperture width]), pos = ground centre; params {kind:"flat_plate"\|"evacuated"\|"trough", tilt: degrees (35), risers, tubes}. … |
| `spark_plug` | 1222 | size [overall length] (0.079 for M14); electrodes down. |
| `spray_dryer` | 3796 | spray dryer with rotary atomizer and cyclone, size [chamber diameter], pos = ground centre. Ports feed, air_in, air_out, powder. |
| `spring` | 3961 | size [outside diameter, free length, wire diameter]; params {kind:"compression"\|"extension"\|"torsion"\|"disc", coils: working coils, discs}. pos = bottom. |
| `sprocket` | 3974 | roller-chain sprocket, size [chain pitch], axis z; params {teeth (19), rows: 1–3, bore, chain:true\|false}. The diameter follows pitch and teeth. A whole chain drive is belt with kind … |
| `steam_ejector` | 3777 | steam jet ejector, half section, size [length], axis x, pos = floor centre. Ports steam, suction, out. |
| `steam_trap` | 4428 | size [pipe bore]; params {kind:"float" \| "thermodynamic" \| "inverted_bucket"}. Ports in, out. |
| `stirred_reactor` | 3633 | stirred tank reactor with jacket, size [diameter, straight height], pos = floor centre; params {impeller:"pitched"\|"rushton"\|"anchor", jacket:"plain"\|"half_pipe", baffles: 0–4, … |
| `storage_tank` | 3724 | storage tank, size [diameter, height] (bullet: [diameter, length]), pos = ground centre; params {kind:"cone_roof"\|"floating_roof"\|"sphere"\|"bullet", level: 0–0.92, cutaway}. Running: … |
| `strainer` | 1774 | size [pipe OD]; params {kind:"y"\|"basket"}. Flanged; ports in, out. |
| `structure` | 490 | params {kind:"frame" (size w,h,d; bays:[nx,nz], levels, member, braces) \| "platform" (size w, rail height, d; rails, legs) \| "stairs" (size run, rise, width; dir) \| "ladder" (size … |
| `support` | 1796 | pipe support, pos = pipe centre, pipe along x; size [pipe OD]; params {kind:"shoe"\|"guide"\|"anchor"\|"u_bolt"\|"spring_hanger"\|"rod_hanger", height (pipe centre to the steel, m), … |
| `surface_condenser` | 3832 | steam surface condenser under a turbine, two water passes, half section, size [shell length], pos = floor centre. Ports steam (top), condensate, water_in, water_out, air_out. |
| `surge_arrester` | 3564 | outdoor metal-oxide surge arrester (line to earth), pos = ground; params {kv: 132 (network voltage: 13.8 … 230; height, number of ZnO blocks and grading ring follow it), poles: 1\|3, … |
| `surge_protector` | 3551 | low-voltage surge protective device (SPD) T1 + T2 on a DIN rail, front +z; params {phases: 3\|1, cutaway}. Ports L1, L2, L3, N, PE. |
| `switch` | 1322 | size [w,h,d]; params {kind:"isolator" (rotary handle) \| "breaker" (moulded-case circuit breaker) \| "knife" (open knife switch)}. Ports line (top), load (bottom). Switches in the … |
| `switchgear` | 1387 | a lineup of cubicles, front +z; size [total width, height, depth]; params {panels, kind:"mv" (withdrawable vacuum breakers) \| "lv" (ACB incomer + feeder modules), names:["Incomer", …], … |
| `synchronous_generator` | 3421 | large brushless synchronous generator (no engine), shaft along x, drive end −x, pos = floor; params {kva (5000), kv (13.8), poles: 4\|6\|8 (speed = 120 × hz / poles), hz: 60\|50, cutaway}. … |
| `tank` | 4491 | upright tank or pressure vessel with dished heads; size [diameter, straight height]; pos = middle of the straight part; params {kind:"receiver" (compressed-air receiver: safety valve, … |
| `tee` | 1733 | butt-weld tee, run along x, branch up +y; size [run OD, branch OD (smaller = reducing tee)]; params {insulation}. Ports run1, run2, branch. |
| `thermowell` | 1875 | thermowell into a pipe or vessel (well points −y); size [insertion length, OD]; params {head:"gauge"\|"transmitter"\|"none", connection:"flanged"\|"threaded", max (°C)}. Port process. |
| `transformer` | 1589 | oil-immersed power transformer with radiators, conservator, Buchholz relay, bushings, tap changer, core and windings inside; size [w,h,d] of the tank; params {kva, kind:"dry" for … |
| `transmitter` | 1919 | pressure or DP transmitter; params {kind:"pressure"\|"dp" (with 3-valve manifold), stand:false (2" pipe stand)}. Ports process (pressure) or high, low (dp). |
| `tray_column` | 2236 | distillation tray column, quarter cut-away, size [diameter, tangent-to-tangent height]; params {trays (6), tray:"valve"\|"bubble_cap"\|"sieve"\|"fixed_valve", … |
| `truck` | 4178 | drives to +x, pos = ground; size [length] optional; params {kind:"dump"\|"flatbed"\|"tanker", layers (bags), cargo:"none", fill:[t0,t1], tip:[t0,t1], path:[[time 0-1, x, z, heading, … |
| `truck_loader` | 4385 |  |
| `turbine` | 830 | steam turbine. params {stages, length, diameter (exhaust end)}. Ports steam_in, exhaust, shaft (+x). For gas turbines use revolve, blade_row and array instead. |
| `ups` | 3112 | double-conversion UPS + battery cabinet, pos = floor; params {mode:"normal"\|"battery"\|"bypass", batteries: number of 12 V blocks (40)}. Ports line, load. |
| `valve` | 1134 | in-line valve; size [bore diameter m]; params {kind:"gate"\|"globe"\|"ball"\|"butterfly"\|"check"\|"control", operator:"handwheel"\|"lever"\|"gear"\|"actuator"\|"motor"\|"none" (default by … |
| `valve3` | 326 | three-way valve; size [body size]; params {ports:{in1:"-x",in2:"-y",out:"+x"}, portRefs:{in1:"29",...}, actuator:"+y", actuatorRef:"36"}. |
| `vav_box` | 2648 | variable-air-volume terminal box, size [round inlet diameter], pos = centre, air along +x; params {reheat:true\|false, cutaway:true\|false}. Flow cross, damper + actuator, controller, … |
| `voltage_transformer` | 3541 | cast-resin single-pole voltage transformer (VT / PT), pos = base; params {kv: 13.8 (3–36), secondary: 110, cutaway}. Ports hv, a, n, da, dn. |
| `vsd` | 3091 | variable-speed drive / frequency converter (VFD), cover off, size [width 0.33], pos = centre of the bottom; params {waves:true (small pictures of supply, DC and PWM voltage)}. Rectifier, … |
| `washer` | 998 |  |
| `wind_turbine` | 3454 | direct-drive wind turbine, wind from −x, pos = ground at the tower; params {kind:"turbine" (full height) \| "nacelle" (cut open), rotor_diameter (82), hub_height (85), rpm (17.3), poles … |
| `wiring_device` | 3581 | small electrical device of a building; params {kind:"socket" (gangs 1\|2) \| "switch" (gangs 1–4) \| "data" \| "floor_box" (open:true\|false) \| "smoke_detector" \| "call_point"}. Wall … |
| `worker` | 4568 | a person in an orange coverall, 1.75 m tall, who looks around, blinks, smiles and nods; size [height], pos = floor between the feet, faces +z (turn with rot [0, deg, 0]); params … |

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
| `column_only` | Background plan (only its columns are used) |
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
| `thermostat` | Thermostats (letter T) |
| `cable` | Circuits: lighting and power (cable lines) |
| `cable_emergency` | Emergency lighting circuits |
| `sprinkler` | Sprinklers (blocks) |
| `tag` | Duct tags (text) |
| `room` | Room names (text) |

## 7. Functions

### src/layout.js (140)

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
| `has` | 159 |  |
| `L2G.guessRole` | 160 |  |
| `L2G.layerStats` | 219 |  |
| `L2G.suggestWalls` | 227 | layers that look like double-line walls (many parallel pairs 90–450 mm apart), for drawings whose layer names say nothing |
| `L2G.tidyWalls` | 243 | a drawing set with properly named walls: the unnamed "whole plan" backgrounds and the stud details would only break them up |
| `last` | 245 |  |
| `L2G.luxColor` | 249 |  |
| `L2G.lampLegend` | 251 | the legend of a lighting drawing: code (S1, M1 …) → watt and lumen as written there |
| `L2G.suggestDucts` | 261 | layers with nameless ducts: parallel lines whose distance equals a duct tag (900x400) written next to them |
| `sysOf` | 270 |  |
| `L2G.blockKind` | 272 | what a block is, from its name (works whatever layer it sits on); null = the name says nothing |
| `L2G.autoCrop` | 292 | the floor plate: the densest area of the drawing (drops title blocks, far-away details and stray points) |
| `L2G.refineCrop` | 310 | second look once the layers are known: the sheet often also holds details, a legend and a key plan. Keep the area around the main cluster of ducts / … |
| `maps` | 324 | dark pixels (lines) and flat mid-grey pixels (solid fill), as small maps |
| `align` | 330 | S = reference lines in metres (y up), mmpp = millimetres of paper per pixel (0 = unknown). Returns M: metres = [a, b, c, d, e, f] · (px, py, 1) |
| `blur` | 344 |  |
| `score` | 345 |  |
| `avg` | 348 |  |
| `thin` | 356 | Gypsum and block walls are drawn as dark or pale grey strips, glass as blue lines. Every strip becomes a centre line with a width (pixels; w, l in … |
| `sum` | 360 |  |
| `dil` | 361 |  |
| `open` | 362 |  |
| `lines` | 364 | strips → centre lines: straight lines are found group by group (Hough), then each piece is fitted again |
| `fit` | 374 | fit again: principal axis, then the points beside it |
| `near` | 388 |  |
| `tidy` | 390 | straight on the sheet = exactly straight; pieces of one wall become one; ends reach the wall they stop at |
| `rooms` | 398 | words = [{ t, c (sure, 0 to 100), x0, y0, x1, y1 }] in pixels → room names, and the finished floor level if it is written on the plan |
| `solids` | 409 | solid grey areas → outlines in pixels (outer edges and holes) |
| `pass` | 411 |  |
| `simp` | 416 |  |
| `bb` | 419 | paper folds: a thin strip that touches the sheet edge, and every thin strip on the same line |
| `area` | 424 | box (in pixels) around the largest group of solids, so the key plan, the legend and the title block are left out |
| `square` | 430 | edges close to horizontal or vertical on the sheet are made exactly so; steps smaller than e disappear |
| `grp` | 432 |  |
| `flat` | 440 | a drawing made of the solid outlines, in the drawing unit of the reference (u metres) |
| `ref` | 441 | too few walls: grid and furniture alone can match one bay off, so the user lines it up by hand |
| `pairs` | 445 | 3. parallel-pair finder (double-line walls and ducts) |
| `tidy` | 481 | duct pairs → clean runs: no "ducts" in the gap between two ducts, centre lines understood, pieces of one duct joined |
| `other` | 485 |  |
| `len` | 488 |  |
| `bundles` | 505 | bundles of parallel lines drawn close together (a pipe with its insulation and centre line, a slot diffuser): one centre line + total width. gap = … |
| `cov` | 514 |  |
| `clusters` | 521 | groups of touching lines → box turned along its longest line |
| `outline` | 528 | outline of the building from its wall lines: cells within reach of walls, gaps up to ~6 m closed, holes filled |
| `dist` | 533 | distance to the nearest set cell (two-pass, near-Euclidean) |
| `flood` | 534 |  |
| `simp` | 541 |  |
| `L2G.smacna` | 556 |  |
| `L2G.build` | 560 |  |
| `inC` | 564 |  |
| `near` | 575 |  |
| `effRole` | 577 |  |
| `Mesh` | 588 | merged-mesh builder |
| `ring` | 613 |  |
| `add` | 641 |  |
| `keyP` | 661 |  |
| `ringsOf` | 678 |  |
| `inPoly` | 679 |  |
| `nest` | 680 |  |
| `outside` | 687 | legends and details next to the plan |
| `busy` | 691 |  |
| `clip` | 703 | clip a line to the convex floor plate (Cyrus–Beck) |
| `inside` | 705 |  |
| `lines` | 706 |  |
| `level` | 714 | a level text → metres above the floor: +3.28 = from the floor, -650 = below the slab above |
| `away` | 728 |  |
| `hit` | 769 |  |
| `ahuSize` | 776 | the unit and the duct above it must fit under the slab |
| `bb` | 786 | blocks: diffusers, lights, equipment, sprinklers |
| `findDoors` | 897 | doors: a swing arc on a door, wall or glazing layer gives the hinge, the width and the side it opens to |
| `fit` | 904 | the closed leaf lies in the line of a wall or a glass partition; the other end of the arc is the open leaf |
| `openWall` | 912 | the wall or glass is opened where the door stands, and closed again above it |
| `liftDoors` | 917 |  |
| `buildDoors` | 920 |  |
| `plantRooms` | 931 | plant rooms (AHU, chiller, boiler, transformer, boards): no suspended ceiling there, walls up to the slab |
| `put` | 935 |  |
| `has` | 945 |  |
| `lightField` | 949 | light on the floor and on the walls: every fitting is a downward lamp, E = flux/π · h²/(h² + r²)², walls give shadow. Fluxes are typical values per … |
| `free` | 954 |  |
| `blur` | 959 | reflected light: a wide blur of the direct light |
| `luxMap` | 966 | lux as colours on the floor, and the average of each named room (walls, glass and doors are its border) |
| `around` | 974 |  |
| `ofRoom` | 975 |  |
| `floorFinish` | 981 | the floor finish with the light on it, or the scanned plan with the light on it |
| `finishShell` | 989 | everything that waits for the doors, the plant rooms and the light |
| `long` | 992 |  |
| `tall` | 993 |  |
| `top` | 994 |  |
| `lineEquipment` | 1010 | equipment drawn with plain lines (no block): touching lines on an equipment layer, named by the layer or the text inside |
| `lineTerminals` | 1018 | slot diffusers and grilles drawn as long parallel lines (flow arrows around them are skipped) |
| `flexDrawn` | 1023 | flexible ducts as drawn: from the duct to the diffuser |
| `sect` | 1025 |  |
| `pipework` | 1035 | water pipes as one connected network: 1–5 parallel lines = one pipe; elbows, tees, unit connections and risers close the gaps the drafting leaves |
| `isDr` | 1040 |  |
| `dir` | 1047 |  |
| `touch` | 1050 |  |
| `inB` | 1054 |  |
| `cost` | 1066 |  |
| `piece` | 1068 | straight piece between two points, in the system of p |
| `pass` | 1069 |  |
| `tube` | 1111 | round tube through 3D points |
| `ball` | 1112 |  |
| `place` | 1131 | a block on the plan: centre, size along its own axes, angle (about y) |
| `terminal` | 1133 | ceiling terminals with their real faces: louvred square, round cones, slots, egg crate; face at the ceiling, box or neck above |
| `bar` | 1135 |  |
| `nearRun` | 1142 | nearest point of the duct runs of the given systems |
| `equipmentList` | 1144 | what each equipment block is, where it stands and which way it faces |
| `ductwork` | 1154 | ducts with fittings: radius elbows, reducers and branch take-offs between the drawn runs |
| `trim` | 1161 |  |
| `arrow` | 1162 | air leaves through this end |
| `joinAHU` | 1182 | riser from each air-handling unit on the floor to the nearest free end of its supply duct |
| `connectTerminals` | 1193 | flexible ducts from the diffuser necks to the nearest duct of the same air |
| `placeEquipment` | 1206 | real parts from the catalogue (P2G): AHU, FCU, VAV, chiller, dampers …; merged per material, fans keep turning |
| `face` | 1208 |  |
| `out` | 1224 |  |
| `wallAt` | 1245 | the wall face nearest to a point: where a board or a socket is fixed, and the direction it looks |
| `roofed` | 1247 | inside the building? (walls on at least three of the four sides) |
| `lightFitting` | 1249 | light fittings with frame, glowing face and driver; exit signs and high bays from the catalogue |
| `instance` | 1259 |  |
| `placeDevices` | 1261 | sockets, switches, data outlets, call points on the nearest wall; floor boxes in the floor; detectors on the ceiling |
| `cableTrays` | 1271 | cable trays: two parallel lines (or one closed strip) become a ladder with cables, joined at corners and tees, under the slab |
| `trayDrop` | 1281 | cables from the nearest tray down to a board |
| `placeFurniture` | 1283 | furniture: blocks by name, size and shape; loose closed outlines become tables and counters |
| `drum` | 1286 |  |
| `size` | 1289 |  |
| `hit` | 1300 |  |
| `boxOf` | 1316 |  |
| `deep` | 1351 | pale greys and whites of a unit → steel blue; other colours a little deeper |
| `bake` | 1352 |  |
| `orient` | 1366 | orient duct runs: connect run ends that touch, start from the widest run of each network |
| `hull2` | 1391 |  |

### src/layout-ui.js (50)

| Name | Line | What it does |
|---|---|---|
| `lSt` | 6 |  |
| `lWorker` | 7 |  |
| `readDrawing` | 15 |  |
| `lUnits` | 25 |  |
| `lKeep` | 27 |  |
| `lMerge` | 28 |  |
| `lDrop3D` | 43 |  |
| `renderDrawings` | 44 |  |
| `renderLayers` | 61 | layers, one group for each thing they are; what is not used stays folded at the end |
| `layerRow` | 72 |  |
| `open` | 85 |  |
| `state` | 87 |  |
| `lTouch` | 89 |  |
| `lAsk` | 90 |  |
| `lSaveProject` | 95 |  |
| `lLeave` | 100 |  |
| `lClear` | 101 |  |
| `lRestore` | 102 |  |
| `b64` | 103 |  |
| `lToFile` | 104 |  |
| `lFromFile` | 105 |  |
| `lListProjects` | 106 |  |
| `planPaths` | 122 | plan view |
| `fitPlan` | 129 |  |
| `drawPlan` | 133 |  |
| `showCrop` | 147 |  |
| `initPlan` | 148 |  |
| `toW` | 150 |  |
| `init3D` | 162 | 3D view |
| `build3D` | 172 |  |
| `lLook` | 198 | three ways to look at the floor: rooms with furniture · air and ducts · lux |
| `lLux` | 204 |  |
| `lSync` | 211 |  |
| `showTab` | 216 |  |
| `lGlb` | 217 |  |
| `lName` | 225 |  |
| `openLay` | 226 |  |
| `closeLay` | 227 |  |
| `lReadScan` | 233 |  |
| `lPlace` | 243 | place a scan on the drawings: scale and position are found by matching walls, columns and glazing with the dark lines of the picture |
| `lLead` | 249 | without a DWG the first scan that shows walls gives the building; other scans are lined up with it |
| `lOcr` | 251 | room names and floor level are read from the scan in this browser (tesseract.js); the drawing is not sent anywhere |
| `lAlign` | 256 |  |
| `addScan` | 265 |  |
| `lPickSay` | 270 |  |
| `lPick` | 271 |  |
| `lFloorPic` | 276 |  |
| `addDrawings` | 281 |  |
| `lbList` | 320 |  |
| `lbPut` | 321 |  |

### src/page.html (256)

| Name | Line | What it does |
|---|---|---|
| `clone` | 487 |  |
| `declutter` | 513 | keep labels readable: bigger parts first; a label that would overlap one already shown moves up or down one step, or waits until you zoom in |
| `paneTab` | 527 | panels: Drawing · AI reader · Parts · Look & flows · Motions |
| `aiWho` | 536 |  |
| `walkSet` | 545 |  |
| `free` | 554 |  |
| `walkStep` | 570 |  |
| `typing` | 587 |  |
| `fit` | 602 |  |
| `partBox` | 612 |  |
| `focusPart` | 613 |  |
| `focusStep` | 621 |  |
| `showSelBar` | 626 |  |
| `disposeBuilt` | 632 |  |
| `showKey` | 639 | "What am I seeing?" — a colour key for models that carry meta.key [[colour, text], …] |
| `syncTopics` | 648 | topic view: a model can list data.topics; the picker shows one topic and ghosts the rest |
| `filmFile` | 660 |  |
| `filmStop` | 661 |  |
| `filmSize` | 662 |  |
| `P2G.filmNow` | 663 | for the tests |
| `filmOff` | 664 | the film is over: he waits, nothing moves |
| `filmStart` | 665 |  |
| `filmStep` | 683 |  |
| `filmDirector` | 686 | the film as a video file |
| `filmVideo` | 691 |  |
| `end` | 693 |  |
| `viewData` | 698 |  |
| `guideOf` | 699 |  |
| `guideStart` | 700 | after each build |
| `guideView` | 708 | where to look from: a side that nothing solid blocks, as near as possible to the usual side |
| `guideCam` | 714 | the camera goes with him; once the user turns or zooms, only the place follows |
| `guideStep` | 723 |  |
| `guideHush` | 732 |  |
| `guideUnlock` | 733 | phones allow sound only after a tap |
| `sndLabel` | 734 |  |
| `guideVoice` | 735 |  |
| `guideHeld` | 743 |  |
| `guideGo` | 744 |  |
| `guideJump` | 745 |  |
| `viewData0` | 746 |  |
| `partAlone` | 749 | (so the part still moves the way it moves in the whole model); every other part and flow is left out |
| `par` | 751 |  |
| `keepRoute` | 756 |  |
| `P2G.onWorker` | 773 |  |
| `P2G.onProp` | 774 |  |
| `build` | 775 |  |
| `legendChecks` | 803 |  |
| `renderChecks` | 813 |  |
| `playClip` | 827 |  |
| `syncClips` | 829 | The exploded view plays on its own: the parts spread from their resting places, so the running and operating animations wait until it is switched off. |
| `applyWire` | 839 |  |
| `resetView` | 850 | Reset view: back to the whole model with nothing selected (stops Follow, leaves "This part alone" and "Show only") |
| `own` | 876 |  |
| `select` | 881 |  |
| `fmt` | 895 | parts table |
| `nums` | 896 |  |
| `markDirty` | 897 |  |
| `cell` | 898 |  |
| `inp` | 899 |  |
| `finishOptions` | 900 |  |
| `lookCell` | 901 |  |
| `liveBuild` | 915 |  |
| `styleOf` | 916 |  |
| `tidyStyle` | 917 |  |
| `flowsList` | 918 | [{kind:'gas'\|'water', i, obj}] |
| `renderLook` | 925 |  |
| `apply` | 978 |  |
| `motionsOf` | 997 |  |
| `renderMotions` | 1002 |  |
| `apply` | 1039 |  |
| `renderTable` | 1062 |  |
| `renameId` | 1092 |  |
| `setStatus` | 1107 |  |
| `liftParts` | 1109 |  |
| `isList` | 1112 |  |
| `normalize` | 1148 |  |
| `b64Blob` | 1189 | drawing input |
| `floorData` | 1192 |  |
| `loadFloor` | 1200 |  |
| `showExample` | 1204 |  |
| `loadScript` | 1217 |  |
| `canvasBlob` | 1220 |  |
| `renderPdfPage` | 1221 |  |
| `downscale` | 1228 |  |
| `parsePages` | 1234 |  |
| `renderStrip` | 1240 |  |
| `show` | 1253 |  |
| `turnBlob` | 1260 |  |
| `turnSheet` | 1265 |  |
| `leaveExample` | 1270 |  |
| `addPdfPages` | 1271 |  |
| `setBusy` | 1280 |  |
| `addFiles` | 1281 |  |
| `addFilesNow` | 1285 |  |
| `pastedFile` | 1320 |  |
| `addPasted` | 1321 |  |
| `use` | 1348 |  |
| `loadProv` | 1372 |  |
| `fillPick` | 1378 |  |
| `add` | 1380 |  |
| `saveProv` | 1389 |  |
| `readerUI` | 1397 |  |
| `sheetsLine` | 1410 |  |
| `legendPrompt` | 1415 |  |
| `gridBox` | 1436 | step 1 positions: boxes on a 0–1000 grid over each sheet |
| `legendItem` | 1437 |  |
| `sheetSizes` | 1445 |  |
| `viewKind` | 1447 |  |
| `legendWhere` | 1452 |  |
| `legendLines` | 1457 |  |
| `parseLegend` | 1458 |  |
| `notesBlock` | 1463 |  |
| `promptFor` | 1619 |  |
| `layoutPrompt` | 1658 |  |
| `unitSpace` | 1677 |  |
| `unitScope` | 1688 |  |
| `mergeDetail` | 1698 |  |
| `fixRef` | 1703 |  |
| `groundUnits` | 1728 |  |
| `detailChecks` | 1738 |  |
| `layoutChecks` | 1751 |  |
| `slim` | 1755 | conveyors, pipe racks and stacks may cross other units |
| `openChecks` | 1764 |  |
| `fixPrompt` | 1768 |  |
| `cleanAnswer` | 1777 |  |
| `salvageJSON` | 1782 |  |
| `fixClosers` | 1796 |  |
| `extractJSON` | 1809 |  |
| `repairJSON` | 1821 | small slips that smaller models make: "plain:true, unquoted keys, trailing commas, single-quoted strings, NaN |
| `smallJpeg` | 1830 |  |
| `nvError` | 1840 |  |
| `isAnth` | 1851 |  |
| `aiHeaders` | 1852 |  |
| `toAnth` | 1860 | OpenAI-style content parts -> Anthropic content blocks |
| `nvChat` | 1861 |  |
| `onAbort` | 1866 |  |
| `kick` | 1867 |  |
| `tile` | 1928 |  |
| `readWithNvidia` | 1935 |  |
| `progress` | 1939 |  |
| `ask` | 1940 |  |
| `refused` | 1941 |  |
| `showAnswer` | 1962 |  |
| `placeFromDrawing` | 1972 |  |
| `med` | 1987 |  |
| `shiftOf` | 2015 |  |
| `applyAnswer` | 2032 |  |
| `facingOf` | 2069 |  |
| `axisTypes` | 2070 |  |
| `scenePrompt` | 2071 |  |
| `engineerPrompt` | 2089 |  |
| `askText` | 2111 |  |
| `probePart` | 2121 | builds one part by itself at the origin: its real outline (after turning) and its ports |
| `arrangeScene` | 2131 |  |
| `norm` | 2155 | relations, from the plan and from the description (the plan wins when both name the same pair) |
| `addRel` | 2158 |  |
| `partner` | 2162 | a part the picture hides starts at the part it is attached to (left/right/up/down are then kept from that part) |
| `ov2` | 2165 | LEFT/RIGHT and UP/DOWN come from the picture; the relations only decide DEPTH (toward / away from the viewer) |
| `area` | 2166 |  |
| `ahead` | 2167 |  |
| `gapOf` | 2168 |  |
| `overlap` | 2171 |  |
| `endSpec` | 2208 |  |
| `dname` | 2218 |  |
| `runPicture` | 2240 |  |
| `applyPlan` | 2253 |  |
| `askReader` | 2260 |  |
| `showLegend` | 2268 |  |
| `runReading` | 2272 |  |
| `applyDetail` | 2324 | phases: overall layout, then detail one unit at a time; "Fix it" rounds |
| `fixUI` | 2335 |  |
| `runFix` | 2336 |  |
| `refreshUnits` | 2377 |  |
| `unitInfo` | 2385 |  |
| `modeUI` | 2386 |  |
| `crc32` | 2401 |  |
| `zip` | 2402 |  |
| `slug` | 2417 |  |
| `exportGLB` | 2418 |  |
| `glbSummary` | 2419 |  |
| `browserSave` | 2420 |  |
| `save` | 2424 |  |
| `arMode` | 2451 |  |
| `arSize` | 2452 |  |
| `arLabels` | 2453 |  |
| `b64u` | 2454 |  |
| `unb64u` | 2455 |  |
| `enc42` | 2458 |  |
| `dec42` | 2459 |  |
| `deflate` | 2460 |  |
| `inflate` | 2461 |  |
| `unsqueeze` | 2462 |  |
| `slim` | 2463 |  |
| `phoneLink` | 2464 | -> { url, segs: [[text, QR mode], ...] } |
| `drawQR` | 2473 |  |
| `makeUSDZ` | 2483 |  |
| `arGLBWrap` | 2494 | AR .glb (Android Scene Viewer / WebXR, or any viewer): table size, baked labels, two animations |
| `makeARGLB` | 2499 |  |
| `makePhoneGLB` | 2516 | assembled pose, because Android's viewer plays the first animation on its own. |
| `makePhoneUSDZ` | 2527 | iPhone: still model, no labels; ARsize node lets the page set 30 cm / 60 cm / real size |
| `makePhoneRunGLB` | 2536 | AR "Running" files for phones: Android gets a glb whose only clip is Running (Google's viewer plays it), iPhone a usdz with it |
| `makePhoneRunUSDZ` | 2542 |  |
| `phoneTour` | 2554 | side so the camera flows along a route; 'arc' is how far it may sweep while staying free. |
| `dirOf` | 2560 |  |
| `vis` | 2568 |  |
| `makeARFile` | 2587 | the page's list). kind 'glb' (Android) or 'usdz' (iPhone); run: the Running animation, else a still model; rtl: Arabic board. |
| `setTexts` | 2600 |  |
| `prepareGLB` | 2606 |  |
| `androidAR` | 2614 | in-page WebXR through &lt;model-viewer>: works with a file made on the phone (no upload) |
| `prepareAR` | 2627 |  |
| `arLink` | 2635 |  |
| `resetAR` | 2640 |  |
| `arPrepareButton` | 2641 |  |
| `fromHash` | 2678 |  |
| `dataURLBuf` | 2708 |  |
| `parseGLB` | 2709 |  |
| `loadAssets` | 2710 |  |
| `missingAssets` | 2714 |  |
| `aSt` | 2730 |  |
| `initAsm` | 2731 |  |
| `compById` | 2761 |  |
| `nextId` | 2762 |  |
| `compMatrix` | 2763 |  |
| `placeObj` | 2764 |  |
| `compData` | 2765 |  |
| `buildComp` | 2766 |  |
| `addComp` | 2776 |  |
| `renderList` | 2782 |  |
| `selectComp` | 2794 |  |
| `attachGizmo` | 2799 |  |
| `startDrag` | 2808 |  |
| `dragMove` | 2809 |  |
| `endDrag` | 2814 |  |
| `setMode` | 2819 |  |
| `snapUI` | 2820 |  |
| `renderSel` | 2821 |  |
| `compForm` | 2832 |  |
| `compPorts` | 2858 | connection points: named ports of each part (built in the component's own frame) + the component's six faces |
| `worldPort` | 2868 |  |
| `fillSel` | 2869 |  |
| `connLists` | 2870 |  |
| `portLists` | 2875 |  |
| `renderLinks` | 2876 |  |
| `drawLinks` | 2884 |  |
| `preview` | 2889 |  |
| `fitAll` | 2900 |  |
| `snapBtoA` | 2906 | snap B onto A: optional turn about the vertical so B's point faces A's, then move B's group so the points meet |
| `prefixRefs` | 2920 | merge components into one parts list (ids get the component prefix; references follow) |
| `spec` | 2922 |  |
| `asmToData` | 2927 |  |
| `end` | 2943 |  |
| `stripWs` | 2951 |  |
| `openAsm` | 2952 |  |
| `closeAsm` | 2965 |  |
| `openAE` | 2975 |  |
| `fromAE` | 2983 |  |

### src/ae.html (236)

| Name | Line | What it does |
|---|---|---|
| `clone` | 343 |  |
| `toast` | 349 |  |
| `emptyData` | 363 |  |
| `index` | 364 |  |
| `parentOf` | 370 |  |
| `kidsOf` | 371 |  |
| `subtree` | 372 |  |
| `ancestors` | 373 |  |
| `rootOf` | 374 |  |
| `topOnly` | 375 |  |
| `nameOf` | 376 |  |
| `routed` | 377 |  |
| `nk` | 382 | It only organises — it does not change how parts are built. Attached parts (params.parent) always show under the part they are attached to. |
| `treeOf` | 383 |  |
| `cleanTree` | 384 |  |
| `walk` | 386 |  |
| `tIndex` | 399 |  |
| `sibs` | 400 |  |
| `tDetach` | 401 |  |
| `tIsDesc` | 402 |  |
| `partsIn` | 403 |  |
| `nodeOfPart` | 404 |  |
| `newGid` | 405 |  |
| `tPath` | 406 |  |
| `autoTree` | 411 |  |
| `conn` | 415 |  |
| `vol` | 416 |  |
| `upChain` | 419 |  |
| `root` | 433 |  |
| `touch` | 436 | A big slab does not pull in everything standing on it: families more than 20× apart in footprint stay separate. |
| `famOf` | 437 |  |
| `famBox` | 459 | connectors: pipes by their ends (both ends in one family, or only one end in a family), arrows by where they are |
| `whose` | 460 |  |
| `put` | 461 |  |
| `assign` | 462 |  |
| `end` | 465 |  |
| `node` | 484 |  |
| `nameFam` | 486 |  |
| `shortName` | 498 |  |
| `sortFamilies` | 499 |  |
| `snap` | 509 | undo / redo: snapshots of the parts JSON (imported .glb assets are kept aside, they never change) |
| `pushUndo` | 510 |  |
| `restore` | 511 |  |
| `doUndo` | 512 |  |
| `doRedo` | 513 |  |
| `undoUI` | 514 |  |
| `save` | 516 |  |
| `edit` | 518 | every edit: snapshot, change, rebuild |
| `editTree` | 520 | tree-only edits (no rebuild needed) |
| `fitGrid` | 531 | grid of 1 m squares (10 m on big sites), a little bigger than the model |
| `halfTan` | 545 |  |
| `resize` | 546 |  |
| `curDist` | 553 | "distance": how far a perspective camera would be — kept the same when switching to flat views |
| `setProj` | 554 |  |
| `placeCam` | 562 |  |
| `flyTo` | 569 |  |
| `view` | 581 |  |
| `boxOf` | 582 |  |
| `frame` | 586 |  |
| `cubePick` | 607 |  |
| `renderCube` | 611 |  |
| `parseGLB` | 615 |  |
| `dataURLBuf` | 616 |  |
| `loadAssets` | 617 |  |
| `dispose` | 618 |  |
| `resolveId` | 620 |  |
| `P2G.onWorker` | 621 |  |
| `P2G.onProp` | 622 |  |
| `rebuild` | 623 |  |
| `hiddenEff` | 641 | hide / show only (editor view only — not saved in the model) |
| `inIso` | 642 |  |
| `applyVis` | 643 |  |
| `setHidden` | 648 |  |
| `showAll` | 649 |  |
| `isolate` | 650 |  |
| `select` | 658 | ================= selection ================= |
| `selectNode` | 667 |  |
| `pickUp` | 669 | U: pick the family around what is picked (again: the next family up) |
| `syncHelpers` | 674 |  |
| `syncGizmo` | 681 |  |
| `setTool` | 689 |  |
| `snapUI` | 691 |  |
| `isIdentity` | 714 |  |
| `asmM` | 718 | A part's world matrix is (assembly matrix) × translate(pos) × rotate(rot°, XYZ). Attached parts keep their own world pos, so they move too. |
| `eul` | 722 |  |
| `localM` | 723 |  |
| `applyD` | 724 |  |
| `moveParts` | 737 |  |
| `setPlace` | 738 | typed position / turn: the part and everything attached to it move |
| `uniqueId` | 745 | ================= part operations ================= |
| `remove` | 746 |  |
| `duplicate` | 751 |  |
| `attach` | 771 | attach = physical: the part moves, explodes and animates with the part it is attached to |
| `free` | 778 |  |
| `groupSel` | 782 |  |
| `ungroup` | 792 |  |
| `renderTree` | 799 |  |
| `eyeBtn` | 802 |  |
| `isoBtn` | 803 |  |
| `dnd` | 804 |  |
| `caret` | 811 |  |
| `partRow` | 812 |  |
| `groupRow` | 830 |  |
| `addNode` | 842 |  |
| `moveNode` | 850 |  |
| `renameRow` | 859 |  |
| `finish` | 863 |  |
| `field` | 875 |  |
| `sec` | 876 |  |
| `xyz` | 877 |  |
| `sel_` | 882 |  |
| `txt` | 883 |  |
| `setP` | 884 |  |
| `FINISH_OPTS` | 885 |  |
| `crumbFor` | 886 |  |
| `renderProps` | 890 |  |
| `togetherSec` | 979 |  |
| `renderFamilyProps` | 989 |  |
| `renderMultiProps` | 1006 |  |
| `renderModelProps` | 1021 |  |
| `rayAt` | 1048 |  |
| `hitAt` | 1049 |  |
| `vis` | 1051 |  |
| `pickAt` | 1054 |  |
| `docLine` | 1086 |  |
| `defPart` | 1087 |  |
| `thumbOf` | 1090 |  |
| `renderThumb` | 1094 |  |
| `P2G.onPropPic` | 1110 |  |
| `queueThumb` | 1111 |  |
| `pumpThumbs` | 1112 |  |
| `showTip` | 1116 |  |
| `hideTip` | 1117 |  |
| `esc` | 1118 |  |
| `buildPalette` | 1120 |  |
| `open` | 1127 |  |
| `openFly` | 1135 |  |
| `loadMy` | 1159 |  |
| `saveMy` | 1160 |  |
| `bakeAsm` | 1161 | parts placed by an assembly transform get plain world pos / rot |
| `saveToMy` | 1166 |  |
| `addMy` | 1184 |  |
| `openMyFly` | 1203 |  |
| `closeFly` | 1232 |  |
| `addPart` | 1243 |  |
| `s` | 1248 | land on the snap grid |
| `linkPick` | 1259 | A is the part that moves; B stays. Attach: A moves with B. Snap: A's point goes onto B's point (then attached). Pipe: a pipe from A's point to B's. |
| `portsOf` | 1265 |  |
| `bestPair` | 1266 |  |
| `openLink` | 1267 |  |
| `way` | 1276 |  |
| `rotM` | 1303 |  |
| `turnsOfP` | 1304 |  |
| `setTurnsP` | 1305 |  |
| `gcd` | 1306 |  |
| `AXL` | 1307 |  |
| `eulerDeg` | 1309 |  |
| `shaftPort` | 1310 |  |
| `driveForm` | 1311 |  |
| `portOf` | 1336 |  |
| `familyAdd` | 1337 |  |
| `doBelt` | 1338 |  |
| `doGears` | 1355 |  |
| `doShaft` | 1377 |  |
| `closeLink` | 1388 |  |
| `clearPorts` | 1389 |  |
| `showPorts` | 1390 |  |
| `pickPort` | 1399 |  |
| `doAttach` | 1403 |  |
| `doSnap` | 1404 |  |
| `doPipe` | 1420 |  |
| `canCut` | 1435 |  |
| `hasMesh` | 1440 |  |
| `piecesOf` | 1441 |  |
| `own` | 1443 |  |
| `splitKind` | 1450 |  |
| `split` | 1451 |  |
| `splitTemplate` | 1456 |  |
| `b64` | 1467 |  |
| `splitPieces` | 1468 |  |
| `nid` | 1477 |  |
| `cutFrame` | 1513 | the cut: axis and length in the part's own frame |
| `pathLen` | 1520 |  |
| `pathAt` | 1521 |  |
| `openCut` | 1522 |  |
| `closeCut` | 1541 |  |
| `clearCutPlane` | 1542 |  |
| `cutPreview` | 1543 |  |
| `doCut` | 1554 |  |
| `measPoint` | 1585 |  |
| `mDot` | 1592 |  |
| `measR` | 1593 |  |
| `clearMeasTemp` | 1594 |  |
| `measureClick` | 1595 |  |
| `placeMeasLabels` | 1606 |  |
| `clearMeasures` | 1610 |  |
| `measUI` | 1611 |  |
| `betweenSec` | 1613 |  |
| `tlSpeed` | 1629 |  |
| `keyMotions` | 1630 |  |
| `kindTxt` | 1631 |  |
| `motionsOf` | 1632 |  |
| `tlRows` | 1633 |  |
| `tlDur` | 1638 |  |
| `toggleTL` | 1639 |  |
| `tlUnbind` | 1645 |  |
| `tlBind` | 1646 |  |
| `tlSeek` | 1651 |  |
| `tlPlay` | 1652 |  |
| `tlX` | 1653 | % across the lane, with a little room at both ends |
| `tlT` | 1654 |  |
| `tlHead` | 1655 |  |
| `tlRender` | 1656 |  |
| `scrub` | 1675 |  |
| `motionAt` | 1706 |  |
| `keyEditor` | 1707 |  |
| `keyValAt` | 1713 | the same curve as the builder (smooth unless ease:"linear") |
| `tNow` | 1719 |  |
| `setKey` | 1720 |  |
| `addKey` | 1721 |  |
| `delKey` | 1726 |  |
| `keyHere` | 1727 |  |
| `addKeyMotion` | 1728 |  |
| `recordKey` | 1736 | the drag becomes a key instead of a move |
| `stopClip` | 1747 | ================= animation preview ================= |
| `applyShow` | 1758 |  |
| `setClean` | 1766 |  |
| `addExample` | 1783 |  |
| `tidy` | 1787 | light clean-up of a loaded parts JSON |
| `setData` | 1795 |  |
| `merge` | 1806 | add a model beside the current one; ids that clash get a suffix; it becomes one family |
| `act` | 1833 |  |
| `slug` | 1852 |  |
| `download` | 1853 |  |
| `exportGLB` | 1854 |  |
| `fromMain` | 1863 | from the main page: it saves the design under "p2g:toAE" and opens ae/#from=main&t=… |

### src/model.js (323)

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
| `swarm` | 562 | n shapes that repeat one path: at(u) → [x, y, z, size] with u 0–1 and the number of the shape |
| `parab` | 564 |  |
| `stream` | 565 |  |
| `pool` | 566 |  |
| `burst` | 567 |  |
| `shellGeo` | 602 | ring / shell of revolution about Y: stations [[axial, rOut, rIn]], between angles phi0 .. phi0+phiLen (lathe angle: x = r sin, z = r cos) |
| `toX` | 613 | Y-axis geometry -> X axis (lathe x -> -y) |
| `shellX` | 615 | horizontal shell along X; half: 'all' \| 'upper' \| 'lower' |
| `cylX` | 621 |  |
| `boltFlanges` | 623 | bolts on every flange disc of a machine that has none yet (cylinders named '…flange' along x, y or z) |
| `flangeY` | 627 |  |
| `impeller` | 629 | closed impeller along Y, eye (inlet) towards -Y: shrouds, backward-curved vanes, hub |
| `vaneRing` | 640 | stationary vane ring (diffuser / guide vanes) about Y |
| `bladeGeo` | 644 | twisted blades about Y (like blade_row) |
| `rotorX` | 653 | a rotor that spins about the machine axis: wrapper (aligned to +x, moves in the exploded view) > spinning node (local Y) |
| `at` | 655 | positions on the rotor node: a point at axial x maps to local Y = x (alignY(+x) maps local Y -> world x) |
| `lab` | 656 |  |
| `piece` | 657 |  |
| `vec` | 664 |  |
| `end` | 699 |  |
| `nzz` | 736 |  |
| `blen` | 834 |  |
| `ped` | 848 |  |
| `lowerOnly` | 855 | after toX: y = -r cos(a) |
| `put` | 887 |  |
| `upDown` | 889 | 0 → 1 → 0 |
| `pFmt` | 890 |  |
| `cycleAnim` | 892 | open–close sequence for the "moving parts" animation: [{node, move:[dir, metres], rot:[axis, radians], shape(u)}], in the node's own frame |
| `isoPitch` | 906 |  |
| `threadGeo` | 908 | right-hand helical thread ridge around Y from y0 to y1 |
| `hexGeo` | 913 |  |
| `hexNutGeo` | 914 |  |
| `ringGeo` | 921 |  |
| `polyPath` | 923 | samples a closed or open polyline by arc length: {L, at(d) -> {p, t}} |
| `rideTracks` | 929 | objects that ride a path and move `shift` spacings in one animation cycle (seamless loop); closed paths wrap, open paths grow in and shrink out at … |
| `rideStart` | 947 | place a set of objects at their t = 0 positions on a path (so the still view shows them) |
| `turnTrack` | 951 |  |
| `runT` | 956 |  |
| `pul` | 1022 | pulleys (turning about z) |
| `wpt` | 1073 |  |
| `loopAt` | 1088 |  |
| `wheel` | 1091 | pulleys / sprockets (turning about z) |
| `run` | 1146 |  |
| `yoke` | 1148 |  |
| `pose` | 1292 |  |
| `door` | 1399 |  |
| `boltRing` | 1430 | studs with hex nuts on a bolt circle: ring around `axis` ('x'\|'y'\|'z') at centre c, radius R; nuts on the +axis side (both: also on the -axis side) |
| `boltHeads` | 1441 | a row of hex bolt heads (for covers, lids, splice plates): points along a list, head axis = dir |
| `nozzle` | 1446 | flange with bolts on a nozzle: disc of radius rf on axis `dir` at point p |
| `flowDots` | 1455 | coloured dots that flow along a path; the colour changes in steps from cA to cB (seamless loop in the running animation) |
| `iBeam` | 1465 |  |
| `bushing` | 1467 | porcelain bushing with sheds along +y from 0 to h |
| `rotorGeo` | 1545 | oil-injected rotary screw compressor package (enclosure see-through); motor drives the airend along x |
| `rad` | 1547 |  |
| `flg` | 1667 |  |
| `npsTxt` | 1672 |  |
| `flangeG` | 1674 | one flange: joint face at x0, the body runs towards `side` (−1 = −x, +1 = +x) |
| `flangeBolts` | 1689 |  |
| `gasket` | 1690 |  |
| `ringX` | 1691 |  |
| `pipeStub` | 1692 |  |
| `insul` | 1693 |  |
| `endG` | 1725 |  |
| `beam` | 1800 |  |
| `shoe` | 1802 |  |
| `dialMat` | 1835 |  |
| `dialFace` | 1851 |  |
| `converter` | 1901 |  |
| `top` | 1910 |  |
| `axisHolder` | 1943 |  |
| `hole` | 1955 |  |
| `ext` | 1959 |  |
| `matD` | 1986 |  |
| `cutOf` | 1988 |  |
| `revCut` | 1990 | revolve a closed (r, y) profile about y; the cut removes the +x/+z quarter (or the +z half) and shows red section faces |
| `tube` | 2005 |  |
| `revX` | 2007 | same, revolved about x (the cut stays on the +z side) |
| `fluidRev` | 2008 | the two cut faces look opposite ways: double-sided, or one half of the liquid is missing |
| `keyAnim` | 2010 | sampled keyframes: list of {node, y:(u)=>dy, sy:(u)=>scale y, s:(u)=>uniform scale, rz:(u)=>angle about z} |
| `ramp` | 2023 | piecewise-linear [[u, v], ...] with smooth steps |
| `fillMat` | 2114 |  |
| `fillBox` | 2130 |  |
| `bladePack` | 2132 | blade (chevron) drift eliminator pack, blades run along x, rows across z; at height y |
| `panel` | 2152 |  |
| `louvres` | 2153 |  |
| `sideWall` | 2156 | axis 'x' → wall at x = sg*W/2 (normal x); half: true → only z&lt;0 half |
| `pos` | 2158 |  |
| `fillQ` | 2176 |  |
| `head` | 2244 |  |
| `plan` | 2248 |  |
| `clip` | 2249 |  |
| `slab` | 2250 |  |
| `inKept` | 2251 |  |
| `LINC` | 2304 | colours are plain sRGB; every page sets THREE.ColorManagement.legacyMode = false, so they show as written |
| `clampN` | 2307 |  |
| `kit` | 2309 | building kit: everything is drawn at a nominal size in S and scaled by k; labels and ports are given in nominal metres too |
| `openWheel` | 2322 | semi-open centrifugal wheel about x, eye towards −x, back disc at x = 0: curved hub + twisted blades |
| `orbitAnim` | 2329 | sampled position track from a function u → v3 offset |
| `tubeAlong` | 2330 |  |
| `revXT` | 2332 | revX whose quarter cut opens the TOP-front quarter (easier to look into); z offset allowed |
| `levelFill` | 2334 | liquid lying in a horizontal shell along x, up to height h above the axis; half = keep only z &lt; 0 (flush with the cut face) |
| `tubeBundle` | 2343 | bundle of straight tubes along x, inside radius R (optionally only where keep(y, z)) |
| `framePanel` | 2345 | rectangular wall panel normal to x with a rectangular hole (hy, hz = hole centre; hh × hw) |
| `holePanel` | 2349 | panel normal to x with a round hole |
| `bladeSet` | 2351 | multi-blade damper in the y–z plane (flow along x); returns the blade nodes; opposed = neighbours turn against each other |
| `finCoil` | 2354 | plate-fin coil block: air along x, tubes along z; returns a group centred at the origin. rows deep, height h, width w |
| `canvasMat` | 2367 |  |
| `wheelMat` | 2368 |  |
| `springIso` | 2370 | spring isolator, small electric motor, control box |
| `motorX` | 2371 |  |
| `ctrlBox` | 2372 |  |
| `ctrlValve` | 2374 | valve actuator on a small pipe (control valve) |
| `bar` | 2385 |  |
| `casing` | 2387 | double-skin casing of one section between x0 and x1; y0 = bottom of the deck, hh = its height |
| `deck` | 2398 | names in airflow order; xs = x where the air enters |
| `through` | 2406 |  |
| `osc` | 2415 |  |
| `collar` | 2475 |  |
| `loftDuct` | 2493 | station {c, u (height direction), v (width direction), a (half height), b (half width), r (0 = rectangular … 1 = round)} |
| `winCut` | 2502 | the window: ring angle t where the surface faces +z (v = +z → t ≈ 0): keep the lower and upper lips |
| `stX` | 2503 |  |
| `ductEnd` | 2504 | flange at the origin, normal x |
| `airPath` | 2509 |  |
| `AIRCOL` | 2510 |  |
| `dirAt` | 2518 |  |
| `end` | 2542 |  |
| `scrollFan` | 2665 | fan coil unit: horizontal (ceiling concealed, air +x) or 4-way cassette. size [length / panel side] |
| `involuteWall` | 2699 | involute ribbon (plan view) as an extruded wall from y0 to y0 + h |
| `behind` | 2700 | liquid / gas fills sit a hair behind the metal cut faces |
| `dome` | 2705 |  |
| `ring` | 2737 | crankcase: open front plane at zP[0], motor barrel behind |
| `keep2` | 2821 | tubes: 2nd pass (reversal → front box), 3rd pass (front box → rear smoke box) |
| `nz` | 2834 | mountings: steam outlet / flow, safety valves, gauge glass, feed, blowdown, panel, skid |
| `barrel` | 2868 | horizontal shell-and-tube barrel along x with a cut window in the middle; returns nothing, adds tubes, tube sheets, water boxes |
| `wdots` | 2874 | two-pass water: in low at `side`, back high — drawn just in front of the cut |
| `twinScrew` | 2877 | casing: figure-of-eight, upper half and back kept, front cut |
| `cas` | 2878 |  |
| `shell2` | 2895 |  |
| `cog` | 2914 |  |
| `glow` | 2953 |  |
| `digits` | 2958 | seven-segment figures, height h, centred, facing +z |
| `mover` | 2960 | sampled motion: pos(u) → offset [x,y,z] in the parent frame, rot(u) → angle about axis; scale(u) |
| `turbo` | 3011 | V: exhaust manifold, after-cooler, turbochargers |
| `cabinet` | 3052 | sheet-steel box standing on y0, front open, door hinged on the left |
| `dinRail` | 3056 |  |
| `wire` | 3057 |  |
| `trunking` | 3058 |  |
| `trip` | 3059 |  |
| `igbt` | 3081 | power-semiconductor module on a heatsink, capacitor can, inductor: shared by drives, UPS and solar inverters |
| `capCan` | 3082 |  |
| `choke` | 3083 |  |
| `heatsink` | 3084 |  |
| `pcb` | 3085 |  |
| `boxFan` | 3086 |  |
| `scope` | 3088 | small scope picture of a voltage: kind 'ac' \| 'rect' \| 'dc' \| 'pwm' |
| `vrla` | 3105 | VRLA battery: 2 V per cell, so 12 V = 6 cells; one long side open |
| `sec` | 3114 |  |
| `hvOf` | 3149 |  |
| `postIns` | 3151 | alternating-shed post insulator from y = 0 to h, metal fittings at both ends |
| `hvStand` | 3155 | lattice-free tubular/channel support, top at y = h |
| `opn` | 3159 |  |
| `move` | 3160 |  |
| `col` | 3165 |  |
| `term` | 3167 |  |
| `strands` | 3204 | power and control cables, stripped back step by step so every layer shows |
| `conductor` | 3206 | stranded round conductor, outer radius r, along x from a to b, centre (y, z) |
| `wiresOn` | 3208 |  |
| `glandSimple` | 3234 | junction box: sheet-steel / plastic IP66, or flameproof Ex d with a threaded cover |
| `ribbon` | 3248 |  |
| `bar` | 3251 |  |
| `rails` | 3252 |  |
| `pvCells` | 3275 |  |
| `seg01` | 3311 |  |
| `hollowIns` | 3313 | hollow insulator with alternating sheds along y from 0 to h, outer radius r0 (bottom) → r1 (top) |
| `ribFlange` | 3314 |  |
| `interrupter` | 3319 |  |
| `arcOn` | 3332 | arc from the pin tip to the moving arcing contact, then gas blast |
| `springCoil` | 3337 | outdoor SF6 circuit breaker: live tank (interrupter on top of the insulator) or dead tank (interrupter in an earthed tank) |
| `CBO` | 3338 |  |
| `springDrive` | 3340 | spring drive behind an open door: closing spring, opening spring, charging motor, coils; inner box w × h × d, centre given |
| `shellX` | 3369 | cylindrical shell along x with round openings {x, th (0 = up, towards +z), r}; half = only the z &lt; 0 half with red cut faces |
| `smoothN` | 3375 |  |
| `fluidXh` | 3376 |  |
| `flY` | 3386 | flange pair with barrier insulator; gas-tight = dark, gas-permeable = white |
| `cond` | 3387 |  |
| `es` | 3401 | earthing switches: pins that slide from the earthed wall to the conductor |
| `wtBlade` | 3453 | blade from root (y = 0) to tip (y = L): round root → airfoil, chord along z (rotor plane), twist towards the wind |
| `chute` | 3479 | arc chute: n steel plates with a V slot, stacked along dir 'y' or along x; returns a merged mesh |
| `LVO` | 3480 |  |
| `face` | 3583 |  |
| `rnd3` | 3600 |  |
| `vesP` | 3602 | wall of a vessel with two elliptical heads, from a to b along its axis (tangent lines), closed (r, y) profile; and what fills it |
| `fillP` | 3603 |  |
| `noz` | 3604 |  |
| `band` | 3606 | liquid layer between two heights in a horizontal half shell (z &lt; 0), along x |
| `saddle` | 3607 |  |
| `legs3` | 3608 |  |
| `vMotor` | 3609 |  |
| `crossPlate` | 3611 | plate or ring standing across a horizontal vessel, back half only, between two heights |
| `bed` | 3619 |  |
| `distr` | 3622 |  |
| `hel` | 3676 | the gas turns the same way going down and going up |
| `rAt` | 3677 |  |
| `gearShape` | 3738 | involute spur gear outline (pressure angle 20°), z teeth, module m; returns a THREE.Shape with a tooth centred on +x |
| `holeP` | 3739 |  |
| `gearMesh` | 3741 | gear as a mesh about z, width b; helix = twist over the width (radians) |
| `ballCheck` | 3742 |  |
| `rotor` | 3751 |  |
| `pan` | 3806 |  |
| `nest` | 3836 |  |
| `mod` | 3870 |  |
| `bev` | 3943 |  |
| `wire` | 3964 |  |
| `helix` | 3965 |  |
| `tab` | 4007 |  |
| `track` | 4009 |  |
| `slide` | 4010 |  |
| `stretch` | 4011 |  |
| `show` | 4013 | show a node only while on(spool) is true (glTF cannot change colours, so each colour is its own copy) |
| `oil` | 4016 |  |
| `ring` | 4018 |  |
| `vert` | 4019 |  |
| `open` | 4029 |  |
| `bars` | 4059 | letters and symbols drawn with thin bars, so they are in the file even without labels |
| `letter` | 4060 |  |
| `dots` | 4064 |  |
| `cemTurn` | 4110 |  |
| `cemMove` | 4111 |  |
| `glowMat` | 4112 |  |
| `shutFlame` | 4113 | a flame inside a closed pipe or vessel: the big living picture of the web page would stick out through the wall |
| `glowBox` | 4114 |  |
| `lumps` | 4116 | loose stones: n lumps placed by at(rnd) → [x, y, z] |
| `loopAlong` | 4118 | node goes round a polyline: phase and laps in rounds; closed or open (jumps back unseen between two very close keys) |
| `bagGeo` | 4121 | one 50 kg paper bag, lying flat: a soft pillow. long side along x |
| `bagsAt` | 4123 |  |
| `layer5` | 4124 | five bags: three across, two along; every second layer is turned |
| `beamTo` | 4125 |  |
| `hopperG` | 4126 |  |
| `dsMesh` | 4127 |  |
| `lerpK` | 4128 |  |
| `crawler` | 4146 | rubber track under an excavator or drill: along x |
| `plate` | 4163 |  |
| `pose` | 4170 |  |
| `wheel` | 4180 |  |
| `tipA` | 4191 |  |
| `cyc` | 4282 |  |
| `duct` | 4284 |  |
| `loop` | 4346 | balls thrown over: closed paths |
| `woodPallet` | 4373 | pallet with cement bags, five in a layer. params {layers: 8}; pos = floor centre |
| `set` | 4380 |  |
| `neck` | 4471 |  |
| `warn` | 4546 |  |
| `pid` | 4547 |  |
| `asmOf` | 4555 |  |
| `buildPart` | 4594 |  |
| `routed` | 4608 |  |
| `toW` | 4620 |  |
| `axisName` | 4623 | ports: named connection points on every part |
| `facePorts` | 4624 |  |
| `portsOf` | 4630 |  |
| `centreOf` | 4644 |  |
| `resolveEnd` | 4645 |  |
| `route` | 4655 |  |
| `isWaiting` | 4671 |  |
| `depsOf` | 4672 |  |
| `inRotor` | 4779 |  |
| `own` | 4800 |  |
| `keyList` | 4823 | times in seconds; smooth between keys (ease:"linear" for constant speed); all play in the "Operation" animation (length = last key, or style.cycle) |
| `smooth` | 4824 |  |
| `keyVal` | 4825 |  |
| `keyPose` | 4831 |  |
| `glbInto` | 4869 | imported-model animations: mode per clip run \| moving \| explode (stretched to that animation's length) \| own (kept as its own animation) \| off |
| `lerpHex` | 4896 |  |
| `fluidGeo` | 4899 |  |
| `along` | 4910 | o: { geo, bands:[{u0,u1,mat}], loops, phase, scaleFn(u), wobble:{amp,freq}, orient } |
| `tan` | 4915 |  |
| `uAt` | 4923 |  |
| `makeBands` | 4962 | colour bands along a route: before u0 colour in, from u0 to u1 a gradient in nb steps, after u1 colour out |
| `motionList` | 4974 |  |
| `buildMotion` | 4982 |  |
| `piv` | 4990 |  |
| `turnsOf` | 4996 |  |
| `rotAbout` | 5006 |  |
| `spin` | 5053 |  |
| `P2G.arClip` | 5215 | 'run': flows, fans and valves merged into one 12 s loop. |
| `P2G.addTags` | 5256 | turned to face outward from the model. mode 'full' = "21 · Inlet header", 'num' = "21" plus a legend board beside the model. |
| `srgb` | 5262 |  |
| `texCanvas` | 5264 |  |
| `plate` | 5276 |  |
| `tagMesh` | 5307 |  |
| `boxAt` | 5320 |  |
| `fitFont` | 5339 |  |
| `sh` | 5348 | o.rtl: Arabic board, read from the right; o.short: name only (text before "(" or ":"), so the board stays light |
| `P2G.tagTracks` | 5368 | Position (and show/hide) tracks that carry each baked tag along with its part in `clip`, sampled from the clip itself. |
| `P2G.arWrap` | 5388 | Wrap the model for AR: sitting on the floor (y = 0), centred, scaled so its longest side is `size` metres (0 = real size). |
| `P2G.isTemplate` | 5423 | a conveyor with params.from / params.to is the plant-scale gallery template; without them it is the detailed belt conveyor (B.conveyor) |
| `P2G.expand` | 5424 |  |
| `num` | 5427 |  |
| `W` | 5432 | local -> world (turn about +y, then move) |
| `D` | 5433 | directions |
| `sub` | 5436 |  |
| `route` | 5447 |  |

## 8. Files

### All files except AR models

| File | What it is |
|---|---|
| `.gitignore` |  |
| `.nojekyll` |  |
| `HANDOVER.md` | Patent2GLB — handover (8 Dec 2026, OLD) |
| `MAP.md` |  |
| `README.md` | Turn a 2D engineering or patent drawing (PNG, JPG or a PDF page) into an animated 3D model you can orbit in the browser and download as **.glb**. |
| `ROADMAP.md` | Patent2GLB roadmap |
| `ae/index.html` | Assembly editor, **built**: do not edit |
| `capstone/README.md` | Plant Q roadmap capstone (Day 5, Section 7.6) |
| `capstone/config.js` | Plant Q roadmap capstone settings. Edit these values; no other file needs to change. |
| `capstone/data.js` | Plant Q measure cards and calculations, shared by the team page and the trainer page. |
| `capstone/index.html` |  |
| `capstone/trainer.html` |  |
| `cement/crew.js` | The workers of the cement plant: invented people (Patent2GLB people studio) and K's own figure. Names, jobs and places: scenario.py. … |
| `cement/film.json` |  |
| `cement/index.html` |  |
| `cement/lens.js` | What happens to the material, drawn while the film runs: round close-ups, labels on the inner parts, process values. Pure drawing on a 2D canvas, … |
| `cement/page.js` | Cement plant with its workers, and twelve films about the process: cameras inside the machines, close-ups of the material (lens.js), names of the … |
| `cement/scenario.py` | The scenario of the twelve process films. One sentence = one camera shot. EDIT HERE, then: python3 tools/make_cement_film.py (speaks only changed … |
| `cement/voice/01-quarry-ar.mp3` |  |
| `cement/voice/01-quarry-en.mp3` |  |
| `cement/voice/02-crushing-ar.mp3` |  |
| `cement/voice/02-crushing-en.mp3` |  |
| `cement/voice/03-blending-ar.mp3` |  |
| `cement/voice/03-blending-en.mp3` |  |
| `cement/voice/04-raw-mill-ar.mp3` |  |
| `cement/voice/04-raw-mill-en.mp3` |  |
| `cement/voice/05-filter-silo-ar.mp3` |  |
| `cement/voice/05-filter-silo-en.mp3` |  |
| `cement/voice/06-preheater-ar.mp3` |  |
| `cement/voice/06-preheater-en.mp3` |  |
| `cement/voice/07-kiln-ar.mp3` |  |
| `cement/voice/07-kiln-en.mp3` |  |
| `cement/voice/08-cooler-ar.mp3` |  |
| `cement/voice/08-cooler-en.mp3` |  |
| `cement/voice/09-fuel-ar.mp3` |  |
| `cement/voice/09-fuel-en.mp3` |  |
| `cement/voice/10-ball-mill-ar.mp3` |  |
| `cement/voice/10-ball-mill-en.mp3` |  |
| `cement/voice/11-separator-ar.mp3` |  |
| `cement/voice/11-separator-en.mp3` |  |
| `cement/voice/12-packing-ar.mp3` |  |
| `cement/voice/12-packing-en.mp3` |  |
| `course/index.html` | course page for trainees |
| `cvd/cam.js` | Camera of the guided tour, metres. u = 0..1 of the spoken text, p = camera, l = looks at. focus = what he shows: a box [x, y, z, size] where the … |
| `cvd/index.html` |  |
| `cvd/nodes.js` | HAZOP nodes of the plant. Values: [name, value, source]. Source: doc = process document, plan = floor plan, guess = our assumption. need = what the … |
| `cvd/page.js` | (async () => { |
| `cvd/plant.js` | Plant data in metres: x to the right, z down on the plan, origin in the middle. |
| `cvd/scene.js` | The factory in 3D, from plant.js (metres). Needs three.js r147 and src/model.js. window.CVD.build(THREE, PLANT) |
| `cvd/texts.json` |  |
| `cvd/tour.json` |  |
| `cvd/voice/chillers.mp3` |  |
| `cvd/voice/end.mp3` |  |
| `cvd/voice/finish.mp3` |  |
| `cvd/voice/gasrooms.mp3` |  |
| `cvd/voice/h2gen.mp3` |  |
| `cvd/voice/h2tanks.mp3` |  |
| `cvd/voice/machine.mp3` |  |
| `cvd/voice/power.mp3` |  |
| `cvd/voice/pumps.mp3` |  |
| `cvd/voice/whole.mp3` |  |
| `examples/cement-plant.json` | Cement plant: from the quarry to the loaded truck |
| `examples/compressed-air.json` | Compressed air system with leaks |
| `examples/directional-valve.json` | 4/3 directional valve moving a hydraulic cylinder |
| `examples/dri-plant.json` | Direct reduction (DRI) plant — MIDREX-type gas loop and shaft furnace |
| `examples/eaf-detailed.json` | Electric arc furnace (EAF) — detailed: DRI-fed heat |
| `examples/eaf-heat-recovery.json` | EAF off-gas heat recovery (steam) and hot DRI charging |
| `examples/eaf-operating-cycle.json` | Electric arc furnace (EAF) — tap-to-tap operating cycle |
| `examples/effects.json` | Fire, smoke, water and molten steel — effects |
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
| `examples/workshop-hall.json` | Workshop hall with real objects |
| `fx/README.md` | Effects (fire, smoke, explosion, water, molten metal) |
| `fx/explosion.webp` |  |
| `fx/flame.webp` |  |
| `fx/smoke.webp` |  |
| `index.html` | main page, **built**: do not edit |
| `package.json` |  |
| `props/README.md` | These 3D objects are made from **NVIDIA PhysicalAI SimReady Assets**, published by NVIDIA Corporation at |
| `props/air_compressor.glb` |  |
| `props/air_hose_reel.glb` |  |
| `props/alarm_light.glb` |  |
| `props/angle_grinder.glb` |  |
| `props/bench_vise.glb` |  |
| `props/blower_fan.glb` |  |
| `props/bolt_cutter.glb` |  |
| `props/bottle_jack.glb` |  |
| `props/cable_reel.glb` |  |
| `props/ceiling_fan.glb` |  |
| `props/clamp_meter.glb` |  |
| `props/column_guard.glb` |  |
| `props/computer.glb` |  |
| `props/desk.glb` |  |
| `props/drill.glb` |  |
| `props/ear_muffs.glb` |  |
| `props/electric_box.glb` |  |
| `props/emergency_shower.glb` |  |
| `props/engine_hoist.glb` |  |
| `props/extinguisher_stand.glb` |  |
| `props/fence_gate.glb` |  |
| `props/fence_panel.glb` |  |
| `props/file_cabinet.glb` |  |
| `props/fire_button.glb` |  |
| `props/fire_extinguisher.glb` |  |
| `props/fire_hose_cabinet.glb` |  |
| `props/fire_point.glb` |  |
| `props/first_aid_cabinet.glb` |  |
| `props/first_aid_kit.glb` |  |
| `props/flammable_cabinet.glb` |  |
| `props/flashlight.glb` |  |
| `props/floor_fan.glb` |  |
| `props/floor_jack.glb` |  |
| `props/folding_barrier.glb` |  |
| `props/forklift.glb` |  |
| `props/gantry_crane.glb` |  |
| `props/gauge_set.glb` |  |
| `props/grease_gun.glb` |  |
| `props/guard_rail.glb` |  |
| `props/half_mask.glb` |  |
| `props/hall_corner.glb` |  |
| `props/hall_middle.glb` |  |
| `props/hall_wall.glb` |  |
| `props/hammer.glb` |  |
| `props/hand_truck.glb` |  |
| `props/hanging_lamp.glb` |  |
| `props/hard_hat.glb` |  |
| `props/hex_keys.glb` |  |
| `props/hose_reel_floor.glb` |  |
| `props/ibc_tank.glb` |  |
| `props/impact_wrench.glb` |  |
| `props/index.json` |  |
| `props/inspection_camera.glb` |  |
| `props/jerry_can.glb` |  |
| `props/keyboard.glb` |  |
| `props/leak_detector.glb` |  |
| `props/lift_table.glb` |  |
| `props/lockers.glb` |  |
| `props/long_ladder.glb` |  |
| `props/low_table.glb` |  |
| `props/manager_chair.glb` |  |
| `props/monitor.glb` |  |
| `props/mouse.glb` |  |
| `props/multimeter.glb` |  |
| `props/notepad.glb` |  |
| `props/office_bin.glb` |  |
| `props/office_chair.glb` |  |
| `props/office_monitor.glb` |  |
| `props/oil_tank.glb` |  |
| `props/oily_waste_bin.glb` |  |
| `props/oscilloscope.glb` |  |
| `props/pallet.glb` |  |
| `props/pallet_truck.glb` |  |
| `props/pen.glb` |  |
| `props/pipe_guard.glb` |  |
| `props/pipe_wrench.glb` |  |
| `props/plant_floor.glb` |  |
| `props/plastic_crate.glb` |  |
| `props/plastic_drum.glb` |  |
| `props/platform_cart.glb` |  |
| `props/platform_steps.glb` |  |
| `props/pliers.glb` |  |
| `props/printer.glb` |  |
| `props/rack.glb` |  |
| `props/ratchet.glb` |  |
| `props/reach_truck.glb` |  |
| `props/roller_conveyor.glb` |  |
| `props/roller_curve.glb` |  |
| `props/rolling_scaffold.glb` |  |
| `props/rugged_tablet.glb` |  |
| `props/safety_fence.glb` |  |
| `props/safety_sheets.glb` |  |
| `props/scrap_hopper.glb` |  |
| `props/screwdriver.glb` |  |
| `props/shelf_rack.glb` |  |
| `props/sign_electrical_room.glb` |  |
| `props/sign_flammable.glb` |  |
| `props/sign_hearing.glb` |  |
| `props/sign_high_voltage.glb` |  |
| `props/sign_no_smoking.glb` |  |
| `props/sign_ppe.glb` |  |
| `props/site_generator.glb` |  |
| `props/sledgehammer.glb` |  |
| `props/spill_kit.glb` |  |
| `props/stacker.glb` |  |
| `props/steel_bars.glb` |  |
| `props/steel_drum.glb` |  |
| `props/steel_table.glb` |  |
| `props/steel_tank.glb` |  |
| `props/step_ladder.glb` |  |
| `props/stool.glb` |  |
| `props/task_chair.glb` |  |
| `props/tilt_truck.glb` |  |
| `props/toilet.glb` |  |
| `props/tool_cabinet.glb` |  |
| `props/tool_cart.glb` |  |
| `props/tool_chest.glb` |  |
| `props/toolbox.glb` |  |
| `props/torque_wrench.glb` |  |
| `props/touch_terminal.glb` |  |
| `props/traffic_cone.glb` |  |
| `props/visitor_sofa.glb` |  |
| `props/wall_fan.glb` |  |
| `props/wall_light.glb` |  |
| `props/wall_screen.glb` |  |
| `props/wash_basin.glb` |  |
| `props/welding_set.glb` |  |
| `props/wet_floor_sign.glb` |  |
| `props/wheel_chock.glb` |  |
| `props/wood_crate.glb` |  |
| `props/work_light.glb` |  |
| `props/workbench.glb` |  |
| `props/wrench.glb` |  |
| `src/ae.html` | Assembly editor page |
| `src/call-guide.js` | Call the guide into ANY three.js page (also outside Patent2GLB). How to use: worker/HOW-TO-CALL-HIM.md |
| `src/director.js` | The film director of every guide tour. Rule for each tour, on every page (see worker/HOW-TO-CALL-HIM.md, "The film rule"): |
| `src/example.json` | first example (economizer) |
| `src/fx.js` | Living fire, smoke, explosion, water and molten metal for the web pages. |
| `src/img/fig2.jpg` |  |
| `src/img/hr-sheets.jpg` |  |
| `src/img/photo.jpg` |  |
| `src/img/sheet.jpg` |  |
| `src/layout-ui.js` | Layout → GLB: panel, plan view, projects, scans |
| `src/layout.js` | Layout → GLB: reads drawings and builds the floor |
| `src/model.js` | all part types and the builder `P2G.build` |
| `src/page.html` | main page: CSS, HTML, viewer, parts table, AI reader, export, AR |
| `src/people.js` | Invented people for the worker engine: men and women, 20 to 65 years, any origin and size. Nobody here is a real person. |
| `src/props.js` | Ready-made real objects (props/*.glb), loaded only when a model uses one. |
| `src/tour-video.js` | Makes a video file from a guide tour, in the browser, while it plays: picture, voice, subtitles, title and names. Nothing is sent anywhere. |
| `src/worker.js` | Worker: a jointed person with continuous skin (63 bones), K's own face, used by the part type "worker". |
| `tools/build.py` | builds both pages, palette defaults (`OVR`, `PRE`), then this map |
| `tools/export_glb.js` | FileReader:class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend&&this.onloadend()})}readAsDataURL(b){b.arrayBuffer().then … |
| `tools/gen_air.py` | Generator for examples/compressed-air.json — a compressed air system with leaks (supply side, header, users). |
| `tools/gen_caster.py` | Generator for examples/ladle-caster.json: after tapping, a twin ladle furnace, a twin-tank vacuum degasser and a |
| `tools/gen_cement.py` | Generator for examples/cement-plant.json: a dry-process cement plant from the quarry to loaded trucks (#ex=cem). |
| `tools/gen_common.py` | Small helpers shared by the steel-course generators (ladle preheater, compressed air, EAF heat recovery, site overview). |
| `tools/gen_dri.py` | Generator for examples/dri-plant.json — a generic MIDREX-type gas-based direct reduction (DR) module. |
| `tools/gen_eaf.py` | def part(id,type,label,ref='',size=None,pos=(0,0,0),params=None,finish=None,explode=None,rot=None,**kw): |
| `tools/gen_eaf_detail.py` | def part(id,type,label,ref='',size=None,pos=(0,0,0),params=None,finish=None,explode=None,rot=None,**kw): |
| `tools/gen_effects.py` | Effects example (#ex=fx): fire, smoke, explosion, water, oil and molten steel side by side, each in a small real situation. |
| `tools/gen_hall.py` | Workshop hall with real objects (#ex=hall): a 30 x 20 m hall made of six pieces, furnished from props/. |
| `tools/gen_ladle.py` | Generator for examples/ladle-preheater.json — vertical ladle preheater with a recuperator. |
| `tools/gen_library.py` | Parts library example (#ex=lib): one of each new component type at its real size. |
| `tools/gen_office_dxf.py` | A made-up office floor with its own small substation, drawn the way a CAD office does it: two DXF files with the same origin. |
| `tools/gen_site.py` | Generator for examples/plant-q-site.json — Plant Q site overview with energy meters (teaching layout, not the real plot plan). |
| `tools/gen_substation.py` | Generator for examples/plant-substation.json: plant electrical system of an EAF steel plant, drawn as a single-line |
| `tools/gen_whr.py` | Generator for examples/eaf-heat-recovery.json — EAF off-gas heat recovery (evaporative cooling + waste heat boiler + steam |
| `tools/gen_worker.py` | Example "Worker closes the valve of a pump": examples/worker-closes-valve.json (run: python3 tools/gen_worker.py) |
| `tools/guide/add_movie.py` | Put a movie file of the film director (button "Director" on the AR pages) on the site: python3 tools/guide/add_movie.py movie_&lt;id>.json … |
| `tools/guide/make.py` | texts.py -> voice/tour/&lt;id>/&lt;en\|ar>/&lt;number>.mp3 and ar/&lt;id>/guide.json (the guide person of the AR pages). Only changed sentences are … |
| `tools/guide/make_panel.py` | What he says after the panel job -> voice/panel/&lt;en\|ar>.mp3 and worker/panel.json""" |
| `tools/guide/more/hi.txt` |  |
| `tools/guide/more/labels.json` |  |
| `tools/guide/more/zh.txt` |  |
| `tools/guide/texts.py` | What the guide person says in the AR pages: one list per model, English and Arabic. |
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
| `tools/make_cement_film.py` | cement/scenario.py -> cement/film.json (shots, people, words with their seconds, real objects) and cement/voice/*.mp3. Only changed scenes are … |
| `tools/make_cvd_voice.py` | cvd/texts.json -> cvd/voice/*.mp3 and cvd/tour.json (words with their seconds). Only changed sentences are spoken again.""" |
| `tools/make_direct.py` | Direct model pages for QR codes: m/&lt;id>/ opens straight on the model, full screen, already running. |
| `tools/make_fx.py` | Moving pictures for fire, smoke, explosion and water (folder fx/). |
| `tools/make_map.py` | Writes MAP.md: every file, screen element, function and part type of this repository, with line numbers. |
| `tools/make_voice.py` | The guide's spoken sentences. Microsoft neural voices through edge-tts (the engine K used in know3). |
| `tools/props/convert.py` | Real objects for the models and for the worker: NVIDIA SimReady assets (CC BY 4.0) -> props/&lt;id>.glb, light enough for a phone. |
| `tools/props/items.py` | id used in Patent2GLB: (folder in nvidia/simready-assets, triangles wanted, options) |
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
| `tools/tests/cement_film.py` | One picture of every shot of the cement films: python3 tools/tests/cement_film.py OUTDIR [scene number ...] (python3 -m http.server 8765 in the repo … |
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
| `tools/tests/worker/alive.html` |  |
| `tools/tests/worker/alive.py` | is he alive? python3 tools/tests/worker/alive.py -> /tmp/alive_*.jpg and numbers (range of each movement in 60 s: mm, degrees) |
| `tools/tests/worker/alive_pages.py` | real pages: he lives while nobody touches him in the studio (and the edited pose does not change); Happy at 100 % on his own page. python3 … |
| `tools/tests/worker/ar_fx.py` | Living gas, fire and solids of an AR model from chosen stops: python3 ar_fx.py &lt;id> [seconds of the cycle] -> /tmp/fx_&lt;id>.jpg : simple shapes … |
| `tools/tests/worker/ar_guide.py` | The guide person on an AR page, as film strips. python3 ar_guide.py &lt;id> &lt;en\|ar> [secs per picture] -> /tmp/ag_&lt;id>.jpg |
| `tools/tests/worker/ar_live.py` | Living effects in the normal 3D view of an AR page. python3 ar_live.py &lt;id> [Still\|Running] [orbit "30deg 70deg 0.5m"] [target "0m 0m 0m"] -> … |
| `tools/tests/worker/ar_server.py` | R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/') |
| `tools/tests/worker/ar_turn.py` | He turns to the camera; and "next" in the middle of a move never makes him jump. python3 ar_turn.py &lt;id> -> /tmp/at_&lt;id>.jpg |
| `tools/tests/worker/audit.html` |  |
| `tools/tests/worker/audit.py` | Is any movement physically impossible? Every action: arm in the body, legs, things through him, balance (centre of mass over the feet; only allowed … |
| `tools/tests/worker/call_guide.html` |  |
| `tools/tests/worker/call_guide.py` | The guide called into a plain three.js page: old three, new three, a scene in millimetres. Needs three in NM and T186 (see jobs.py). |
| `tools/tests/worker/captured.py` | pictures of the movements taken from real people: python3 captured.py ["Name" ...] -> /tmp/cap_&lt;n>.jpg (rows: views, columns: time) and numbers |
| `tools/tests/worker/captured_page.py` | the real page: every movement taken from real people, computer and phone width: python3 captured_page.py -> /tmp/capp.jpg and errors |
| `tools/tests/worker/captured_people.py` | the same new movements, idle, words and faces on invented people: python3 captured_people.py -> /tmp/cpeople_a.jpg (machines), /tmp/cpeople_f.jpg … |
| `tools/tests/worker/captured_solid.py` | does anything of him go through the machine? lines along his arms, legs, body (centre and 8 lines on the skin) against every triangle of the … |
| `tools/tests/worker/clothes.py` | The dressing room (Clothes in the animation studio): every piece on and off by his own hands, cabin, outfits, exercise, phone and computer. python3 … |
| `tools/tests/worker/emotions.js` | Does he feel the right thing? node tools/tests/worker/emotions.js |
| `tools/tests/worker/emotions_page.py` | he reads a text and his face and body follow the words: python3 emotions_page.py -> /tmp/emo.jpg (pictures at each emotional word) and … |
| `tools/tests/worker/faces.html` |  |
| `tools/tests/worker/faces.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/film.py` | The film of a guide tour as a picture sheet, with the measured share of each part that can be seen. |
| `tools/tests/worker/gestures.html` |  |
| `tools/tests/worker/gestures.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/guide.py` | the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/guide_clicks.py` | real clicks: the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/guide_files.py` | NM='/home/claude/wk/nm/node_modules/three/';T6='/tmp/t186/node_modules/three/' |
| `tools/tests/worker/guide_voice.py` | voice and mouth of the guide on the web page. python3 guide.py &lt;example> &lt;w> &lt;h> t1,t2,... -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg |
| `tools/tests/worker/his_page.py` | NM='/home/claude/wk/nm/node_modules/three/' |
| `tools/tests/worker/his_panel.py` | his page at phone size: the full panel job, single steps, the camera at his hands, speaking with a feeling -> /tmp/hp.jpg |
| `tools/tests/worker/human.html` |  |
| `tools/tests/worker/human.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/iphone_check.py` | F=sys.argv[1];s=Usd.Stage.Open(F);print('times',s.GetStartTimeCode(),s.GetEndTimeCode(),'fps',s.GetTimeCodesPerSecond()) |
| `tools/tests/worker/iphone_make.py` | NM='/home/claude/wk/nm/node_modules/three/';T6='/tmp/t186/node_modules/three/' |
| `tools/tests/worker/iphone_view.html` |  |
| `tools/tests/worker/iphone_view.py` | sys.argv=['x'];src=open('/tmp/tt.py').read();exec(src[:src.index("c=[2.6")]) |
| `tools/tests/worker/jobs.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/langs.py` | Four languages: python3 langs.py [id] : the menu of the AR page and of the main page, voice, captions, names, pictures /tmp/lang_*.png |
| `tools/tests/worker/limits.html` |  |
| `tools/tests/worker/limits.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/movie.py` | The hidden film director: python3 movie.py &lt;id> [scene ...] ; OUT=dir ; SIZE=1100x760. Searches the path of each scene, checks that it plays, … |
| `tools/tests/worker/movie_main.py` | The film director on the MAIN page. python3 movie_main.py &lt;example> [scene] : fits the movie of the AR page here? own path, search, close; … |
| `tools/tests/worker/movie_page.py` | The film director on the real AR page: hidden button, dragging, cut, undo, his place, file, close. python3 movie_page.py [id] ; PHONE=1 for a phone … |
| `tools/tests/worker/movie_video.py` | A video straight from the film director: python3 movie_video.py &lt;id> &lt;scene> -> the page's own video sheet and file. Real time. |
| `tools/tests/worker/one_page.py` | the worker page (Show, People, Clothes, Make in one page): every button, back and forth, old links, phone: python3 one_page.py OUTDIR |
| `tools/tests/worker/page_film.py` | The guide film on the MAIN page (index.html). python3 page_film.py &lt;example id> [pictures] -> /tmp/mp00.png ... (one every 9 s), prints the caption |
| `tools/tests/worker/pages.py` | NM='/home/claude/wk/nm/node_modules/three/' |
| `tools/tests/worker/panel.html` |  |
| `tools/tests/worker/panel.py` | pictures and numbers of the electrical panel job -> /tmp/panel.jpg |
| `tools/tests/worker/people.py` | People tab: random people, sizes, crew, use in the studio, dressing, files, phone, guide. python3 tools/tests/worker/people.py [folder for pictures] |
| `tools/tests/worker/studio.py` | The animation studio: opens every own movement, changes it, saves, opens again, compares in millimetres; phone width. Needs three r147 in NM. |
| `tools/tests/worker/studio_recipe.py` | Recipes from the tab AI: four JSON texts, one of them wrong on purpose; depth in mm, pictures /tmp/q_*.jpg |
| `tools/tests/worker/studio_solid.py` | He cannot go through himself: named pulls, 45 wild pulls with the mouse, and the way between two poses (depth in mm). Pictures in /tmp/k*.png |
| `tools/tests/worker/timing.html` |  |
| `tools/tests/worker/timing.py` | M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'} |
| `tools/tests/worker/video.py` | Makes a real video from a guide tour in the page, with the buttons a person uses. python3 video.py &lt;id> [en\|ar] [tall] -> /tmp/tour_&lt;id>.* |
| `tools/tests/worker/view.html` |  |
| `tools/tests/worker/views.py` | All pictures the director found for every stop (whole, two, detail, named parts), one row per stop. Faster than film.py. |
| `tools/usdz_pack.py` | iPhone AR files: turn the exporter's usdz (one usda + hundreds of small geometry files) into |
| `tools/usdz_shrink.py` | Shrink a three.js USDZ: geometry files .usda -> binary .usdc; model.usda stays text (the phone page edits its ARsize scale).""" |
| `tools/usdz_slim.py` | Smaller iPhone files without a visible change: points stored more than once are kept once, and picture positions go away where a surface has no … |
| `tools/validate.js` | v.validateBytes(buf).then(r=>{const i=r.issues;console.log('errors',i.numErrors,'warnings',i.numWarnings,'infos',i.numInfos,'hints',i.numHints); |
| `tools/worker/README.md` | How the worker is made |
| `tools/worker/add_move.py` | Puts movements from the animation studio (worker/studio.html) into the library of the guide person. |
| `tools/worker/body.py` | rng=np.random.default_rng(4) |
| `tools/worker/capture.py` | Real hand and head movements for the guide person. |
| `tools/worker/head.py` | L=np.array(json.load(open('lm.json')));P=L*[1,-1,-1] |
| `tools/worker/ict_face.py` | His mouth and face muscles from scans of real faces. |
| `tools/worker/people.py` | Heads of invented people -> worker/people.json. Source: MakeHuman base mesh and shape targets (CC0 1.0), as packed in the python wheel "anny" … |
| `valve/directional-valve-4-3.glb` |  |
| `valve/index.html` |  |
| `valve/model.js` |  |
| `version.json` |  |
| `voice/ca/comp2.mp3` |  |
| `voice/ca/dryer.mp3` |  |
| `voice/ca/leakL2.mp3` |  |
| `voice/ca/leakL3.mp3` |  |
| `voice/ca/wetrx.mp3` |  |
| `voice/panel/ar.mp3` |  |
| `voice/panel/en.mp3` |  |
| `voice/tour/ca/ar/1.mp3` |  |
| `voice/tour/ca/ar/12.mp3` |  |
| `voice/tour/ca/ar/3.mp3` |  |
| `voice/tour/ca/ar/L2-read.mp3` |  |
| `voice/tour/ca/ar/L2.mp3` |  |
| `voice/tour/ca/ar/L3-read.mp3` |  |
| `voice/tour/ca/ar/L3.mp3` |  |
| `voice/tour/ca/ar/P2-read.mp3` |  |
| `voice/tour/ca/ar/P2.mp3` |  |
| `voice/tour/ca/ar/whole.mp3` |  |
| `voice/tour/ca/en/1.mp3` |  |
| `voice/tour/ca/en/12.mp3` |  |
| `voice/tour/ca/en/3.mp3` |  |
| `voice/tour/ca/en/L2-read.mp3` |  |
| `voice/tour/ca/en/L2.mp3` |  |
| `voice/tour/ca/en/L3-read.mp3` |  |
| `voice/tour/ca/en/L3.mp3` |  |
| `voice/tour/ca/en/P2-read.mp3` |  |
| `voice/tour/ca/en/P2.mp3` |  |
| `voice/tour/ca/en/whole.mp3` |  |
| `voice/tour/ca/hi/1.mp3` |  |
| `voice/tour/ca/hi/12.mp3` |  |
| `voice/tour/ca/hi/3.mp3` |  |
| `voice/tour/ca/hi/L2-read.mp3` |  |
| `voice/tour/ca/hi/L2.mp3` |  |
| `voice/tour/ca/hi/L3-read.mp3` |  |
| `voice/tour/ca/hi/L3.mp3` |  |
| `voice/tour/ca/hi/P2-read.mp3` |  |
| `voice/tour/ca/hi/P2.mp3` |  |
| `voice/tour/ca/hi/whole.mp3` |  |
| `voice/tour/ca/zh/1.mp3` |  |
| `voice/tour/ca/zh/12.mp3` |  |
| `voice/tour/ca/zh/3.mp3` |  |
| `voice/tour/ca/zh/L2-read.mp3` |  |
| `voice/tour/ca/zh/L2.mp3` |  |
| `voice/tour/ca/zh/L3-read.mp3` |  |
| `voice/tour/ca/zh/L3.mp3` |  |
| `voice/tour/ca/zh/P2-read.mp3` |  |
| `voice/tour/ca/zh/P2.mp3` |  |
| `voice/tour/ca/zh/whole.mp3` |  |
| `voice/tour/dri/ar/1.mp3` |  |
| `voice/tour/dri/ar/10.mp3` |  |
| `voice/tour/dri/ar/16.mp3` |  |
| `voice/tour/dri/ar/24-read.mp3` |  |
| `voice/tour/dri/ar/24.mp3` |  |
| `voice/tour/dri/ar/30.mp3` |  |
| `voice/tour/dri/ar/45.mp3` |  |
| `voice/tour/dri/ar/whole.mp3` |  |
| `voice/tour/dri/en/1.mp3` |  |
| `voice/tour/dri/en/10.mp3` |  |
| `voice/tour/dri/en/16.mp3` |  |
| `voice/tour/dri/en/24-read.mp3` |  |
| `voice/tour/dri/en/24.mp3` |  |
| `voice/tour/dri/en/30.mp3` |  |
| `voice/tour/dri/en/45.mp3` |  |
| `voice/tour/dri/en/whole.mp3` |  |
| `voice/tour/dri/hi/1.mp3` |  |
| `voice/tour/dri/hi/10.mp3` |  |
| `voice/tour/dri/hi/16.mp3` |  |
| `voice/tour/dri/hi/24-read.mp3` |  |
| `voice/tour/dri/hi/24.mp3` |  |
| `voice/tour/dri/hi/30.mp3` |  |
| `voice/tour/dri/hi/45.mp3` |  |
| `voice/tour/dri/hi/whole.mp3` |  |
| `voice/tour/dri/zh/1.mp3` |  |
| `voice/tour/dri/zh/10.mp3` |  |
| `voice/tour/dri/zh/16.mp3` |  |
| `voice/tour/dri/zh/24-read.mp3` |  |
| `voice/tour/dri/zh/24.mp3` |  |
| `voice/tour/dri/zh/30.mp3` |  |
| `voice/tour/dri/zh/45.mp3` |  |
| `voice/tour/dri/zh/whole.mp3` |  |
| `voice/tour/eaf/ar/1.mp3` |  |
| `voice/tour/eaf/ar/17.mp3` |  |
| `voice/tour/eaf/ar/22.mp3` |  |
| `voice/tour/eaf/ar/27.mp3` |  |
| `voice/tour/eaf/ar/5-read.mp3` |  |
| `voice/tour/eaf/ar/5.mp3` |  |
| `voice/tour/eaf/ar/7.mp3` |  |
| `voice/tour/eaf/ar/whole.mp3` |  |
| `voice/tour/eaf/en/1.mp3` |  |
| `voice/tour/eaf/en/17.mp3` |  |
| `voice/tour/eaf/en/22.mp3` |  |
| `voice/tour/eaf/en/27.mp3` |  |
| `voice/tour/eaf/en/5-read.mp3` |  |
| `voice/tour/eaf/en/5.mp3` |  |
| `voice/tour/eaf/en/7.mp3` |  |
| `voice/tour/eaf/en/whole.mp3` |  |
| `voice/tour/eaf/hi/1.mp3` |  |
| `voice/tour/eaf/hi/17.mp3` |  |
| `voice/tour/eaf/hi/22.mp3` |  |
| `voice/tour/eaf/hi/27.mp3` |  |
| `voice/tour/eaf/hi/5-read.mp3` |  |
| `voice/tour/eaf/hi/5.mp3` |  |
| `voice/tour/eaf/hi/7.mp3` |  |
| `voice/tour/eaf/hi/whole.mp3` |  |
| `voice/tour/eaf/zh/1.mp3` |  |
| `voice/tour/eaf/zh/17.mp3` |  |
| `voice/tour/eaf/zh/22.mp3` |  |
| `voice/tour/eaf/zh/27.mp3` |  |
| `voice/tour/eaf/zh/5-read.mp3` |  |
| `voice/tour/eaf/zh/5.mp3` |  |
| `voice/tour/eaf/zh/7.mp3` |  |
| `voice/tour/eaf/zh/whole.mp3` |  |
| `voice/tour/eafd/ar/1.mp3` |  |
| `voice/tour/eafd/ar/30.mp3` |  |
| `voice/tour/eafd/ar/40.mp3` |  |
| `voice/tour/eafd/ar/42-read.mp3` |  |
| `voice/tour/eafd/ar/42.mp3` |  |
| `voice/tour/eafd/ar/47.mp3` |  |
| `voice/tour/eafd/ar/52-read.mp3` |  |
| `voice/tour/eafd/ar/52.mp3` |  |
| `voice/tour/eafd/ar/8.mp3` |  |
| `voice/tour/eafd/ar/whole.mp3` |  |
| `voice/tour/eafd/en/1.mp3` |  |
| `voice/tour/eafd/en/30.mp3` |  |
| `voice/tour/eafd/en/40.mp3` |  |
| `voice/tour/eafd/en/42-read.mp3` |  |
| `voice/tour/eafd/en/42.mp3` |  |
| `voice/tour/eafd/en/47.mp3` |  |
| `voice/tour/eafd/en/52-read.mp3` |  |
| `voice/tour/eafd/en/52.mp3` |  |
| `voice/tour/eafd/en/8.mp3` |  |
| `voice/tour/eafd/en/whole.mp3` |  |
| `voice/tour/eafd/hi/1.mp3` |  |
| `voice/tour/eafd/hi/30.mp3` |  |
| `voice/tour/eafd/hi/40.mp3` |  |
| `voice/tour/eafd/hi/42-read.mp3` |  |
| `voice/tour/eafd/hi/42.mp3` |  |
| `voice/tour/eafd/hi/47.mp3` |  |
| `voice/tour/eafd/hi/52-read.mp3` |  |
| `voice/tour/eafd/hi/52.mp3` |  |
| `voice/tour/eafd/hi/8.mp3` |  |
| `voice/tour/eafd/hi/whole.mp3` |  |
| `voice/tour/eafd/zh/1.mp3` |  |
| `voice/tour/eafd/zh/30.mp3` |  |
| `voice/tour/eafd/zh/40.mp3` |  |
| `voice/tour/eafd/zh/42-read.mp3` |  |
| `voice/tour/eafd/zh/42.mp3` |  |
| `voice/tour/eafd/zh/47.mp3` |  |
| `voice/tour/eafd/zh/52-read.mp3` |  |
| `voice/tour/eafd/zh/52.mp3` |  |
| `voice/tour/eafd/zh/8.mp3` |  |
| `voice/tour/eafd/zh/whole.mp3` |  |
| `voice/tour/eco/ar/11.mp3` |  |
| `voice/tour/eco/ar/26-read.mp3` |  |
| `voice/tour/eco/ar/26.mp3` |  |
| `voice/tour/eco/ar/30.mp3` |  |
| `voice/tour/eco/ar/44-read.mp3` |  |
| `voice/tour/eco/ar/44.mp3` |  |
| `voice/tour/eco/ar/B.mp3` |  |
| `voice/tour/eco/ar/whole.mp3` |  |
| `voice/tour/eco/en/11.mp3` |  |
| `voice/tour/eco/en/26-read.mp3` |  |
| `voice/tour/eco/en/26.mp3` |  |
| `voice/tour/eco/en/30.mp3` |  |
| `voice/tour/eco/en/44-read.mp3` |  |
| `voice/tour/eco/en/44.mp3` |  |
| `voice/tour/eco/en/B.mp3` |  |
| `voice/tour/eco/en/whole.mp3` |  |
| `voice/tour/eco/hi/11.mp3` |  |
| `voice/tour/eco/hi/26-read.mp3` |  |
| `voice/tour/eco/hi/26.mp3` |  |
| `voice/tour/eco/hi/30.mp3` |  |
| `voice/tour/eco/hi/44-read.mp3` |  |
| `voice/tour/eco/hi/44.mp3` |  |
| `voice/tour/eco/hi/B.mp3` |  |
| `voice/tour/eco/hi/whole.mp3` |  |
| `voice/tour/eco/zh/11.mp3` |  |
| `voice/tour/eco/zh/26-read.mp3` |  |
| `voice/tour/eco/zh/26.mp3` |  |
| `voice/tour/eco/zh/30.mp3` |  |
| `voice/tour/eco/zh/44-read.mp3` |  |
| `voice/tour/eco/zh/44.mp3` |  |
| `voice/tour/eco/zh/B.mp3` |  |
| `voice/tour/eco/zh/whole.mp3` |  |
| `voice/tour/end/ar/end.mp3` |  |
| `voice/tour/end/en/end.mp3` |  |
| `voice/tour/end/hi/end.mp3` |  |
| `voice/tour/end/zh/end.mp3` |  |
| `voice/tour/lfc/ar/10.mp3` |  |
| `voice/tour/lfc/ar/17.mp3` |  |
| `voice/tour/lfc/ar/20.mp3` |  |
| `voice/tour/lfc/ar/24-read.mp3` |  |
| `voice/tour/lfc/ar/24.mp3` |  |
| `voice/tour/lfc/ar/5.mp3` |  |
| `voice/tour/lfc/ar/8.mp3` |  |
| `voice/tour/lfc/ar/whole.mp3` |  |
| `voice/tour/lfc/en/10.mp3` |  |
| `voice/tour/lfc/en/17.mp3` |  |
| `voice/tour/lfc/en/20.mp3` |  |
| `voice/tour/lfc/en/24-read.mp3` |  |
| `voice/tour/lfc/en/24.mp3` |  |
| `voice/tour/lfc/en/5.mp3` |  |
| `voice/tour/lfc/en/8.mp3` |  |
| `voice/tour/lfc/en/whole.mp3` |  |
| `voice/tour/lfc/hi/10.mp3` |  |
| `voice/tour/lfc/hi/17.mp3` |  |
| `voice/tour/lfc/hi/20.mp3` |  |
| `voice/tour/lfc/hi/24-read.mp3` |  |
| `voice/tour/lfc/hi/24.mp3` |  |
| `voice/tour/lfc/hi/5.mp3` |  |
| `voice/tour/lfc/hi/8.mp3` |  |
| `voice/tour/lfc/hi/whole.mp3` |  |
| `voice/tour/lfc/zh/10.mp3` |  |
| `voice/tour/lfc/zh/17.mp3` |  |
| `voice/tour/lfc/zh/20.mp3` |  |
| `voice/tour/lfc/zh/24-read.mp3` |  |
| `voice/tour/lfc/zh/24.mp3` |  |
| `voice/tour/lfc/zh/5.mp3` |  |
| `voice/tour/lfc/zh/8.mp3` |  |
| `voice/tour/lfc/zh/whole.mp3` |  |
| `voice/tour/lp/ar/1.mp3` |  |
| `voice/tour/lp/ar/10.mp3` |  |
| `voice/tour/lp/ar/12.mp3` |  |
| `voice/tour/lp/ar/18.mp3` |  |
| `voice/tour/lp/ar/2.mp3` |  |
| `voice/tour/lp/ar/9-read.mp3` |  |
| `voice/tour/lp/ar/9.mp3` |  |
| `voice/tour/lp/ar/whole.mp3` |  |
| `voice/tour/lp/en/1.mp3` |  |
| `voice/tour/lp/en/10.mp3` |  |
| `voice/tour/lp/en/12.mp3` |  |
| `voice/tour/lp/en/18.mp3` |  |
| `voice/tour/lp/en/2.mp3` |  |
| `voice/tour/lp/en/9-read.mp3` |  |
| `voice/tour/lp/en/9.mp3` |  |
| `voice/tour/lp/en/whole.mp3` |  |
| `voice/tour/lp/hi/1.mp3` |  |
| `voice/tour/lp/hi/10.mp3` |  |
| `voice/tour/lp/hi/12.mp3` |  |
| `voice/tour/lp/hi/18.mp3` |  |
| `voice/tour/lp/hi/2.mp3` |  |
| `voice/tour/lp/hi/9-read.mp3` |  |
| `voice/tour/lp/hi/9.mp3` |  |
| `voice/tour/lp/hi/whole.mp3` |  |
| `voice/tour/lp/zh/1.mp3` |  |
| `voice/tour/lp/zh/10.mp3` |  |
| `voice/tour/lp/zh/12.mp3` |  |
| `voice/tour/lp/zh/18.mp3` |  |
| `voice/tour/lp/zh/2.mp3` |  |
| `voice/tour/lp/zh/9-read.mp3` |  |
| `voice/tour/lp/zh/9.mp3` |  |
| `voice/tour/lp/zh/whole.mp3` |  |
| `voice/tour/site/ar/1.mp3` |  |
| `voice/tour/site/ar/14-read.mp3` |  |
| `voice/tour/site/ar/14.mp3` |  |
| `voice/tour/site/ar/4.mp3` |  |
| `voice/tour/site/ar/G1-read.mp3` |  |
| `voice/tour/site/ar/G1.mp3` |  |
| `voice/tour/site/ar/M2.mp3` |  |
| `voice/tour/site/ar/T1-read.mp3` |  |
| `voice/tour/site/ar/T1.mp3` |  |
| `voice/tour/site/ar/whole.mp3` |  |
| `voice/tour/site/en/1.mp3` |  |
| `voice/tour/site/en/14-read.mp3` |  |
| `voice/tour/site/en/14.mp3` |  |
| `voice/tour/site/en/4.mp3` |  |
| `voice/tour/site/en/G1-read.mp3` |  |
| `voice/tour/site/en/G1.mp3` |  |
| `voice/tour/site/en/M2.mp3` |  |
| `voice/tour/site/en/T1-read.mp3` |  |
| `voice/tour/site/en/T1.mp3` |  |
| `voice/tour/site/en/whole.mp3` |  |
| `voice/tour/site/hi/1.mp3` |  |
| `voice/tour/site/hi/14-read.mp3` |  |
| `voice/tour/site/hi/14.mp3` |  |
| `voice/tour/site/hi/4.mp3` |  |
| `voice/tour/site/hi/G1-read.mp3` |  |
| `voice/tour/site/hi/G1.mp3` |  |
| `voice/tour/site/hi/M2.mp3` |  |
| `voice/tour/site/hi/T1-read.mp3` |  |
| `voice/tour/site/hi/T1.mp3` |  |
| `voice/tour/site/hi/whole.mp3` |  |
| `voice/tour/site/zh/1.mp3` |  |
| `voice/tour/site/zh/14-read.mp3` |  |
| `voice/tour/site/zh/14.mp3` |  |
| `voice/tour/site/zh/4.mp3` |  |
| `voice/tour/site/zh/G1-read.mp3` |  |
| `voice/tour/site/zh/G1.mp3` |  |
| `voice/tour/site/zh/M2.mp3` |  |
| `voice/tour/site/zh/T1-read.mp3` |  |
| `voice/tour/site/zh/T1.mp3` |  |
| `voice/tour/site/zh/whole.mp3` |  |
| `voice/tour/sub/ar/17.mp3` |  |
| `voice/tour/sub/ar/19.mp3` |  |
| `voice/tour/sub/ar/21-read.mp3` |  |
| `voice/tour/sub/ar/21.mp3` |  |
| `voice/tour/sub/ar/3.mp3` |  |
| `voice/tour/sub/ar/5.mp3` |  |
| `voice/tour/sub/ar/6-read.mp3` |  |
| `voice/tour/sub/ar/6.mp3` |  |
| `voice/tour/sub/ar/whole.mp3` |  |
| `voice/tour/sub/en/17.mp3` |  |
| `voice/tour/sub/en/19.mp3` |  |
| `voice/tour/sub/en/21-read.mp3` |  |
| `voice/tour/sub/en/21.mp3` |  |
| `voice/tour/sub/en/3.mp3` |  |
| `voice/tour/sub/en/5.mp3` |  |
| `voice/tour/sub/en/6-read.mp3` |  |
| `voice/tour/sub/en/6.mp3` |  |
| `voice/tour/sub/en/whole.mp3` |  |
| `voice/tour/sub/hi/17.mp3` |  |
| `voice/tour/sub/hi/19.mp3` |  |
| `voice/tour/sub/hi/21-read.mp3` |  |
| `voice/tour/sub/hi/21.mp3` |  |
| `voice/tour/sub/hi/3.mp3` |  |
| `voice/tour/sub/hi/5.mp3` |  |
| `voice/tour/sub/hi/6-read.mp3` |  |
| `voice/tour/sub/hi/6.mp3` |  |
| `voice/tour/sub/hi/whole.mp3` |  |
| `voice/tour/sub/zh/17.mp3` |  |
| `voice/tour/sub/zh/19.mp3` |  |
| `voice/tour/sub/zh/21-read.mp3` |  |
| `voice/tour/sub/zh/21.mp3` |  |
| `voice/tour/sub/zh/3.mp3` |  |
| `voice/tour/sub/zh/5.mp3` |  |
| `voice/tour/sub/zh/6-read.mp3` |  |
| `voice/tour/sub/zh/6.mp3` |  |
| `voice/tour/sub/zh/whole.mp3` |  |
| `voice/tour/whr/ar/15.mp3` |  |
| `voice/tour/whr/ar/20.mp3` |  |
| `voice/tour/whr/ar/27-read.mp3` |  |
| `voice/tour/whr/ar/27.mp3` |  |
| `voice/tour/whr/ar/4.mp3` |  |
| `voice/tour/whr/ar/6.mp3` |  |
| `voice/tour/whr/ar/9.mp3` |  |
| `voice/tour/whr/ar/whole.mp3` |  |
| `voice/tour/whr/en/15.mp3` |  |
| `voice/tour/whr/en/20.mp3` |  |
| `voice/tour/whr/en/27-read.mp3` |  |
| `voice/tour/whr/en/27.mp3` |  |
| `voice/tour/whr/en/4.mp3` |  |
| `voice/tour/whr/en/6.mp3` |  |
| `voice/tour/whr/en/9.mp3` |  |
| `voice/tour/whr/en/whole.mp3` |  |
| `voice/tour/whr/hi/15.mp3` |  |
| `voice/tour/whr/hi/20.mp3` |  |
| `voice/tour/whr/hi/27-read.mp3` |  |
| `voice/tour/whr/hi/27.mp3` |  |
| `voice/tour/whr/hi/4.mp3` |  |
| `voice/tour/whr/hi/6.mp3` |  |
| `voice/tour/whr/hi/9.mp3` |  |
| `voice/tour/whr/hi/whole.mp3` |  |
| `voice/tour/whr/zh/15.mp3` |  |
| `voice/tour/whr/zh/20.mp3` |  |
| `voice/tour/whr/zh/27-read.mp3` |  |
| `voice/tour/whr/zh/27.mp3` |  |
| `voice/tour/whr/zh/4.mp3` |  |
| `voice/tour/whr/zh/6.mp3` |  |
| `voice/tour/whr/zh/9.mp3` |  |
| `voice/tour/whr/zh/whole.mp3` |  |
| `voice/voice.json` |  |
| `worker/HOW-TO-CALL-HIM.md` | The guide person: how to call him into any project |
| `worker/ICT-LICENSE.txt` |  |
| `worker/captures.json` |  |
| `worker/dress.js` | The dressing room of the guide person: a table with his safety equipment, a changing cabin, outfits, and the exercise "What is missing?". |
| `worker/head.jpg` |  |
| `worker/index.html` |  |
| `worker/moves.json` |  |
| `worker/panel.json` |  |
| `worker/people.json` |  |
| `worker/show.js` | The worker page, part "Show": actions, poses, feelings, speaking, joints. It shares the worker W and the picture G with worker/studio.js (People, … |
| `worker/stage.js` | props + scene shared by the viewer and the test pictures |
| `worker/studio.html` |  |
| `worker/studio.js` | The worker page, parts People, Clothes and Make (the animation studio): move the guide person by hand, save the movement as a file. Engine: `studio` … |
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
