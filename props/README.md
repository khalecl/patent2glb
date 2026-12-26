# Real objects

These 3D objects are made from **NVIDIA PhysicalAI SimReady Assets**, published by NVIDIA Corporation at
https://huggingface.co/datasets/nvidia/simready-assets and https://huggingface.co/datasets/nvidia/PhysicalAI-SimReady-Warehouse-01 (the ones whose `source` starts with `Props/`), under the licence **Creative Commons Attribution 4.0** (https://creativecommons.org/licenses/by/4.0/).

**What was changed:** converted from USD to .glb, far fewer triangles, smaller or single-colour surfaces, some colours changed, some sizes changed (signs, bench vice), test leads left away in use, names and brand labels painted over or removed. NVIDIA does not endorse this project.

If you pass on a model that has one of these objects in it, keep this line with it:
`Objects: NVIDIA SimReady Assets, CC BY 4.0, changed.`

Which file comes from which object of the dataset: `index.json` (`source`). To make them again or add more: `tools/props/items.py` (the list) and `tools/props/convert.py`, then `python3 tools/build.py`.

In a parts list: `{"id":"fx","type":"prop","size":[],"pos":[x,0,z],"rot":[0,deg,0],"params":{"item":"forklift","color":"#c62828"}}`. Names: `SHOW` in `tools/props/items.py`. Things for a wall (signs, cabinets, fan, hose reel): `pos` is the middle, the back is at the wall, the front looks to +z.
