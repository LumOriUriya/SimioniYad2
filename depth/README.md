# depth/ — the corridor section

Codrops "Depth Scroll Effects", variation 01 (https://github.com/codrops/DepthScrollEffects), MIT — see LICENSE-codrops.txt.
Vendored as-is: three.webgpu.min.js, three.core.min.js (three.js r186, MIT), gsap.min.js (GSAP 3.15, standard licence, free incl. commercial use),
scene.js, view.js, utils.js, spring.js, corridor.js. Changed: circles.js (the canvas is white and multiplied onto the section in CSS; the photos' backdrop is lifted to white and each piece is a
"colour to alpha" layer, so no pale rectangles and near pieces cover far ones; a rail along each wall and a floor, drawn in perspective;
pieces moved up/down in their frame so clothes hang from the rail and shoes/bags stand on the floor; all display-only), scene.js (white clear).
Ours: depth.js (sticky section scroll instead of the demo's endless Lenis page, no settings panel; measures each photo for the up/down move). Hooked up in app.js → depthCorridor().
Images: img/depth/<id>.webp, 720px copies of each item's first photo.
