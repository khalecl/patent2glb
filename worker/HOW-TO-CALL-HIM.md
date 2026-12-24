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
| `guide.act('Work on a tablet')` | an action, until the next command |
| `guide.stop()` / `guide.dispose()` | stands at ease / leaves the scene |
| `guide.busy`, `guide.actions`, `guide.feelings` | is he busy; lists of names |

Feelings: Neutral, Happy, Thinking, Explaining, Confident, Surprised, Emphatic, Worried, Angry, Afraid, Loving.
Actions that need nothing around him: Wave, Write in a notebook, Use a calculator, Work on a tablet, Open a cover (screwdriver), Loosen bolts (spanner), Talk with his hands, Stand at ease. "Turn a valve", "Lift a box" and "Climb a ladder" move only his body here: the wheel, box and ladder come with him only in Way B.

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
| `on: (event, stop) => ...` | tells you `walk`, `say`, `end`: move the camera, light up the part, start the machine | nothing |
| `ppe: false`, `glasses: false` | without helmet and gloves, without glasses | on |

Each stop: `object`, `say`, and if wanted `feel`, `level`, `audio` (sound file), `words` (`[[start, length, word], ...]` for exact lips), `stand: [x, z]` (his place, in metres).

### Voice
With `audio` he plays your file. Without it, the voice of the phone or computer reads the text, English or Arabic. No voice there: the caption stays. Recorded sentences sound best: `tools/make_voice.py` shows how they are made.

## Way B: a model inside Patent2GLB
Switch on "Guide person". For your own words add to the model: `"meta": { "tour": [ { "part": "pump1", "say": "This is the pump." } ] }`. Recorded voice: add the model to `EX` in `tools/make_voice.py`, run it, then `tools/build.py`. This way he also goes into the GLB and iPhone AR files (walks, points, captions; no sound, no moving lips).
As a normal worker: `{"type":"worker","size":[1.75],"pos":[x,0,z],"rot":[0,deg,0],"params":{"action":"turn_valve"}}`.

## Limits
- three.js pages only. Tested with versions 0.147 and 0.186. Not for Unity, PowerPoint or video.
- He needs about 60 cm of free way. A closed room without a door opening cannot be reached.
- He reads the scene once. After big changes call `dispose()` and `callGuide` again.
- One floor: he does not take stairs.
- He has K's real face. Use him only in K's own projects.

## Adding a new action (for the developer)
`ACTIONS` in `src/worker.js`: `{ T: seconds, run(t) { ...setPose / reach... } }`; tools he holds are in `makeGear`. Then run `tools/tests/worker/limits.py` (nothing through the body, no jumps) and `tools/tests/worker/call_guide.py`.
