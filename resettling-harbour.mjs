// "Resettling" — harbour: wharf, the ferry, the fish plant, stages on stilts, boats.
// Needs the core plugin (resettling-core.mjs, scriptName resettlingBlockout) in the same space: this file plugs its
// build code into the core when both are loaded, in any order, and the core builds it once its dependencies are up.
let ResettlingBlockout = null; // the core class, handed over when this section attaches
class Parts {
	_part(parent, hex, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, opts = {}) { // centred primitive
		const e = new pc.Entity("fp");
		parent.addChild(e);
		e.addComponent("render", { type: opts.type || "box", material: opts.mat || this._pmat(hex, opts.glow || 0) });
		e.setLocalPosition(x, y, z); e.setLocalEulerAngles(rx, ry, rz); e.setLocalScale(w, h, d);
		if (opts.solid) {
			e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(w / 2, h / 2, d / 2) });
			e.addComponent("rigidbody", { type: "static" });
		}
		return e;
	}
	// custom mesh from positions/indices; smooth normals pointed away from `centre` (x/y only)
	_meshPart(parent, mat, pos, idx, uv = null, centreY = 0) {
		const n = new Float32Array(pos.length);
		for (let t = 0; t < idx.length; t += 3) {
			const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
			const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
			const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
			const cr = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
			for (const q of [a, b, c]) for (let m = 0; m < 3; m++) n[q + m] += cr[m];
		}
		for (let k = 0; k < pos.length; k += 3) {
			let l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
			n[k] /= l; n[k + 1] /= l; n[k + 2] /= l;
			if (n[k] * pos[k] + n[k + 1] * (pos[k + 1] - centreY) < 0) { n[k] *= -1; n[k + 1] *= -1; n[k + 2] *= -1; }
		}
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(pos); mesh.setNormals(n); if (uv) mesh.setUvs(0, uv); mesh.setIndices(idx);
		mesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
		const e = new pc.Entity("mesh");
		parent.addChild(e);
		const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		return e;
	}
	// 8-corner block (bottom 4 then top 4, going round); flat faces, any slant
	_block(parent, mat, c) {
		const faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
		const ctr = [0, 1, 2].map((m) => c.reduce((s, p) => s + p[m], 0) / 8);
		const pos = [], idx = [], nrm = [];
		for (let f of faces) {
			const p = f.map((i) => c[i]);
			const u = [0, 1, 2].map((m) => p[1][m] - p[0][m]), v = [0, 1, 2].map((m) => p[3][m] - p[0][m]);
			let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
			const fc = [0, 1, 2].map((m) => (p[0][m] + p[2][m]) / 2);
			if (nn[0] * (fc[0] - ctr[0]) + nn[1] * (fc[1] - ctr[1]) + nn[2] * (fc[2] - ctr[2]) < 0) { p.reverse(); nn = nn.map((x) => -x); }
			const l = Math.hypot(...nn) || 1, b = pos.length / 3;
			for (const q of p) { pos.push(...q); nrm.push(nn[0] / l, nn[1] / l, nn[2] / l); }
			idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
		}
		const uv = []; for (let i = 0; i < 6; i++) uv.push(0, 0, 1, 0, 1, 1, 0, 1);
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(pos); mesh.setNormals(nrm); mesh.setUvs(0, uv); mesh.setIndices(idx);
		mesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
		const e = new pc.Entity("block");
		parent.addChild(e);
		const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		return e;
	}
	// hand-painted hull: slate blue, rust streaks, dark red bottom below a black boot-top line
	_hullTex() {
		this._tex = this._tex || {};
		if (this._tex.hull) return this._tex.hull;
		const W = 1024, H = 512, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
		const g = cv.getContext("2d");
		let seed = 991; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const wl = Math.round(H * 0.6); // waterline (y = 0.1 m)
		g.fillStyle = "#34414F"; g.fillRect(0, 0, W, wl);
		g.fillStyle = "#4A2622"; g.fillRect(0, wl, W, H - wl);
		const dab = (cols, n, y0, y1, l0, l1, w0, w1, a, ang) => { for (let i = 0; i < n; i++) {
			g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = a * (0.4 + r() * 0.8);
			const x = r() * W, y = y0 + r() * (y1 - y0), l = l0 + r() * (l1 - l0), w = w0 + r() * (w1 - w0);
			for (const ox of [-W, 0, W]) { g.beginPath(); g.ellipse(x + ox, y, l / 2, w / 2, ang + (r() - 0.5) * 0.3, 0, Math.PI * 2); g.fill(); }
		} };
		dab(["#3D4B5B", "#2C3743", "#46566A", "#303B47"], 900, 0, wl, 30, 110, 6, 16, 0.35, 0); // painted steel
		dab(["#5A2E28", "#3E1F1C", "#6A3A30"], 400, wl, H, 30, 90, 6, 14, 0.35, 0); // antifouling
		for (let i = 0; i < 70; i++) {          // rust streaks running down
			const x = r() * W, y = r() * wl * 0.5, len = 40 + r() * 160;
			const grd = g.createLinearGradient(0, y, 0, y + len);
			grd.addColorStop(0, "rgba(130,70,45,0.55)"); grd.addColorStop(1, "rgba(130,70,45,0)");
			g.globalAlpha = 0.5 + r() * 0.5; g.fillStyle = grd; g.fillRect(x, y, 2 + r() * 5, len);
		}
		dab(["#7A4632", "#8C5536"], 120, 0, wl, 4, 18, 3, 8, 0.5, 0); // rust spots
		g.globalAlpha = 1; g.fillStyle = "#1A1D20"; g.fillRect(0, wl - 10, W, 12); // boot-top line
		g.fillStyle = "#D9D6CC"; g.fillRect(0, 6, W, 7); // sheer stripe under the rail
		const t = new pc.Texture(this.app.graphicsDevice, { width: W, height: H, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
			addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_CLAMP_TO_EDGE, anisotropy: 8 });
		t.setSource(cv);
		return (this._tex.hull = t);
	}
	_ferry(fx, fz) {
		const C = { hull: "#33404F", deck: "#55604F", white: "#E2E3DE", roof: "#2A3038", glass: "#1C242C",
					orange: "#C9652E", black: "#16191C", cage: "#4C6A4E", grey: "#7D8389", rust: "#6E3B2C" };
		const f = new pc.Entity("ferry");
		this._root.addChild(f);
		f.setLocalPosition(fx, 0, fz);
		this._ferryEnt = f; this._ferryAt = [fx, fz];
		const L = 26, NS = 28, YB = -1.6, YT = 2.6;
		const sta = (i) => { // station i: z, half-beam, deck height, keel height
			const t = (i / NS) * 2 - 1, z = t * L / 2;
			const b = 4.0 - 0.35 * Math.max(0, t) ** 4 - 0.45 * Math.max(0, -t) ** 8;
			const top = 1.7 + 0.55 * Math.max(0, t) ** 2 + 0.15 * Math.max(0, -t) ** 2; // sheer: rises to the bow
			let bot = -1.3;
			if (t > 0.5) bot += 1.9 * ((t - 0.5) / 0.5) ** 1.6; // raked landing-craft bow
			if (t < -0.85) bot += 0.35 * ((-0.85 - t) / 0.15); // transom
			return { z, b, top, bot };
		};
		const section = (s) => { // round-bilged cross-section, right side then left
			const y1 = Math.max(0.2, s.bot + 0.65);
			const R = [[s.b, s.top], [s.b * 0.975, y1], [s.b * 0.9, s.bot + 0.38], [s.b * 0.62, s.bot + 0.07], [0, s.bot]];
			return R.concat(R.slice(0, 4).reverse().map(([x, y]) => [-x, y]));
		};
		// hull skin
		const hp = [], huv = [], hi = [], S = [];
		for (let i = 0; i <= NS; i++) {
			const s = sta(i); S.push(s);
			for (const [x, y] of section(s)) { hp.push(x, y, s.z); huv.push((s.z / L + 0.5) * 2.5, (YT - y) / (YT - YB)); }
		}
		const M = 9;
		for (let i = 0; i < NS; i++) for (let j = 0; j < M - 1; j++) {
			const a = i * M + j, b = a + 1, c = a + M, d = c + 1;
			hi.push(a, b, c, b, d, c);
		}
		for (const [i, cz] of [[0, -1], [NS, 1]]) { // close transom and bow with a fan
			const base = hp.length / 3, s = S[i], sec = section(s);
			hp.push(0, (s.top + s.bot) / 2, s.z); huv.push(0.5, 0.5);
			for (let j = 0; j < M; j++) {
				const k = i * M + j, k2 = i * M + ((j + 1) % M);
				hi.push(base, k, k2);
			}
		}
		const hullMat = new pc.StandardMaterial();
		hullMat.diffuse = new pc.Color(1, 1, 1); hullMat.useMetalness = true; hullMat.metalness = 0; hullMat.gloss = 0.2;
		hullMat.cull = pc.CULLFACE_NONE;
		try { hullMat.diffuseMap = this._hullTex(); } catch (e) {}
		hullMat.update(); this._mats.t_hull = hullMat;
		this._meshPart(f, hullMat, new Float32Array(hp), hi, new Float32Array(huv), 0.3);
		// deck (follows the sheer) + bulwarks + rail cap
		const dp = [], di = [], bp = [], bi = [], rp = [], ri = [];
		for (let i = 0; i <= NS; i++) {
			const s = S[i];
			dp.push(-s.b + 0.15, s.top - 0.02, s.z, s.b - 0.15, s.top - 0.02, s.z);
			for (const sx of [-1, 1]) {
				bp.push(sx * s.b, s.top - 0.05, s.z, sx * (s.b - 0.06), s.top + 1.0, s.z);
				rp.push(sx * (s.b - 0.16), s.top + 1.0, s.z, sx * (s.b + 0.05), s.top + 1.02, s.z);
			}
			if (i < NS) {
				const a = i * 2; di.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
				for (const off of [0, 2]) {
					const q = i * 4 + off;
					bi.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
					ri.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
				}
			}
		}
		this._meshPart(f, this._pmat(C.deck, 0, true), new Float32Array(dp), di, null, -100);
		this._meshPart(f, this._pmat(C.hull, 0, true), new Float32Array(bp), bi, null, 0);
		this._meshPart(f, this._pmat(C.white, 0, true), new Float32Array(rp), ri, null, -100);
		// collision: deck you can't reach anyway, plus side walls so nobody walks on water into it
		this._part(f, C.hull, 0, 0.6, 0, 8, 2.6, L, 0, 0, 0, { solid: true, mat: this._pmat(C.hull) }).render.enabled = false;
		// bow ramp folded UP, with side cheeks
		const sb = S[NS], ramp = new pc.Entity("ramp"); f.addChild(ramp);
		ramp.setLocalPosition(0, sb.top, sb.z - 0.2); ramp.setLocalEulerAngles(-74, 0, 0);
		const rw = sb.b - 0.4, rl = 4.6;
		this._block(ramp, this._pmat(C.hull), [[-rw, 0, 0], [rw, 0, 0], [rw * 0.92, 0, rl], [-rw * 0.92, 0, rl],
						                      [-rw, 0.32, 0], [rw, 0.32, 0], [rw * 0.92, 0.32, rl], [-rw * 0.92, 0.32, rl]]);
		for (let i = 0; i < 6; i++) this._part(ramp, C.rust, 0, 0.36, 0.5 + i * 0.7, rw * 1.6, 0.06, 0.1);
		for (const sx of [-1, 1]) this._part(f, C.grey, sx * (sb.b - 0.5), sb.top + 2.4, sb.z - 0.8, 0.25, 4.8, 0.25);
		// deckhouse + wheelhouse with raked (forward-leaning) windows
		const wz = -L / 2 + 5.5, dy = sta(Math.round(NS * (wz / L + 0.5))).top;
		const box8 = (x0, x1, z0, z1, y0, y1, xt0 = x0, xt1 = x1, zt0 = z0, zt1 = z1) =>
			[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [xt0, y1, zt0], [xt1, y1, zt0], [xt1, y1, zt1], [xt0, y1, zt1]];
		this._block(f, this._pmat(C.hull), box8(-2.9, 2.9, wz - 3.2, wz + 3.0, dy, dy + 2.5, -2.75, 2.75, wz - 3.1, wz + 2.85));
		const y0 = dy + 2.5, y1 = dy + 4.7;
		this._block(f, this._pmat(C.white), box8(-2.45, 2.45, wz - 2.2, wz + 1.9, y0, y1, -2.6, 2.6, wz - 2.25, wz + 2.6));
		this._block(f, this._pmat(C.roof), box8(-2.95, 2.95, wz - 2.7, wz + 3.1, y1, y1 + 0.22, -2.9, 2.9, wz - 2.6, wz + 3.0));
		// windows: three raked front panes + side panes, painted dark glass
		const glass = this._pmat(C.glass, 0.15);
		for (let k = 0; k < 3; k++) {
			const xa = -2.15 + k * 1.47, xb = xa + 1.32, ya = y0 + 0.9, yb = y1 - 0.18;
			const za = wz + 1.9 + (ya - y0) / (y1 - y0) * 0.7 + 0.03, zb = wz + 1.9 + (yb - y0) / (y1 - y0) * 0.7 + 0.03;
			const xs = (x, y) => x * (1 + 0.06 * (y - y0) / (y1 - y0));
			this._block(f, glass, [[xs(xa, ya), ya, za], [xs(xb, ya), ya, za], [xs(xb, ya), ya, za + 0.03], [xs(xa, ya), ya, za + 0.03],
						           [xs(xa, yb), yb, zb], [xs(xb, yb), yb, zb], [xs(xb, yb), yb, zb + 0.03], [xs(xa, yb), yb, zb + 0.03]]);
		}
		for (const sx of [-1, 1]) {
			const x0 = sx * 2.49, ya = y0 + 0.9, yb = y1 - 0.2, xo = sx * 0.12;
			this._block(f, glass, [[x0, ya, wz - 1.6], [x0 + sx * 0.03, ya, wz - 1.6], [x0 + sx * 0.03, ya, wz + 1.6], [x0, ya, wz + 1.6],
						           [x0 + xo, yb, wz - 1.6], [x0 + xo + sx * 0.03, yb, wz - 1.6], [x0 + xo + sx * 0.03, yb, wz + 2.0], [x0 + xo, yb, wz + 2.0]]);
		}
		// mast, radar, anchor light, stack, crane, lifebuoys
		const P = (...a) => this._part(f, ...a);
		P(C.white, 0, y1 + 2.3, wz - 1.0, 0.2, 4.4, 0.2, 0, 0, 0, { type: "cylinder" });
		P(C.white, 0, y1 + 0.75, wz + 1.6, 1.0, 0.9, 1.0, 0, 0, 0, { type: "sphere" });
		P(C.grey, 1.0, y1 + 0.5, wz - 1.8, 1.8, 0.08, 0.3);
		P("#F4EFE0", 0, y1 + 4.6, wz - 1.0, 0.3, 0.3, 0.3, 0, 0, 0, { type: "sphere", glow: 2.5 });
		P(C.black, -2.1, dy + 4.6, wz - 2.9, 0.5, 5.4, 0.5, 6, 0, 0, { type: "cylinder" });
		P(C.grey, 2.5, dy + 3.4, wz - 2.4, 0.3, 3.6, 0.3, 0, 0, 0, { type: "cylinder" });
		P(C.grey, 2.5, dy + 4.9, wz - 0.9, 0.22, 0.22, 3.2, -16, 0, 0);
		this._fz = { f, wz, dy, y0, y1, C }; // used by _ferryDetails (life rings, portholes, lights, railing)
		// green cargo cage on the foredeck
		const cz = 3, cw = 4, cl = 5, ch = 1.6, cy = sta(Math.round(NS * (cz / L + 0.5))).top;
		for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P(C.cage, x * cw / 2, cy + ch / 2, cz + z * cl / 2, 0.1, ch, 0.1);
		for (const y of [0.5, ch]) {
			for (const sx of [-1, 1]) P(C.cage, sx * cw / 2, cy + y, cz, 0.07, 0.07, cl);
			for (const sz of [-1, 1]) P(C.cage, 0, cy + y, cz + sz * cl / 2, cw, 0.07, 0.07);
		}
		// tyre fenders hanging on both sides
		for (let i = -2; i <= 2; i++) for (const sx of [-1, 1])
			P(C.black, sx * 4.08, 0.9, i * 4.5, 0.75, 0.3, 0.75, 0, 0, 90, { type: "cylinder" });
	}
	_buildWharf() {
		const dev = this.app.graphicsDevice, root = this._root;
		let sd = 9001; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const cl = (v) => Math.min(1, Math.max(0, v));
		const X0 = -84.5, X1 = -79.5, Z0 = -12, Z1 = 8, TOP = 1.4, TS = 1.5; // footprint, deck height, texture tile size (m)
		const grp = () => ({ p: [], n: [], uv: [], c: [], i: [] });
		const wood = grp(), rubber = grp(), rope = grp();
		const rot = (v, yaw, roll, pitch) => { // roll about X, pitch about Z, then yaw about Y
			let [x, y, z] = v;
			let c = Math.cos(roll), s = Math.sin(roll); [y, z] = [y * c - z * s, y * s + z * c];
			c = Math.cos(pitch); s = Math.sin(pitch); [x, y] = [x * c - y * s, x * s + y * c];
			c = Math.cos(yaw); s = Math.sin(yaw); [x, z] = [x * c + z * s, -x * s + z * c];
			return [x, y, z];
		};
		const vtx = (g, P, N, U, C) => { g.p.push(...P); g.n.push(...N); g.uv.push(...U); g.c.push(...C.map((k) => Math.round(255 * cl(k))), 255); return g.p.length / 3 - 1; };
		const snowOn = (x, z) => cl((this._fbm(x * 0.7 + 3, z * 0.7) - 0.6) / 0.12) * 0.85 + (z < -10 ? 0.3 : 0);
		// box with the wood grain running along its local X
		const box = (g, cx, cy, cz, L, H, W, tint, o = {}) => {
			const { yaw = 0, roll = 0, pitch = 0, uo = rnd(), vo = rnd(), snow = false } = o;
			const faces = [
				[[0, 1, 0], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], (p) => [p[0] * L / 2 / TS + uo, p[2] * W / 2 / TS + vo]],
				[[0, -1, 0], [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], (p) => [p[0] * L / 2 / TS + uo, p[2] * W / 2 / TS + vo]],
				[[0, 0, 1], [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]], (p) => [p[0] * L / 2 / TS + uo, p[1] * H / 2 / TS + vo]],
				[[0, 0, -1], [[1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1]], (p) => [p[0] * L / 2 / TS + uo, p[1] * H / 2 / TS + vo]],
				[[1, 0, 0], [[1, -1, 1], [1, 1, 1], [1, 1, -1], [1, -1, -1]], (p) => [p[2] * W / 2 / TS + uo, p[1] * H / 2 / TS + vo]],
				[[-1, 0, 0], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], (p) => [p[2] * W / 2 / TS + uo, p[1] * H / 2 / TS + vo]],
			];
			for (const [n, quad, uvf] of faces) {
				const N = rot(n, yaw, roll, pitch), ids = [];
				for (const q of quad) {
					const l = rot([q[0] * L / 2, q[1] * H / 2, q[2] * W / 2], yaw, roll, pitch);
					const P = [cx + l[0], cy + l[1], cz + l[2]];
					let C = tint;
					if (snow && n[1] > 0) { const s = snowOn(P[0], P[2]); C = tint.map((k) => k + (1.6 - k) * s); }
					ids.push(vtx(g, P, N, uvf(q), C));
				}
				// winding so the face points outward
				const [a, b, c] = ids.map((k) => g.p.slice(k * 3, k * 3 + 3));
				const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
				if (cr[0] * N[0] + cr[1] * N[1] + cr[2] * N[2] >= 0) g.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
				else g.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
			}
		};
		// rough round piling: grain along its length, dark wet weed + barnacle band below the high-tide line
		const pile = (x, z, y0, y1, r, lx = 0, lz = 0) => {
			const SEG = 10, ys = [y0, -0.4, 0.15, 0.55, y1].filter((y) => y >= y0 && y <= y1), base = wood.p.length / 3;
			const uo = rnd(), vo = rnd(), wob = rnd() * 6;
			for (const y of ys) {
				const t = (y - y0) / (y1 - y0);
				const C = y < 0.15 ? [0.22, 0.25, 0.2] : y < 0.55 ? [0.45, 0.47, 0.42] : [1.0, 1.0, 1.0].map((k) => k * (0.85 + 0.15 * rnd()));
				for (let s = 0; s <= SEG; s++) {
					const a = s / SEG * Math.PI * 2, rr = r * (0.92 + 0.12 * Math.sin(a * 3 + wob + y));
					const nx = Math.cos(a), nz = Math.sin(a);
					vtx(wood, [x + lx * t + nx * rr, y, z + lz * t + nz * rr], [nx, 0, nz], [(y - y0) / TS + uo, s / SEG * 2 * Math.PI * r / TS + vo], C);
				}
			}
			for (let k = 0; k < ys.length - 1; k++) for (let s = 0; s < SEG; s++) {
				const a = base + k * (SEG + 1) + s, b = a + SEG + 1;
				wood.i.push(a, a + 1, b, a + 1, b + 1, b);
			}
			const top = base + (ys.length - 1) * (SEG + 1), ctr = vtx(wood, [x + lx, y1 + 0.02, z + lz], [0, 1, 0], [uo, vo], [0.9, 0.88, 0.84]);
			for (let s = 0; s < SEG; s++) wood.i.push(ctr, top + s + 1, top + s);
		};
		const torus = (g, cx, cy, cz, R, r, axis, C, SU = 20, SV = 8) => {
			const base = g.p.length / 3;
			for (let u = 0; u <= SU; u++) for (let v = 0; v <= SV; v++) {
				const a = u / SU * Math.PI * 2, b = v / SV * Math.PI * 2;
				const ring = R + r * Math.cos(b);
				let P = [ring * Math.cos(a), r * Math.sin(b), ring * Math.sin(a)], N = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
				if (axis === "x") { P = [P[1], P[0], P[2]]; N = [N[1], N[0], N[2]]; }
				vtx(g, [cx + P[0], cy + P[1], cz + P[2]], N, [u / SU * 4, v / SV], C);
			}
			for (let u = 0; u < SU; u++) for (let v = 0; v < SV; v++) {
				const a = base + u * (SV + 1) + v, b = a + SV + 1;
				g.i.push(a, b, a + 1, a + 1, b, b + 1);
			}
		};

		// --- deck: boards across the walkway, each a bit different (twist, height, shade, wear); a few patched or missing ---
		let z = Z0;
		while (z < Z1) {
			const w = 0.18 + rnd() * 0.1, gap = 0.008 + rnd() * 0.012;
			if (z + w > Z1) break;
			const missing = rnd() < 0.025 && z > Z0 + 2;
			if (!missing) {
				const shade = 0.82 + rnd() * 0.3, warm = rnd() < 0.15 ? 1.08 : 1;
				const tint = [shade * warm, shade, shade / warm];
				const short = rnd() < 0.08; // a broken, shorter board
				const L = short ? 2.2 + rnd() * 1.6 : X1 - X0 + 0.1 + (rnd() - 0.5) * 0.2;
				const cx = short ? (rnd() < 0.5 ? X0 + L / 2 : X1 - L / 2) : (X0 + X1) / 2 + (rnd() - 0.5) * 0.1;
				box(wood, cx, TOP - 0.03 + (rnd() - 0.5) * 0.025, z + w / 2, L, 0.06, w, tint,
					{ yaw: (rnd() - 0.5) * 0.012, roll: (rnd() - 0.5) * 0.03, pitch: (rnd() - 0.5) * 0.008, snow: true });
			}
			z += w + gap;
		}
		// plywood patches nailed over bad spots
		for (const [px, pz, pw, pd] of [[-81.2, -4.5, 1.3, 1.1], [-83.3, 3.2, 1.1, 1.0], [-80.6, 5.6, 1.0, 0.9]])
			box(wood, px, TOP + 0.012, pz, pw, 0.018, pd, [1.12, 0.98, 0.82], { yaw: (rnd() - 0.5) * 0.15, snow: true });
		// stringers + caps under the deck, and a heavy edge timber along the sea side
		for (const sx of [X0 + 0.2, -82, X1 - 0.2]) box(wood, sx, TOP - 0.22, (Z0 + Z1) / 2, Z1 - Z0, 0.3, 0.24, [0.7, 0.7, 0.68], { yaw: Math.PI / 2 });
		box(wood, X0 - 0.12, TOP - 0.1, (Z0 + Z1) / 2, Z1 - Z0, 0.32, 0.22, [0.85, 0.85, 0.82], { yaw: Math.PI / 2, snow: true });
		// --- pilings: tall uneven ones sticking up on the sea side (like the photo), flush ones on the inside ---
		for (let pz = Z0 + 0.6; pz <= Z1 - 0.3; pz += 2.4 + rnd() * 0.4) {
			pile(X0 - 0.15, pz, -4.5, TOP + 0.25 + rnd() * 1.5, 0.16 + rnd() * 0.06, (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.25);
			pile(-82, pz + 0.4, -4.5, TOP - 0.25, 0.15, 0, 0);
			pile(X1 + 0.1, pz + 0.2, -4.5, TOP + 0.05 + rnd() * 0.35, 0.15 + rnd() * 0.04, (rnd() - 0.5) * 0.15, 0);
		}
		for (const [px, pz] of [[X0 - 0.6, -8.7], [X0 - 0.5, 4.6], [X1 + 0.6, 7.8]]) // a few loose old stumps
			pile(px, pz, -4.5, 0.4 + rnd() * 1.4, 0.13 + rnd() * 0.05, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.5);
		// cross bracing between the pilings on both long sides
		for (let bz = Z0 + 1.6; bz < Z1 - 1; bz += 4.8) for (const bx of [X0 - 0.3, X1 + 0.25]) {
			box(wood, bx, -1.0, bz, 3.4, 0.22, 0.07, [0.55, 0.58, 0.52], { yaw: Math.PI / 2, roll: 0, pitch: 0 });
			const brace = (s) => box(wood, bx, -0.4, bz, 3.6, 0.2, 0.06, [0.6, 0.62, 0.56], { yaw: Math.PI / 2, pitch: s * 0.55 });
			brace(1); brace(-1);
		}
		// --- old tires hung on the sea side as fenders ---
		for (let tz = Z0 + 2.2; tz < Z1 - 0.5; tz += 3.1 + rnd() * 0.8)
			torus(rubber, X0 - 0.42, 0.75 + rnd() * 0.3, tz, 0.36, 0.15, "x", [0.05, 0.05, 0.055]);
		// --- rope: a coil on the deck and one thrown loose ---
		// rope as a tube along a path, with a helical light/dark stripe so it reads as twisted manila
		const tube = (g, pts, r, C) => {
			const SEG = 8, base = g.p.length / 3; let along = 0;
			for (let k = 0; k < pts.length; k++) {
				const p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], o = pts[Math.max(0, k - 1)];
				let t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; const tl = Math.hypot(...t) || 1; t = t.map((v) => v / tl);
				if (k) along += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
				let a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
				let s = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const sl = Math.hypot(...s); s = s.map((v) => v / sl);
				const u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
				for (let j = 0; j <= SEG; j++) {
					const ang = j / SEG * Math.PI * 2, cs = Math.cos(ang), sn = Math.sin(ang);
					const N = [s[0] * cs + u[0] * sn, s[1] * cs + u[1] * sn, s[2] * cs + u[2] * sn];
					const tw = 0.78 + 0.22 * Math.sin(along * 70 + ang * 3);
					vtx(g, [p[0] + N[0] * r, p[1] + N[1] * r, p[2] + N[2] * r], N, [along, j / SEG], C.map((c) => c * tw));
				}
			}
			for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < SEG; j++) {
				const a = base + k * (SEG + 1) + j, b = a + SEG + 1; g.i.push(a, b, a + 1, a + 1, b, b + 1);
			}
		};
		const RR = 0.026, path = [], CX = -80.75, CZ = 2.0;
		for (let th = 0; th <= 7 * Math.PI; th += 0.09) { // flat coil, 3.5 turns
			const rad = 0.1 + 0.34 * th / (7 * Math.PI);
			path.push([CX + rad * Math.cos(th), TOP + RR + 0.004 * Math.sin(th * 5.3), CZ + rad * Math.sin(th)]);
		}
		const [ex, , ez] = path[path.length - 1], BX = -80.2, BZ = 1, bez = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
		for (let t = 0.03; t <= 1; t += 0.03) // slack tail across the boards to the bollard
			path.push([bez(ex, ex - 0.5, BX - 0.9, BX - 0.23, t), TOP + RR + 0.003 * Math.sin(t * 17), bez(ez, ez - 0.6, BZ + 0.5, BZ, t)]);
		for (let a = Math.PI; a <= Math.PI + 1.7 * Math.PI * 2; a += 0.2) { // wrapped round the bollard
			const k = (a - Math.PI) / (1.7 * Math.PI * 2);
			path.push([BX + 0.235 * Math.cos(a), TOP + 0.1 + k * 0.3, BZ - 0.235 * Math.sin(a)]);
		}
		tube(rope, path, RR, [0.6, 0.53, 0.4]);

		// --- materials ---
		const W = new pc.StandardMaterial();
		W.diffuse = new pc.Color(1, 1, 1); W.diffuseVertexColor = true; W.useMetalness = true; W.metalness = 0; W.gloss = 0.22;
		W.update(); this._mats.t_wood = W;
		const load = (url) => ArrivalSpace.loadTexture(url, { mipmaps: true, anisotropy: 8 }).then(({ texture }) => { texture.addressU = texture.addressV = pc.ADDRESS_REPEAT; return texture; });
		load(ResettlingBlockout.WOOD_DIFF).then((t) => {
			if (W !== this._mats.t_wood) return;
			// which way do the planks run in the photo texture? grain should follow each board's length
			let turn = 0;
			try {
				const img = t.getSource(), cv = document.createElement("canvas"); cv.width = cv.height = 128;
				const g = cv.getContext("2d"); g.drawImage(img, 0, 0, 128, 128);
				const d = g.getImageData(0, 0, 128, 128).data; let gx = 0, gy = 0;
				for (let y = 0; y < 127; y++) for (let x = 0; x < 127; x++) {
					const k = (y * 128 + x) * 4; gx += Math.abs(d[k] - d[k + 4]); gy += Math.abs(d[k] - d[k + 512]);
				}
				if (gy < gx) turn = 90; // grain runs up-down in the image
			} catch (e) {}
			W.diffuseMap = t; W.diffuseMapRotation = turn; W.update(); this._woodTurn = turn;
			return load(ResettlingBlockout.WOOD_NOR).then((n) => {
				if (W !== this._mats.t_wood) return;
				W.normalMap = n; W.normalMapRotation = turn; W.bumpiness = 1.2; W.update();
			});
		}).catch((err) => this.warn?.("wharf wood texture: " + err));
		const Rm = new pc.StandardMaterial();
		Rm.diffuse = new pc.Color(1, 1, 1); Rm.diffuseVertexColor = true; Rm.useMetalness = true; Rm.metalness = 0; Rm.gloss = 0.35; Rm.update();
		this._mats.t_rubber = Rm;
		const Ro = new pc.StandardMaterial();
		Ro.diffuse = new pc.Color(1, 1, 1); Ro.diffuseVertexColor = true; Ro.useMetalness = true; Ro.metalness = 0; Ro.gloss = 0.1; Ro.update();
		this._mats.t_rope = Ro;

		for (const [g, m, name] of [[wood, W, "wharfWood"], [rubber, Rm, "wharfTires"], [rope, Ro, "wharfRope"]]) {
			if (!g.i.length) continue;
			m.cull = pc.CULLFACE_NONE; m.update();
			const mesh = new pc.Mesh(dev);
			mesh.setPositions(new Float32Array(g.p)); mesh.setNormals(new Float32Array(g.n)); mesh.setUvs(0, new Float32Array(g.uv));
			mesh.setColors32(new Uint8Array(g.c)); mesh.setIndices(g.i);
			mesh.update(pc.PRIMITIVE_TRIANGLES);
			(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
			const e = new pc.Entity(name); root.addChild(e);
			const mi = new pc.MeshInstance(mesh, m, e); mi.castShadow = true; mi.receiveShadow = true;
			e.addComponent("render", { meshInstances: [mi] });
		}
		// walkable deck (invisible collider, top at deck height)
		const col = new pc.Entity("wharfCollider"); root.addChild(col);
		col.setLocalPosition((X0 + X1) / 2, TOP - 2.2, (Z0 + Z1) / 2);
		col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3((X1 - X0) / 2, 2.2, (Z1 - Z0) / 2) });
		col.addComponent("rigidbody", { type: "static" });
	}
	// ---------- the fish plant: long gabled shed, faded corrugated cladding, rust + grime streaks, patched, gaps, big blue doors ----------
	_buildFishPlant() {
		const dev = this.app.graphicsDevice, root = this._root;
		let sd = 7177; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const cl = (v) => Math.min(1, Math.max(0, v));
		const X0 = -84, X1 = -72, Z0 = -43, Z1 = -21, gy = this._H(-78, -32), PL = 1.2, E = 7.5, RG = 10.3, W = X1 - X0, D = Z1 - Z0;
		const grp = () => ({ p: [], n: [], uv: [], c: [], i: [] });
		const clad = grp(), conc = grp(), dark = grp(), steel = grp();
		const vtx = (g, P, N, U, C) => { g.p.push(...P); g.n.push(...N); g.uv.push(...U); g.c.push(...C.map((k) => Math.round(255 * cl(k))), 255); return g.p.length / 3 - 1; };
		const quad = (g, Ps, N, Us, Cs) => {
			const ids = Ps.map((P, k) => vtx(g, P, N, Us[k], Array.isArray(Cs[0]) ? Cs[k] : Cs));
			g.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
		};
		const grime = (c, v) => c.map((k) => k * (0.62 + 0.38 * cl((v - PL) / 2.6)) * (1 - 0.2 * cl((v - (E - 0.9)) / 0.9)));
		const walls = [
			{ o: [X0, gy, Z1], r: [1, 0, 0], n: [0, 0, 1], len: W, gable: true, front: true },
			{ o: [X1, gy, Z0], r: [-1, 0, 0], n: [0, 0, -1], len: W, gable: true },
			{ o: [X1, gy, Z1], r: [0, 0, -1], n: [1, 0, 0], len: D },
			{ o: [X0, gy, Z0], r: [0, 0, 1], n: [-1, 0, 0], len: D },
		];
		const top = (w, u) => w.gable ? E + (RG - E) * (1 - Math.abs(u - w.len / 2) / (w.len / 2)) : E;
		const at = (w, u, v, off) => [w.o[0] + w.r[0] * u + w.n[0] * off, w.o[1] + v, w.o[2] + w.r[2] * u + w.n[2] * off];
		const DU0 = W / 2 - 3.2, DU1 = W / 2 + 3.2, DH = 5.4; // door opening on the front gable
		const ROWS = [[PL, 3.3], [3.3, 5.4], [5.4, E], [E, 8.9], [8.9, RG]];
		const WHITE = [0.8, 0.8, 0.76], RUST = [0.56, 0.36, 0.25], SAGE = [0.55, 0.6, 0.54];
		let wo = 0;
		for (const w of walls) {
			wo += 1.7;
			const inDoor = (u0, u1) => w.front && u1 > DU0 + 0.01 && u0 < DU1 - 0.01;
			// dark inside, seen through the gaps
			const L = -0.35;
			quad(dark, [at(w, 0, PL, L), at(w, w.len, PL, L), at(w, w.len, E, L), at(w, 0, E, L)], w.n, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.02, 0.02, 0.02]);
			if (w.gable) quad(dark, [at(w, 0, E, L), at(w, w.len, E, L), at(w, w.len / 2, RG, L), at(w, w.len / 2, RG, L)], w.n, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.02, 0.02, 0.02]);
			if (w.front) quad(dark, [at(w, DU0, 0, -0.3), at(w, DU1, 0, -0.3), at(w, DU1, DH, -0.3), at(w, DU0, DH, -0.3)], w.n, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.02, 0.02, 0.02]);
			// rusty girts + columns just behind the skin
			for (const gv of [3.3, 5.4]) quad(steel, [at(w, 0, gv - 0.08, -0.1), at(w, w.len, gv - 0.08, -0.1), at(w, w.len, gv + 0.08, -0.1), at(w, 0, gv + 0.08, -0.1)], w.n,
				[[0, 0], [w.len / 3, 0], [w.len / 3, 0.05], [0, 0.05]], [0.38, 0.24, 0.16]);
			for (let cu = 0; cu <= w.len; cu += w.len / Math.round(w.len / 5)) quad(steel, [at(w, cu - 0.12, PL, -0.12), at(w, cu + 0.12, PL, -0.12), at(w, cu + 0.12, top(w, cu), -0.12), at(w, cu - 0.12, top(w, cu), -0.12)], w.n,
				[[0, 0], [0.08, 0], [0.08, 2], [0, 2]], [0.3, 0.2, 0.14]);
			// cladding panels, 1 m wide, in rows: faded, streaked, a few replaced, bent or gone
			for (let u = 0; u < w.len - 0.01; u += 1) {
				const u1 = Math.min(w.len, u + 1);
				ROWS.forEach(([v0, v1], ri) => {
					const tA = Math.max(v0, Math.min(v1, top(w, u))), tB = Math.max(v0, Math.min(v1, top(w, u1)));
					if (Math.max(tA, tB) <= v0 + 0.01) return;
					if (inDoor(u, u1) && v1 <= DH + 0.01) return;
					const pm = [0.04, 0.07, 0.12, 0.05, 0.03][ri] * (w.gable ? 0.6 : 1);
					// keep the sheets flat and present behind the door and the NO LOITERING sign
					const protect = (w.front && u < 2.4 && ri < 2) || (w === walls[2] && u >= 0.5 && u < 4 && ri < 2) || (w.front && ri === 2 && u1 > W / 2 - 4 && u < W / 2 + 4); // ...and behind the COD PLANT letters
					const r1 = rnd(), r2 = rnd(), r3 = rnd();
					if (!protect && r1 < pm) return; // missing sheet
					const bend = !protect && r2 < 0.07 ? 0.15 + r3 * 0.4 : 0, off = rnd() * 0.025;
					const pick = rnd();
					let base = pick < 0.07 ? RUST : pick < 0.13 ? SAGE : WHITE.map((k) => k * (0.9 + 0.14 * rnd()));
					const vs = [v0, v0, tB, tA];
					const Ps = [at(w, u, v0, off + bend), at(w, u1, v0, off + bend), at(w, u1, tB, off), at(w, u, tA, off)];
					const Us = [[(u + wo) / 3, v0 / 7], [(u1 + wo) / 3, v0 / 7], [(u1 + wo) / 3, tB / 7], [(u + wo) / 3, tA / 7]];
					quad(clad, Ps, w.n, Us, vs.map((v) => grime(base, v)));
				});
			}
			// concrete base, with a gap for the door
			const segs = w.front ? [[0, DU0], [DU1, w.len]] : [[0, w.len]];
			for (const [s0, s1] of segs) {
				const C = (v) => v < 0.35 ? [0.27, 0.3, 0.22] : [0.6, 0.58, 0.54].map((k) => k * (0.75 + 0.25 * cl(v / PL)));
				quad(conc, [at(w, s0 - 0.15, -1, 0.15), at(w, s1 + 0.15, -1, 0.15), at(w, s1 + 0.15, PL, 0.15), at(w, s0 - 0.15, PL, 0.15)], w.n,
					[[s0 / 2, 0], [s1 / 2, 0], [s1 / 2, 1.1], [s0 / 2, 1.1]], [C(-1), C(-1), C(PL), C(PL)]);
				quad(conc, [at(w, s0 - 0.15, PL, 0.15), at(w, s1 + 0.15, PL, 0.15), at(w, s1 + 0.15, PL, -0.05), at(w, s0 - 0.15, PL, -0.05)], [0, 1, 0],
					[[s0 / 2, 0], [s1 / 2, 0], [s1 / 2, 0.1], [s0 / 2, 0.1]], [0.66, 0.64, 0.6]);
			}
			if (w.front) {
				// big blue sliding doors: left one shut, right one slid open a crack
				const BLUE = [0.4, 0.53, 0.7];
				for (const [d0, d1, off] of [[DU0, DU0 + 3.2, 0.12], [DU0 + 4.1, DU0 + 7.3, 0.2]]) {
					for (let k = 0; k < 3; k++) {
						const a = d0 + (d1 - d0) * k / 3, b = d0 + (d1 - d0) * (k + 1) / 3, sh = 0.9 + 0.15 * rnd();
						quad(clad, [at(w, a, 0.05, off), at(w, b, 0.05, off), at(w, b, DH, off), at(w, a, DH, off)], w.n,
						    [[a / 3, 0], [b / 3, 0], [b / 3, DH / 7], [a / 3, DH / 7]], [0.05, 0.05, DH, DH].map((v) => BLUE.map((c) => c * sh * (0.7 + 0.3 * cl(v / 2.5)))));
					}
				}
				quad(steel, [at(w, DU0 - 0.4, DH, 0.26), at(w, DU1 + 1.4, DH, 0.26), at(w, DU1 + 1.4, DH + 0.2, 0.26), at(w, DU0 - 0.4, DH + 0.2, 0.26)], w.n,
					[[0, 0], [3, 0], [3, 0.1], [0, 0.1]], [0.4, 0.27, 0.18]);
			}
		}
		// roof: corrugated sheets down both slopes, rust patches, a couple gone, snow lying on it
		const run = W / 2 + 0.5, rise = RG - E + 0.12, sl = Math.hypot(run, rise);
		for (const side of [-1, 1]) {
			const N = [side * rise / sl, run / sl, 0];
			const eX = -78 + side * run, eY = gy + E - 0.12, rX = -78, rY = gy + RG;
			quad(dark, [[eX, eY - 0.15, Z0], [eX, eY - 0.15, Z1], [rX, rY - 0.15, Z1], [rX, rY - 0.15, Z0]], N, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.02, 0.02, 0.02]);
			for (let z = Z0 - 0.5; z < Z1 + 0.49; z += 0.9) {
				const z1 = Math.min(Z1 + 0.5, z + 0.9);
				if (rnd() < 0.05) continue;
				const base = rnd() < 0.12 ? [0.42, 0.28, 0.2] : [0.3, 0.31, 0.32].map((k) => k * (0.9 + 0.2 * rnd()));
				const lift = rnd() * 0.02;
				const pts = [[eX, eY + lift, z], [eX, eY + lift, z1], [rX, rY + lift, z1], [rX, rY + lift, z]];
				const cols = pts.map(([x, y, zz]) => { const s = cl((this._fbm(x * 0.35 + 9, zz * 0.35) - 0.32) / 0.22) * 0.92; return base.map((k) => k + (1 - k) * s); });
				quad(clad, pts, N, [[z / 3, 0], [z1 / 3, 0], [z1 / 3, sl / 7], [z / 3, sl / 7]], cols);
			}
		}
		quad(steel, [[-78.3, gy + RG + 0.02, Z0 - 0.5], [-78.3, gy + RG + 0.02, Z1 + 0.5], [-77.7, gy + RG + 0.02, Z1 + 0.5], [-77.7, gy + RG + 0.02, Z0 - 0.5]], [0, 1, 0],
			[[0, 0], [7, 0], [7, 0.2], [0, 0.2]], [0.36, 0.33, 0.31]);
		for (let z = Z0 + 1.5; z < Z1 - 1; z += 3.1) { // ridge vents
			this._box("#45474A", -78, gy + RG - 0.1, z, 0.5, 0.65, 0.5);
			this._box("#3A3B3D", -78, gy + RG + 0.55, z, 0.8, 0.07, 0.8);
		}

		// textures: corrugation relief + weathering streaks (rust drips, grime runs, paint loss)
		const corr = this._canvasTex("corrN", 128, 8, (g, w, h) => {
			const img = g.createImageData(w, h);
			for (let x = 0; x < w; x++) {
				const nx = -0.65 * Math.cos(2 * Math.PI * 16 * x / w), l = Math.hypot(nx, 1);
				for (let y = 0; y < h; y++) { const k = (y * w + x) * 4; img.data[k] = (nx / l * 0.5 + 0.5) * 255; img.data[k + 1] = 128; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255; }
			}
			g.putImageData(img, 0, 0);
		});
		const streaks = this._canvasTex("streaks", 512, 512, (g, w, h) => {
			g.fillStyle = "#ECEAE4"; g.fillRect(0, 0, w, h);
			let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			const run = (x, y, len, wd, col, a) => {
				for (const ox of [-w, 0, w]) {
					const gr = g.createLinearGradient(0, y, 0, y + len);
					gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
					g.fillStyle = gr; g.fillRect(x + ox, y, wd, len);
				}
			};
			for (let i = 0; i < 260; i++) { g.globalAlpha = 0.05 + r() * 0.08; g.fillStyle = r() < 0.5 ? "#9A968C" : "#C8C2B4"; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 40, 4 + r() * 22, r() * 3, 0, 7); g.fill(); }
			g.globalAlpha = 1;
			for (let i = 0; i < 90; i++) run(r() * w, r() * h * 0.7, 40 + r() * 300, 1 + r() * 7, "126,62,30", 0.25 + r() * 0.45); // rust drips
			for (let i = 0; i < 70; i++) run(r() * w, r() * h * 0.4, 80 + r() * 400, 2 + r() * 14, "45,44,40", 0.12 + r() * 0.25); // grime runs
			for (let i = 0; i < 40; i++) { g.globalAlpha = 0.35 + r() * 0.3; g.fillStyle = r() < 0.6 ? "#8E6A4E" : "#9A9183"; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 10, 2 + r() * 6, r() * 3, 0, 7); g.fill(); }
			g.globalAlpha = 1;
		});
		const mk = (gloss, opts = {}) => {
			const m = new pc.StandardMaterial();
			m.diffuse = new pc.Color(...(opts.col || [1, 1, 1])); m.diffuseVertexColor = !opts.col;
			m.useMetalness = true; m.metalness = 0; m.gloss = gloss; m.cull = pc.CULLFACE_NONE;
			if (opts.map) { m.diffuseMap = opts.map; }
			if (opts.nor) { m.normalMap = opts.nor; m.normalMapTiling = new pc.Vec2(1.5, 1); m.bumpiness = 0.4; } // gentle ribs, not harsh black stripes
			m.update(); return m;
		};
		const mClad = mk(0.36, { map: streaks, nor: corr }), mConc = mk(0.2), mDark = mk(0.1, { col: [0.015, 0.015, 0.017] }), mSteel = mk(0.3);
		try { mConc.diffuseMap = this._paintTex(); mConc.diffuseMapTiling = new pc.Vec2(1, 1); mConc.update(); } catch (e) {}
		Object.assign(this._mats, { t_fpClad: mClad, t_fpConc: mConc, t_fpDark: mDark, t_fpSteel: mSteel });
		for (const [g, m, name] of [[clad, mClad, "plantClad"], [conc, mConc, "plantBase"], [dark, mDark, "plantInside"], [steel, mSteel, "plantSteel"]]) {
			if (!g.i.length) continue;
			const mesh = new pc.Mesh(dev);
			mesh.setPositions(new Float32Array(g.p)); mesh.setNormals(new Float32Array(g.n)); mesh.setUvs(0, new Float32Array(g.uv));
			mesh.setColors32(new Uint8Array(g.c)); mesh.setIndices(g.i); mesh.update(pc.PRIMITIVE_TRIANGLES);
			(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
			const e = new pc.Entity(name); root.addChild(e);
			const mi = new pc.MeshInstance(mesh, m, e); mi.castShadow = name !== "plantInside"; mi.receiveShadow = true;
			e.addComponent("render", { meshInstances: [mi] });
		}
		const col = new pc.Entity("plantCollider"); root.addChild(col);
		col.setLocalPosition(-78, gy + 4, -32);
		col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(W / 2 + 0.15, 5, D / 2 + 0.15) });
		try { this._plantDetails(at, walls[0], walls[2], gy, W); } catch (err) { this.warn?.("plant details: " + err); }
		col.addComponent("rigidbody", { type: "static" });
	}
	_buildBoats() {
		const g = { p: [], n: [], uv: [], c: [], i: [] }, gw = { p: [], n: [], uv: [], c: [], i: [] }, D = Math.PI / 180;
		const boats = [
			// newer aluminium skiff, red stripe, three seats (pulled up by the wharf)
			[{ L: 4.3, B: 1.55, H: 0.55, tf: 0.82, bf: 0.78, hull: [0.72, 0.74, 0.76], stripe: { col: [0.5, 0.13, 0.12], a: 0.3, b: 0.78 },
			   inner: [0.46, 0.48, 0.5], seat: [0.55, 0.57, 0.6], trim: [0.7, 0.72, 0.73], seats: [0.22, 0.52, 0.8] }, { x: -62, z: -9, yaw: 20 * D, roll: 4 * D }],
			// cream fibreglass dory, black rail
			[{ L: 5.3, B: 1.6, H: 0.72, tf: 0.28, bf: 0.42, hull: [0.86, 0.83, 0.74], stripe: { col: [0.08, 0.08, 0.09], a: 0.9, b: 1.01 },
			   inner: [0.6, 0.57, 0.5], seat: [0.5, 0.42, 0.32], trim: [0.08, 0.08, 0.09], seats: [0.3, 0.62] }, { x: -56, z: -7, yaw: -10 * D, roll: 9 * D }],
			// old wooden punt turned over for the winter, faded red with the white showing through
			[{ L: 4.0, B: 1.4, H: 0.5, tf: 0.7, bf: 0.8, hull: [0.58, 0.23, 0.19], peel: { col: [0.84, 0.82, 0.77], amt: 0.35 },
			   inner: [0.52, 0.48, 0.43], trim: [0.84, 0.82, 0.77], ribs: true, seats: [0.5] }, { x: -50, z: -8, yaw: 35 * D, flip: true }],
			// old white wooden boat, red under the peeling paint, a plank or two gone
			[{ L: 4.6, B: 1.5, H: 0.6, tf: 0.6, bf: 0.6, hull: [0.86, 0.85, 0.8], peel: { col: [0.6, 0.26, 0.22], amt: 0.4 },
			   inner: [0.42, 0.34, 0.28], rib: [0.36, 0.29, 0.23], seat: [0.45, 0.37, 0.3], trim: [0.86, 0.85, 0.8], ribs: true, broken: 0.05, seats: [0.35, 0.65] }, { x: -15.5, z: 5.0, yaw: 100 * D, roll: 6 * D }],
		];
		for (const [S, Pl] of boats) {
			// sit on the slope: tilt to the ground under bow/stern and both sides, then settle a little into the snow
			const sy = Math.sin(Pl.yaw), cy = Math.cos(Pl.yaw), hl = S.L * 0.45, hw = S.B * 0.45;
			const hB = this._H(Pl.x + sy * hl, Pl.z + cy * hl), hS = this._H(Pl.x - sy * hl, Pl.z - cy * hl);
			const hR = this._H(Pl.x + cy * hw, Pl.z - sy * hw), hL = this._H(Pl.x - cy * hw, Pl.z + sy * hw);
			Pl.pitch = (Pl.pitch || 0) - Math.atan2(hB - hS, 2 * hl);
			Pl.roll = (Pl.roll || 0) + Math.atan2(hR - hL, 2 * hw);
			// lift until no bump of ground pokes up through the floor (sample the whole footprint), keel just in the snow
			const base = (hB + hS) / 2, slZ = (hB - hS) / (2 * hl), slX = (hR - hL) / (2 * hw);
			let res = -1e9;
			for (const a of [-0.45, -0.22, 0, 0.22, 0.45]) for (const b of [-0.3, 0, 0.3]) {
				const lz = a * S.L, lx = b * S.B, wx = Pl.x + sy * lz + cy * lx, wz = Pl.z + cy * lz - sy * lx;
				res = Math.max(res, this._H(wx, wz) - (base + slZ * lz + slX * lx));
			}
			Pl.y = base + res - 0.03;
			this._boatGeom(g, { ...S, only: "outer" }, Pl);
			// inside: bare wood planking, seats and ribs (wood texture), darker with age
			this._boatGeom(gw, { ...S, only: "inner", inner: [0.82, 0.68, 0.52], seat: [0.88, 0.74, 0.58], rib: [0.62, 0.5, 0.38], ribs: true }, Pl);
			const col = new pc.Entity("boatCollider"); this._root.addChild(col);
			col.setLocalPosition(Pl.x, Pl.y + 0.35, Pl.z); col.setLocalEulerAngles(0, Pl.yaw / D, 0);
			col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(S.B / 2, 0.35, S.L / 2) });
			col.addComponent("rigidbody", { type: "static" });
		}
		this._finishGroup(g, this._boatMat(), "boats");
		this._finishGroup(gw, this._mats.t_wood || this._boatMat(), "boatInsides");
	}
	// what tells an outsider what this was: faded COD PLANT letters (L fallen off, T hanging), a boarded-up door, KEEP OUT, NO LOITERING
	_plantDetails(at, front, side, gy, W) {
		const TEXT = "COD PLANT", N = TEXT.length;
		const atlas = this._canvasTex("codLetters", 1024, 256, (g, w, h) => {
			g.clearRect(0, 0, w, h);
			const sw = w / N;
			g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 118px Arial, Helvetica, sans-serif";
			for (let i = 0; i < N; i++) {
				const ch = TEXT[i]; if (ch === " ") continue;
				const cx = (i + 0.5) * sw;
				g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
				g.fillStyle = "#6A140E"; g.fillText(ch, cx, h * 0.25); // deep oxblood red, darkened by years of weather
				// ghost of each letter (only the fallen one uses it): clean paint inside a grime outline + bolt holes
				g.strokeStyle = "rgba(55,45,35,0.45)"; g.lineWidth = 7; g.strokeText(ch, cx, h * 0.75);
				g.fillStyle = "rgba(255,255,250,0.55)"; g.fillText(ch, cx, h * 0.75);
				g.fillStyle = "rgba(30,25,20,0.9)";
				for (const dy of [-34, 34]) { g.beginPath(); g.arc(cx, h * 0.75 + dy, 3.5, 0, 7); g.fill(); }
			}
			// weather the letters: faded, chipped, rust-stained
			let s = 61; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.globalCompositeOperation = "source-atop";
			g.globalAlpha = 0.07; g.fillStyle = "#5A4038"; g.fillRect(0, 0, w, h / 2); // dull, grimy fade (not pale)
			for (let i = 0; i < 70; i++) { g.globalAlpha = 0.2 + r() * 0.3; g.fillStyle = "#5A3A22"; g.fillRect(r() * w, r() * h / 2, 1 + r() * 3, 8 + r() * 40); }
			g.globalCompositeOperation = "destination-out";
			for (let i = 0; i < 900; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(r() * w, r() * h / 2, 0.6 + r() * 2.2, 0, 7); g.fill(); }
			g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
		});
		const lm = new pc.StandardMaterial();
		lm.diffuse = new pc.Color(1, 1, 1); lm.diffuseMap = atlas; lm.opacityMap = atlas; lm.opacityMapChannel = "a"; lm.alphaTest = 0.35;
		lm.useMetalness = true; lm.metalness = 0; lm.gloss = 0.3; lm.cull = pc.CULLFACE_NONE; lm.update();
		this._mats.t_letters = lm;
		const LW = 0.6, LH = 0.85, PITCH = 0.74, U0 = W / 2 - (N * PITCH) / 2 + 0.07, V0 = 6.4; // between the door header and the eave
		const slot = (i, row) => { const a = i / N, b = (i + 1) / N, t = row * 0.5, bt = t + 0.5; return [[a, t], [b, t], [b, bt], [a, bt]]; };
		for (let i = 0; i < N; i++) {
			if (TEXT[i] === " ") continue;
			const u0 = U0 + i * PITCH, u1 = u0 + LW;
			if (TEXT[i] === "L") {
				// gone: only its ghost stays on the band...
				this._quadMesh([at(front, u0, V0 + LH, 0.085), at(front, u1, V0 + LH, 0.085), at(front, u1, V0, 0.085), at(front, u0, V0, 0.085)], lm, "letterGhost", slot(i, 1));
				// ...and the letter itself lies in the snow below, face up
				const fx = front.o[0] + u0 + 0.9, fz = front.o[2] + 1.6, fy = this._H(fx, fz) + 0.03, a = 0.45;
				const c = Math.cos(a), s = Math.sin(a), pt = (du, dz) => [fx + du * c - dz * s, fy, fz + du * s + dz * c];
				this._quadMesh([pt(-LW / 2, -LH / 2), pt(LW / 2, -LH / 2), pt(LW / 2, LH / 2), pt(-LW / 2, LH / 2)], lm, "letterFallen", slot(i, 0));
				continue;
			}
			let corners = [[u0, V0 + LH], [u1, V0 + LH], [u1, V0], [u0, V0]];
			if (i === N - 1) { // last letter hangs off one bolt
				const th = -0.42, [pu, pv] = corners[0];
				corners = corners.map(([u, v]) => { const du = u - pu, dv = v - pv; return [pu + du * Math.cos(th) - dv * Math.sin(th), pv + du * Math.sin(th) + dv * Math.cos(th)]; });
			}
			const off = 0.1 + (i % 3) * 0.004;
			this._quadMesh(corners.map(([u, v]) => at(front, u, v, off)), lm, "letter", slot(i, 0));
		}

		// signs
		const sign = (key, w, h, paint) => {
			const t = this._canvasTex(key, w, h, paint), m = new pc.StandardMaterial();
			m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = t; m.useMetalness = true; m.metalness = 0; m.gloss = 0.3; m.cull = pc.CULLFACE_NONE; m.update();
			this._mats["t_" + key] = m; return m;
		};
		const age = (g, w, h, seed) => { // fade, rust runs from the bolts, chips
			let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.globalAlpha = 0.28; g.fillStyle = "#BFB6A4"; g.fillRect(0, 0, w, h);
			for (const [bx, by] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) {
				g.globalAlpha = 1; g.fillStyle = "#2A221C"; g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill();
				const gr = g.createLinearGradient(0, by, 0, by + h * 0.6); gr.addColorStop(0, "rgba(120,60,28,0.55)"); gr.addColorStop(1, "rgba(120,60,28,0)");
				g.fillStyle = gr; g.fillRect(bx - 2, by, 4 + r() * 3, h * 0.6);
			}
			for (let i = 0; i < 220; i++) { g.globalAlpha = 0.15 + r() * 0.3; g.fillStyle = r() < 0.7 ? "#A39A8A" : "#7A5238"; g.beginPath(); g.arc(r() * w, r() * h, 0.4 + r() * 1.1, 0, 7); g.fill(); } // fine speckle, no blobs
			g.globalAlpha = 1;
		};
		const keep = sign("signKeepOut", 256, 128, (g, w, h) => {
			g.fillStyle = "#ECE8DD"; g.fillRect(0, 0, w, h);
			g.strokeStyle = "#A8261E"; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
			g.fillStyle = "#A8261E"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 50px Arial, Helvetica, sans-serif";
			g.fillText("KEEP OUT", w / 2, h / 2 + 2);
			age(g, w, h, 11);
		});
		// hand-painted on an old board: black brush letters over chalky white paint that's worn back to bare wood
		const loiter = sign("signNoLoitering", 1024, 512, (g, w, h) => {
			let s = 4141; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#A88B63"; g.fillRect(0, 0, w, h); // bare wood
			for (let i = 0; i < 90; i++) { g.globalAlpha = 0.15 + r() * 0.2; g.fillStyle = r() < 0.5 ? "#7E6545" : "#C2A57B"; g.fillRect(0, r() * h, w, 1 + r() * 3); } // grain
			g.globalAlpha = 1; g.fillStyle = "#E7E3D8"; g.fillRect(18, 14, w - 36, h - 28); // white paint
			g.globalCompositeOperation = "destination-out"; // paint worn through (wood shows)
			g.globalCompositeOperation = "source-over";
			for (let i = 0; i < 70; i++) { g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = r() < 0.7 ? "#B49770" : "#9D8A72"; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 45, 3 + r() * 14, 0, 0, 7); g.fill(); }
			for (let i = 0; i < 120; i++) { g.globalAlpha = 0.08 + r() * 0.12; g.fillStyle = r() < 0.5 ? "#8FA0B0" : "#D9D2B0"; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 60, 4 + r() * 16, 0, 0, 7); g.fill(); }
			for (let i = 0; i < 60; i++) { g.globalAlpha = 0.18; g.fillStyle = "#6E5A40"; g.fillRect(r() * w, r() * h, 20 + r() * 160, 1); } // grain through the paint
			g.globalAlpha = 1;
			// brush lettering: three lines, each letter a little off
			g.fillStyle = "#151412"; g.textAlign = "center"; g.textBaseline = "middle";
			const paint = (txt, y, size, spread) => {
				g.font = `bold ${size}px "Arial Narrow", Impact, "Franklin Gothic Medium", Arial, sans-serif`;
				const widths = [...txt].map((c) => g.measureText(c).width + spread), tot = widths.reduce((a, b) => a + b, 0);
				let x = w / 2 - tot / 2;
				[...txt].forEach((c, i) => {
					g.save(); g.translate(x + widths[i] / 2, y + (r() - 0.5) * 6); g.rotate((r() - 0.5) * 0.05); g.fillText(c, 0, 0); g.restore();
					x += widths[i];
				});
			};
			paint("NO", 115, 150, 14); paint("LOITERING", 260, 128, 10); paint("AROUND.", 400, 128, 14);
			// painted corner brackets
			g.lineWidth = 16; g.strokeStyle = "#151412"; g.lineCap = "square";
			for (const [cx, cy, sx, sy] of [[48, 44, 1, 1], [w - 48, 44, -1, 1], [48, h - 44, 1, -1], [w - 48, h - 44, -1, -1]]) {
				g.beginPath(); g.moveTo(cx, cy + sy * 60); g.lineTo(cx, cy); g.lineTo(cx + sx * 60, cy); g.stroke();
			}
			// dry-brush gaps + chips in the letters, nail holes, dirty edges
			g.globalCompositeOperation = "source-atop";
			for (let i = 0; i < 1600; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.fillStyle = r() < 0.6 ? "#E7E3D8" : "#B49770"; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
			g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
			g.fillStyle = "#1A140E"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + r() * (w - 60), 25 + r() * (h - 50), 3 + r() * 2, 0, 7); g.fill(); }
			const edge = g.createLinearGradient(0, 0, 0, h); edge.addColorStop(0, "rgba(60,45,30,0.35)"); edge.addColorStop(0.12, "rgba(0,0,0,0)"); edge.addColorStop(0.88, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(60,45,30,0.4)");
			g.fillStyle = edge; g.fillRect(0, 0, w, h);
		});
		// people-size steel door left of the big doors: shut, boarded across, KEEP OUT on it
		const steel = sign("doorSteel", 256, 512, (g, w, h) => {
			g.fillStyle = "#6F7A72"; g.fillRect(0, 0, w, h);
			g.strokeStyle = "rgba(30,30,30,0.35)"; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h * 0.45); g.strokeRect(6, h * 0.52, w - 12, h * 0.42);
			g.fillStyle = "#2B2B2B"; g.fillRect(w - 14, h * 0.5, 6, 10);
			age(g, w, h, 37);
		});
		const D0 = 0.6, D1 = 1.6, DT = 2.15;
		this._quadMesh([at(front, D0 - 0.08, DT + 0.08, 0.19), at(front, D1 + 0.08, DT + 0.08, 0.19), at(front, D1 + 0.08, 0, 0.19), at(front, D0 - 0.08, 0, 0.19)],
			steel, "doorFrame", [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]]);
		this._quadMesh([at(front, D0, DT, 0.21), at(front, D1, DT, 0.21), at(front, D1, 0, 0.21), at(front, D0, 0, 0.21)], steel, "door");
		this._quadMesh([at(front, D0 + 0.17, 1.82, 0.235), at(front, D1 - 0.17, 1.82, 0.235), at(front, D1 - 0.17, 1.47, 0.235), at(front, D0 + 0.17, 1.47, 0.235)], keep, "signKeepOut");
		// two planks nailed across in an X
		const wood = this._mats.t_wood || steel, cu = (D0 + D1) / 2, cv = 1.0, PL2 = 1.45, PW = 0.15;
		for (const [ang, off] of [[0.75, 0.25], [-0.75, 0.27]]) {
			const c = Math.cos(ang), s = Math.sin(ang), p = (du, dv) => at(front, cu + du * c - dv * s, cv + du * s + dv * c, off);
			this._quadMesh([p(-PL2 / 2, PW / 2), p(PL2 / 2, PW / 2), p(PL2 / 2, -PW / 2), p(-PL2 / 2, -PW / 2)], wood, "doorPlank", [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]);
		}
		// NO LOITERING board nailed to the shut blue door, front and centre at eye height, a little crooked
		const su = 4.4, sv = 1.7, tilt = -0.045, SW = 1.4, SH = 0.7;
		const sp = (du, dv, off) => at(front, su + du * Math.cos(tilt) - dv * Math.sin(tilt), sv + du * Math.sin(tilt) + dv * Math.cos(tilt), off);
		this._quadMesh([sp(-SW / 2, SH / 2, 0.205), sp(SW / 2, SH / 2, 0.205), sp(SW / 2, -SH / 2, 0.205), sp(-SW / 2, -SH / 2, 0.205)], loiter, "signNoLoitering");
		const board = new pc.Entity("signBoard"); this._root.addChild(board); // the plank's thickness behind it
		board.addComponent("render", { type: "box", material: this._plainWood() });
		const bc = at(front, su, sv, 0.185); board.setLocalPosition(...bc); board.setLocalEulerAngles(0, 0, tilt * 57.3); board.setLocalScale(SW + 0.02, SH + 0.02, 0.035);
	}
	// where the brown shed was: a snowed-over pile of old lumber and two pallets
	_buildLumberPile(cx, cz) {
		const g = { p: [], n: [], uv: [], c: [], i: [], snow: [] }, gy = this._H(cx, cz);
		let sd = 4711; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const box = (x, y, z, L, H, Wd, yaw, tilt, C) => {
			const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), uo = rnd();
			const T = (lx, ly, lz) => { const ty = ly * ct - lx * st, tx = lx * ct + ly * st; return [x + tx * cy + lz * sy, y + ty, z - tx * sy + lz * cy]; };
			const F = [[[0, 1, 0], (a, b) => [a * L / 2, H / 2, b * Wd / 2]], [[0, -1, 0], (a, b) => [a * L / 2, -H / 2, b * Wd / 2]],
					   [[0, 0, 1], (a, b) => [a * L / 2, b * H / 2, Wd / 2]], [[0, 0, -1], (a, b) => [a * L / 2, b * H / 2, -Wd / 2]],
					   [[1, 0, 0], (a, b) => [L / 2, b * H / 2, a * Wd / 2]], [[-1, 0, 0], (a, b) => [-L / 2, b * H / 2, a * Wd / 2]]];
			for (const [, f] of F) {
				const ids = [];
				for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
					const P = T(...f(a, b));
					g.p.push(...P); g.n.push(0, 0, 0); g.uv.push((a * L / 2) / 1.5 + uo, (b * Math.max(H, Wd) / 2) / 1.5 + uo);
					g.c.push(...C.map((k) => Math.round(255 * Math.min(1, k))), 255); g.snow.push(1);
					ids.push(g.p.length / 3 - 1);
				}
				// winding: outward from the box centre
				const A = g.p.slice(ids[0] * 3, ids[0] * 3 + 3), B = g.p.slice(ids[1] * 3, ids[1] * 3 + 3), Cc = g.p.slice(ids[2] * 3, ids[2] * 3 + 3);
				const n = [(B[1] - A[1]) * (Cc[2] - A[2]) - (B[2] - A[2]) * (Cc[1] - A[1]), (B[2] - A[2]) * (Cc[0] - A[0]) - (B[0] - A[0]) * (Cc[2] - A[2]), (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0])];
				const m = [(A[0] + Cc[0]) / 2 - x, (A[1] + Cc[1]) / 2 - y, (A[2] + Cc[2]) / 2 - z];
				if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) g.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
				else g.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
			}
		};
		const shade = () => { const k = 0.7 + rnd() * 0.35; return [k, k, k * 0.96]; };
		// stacked boards on bearers, getting messier toward the top
		for (const bz of [-1.0, 0, 1.0]) box(cx, gy + 0.06, cz + bz, 3.6, 0.1, 0.1, 0, 0, [0.5, 0.48, 0.44]);
		for (let layer = 0; layer < 5; layer++) {
			const y = gy + 0.14 + layer * 0.065, n = 9 - layer;
			for (let k = 0; k < n; k++) {
				if (layer > 2 && rnd() < 0.3) continue;
				const mess = layer * 0.05;
				box(cx + (rnd() - 0.5) * 0.3 * (1 + layer), y + (rnd() - 0.5) * 0.01, cz - 1.0 + k * 0.24 + (rnd() - 0.5) * mess,
					3.4 + rnd() * 0.8, 0.05, 0.2, Math.PI / 2 + (rnd() - 0.5) * mess * 0.6, 0, shade());
			}
		}
		// a few boards slid off and lying at angles
		for (let k = 0; k < 4; k++) box(cx + 2.2 + rnd() * 0.8, gy + 0.05 + k * 0.05, cz - 1.2 + rnd() * 2.4, 3 + rnd(), 0.05, 0.18, rnd() * 1.2, (rnd() - 0.5) * 0.15, shade());
		// two pallets, the top one cracked and askew
		const pallet = (x, y, z, yaw, broken) => {
			for (const r of [-0.5, 0, 0.5]) box(x + r * Math.cos(yaw), y + 0.05, z - r * Math.sin(yaw), 0.1, 0.1, 1.2, yaw, 0, [0.62, 0.55, 0.45]);
			for (let k = 0; k < 7; k++) {
				if (broken && (k === 2 || k === 5)) continue;
				const o = -0.54 + k * 0.18;
				box(x + o * Math.sin(yaw), y + 0.125, z + o * Math.cos(yaw), 1.2, 0.025, 0.12, yaw, broken && k === 3 ? 0.12 : 0, [0.72, 0.64, 0.52]);
			}
		};
		pallet(cx - 2.8, gy, cz + 0.6, 0.2, false);
		pallet(cx - 2.75, gy + 0.15, cz + 0.55, 0.45, true);
		this._finishGroup(g, this._mats.t_wood || this._boatMat(), "lumberPile");
		const col = new pc.Entity("lumberCollider"); this._root.addChild(col);
		col.setLocalPosition(cx, gy + 0.25, cz);
		col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(1.2, 0.25, 1.9) });
		col.addComponent("rigidbody", { type: "static" });
	}
	_torus(parent, mat, R, r, x, y, z, axis = "x", SU = 24, SV = 10) {
		const p = [], n = [], uv = [], idx = [];
		for (let u = 0; u <= SU; u++) for (let v = 0; v <= SV; v++) {
			const a = u / SU * Math.PI * 2, b = v / SV * Math.PI * 2, ring = R + r * Math.cos(b);
			let P = [ring * Math.cos(a), r * Math.sin(b), ring * Math.sin(a)], N = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
			if (axis === "x") { P = [P[1], P[0], P[2]]; N = [N[1], N[0], N[2]]; }
			p.push(x + P[0], y + P[1], z + P[2]); n.push(...N); uv.push(u / SU, v / SV);
		}
		for (let u = 0; u < SU; u++) for (let v = 0; v < SV; v++) { const a = u * (SV + 1) + v, b = a + SV + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(new Float32Array(p)); mesh.setNormals(new Float32Array(n)); mesh.setUvs(0, new Float32Array(uv)); mesh.setIndices(idx);
		mesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
		const e = new pc.Entity("torus"); parent.addChild(e);
		const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		return e;
	}
	_ferryDetails() {
		const Z = this._fz; if (!Z) return;
		const { f, wz, dy, y0, y1, C } = Z, P = (...a) => this._part(f, ...a);
		// life rings: orange with four white bands, hung on the wheelhouse sides
		const ringTex = this._canvasTex("lifering", 128, 8, (g, w, h) => {
			g.fillStyle = "#D2562A"; g.fillRect(0, 0, w, h);
			g.fillStyle = "#EDEAE2"; for (let k = 0; k < 4; k++) g.fillRect(k * w / 4 + w / 8 - 6, 0, 12, h);
		});
		const rm = new pc.StandardMaterial(); rm.diffuse = new pc.Color(1, 1, 1); rm.diffuseMap = ringTex; rm.useMetalness = true; rm.metalness = 0; rm.gloss = 0.4; rm.update();
		this._mats.t_lifering = rm;
		for (const sx of [-1, 1]) this._torus(f, rm, 0.3, 0.075, sx * 2.62, y0 + 0.6, wz - 1.4, "x");
		// portholes along the deckhouse, two of them lit
		const lit = this._wmat("#1C242C", 0.55), dark = this._wmat("#1C242C", 0);
		let k = 0;
		for (const sx of [-1, 1]) for (const z of [wz - 2.3, wz - 0.8, wz + 0.7, wz + 2.1]) {
			P(C.grey, sx * 2.83, dy + 1.5, z, 0.52, 0.07, 0.52, 0, 0, 90, { type: "cylinder" });
			P(C.glass, sx * 2.865, dy + 1.5, z, 0.4, 0.04, 0.4, 0, 0, 90, { type: "cylinder", mat: (k === 2 || k === 5) ? lit : dark });
			k++;
		}
		// navigation lights: red to port (+x), green to starboard (-x), on little brackets
		P("#3A3F44", 2.68, y0 + 1.75, wz + 1.0, 0.12, 0.3, 0.35);
		P("#3A3F44", -2.68, y0 + 1.75, wz + 1.0, 0.12, 0.3, 0.35);
		// (the ship's side running lights: small lanterns, red to port, green to starboard)
		for (const [sx, col] of [[1, "#E8392C"], [-1, "#36D86A"]]) {
			P("#22262A", sx * 2.78, y0 + 1.8, wz + 1.05, 0.14, 0.2, 0.14, 0, 0, 0, { type: "cylinder" }); // lantern body
			P(col, sx * 2.8, y0 + 1.8, wz + 1.07, 0.1, 0.11, 0.1, 0, 0, 0, { type: "cylinder", glow: 1.4 }); // lens
			P("#22262A", sx * 2.78, y0 + 1.92, wz + 1.05, 0.18, 0.03, 0.18, 0, 0, 0, { type: "cylinder" }); // cap
		}
		// deck floodlight on the front of the wheelhouse roof, actually lighting the foredeck
		P("#3A3F44", 0, y1 + 0.32, wz + 2.9, 0.4, 0.22, 0.25);
		P("#FFE2B0", 0, y1 + 0.3, wz + 3.03, 0.3, 0.14, 0.03, 0, 0, 0, { glow: 2.2 });
		const lamp = new pc.Entity("deckLight"); f.addChild(lamp);
		lamp.setLocalPosition(0, y1 + 0.2, wz + 3.4);
		lamp.addComponent("light", { type: "omni", color: new pc.Color(1, 0.8, 0.55), intensity: 1.6, range: 13, castShadows: false });
		// flags: Canada as the ensign at the stern, Newfoundland and Labrador on the mast (simplified drawings)
		const canada = this._canvasTex("flagCanada", 512, 256, (g, w, h) => {
			g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
			g.fillStyle = "#D52B1E"; g.fillRect(0, 0, w / 4, h); g.fillRect(w * 3 / 4, 0, w / 4, h);
			const L = [[0, -1], [0.12, -0.75], [0.3, -0.82], [0.24, -0.4], [0.55, -0.62], [0.5, -0.48], [0.85, -0.55], [0.72, -0.3], [0.8, -0.22], [0.45, 0.05],
					   [0.52, 0.25], [0.06, 0.2], [0.06, 0.55], [-0.06, 0.55], [-0.06, 0.2], [-0.52, 0.25], [-0.45, 0.05], [-0.8, -0.22], [-0.72, -0.3], [-0.85, -0.55],
					   [-0.5, -0.48], [-0.55, -0.62], [-0.24, -0.4], [-0.3, -0.82], [-0.12, -0.75]];
			g.beginPath(); L.forEach(([x, y], i) => { const px = w / 2 + x * 92, py = h / 2 - 8 + y * 92; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.fill();
		});
		const nl = this._canvasTex("flagNL", 512, 256, (g, w, h) => {
			g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
			const tri = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
			tri("#003F87", [[0, 0], [230, 0], [0, 118]]); tri("#003F87", [[0, h], [230, h], [0, 138]]); tri("#003F87", [[40, 128], [230, 30], [230, 226]]);
			tri("#C8102E", [[285, 128], [w, 0], [w, 118]]); tri("#C8102E", [[285, 128], [w, h], [w, 138]]);
			tri("#F2B705", [[305, 128], [w, 104], [w, 152]]);
			tri("#C8102E", [[330, 128], [w, 122], [w, 134]]);
		});
		const flagMat = (t) => { const m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = t; m.useMetalness = true; m.metalness = 0; m.gloss = 0.15;
			m.cull = pc.CULLFACE_NONE; m.twoSidedLighting = true; m.update(); return m; };
		const flag = (mat, x, yTop, zHoist, W, H, ph) => { // vertical cloth in the y–z plane, hoist at the pole, flying aft, with a soft ripple
			const NX = 16, NY = 4, p = new Float32Array((NX + 1) * (NY + 1) * 3), uv = [], idx = [];
			for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) uv.push(i / NX, j / NY);
			for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const a = i * (NY + 1) + j, b = a + NY + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
			const mesh = new pc.Mesh(this.app.graphicsDevice);
			const F = { mesh, p, NX, NY, x, yTop, zHoist, W, H, ph };
			this._flagPose(F, 0);
			mesh.setUvs(0, new Float32Array(uv)); mesh.setIndices(idx); mesh.update(pc.PRIMITIVE_TRIANGLES);
			(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
			const e = new pc.Entity("flag"); f.addChild(e);
			e.addComponent("render", { meshInstances: [new pc.MeshInstance(mesh, mat, e)] });
			(this._flags = this._flags || []).push(F);
		};
		this._flags = [];
		this._mats.t_flagCA = flagMat(canada); this._mats.t_flagNL = flagMat(nl);
		// swap in the real flag artwork (public-domain images from Wikimedia Commons) once loaded
		for (const [key, url] of [["t_flagCA", "https://ugc.arrival.space/18798481/api_uploads/ababbb2e609296ad7bf03bcb7c715566_flag_canada.png"],
						          ["t_flagNL", "https://ugc.arrival.space/18798481/api_uploads/47b41045adef17b6ce5355d5b6e5d5df_flag_nl.png"]]) {
			const m = this._mats[key];
			ArrivalSpace.loadTexture(url, { mipmaps: true, anisotropy: 8 }).then(({ texture }) => {
				if (this._mats[key] !== m) return;
				texture.addressU = texture.addressV = pc.ADDRESS_CLAMP_TO_EDGE; m.diffuseMap = texture;
				if (texture.flipY) { m.diffuseMapTiling = new pc.Vec2(1, -1); m.diffuseMapOffset = new pc.Vec2(0, 1); } // keep it the right way up
				m.update();
			}).catch(() => {});
		}
		P(C.white, 0, 3.75, -12.35, 0.06, 2.7, 0.06, 0, 0, 0, { type: "cylinder" }); // stern flagstaff
		P("#C9A227", 0, 5.12, -12.35, 0.1, 0.1, 0.1, 0, 0, 0, { type: "sphere" });
		flag(this._mats.t_flagCA, 0, 5.05, -12.4, 1.5, 0.75, 0.3);
		flag(this._mats.t_flagNL, 0.12, y1 + 4.25, wz - 1.1, 1.4, 0.7, 1.4); // on the mast halyard
		// pipe railing round the wheelhouse roof
		const ry = y1 + 0.22, xs = 2.75, za = wz - 2.5, zb = wz + 2.85;
		for (let z = za; z <= zb + 0.01; z += (zb - za) / 5) for (const sx of [-1, 1]) P(C.white, sx * xs, ry + 0.45, z, 0.05, 0.9, 0.05, 0, 0, 0, { type: "cylinder" });
		for (let x = -xs; x <= xs + 0.01; x += xs / 2) for (const z of [za, zb]) P(C.white, x, ry + 0.45, z, 0.05, 0.9, 0.05, 0, 0, 0, { type: "cylinder" });
		for (const y of [ry + 0.5, ry + 0.9]) {
			for (const sx of [-1, 1]) P(C.white, sx * xs, y, (za + zb) / 2, 0.05, 0.05, zb - za);
			for (const z of [za, zb]) P(C.white, 0, y, z, xs * 2, 0.05, 0.05);
		}
	}
	_buildNoticeBoard() {
		const TOP = 1.4, cx = 0, zf = 0, BW = 1.3, BH = 0.95, by = TOP + 1.6;
		// on the east edge of the wharf, by the bollard and rope, facing across the deck to the ferry (local -z -> world -x)
		const root = new pc.Entity("noticeBoard"); this._root.addChild(root);
		root.setLocalPosition(-79.85, 0, 3.6); root.setLocalEulerAngles(0, 90, 0);
		const wood = this._plainWood();
		const box = (x, y, z, w, h, d, rz = 0) => {
			const e = new pc.Entity("nb"); root.addChild(e);
			e.addComponent("render", { type: "box", material: wood });
			e.setLocalPosition(x, y, z); e.setLocalEulerAngles(0, 0, rz); e.setLocalScale(w, h, d); return e;
		};
		for (const px of [cx - BW / 2 + 0.05, cx + BW / 2 - 0.05]) box(px, TOP + 1.2, zf + 0.06, 0.1, 2.4, 0.1); // posts
		box(cx, by, zf + 0.02, BW, BH, 0.04);         // backing
		for (const [x, y, w, h] of [[cx, by + BH / 2 + 0.03, BW + 0.08, 0.06], [cx, by - BH / 2 - 0.03, BW + 0.08, 0.06],
						             [cx - BW / 2 - 0.01, by, 0.06, BH], [cx + BW / 2 + 0.01, by, 0.06, BH]]) box(x, y, zf - 0.01, w, h, 0.05); // frame
		for (const s of [-1, 1]) box(cx + s * 0.38, by + BH / 2 + 0.2, zf + 0.02, 0.85, 0.04, 0.3, -s * 24); // little roof
		// quad on the board face; viewer looks +z so their right is -x
		let zo = 0;
		const face = (u, v, w, h, rot, mat, uv) => {
			zo += 0.0012;
			const c = Math.cos(rot), s = Math.sin(rot), z = zf - 0.006 - zo;
			const p = (du, dv) => [cx - (u + du * c - dv * s), by + v + du * s + dv * c, z];
			return this._quadMesh([p(-w / 2, h / 2), p(w / 2, h / 2), p(w / 2, -h / 2), p(-w / 2, -h / 2)], mat, "notice", uv, root);
		};
		// torn scraps: 16 cells of ripped paper still held by staples
		const scraps = this._canvasTex("noticeScraps", 512, 512, (g, w, h) => {
			g.clearRect(0, 0, w, h);
			let s = 515; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			const COLS = ["#E6DEC6", "#EDE1A2", "#E6C3BE", "#C8D5E0", "#EFECE3", "#DCD3B8"];
			for (let cy = 0; cy < 4; cy++) for (let cxx = 0; cxx < 4; cxx++) {
				const x0 = cxx * 128 + 6, y0 = cy * 128 + 6, cw = 116, chh = 116;
				const keep = 0.25 + r() * 0.75; // how much of the sheet is left
				const pts = [[x0, y0], [x0 + cw, y0]];
				const yb = y0 + chh * keep;
				for (let t = 1; t >= 0; t -= 0.1) pts.push([x0 + cw * t, yb - r() * chh * 0.35 * keep]); // ripped bottom edge
				g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
				g.fillStyle = COLS[Math.floor(r() * COLS.length)]; g.fillRect(x0, y0, cw, chh);
				g.fillStyle = "rgba(60,55,50,0.45)";
				for (let ly = y0 + 18; ly < yb; ly += 9) { let lx = x0 + 10; while (lx < x0 + cw - 12) { const lw = 6 + r() * 22; g.fillRect(lx, ly, lw, 3); lx += lw + 4; } }
				for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,90,60,${0.05 + r() * 0.15})`; g.beginPath(); g.arc(x0 + r() * cw, y0 + r() * chh, 1 + r() * 6, 0, 7); g.fill(); }
				g.restore();
				g.fillStyle = "#4A4A4A"; // staples
				g.fillRect(x0 + 10, y0 + 4, 12, 3); if (r() < 0.6) g.fillRect(x0 + cw - 22, y0 + 4, 12, 3);
			}
		});
		const sm = new pc.StandardMaterial();
		sm.diffuse = new pc.Color(0.9, 0.9, 0.88); sm.diffuseMap = scraps; sm.opacityMap = scraps; sm.opacityMapChannel = "a"; sm.alphaTest = 0.4;
		sm.useMetalness = true; sm.metalness = 0; sm.gloss = 0.15; sm.cull = pc.CULLFACE_NONE; sm.update();
		this._mats.t_scraps = sm;
		let sd = 1717; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		for (let i = 0; i < 16; i++) {
			const cxx = i % 4, cyy = Math.floor(i / 4), w = 0.14 + rnd() * 0.18;
			face((rnd() - 0.5) * (BW - 0.3), (rnd() - 0.5) * (BH - 0.25), w, w, (rnd() - 0.5) * 0.25, sm,
				[[cxx / 4, cyy / 4], [(cxx + 1) / 4, cyy / 4], [(cxx + 1) / 4, (cyy + 1) / 4], [cxx / 4, (cyy + 1) / 4]]);
		}
		// the one fresh notice, pinned over everything
		const note = this._canvasTex("noticeFerry", 768, 1060, (g, w, h) => {
			g.fillStyle = "#F5F4EF"; g.fillRect(0, 0, w, h);
			const vg = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.8); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(90,80,60,0.18)");
			g.fillStyle = vg; g.fillRect(0, 0, w, h);
			g.fillStyle = "#151515"; g.textAlign = "center"; g.textBaseline = "alphabetic";
			g.font = "bold 92px Arial, Helvetica, sans-serif"; g.fillText("NOTICE", w / 2, 130);
			g.fillRect(70, 160, w - 140, 5);
			g.font = "bold 36px Arial, Helvetica, sans-serif"; g.fillText("TO ALL REMAINING RESIDENTS", w / 2, 222);
			g.textAlign = "left"; const L = 70; let y = 310;
			const line = (t, font = "32px Arial, Helvetica, sans-serif", gap = 46) => { g.font = font; g.fillText(t, L, y); y += gap; };
			line("The last ferry leaves this wharf");
			line("TOMORROW, 1 January 2020, 10:00 a.m.", "bold 34px Arial, Helvetica, sans-serif", 70);
			line("From midnight tonight:");
			line("•  electricity to the island will be cut off");
			line("•  ferry service will end");
			line("•  roads, wharf and buildings will no", undefined, 40);
			line("    longer be maintained", undefined, 70);
			line("Anyone who stays after this date", undefined, 40);
			line("does so at their own risk.", undefined, 70);
			line("Please be on board by 9:30 a.m.", "bold 32px Arial, Helvetica, sans-serif", 90);
			g.font = "italic 28px Arial, Helvetica, sans-serif"; g.fillText("Community Relocation Office", L, y); y += 40;
			g.font = "24px Arial, Helvetica, sans-serif"; g.fillStyle = "#444"; g.fillText("Posted 30 December 2019", L, y);
			// creases + pushpins
			g.strokeStyle = "rgba(0,0,0,0.06)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 3); g.lineTo(w, h / 3 + 6); g.moveTo(0, 2 * h / 3); g.lineTo(w, 2 * h / 3 - 4); g.stroke();
			for (const px of [46, w - 46]) {
				g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.arc(px + 4, 44, 15, 0, 7); g.fill();
				g.fillStyle = "#B8261F"; g.beginPath(); g.arc(px, 40, 15, 0, 7); g.fill();
				g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(px - 5, 35, 5, 0, 7); g.fill();
			}
		});
		const nm = new pc.StandardMaterial();
		nm.diffuse = new pc.Color(1, 1, 1); nm.diffuseMap = note; nm.useMetalness = true; nm.metalness = 0; nm.gloss = 0.2; nm.cull = pc.CULLFACE_NONE; nm.update();
		this._mats.t_noticeFerry = nm;
		zo += 0.004;
		face(0.08, 0.0, 0.42, 0.58, 0.025, nm);
		// clickable: a thin collider over the notice opens it full-screen to read
		const hit = new pc.Entity("noticeHit"); root.addChild(hit);
		hit.setLocalPosition(cx - 0.08, by, zf - 0.03);
		hit.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(0.26, 0.33, 0.03) });
		hit.addComponent("rigidbody", { type: "static" });
		this._noticeHit = hit; this._noticeTex = note;
		this._initNoticeClick();
		// a small wharf lamp on top so it can be read at night
		const lampArm = box(cx, by + BH / 2 + 0.38, zf - 0.2, 0.06, 0.06, 0.45);
		const bulb = new pc.Entity("nbLamp"); root.addChild(bulb);
		bulb.addComponent("render", { type: "sphere", material: this._pmat("#FFE3B8", 2.5) });
		bulb.setLocalPosition(cx, by + BH / 2 + 0.32, zf - 0.42); bulb.setLocalScale(0.12, 0.12, 0.12);
		const light = new pc.Entity("nbLight"); root.addChild(light);
		light.setLocalPosition(cx, by + BH / 2 + 0.2, zf - 0.6);
		light.addComponent("light", { type: "omni", color: new pc.Color(1, 0.86, 0.66), intensity: 1.3, range: 4.5, castShadows: false });
	}

	// ---------- fishing stages on stilts: grey clapboard shed, gable roof, stagehead on log stilts, gangway, ladder, gear ----------
	_buildStages(K) {
		const { add, sub, mul, norm } = ResettlingBlockout.KV, TOP = 2.0, rnd = K.rnd, cl = (v) => Math.min(1, Math.max(0, v));
		this._stageZones = [];
		const wood = (k = 1) => { const s = (0.82 + rnd() * 0.25) * k; return [s, s, s * 0.97]; };
		const wetCol = (base) => (P) => { // dark weed + barnacle band below the high-tide line
			const y = P[1];
			if (y < 0.15) { const n = 0.8 + 0.4 * this._fbm(P[0] * 3, P[2] * 3 + y); return [0.2 * n, 0.25 * n, 0.17 * n]; }
			if (y < 0.6) return [0.48, 0.49, 0.44];
			return base;
		};
		for (const S of [{ x: -42.5, z: 5.6, yaw: 0, v: 0 }, { x: -33.4, z: 8.4, yaw: -8, v: 1 }]) {
			const fr = this._kFrame(S.x, S.z, S.yaw), L = (x, y, z) => fr.p(x, y, z);
			const PX0 = -3.2, PX1 = 3.2, PZ0 = -3.0, PZ1 = 5.0; // stagehead (deck)
			const SX0 = -2.9, SX1 = 1.3, SZ0 = -2.8, SZ1 = 1.4, EH = 2.3, RISE = 1.25; // shed, eave height, roof rise
			const XC = (SX0 + SX1) / 2, HWs = (SX1 - SX0) / 2;
			// --- stilts: rough logs down into the sea floor ---
			const xs = [-3.0, 0, 3.0], zs = [-2.8, -0.3, 2.3, 4.8], st = {};
			for (const x of xs) for (const z of zs) {
				const P = L(x, 0, z), gy = this._H(P[0], P[2]);
				if (gy > TOP - 0.7) continue;
				const post = z === 4.8 && x !== 0, top = post ? TOP + 0.5 + rnd() * 0.3 : TOP - 0.45;
				const lean = post ? [(rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.12] : [0, 0, 0];
				this._kLog(K.wood, [P[0], gy - 0.5, P[2]], add([P[0], top, P[2]], lean), 0.15 + rnd() * 0.04, wetCol(wood(0.95)));
				st[x + "," + z] = gy;
			}
			// caps across each row of stilts, joists along, deck boards across
			for (const z of zs) this._kBeam(K.wood, L(PX0 - 0.05, TOP - 0.34, z), L(PX1 + 0.05, TOP - 0.34, z), 0.2, 0.22, wood(0.8));
			for (const x of [-3.0, -1.5, 0, 1.5, 3.0]) this._kBeam(K.wood, L(x, TOP - 0.14, PZ0), L(x, TOP - 0.14, PZ1), 0.08, 0.18, wood(0.75));
			let z = PZ0;
			while (z < PZ1 - 0.1) {
				const bw = 0.18 + rnd() * 0.06, short = rnd() < 0.07, len = short ? 2 + rnd() * 2 : PX1 - PX0 + (rnd() - 0.5) * 0.12;
				const cx = short ? (rnd() < 0.5 ? PX0 + len / 2 : PX1 - len / 2) : (rnd() - 0.5) * 0.06, tint = rnd() < 0.12 ? [1.08, 0.97, 0.84] : wood();
				this._kLBox(K.wood, fr, cx, TOP - 0.025 + (rnd() - 0.5) * 0.016, Math.min(z + bw / 2, PZ1 - bw / 2), len, 0.05, bw, tint);
				z += bw + 0.01 + rnd() * 0.012;
			}
			// cross bracing between stilts (only where both stand in the water)
			const brace = (x0, z0, x1, z1, k) => {
				const g0 = st[x0 + "," + z0], g1 = st[x1 + "," + z1];
				if (g0 === undefined || g1 === undefined) return;
				const lo = Math.max(g0, g1, -1.6) + 0.35, hi = TOP - 0.55;
				if (hi - lo < 0.9) return;
				const nx = z0 === z1 ? 0 : (x0 < 0 ? -0.18 : 0.18), nz = z0 === z1 ? (z0 < 1 ? -0.18 : 0.18) : 0;
				const [a, b] = k % 2 ? [[x0, hi, z0], [x1, lo, z1]] : [[x0, lo, z0], [x1, hi, z1]];
				this._kBeam(K.wood, L(a[0] + nx, a[1], a[2] + nz), L(b[0] + nx, b[1], b[2] + nz), 0.06, 0.18, wetCol(wood(0.85)), fr.d(nx ? 1 : 0, 0, nz ? 1 : 0));
			};
			let k = 0;
			for (const zz of [zs[0], zs[zs.length - 1]]) for (let i = 0; i < xs.length - 1; i++) brace(xs[i], zz, xs[i + 1], zz, k++);
			for (const xx of [xs[0], xs[xs.length - 1]]) for (let i = 0; i < zs.length - 1; i++) brace(xx, zs[i], xx, zs[i + 1], k++);
			// --- the shed: dark core, overlapping grey clapboards (gaps for door + window), gable roof ---
			this._kLBox(K.wood, fr, XC, TOP + EH / 2, (SZ0 + SZ1) / 2, SX1 - SX0 - 0.06, EH, SZ1 - SZ0 - 0.06, [0.1, 0.1, 0.1]);
			const DX0 = -1.25, DX1 = -0.3, DH = 1.9, WZ0 = -1.2, WZ1 = -0.5, WY0 = 1.0, WY1 = 1.65;
			const walls = [ // origin (local x, z) at s = 0, along-wall direction, outward normal, length, holes [s0, s1, y0, y1], gable
				{ o: [SX0, SZ1], a: [1, 0], n: [0, 1], len: SX1 - SX0, holes: [[DX0 - SX0, DX1 - SX0, 0, DH]], gable: true },
				{ o: [SX1, SZ0], a: [-1, 0], n: [0, -1], len: SX1 - SX0, holes: [], gable: true },
				{ o: [SX1, SZ1], a: [0, -1], n: [1, 0], len: SZ1 - SZ0, holes: [[SZ1 - WZ1, SZ1 - WZ0, WY0, WY1]], gable: false },
				{ o: [SX0, SZ0], a: [0, 1], n: [-1, 0], len: SZ1 - SZ0, holes: [], gable: false },
			];
			const EXP = 0.19, BH = 0.21, top = EH + RISE;
			for (const W of walls) {
				const A = norm(fr.d(W.a[0], 0, W.a[1])), Nn = fr.d(W.n[0], 0, W.n[1]), Bt = norm(add([0, 1, 0], mul(Nn, -0.09)));
				if (W.gable) { // grey board infill behind the stepped gable boards, so no dark gaps show under the roof
					const q = (sv, y) => L(W.o[0] + W.a[0] * sv + W.n[0] * 0.012, TOP + y, W.o[1] + W.a[1] * sv + W.n[1] * 0.012);
					this._kQuad(K.wood, [q(0, EH), q(W.len, EH), q(W.len / 2, EH + RISE)], [[0, 0], [W.len / 1.5, 0], [W.len / 3, RISE / 1.5]], [0.72, 0.72, 0.7], Nn);
				}
				for (let y = 0; y < (W.gable ? top - 0.1 : EH); y += EXP) {
					let s0 = -0.03, s1 = W.len + 0.03;
					if (y + BH > EH) { if (!W.gable) break; const half = W.len / 2 * (1 - (y + BH - EH) / RISE) - 0.02; if (half < 0.1) break; s0 = W.len / 2 - half; s1 = W.len / 2 + half; }
					let segs = [[s0, s1]];
					for (const [h0, h1, hy0, hy1] of W.holes) if (y + BH > hy0 && y < hy1) segs = segs.flatMap(([a, b]) => [[a, Math.min(b, h0)], [Math.max(a, h1), b]]).filter(([a, b]) => b - a > 0.04);
					const tint = wood(y < 0.5 ? 0.85 : 1), off = 0.02 + 0.006 * Math.sin(y * 7 + S.v);
					for (const [a, b] of segs) {
						if (!W.gable && y > 0.2 && y < 1.0 && rnd() < 0.04) continue; // a board gone low down
						const sc = (a + b) / 2, C = add(L(W.o[0] + W.a[0] * sc + W.n[0] * off, TOP + y + BH / 2, W.o[1] + W.a[1] * sc + W.n[1] * off), [0, 0, 0]);
						this._kBox(K.wood, C, A, Bt, norm(ResettlingBlockout.KV.cross(A, Bt)), (b - a) / 2, BH / 2, 0.012, rnd() < 0.08 ? [1.05, 0.95, 0.82] : tint);
					}
				}
			}
			for (const [x, z] of [[SX0, SZ0], [SX1, SZ0], [SX0, SZ1], [SX1, SZ1]]) this._kLBox(K.wood, fr, x, TOP + EH / 2, z, 0.12, EH, 0.12, wood(0.9), "y"); // corner boards
			// roof: two board slabs, shingles over them, barge boards, ridge cap
			const OV = 0.3, ZA = SZ0 - 0.25, ZB = SZ1 + 0.25, slopeL = Math.hypot(HWs, RISE) + OV / Math.cos(Math.atan2(RISE, HWs));
			for (const sx of [-1, 1]) {
				const D = norm(fr.d(sx * HWs, -RISE, 0)), Nr = norm(fr.d(sx * RISE, HWs, 0)), R0 = L(XC, TOP + EH + RISE, 0);
				const ridgeA = add(add(L(XC, TOP + EH + RISE, ZA), mul(Nr, 0.04)), [0, 0, 0]), ridgeB = add(L(XC, TOP + EH + RISE, ZB), mul(Nr, 0.04));
				const Cs = add(mul(add(ridgeA, ridgeB), 0.5), mul(D, slopeL / 2));
				this._kBox(K.wood, Cs, fr.Z, Nr, D, (ZB - ZA) / 2, 0.035, slopeL / 2, wood(0.7));
				const sA = add(ridgeA, mul(Nr, 0.04)), sB = add(ridgeB, mul(Nr, 0.04)), eA = add(sA, mul(D, slopeL)), eB = add(sB, mul(D, slopeL));
				this._kQuad(K.shingle, [sA, sB, eB, eA], [[0, 0], [ZB - ZA, 0], [ZB - ZA, slopeL], [0, slopeL]], [0.72, 0.69, 0.64], Nr);
				for (const zz of [ZA - 0.02, ZB + 0.02]) this._kBeam(K.wood, add(L(XC, TOP + EH + RISE - 0.06, zz), [0, 0, 0]), add(add(L(XC, TOP + EH + RISE - 0.06, zz), mul(D, slopeL)), [0, 0, 0]), 0.04, 0.2, wood(0.8), fr.Z);
				// snow on the shingles: thicker in the middle, bare patches, thin at the ridge
				this._kSnow(K.snow, add(sA, mul(D, 0.05)), sub(sB, sA), mul(D, slopeL - 0.02), Nr, 10, 6, (s, t, B) => {
					const n = this._fbm(B[0] * 1.4 + S.v * 9, B[2] * 1.4); return n < 0.33 ? 0 : 0.03 + 0.11 * cl((n - 0.33) / 0.3) * (0.4 + 0.6 * Math.min(1, t * 3));
				});
				void R0;
			}
			this._kLBox(K.shingle, fr, XC, TOP + EH + RISE + 0.1, (ZA + ZB) / 2, 0.32, 0.05, ZB - ZA, [0.6, 0.58, 0.55], "z");
			// door: vertical boards, Z-brace, frame, a board nailed across, padlocked hasp
			const dz = SZ1 + 0.035;
			for (let i = 0; i < 5; i++) { const w = (DX1 - DX0) / 5; this._kLBox(K.wood, fr, DX0 + w * (i + 0.5), TOP + DH / 2, dz, w - 0.008, DH, 0.03, wood(0.9), "y"); }
			for (const y of [0.3, 1.6]) this._kLBox(K.wood, fr, (DX0 + DX1) / 2, TOP + y, dz + 0.03, DX1 - DX0 - 0.08, 0.13, 0.025, wood(0.8));
			this._kBeam(K.wood, L(DX0 + 0.08, TOP + 0.36, dz + 0.03), L(DX1 - 0.08, TOP + 1.54, dz + 0.03), 0.025, 0.12, wood(0.8), fr.Z);
			for (const x of [DX0 - 0.05, DX1 + 0.05]) this._kLBox(K.wood, fr, x, TOP + DH / 2 + 0.05, SZ1 + 0.05, 0.1, DH + 0.1, 0.04, wood(1.05), "y");
			this._kLBox(K.wood, fr, (DX0 + DX1) / 2, TOP + DH + 0.06, SZ1 + 0.05, DX1 - DX0 + 0.2, 0.1, 0.04, wood(1.05));
			this._kBeam(K.wood, L(DX0 - 0.22, TOP + 0.55, dz + 0.07), L(DX1 + 0.25, TOP + 1.35, dz + 0.07), 0.03, 0.16, [1.12, 1.0, 0.85], fr.Z); // newer board across
			const rust = [0.32, 0.2, 0.15], hx = DX1 - 0.06, hy = TOP + 1.0;
			this._kLBox(K.paint, fr, hx, hy, dz + 0.035, 0.16, 0.05, 0.012, rust);
			this._kLBox(K.paint, fr, hx + 0.02, hy - 0.07, dz + 0.05, 0.055, 0.065, 0.025, [0.26, 0.22, 0.18]);
			this._kTube(K.paint, [L(hx, hy - 0.04, dz + 0.05), L(hx, hy + 0.005, dz + 0.05), L(hx + 0.04, hy + 0.005, dz + 0.05), L(hx + 0.04, hy - 0.04, dz + 0.05)], 0.006, [0.45, 0.45, 0.45], 4);
			// small four-pane window on the walkway side, dark and grimy
			const wx = SX1 + 0.012, wF = [0.62, 0.6, 0.56];
			this._kQuad(K.win, [L(wx, TOP + WY1, WZ1), L(wx, TOP + WY1, WZ0), L(wx, TOP + WY0, WZ0), L(wx, TOP + WY0, WZ1)], [[0.756, 0.1], [0.994, 0.1], [0.994, 0.42], [0.756, 0.42]], [0.9, 0.9, 0.9], fr.X);
			for (const y of [WY0 - 0.03, WY1 + 0.03]) this._kLBox(K.paint, fr, SX1 + 0.04, TOP + y, (WZ0 + WZ1) / 2, 0.05, 0.07, WZ1 - WZ0 + 0.14, wF, "z");
			for (const zz of [WZ0 - 0.035, WZ1 + 0.035]) this._kLBox(K.paint, fr, SX1 + 0.04, TOP + (WY0 + WY1) / 2, zz, 0.05, WY1 - WY0, 0.07, wF, "y");
			this._kLBox(K.paint, fr, SX1 + 0.03, TOP + (WY0 + WY1) / 2, (WZ0 + WZ1) / 2, 0.03, WY1 - WY0, 0.03, wF, "y");
			this._kLBox(K.paint, fr, SX1 + 0.03, TOP + (WY0 + WY1) / 2, (WZ0 + WZ1) / 2, 0.03, 0.03, WZ1 - WZ0, wF, "z");
			this._kLBox(K.wood, fr, SX1 + 0.08, TOP + WY0 - 0.08, (WZ0 + WZ1) / 2, 0.12, 0.04, WZ1 - WZ0 + 0.22, wood(0.9), "z"); // sill
			// --- gangway from the bank: two stringers, cross planks, a rail on one side ---
			const GX = 2.4, start = L(GX, TOP, PZ0), back = fr.d(0, 0, -1);
			let dLand = 0;
			for (let d = 0; d < 12; d += 0.1) { const P = add(start, mul(back, d)); if (this._H(P[0], P[2]) >= TOP - 0.15) { dLand = d + 0.5; break; } }
			if (!dLand) dLand = 3;
			const land = add(start, mul(back, dLand)), ly = this._H(land[0], land[2]) + 0.07;
			const g0 = [start[0], TOP - 0.03, start[2]], g1 = [land[0], ly, land[2]], gl = Math.hypot(g1[0] - g0[0], g1[1] - g0[1], g1[2] - g0[2]);
			const side = fr.X;
			for (const sgn of [-1, 1]) this._kBeam(K.wood, add(add(g0, mul(side, sgn * 0.5)), [0, -0.12, 0]), add(add(g1, mul(side, sgn * 0.5)), [0, -0.12, 0]), 0.08, 0.2, wood(0.8));
			for (let q = 0.1; q < gl - 0.1; q += 0.26) {
				const t = q / gl, P = add(g0, mul(sub(g1, g0), t));
				this._kBeam(K.wood, add(P, mul(side, -0.58)), add(P, mul(side, 0.58)), 0.2, 0.04, wood());
			}
			const railS = 0.56;
			for (const t of [0.04, 0.5, 0.96]) { const P = add(add(g0, mul(sub(g1, g0), t)), mul(side, railS)); this._kBeam(K.wood, add(P, [0, -0.1, 0]), add(P, [0, 0.95, 0]), 0.07, 0.07, wood(0.85)); }
			this._kBeam(K.wood, add(add(g0, mul(side, railS)), [0, 0.92, 0]), add(add(g1, mul(side, railS)), [0, 0.92, 0]), 0.06, 0.08, wood(0.9));
			if (gl > 2.5) for (const sgn of [-1, 1]) { // a pair of props under the middle
				const P = add(add(g0, mul(sub(g1, g0), 0.5)), mul(side, sgn * 0.5)), gy = this._H(P[0], P[2]);
				if (P[1] - 0.25 - gy > 0.3) this._kLog(K.wood, [P[0], gy - 0.4, P[2]], [P[0], P[1] - 0.22, P[2]], 0.09, wetCol(wood(0.9)), 6);
			}
			this._kBeam(K.wood, add(g1, mul(side, -0.75)), add(g1, mul(side, 0.75)), 0.22, 0.18, wood(0.7)); // sill log on the bank
			// --- ladder down to the water off the stagehead ---
			const LX = -2.4;
			for (const sgn of [-1, 1]) this._kBeam(K.wood, L(LX + sgn * 0.22, TOP + 0.55, PZ1 + 0.1), L(LX + sgn * 0.22, -1.6, PZ1 + 0.32), 0.07, 0.09, wetCol(wood(0.85)), fr.Z);
			for (let y = -1.3; y < TOP; y += 0.3) { const t = (TOP + 0.55 - y) / (TOP + 2.15); this._kBeam(K.wood, L(LX - 0.24, y, PZ1 + 0.1 + 0.22 * t), L(LX + 0.24, y, PZ1 + 0.1 + 0.22 * t), 0.04, 0.04, wetCol(wood(0.9))); }
			// --- gear left on the stagehead ---
			// splitting table
			const TX = -1.55, TZ = 3.6, TW = 1.9, TD = 0.85, TH = 0.86, tw = [0.62, 0.57, 0.52];
			for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kLBox(K.wood, fr, TX + a * (TW / 2 - 0.08), TOP + TH / 2, TZ + b * (TD / 2 - 0.08), 0.08, TH, 0.08, tw, "y");
			for (let i = 0; i < 4; i++) this._kLBox(K.wood, fr, TX, TOP + TH - 0.02, TZ - TD / 2 + TD / 8 + i * TD / 4, TW, 0.04, TD / 4 - 0.01, mul(tw, 0.9 + rnd() * 0.2));
			this._kLBox(K.wood, fr, TX, TOP + TH + 0.06, TZ + TD / 2 - 0.02, TW, 0.14, 0.03, tw);
			for (const a of [-1, 1]) this._kLBox(K.wood, fr, TX + a * (TW / 2 - 0.015), TOP + TH + 0.06, TZ, 0.03, 0.14, TD, tw, "z");
			this._kLBox(K.wood, fr, TX, TOP + 0.25, TZ, TW - 0.2, 0.04, TD - 0.2, mul(tw, 0.9)); // shelf
			this._kSnow(K.snow, L(TX - TW / 2 + 0.04, TOP + TH, TZ - TD / 2 + 0.02), fr.d(TW - 0.08, 0, 0), fr.d(0, 0, TD - 0.06), [0, 1, 0], 6, 3, (s, t, B) => 0.02 + 0.04 * this._fbm(B[0] * 4, B[2] * 4));
			// lobster pots (wooden lath, half-round) stacked by the edge
			const pot = (cx, cy, cz, yaw) => {
				const pf = this._kFrame(fr.p(cx, 0, cz)[0], fr.p(cx, 0, cz)[2], S.yaw + yaw), PL = 0.95, PW = 0.56, PR = 0.28, c0 = wood(0.82);
				for (const zz of [-PW / 2 + 0.02, PW / 2 - 0.02]) this._kLBox(K.wood, pf, 0, cy + 0.02, zz, PL, 0.04, 0.04, c0);
				for (const xx of [-PL / 2 + 0.02, PL / 2 - 0.02]) this._kLBox(K.wood, pf, xx, cy + 0.02, 0, 0.04, 0.04, PW, c0, "z");
				for (let i = 0; i < 4; i++) this._kLBox(K.wood, pf, 0, cy + 0.01, -PW / 2 + 0.1 + i * 0.12, PL - 0.06, 0.015, 0.05, c0);
				for (const xx of [-PL / 2 + 0.03, 0, PL / 2 - 0.03]) for (let i = 0; i < 6; i++) {
					const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6;
					this._kBeam(K.wood, pf.p(xx, cy + 0.04 + Math.sin(a0) * PR * 1.4, Math.cos(a0) * PW / 2), pf.p(xx, cy + 0.04 + Math.sin(a1) * PR * 1.4, Math.cos(a1) * PW / 2), 0.03, 0.025, c0, pf.X);
				}
				for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6, P = [0, cy + 0.04 + Math.sin(a) * PR * 1.4 + 0.015, Math.cos(a) * PW / 2]; this._kLBox(K.wood, pf, 0, P[1], P[2], PL + 0.02, 0.012, 0.045, wood(0.9)); }
				this._kLathe(K.rope, ...pf.p(0.12, 0, 0).filter((_, i) => i !== 1), [[0.13, cy + 0.06], [0.07, cy + 0.22], [0.03, cy + 0.3]], 6, () => [0.25, 0.28, 0.22]); // net head inside
				return cy + 0.04 + PR * 1.4 + 0.03;
			};
			const px = S.v ? 1.9 : 1.75;
			const h1 = pot(px, TOP, 3.05, 0), h2 = pot(px, TOP, 3.68, 0.03); pot(px + 0.05, Math.min(h1, h2) - 0.04, 3.36, 0.06);
			if (!S.v) pot(px + 0.75, TOP, 4.45, 0.5);
			// barrels: an old wooden one and a faded blue plastic drum
			const bx = -2.55, bz = 2.05, bP = fr.p(bx, 0, bz);
			this._kLathe(K.wood, bP[0], bP[2], [[0.25, TOP], [0.29, TOP + 0.2], [0.31, TOP + 0.42], [0.29, TOP + 0.64], [0.25, TOP + 0.84], [0.23, TOP + 0.82]], 12, (P) => {
				const y = P[1] - TOP; return (Math.abs(y - 0.1) < 0.035 || Math.abs(y - 0.74) < 0.035) ? [0.18, 0.15, 0.13] : [0.72, 0.62, 0.52];
			});
			this._kSnow(K.snow, add(bP, [-0.17, TOP + 0.82, -0.17]), [0.34, 0, 0], [0, 0, 0.34], [0, 1, 0], 3, 3, (s, t) => (Math.hypot(s - 0.5, t - 0.5) < 0.5 ? 0.04 : 0));
			const dP = fr.p(-1.85, 0, 1.95);
			this._kLathe(K.paint, dP[0], dP[2], [[0.27, TOP], [0.29, TOP + 0.03], [0.29, TOP + 0.3], [0.3, TOP + 0.32], [0.29, TOP + 0.34], [0.29, TOP + 0.6], [0.3, TOP + 0.62], [0.29, TOP + 0.64], [0.29, TOP + 0.86], [0.27, TOP + 0.89]], 14,
				(P) => (P[1] > TOP + 0.85 ? [0.85, 0.88, 0.93] : [0.22, 0.36, 0.55].map((c) => c * (0.85 + 0.25 * this._fbm(P[0] * 6, P[1] * 6)))));
			// heap of old net (green, a few cork floats), dusted with snow
			const nP = fr.p(0.2, 0, 4.2), NR = 0.6, nseg = 14;
			const prof = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; prof.push([NR * Math.cos(a) + 0.001, TOP + 0.32 * Math.sin(a)]); }
			const nb = K.paint.p.length / 3;
			this._kLathe(K.paint, nP[0], nP[2], prof, nseg, (P) => {
				const n = this._fbm(P[0] * 5, P[2] * 5 + P[1] * 4), up = (P[1] - TOP) / 0.32;
				if (n > 0.72) return [0.55, 0.42, 0.28];
				const sn = cl((up - 0.55) / 0.3) * cl((n - 0.35) / 0.2);
				return [0.2 + 0.7 * sn, 0.3 + 0.62 * sn, 0.25 + 0.72 * sn];
			});
			for (let v = nb; v < K.paint.p.length / 3; v++) { // lumpy
				const x = K.paint.p[v * 3], y = K.paint.p[v * 3 + 1], zz = K.paint.p[v * 3 + 2], up = (y - TOP) / 0.32;
				if (up < 0.02) continue;
				const n = this._fbm(x * 3 + 5, zz * 3) - 0.5; K.paint.p[v * 3 + 1] = y + n * 0.18 * up; K.paint.p[v * 3] = x + n * 0.1 * (x - nP[0]); K.paint.p[v * 3 + 2] = zz + n * 0.1 * (zz - nP[2]);
			}
			// coil of rope on the boards
			const rc = fr.p(0.65, 0, 2.35), path = [];
			for (let th = 0; th <= 6 * Math.PI; th += 0.18) { const rad = 0.08 + 0.24 * th / (6 * Math.PI); path.push([rc[0] + rad * Math.cos(th), TOP + 0.03 + 0.004 * Math.sin(th * 4), rc[2] + rad * Math.sin(th)]); }
			this._kTube(K.rope, path, 0.022, [0.58, 0.52, 0.4]);
			// buoys: two hanging from a nail on the shed front, two lying by the pots
			const buoy = (P, R, col, band) => this._kLathe(K.paint, P[0], P[2], [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = -Math.PI / 2 + Math.PI * i / 8; return [Math.max(0.001, R * Math.cos(a)), P[1] + R * Math.sin(a)]; }), 10,
				(Q) => (Math.abs(Q[1] - P[1]) < R * 0.18 ? band : col).map((c) => c * (0.85 + 0.2 * this._fbm(Q[0] * 9, Q[1] * 9))));
			const nail = L(0.55, TOP + 1.75, SZ1 + 0.06);
			for (const [dx, drop, col] of [[-0.06, 0.55, [0.85, 0.36, 0.13]], [0.1, 0.42, [0.8, 0.18, 0.14]]]) {
				const P = add(nail, add(fr.d(dx, 0, 0.14), [0, -drop, 0]));
				this._kTube(K.rope, [nail, add(nail, [0, -0.02, 0]), add(P, [0, 0.13, 0])], 0.008, [0.5, 0.46, 0.36], 4);
				buoy(P, 0.13, col, [0.88, 0.86, 0.8]);
			}
			buoy(add(L(2.75, TOP + 0.12, 2.35), [0, 0, 0]), 0.13, [0.86, 0.68, 0.16], [0.88, 0.86, 0.8]);
			buoy(add(L(2.5, TOP + 0.11, 2.05), [0, 0, 0]), 0.12, [0.85, 0.36, 0.13], [0.2, 0.2, 0.2]);
			// snow lying on the stagehead: patchy, drifted up against the shed, none inside it
			this._kSnow(K.snow, L(PX0, TOP, PZ0), fr.d(PX1 - PX0, 0, 0), fr.d(0, 0, PZ1 - PZ0), [0, 1, 0], 18, 24, (s, t, B) => {
				const lx = PX0 + s * (PX1 - PX0), lz = PZ0 + t * (PZ1 - PZ0);
				if (lx > SX0 - 0.03 && lx < SX1 + 0.03 && lz > SZ0 - 0.03 && lz < SZ1 + 0.03) return 0;
				const n = this._fbm(B[0] * 0.9 + 3, B[2] * 0.9), dWall = Math.min(Math.abs(lz - SZ1) + (lx < SX1 ? 0 : 9), Math.abs(lx - SX1) + (lz < SZ1 ? 0 : 9), Math.abs(lx - SX0) + (lz < SZ1 ? 0 : 9));
				const drift = 0.08 * Math.max(0, 1 - dWall / 0.6);
				return n < 0.38 ? drift * 0.5 : 0.02 + 0.05 * cl((n - 0.38) / 0.3) + drift;
			});
			// --- colliders: deck, shed, gangway, table, pots ---
			const box = (P, yaw, hx, hy, hz, pitch = 0) => {
				const e = new pc.Entity("stageCol"); this._root.addChild(e); e.setLocalPosition(...P); e.setLocalEulerAngles(0, yaw, 0);
				const c = new pc.Entity("stageColC"); e.addChild(c); c.setLocalEulerAngles(pitch, 0, 0);
				c.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(hx, hy, hz) }); c.addComponent("rigidbody", { type: "static" });
			};
			box(L(0, TOP - 0.25, (PZ0 + PZ1) / 2), S.yaw, (PX1 - PX0) / 2, 0.25, (PZ1 - PZ0) / 2);
			box(L(XC, TOP + (EH + RISE) / 2, (SZ0 + SZ1) / 2), S.yaw, HWs, (EH + RISE) / 2, (SZ1 - SZ0) / 2);
			const gm = mul(add(g0, g1), 0.5), gh = Math.hypot(g1[0] - g0[0], g1[2] - g0[2]);
			box([gm[0], gm[1] - 0.12, gm[2]], S.yaw, 0.6, 0.12, gh / 2, -Math.atan2(g0[1] - g1[1], gh) * 180 / Math.PI);
			box(L(TX, TOP + 0.5, TZ), S.yaw, TW / 2, 0.5, TD / 2);
			box(L(px, TOP + 0.45, 3.36), S.yaw, 0.5, 0.45, 0.62);
			// keep shore rocks out of the platform + gangway
			const pts = [L(PX0, 0, PZ0), L(PX1, 0, PZ0), L(PX0, 0, PZ1), L(PX1, 0, PZ1), g1, add(g1, mul(side, 1)), add(g1, mul(side, -1))];
			this._stageZones.push([Math.min(...pts.map((q) => q[0])) - 1.2, Math.max(...pts.map((q) => q[0])) + 1.2, Math.min(...pts.map((q) => q[2])) - 1.2, Math.max(...pts.map((q) => q[2])) + 1.2]);
			(this._stageInfo = this._stageInfo || []).push({ g0, g1, TOP });
		}
	}
	_sec_harbour() {
		const P = this._P;
		// WEST: wharf + docked ferry, fish plant, stages on stilts, boats
		try { this._buildWharf(); } catch (err) { this.warn?.("wharf: " + err); this._box(P.grass, -82, -3, -2, 5, 4.4, 20, 0, true); } // wharf (top at 1.4)
		this._shipLook = true; // ferry waiting ~3 m off the wharf (leaves in the morning)
		try { this._ferry(-91.5, 2); this._ferryDetails(); } catch (err) { this.warn?.("ferry: " + err); } finally { this._shipLook = false; }
		try { this._buildNoticeBoard(); } catch (err) { this.warn?.("notice board: " + err); }
		try { this._buildFishPlant(); } catch (err) { this.warn?.("fish plant: " + err); this._house(P.red, -78, -32, 22, 7, 12, 0, "#7A3F2E"); } // fish plant
		try { this._buildLumberPile(-66, -26); } catch (err) { this.warn?.("lumber: " + err); } // old boards + pallets where the brown shed was
		const kit = this._newKit(); // stages + village houses share a few merged meshes
		const stageMark = this._kitMark(kit);
		try { this._buildStages(kit); } catch (err) { // fishing stages on stilts
			this.warn?.("stages: " + err); this._kitUndo(kit, stageMark); this._stageZones = [];
			for (const [x, z] of [[-42, 6], [-34, 8]]) {
				this._box(P.grass, x, 1.4, z, 8, 0.3, 7);
				for (const [px, pz] of [[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3]]) this._box(P.ink, x + px, -3, z + pz, 0.3, 4.4, 0.3);
				this._box(P.grass, x, 1.7, z, 4, 3, 4, 0, true);
			}
		}
		for (const z of [-9, 1, 6]) { // old cast-iron bollards on the wharf
			this._shape("cylinder", "#3B3430", -80.2, 1.65, z, 0.4, 0.5, 0.4);
			this._shape("cylinder", "#4A3D33", -80.2, 1.93, z, 0.56, 0.07, 0.56);
		}
		try { this._buildBoats(); } catch (err) { // boats pulled up for the winter
			this.warn?.("boats: " + err);
			for (const [x, z, yaw] of [[-62, -9, 20], [-56, -7, -10], [-50, -8, 35], [-12, -7, 10]]) this._box(P.white, x, this._H(x, z) - 0.2, z, 1.8, 1, 5, yaw);
		}
		try { this._shoreYard(kit); } catch (err) { this.warn?.("shore yard: " + err); }
		try { this._finishKit(kit); } catch (err) { this.warn?.("stage meshes: " + err); }
	}
	// the strip of shore between the road and the stages: where the fish was made. a flake for drying cod, a slipway and its capstan,
	// a twine store, the winter's wood, a fence, a clothesline nobody took in
	_shoreYard(K) {
		let sd = 8317; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const { add, mul } = ResettlingBlockout.KV, H = (x, z) => this._H(x, z);
		const wood = (k = 1) => { const v = (0.78 + rnd() * 0.22) * k; return [v * 0.62, v * 0.57, v * 0.5]; };
		const post = (x, z, h, r = 0.07, lean = 0) => { const y = H(x, z); this._kLog(K.wood, [x, y - 0.3, z], [x + lean, y + h, z + lean * 0.5], r, () => wood(0.9), 6); return y + h; };
		const snowTop = (O, U, V, th = 0.05) => this._kSnow(K.snow, O, U, V, [0, 1, 0], Math.max(2, Math.round(Math.hypot(...U) * 2)), Math.max(2, Math.round(Math.hypot(...V) * 2)), (a, b, B) => th * (0.4 + this._fbm(B[0] * 2, B[2] * 2)));
		// --- the fish flake: a waist-high platform of poles and boughs where the salt cod was spread to dry ---
		{ const fr = this._kFrame(-27, -6, 4), FL = 8, FD = 3.2, base = Math.max(H(-31, -6), H(-23, -6)) + 0.95, L = (x, z, y = base) => fr.p(x, y, z);
		  for (let x = -FL / 2; x <= FL / 2 + 0.01; x += 2) for (const z of [-FD / 2, 0, FD / 2]) { const P = L(x, z); const y = H(P[0], P[2]); this._kLog(K.wood, [P[0], y - 0.3, P[2]], [P[0], base, P[2]], 0.06, () => wood(0.85), 6); }
		  for (const z of [-FD / 2, 0, FD / 2]) this._kLog(K.wood, L(-FL / 2 - 0.3, z, base + 0.03), L(FL / 2 + 0.3, z, base + 0.03), 0.06, () => wood(0.95), 6);
		  for (let x = -FL / 2; x <= FL / 2; x += 0.22) { const j = (rnd() - 0.5) * 0.08; this._kBeam(K.wood, L(x + j, -FD / 2 - 0.15, base + 0.09), L(x - j, FD / 2 + 0.15, base + 0.09), 0.05, 0.03, wood(0.8 + rnd() * 0.3)); } // longers
		  for (let x = -FL / 2; x < FL / 2; x += 0.5 + rnd()) if (rnd() < 0.55) snowTop(L(x, -FD / 2, base + 0.1), fr.d(0.6 + rnd() * 0.8, 0, 0), fr.d(0, 0, FD), 0.07); }
		// --- slipway into the water and the capstan that hauled the boats up it ---
		{ const fr = this._kFrame(-38, 0, 0);
		  for (const x of [-0.7, 0.7]) { const A = fr.p(x, 0, -3.5), B = fr.p(x, 0, 3.5); this._kLog(K.wood, [A[0], H(A[0], A[2]) + 0.05, A[2]], [B[0], Math.min(H(B[0], B[2]), -0.4) + 0.05, B[2]], 0.1, () => wood(0.7), 6); }
		  for (let z = -3.2; z < 3.4; z += 0.9) { const A = fr.p(-1, 0, z), B = fr.p(1, 0, z), y = H((A[0] + B[0]) / 2, A[2]) + 0.02; this._kBeam(K.wood, [A[0], Math.max(y, -0.45), A[2]], [B[0], Math.max(y, -0.45), B[2]], 0.18, 0.08, wood(0.7)); }
		  const cx = -38, cz = -5.2, cy = H(cx, cz);
		  this._kLog(K.wood, [cx, cy - 0.2, cz], [cx, cy + 0.9, cz], 0.28, () => wood(0.75), 10);
		  this._kLog(K.wood, [cx, cy + 0.9, cz], [cx, cy + 1.0, cz], 0.36, () => wood(0.8), 10);
		  for (const a of [0, Math.PI / 2]) this._kBeam(K.wood, [cx - Math.cos(a) * 1.2, cy + 0.78, cz - Math.sin(a) * 1.2], [cx + Math.cos(a) * 1.2, cy + 0.78, cz + Math.sin(a) * 1.2], 0.08, 0.08, wood(0.85)); // capstan bars
		  this._kLog(K.rope, [cx, cy + 0.5, cz + 0.28], [cx, cy + 0.15, cz + 3], 0.025, () => [0.55, 0.47, 0.35], 5); // the hauling rope, slack in the snow
		  snowTop([cx - 0.36, cy + 1.0, cz - 0.36], [0.72, 0, 0], [0, 0, 0.72], 0.06); }
		// --- the twine store: a little shed for nets and gear, ochre, door shut with a stick ---
		{ const sx = -19, sz = -3.5, fr = this._kFrame(sx, sz, -12), W = 3.2, D = 4, WH = 2.3, y0 = Math.min(H(...fr.p(-W / 2, 0, -D / 2).filter((_, i) => i !== 1)), H(...fr.p(W / 2, 0, D / 2).filter((_, i) => i !== 1))) - 0.1;
		  const OC = [0.62, 0.42, 0.2], TR = [0.88, 0.86, 0.8];
		  for (let y = y0; y < y0 + WH; y += 0.2) { const k = 0.9 + rnd() * 0.15; this._kLBox(K.clap, fr, 0, y + 0.1, 0, W, 0.21, D, OC.map((v) => v * k)); }
		  for (let k = 0; k < 8; k++) { const t = k / 8, yh = y0 + WH + 1.1 * (1 - Math.abs(t * 2 - 1)); this._kLBox(K.clap, fr, -W / 2 + W * (t + 1 / 16), (y0 + WH + yh) / 2, D / 2 - 0.02, W / 8, Math.max(0.05, yh - y0 - WH), 0.06, OC); this._kLBox(K.clap, fr, -W / 2 + W * (t + 1 / 16), (y0 + WH + yh) / 2, -D / 2 + 0.02, W / 8, Math.max(0.05, yh - y0 - WH), 0.06, OC); }
		  const { cross, norm, sub } = ResettlingBlockout.KV;
		  for (const sg of [-1, 1]) { // roof planes: dark felt, overhanging, snow on each
		    const A = fr.p(sg * (W / 2 + 0.3), y0 + WH - 0.12, 0), B = fr.p(0, y0 + WH + 1.15, 0), Ax = norm(sub(B, A)), ln = Math.hypot(...sub(B, A)), Bx = norm(cross(fr.Z, Ax));
		    const up = Bx[1] < 0 ? mul(Bx, -1) : Bx;
		    this._kBox(K.wood, add(mul(add(A, B), 0.5), mul(up, 0.04)), Ax, up, fr.Z, ln / 2, 0.04, D / 2 + 0.3, [0.28, 0.26, 0.25]);
		    snowTop(add(add(A, mul(up, 0.09)), fr.d(0, 0, -D / 2 - 0.3)), sub(B, A), fr.d(0, 0, D + 0.6), 0.1); }
		  this._kLBox(K.paint, fr, 0.2, y0 + 0.95, D / 2 + 0.04, 0.9, 1.85, 0.06, [0.25, 0.32, 0.3]); // door
		  for (const x of [-0.27, 0.67]) this._kLBox(K.paint, fr, x, y0 + 0.95, D / 2 + 0.07, 0.08, 1.95, 0.04, TR);
		  this._kBeam(K.wood, fr.p(0.75, y0 + 0.9, D / 2 + 0.1), fr.p(1.2, y0 - 0.05, D / 2 + 0.9), 0.04, 0.04, wood(0.9)); // the stick holding it shut
		  this._kLBox(K.paint, fr, -W / 2 - 0.04, y0 + 1.5, 0.4, 0.06, 0.6, 0.7, [0.12, 0.14, 0.15]); this._kLBox(K.paint, fr, -W / 2 - 0.07, y0 + 1.5, 0.4, 0.04, 0.68, 0.78, TR); // side window
		  for (let k = 0; k < 4; k++) { const P = fr.p(W / 2 + 0.5, 0, -1.2 + k * 0.75); const y = H(P[0], P[2]); this._kLog(K.wood, [P[0], y, P[2]], [P[0], y + 0.75, P[2]], 0.28, () => (k % 2 ? [0.32, 0.3, 0.28] : [0.45, 0.34, 0.22]), 10); snowTop([P[0] - 0.25, y + 0.76, P[2] - 0.25], [0.5, 0, 0], [0, 0, 0.5], 0.05); } // barrels
		  { const e = new pc.Entity("shedCol"); this._root.addChild(e); e.setLocalPosition(sx, y0 + 1.3, sz); e.setLocalEulerAngles(0, -12, 0);
		    e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(W / 2, 1.3, D / 2) }); e.addComponent("rigidbody", { type: "static" }); } }
		// --- the winter's wood: a long split pile under its own snow, a sawhorse with the last junk of birch on it ---
		{ const fr = this._kFrame(-44, -10.5, 2), y = Math.min(H(-46, -10.5), H(-42, -10.5));
		  for (let row = 0; row < 4; row++) for (let x = -1.6 + row * 0.12; x < 1.6 - row * 0.12; x += 0.2) { const P0 = fr.p(x + (rnd() - 0.5) * 0.04, y + 0.1 + row * 0.18, -0.4), P1 = fr.p(x, y + 0.1 + row * 0.18, 0.4); this._kLog(K.wood, P0, P1, 0.09, () => (rnd() < 0.3 ? [0.66, 0.6, 0.5] : [0.48, 0.38, 0.28]), 6); }
		  snowTop(fr.p(-1.6, y + 0.82, -0.45), fr.d(3.2, 0, 0), fr.d(0, 0, 0.9), 0.1);
		  const sf = this._kFrame(-41.2, -8.6, 30), sy = H(-41.2, -8.6);
		  for (const x of [-0.45, 0.45]) for (const s2 of [-1, 1]) this._kBeam(K.wood, sf.p(x, sy - 0.1, s2 * 0.32), sf.p(x, sy + 0.8, -s2 * 0.08), 0.06, 0.06, wood(0.9), sf.X);
		  this._kLog(K.wood, sf.p(-0.9, sy + 0.78, 0), sf.p(0.9, sy + 0.78, 0), 0.12, () => [0.85, 0.83, 0.78], 8); }
		// --- a fence along the road edge, rails down in places, a gap where the path goes to the stages ---
		for (let x = -47; x <= -21; x += 2.2) { if (Math.abs(x + 37.6) < 1.6) continue; const z = -11.3 + 0.15 * Math.sin(x), lean = rnd() < 0.2 ? (rnd() - 0.5) * 0.25 : 0, top = post(x, z, 1.1, 0.06, lean);
		  if (x + 2.2 <= -21 && rnd() < 0.8 && Math.abs(x + 2.2 + 37.6) >= 1.6) for (const hy of [0.45, 0.95]) { if (rnd() < 0.15) continue; const z2 = -11.3 + 0.15 * Math.sin(x + 2.2); this._kBeam(K.wood, [x, H(x, z) + hy, z + 0.06], [x + 2.2, H(x + 2.2, z2) + hy, z2 + 0.06], 0.03, 0.09, wood(0.85)); } }
		// --- clothesline between two posts, a sheet and a work shirt frozen stiff on it ---
		{ const A = [-25.5, 0, -9.2], B = [-20.5, 0, -8.6], ya = post(A[0], A[2], 2.0, 0.07), yb = post(B[0], B[2], 2.0, 0.07);
		  const sag = (t) => [A[0] + (B[0] - A[0]) * t, ya - 0.05 + (yb - ya) * t - 0.25 * Math.sin(Math.PI * t), A[2] + (B[2] - A[2]) * t];
		  for (let k = 0; k < 10; k++) this._kBeam(K.rope, sag(k / 10), sag((k + 1) / 10), 0.012, 0.012, [0.8, 0.78, 0.72]);
		  for (const [t0, t1, h, col] of [[0.18, 0.42, 0.9, [0.92, 0.9, 0.86]], [0.6, 0.76, 0.62, [0.34, 0.42, 0.55]]]) { const P0 = sag(t0), P1 = sag(t1), n = [0, 0, 1];
		    this._kQuad(K.paint, [P0, P1, [P1[0], P1[1] - h, P1[2] + 0.04], [P0[0], P0[1] - h, P0[2] + 0.04]], [[0, 0], [1, 0], [1, 1], [0, 1]], col, n);
		    this._kQuad(K.paint, [P1, P0, [P0[0], P0[1] - h, P0[2] + 0.04], [P1[0], P1[1] - h, P1[2] + 0.04]], [[0, 0], [1, 0], [1, 1], [0, 1]], col.map((v) => v * 0.85), [0, 0, -1]); } }
	}
}
export class ResettlingHarbour extends ArrivalScript {
	static scriptName = "resettlingHarbour";
	initialize() {
		const R = (globalThis.__resettling = globalThis.__resettling || { pending: [] });
		this._reg = { name: "harbour", deps: [], build: "_sec_harbour", attach: (cls) => {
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
