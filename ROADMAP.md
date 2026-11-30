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
