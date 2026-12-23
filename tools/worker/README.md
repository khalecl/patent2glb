# How the worker is made
`head.py` (face shape from landmarks, colour map, eyelids, smile) then `body.py` (coverall, hands, boots, ears, skin weights, 63 bones) write `worker.json`; `head_tex.png`, `suit.png`, `suit_n.png` are saved as the three JPG files in `/worker/`.
The photos and landmark files they read belong to K and are private: they are not in this repository. Never commit them.
The code that moves him is `src/worker.js` (part type `worker`). His own page: `/worker/`.
