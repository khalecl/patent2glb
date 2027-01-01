# The guide person: how to call him into any project

He is a jointed man (1.75 m, helmet, gloves and safety glasses on). He walks to the objects you name, goes around obstacles, looks, points, explains with voice and moving lips, and shows feelings.
Look at him: https://khalecl.github.io/patent2glb/worker/

## Way A: any web page made with three.js (another project)

```html
<script src="https://khalecl.github.io/patent2glb/src/call-guide.js"></script>
```
```js
const guide = await P2G.callGuide({
  THREE, scene, camera,
  stops: [
    { object: 'tank', say: 'This is the storage tank.' },            // name of the object, or the object itself
    { object: pump,   say: 'And this is the pump.', feel: 'Happy' }
  ]
});
startButton.onclick = () => guide.tour();      // a phone allows sound only after a tap
// in your draw loop, every frame, dt = seconds since the last frame:
guide.update(dt);
```
That is all. The first call loads about 3 MB, so call him after your own model is visible.

### Commands
| Command | What he does |
|---|---|
| `guide.tour()` / `guide.tour({ loop: true })` / `guide.tour({ from: 2 })` | the whole tour / again and again / from the third stop |
| `guide.goTo('pump')` or `guide.goTo(object, 'other words')` | walks to one stop and explains. Use it for a tap: pass the object that was hit |
| `guide.say('Good morning.', { feel: 'Happy', level: 2 })` | speaks where he stands (`audio: 'file.mp3'` also possible) |
| `guide.feel('Surprised', 3)` | a feeling, strength 1 to 3 |
| `guide.act('Lock and tag')` | an action, again and again until the next command; `{ once: true }` = one time |
| `guide.act('Find a leak', { target: 'valve3' })` | points the tool at your own object (also 'Measure temperature'). He does it from where he stands, so send him there first |
| `guide.ask({ question: '...', answers: ['A', 'B', 'C'], right: 1 })` | a quiz with buttons (`right` counts from 0). He is happy, or shows the right answer. Own words: `good`, `bad`. Gives back true or false (a Promise) |
| `guide.stop()` / `guide.dispose()` | stands at ease / leaves the scene |
| `guide.busy`, `guide.actions`, `guide.feelings` | is he busy; lists of names |

Feelings: Neutral, Happy, Thinking, Explaining, Confident, Surprised, Emphatic, Worried, Angry, Afraid, Loving.
Actions that need nothing around him: Wave, Write in a notebook, Use a calculator, Work on a tablet, Open a cover (screwdriver), Loosen bolts (spanner), Press the emergency stop, Lock and tag, Measure current (clamp meter), Loosen bolts (impact wrench), Read a gauge, Find a leak, Measure temperature, Speak on the radio, Stop! (hand sign), Talk with his hands, Stand at ease. Tools and stands come with him. "Turn a valve", "Lift a box" and "Climb a ladder" move only his body here: the wheel, box and ladder come with him only in Way B.

### Settings of `callGuide`
| Setting | Meaning | If you leave it out |
|---|---|---|
| `metre` | scene units in one metre (1000 for a model in millimetres) | 1 |
| `floor` | height of the floor, in scene units | found by itself |
| `start: [x, z]` | where he stands first, in scene units | the middle |
| `height` | his height in metres | 1.75 |
| `voice: false` | caption only | speaks |
| `caption: false` or `caption: text => ...` | no caption box, or your own | a box at the bottom |
| `ignore: ['sky', ...]` | objects that are no obstacle | none |
| `on: (event, x) => ...` | tells you `walk`, `say`, `end`, `answer`, and `machine` with a number from 1 (runs) to 0 (stands): he presses the emergency stop or locks the isolator, and your pump stops: `if (event === 'machine') pumpSpeed = x` | nothing |
| `ppe: false`, `glasses: false` | without helmet and gloves, without glasses | on |

Each stop: `object`, `say`, and if wanted `act` (after speaking he uses what he carries: `find_leak`, `measure_temperature`, `notebook`, `calculator`, `tablet`, `radio`, `stop_sign`), `feel`, `level`, `audio` (sound file), `words` (`[[start, length, word], ...]` for exact lips), `stand: [x, z]` (his place, in metres).

### Voice
With `audio` he plays your file. Without it, the voice of the phone or computer reads the text, English or Arabic. No voice there: the caption stays. Recorded sentences sound best: `tools/make_voice.py` shows how they are made.

## Way B: a model inside Patent2GLB
Switch on "Guide person". For your own words add to the model: `"meta": { "tour": [ { "part": "pump1", "say": "This is the pump.", "act": "measure_temperature" } ] }` (`act` only if wanted). Recorded voice: add the model to `EX` in `tools/make_voice.py`, run it, then `tools/build.py`. This way he also goes into the GLB and iPhone AR files (walks, points, captions; no sound, no moving lips).
As a normal worker: `{"type":"worker","size":[1.75],"pos":[x,0,z],"rot":[0,deg,0],"params":{"action":"turn_valve"}}`; other actions: walk, lift_box, wave, climb_ladder, notebook, calculator, tablet, screwdriver, spanner, emergency_stop, lock_and_tag, read_gauge, find_leak, measure_temperature, radio, stop_sign, talk.

## Limits
- three.js pages only. Tested with versions 0.147 and 0.186. Not for Unity, PowerPoint or video.
- He needs about 60 cm of free way. A closed room without a door opening cannot be reached.
- He reads the scene once. After big changes call `dispose()` and `callGuide` again.
- One floor: he does not take stairs.
- The numbers on his tools (78 °C, 6.6 bar) are examples, not measurements of your model.
- He has K's real face. Use him only in K's own projects.

## Movements made by hand: the animation studio
Worker page, button **Make** (https://khalecl.github.io/patent2glb/worker/#make): pull the orange dots, set poses on the time line, give him tools from `props/`, or open one of his own movements and change the whole of it or one moment. "Save the file" gives `movement_<name>.json`.
Into the library: `python3 tools/worker/add_move.py file.json`, then `tools/build.py`. After that it is a normal action: `guide.act('Name')`, `act: 'Name'` in a tour stop, a button on the page of the guide person. The words under "When should he use it?" are in `about`: read them when you write a tour.
How it works: `studio` in `src/worker.js`. A movement = `base` (an own action or a pose) + `all` (a change of the whole movement) + `keys` (changes at moments, as turns of the bones) + `tools`. `replaces` = it takes the place of an own action. Web pages only, not in GLB or iPhone files. A movement that travels (walk, run) cannot be the `act` of a tour stop.
Tab AI: `PROMPT` in `worker/studio.js` is the instruction for any AI; `recipe()` builds the movement from its JSON (centimetres, degrees) and reports what was not possible.
His body is solid: `armHit` (how deep), `armFree` (pushes the arm out), `legHit` in `src/worker.js`; `pull` in `worker/studio.js` moves in small steps from the last good place.
Tests: `tools/tests/worker/studio.py`, `studio_solid.py`.

## Adding a new action (for the developer)
Every new or changed action must pass `tools/tests/worker/audit.py` (nothing through him, nothing floating, feet do not slide, weight over the feet) AND be looked at from the front and the side. `Lift a box` is 9.4 s long: he stands, goes down, lifts, holds, puts it down, stands up.
`ACTIONS` in `src/worker.js`: `{ T: seconds, run(t) { ...setPose / reach... } }`; tools he holds are in `makeGear`. Then run `tools/tests/worker/limits.py` (nothing through the body, no jumps) and `tools/tests/worker/call_guide.py`.

## Scaffold, long ways, two languages

- `scaffold` (default on): a stop that starts higher than about 2 m gets a platform with guard rails. He gets on once; between high stops the platform drives with him, up there when the way is free, or low when something is in the way; he gets off before the next low stop. So put the high stops first and the low ones after them. The platform is a self-driving scissor lift, because nobody may ride on a scaffold tower that is being moved. Per stop: `lift: true` / `false`. Switch it off with `scaffold: false`.
- `camera`: give the page's camera and he turns to it: eyes and head at once, then the body with small steps. `look(dt)` keeps this alive while the tour is paused.
- `startNear: true`: when the first stop is high, he already waits beside the platform.
- `maxWalk` (metres): on a longer way he walks the first and the last part; the middle is skipped with a short fade (`guide.now.dim` is 0 to 1, draw your own fade with it).
- `goTo(stop, { say, audio, words, secs })` speaks other words at the same stop: this is how one tour speaks English and Arabic.
- `pause(true / false)`; `now` tells what he does (`seg`: walk, hop, lift, stay...). Event `done`: he finished one stop.
- `audioEl`: give one `Audio` element that was started inside a tap. A phone blocks sound that starts by itself.
- Two stops may use the same object.

## The guide on the AR pages (`ar/<model>/`)

Button "Guide" / "المرشد" on every page. Files:

| File | What |
|---|---|
| `tools/guide/texts.py` | his words, English and Arabic, with the source of each fact. Edit here |
| `tools/guide/make.py [model]` | records the voices (only changed sentences) and writes `ar/<model>/guide.json` |
| `ar/guide-tour.js` | the scene, the camera and the tour |
| `tools/make_ar.py --pages` | writes the AR web pages again without building the AR files again |
| `tools/tests/worker/ar_guide.py eaf ar` | film strip of a tour for checking |
| `tools/tests/worker/ar_turn.py eaf en` | does he turn to the camera, and does Next in the middle of a move work |

Optional fields of a stop in `texts.py`: `act`, `feel`, `lift`, `at` (stand at another part number), `mesh` (one piece of a long part).
A section page (for example `ar/whr/steam/`) shows only his stops of that section; with fewer than two stops its button opens the page of the whole model.
The voices are saved on the phone after the first start (cache `p2g-voice`).
He is on the web page, at the real size of the model. He is not inside the phone's own AR camera view yet.

## Electrical panel, speaking with a feeling, camera at his hands

- `W.panelJob(['open', 'off', 'withdraw', 'insert', 'on', 'close'], state)` gives `{ T, run(t), steps, end }`. Steps: `open close off on trip withdraw insert point_lever point_test point_handles point_lamps`. The state is `{ door, lev, out }`; give `end` to the next job. Missing safe steps are added by themselves (never out while ON, never the door shut while out).
- Things: `const g = W.makeGear('mcc')`, then `g.set(job.run(t))`. As one loop: action `Electrical panel (full job)` (`electrical_panel`).
- `W.talkFeel({ feel, k, words, env, D })`: gestures while he speaks. `k` 0 to 1 = strength: size, speed, beats and how often he looks away. `W.feel(name, 1 to 3)` takes numbers between, too.
- Waiting: he also looks at his watch and pulls his glove tight.
- His page: `CAM` in `worker/index.html` = where the camera goes for each exact work.
- His closing words after the full job: `tools/guide/make_panel.py`.
- Tests: `tools/tests/worker/panel.py` (pictures and numbers of each step), `his_panel.py` (his page).

## Moves, signs and work clothes

- Actions: `Run`, `Jump`, `Slip and catch balance`, `Slip, fall and get up`, `Slide`, `Crouch and look`, `Walk backward`, `Step sideways`. `dist(t)` (or `speed`) and `side(t)` tell how far the floor must move.
- Signs (`W.SG`): thumbs up, count, small, large, apart, together, rotation, flow up / down, careful, come closer, question, applause, no, yes, everything. Each one is an action, too.
- While he speaks, words call signs (English and Arabic): `WORDS` in `src/worker.js`. "turns" = rotation, "down" = flow down, "first" = one finger. This also works in the guided tours.
- Work clothes: `W.look('Operator' | 'Mechanic' | 'Electrician' | 'Safety inspector' | 'Engineer')`.
- Other people: `person: 'Layla'` (name in the library) or `person: P2G.people.random({ sex: 'f', origin, age })` in `P2G.callGuide({...})`: another face, body and height, with the same movements. They are invented; no real person. Recorded voices stay as they are (a man), so give a woman her own recordings before you use her with sound.
- People are made in `src/people.js` (loaded only when needed; head shapes `worker/people.json`, from MakeHuman, CC0, made by `tools/worker/people.py`). A person is small data: `{ sex, age, height, weight 0..1, tone 0..6, mix, face, head, hair, style, iris, beard, hijab, seed }`. Same data = same person. Studio, tab People: random person, woman, man, crew of 4. A file `person_<name>.json` from K goes into the library with `tools/worker/add_move.py file.json`. Test: `tools/tests/worker/people.py`.
- The height is a scale of the whole person with the tools in the hands; weight and sex change width, depth, shoulders, arms and hands. The joints keep their places, so all movements fit.
- Outfits: `outfit: 'Dusty work'` in `P2G.callGuide({...})` or in the params of a `worker` part, or `W.wear('Dusty work')`. Ready: Normal work, Grinding, Noisy pump room, Dusty work, Road and forklift area, Visitor, Workshop, Without safety equipment. An unknown name gives `null`.
- One piece: `W.wear({ helmet, glasses, gloves, muffs, mask, visor, vest: true or false, suit: '#264270' or null (orange), hat: '#f4f4f1' })`. Only what you name changes. The face shield is fixed to the helmet. The half mask is loaded when he first needs it.
- Dressing room: `worker/studio.html`, tab Clothes (code: `worker/dress.js`). He takes each small piece from the table with his hands; what lies over it comes off first. Coverall and vest: in the cabin. Only for trainees: `worker/#missing` (exercise "What is missing?", jobs in `JOBS` in `worker/studio.js`).
- An outfit file from K goes into the library with `tools/worker/add_move.py file.json`, then build. Test: `tools/tests/worker/clothes.py`.
- Waiting is weighted, not blind chance: looking around is frequent, the watch and the helmet are rare, nothing comes back within four moves.

## Real objects he wears and uses

Hard hat, ear muffs, clamp meter, spanner, screwdriver, impact wrench, crate and toolbox are real objects from `props/`. `P2G.loadWorker()` fetches them by itself (it also fetches `src/props.js`); without them he falls back to simple drawn ones. So a copy of him needs the folders `worker/`, `props/` and `src/worker.js`, `src/props.js`.
`W.muffs(true)` ear muffs on, `W.visor(true)` clear face shield on, `W.look('Electrician')` clothes and hat colour. Credit to keep with him: "Objects: NVIDIA SimReady Assets, CC BY 4.0, changed" (see `props/README.md`).

## How he stays human
- Call `life.step(dt, {...})` every frame, after the pose and after `W.say(...)`. It gives breathing, blinks, eye movement, small face movements and rare small nods, all at random moments. If nobody calls `say`, the mouth closes by itself.
- At rest he does not smile. A smile comes only with a feeling (`W.setEmotion('happy', 0.7)`), a greeting or `life.now('smile')`. It is soft, with closed lips, cheeks and lower eyelids.
- `W.ACTIONS['Stand at ease']` is the rest: weight from foot to foot, a look around, sometimes watch, gloves or a small stretch, then a quiet time again.
- Test after every change: `python3 tools/tests/worker/human.py` (foot sliding, speed of the joints, blinks, smile at rest, mouth after speech), `faces.py` and `limits.py`.

## The film rule (for every guide, on every page)
A guide tour is a small film. `src/director.js` does it alone; you only give the stops.
1. **First the whole system**, turning slowly, with a spoken text: what it is and what it consists of. Each part lights up with its name when he says it.
2. **Then part by part.** The camera goes there. His way is never shown; he already stands there.
3. **The view is tested.** Tiny pictures from many sides are drawn and the hidden share of the part, of him and of the place he shows is counted. The best one wins. **Cut parts are always seen from their open side**: the director finds the opening alone, he stands beside it, never in front of it or behind the part. What still stands in between becomes like glass in that picture. He explains in three kinds of pictures: whole part, he and the part, detail. A new picture comes at the beginning of a sentence.
4. **When he measures or writes, we look with his eyes.** The display or the page shows the same number that he says. An example value is called an example.
5. **At the end the whole system again.**
6. **The machine runs all the time while he talks.** A machine that works in steps (charge, melt, pour) shows the step he talks about; at the end of the step the picture dissolves and the step begins again. The introduction shows one whole cycle.

| Where | What you give |
|---|---|
| `P2G.callGuide` | also `renderer` (without it there is no film). `intro: {say, audio, words, secs, names: [{g, tag, at}]}` or a text; `outro` the same. Without `intro` he names the parts himself. Each stop: `tag` (short name), `names: [{g, tag, at}]` = inner or neighbour parts he names (`at` = second in his speech): they light up and get their own picture, `with: [objects]` = other parts that belong into the same picture, `open` = side of the cut in degrees if it is not found (0 = front), `false` = no cut, `read: {say, audio, words}` = what he says while we look at the display, `show` = what the display or page shows. `cinema: false` = the old walk |
| `show` | thermometer `'42 °C'`; notebook and calculator five lines `['P1 = 7.5 bar', ...]`; tablet two pictures `[{title, big, small, label, ys}, {...}]` |
| `cycle` | `{ T: seconds, set(t), play: [from, to], clips, root }`: `set` puts your animation at second t. `play` = the step that is shown (without it the whole cycle runs); a stop or a name can have its own `play`. Without `cycle` move your model yourself |
| AR pages | `tools/guide/texts.py`: `PLAY` (steps of the cycle), `T` (stops), `WHOLE` (introduction and names), `READ` (what he reads), `END`; then `python3 tools/guide/make.py` |
| Main page | uses the same texts for the ten course models; other models: `meta.whole` = text, `meta.tour` = stops |

**The text of a stop** answers four questions: what is it, what happens inside, why does it matter, what do we do. 50 to 80 words, short sentences, spoken like a colleague, not like a parts list.

Test after every new guide: `python3 tools/tests/worker/film.py <id> en` makes a picture sheet and prints how much of each part is seen (1 = all of it).

## The tour as a video
The button is hidden from visitors. The author shows or hides it with Alt+Shift+V, or five quick taps on the page title (main page: on the name Patent2GLB).
Two films: the whole tour, wide, and a short one, tall, for YouTube Shorts (AR pages only). What goes into the short one: `SHORT` in `tools/guide/texts.py`, then `python3 tools/guide/make.py`. It uses the same recordings.
The button 🎬 plays the tour once and records it on the device: picture, voice, subtitles, title, part names (`src/tour-video.js`). Wide 1920 × 1080 for YouTube or tall 1080 × 1920 for Shorts, always with the author's name in the corner; a slow device records 720 lines. Chrome, Edge and Safari give an .mp4 file or a .webm file; YouTube takes both. Only recorded voices go into the video; the voice of the phone itself cannot be recorded, then the video has subtitles only.

## The hidden film director (own camera path for every scene)
On an AR page of a whole model: Alt+Shift+V or five quick taps on the title shows "Video" and "Director". The director shows the camera as a real object with its path, and beside it what the camera sees.
- Scene = the whole system, one stop, or the end. "Find the best path" searches it; every point can then be moved (arrows, numbers, or by dragging in the small picture), "Cut" jumps to a point. "Move him" sets his place, always on free floor.
- Coloured strip: green = more than 80 % of what he explains is free, yellow = more than 50 %, red = less.
- Score of a picture (`P2G.camScore`): free share of the part x share of it inside the picture, him seen, size, place in the picture, height angle. Search (`direct` in `src/director.js`): the cheapest chain of pictures, where a long swing, a cut and above all a cut by less than 30 degrees cost points, a blocked way must be a cut, and he is not seen from behind.
- "Video of this scene" and "Video of the whole movie" record at once with the draft, no file is needed. The draft stays in the browser. "Save file" gives `movie_<id>.json`; `python3 tools/guide/add_movie.py movie_<id>.json [author|trainees]` puts it on the site (`ar/<id>/movie.json`). Author = only with the hidden buttons open. `remove <id>` takes it away.
- The tall Short, narrow screens and the main page keep the automatic camera. If the words of a stop change, look at its scene again: names are said at another moment. `any` in a scene: narrow screens use the path too (the automatic camera is clearly worse there).
- Tests: `tools/tests/worker/movie.py <id> [scene]` (`CMP=1` compares with the automatic camera), `movie_page.py`, `AUTHOR=1 film.py <id> en`.

## Four languages, jobs while he speaks, gas in the pipes (29 Dec)
- **Languages:** English, Arabic (`tools/guide/texts.py`), Hindi and Chinese (`tools/guide/more/hi.txt`, `zh.txt`: one line per text, `[[number|words]]` marks a part he names; `labels.json`: words of the page and names). Then `python3 tools/guide/make.py`, `tools/build.py`, `tools/make_ar.py --pages`. The AR files for the phone camera, the long notes and the full part list are only in English and Arabic. Test: `langs.py <id>`.
- **He turns to a part when he names it** (`names` of a stop) and shows it with one hand. Words such as up, down, turns, first, never call a hand sign in all four languages (`WORDS` in `src/worker.js`).
- **Jobs while he speaks:** `WHILE` in `texts.py`: job and share of the text after which it begins. `lock_and_tag` and `read_gauge` bring a small panel; without free floor in front of him he leaves them out.
- **His size:** the AR guide takes the true size from the file. Never use the number of the page (it belongs to the files with name boards).
- **Gas** (`src/fx.js`): marked on the object, never on the shape (balls of iron share the shape). `inPipe` keeps the clouds inside pipes. Test: `ar_fx.py <id>`: simple shapes beside the living picture.
- **Movies fit both pages:** `P2G.movieFit` uses the middles of the parts (`anchors`). If parts were moved it says no and the automatic camera is used. Own models of the main page keep their movie in the model file (`meta.movie`).

## Words change his feelings
He reads what he says. Every word can carry a feeling and a strength ("very dangerous" is stronger than "dangerous", "not dangerous" calms him, "but" gives weight to what follows). Face, hands, posture and breath follow.
- `/worker/`, tab Speak: "Feeling: from the words" (standard). The coloured words show what he feels and how strongly. "How strong" (tab Feelings) makes everything weaker or stronger.
- In `callGuide` it is on, a little calmer (0.7). `emotions: false` = off, `emotions: 1` = full strength. A stop with its own `feel` keeps that feeling.
- New words: `P2G.emotions.learn({ Happy: 'payday:7', Worried: 'blackout:8' })` (strength 1 to 9), or for always in the dictionary `D` in `src/worker.js`.
- English and Arabic: about 700 words and phrases. Hindi and Chinese: only the most important words, not checked by a native speaker. It is a dictionary with rules, not an AI: it does not understand irony.
- Tests: `node tools/tests/worker/emotions.js`, pictures: `python3 tools/tests/worker/emotions_page.py "your text"`.
- His mouth, teeth and face muscles: `tools/worker/ict_face.py` (scans of real faces, ICT Face Model, MIT licence, `worker/ICT-LICENSE.txt`).

## Machines, with the hands of real workers

- Actions: `sewing_machine`, `crane`, `pallet_truck`, `forklift` (names on the page: "Sew on a machine", "Drive a crane (hand control)", "Push a pallet truck", "Drive a forklift"). They work for the first worker and for every invented person.
- The hands and the head come from recordings of people at work: NVIDIA PhysicalAI Human-1M, CC BY 4.0, changed. Data: `worker/captures.json`, made by `tools/worker/capture.py`. Keep the credit where the movements are shown.
- Sewing: both hands, every finger and the head are recorded. Crane: both hands and head recorded, the load is made by us. Pallet truck: the handle moves as recorded, his hands are fixed to it, the walk is ours. Forklift: the left hand follows a recorded driver, the right hand on the lever is made by us, because the camera lost that hand too often.
- The small head movements at rest and while he talks come from the same recordings. The recordings hold no speaking or explaining gestures: those stay ours.
- The big objects (forklift, pallet truck) load only when he uses them.
- Tests: `tools/tests/worker/captured.py` (pictures), `captured_solid.py` (nothing goes through), `captured_people.py` (other people), `captured_page.py` (the real page).

## The worker page: one page with four parts (since 1 Jan 2027)

- **Show** (actions, poses, feelings, speak, joints), **People**, **Clothes**, **Make** (new movements). All four use the same worker: a person chosen in People also speaks, feels and uses the machines.
- Direct links: `worker/#make`, `#people`, `#clothes`, `#speak`, `#feelings`, `#poses`; `#missing` shows only the exercise for trainees. Old links to `studio.html` still work.
- Files: `worker/index.html` (layout, changes between the parts), `worker/show.js`, `worker/studio.js`, `worker/dress.js`. Only one part is active at a time (`PG.active`); each has `wake`, `sleep`, `open`. Test: `tools/tests/worker/one_page.py`.

## Live object or GLB?

- **Live object** (`callGuide` on a web page): all movements, machines, voice, moving lips, feelings from the words, clothes, people. He does what you ask, when you ask.
- **GLB file** (from the main tool, part type `worker`): one movement for each file, played again and again, about 15 MB; only a smile in the face. No voice, no lips, no feelings, no commands.
