# Browser tests (Playwright, Python) — reference scripts

Written during development in a cloud workspace; paths point at `/home/claude/...` and need adjusting.
Common setup: `npm install` (three 0.147, gltf-validator, libredwg-web), `pip install playwright usd-core`, `python3 -m playwright install chromium`,
serve the repo with `python3 -m http.server 8765`, and for AR tests install three 0.186.1 in a separate folder (routed for `three@0.186.1/`).
CDN requests are routed to `node_modules`; other hosts get an empty response.

- `smoke.py` — clicks every example, Download .glb, Parts JSON, AR dialog, AI test/read; prints status and page errors.
- `ui_shots.py` — desktop + phone screenshots of each panel and the Layout → GLB start screen.
- `main_shots.py` / `main_ui.py` — EAF operating-cycle frames (front/top/side/labels/exploded) and UI checks (motions panel, exploded exclusivity, label declutter).
- `baked_tags.py` — baked .glb/AR labels ride on root-level holders with position tracks only (no rotation).
- `ar_usdz.py` — exports USDZ (run / explode) from the page; validate with `pxr.UsdValidation`.
- `layout_ui.py` — Layout → GLB end to end with DWG files (args: paths), build, .glb export, Assembly editor hand-off.
- `walk.py` — office-floor example + Walk inside (keys, drag-look, Esc).
- `glb_shot.py` + `glb_view.html` — render any .glb from a camera position at a clip time.
- `live_pages.py` — the live GitHub Pages site through the workspace proxy (CA imported into ~/.pki/nssdb).
- `reader_mock.py` — the "Other AI provider" reader against a fake NVIDIA server (routed in Playwright): List models, Test, two-step read with placement from the drawing, legend edit, broken-JSON repair, Turn button, and the 400/429/404/401/thinking-only messages. No key needed.
- `real_read.py` — one real read through K's Cloudflare proxy (key in a file outside the repo: `NVKEY_FILE`). Env: `NOTES=file` patent text, `OUT=name`. Saves the parts JSON, the raw answer and a screenshot.
- `evalrun.py` — one real read of the economizer sheet (`src/img/fig2.jpg`), scored against `src/example.json`: numbered parts found and layout error (0 = same layout, about 1.4 = random). Env: `NOTES`, `FIX=1` (automatic Fix round), `OUT`.
- `part_view.html` + `part_shots.py` — close-up screenshots of single parts from an example JSON at chosen animation moments, joined into a contact sheet. Needs `python3 -m http.server 8765` in the repo root. Example: `python3 tools/tests/part_shots.py examples/parts-library.json /tmp/shots '[["gate_closed","valve_gate",[0.6,0.25,1],"ValveTurn",2]]'` (name, part id, view direction, clip, time s, zoom, centre offset).
