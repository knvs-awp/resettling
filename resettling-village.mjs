// "Resettling" — village: power poles, the village houses, their footpaths, boulders.
// Needs the core plugin (resettling-core.mjs, scriptName resettlingBlockout) in the same space: this file plugs its
// build code into the core when both are loaded, in any order, and the core builds it once its dependencies are up.
let ResettlingBlockout = null; // the core class, handed over when this section attaches
class Parts {
	// ---------- power lines: wooden poles, crossarms, insulators, sagging wires; street lights ON only along the path to the house ----------
	_buildPowerLines(shore, branch) {
		const root = this._root, wood = this._plainWood();
		const steel = this._pmat("#5E6368"), head = this._pmat("#6E7378"), insul = this._pmat("#9DB4A6");
		const lensOn = this._pmat("#FFC27A", 3), lensOff = this._pmat("#3B3A36");
		const prim = (type, mat, x, y, z, sx, sy, sz, yaw = 0, rz = 0) => {
			const e = new pc.Entity("pl"); root.addChild(e);
			e.addComponent("render", { type, material: mat });
			e.setLocalPosition(x, y, z); e.setLocalEulerAngles(0, yaw, rz); e.setLocalScale(sx, sy, sz); return e;
		};
		// wires: one dark tube mesh for every span
		const wp = [], wn = [], wi = [];
		const wire = (A, B, sag) => {
			const SEG = 14, SIDES = 5, r = 0.014, base = wp.length / 3;
			const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d);
			const side = [-d[2] / L, 0, d[0] / L];
			for (let s = 0; s <= SEG; s++) {
				const t = s / SEG, c = [A[0] + d[0] * t, A[1] + d[1] * t - sag * 4 * t * (1 - t), A[2] + d[2] * t];
				for (let k = 0; k <= SIDES; k++) {
					const a = k / SIDES * Math.PI * 2, nx = side[0] * Math.cos(a), ny = Math.sin(a), nz = side[2] * Math.cos(a);
					wp.push(c[0] + nx * r, c[1] + ny * r, c[2] + nz * r); wn.push(nx, ny, nz);
				}
			}
			for (let s = 0; s < SEG; s++) for (let k = 0; k < SIDES; k++) {
				const a = base + s * (SIDES + 1) + k, b = a + SIDES + 1; wi.push(a, b, a + 1, a + 1, b, b + 1);
			}
		};
		let lights = 0;
		const run = (road, spacing, lit, start = 4) => {
			// poles along the road by arc length, on the higher (inland) side, past the snowbank
			const segs = []; let total = 0;
			for (let i = 0; i < road.length - 1; i++) { const L = Math.hypot(road[i + 1][0] - road[i][0], road[i + 1][1] - road[i][1]); segs.push([i, total, L]); total += L; }
			const poles = [];
			for (let s = start; s < total - 2; s += spacing) {
				const [i, s0, L] = segs.find(([, a, l]) => s >= a && s <= a + l) || segs[segs.length - 1];
				const t = (s - s0) / L, [ax, az] = road[i], [bx, bz] = road[i + 1];
				const dx = (bx - ax) / L, dz = (bz - az) / L, cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
				const nA = [-dz, dx], OFF = 4.6;
				const pA = [cx + nA[0] * OFF, cz + nA[1] * OFF], pB = [cx - nA[0] * OFF, cz - nA[1] * OFF];
				// Carry this stretch of the line on the seaward shoulder, away from the church entrance and graveyard.
				const byChurch = road === shore && cx >= 24 && cx <= 64;
				const useA = byChurch ? pA[1] > pB[1] : this._H(...pA) >= this._H(...pB);
				const n = useA ? nA : [-nA[0], -nA[1]]; // n points away from the road
				let p = useA ? pA : pB;
				const inYard = (q) => (this._poleClear || []).some(([hx, hz, hy]) => { const a = (hy || 0) * Math.PI / 180, ex = q[0] - hx, ez = q[1] - hz, lx = ex * Math.cos(a) - ez * Math.sin(a), lz = ex * Math.sin(a) + ez * Math.cos(a); return Math.abs(lx) < 5.2 && lz > -5.5 && lz < 10; })
					|| (this._lanes || []).some((ln) => this._laneAt(ln, q[0], q[1])[0] < 2);
				{ // keep poles off houses, porches, steps, yards and footpaths: slide along the road either way, or leave this pole out
					let q = null; for (const o of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6, 7.5, -7.5, 9, -9]) { const c = [p[0] + dx * o, p[1] + dz * o]; if (!inYard(c)) { q = c; break; } }
					if (!q) continue; p = q;
				}
				const gy = this._H(p[0], p[1]);
				if (gy < 0.6) continue;
				poles.push({ x: p[0], z: p[1], gy, n, dir: [dx, dz] }); (this._poleXZ = this._poleXZ || []).push([p[0], p[1]]);
			}
			for (const q of poles) {
				const top = q.gy + 8.6, yawArm = Math.atan2(-q.n[1], q.n[0]) * 180 / Math.PI;
				prim("cylinder", wood, q.x, q.gy + 3.8, q.z, 0.26, 9.6, 0.26); // pole, 1 m in the ground
				prim("box", wood, q.x, top - 0.35, q.z, 2.3, 0.13, 0.13, yawArm); // crossarm across the line
				q.ins = [-0.95, 0, 0.95].map((o) => {
					const ix = q.x + q.n[0] * o, iz = q.z + q.n[1] * o, iy = o === 0 ? top + 0.12 : top - 0.18;
					prim("cylinder", insul, ix, iy, iz, 0.09, 0.16, 0.09);
					return [ix, iy + 0.08, iz];
				});
				// street lamp: steel arm reaching out over the road, cobra head, warm sodium lens
				const rx = -q.n[0], rz = -q.n[1], yawR = Math.atan2(-rz, rx) * 180 / Math.PI, ay = q.gy + 7.3;
				prim("box", steel, q.x + rx * 1.15, ay + 0.12, q.z + rz * 1.15, 2.3, 0.07, 0.07, yawR, 6);
				const hx = q.x + rx * 2.35, hz = q.z + rz * 2.35;
				prim("box", head, hx, ay + 0.24, hz, 0.62, 0.16, 0.3, yawR);
				prim("box", lit ? lensOn : lensOff, hx, ay + 0.14, hz, 0.46, 0.03, 0.22, yawR);
				if (lit) {
					const l = new pc.Entity("streetLight"); root.addChild(l);
					l.setLocalPosition(hx, ay + 0.05, hz); // spot lights shine down (-Y) by default
					l.addComponent("light", { type: "spot", color: new pc.Color(1, 0.72, 0.4), intensity: 2.4, range: 16,
						                      innerConeAngle: 35, outerConeAngle: 68, castShadows: false });
					lights++;
				}
			}
			for (let k = 0; k < poles.length - 1; k++) for (let w = 0; w < 3; w++) wire(poles[k].ins[w], poles[k + 1].ins[w], 0.55 + (k % 3) * 0.08);
			return poles;
		};
		run(shore, 24, true, 15); // the walk from the wharf to the house: lamps on (starting just past the fish plant)
		run(branch, 26, false, 8); // up to the emptied village: poles and wires, lamps dark
		if (wi.length) {
			const mesh = new pc.Mesh(this.app.graphicsDevice);
			mesh.setPositions(new Float32Array(wp)); mesh.setNormals(new Float32Array(wn)); mesh.setIndices(wi); mesh.update(pc.PRIMITIVE_TRIANGLES);
			(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
			const m = this._mats.t_wire || (this._mats.t_wire = (() => { const mm = new pc.StandardMaterial(); mm.diffuse = new pc.Color(0.05, 0.05, 0.05); mm.gloss = 0.4; mm.update(); return mm; })());
			const e = new pc.Entity("wires"); root.addChild(e);
			e.addComponent("render", { meshInstances: [new pc.MeshInstance(mesh, m, e)] });
		}
		this._streetLights = lights;
	}
	_buildHouse(K, x, z, yaw, w, d, o) {
		const { add, mul } = ResettlingBlockout.KV, rnd = K.rnd, cl = (v) => Math.min(1, Math.max(0, v));
		const fr = this._kFrame(x, z, yaw), L = (a, b, c) => fr.p(a, b, c), HW = w / 2, HD = d / 2;
		const H = (a, c) => { const P = L(a, 0, c); return this._H(P[0], P[2]); };
		let gmin = 1e9, gmax = -1e9;
		for (let a = -1; a <= 1.001; a += 0.25) for (let b = -1; b <= 1.001; b += 0.25) { const h = H(a * HW, b * HD); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
		const hc = this._H(x, z), F = Math.max(hc, Math.min(gmax, hc + 0.6)) + 0.4, WH = o.low ? 3.5 : 4.9, E = F + WH;
		const PITCH = o.flat ? 0.07 : (o.pitch || 0.6), RISE = HD * PITCH, TRIM = o.trim || [0.92, 0.92, 0.9], FAS = o.flat ? 0.42 : 0.22;
		const siding = (P) => {
			const k = 0.86 + 0.14 * cl((P[1] - F) / 1.6);
			if (!o.aband) return o.siding.map((c) => c * k);
			if (o.aband !== 2) return o.siding.map((c, m) => (c * 0.8 + [0.5, 0.48, 0.44][m] * 0.2) * k * (0.86 + 0.14 * this._fbm((P[0] + P[2]) * 9, P[1] * 0.3))); // a few winters: faded, streaked, still painted
			// abandoned: paint chalked and grey, dark streaks under the eaves, whole patches peeled to bare boards
			const n = this._fbm(P[0] * 1.9 + P[2] * 1.9 + 5, P[1] * 1.6), streak = 0.72 + 0.28 * this._fbm((P[0] + P[2]) * 9, P[1] * 0.3), grey = [0.5, 0.48, 0.44];
			if (n > 0.58) return grey.map((c) => c * streak * (0.85 + 0.15 * k));
			return o.siding.map((c, m) => (c * 0.42 + grey[m] * 0.58) * k * streak);
		};
		const uo = rnd() * 3, vo = rnd(), pts = (this._propPts = this._propPts || []);
		// foundation, clapboard walls (+ gables), trim
		this._kLBox(K.paint, fr, 0, (gmin - 0.6 + F) / 2, 0, w - 0.04, F - gmin + 0.6, d - 0.04, [0.55, 0.55, 0.53]);
		const y0 = F - 0.12;
		for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
			const along = nz ? HW : HD, N = fr.d(nx, 0, nz);
			const P = (s, y) => (nz ? L(s * nz, y, HD * nz) : L(HW * nx, y, -s * nx));
			const uv = (s, y) => [s + uo, (E - y) / 2 + vo];
			this._kQuad(K.clap, [P(-along, E), P(along, E), P(along, y0), P(-along, y0)], [uv(-along, E), uv(along, E), uv(along, y0), uv(-along, y0)], siding, N);
			if (nx) this._kQuad(K.clap, [P(-along, E), P(along, E), P(0, E + RISE)], [uv(-along, E), uv(along, E), uv(0, E + RISE)], siding, N);
		}
		for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kLBox(K.paint, fr, a * HW, (y0 + E) / 2, b * HD, 0.17, E - y0, 0.17, TRIM, "y");
		const FH = o.flat ? 0.5 : 0.26;
		for (const b of [-1, 1]) {
			this._kLBox(K.paint, fr, 0, E - FH / 2, b * (HD + 0.025), w, FH, o.flat ? 0.07 : 0.05, TRIM);
			this._kLBox(K.paint, fr, 0, F + 0.02, b * (HD + 0.02), w, 0.2, 0.05, TRIM);
			this._kLBox(K.paint, fr, b * (HW + 0.02), F + 0.02, 0, 0.05, 0.2, d, TRIM, "z");
			if (o.flat) this._kLBox(K.paint, fr, b * (HW + 0.025), E - FH / 2, 0, 0.07, FH, d, TRIM, "z");
		}
		// roof: shingles, deep boxed cornice on the flat "biscuit box" ones, rake boards, ridge cap, snow (deeper on flat roofs)
		const OV = o.flat ? 0.3 : 0.38, OR = o.flat ? 0.3 : 0.22, XA = -HW - OR, XB = HW + OR, ridgeY = E + 0.18 + RISE, slope = Math.hypot(HD + OV, (HD + OV) * PITCH);
		for (const b of [-1, 1]) {
			const R0 = L(XA, ridgeY, 0), R1 = L(XB, ridgeY, 0), eY = ridgeY - (HD + OV) * PITCH, E0 = L(XA, eY, b * (HD + OV)), E1 = L(XB, eY, b * (HD + OV));
			const Nr = ResettlingBlockout.KV.norm(fr.d(0, 1, b * PITCH)), D = ResettlingBlockout.KV.norm(fr.d(0, -PITCH, b));
			this._kQuad(K.shingle, [R0, R1, E1, E0], [[0, 0], [XB - XA, 0], [XB - XA, slope], [0, slope]], o.roof, Nr);
			this._kLBox(K.paint, fr, 0, eY + 0.01 - FAS / 2, b * (HD + OV), XB - XA, FAS, 0.05, TRIM);
			this._kQuad(K.paint, [L(XA, eY - FAS + 0.02, b * HD), L(XB, eY - FAS + 0.02, b * HD), L(XB, eY - FAS + 0.02, b * (HD + OV)), L(XA, eY - FAS + 0.02, b * (HD + OV))],
				[[0, 0], [w, 0], [w, OV], [0, OV]], mul(TRIM, 0.8), [0, -1, 0]);
			for (const a of [-1, 1]) {
				this._kBeam(K.paint, L(a * (HW + OR), ridgeY + 0.01 - FAS / 2, 0), L(a * (HW + OR), eY + 0.01 - FAS / 2, b * (HD + OV)), 0.05, FAS, TRIM, fr.d(0, 1, 0));
				this._kQuad(K.paint, [L(a * HW, ridgeY - FAS + 0.02, 0), L(a * (HW + OR), ridgeY - FAS + 0.02, 0), L(a * (HW + OR), eY - FAS + 0.02, b * (HD + OV)), L(a * HW, eY - FAS + 0.02, b * (HD + OV))],
					[[0, 0], [OR, 0], [OR, slope], [0, slope]], mul(TRIM, 0.8), mul(Nr, -1));
			}
			// abandoned: a hole stove in the front slope, rafters showing through, shingles slid down into the snow
			const hole = o.aband === 2 && b === 1 ? add(add(R0, fr.d((XB - XA) * 0.3, 0, 0)), mul(add(E0, mul(R0, -1)), 0.48)) : null;
			if (hole) {
				const U = fr.X, Vd = ResettlingBlockout.KV.norm(add(E0, mul(R0, -1))), lift = mul(Nr, 0.025), dk = [0.025, 0.022, 0.025];
				const ctr = this._kv(K.paint, add(hole, lift), [0, 0], dk), ring = [];
				for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI * 2, rr = 0.72 + 0.25 * Math.sin(a * 3 + 1) + 0.14 * Math.sin(a * 7 + 2); ring.push(this._kv(K.paint, add(add(hole, lift), add(mul(U, Math.cos(a) * rr * 1.25), mul(Vd, Math.sin(a) * rr * 0.85))), [0, 0], dk)); }
				for (let k = 0; k < 16; k++) this._kf(K.paint, [ctr, ring[k], ring[k + 1]], Nr);
				for (const o2 of [-0.6, 0.02, 0.62]) this._kBeam(K.wood, add(add(hole, mul(U, o2)), mul(Vd, -0.75)), add(add(hole, mul(U, o2)), mul(Vd, 0.75)), 0.06, 0.1, [0.4, 0.38, 0.35], Nr);
				for (const o2 of [-0.25, 0.35]) this._kBeam(K.wood, add(add(hole, mul(U, -0.9)), mul(Vd, o2)), add(add(hole, mul(U, 0.9)), mul(Vd, o2 + 0.05)), 0.12, 0.02, [0.45, 0.42, 0.38], Nr);
				for (let k = 0; k < 7; k++) { const P0 = add(add(hole, mul(U, (rnd() - 0.5) * 2.6)), mul(Vd, 1.0 + rnd() * 1.1)); this._kBox(K.shingle, add(P0, mul(Nr, 0.05)), ResettlingBlockout.KV.norm(add(U, mul(Vd, rnd() - 0.5))), Nr, Vd, 0.18, 0.012, 0.11, o.roof); }
			}
			const deep = o.flat ? 1.7 : 1;
			this._kSnow(K.snow, add(R0, mul(Nr, 0.01)), fr.d(XB - XA, 0, 0), mul(D, slope + 0.02), Nr, 12, 8, (s, t, B) => {
				if (hole && Math.hypot(B[0] - hole[0], B[1] - hole[1], B[2] - hole[2]) < 1.3) return 0;
				const n = this._fbm(B[0] * 0.9 + 11, B[2] * 0.9 + b * 3);
				return n < (o.flat ? 0.2 : 0.29) ? 0 : deep * (0.05 + 0.13 * cl((n - 0.29) / 0.3)) * (0.35 + 0.65 * Math.min(1, t * 4));
			});
		}
		if (!o.flat) this._kLBox(K.shingle, fr, 0, ridgeY + 0.02, 0, XB - XA, 0.06, 0.34, o.roof);
		// chimney
		const cx = o.chim, ch0 = E, ch1 = ridgeY + (o.flat ? 0.75 : 0.95) - (o.aband === 2 ? 0.55 : 0);
		this._kLBox(K.paint, fr, cx, (ch0 + ch1) / 2, -0.2, 0.62, ch1 - ch0, 0.72, (P) => { const k = 0.85 + 0.25 * this._fbm(P[1] * 4, P[0] * 4); return [0.45 * k, 0.21 * k, 0.17 * k]; }, "y");
		for (let y = ch0 + 0.3; y < ch1 - 0.1; y += 0.15) if (y > ridgeY - 0.6) this._kLBox(K.paint, fr, cx, y, -0.2, 0.63, 0.012, 0.73, [0.6, 0.57, 0.53], "y");
		const capMark = this._kitMark(K);
		this._kLBox(K.paint, fr, cx, ch1 + 0.04, -0.2, 0.72, 0.08, 0.82, [0.5, 0.5, 0.48]);
		this._kLBox(K.paint, fr, cx, ch1 + 0.16, -0.2, 0.2, 0.16, 0.2, [0.15, 0.15, 0.15], "y");
		this._kSnow(K.snow, L(cx - 0.34, ch1 + 0.08, -0.6), fr.d(0.68, 0, 0), fr.d(0, 0, 0.78), [0, 1, 0], 3, 3, (s, t) => (Math.abs(s - 0.5) < 0.2 && Math.abs(t - 0.5) < 0.2 ? 0 : 0.05));
		// windows. codes: C curtains, L blind, N newspaper, K pitch black, B boards nailed across, X boards crossed, P plywood
		if (o.aband === 2) { // the chimney's top courses are gone: no cap, no pot, no snow on it; a few bricks left lying on the roof
			K.paint.i.fill(0, capMark.paint[3], capMark.paint[3] + 72); K.snow.i.fill(0, capMark.snow[3], K.snow.i.length);
			for (let k = 0; k < 5; k++) { const bz = -0.2 + (k % 2 ? 1 : -1) * (0.5 + rnd() * 0.8), by = ridgeY + 0.2 - Math.abs(bz) * PITCH; this._kLBox(K.paint, fr, cx - 0.4 + rnd() * 0.8, by, bz, 0.2, 0.065, 0.1, [0.45, 0.22, 0.18]); }
		}
		const WW = 0.82, WHt = 1.28, CELL = { C: 0, L: 1, N: 2, K: 3, B: 3, X: 3, P: 3, S: 3 };
		const faceP = (nx, nz) => (u, y, off) => (nz ? L(u * nz, y, (HD + off) * nz) : L((HW + off) * nx, y, -u * nx));
		const win = (Pf, A, N, s, yb, code, ww = WW, wh = WHt) => {
			const cell = CELL[code] ?? 3, flip = rnd() < 0.5, u0 = cell * 0.25 + 0.006, u1 = (cell + 1) * 0.25 - 0.006, [ua, ub] = flip ? [u1, u0] : [u0, u1];
			this._kQuad(K.win, [Pf(s - ww / 2, yb + wh, 0.012), Pf(s + ww / 2, yb + wh, 0.012), Pf(s + ww / 2, yb, 0.012), Pf(s - ww / 2, yb, 0.012)], [[ua, 0], [ub, 0], [ub, 1], [ua, 1]], [0.95, 0.95, 0.95], N);
			const bx = (u, y, lu, ly, off, dep, col, g = K.paint) => this._kBox(g, Pf(u, y, off), A, [0, 1, 0], N, lu / 2, ly / 2, dep / 2, col);
			bx(s - ww / 2 - 0.05, yb + wh / 2, 0.1, wh + 0.1, 0.03, 0.06, TRIM); bx(s + ww / 2 + 0.05, yb + wh / 2, 0.1, wh + 0.1, 0.03, 0.06, TRIM);
			bx(s, yb + wh + 0.06, ww + 0.2, 0.12, 0.03, 0.06, TRIM); bx(s, yb + wh + 0.15, ww + 0.32, 0.06, 0.045, 0.09, TRIM);
			bx(s, yb - 0.03, ww + 0.26, 0.06, 0.06, 0.13, TRIM); bx(s, yb + wh * 0.5, ww, 0.05, 0.025, 0.03, TRIM);
			const board = (a, b) => { const k = 0.75 + rnd() * 0.3; this._kBeam(K.wood, a, b, 0.028, 0.15 + rnd() * 0.04, [k, k * 0.96, k * 0.88]); };
			if (code === "B") for (const t of [0.18, 0.5, 0.8]) { const yy = yb + wh * t, tilt = (rnd() - 0.5) * 0.12; board(Pf(s - ww / 2 - 0.18, yy - tilt, 0.09), Pf(s + ww / 2 + 0.18, yy + tilt, 0.09)); }
			if (code === "X") { board(Pf(s - ww / 2 - 0.1, yb - 0.05, 0.09), Pf(s + ww / 2 + 0.1, yb + wh + 0.05, 0.09)); board(Pf(s - ww / 2 - 0.1, yb + wh + 0.05, 0.11), Pf(s + ww / 2 + 0.1, yb - 0.05, 0.11)); }
			if (code === "P") bx(s, yb + wh / 2, ww + 0.32, wh + 0.26, 0.1, 0.018, [0.92, 0.8, 0.62], K.wood);
			if (code === "S") for (const [sx, sy, a, b2] of [[-1, 1, 0.5, 0.35], [1, 1, 0.3, 0.55], [-1, -1, 0.35, 0.3], [1, -1, 0.25, 0.4], [-1, 0, 0.3, 0.2]]) { // smashed: a few shards left in the sash
				if (rnd() < 0.2) continue;
				const cx = s + sx * ww / 2, cy = sy === 0 ? yb + wh * 0.5 : yb + (sy > 0 ? wh : 0), ex = -sx * ww * a * (0.6 + rnd() * 0.6), ey = sy === 0 ? (rnd() - 0.5) * 0.3 : -sy * wh * b2 * (0.6 + rnd() * 0.6);
				this._kQuad(K.paint, [Pf(cx, cy, 0.02), Pf(cx + ex, cy + (sy === 0 ? 0.08 : 0), 0.02), Pf(cx + ex * 0.3, cy + ey, 0.02)], [[0, 0], [1, 0], [0, 1]], [0.46, 0.53, 0.58], N);
			}
			if (code !== "P") { const So = Pf(s - ww / 2 - 0.1, yb, 0.0), Uu = add(Pf(s + ww / 2 + 0.1, yb, 0), mul(So, -1)); this._kSnow(K.snow, So, Uu, mul(N, 0.11), [0, 1, 0], 5, 1, (u2) => 0.02 + 0.03 * this._fbm(So[0] * 7 + u2 * 3, So[2] * 7)); }
		};
		const gw = o.gw || "C", uw = o.uw || "K"; let gi = 0, ui = 0;
		const G = () => gw[gi++ % gw.length], U = () => uw[ui++ % uw.length];
		const face = (nx, nz) => [faceP(nx, nz), nz ? fr.X.map((c) => c * nz) : fr.Z.map((c) => -c * nx), fr.d(nx, 0, nz)];
		const UY = o.low ? F + 2.25 : F + 3.25;
		{ const [Pf, A, N] = face(0, 1); for (const s of [0.55, 1.95]) win(Pf, A, N, s, F + 0.85, G()); if (!o.low) for (const s of [-1.95, 0, 1.95]) win(Pf, A, N, s, F + 3.25, U()); }
		{ const [Pf, A, N] = face(0, -1); for (const s of [-1.5, 1.5]) { win(Pf, A, N, s, F + 0.85, G()); if (!o.low) win(Pf, A, N, s, F + 3.25, U()); } }
		for (const nx of [-1, 1]) { const [Pf, A, N] = face(nx, 0); win(Pf, A, N, -1.3, F + 0.85, G()); win(Pf, A, N, 1.3, UY, U()); }
		// enclosed porch ("the bridge") round the front door on some houses
		const DS = -1.6, PD = o.porch ? 1.6 : 0, dz = HD + PD;
		if (o.porch) {
			const X0 = -2.6, X1 = -0.6, PH = 2.55, top = F + PH, rb = top + 0.45, uvp = (s, y) => [s + uo, (E - y) / 2 + vo];
			const pq = (Ps, uvs, N) => this._kQuad(K.clap, Ps, uvs, siding, N);
			pq([L(X0, top, dz), L(X1, top, dz), L(X1, y0, dz), L(X0, y0, dz)], [uvp(X0, top), uvp(X1, top), uvp(X1, y0), uvp(X0, y0)], fr.Z);
			for (const [xx, sg] of [[X0, -1], [X1, 1]]) {
				pq([L(xx, top, HD), L(xx, top, dz), L(xx, y0, dz), L(xx, y0, HD)], [uvp(0, top), uvp(PD, top), uvp(PD, y0), uvp(0, y0)], fr.X.map((c) => c * sg));
				pq([L(xx, top, HD), L(xx, top, dz), L(xx, rb - 0.02, HD)], [uvp(0, top), uvp(PD, top), uvp(0, rb)], fr.X.map((c) => c * sg));
			}
			for (const xx of [X0, X1]) this._kLBox(K.paint, fr, xx, (y0 + top) / 2, dz, 0.14, top - y0, 0.14, TRIM, "y");
			this._kLBox(K.paint, fr, (X0 + X1) / 2, top - 0.1, dz + 0.02, X1 - X0, 0.2, 0.05, TRIM);
			this._kLBox(K.paint, fr, (X0 + X1) / 2, (gmin - 0.4 + F) / 2, HD + PD / 2, X1 - X0 - 0.04, F - gmin + 0.4, PD - 0.04, [0.55, 0.55, 0.53]);
			const ra = L(X0 - 0.15, rb, HD), rbp = L(X1 + 0.15, rb, HD), fy = rb - 0.47, fa = L(X0 - 0.15, fy, dz + 0.25), fb = L(X1 + 0.15, fy, dz + 0.25);
			const Np = ResettlingBlockout.KV.norm(fr.d(0, PD + 0.25, 0.47)), Dp = add(fa, mul(ra, -1));
			this._kQuad(K.shingle, [ra, rbp, fb, fa], [[0, 0], [X1 - X0 + 0.3, 0], [X1 - X0 + 0.3, 1.9], [0, 1.9]], o.roof, Np);
			this._kQuad(K.paint, [add(ra, [0, -0.12, 0]), add(rbp, [0, -0.12, 0]), add(fb, [0, -0.12, 0]), add(fa, [0, -0.12, 0])], [[0, 0], [1, 0], [1, 1], [0, 1]], mul(TRIM, 0.8), mul(Np, -1));
			this._kLBox(K.paint, fr, (X0 + X1) / 2, fy - 0.06, dz + 0.25, X1 - X0 + 0.32, 0.14, 0.04, TRIM);
			for (const xx of [X0 - 0.15, X1 + 0.15]) this._kBeam(K.paint, L(xx, rb - 0.06, HD), L(xx, fy - 0.06, dz + 0.25), 0.04, 0.14, TRIM, [0, 1, 0]);
			this._kSnow(K.snow, add(ra, mul(Np, 0.01)), add(rbp, mul(ra, -1)), Dp, Np, 4, 4, (s, t, B) => 0.06 + 0.06 * this._fbm(B[0] * 2, B[2] * 2));
			const sw = (u, y, off) => L(X1 + off, y, HD + PD / 2 - u);
			win(sw, fr.Z.map((c) => -c), fr.X, 0, F + 1.0, gw[0], 0.6, 0.8);
			const pc_ = new pc.Entity("porchCollider"); this._root.addChild(pc_); const pp = L((X0 + X1) / 2, 0, HD + PD / 2);
			pc_.setLocalPosition(pp[0], (gmin + top) / 2, pp[2]); pc_.setLocalEulerAngles(0, yaw, 0);
			pc_.addComponent("collision", { type: "box", halfExtents: new pc.Vec3((X1 - X0) / 2, (top - gmin) / 2, PD / 2) }); pc_.addComponent("rigidbody", { type: "static" });
		}
		// front door, casing, steps
		const DW = 0.9, DHt = 2.05, doorMark = this._kitMark(K);
		this._kLBox(K.paint, fr, DS, F + DHt / 2, dz + 0.03, DW, DHt, 0.05, o.door, "y");
		for (const [py, ph] of [[0.35, 0.6], [1.25, 0.9]]) for (const a of [-1, 1]) this._kLBox(K.paint, fr, DS + a * 0.2, F + py + ph / 2, dz + 0.06, 0.3, ph, 0.012, o.door.map((c) => c * 0.85), "y");
		this._kLBox(K.paint, fr, DS + DW / 2 - 0.1, F + 1.0, dz + 0.08, 0.05, 0.05, 0.05, [0.5, 0.42, 0.25]);
		for (const a of [-1, 1]) this._kLBox(K.paint, fr, DS + a * (DW / 2 + 0.06), F + DHt / 2 + 0.05, dz + 0.035, 0.12, DHt + 0.1, 0.07, TRIM, "y");
		this._kLBox(K.paint, fr, DS, F + DHt + 0.1, dz + 0.035, DW + 0.36, 0.14, 0.07, TRIM);
		if (!o.porch) this._kLBox(K.paint, fr, DS, F + DHt + 0.2, dz + 0.05, DW + 0.46, 0.06, 0.1, TRIM);
		if (o.aband) { // shut and nailed: two weathered boards across the door, paint gone chalky
			const KV = ResettlingBlockout.KV, bw = [0.62, 0.58, 0.52];
			for (const [y0, y1] of [[0.55, 1.35], [1.45, 0.75]]) {
				const P0 = L(DS - DW / 2 - 0.1, F + y0, dz + 0.1), P1 = L(DS + DW / 2 + 0.1, F + y1, dz + 0.1);
				this._kBeam(K.wood, P0, P1, 0.03, 0.16, (P) => bw.map((c) => c * (0.85 + 0.25 * this._fbm(P[0] * 9, P[1] * 9))), fr.Z);
				for (const t of [0.06, 0.94]) { const N0 = KV.add(KV.add(P0, KV.mul(KV.sub(P1, P0), t)), KV.mul(fr.Z, 0.016)); this._kBox(K.paint, N0, fr.X, [0, 1, 0], fr.Z, 0.012, 0.012, 0.006, [0.25, 0.2, 0.17]); }
			}
		}
		if (o.sign === "door") this._kQuad(K.sign, [L(DS - 0.24, F + 1.6, dz + 0.07), L(DS + 0.24, F + 1.6, dz + 0.07), L(DS + 0.24, F + 1.36, dz + 0.07), L(DS - 0.24, F + 1.36, dz + 0.07)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.9, 0.9, 0.9], fr.Z);
		// steps: straight out, or turned to run along the wall when the road is right in front
		const dP = L(DS, 0, dz + 2.3), sideSteps = this._roadInfo(dP[0], dP[2])[0] < 4.2;
		const LD = sideSteps ? 0.95 : 1.1, LW = 1.5, lg = H(DS, dz + LD / 2);
		this._kLBox(K.wood, fr, DS, (F - 0.02 + lg - 0.3) / 2, dz + LD / 2, LW, F - 0.02 - lg + 0.3, LD, [0.75, 0.74, 0.72]);
		let sy = F - 0.02, sz = sideSteps ? DS + LW / 2 : dz + LD, nSteps = 0;
		const stepTops = [[DS, dz + LD / 2, LW / 2, LD / 2, F - 0.02]]; // [a, c, half a, half c, top] in house-local plan
		const stepAt = (q) => (sideSteps ? [q, dz + LD / 2] : [DS, q]);
		while (nSteps < 14) {
			const [ax, az] = stepAt(sz + 0.15), g = H(ax, az);
			if (sy - g < 0.12) break;
			sy -= Math.min(0.19, (sy - g) / Math.max(1, Math.round((sy - g) / 0.19)));
			if (sideSteps) { this._kLBox(K.wood, fr, ax, (sy + g - 0.3) / 2, az, 0.3, sy - g + 0.3, LD - 0.1, [0.72, 0.71, 0.69]); stepTops.push([ax, az, 0.15, (LD - 0.1) / 2, sy]); }
			else { this._kLBox(K.wood, fr, ax, (sy + g - 0.3) / 2, az, LW - 0.3, sy - g + 0.3, 0.3, [0.72, 0.71, 0.69]); stepTops.push([ax, az, (LW - 0.3) / 2, 0.15, sy]); }
			sz += 0.28; nSteps++;
		}
		const rails = sideSteps ? [[DS - LW / 2 + 0.04, dz + LD - 0.05, DS - LW / 2 + 0.04, dz + 0.05]] : [[DS - LW / 2 + 0.04, dz + LD - 0.05, DS - LW / 2 + 0.04, dz + 0.05], [DS + LW / 2 - 0.04, dz + LD - 0.05, DS + LW / 2 - 0.04, dz + 0.05]];
		if (sideSteps) rails.push([DS - LW / 2 + 0.04, dz + LD - 0.05, DS + LW / 2 - 0.2, dz + LD - 0.05]);
		if (o.aband === 2) this._kBeam(K.wood, L(DS - LW / 2 - 0.45, lg + 0.06, dz + LD + 0.3), L(DS - LW / 2 + 0.2, lg + 0.12, dz + LD + 1.4), 0.06, 0.07, [0.6, 0.58, 0.55]); // the railing, fallen
		for (const [ax, az, bx2, bz2] of o.aband === 2 ? [] : rails) {
			this._kBeam(K.wood, L(ax, F - 0.02, az), L(ax, F + 0.9, az), 0.08, 0.08, [0.75, 0.74, 0.72]);
			this._kBeam(K.wood, L(ax, F + 0.88, az), L(bx2, F + 0.88, bz2), 0.06, 0.07, [0.78, 0.77, 0.75]);
		}
		this._kSnow(K.snow, L(DS - LW / 2 + 0.02, F - 0.02, dz + 0.05), fr.d(LW - 0.04, 0, 0), fr.d(0, 0, LD - 0.08), [0, 1, 0], 6, 4, (s, t, B) => (o.aband ? 0.14 + 0.1 * this._fbm(B[0] * 3, B[2] * 3) : 0.02 + 0.05 * this._fbm(B[0] * 3, B[2] * 3) * t));
		if (o.aband) {
			// a drift banked up against the doorway that nobody has dug out
			// drift: built as a height field over whatever is under it (landing, steps, ground), banked against the door
			{ const A0 = DS - 1.5, A1 = DS + 1.5, C0 = dz + 0.03, C1 = dz + LD + 2.2, nu = 26, nv = 22, ids = [];
			  const under = (a, c) => { const Pg = L(a, 0, c); let y = this._Hmesh(Pg[0], Pg[2]); for (const [sa, sc, ha, hc, top] of stepTops) if (Math.abs(a - sa) <= ha + 0.02 && Math.abs(c - sc) <= hc + 0.02) y = Math.max(y, top); return y; };
			  const scol = (P) => { const k = 0.9 + 0.1 * this._fbm(P[0] * 1.3 + 7, P[2] * 1.3); return [0.93 * k, 0.96 * k, 1.0 * k]; };
			  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
				const a = A0 + (A1 - A0) * i / nu, c = C0 + (C1 - C0) * j / nv, b = under(a, c), P0 = L(a, 0, c);
				const lat = Math.max(0, 1 - Math.pow(Math.abs(a - DS) / 1.45, 2.2)), dist = c - dz;
				const crest = F + 0.5 - 0.42 * dist - 0.06 * dist * dist + 0.08 * (this._fbm(P0[0] * 1.7, P0[2] * 1.7) - 0.5); // wind-packed slope falling away from the door
				const edge = Math.min(i, nu - i, j === 0 ? 99 : nv - j) / 3; // feather to nothing at the rim so it never shows an edge
				const th = Math.max(0, (crest - b) * lat) * Math.min(1, edge) + 0.012 * Math.min(1, edge);
				const P = [P0[0], b + th - (edge < 0.34 ? 0.03 : 0), P0[2]];
				ids.push(this._kv(K.snow, P, [P[0] * 0.8, P[2] * 0.8 + P[1] * 0.5], scol(P)));
			  }
			  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; this._kf(K.snow, [ids[q], ids[q + nv + 1], ids[q + nv + 2], ids[q + 1]], [0, 1, 0]); } }
			if (o.aband === 2) { // clapboard torn off one side: black tarpaper, boards hanging loose, a few more down in the snow
			const KV = ResettlingBlockout.KV, Nw = fr.d(1, 0, 0), C0 = L(HW + 0.014, F + 1.65, -1.3), ring = [], ctr = this._kv(K.paint, C0, [0, 0], [0.09, 0.09, 0.1]);
			for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2, rr = 0.6 + 0.2 * Math.sin(a * 3) + 0.12 * Math.sin(a * 5 + 1); ring.push(this._kv(K.paint, add(C0, add(mul(fr.Z, Math.cos(a) * rr * 1.3), [0, Math.sin(a) * rr * 0.9, 0])), [0, 0], [0.09, 0.09, 0.1])); }
			for (let k = 0; k < 14; k++) this._kf(K.paint, [ctr, ring[k], ring[k + 1]], Nw);
			for (const [z0, y0, dz2, dy2] of [[-0.6, 2.25, 0.5, -0.9], [-1.9, 2.0, -0.2, -0.95], [-1.0, 1.0, 0.9, -0.6]]) {
				const P0 = L(HW + 0.03, F + y0, z0), P1 = L(HW + 0.06 + Math.abs(dz2) * 0.1, F + y0 + dy2, z0 + dz2);
				this._kBeam(K.paint, P0, P1, 0.13, 0.02, siding(P0).map((c) => c * 0.95), Nw);
			}
			for (let k = 0; k < 4; k++) { const zz = -2 + rnd() * 1.6, P0 = L(HW + 0.5 + rnd() * 1.0, H(HW + 0.8, zz) + 0.03, zz); this._kBox(K.paint, P0, KV.norm(fr.d(rnd() - 0.5, 0, 1)), [0, 1, 0], KV.norm(fr.d(1, 0, rnd() - 0.5)), 0.5 + rnd() * 0.4, 0.012, 0.065, siding(P0)); } }
		}
		const stepEnd = sideSteps ? L(sz + 0.1, 0, dz + LD / 2) : L(DS, 0, sz);
		if (o.keepOut) {
			const PW = 1.22, PH = 2.44, pz = dz + 0.105, pb = F - 0.04;
			this._kLBox(K.wood, fr, DS, pb + PH / 2, pz - 0.012, PW, PH, 0.018, [0.7, 0.62, 0.5]);
			this._kQuad(K.ply, [L(DS - PW / 2, pb + PH, pz), L(DS + PW / 2, pb + PH, pz), L(DS + PW / 2, pb, pz), L(DS - PW / 2, pb, pz)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.92, 0.92, 0.92], fr.Z);
		}
		// yard things
		const road = (a, c) => { const P = L(a, 0, c); return this._roadInfo(P[0], P[2])[0]; };
		const mark = (a, c, r) => { const P = L(a, 0, c); pts.push([P[0], P[2], r, x, z]); };
		const col = (a, c, hx, hy, hz, y) => {
			const e = new pc.Entity("yardCol"); this._root.addChild(e); const P = L(a, 0, c); e.setLocalPosition(P[0], y, P[2]); e.setLocalEulerAngles(0, yaw, 0);
			e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(hx, hy, hz) }); e.addComponent("rigidbody", { type: "static" });
		};
		for (const [t, side] of o.props || []) {
			if (t === "tank") { // home heating oil tank on a stand, fill pipe into the wall
				const tx = side * (HW + 0.8), tz = -1.4, g = Math.min(H(tx, tz - 0.7), H(tx, tz + 0.7)), R = 0.42, ty = g + 0.45 + R, tc = o.tank || [0.33, 0.43, 0.34];
				const tcol = (P) => tc.map((c) => c * (0.85 + 0.25 * this._fbm(P[0] * 5, P[1] * 5 + P[2] * 3)));
				this._kLog(K.paint, L(tx, ty, tz), L(tx, ty, tz - 0.8), R, tcol, 16, 1.5, true); this._kLog(K.paint, L(tx, ty, tz), L(tx, ty, tz + 0.8), R, tcol, 16, 1.5, true);
				for (const a of [-1, 1]) for (const c of [-1, 1]) this._kBeam(K.paint, L(tx + a * 0.25, H(tx + a * 0.25, tz + c * 0.5) - 0.2, tz + c * 0.5), L(tx + a * 0.25, ty - R + 0.05, tz + c * 0.5), 0.05, 0.05, [0.3, 0.3, 0.3], fr.Z);
				this._kBeam(K.paint, L(tx - side * 0.2, ty + R - 0.05, tz + 0.3), L(tx - side * 0.2, ty + R + 0.35, tz + 0.3), 0.05, 0.05, [0.35, 0.35, 0.35], fr.X);
				this._kBeam(K.paint, L(tx - side * 0.2, ty + R + 0.35, tz + 0.3), L(side * (HW + 0.03), ty + R + 0.35, tz + 0.3), 0.05, 0.05, [0.35, 0.35, 0.35], fr.Z);
				this._kSnow(K.snow, L(tx - 0.14, ty + R - 0.015, tz - 0.78), fr.d(0.28, 0, 0), fr.d(0, 0, 1.56), [0, 1, 0], 2, 6, (s) => (s > 0.1 && s < 0.9 ? 0.05 : 0.015));
				col(tx, tz, R + 0.05, (ty + R - g) / 2, 0.85, (ty + R + g) / 2); mark(tx, tz, 0.9);
			}
			if (t === "mail") { // mailbox on a post down by the path
				let mx = DS + 1.15, mz = (sideSteps ? dz + LD : sz) + 0.3; if (sideSteps) mx = DS - 1.2; while (road(mx, mz) < 3.4 && mz > dz + 0.5) mz -= 0.3;
				const g = H(mx, mz), mc = o.mailCol || [0.35, 0.36, 0.38];
				this._kBeam(K.wood, L(mx, g - 0.3, mz), L(mx, g + 1.05, mz), 0.09, 0.09, [0.7, 0.68, 0.64], fr.Z);
				this._kLBox(K.paint, fr, mx, g + 1.17, mz, 0.24, 0.22, 0.5, mc, "z");
				this._kLBox(K.paint, fr, mx + 0.13, g + 1.2, mz + 0.05, 0.015, 0.16, 0.05, [0.6, 0.15, 0.12]);
				this._kSnow(K.snow, L(mx - 0.13, g + 1.28, mz - 0.26), fr.d(0.26, 0, 0), fr.d(0, 0, 0.52), [0, 1, 0], 2, 3, () => 0.04);
				mark(mx, mz, 0.3);
			}
			if (t === "line") { // empty clothesline between two T-posts, a few pegs left on it
				const lx = side * (HW + 1.7), za = -2.6, zb = 2.2, ends = [];
				for (const lz of [za, zb]) {
					const g = H(lx, lz), top = g + 2.0;
					this._kBeam(K.wood, L(lx, g - 0.4, lz), L(lx, top, lz), 0.1, 0.1, [0.72, 0.7, 0.66], fr.X);
					this._kBeam(K.wood, L(lx - 0.45, top - 0.05, lz), L(lx + 0.45, top - 0.05, lz), 0.07, 0.08, [0.72, 0.7, 0.66], fr.Z);
					ends.push([lz, top - 0.02]); mark(lx, lz, 0.2);
				}
				for (const ox of [-0.38, 0.38]) {
					const path = []; for (let i = 0; i <= 12; i++) { const t2 = i / 12, zz = za + (zb - za) * t2, yy = ends[0][1] + (ends[1][1] - ends[0][1]) * t2 - 0.25 * 4 * t2 * (1 - t2); path.push(L(lx + ox, yy, zz)); }
					this._kTube(K.rope, path, 0.006, [0.75, 0.74, 0.7], 4);
					for (const t2 of [0.3 + rnd() * 0.1, 0.62 + rnd() * 0.1]) { const zz = za + (zb - za) * t2, yy = ends[0][1] + (ends[1][1] - ends[0][1]) * t2 - t2 * (1 - t2); this._kLBox(K.paint, fr, lx + ox, yy - 0.04, zz, 0.012, 0.08, 0.02, [0.7, 0.62, 0.5]); }
				}
			}
			if (t === "wood") { // woodpile under a blue tarp, snow on it, a few log ends showing
				const wx = side * (HW + 1.1), wz = 0.8, g = H(wx, wz), C = L(wx, 0, wz), nb = K.paint.p.length / 3, prof = [];
				for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; prof.push([0.75 * Math.cos(a) + 0.001, g - 0.05 + 0.75 * Math.sin(a)]); }
				this._kLathe(K.paint, C[0], C[2], prof, 14, (P) => { const up = (P[1] - g) / 0.75, sn = cl((up - 0.5) / 0.3) * cl((this._fbm(P[0] * 3, P[2] * 3) - 0.3) / 0.2); return [0.18 + 0.72 * sn, 0.3 + 0.62 * sn, 0.52 + 0.45 * sn]; });
				for (let v = nb; v < K.paint.p.length / 3; v++) { // stretch along the wall, lumpy
					const dx = K.paint.p[v * 3] - C[0], dzz = K.paint.p[v * 3 + 2] - C[2], lz = dx * fr.Z[0] + dzz * fr.Z[2], lx2 = dx * fr.X[0] + dzz * fr.X[2], n = this._fbm(K.paint.p[v * 3] * 2.5, K.paint.p[v * 3 + 2] * 2.5) - 0.5;
					const Q = L(wx + lx2 * 0.8, 0, wz + lz * 2.0); K.paint.p[v * 3] = Q[0]; K.paint.p[v * 3 + 2] = Q[2]; K.paint.p[v * 3 + 1] += n * 0.15 * cl((K.paint.p[v * 3 + 1] - g) / 0.3);
				}
				for (let i = 0; i < 5; i++) { const lz = wz - 1.2 + i * 0.55, yy = g + 0.12 + (i % 2) * 0.14; this._kLog(K.wood, L(wx - 0.62, yy, lz), L(wx - 0.82, yy, lz), 0.07, () => [0.78, 0.66, 0.5], 6); }
				col(wx, wz, 0.65, 0.4, 1.4, g + 0.4); mark(wx, wz, 1.5);
			}
			if (t === "fence" || t === "sign") { // picket fence across the front yard (gap for the path), or a sign on a stake
				const fz = Math.max(dz + 2.6, (sideSteps ? dz + LD : sz) + 0.4);
				if (t === "sign") {
					const kx = HW - 0.6, g = H(kx, fz);
					if (road(kx, fz) > 3.4) {
						this._kBeam(K.wood, L(kx, g - 0.3, fz), L(kx, g + 1.25, fz), 0.07, 0.07, [0.7, 0.68, 0.64], fr.Z);
						this._kQuad(K.sign, [L(kx - 0.3, g + 1.3, fz + 0.045), L(kx + 0.3, g + 1.3, fz + 0.045), L(kx + 0.3, g + 1.0, fz + 0.045), L(kx - 0.3, g + 1.0, fz + 0.045)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.85, 0.85, 0.85], fr.Z);
						mark(kx, fz, 0.3);
					}
					continue;
				}
				const fc = o.fence || [0.85, 0.85, 0.82];
				for (let fx = -HW - 0.9; fx <= HW + 0.9; fx += 0.16) {
					if (Math.abs(fx - DS) < 0.65 || road(fx, fz) < 3.6 || rnd() < 0.07) continue;
					const g = H(fx, fz), lean = (rnd() - 0.5) * 0.08, k = 0.85 + rnd() * 0.2;
					this._kBeam(K.paint, L(fx, g - 0.15, fz), L(fx + lean * 0.3, g + 0.95, fz + lean), 0.08, 0.02, fc.map((c) => c * k), fr.Z);
				}
				for (const [a, b] of [[-HW - 0.95, DS - 0.62], [DS + 0.62, HW + 0.95]]) {
					if (road(a, fz) < 3.6 || road(b, fz) < 3.6) continue;
					for (const hy of [0.25, 0.75]) this._kBeam(K.paint, L(a, H(a, fz) + hy, fz - 0.03), L(b, H(b, fz) + hy, fz - 0.03), 0.04, 0.07, fc.map((c) => c * 0.8));
					for (const px of [a, b]) this._kBeam(K.paint, L(px, H(px, fz) - 0.3, fz - 0.05), L(px, H(px, fz) + 1.05, fz - 0.05), 0.1, 0.1, fc.map((c) => c * 0.8), fr.Z);
					mark(a, fz, 0.1); mark(b, fz, 0.1); mark((a + b) / 2, fz, 0.1);
				}
			}
		}
		// collider: same footprint as before, plus the steps
		const hcol = new pc.Entity("houseCollider"); this._root.addChild(hcol);
		hcol.setLocalPosition(x, (gmin - 2 + E) / 2, z); hcol.setLocalEulerAngles(0, yaw, 0);
		hcol.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(HW, (E - gmin + 2) / 2, HD) }); hcol.addComponent("rigidbody", { type: "static" });
		const sc = new pc.Entity("stepsCollider"); this._root.addChild(sc);
		const run = nSteps * 0.28, sp = sideSteps ? L(DS + run / 2, 0, dz + LD / 2) : L(DS, 0, dz + (LD + run) / 2);
		sc.setLocalPosition(sp[0], (lg + F) / 2 - 0.2, sp[2]); sc.setLocalEulerAngles(0, yaw, 0);
		sc.addComponent("collision", { type: "box", halfExtents: sideSteps ? new pc.Vec3((LW + run) / 2, (F - lg) / 2 + 0.2, LD / 2) : new pc.Vec3(LW / 2, (F - lg) / 2 + 0.2, (LD + run) / 2) }); sc.addComponent("rigidbody", { type: "static" });
		(this._houseInfo = this._houseInfo || []).push({ x, z, yaw, F, E, ridgeY, gmin, gmax, nSteps, stepEnd, dz, sideSteps, aband: !!o.aband });
		return F;
	}
	// footpath from a house's steps down to the nearest road: trodden gravel through the snow, zigzagging across steep ground so it stays gentle
	_housePath(K, S, self) {
		const cl = (v) => Math.min(1, Math.max(0, v));
		const fwd = [self.s, self.c], cands = [];
		for (const road of this._roads) for (let i = 0; i < road.length - 1; i++) {
			const [ax, az] = road[i], [bx, bz] = road[i + 1], L = Math.hypot(bx - ax, bz - az);
			for (let t = 0; t <= L; t += 1.5) { const px = ax + (bx - ax) * t / L, pz = az + (bz - az) * t / L, d = Math.hypot(px - S[0], pz - S[2]); if (d > 3.6 && d < 26 && ((px - S[0]) * fwd[0] + (pz - S[2]) * fwd[1]) / d > 0.25) cands.push([d, px, pz]); }
		}
		if (!cands.length) return null;
		cands.sort((p, q) => p[0] - q[0]);
		if (cands[0][0] < 4) return null; // already at the road
		const blocked = (px, pz) => (this._villageRects || []).some((r) => r !== self && Math.abs((px - r.x) * r.c - (pz - r.z) * r.s) < r.hw + 0.7 && Math.abs((px - r.x) * r.s + (pz - r.z) * r.c) < r.hd + 0.7)
			|| (this._villageRects || []).some((r) => r === self && Math.abs((px - r.x) * r.c - (pz - r.z) * r.s) < r.hw + 0.3 && Math.abs((px - r.x) * r.s + (pz - r.z) * r.c) < r.hd + 0.3)
			|| (this._propPts || []).some(([qx, qz, qr, hx, hz]) => !(hx === self.x && hz === self.z && qr < 0.5) && Math.hypot(px - qx, pz - qz) < qr + 0.7)
			|| (this._poleXZ || []).some(([qx, qz]) => Math.hypot(px - qx, pz - qz) < 0.9);
		const lane = (this._lanes || []).find((l) => Math.hypot(l.pts[0][0] - S[0], l.pts[0][1] - S[2]) < 4.5);
		if (lane) return this._layPath(K, [[S[0], S[2]], ...lane.pts.map((q) => [q[0], q[1]])], S);
		// route: cheapest walk over a 0.5 m grid, where cost climbs fast once the ground gets steeper than ~1:8, so the path winds along the slope
		const T = cands[0], CS = 0.5, x0 = Math.min(S[0], T[1]) - 9, z0 = Math.min(S[2], T[2]) - 9, NX = Math.ceil((Math.max(S[0], T[1]) + 9 - x0) / CS), NZ = Math.ceil((Math.max(S[2], T[2]) + 9 - z0) / CS);
		const N = NX * NZ, hh = new Float32Array(N), bad = new Uint8Array(N), goal = new Uint8Array(N);
		for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
			const k = j * NX + i, px = x0 + i * CS, pz = z0 + j * CS; hh[k] = this._H(px, pz);
			bad[k] = blocked(px, pz) || this._land(px, pz) < 0.7 ? 1 : 0; goal[k] = this._roadInfo(px, pz)[0] < 2.6 ? 1 : 0;
		}
		const si = Math.round((S[0] - x0) / CS), sj = Math.round((S[2] - z0) / CS), start = sj * NX + si;
		const dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), heap = [[0, start]]; dist[start] = 0; bad[start] = 0;
		const push = (e) => { heap.push(e); let c = heap.length - 1; while (c > 0) { const p2 = (c - 1) >> 1; if (heap[p2][0] <= heap[c][0]) break; [heap[p2], heap[c]] = [heap[c], heap[p2]]; c = p2; } };
		const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
		let end = -1;
		while (heap.length) {
			const [dk, k] = pop(); if (dk > dist[k]) continue;
			if (goal[k]) { end = k; break; }
			const i = k % NX, j = (k - i) / NX;
			for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
				const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
				const n2 = nj * NX + ni; if (bad[n2]) continue;
				const len = CS * Math.hypot(di, dj), gr = Math.abs(hh[n2] - hh[k]) / len;
				if (gr > 0.45) continue;
				const c2 = dk + len * (1 + 90 * Math.max(0, gr - 0.12) ** 2);
				if (c2 < dist[n2]) { dist[n2] = c2; prev[n2] = k; push([c2, n2]); }
			}
		}
		if (end < 0) return null;
		let pts = [];
		for (let k = end; k >= 0; k = prev[k]) pts.push([x0 + (k % NX) * CS, z0 + Math.floor(k / NX) * CS]);
		pts.reverse(); pts[0] = [S[0], S[2]];
		if (pts.length < 4) return null;
		return this._layPath(K, pts, S);
	}
	// granite boulders on the steep ground round the village: same split-granite look as the shore rocks (built with them), half sunk, snow only on flat tops
	_villageBoulders(K) {
		const rnd = K.rnd, cl = (v) => Math.min(1, Math.max(0, v));
		const near = (x, z, r) => (this._villageRects || []).some((q) => Math.abs((x - q.x) * q.c - (z - q.z) * q.s) < q.hw + r + 1.5 && Math.abs((x - q.x) * q.s + (z - q.z) * q.c) < q.hd + r + 3)
			|| (this._propPts || []).some(([qx, qz, qr]) => Math.hypot(x - qx, z - qz) < qr + r + 0.8)
			|| (this._pathPts || []).some(([qx, qz]) => Math.hypot(x - qx, z - qz) < r + 1.0)
			|| (this._poleXZ || []).some(([qx, qz]) => Math.hypot(x - qx, z - qz) < r + 1.2)
			|| this._roadInfo(x, z)[0] < r + 4.5;
		const rocks = [];
		// a few clusters on the steep bits: one or two big ones with smaller ones tumbled round them
		for (let z = -76; z < -28; z += 3.2) for (let x = -72; x < -14; x += 3.2) {
			const px = x + (rnd() - 0.5) * 2.6, pz = z + (rnd() - 0.5) * 2.6;
			if (this._land(px, pz) < 0.8 || this._H(px, pz) < 1.5) continue;
			const gx = (this._H(px + 1, pz) - this._H(px - 1, pz)) / 2, gz = (this._H(px, pz + 1) - this._H(px, pz - 1)) / 2, sl = Math.hypot(gx, gz);
			if (sl < 0.3 || rnd() > cl((sl - 0.28) * 2) * 0.7) continue;
			if (rocks.length >= 36) break;
			const n = 1 + Math.floor(rnd() * 3);
			for (let k = 0; k < n; k++) {
				const big = k === 0 && rnd() < 0.45, r = big ? 1.1 + rnd() * 0.8 : 0.45 + rnd() * 0.55;
				const qx = px + (k ? (rnd() - 0.5) * 3 : 0), qz = pz + (k ? (rnd() - 0.5) * 3 : 0);
				if (near(qx, qz, r) || rocks.some((R) => Math.hypot(qx - R.x, qz - R.z) < (R.r + r) * 0.85)) continue;
				const sq = 0.6 + rnd() * 0.25, gh = Math.min(this._H(qx, qz), this._H(qx + gx / sl * r * 0.6, qz + gz / sl * r * 0.6));
				rocks.push({ x: qx, z: qz, r, d: 9, sq, cy: gh - r * sq * 0.18, top: gh + r * sq * 0.7, yaw: rnd() * 6.283, tilt: (rnd() - 0.5) * 0.35, seed: rnd() * 100, tone: Math.floor(rnd() * 5) });
				if (r > 0.8) { const e = new pc.Entity("boulderCol"); this._root.addChild(e); e.setLocalPosition(qx, gh + r * sq * 0.3, qz);
					e.addComponent("collision", { type: "sphere", radius: r * 0.75 }); e.addComponent("rigidbody", { type: "static" }); }
			}
		}
		this._villageRocks = rocks; this._boulders = rocks.map((R) => [R.x, R.z, R.r]);
		return rocks.length;
	}
	_sec_village() {
		const P = this._P, [shore, branch] = this._roads, village = this._village;
		// power poles along the shore road
		try { this._buildPowerLines(shore, branch); } catch (err) { this.warn?.("power lines: " + err); }

		const kit = this._newKit(); for (let k = 0; k < 1134; k++) kit.rnd(); // same random details (board tilts, props) as when the stages shared this kit
		// VILLAGE up the slope (all dark: neighbours already gone)
		const HV = [ // one per village house, in order. windows: C curtains, L blind, N newspaper, K pitch black, B boards across, X boards crossed, P plywood
			{ siding: [0.72, 0.72, 0.7], trim: [0.55, 0.55, 0.52], door: [0.15, 0.16, 0.17], roof: [0.5, 0.5, 0.52], aband: 2, gw: "SX", uw: "SXS", tank: [0.42, 0.26, 0.17], props: [["tank", -1], ["mail", 0]] }, // grey house at the top of the hill: gone a long time
			{ siding: [0.56, 0.17, 0.14], door: [0.16, 0.24, 0.36], roof: [0.62, 0.6, 0.58], aband: true, gw: "CCBCKC", uw: "LKC", mailCol: [0.45, 0.2, 0.15], tank: [0.42, 0.26, 0.17], props: [["line", 1], ["mail", 0], ["tank", -1]] }, // red house up the back: left years ago, among the first to go
			{ siding: [0.82, 0.62, 0.26], trim: [0.2, 0.32, 0.24], door: [0.2, 0.32, 0.24], roof: [0.55, 0.52, 0.48], flat: true, gw: "NC", uw: "LNK", fence: [0.2, 0.32, 0.24], props: [["tank", -1], ["fence", 0]] },
			{ siding: [0.3, 0.55, 0.52], door: [0.85, 0.82, 0.72], roof: [0.6, 0.6, 0.6], porch: true, sign: "door", gw: "PP", uw: "K", tank: [0.62, 0.63, 0.6], props: [["mail", 0], ["line", 1], ["tank", -1]] },
			{ siding: [0.9, 0.82, 0.55], door: [0.18, 0.25, 0.4], roof: [0.58, 0.55, 0.5], low: true, pitch: 0.7, gw: "LC", uw: "C", props: [["tank", 1], ["wood", -1]] },
			{ siding: [0.92, 0.92, 0.89], door: [0.42, 0.14, 0.12], roof: [0.58, 0.58, 0.6], keepOut: true, gw: "N", uw: "N", props: [["mail", 0], ["tank", 1]] }, // white house by the fish plant
			{ siding: [0.2, 0.33, 0.5], door: [0.55, 0.15, 0.12], roof: [0.55, 0.55, 0.57], porch: true, gw: "CK", uw: "KCL", props: [["tank", 1], ["line", -1]] },
			{ siding: [0.6, 0.64, 0.68], trim: [0.42, 0.12, 0.1], door: [0.42, 0.12, 0.1], roof: [0.5, 0.5, 0.52], flat: true, gw: "XKKKKK", uw: "KC", props: [["wood", -1], ["sign", 0]] },
			{ siding: [0.33, 0.43, 0.3], door: [0.62, 0.2, 0.15], roof: [0.5, 0.45, 0.4], low: true, pitch: 0.85, gw: "CLC", uw: "K", props: [["wood", 1]] },
			{ siding: [0.48, 0.2, 0.15], door: [0.85, 0.82, 0.72], roof: [0.55, 0.5, 0.46], low: true, pitch: 0.8, gw: "CK", uw: "K", props: [["wood", 1]] },
			{ siding: [0.55, 0.68, 0.78], door: [0.85, 0.82, 0.72], roof: [0.58, 0.58, 0.6], porch: true, gw: "NK", uw: "NK", props: [["line", -1], ["tank", 1]] },
			{ siding: [0.88, 0.84, 0.72], trim: [0.25, 0.35, 0.28], door: [0.25, 0.35, 0.28], roof: [0.55, 0.52, 0.48], flat: true, gw: "CC", uw: "LK", props: [["mail", 0], ["tank", -1]] },
		];
		this._villageRects = village.map(([, x, z, yaw]) => ({ x, z, s: Math.sin(yaw * Math.PI / 180), c: Math.cos(yaw * Math.PI / 180), hw: 3, hd: 3.5 }));
		this._houseInfo = [];
		village.forEach(([c, x, z, yaw], i) => {
			const mark = this._kitMark(kit);
			try { this._buildHouse(kit, x, z, yaw, 6, 7, { ...HV[i], chim: i % 2 ? -1.3 : 1.2 }); this._houseInfo[this._houseInfo.length - 1].rect = this._villageRects[i]; }
			catch (err) { this.warn?.("house " + i + ": " + err); this._kitUndo(kit, mark); this._house(c, x, z, 6, 6, 7, yaw); }
		});
		this._paths = [];
		for (const h of this._houseInfo) { // footpaths down to the road (after all yard things exist, so they can steer clear)
			if (h.aband) continue; // nobody has walked up to these in a long time
			const mark = this._kitMark(kit);
			try { this._paths.push(this._housePath(kit, h.stepEnd, h.rect)); } catch (err) { this.warn?.("path: " + err); this._kitUndo(kit, mark); }
		}
		{ const mark = this._kitMark(kit); this._pathPts = this._pathPts || []; try { this._villageBoulders(kit); } catch (err) { this.warn?.("boulders: " + err); this._kitUndo(kit, mark); } }
		try { this._finishKit(kit); } catch (err) { this.warn?.("house meshes: " + err); }
	}
}
export class ResettlingVillage extends ArrivalScript {
	static scriptName = "resettlingVillage";
	initialize() {
		const R = (globalThis.__resettling = globalThis.__resettling || { pending: [] });
		this._reg = { name: "village", deps: [], build: "_sec_village", attach: (cls) => {
			ResettlingBlockout = cls;
			for (const key of Object.getOwnPropertyNames(Parts.prototype)) if (key !== "constructor") Object.defineProperty(cls.prototype, key, Object.getOwnPropertyDescriptor(Parts.prototype, key));
			for (const key of Object.getOwnPropertyNames(Parts)) if (!["length", "name", "prototype"].includes(key)) cls[key] = Parts[key];
		} };
		if (R.add) R.add(this._reg); else R.pending.push(this._reg);
	}
	destroy() {
		const R = globalThis.__resettling; if (!R) return;
		if (R.remove) R.remove(this._reg);
		const i = R.pending.indexOf(this._reg); if (i >= 0) R.pending.splice(i, 1);
	}
}
