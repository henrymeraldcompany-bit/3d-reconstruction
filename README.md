# Plaza 3D — Photo-led Market Reconstruction

A mobile-first, explorable Three.js reconstruction of the market plaza shown in six original 4K photographs.

## Current reconstruction basis

The source images show two long opposing two-storey retail rows with terracotta/orange structural bays, recessed dark shopfronts and louvred shutters, upper-level openings and a simple metal balcony rail, weathered corrugated awnings, long pale galvanized roofs, tiled entrance steps, metal ramps/handrails, and a broad dusty trading/parking yard. A taller multi-storey market block stands toward the far end. Vehicles, people, loose metal pipes, pallets, stacked supplies, a decorative boundary rail and a distant built-up green ridge are visible in the yard and background.

The arrangement is intentionally not copied from Palm Court. Palm Court is the quality and interaction benchmark only.

The reconstructed geometry is photo-derived, not survey-grade. Dimensions and concealed areas are inferred only where necessary; exact interiors, unseen rear elevations, shop identities and precise site measurements are not claimed.

## Material and lighting workflow

The scene uses procedural multi-scale surface maps with color, bump and roughness channels for plaster, concrete, dusty earth, galvanized roof sheet, weathered awning metal, louvred shutters, tile, timber, bark and sacks. Roof sheets, reveals, rails, vents, steps, ramps and façade bay rhythm are modelled as geometry. Lighting uses a directional sun, hemisphere fill, shadow maps, atmospheric depth and separate warm night fixtures.

## Interactions

- Orbit, pan, pinch/scroll zoom and reset camera.
- Eight saved camera viewpoints designed around the supplied photo angles.
- Smooth camera transitions.
- Day/night lighting.
- 360-degree look-around mode.
- First-person walk-through, desktop WASD/arrow keys and mobile joystick.
- Clickable architectural/yard landmark labels.
- Six-source-photo gallery.
- Fullscreen and PNG screenshot capture.
- Responsive desktop/mobile controls and PWA caching.

## Local preview

Serve this folder with a static server, such as `python3 -m http.server 8080`, then open `http://localhost:8080` in a WebGL 2 browser.

## Publishing and QA

GitHub Actions checks JavaScript syntax, required assets, and the desktop and mobile interactions in headless Chromium before deploying to GitHub Pages. Every push to `main` triggers the workflow. Open **Actions** in this repository to inspect test logs and attached screenshots.

## Runtime and licensing

The application uses the complete local Three.js r170 module and its matching OrbitControls module. See `THREE-LICENSE.txt` for the upstream MIT license.
