// Variation 01's shape: two walls that bend into circles. Seen from above, each wall is the inner edge of
// a circle, the two circles side by side with a gap between them, like two eyes. The walls are closest at
// the gap and curve away from each other on both sides of it, and the pictures ride round the circles,
// curving with them. With no bend the circles are infinitely large and the walls straight.

import { createScene, THREE, TSL, cover, cropNode } from './scene.js?v=2';
import { DEG, smooth } from './utils.js';

const { uniform, float, positionLocal, positionGeometry, vec2, vec3, cos, sin, max, min, mix, uv, step, smoothstep } = TSL;

// SIMIONI: the canvas is white and multiplied onto the section in CSS. The photos' studio backdrop is lifted to white,
// so only the piece itself darkens the room, with no pale rectangle; far pictures fade to white, i.e. into the room. The
// floor and the rails multiply; the pieces are layers over them (see picture()). `lifts`: per image, how far to move the piece up (+) or down (-) inside its frame, as a
// share of its height, so clothes hang from the rail and shoes and bags stand on the floor. Display only: the photo
// files are not changed.
export async function createStage(canvas, images, { lifts = [] } = {}) {
	const scene = await createScene(canvas, images);
	const white = vec3(1, 1, 1);
	// the backdrop (#F1EDE7) in linear light, a hair darker so its small variations clear to white too
	const back = new THREE.Color().setRGB(241 / 255, 237 / 255, 231 / 255, THREE.SRGBColorSpace).multiplyScalar(0.985);
	const backdrop = vec3(back.r, back.g, back.b);
	const multiply = (material) => Object.assign(material, { blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });

	// Shared by every picture's shader, set every frame by shape()
	const shared = {
		width: uniform(1), // a picture's size, px
		height: uniform(1),
		wall: uniform(0), // the walls' distance from the middle at the gap, px
		curve: uniform(0), // 1 / the circles' radius, per px (0: straight walls)
		gap: uniform(0), // the gap's z, px
		step: uniform(1), // px from one picture to the next along a wall
		far: uniform(1), // pictures drawn past the plane
		railMid: uniform(0), // the rails' middle along the walls, and their length, px
		railLen: uniform(1),
		floorNear: uniform(0), // the floor's z at the camera and at the far end, px
		floorFar: uniform(0),
		floorWide: uniform(1), // the floor's width, px
	};
	// this frame's layout, for place()
	const layout = { step: 1, gap: 0, far: 1 };

	// SIMIONI: the room. A rail along each wall at the top of the frames, where the hangers hook on, bent with the wall
	// and fading out with the far pictures; and a floor at the frames' foot, darker towards you.
	const wallPoint = (side, along) => {
		const curve = max(shared.curve, 1e-9);
		const angle = along.mul(curve);
		const half = sin(angle.mul(0.5));
		return { x: side.mul(shared.wall.add(half.mul(half).mul(2).div(curve))), z: shared.gap.add(sin(angle).div(curve)) };
	};
	{
		// (positionGeometry: the plane's own points, the same in both stages; positionLocal is the placed point in the
		// fragment stage.) One material for both rails; each rail's geometry carries its wall in z (-1 left, 1 right)
		const side = positionGeometry.z;
		const along = shared.railMid.add(positionGeometry.x.mul(shared.railLen));
		const { x, z } = wallPoint(side, along);
		const material = new THREE.MeshBasicNodeMaterial();
		material.positionNode = vec3(x, shared.height.mul(0.5).sub(1).add(positionGeometry.y.mul(2.6)), z);
		// u: pictures past the plane at this point, faded like the pictures (place())
		const u = shared.gap.negate().div(shared.step).sub(along.div(shared.step));
		const shown = float(1).sub(smoothstep(shared.far.mul(0.35), shared.far, u));
		material.colorNode = mix(white, vec3(0.16, 0.15, 0.14), shown.mul(0.85));
		multiply(material);
		// drawn before every picture (renderOrder), so the clothes hang in front of their rail
		for (const wall of [-1, 1]) Object.assign(scene.add(material, new THREE.PlaneGeometry(1, 1, 128, 1).translate(0, 0, wall)), { visible: true, renderOrder: -1e9 });
	}
	{
		const material = new THREE.MeshBasicNodeMaterial();
		const near = positionGeometry.y.add(0.5); // 0 at the far end, 1 at the camera
		material.positionNode = vec3(positionGeometry.x.mul(shared.floorWide), shared.height.mul(-0.5), mix(shared.floorFar, shared.floorNear, near));
		material.colorNode = mix(white, vec3(0.87, 0.845, 0.8), smoothstep(0.05, 1, near));
		multiply(material);
		Object.assign(scene.add(material, new THREE.PlaneGeometry(1, 1, 1, 1)), { visible: true, renderOrder: -2e9 });
	}

	return {
		...scene.stage,
		// SIMIONI: the camera, and where a placed picture's middle is in the scene (the shader's maths for its
		// centre point), so the page can tell which pictures are on the screen
		camera: scene.camera,
		centre(pic, out) {
			const curve = Math.max(shared.curve.value, 1e-9);
			const angle = pic.at.s.value * curve;
			const half = Math.sin(angle / 2);
			return out.set(pic.at.side.value * (shared.wall.value + (2 * half * half) / curve), 0, shared.gap.value + Math.sin(angle) / curve);
		},

		// A picture for an element of the corridor, showing image `index`
		picture(index) {
			const map = scene.textures[index];
			// where its middle is along its wall (px from the gap, + towards the camera), how far it's
			// turned towards the middle (radians, rotateY's sign), its wall (-1 left, 1 right) and how far
			// it has come out of the dark (0 to 1)
			const at = { s: uniform(0), turn: uniform(0), side: uniform(1), shown: uniform(0), lift: uniform(lifts[index] || 0) };

			// Each point, from the plane's own -0.5 to 0.5, px across the picture. Turned like rotateY,
			// part of that runs along the wall and part straight out from it, towards the middle.
			const across = positionLocal.x.mul(shared.width);
			const along = at.s.sub(across.mul(sin(at.turn)));
			const out = across.mul(cos(at.turn));
			// Where that point of the wall is on its circle: angle from the gap, then the point, which
			// comes away from the middle by (1 − cos angle) × radius (written 2 sin² so it holds for tiny
			// angles) and down the corridor by sin angle × radius. A curve of almost 0 leaves it straight.
			const curve = max(shared.curve, 1e-9);
			const angle = along.mul(curve);
			const half = sin(angle.mul(0.5));
			const away = half.mul(half).mul(2).div(curve);
			const x = at.side.mul(shared.wall.add(away)).add(out.mul(cos(angle)));
			const z = shared.gap.add(sin(angle).div(curve)).sub(at.side.mul(out).mul(sin(angle)));

			const material = new THREE.MeshBasicNodeMaterial();
			material.positionNode = vec3(x, positionLocal.y.mul(shared.height), z);
			// The picture cropped to its plane, the piece moved up or down in it (white where it moved away from)
			const crop = cropNode(shared.width.div(shared.height), map.image.width / map.image.height);
			const from = uv().sub(vec2(0, at.lift));
			const inside = step(0, from.y).mul(step(from.y, 1));
			const piece = min(cover(map, crop, from).rgb.div(backdrop), white);
			// SIMIONI: the frame's edges melt into the room, and far pictures fade into it
			const edge = smoothstep(0, 0.035, uv().x).mul(smoothstep(1, 0.965, uv().x)).mul(smoothstep(0, 0.03, uv().y)).mul(smoothstep(1, 0.97, uv().y));
			// The piece as a layer over white: opaque where it is dark, see-through only where it is as light as the
			// backdrop ("colour to alpha"), so a nearer piece covers a farther one instead of mixing with it, and over the
			// white canvas (multiplied onto the room) it comes out exactly as `piece`
			const c = mix(white, piece, inside);
			const a0 = float(1).sub(min(c.x, min(c.y, c.z)));
			// (x4: the piece is solid; a light area such as its own soft shadow stays see-through enough that over the floor
			// (no darker than 0.75) it never comes out lighter than the floor)
			const a = min(a0.mul(4), 1);
			material.colorNode = max(c.sub(float(1).sub(a)), vec3(0, 0, 0)).div(max(a, 1e-4));
			material.opacityNode = a.mul(edge).mul(at.shown);
			Object.assign(material, { premultipliedAlpha: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });

			return { mesh: scene.add(material), at };
		},

		// The corridor's shape for this frame; returns how many pictures to draw behind the plane (near)
		// and past it (far)
		shape({ S, width, height, step, vw, pointer, speed, size }) {
			const wall = ((S.width / 100) * vw) / 2;
			const perspective = S.perspective;
			// how far a picture reaches out from its middle towards the camera, along the corridor
			const reach = (width / 2) * Math.sin(S.angle * DEG);
			// Drawn: from the last picture still partly in front of the camera (the camera sits at
			// u = -perspective / step) to the far end of the fade, as long as the elements suffice
			const near = (perspective + reach) / step;
			const far = Math.max(1, Math.min(S.depth, size - near - 2));
			// The gap between the circles, halfway down the drawn corridor, in pictures past the plane;
			// the circles' curve (1 / radius) from the bend: at 1, the drawn pictures go round once. The
			// faster the scroll, the more they bend (`speedBend` more at full speed), up to that 1.
			const gap = far / 2;
			const bend = Math.min(1, S.bend + S.speedBend * Math.min(1, Math.abs(speed)));
			shared.width.value = width;
			shared.height.value = height;
			shared.wall.value = wall;
			shared.curve.value = (bend * 2 * Math.PI) / ((near + far) * step);
			shared.gap.value = -gap * step;
			shared.step.value = step;
			shared.far.value = far;
			shared.railMid.value = (gap - (far - near) / 2) * step;
			shared.railLen.value = (near + far + 2) * step;
			shared.floorNear.value = perspective - 2;
			shared.floorFar.value = -far * step * 1.2;
			shared.floorWide.value = vw * 6;
			scene.aim({
				perspective,
				originX: S.originX + pointer.x * S.follow,
				originY: S.originY + pointer.y * S.follow,
				far: perspective + far * step + 1000,
			});
			Object.assign(layout, { step, gap, far });
			return { near, far };
		},

		// A picture `u` pictures past the plane: along its wall, and faded into the black over the last
		// 65% of the drawn depth
		place(pic, u, turn, side) {
			pic.at.s.value = (layout.gap - u) * layout.step;
			pic.at.turn.value = turn;
			pic.at.side.value = side;
			pic.at.shown.value = 1 - smooth(layout.far * 0.35, layout.far, u);
			pic.mesh.renderOrder = -Math.round(u * 100);
			pic.mesh.visible = true;
		},
	};
}
