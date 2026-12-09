# Plant Q roadmap capstone (Day 5, Section 7.6)

A 30-minute team exercise for the steel energy course. Teams pick measure cards, give each a start year, and watch energy, CO₂, capital and the EU customer's CBAM saving update live.

- **Teams:** `https://khalecl.github.io/patent2glb/capstone/?s=CLASSCODE` (one device per team)
- **Trainer screen (projector):** `https://khalecl.github.io/patent2glb/capstone/trainer.html?s=CLASSCODE`. It shows every team side by side, a QR code to join, the **Budget cut −20%** button (pushed live to all teams) and **Clear teams**.

Without `?s=`, the class code is `defaultSession` in `config.js`. Use a new code for each class.

Data is stored in the same Firebase Realtime Database as the GHG quiz, under `pqroadmap/sessions/<code>/` (`teams/<id>` and `cut`). The database rules must allow read and write on `pqroadmap`, as they do for `gbquiz`.

Measure cards and calculations live in `data.js`. Energy savings sit within ranges in the course sources (Energy Management Handbook; Fruehan, *The Making, Shaping and Treating of Steel*; Metals 2024 review on hot DRI charging). Capital costs are illustrative teaching values. Answer key: within USD 40 M, every card except hot DRI charging gives 17.08 GJ/t, −8.1% CO₂, USD 36.3 M. After the cut to USD 32 M no plan reaches 17.1 GJ/t by 2031.
