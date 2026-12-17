// SIMIONI depth corridor: the shop's pieces hung on two walls; scrolling through the section walks you down
// the corridor between them. Built on Codrops' "Depth Scroll Effects", variation 01 (MIT, see
// LICENSE-codrops.txt): scene.js, circles.js, corridor.js, view.js, spring.js and utils.js are theirs (circles.js
// fades into the section's colour instead of black). This file replaces their demo.js: the scroll is the
// section's own (sticky), not an endless page, and there is no settings panel.
//
// Loaded by app.js only when the section comes near the screen, and only with motion on and WebGPU or WebGL 2.

import { createStage } from './circles.js';
import { Corridor } from './corridor.js';
import { createSpring } from './spring.js';
import { THREE } from './scene.js';

const SETTINGS = {
	perspective: 720, originX: 50, originY: 50,
	width: 26,          // % of the screen's width between the walls
	angle: 90, bend: 0.16,
	ratio: 4 / 5,       // the shop's photos are 4:5
	height: 66,         // % of the screen's height
	gap: 22, offset: 0.5,
	depth: 12, trail: 30, follow: 5, speedBend: 0.08,
	smooth: 0.35,
};
const FULL_SPEED = 4000;

export async function start({ section, canvas, pieces, onCurrent }) {
	const images = pieces.map((p) => { const img = new Image(); img.src = p.depthSrc; return img; });
	const bg = new THREE.Color(getComputedStyle(section).backgroundColor);
	const stage = await createStage(canvas, images, { fade: [bg.r, bg.g, bg.b] });
	// a narrow (phone) screen: walls closer and a shorter camera, so the pieces fill more of it
	const narrow = () => innerWidth / innerHeight < 0.8;
	const live = { ...SETTINGS, ...(narrow() ? { width: 12, perspective: 560, height: 60 } : {}) };
	const corridor = new Corridor(images.length, stage, live);
	await stage.compile();

	// how far through the section, in pictures: the whole section walks past every piece once
	const travelFor = () => {
		const r = section.getBoundingClientRect();
		const run = section.offsetHeight - window.innerHeight;
		const p = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
		return p * (pieces.length / 2);
	};
	const view = { progress: travelFor() };
	const glide = createSpring(view, { lag: SETTINGS.smooth, restDelta: 0.0001 });
	const follow = createSpring(corridor.pointer, { lag: 1, restDelta: 0.0001 });

	let current = '';
	const frame = () => {
		glide.to({ progress: travelFor() });
		corridor.speed = (glide.getVelocity('progress') * 260) / FULL_SPEED;
		corridor.render(view.progress);
		// the pieces at the front of each wall (the big ones at the screen's edges): picture n of wall s shows
		// piece (2n + s) mod count (corridor.js); the front one is the drawn picture whose place u (pictures past
		// the plane) is nearest a little past 0
		const len = pieces.length, front = [];
		corridor.walls.forEach((items, side) => {
			let best = null, bestD = Infinity;
			for (const it of items) {
				if (it.drawn !== corridor.frame || it.n == null) continue;
				const u = it.n + side * SETTINGS.offset - it.follow.progress;
				// a phone shows the wall only from about this far in (measured: left wall ~1.1, right ~0.6)
				const d = narrow() ? (u >= (side ? 0.6 : 1.1) ? u : Infinity) : Math.abs(u - 0.2);
				if (d < bestD) { bestD = d; best = it; }
			}
			if (best) front.push((((2 * best.n + side) % len) + len) % len);
		});
		const key = front.join();
		if (front.length && key !== current) { current = key; onCurrent(front); }
	};

	let running = false;
	const run = (on) => {
		if (on === running) return;
		running = on;
		on ? gsap.ticker.add(frame) : gsap.ticker.remove(frame);
	};
	new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(section);
	const onMove = (e) => follow.to({ x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 });
	section.addEventListener('pointermove', onMove);
	addEventListener('resize', () => corridor.resize());
	frame();

	return { stop() { run(false); section.removeEventListener('pointermove', onMove); } };
}
