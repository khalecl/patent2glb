# Patent2GLB roadmap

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
