// SIMIONI depth corridor: the shop's pieces hung on two walls; scrolling through the section walks you down
// the corridor between them. Built on Codrops' "Depth Scroll Effects", variation 01 (MIT, see
// LICENSE-codrops.txt): scene.js, circles.js, corridor.js, view.js, spring.js and utils.js are theirs (circles.js
// fades into the section's colour instead of black). This file replaces their demo.js: the scroll is the
// section's own (sticky), not an endless page, and there is no settings panel.
//
// Loaded by app.js only when the section comes near the screen, and only with motion on and WebGPU or WebGL 2.

import { createStage } from './circles.js?v=2';
import { Corridor } from './corridor.js';
import { createSpring } from './spring.js';
import { THREE } from './scene.js?v=2';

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
// Portrait: the pictures turned to face you more (angle), the walls closer and the camera nearer, so the
// front pieces are large and the corridor fills the height instead of a thin band
const PORTRAIT = { angle: 58, width: 8, perspective: 520, height: 56, gap: 14, bend: 0.1, depth: 10 };
const FULL_SPEED = 4000;

// How far to move a piece inside its frame (share of the frame's height, + up): clothes up so the hanger meets the rail at
// the frame's top, shoes, bags and the watch down so they (and their own shadow) stand on the floor at its foot. Measured
// on a small copy: the rows darker than the studio backdrop (#F1EDE7). Display only.
const STANDING = ['shoes', 'bags', 'jewelry'];
function liftFor(img, category) {
	if (!img.naturalWidth) return 0;
	const W = 48, H = 60, c = document.createElement('canvas');
	c.width = W; c.height = H;
	const g = c.getContext('2d', { willReadFrequently: true });
	g.drawImage(img, 0, 0, W, H);
	const d = g.getImageData(0, 0, W, H).data;
	let top = -1, bottom = -1;
	for (let y = 0; y < H; y++) {
		let n = 0;
		for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (241 - d[i] + 237 - d[i + 1] + 231 - d[i + 2] > 36) n++; }
		if (n >= 2) { if (top < 0) top = y; bottom = y; }
	}
	if (top < 0) return 0;
	const t = top / H, b = (bottom + 1) / H;
	return STANDING.includes(category) ? -Math.max(0, 0.995 - b) : Math.max(0, t - 0.012);
}

export async function start({ section, canvas, pieces, onCurrent }) {
	const images = pieces.map((p) => { const img = new Image(); img.src = p.depthSrc; return img; });
	await Promise.all(images.map((img) => img.decode().catch(() => {})));
	const stage = await createStage(canvas, images, { lifts: images.map((img, i) => liftFor(img, pieces[i].p.category)) });
	// A portrait screen (phone, tablet upright) gets its own shape (portrait()); ?depth=key:value,… overrides any
	// setting, for tuning
	const tune = Object.fromEntries((new URLSearchParams(location.search).get('depth') || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, +v]; }));
	const shapeFor = () => ({ ...SETTINGS, ...(innerWidth / innerHeight < 0.9 ? PORTRAIT : {}), ...tune });
	const live = shapeFor();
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
	const at = new THREE.Vector3();
	const frame = () => {
		glide.to({ progress: travelFor() });
		corridor.speed = (glide.getVelocity('progress') * 260) / FULL_SPEED;
		corridor.render(view.progress);
		// The pieces at the front of each wall: of the pictures drawn, the one nearest the camera whose middle is
		// on the screen (projected with the camera), whatever the screen's size. Picture n of wall s shows piece
		// (2n + s) mod count (corridor.js).
		const len = pieces.length, front = [];
		corridor.walls.forEach((items, side) => {
			let best = null, bestZ = -Infinity;
			for (const it of items) {
				if (it.drawn !== corridor.frame || it.n == null) continue;
				stage.centre(it.picture, at);
				const z = at.z;
				at.project(stage.camera);
				if (at.z < 1 && Math.abs(at.x) < 0.92 && Math.abs(at.y) < 1 && z > bestZ) { bestZ = z; best = it; }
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
	addEventListener('resize', () => { Object.assign(live, shapeFor()); corridor.resize(); });
	frame();

	return { stop() { run(false); section.removeEventListener('pointermove', onMove); } };
}
