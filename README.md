# Plaza 3D — Interactive Architectural Reconstruction

A mobile-first, browser-based 3D reconstruction of the market/plaza complex shown in six supplied reference photographs.

## Live experience

After GitHub Pages is enabled for the `main` branch (root folder), the site is served at:

`https://henrymeraldcompany-bit.github.io/3d-reconstruction/`

## Scene design

The plaza is built from procedural Three.js geometry. The reconstruction focuses on the repeated two-storey shop bays, upper gallery balconies, metal railings, projecting shop awnings, green pitched/corrugated roofs, broad concrete forecourt, parking, vehicles, small stalls, market supplies and surrounding trees. The six supplied reference views are included in the photo viewer.

This is a visual reconstruction from photographs, not a surveyed BIM model. Dimensions, unseen elevations, exact shop names, and spaces behind visible façades are interpreted rather than measured.

## Controls and features

- Orbit camera with mouse/touch drag, pinch/scroll zoom and pan.
- Eight saved camera viewpoints, including close storefront details and an aerial overview.
- Day and night lighting states with courtyard and shop lights.
- Live 360-degree equirectangular panorama that can be dragged to look around.
- First-person walking with desktop WASD/arrow keys and a mobile joystick.
- Clickable landmark pins with scene descriptions.
- Reference-photo gallery with individual enlarged views.
- Fullscreen mode and PNG screenshot capture.
- Responsive mobile and desktop interface.
- Installable PWA manifest and service-worker asset cache.

## Local preview

Serve this folder with a local static server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a WebGL 2 browser. All application code and the Three.js runtime are stored in this repository; the scene does not depend on a hosted 3D service.

## Publishing on GitHub Pages

In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source. Save the setting once. The included workflow then checks the JavaScript and required assets and deploys automatically on each push to `main`. GitHub requires the repository owner to enable Pages once; the connected GitHub integration cannot grant that setting itself.

## Credits and licensing

The 3D runtime is the complete Three.js r170 module, with the matching OrbitControls module, distributed under the MIT License. See `THREE-LICENSE.txt`. The custom plaza model, interface and interaction code are authored for this project. Supplied reference photographs are included solely as visual source material for this reconstruction.
