# Mondo GT

A racing game for mondovelle.com: three roads and a new road every day, five rivals, real driving physics, no engine other than three.js.

- `src/sim` roads, car physics, rivals. Runs without a picture; tested by `test/*.mjs`.
- `src/view` the picture: light and haze, ground, plants, houses, cars, effects, camera.
- `src/app` menu, instruments, input, sound, music.
- `src/assets` the car (made by `tools/car.mjs` from "Car Concept" by Eric Chadwick, (c) 2024 Darmstadt Graphics Group GmbH, CC BY 4.0, based on a public domain model by Unity Fan; logos and interior removed), three skies (made by `tools/sky.py`), three small photos (`tools/photo.py`).
- `npm install`, then `node tools/site.mjs` builds the file that the website uses (`../src/gt/mondo-gt.js`). `node tools/page.mjs` builds the game as a page of its own in `dist/`. `node tools/dev.mjs src/dev-app.js` serves a trial page on port 8123.
- Needs: three 0.180.0, esbuild 0.25; only for the car: @gltf-transform/core, extensions, functions 4, meshoptimizer, three-mesh-bvh.
