# depth/ — the corridor section

Codrops "Depth Scroll Effects", variation 01 (https://github.com/codrops/DepthScrollEffects), MIT — see LICENSE-codrops.txt.
Vendored as-is: three.webgpu.min.js, three.core.min.js (three.js r186, MIT), gsap.min.js (GSAP 3.15, standard licence, free incl. commercial use),
scene.js, view.js, utils.js, spring.js, corridor.js. Changed: circles.js (far pictures fade into the section colour, not black).
Ours: depth.js (sticky section scroll instead of the demo's endless Lenis page, no settings panel). Hooked up in app.js → depthCorridor().
Images: img/depth/<id>.webp, 720px copies of each item's first photo.
