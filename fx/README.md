# Effects (fire, smoke, explosion, water, molten metal)

| Picture | Made from | Licence |
|---|---|---|
| `flame.webp` | Unity Labs VFX image sequence *Flame02* | CC0 |
| `smoke.webp` | *WispySmoke01* | CC0 |
| `explosion.webp` | *Explosion02HD* | CC0 |

Source: https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks . Made smaller with `tools/make_fx.py`.
Water, oil, drops, spray, sparks and molten steel need no pictures: `src/fx.js` calculates them on the graphics chip.

- In a model: part type `effect` (`src/model.js`, `B.effect`), `params.kind` = flame, fire, smoke, steam, explosion, sparks, jet, pour, spray, drip, splash, puddle; `params.fluid` = water, oil, molten_steel …
- Old parts get it by themselves on web pages: every `flame`, gas and smoke in pipes, molten steel and open liquid surfaces.
- In `.glb` files and in AR the effects are simple moving solid shapes, because those formats cannot play picture strips.
- Example: `#ex=fx` (`tools/gen_effects.py`).
