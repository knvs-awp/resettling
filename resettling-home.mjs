// "Resettling" — home: our house: the outside and the whole interior, the path up from the road.
// Needs the core plugin (resettling-core.mjs, scriptName resettlingBlockout) in the same space: this file plugs its
// build code into the core when both are loaded, in any order, and the core builds it once its dependencies are up.
let ResettlingBlockout = null; // the core class, handed over when this section attaches
class Parts {

	static paintPine(g, w, h) { // knotty pine boards, run horizontally
		let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const B = 64;
		for (let y = 0; y < h; y += B) {
			const base = [205 + r() * 25, 150 + r() * 25, 95 + r() * 20];
			g.fillStyle = `rgb(${base.map(Math.round).join(",")})`; g.fillRect(0, y, w, B);
			for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(150,95,45,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const yy = y + r() * B; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 10, w * 0.7, yy + (r() - 0.5) * 10, w, yy + (r() - 0.5) * 6); g.stroke(); }
			for (let k = 0; k < 2; k++) { const kx = r() * w, ky = y + 10 + r() * (B - 20), rr = 3 + r() * 5;
				g.fillStyle = "rgba(110,60,25,0.75)"; g.beginPath(); g.ellipse(kx, ky, rr * 1.6, rr, 0, 0, 7); g.fill();
				g.strokeStyle = "rgba(140,80,35,0.35)"; for (let q = 1; q < 4; q++) { g.beginPath(); g.ellipse(kx, ky, rr * 1.6 + q * 5, rr + q * 3, 0, 0, 7); g.stroke(); } }
			g.fillStyle = "rgba(70,40,20,0.6)"; g.fillRect(0, y, w, 2); g.fillStyle = "rgba(255,230,190,0.25)"; g.fillRect(0, y + 2, w, 1);
		}
	}
	static paintFloor(g, w, h) { // dark old floorboards
		let s = 57; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const B = 64;
		for (let x = 0; x < w; x += B) {
			const b = [96 + r() * 25, 66 + r() * 18, 44 + r() * 12]; g.fillStyle = `rgb(${b.map(Math.round).join(",")})`; g.fillRect(x, 0, B, h);
			for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(40,25,15,${0.1 + r() * 0.15})`; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const xx = x + r() * B; g.moveTo(xx, 0); g.lineTo(xx + (r() - 0.5) * 6, h); g.stroke(); }
			g.fillStyle = "rgba(25,15,8,0.8)"; g.fillRect(x, 0, 2, h);
			const cut = r() * h; g.fillRect(x, cut, B, 2);
			for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(160,120,80,0.12)"; g.fillRect(x + r() * B, r() * h, 10 + r() * 20, 30 + r() * 80); } // worn paths
		}
	}
	static paintRug(g, w, h) { // braided oval rug
		g.clearRect(0, 0, w, h);
		const C = ["#7a3a32", "#3d5a78", "#8a7a52", "#4f6a42", "#b8a888", "#6a4a62", "#a65a3a"];
		let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		for (let k = 0; k < 26; k++) {
			const f = 1 - k / 26; g.lineWidth = 9;
			g.strokeStyle = C[(k * 3 + Math.floor(r() * 2)) % C.length];
			g.beginPath(); g.ellipse(w / 2, h / 2, (w / 2 - 6) * f, (h / 2 - 6) * f, 0, 0, 7); g.stroke();
			g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 1.5;
			for (let a = 0; a < 6.283; a += 0.08) { const x = w / 2 + Math.cos(a) * (w / 2 - 6) * f, y = h / 2 + Math.sin(a) * (h / 2 - 6) * f; g.beginPath(); g.moveTo(x - 2, y - 3); g.lineTo(x + 2, y + 3); g.stroke(); }
		}
		g.fillStyle = C[4]; g.beginPath(); g.ellipse(w / 2, h / 2, 40, 18, 0, 0, 7); g.fill();
	}
	static paintDoily(g, w, h) { // crocheted: close rings of thread, a picot edge
		g.clearRect(0, 0, w, h); g.fillStyle = "rgba(245,242,232,1)";
		for (let y = 0; y < h; y += 6) for (let x = (y / 6 % 2) * 3; x < w; x += 6) { g.beginPath(); g.arc(x + 3, y + 3, 2.4, 0, 7); g.fill(); }
		g.fillStyle = "rgba(0,0,0,1)"; g.globalCompositeOperation = "destination-out"; for (let y = 12; y < h; y += 24) for (let x = 12; x < w; x += 24) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
		g.globalCompositeOperation = "source-over"; g.fillStyle = "rgba(245,242,232,1)"; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
	}
	static paintLace(g, w, h) { // 256 x 512, one curtain drop: a fine sheer net, a small sprig pattern, a hem at the top, a scalloped edge at the bottom
		g.clearRect(0, 0, w, h);
		g.fillStyle = "rgba(246,243,234,0.38)"; g.fillRect(0, 0, w, h - 26); // the net itself, mostly see-through
		g.fillStyle = "rgba(255,253,246,0.22)"; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h - 26); for (let y = 0; y < h - 26; y += 4) g.fillRect(0, y, w, 1); // mesh
		g.fillStyle = "rgba(250,248,240,0.75)";
		for (let y = 40, row = 0; y < h - 50; y += 46, row++) for (let x = (row % 2) * 32 + 16; x < w; x += 64) { // little sprigs, staggered
			for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; g.beginPath(); g.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4, 2.2, a, 0, 7); g.fill(); }
			g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
		g.fillStyle = "rgba(250,248,240,0.85)"; g.fillRect(0, 0, w, 10); // hem + rod pocket
		for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, h - 26); g.quadraticCurveTo(x + 16, h - 2, x + 32, h - 26); g.fill(); } // scallops
		g.fillRect(0, h - 30, w, 5);
	}


	// ---------- OUR HOUSE: the last lit one. A one-storey outport bungalow in old red clapboard. You come in the back
	// way like everybody does: the porch (boots, coats, woodbox), then the kitchen (cookstove with the kettle on, the
	// daybed, the table by the window), the front room nobody sits in (chesterfield, the TV, the china cabinet, the
	// pictures, some already down), a short hall, and the bedroom, mostly packed. Boxes everywhere. ----------
	_buildHome(x, z, yaw) {
		const K = this._newKit(), rnd = K.rnd, { add, sub, mul, norm, cross } = ResettlingBlockout.KV, cl = (v) => Math.min(1, Math.max(0, v));
		const G = () => ({ p: [], n: [], uv: [], c: [], i: [] });
		const IN = { pine: G(), rose: G(), stripe: G(), lino: G(), floor: G(), rug: G(), runner: G(), pics: G(), lace: G(), doily: G(), cloth: G(), glass: G(), glassDark: G(),
					 quilt: G(), afghan: G(), oil: G(), card: G(), mirror: G(), glow: G(), varnish: G(), china: G(), metal: G(), fabric: G(), news: G(), art: G(), shade: G(), mail: G() };
		const fr = this._kFrame(x, z, yaw), L = (a, y, c) => fr.p(a, y, c), O = L(0, 0, 0);
		const Hl = (a, c) => { const P = L(a, 0, c); return this._H(P[0], P[2]); };
		const HW = 4.5, HD = 3.75, T = 0.16, PT = 0.1, F = this._H(x, z, true) + 0.35, CEIL = F + 2.45, E = F + 2.75, RIDGE = E + 2.25;
		const PX = 6.7, PZ0 = 0, PZ1 = 3.0, PE = F + 2.2, PCEIL = F + 2.05, PIN = F + 2.6; // porch: outer edge, depth, eave, ceiling, roof at the house wall
		let gmin = 1e9; for (let a = -HW - 1; a <= PX + 1; a += 0.75) for (let c = -HD - 1; c <= HD + 2; c += 0.75) gmin = Math.min(gmin, Hl(a, c));
		const RED = (P) => { const k = (0.84 + 0.16 * cl((P[1] - F) / 1.8)) * (0.93 + 0.1 * this._fbm(P[0] * 0.8, P[1] * 1.3 + P[2] * 0.8)); return [0.55 * k, 0.21 * k, 0.17 * k]; };
		const TRIM = [0.9, 0.89, 0.84], WHITE = [0.88, 0.87, 0.83], BLACK = [0.07, 0.07, 0.08], CHROME = [0.8, 0.81, 0.82], BRASS = [0.72, 0.58, 0.3];
		const WOODC = [0.5, 0.33, 0.2], DARKW = [0.36, 0.22, 0.13], PINEW = [0.66, 0.46, 0.27], CAB = [0.9, 0.78, 0.42];
		const uo = rnd() * 3, vo = rnd(), colliders = [], colBox = (P, A, hx, hy, hz) => colliders.push([P, A, hx, hy, hz]);
		// which room a plan point is in
		const room = (a, c) => (a > HW ? (a < PX && c > PZ0 && c < PZ1 ? "porch" : "out") : a < -HW || c > HD || c < -HD ? "out" : a < -0.4 ? (c > -0.05 ? "front" : "bed") : "kit");
		const SURF = { kit: [IN.pine, [1, 1, 1]], porch: [IN.pine, [0.58, 0.7, 0.66]], front: [IN.rose, [0.86, 0.86, 0.86]], bed: [IN.stripe, [0.86, 0.86, 0.86]], hall: [IN.stripe, [0.78, 0.8, 0.74]] };
		const LIT = { kit: 1, front: 1, porch: 1 };
		// ---- little geometry helpers ----
		const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
		const pos = (g, k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]];
		// rounded box (superellipsoid) centred at C on axes X, Y, Z; e small = boxy, 1 = egg
		const rbw = (g, C, X, Y, Z, hx, hy, hz, col, e = 0.3, nu = 16, nv = 10) => {
			nu = Math.round(nu * 1.75); nv = Math.round(nv * 1.75); // smoother silhouettes
			const rows = [];
			for (let j = 0; j <= nv; j++) {
				const th = -Math.PI / 2 + Math.PI * j / nv, ct = Math.cos(th), st = Math.sin(th), row = [];
				for (let i = 0; i <= nu; i++) {
					const ph = 2 * Math.PI * i / nu, Pw = add(add(add(C, mul(X, hx * pw(ct, e) * pw(Math.cos(ph), e))), mul(Y, hy * pw(st, e))), mul(Z, hz * pw(ct, e) * pw(Math.sin(ph), e)));
					row.push(this._kv(g, Pw, [i / nu * 2, j / nv], typeof col === "function" ? col(Pw) : col));
				}
				rows.push(row);
			}
			for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
				const A0 = rows[j][i], B0 = rows[j][i + 1], C0 = rows[j + 1][i + 1], D0 = rows[j + 1][i], q = j === 0 ? [C0, D0, A0, B0] : [A0, B0, C0, D0];
				const m = q.map((k) => pos(g, k)), mid = [0, 1, 2].map((k) => (m[0][k] + m[1][k] + m[2][k] + m[3][k]) / 4);
				this._kf(g, q, sub(mid, C));
			}
		};
		const rb = (g, f, a, y, c, hx, hy, hz, col, e, nu, nv) => rbw(g, f.p(a, y, c), f.X, f.Y, f.Z, hx, hy, hz, col, e, nu, nv);
		const bx = (g, f, a, y, c, w, h, d, col) => this._kLBox(g, f, a, y, c, w, h, d, col);
		// turned profiles get a Catmull-Rom point between every pair, so legs and pots read as turned, not stacked cones
		const refine = (prof) => { if (prof.length < 3) return prof; const out = [], q = (k) => prof[Math.max(0, Math.min(prof.length - 1, k))];
			for (let k = 0; k < prof.length - 1; k++) { out.push(prof[k]); const p0 = q(k - 1), p1 = q(k), p2 = q(k + 1), p3 = q(k + 2);
				if (Math.abs(p2[1] - p1[1]) < 0.004) continue; // keep flat steps crisp
				out.push([0, 1].map((m) => Math.max(0, (-p0[m] + 9 * p1[m] + 9 * p2[m] - p3[m]) / 16))); }
			out.push(prof[prof.length - 1]); return out; };
		const lathe = (g, f, a, c, prof, seg, col) => { const P = f.p(a, 0, c); this._kLathe(g, P[0], P[2], refine(prof), Math.max(16, seg * 2), typeof col === "function" ? col : () => col); };
		const log = (g, P0, P1, r, col, seg = 8) => this._kLog(g, P0, P1, r, typeof col === "function" ? col : () => col, Math.max(10, seg * 2), 1, true);
		// tube along a path with a radius that can taper (spouts, handles, wire)
		const tube = (g, pts, rf, col, seg = 14, caps = true) => {
			const rows = [], n = pts.length;
			for (let k = 0; k < n; k++) {
				const T = norm(sub(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])), up = Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], S1 = norm(cross(T, up)), S2 = cross(T, S1), r = rf(k / (n - 1)), row = [];
				for (let q = 0; q <= seg; q++) { const an = q / seg * Math.PI * 2, D = add(mul(S1, Math.cos(an)), mul(S2, Math.sin(an))), Pw = add(pts[k], mul(D, r)); row.push(this._kv(g, Pw, [k / n, q / seg], typeof col === "function" ? col(Pw) : col)); }
				rows.push(row);
			}
			for (let k = 0; k < n - 1; k++) for (let q = 0; q < seg; q++) { const m = [rows[k][q], rows[k][q + 1], rows[k + 1][q + 1], rows[k + 1][q]].map((id) => pos(g, id)), c = mul(add(add(m[0], m[1]), add(m[2], m[3])), 0.25), ax = mul(add(pts[k], pts[k + 1]), 0.5); this._kf(g, [rows[k][q], rows[k][q + 1], rows[k + 1][q + 1], rows[k + 1][q]], sub(c, ax)); }
			if (caps) for (const [k, dir] of [[0, sub(pts[0], pts[1])], [n - 1, sub(pts[n - 1], pts[n - 2])]]) { const ctr = this._kv(g, pts[k], [0, 0], typeof col === "function" ? col(pts[k]) : col); for (let q = 0; q < seg; q++) this._kf(g, [ctr, rows[k][q], rows[k][q + 1]], dir); }
		};
		const bez = (P0, P1, P2, P3, n = 16) => { const out = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push(add(add(mul(P0, u * u * u), mul(P1, 3 * u * u * t)), add(mul(P2, 3 * u * t * t), mul(P3, t * t * t)))); } return out; };
		// a flat quad cut into a fine grid, so baked shading (contact shadows) has vertices to land on
		const subQuad = (g, Ps, UVs, col, N, cell = 0.15) => {
			const nu = Math.max(1, Math.ceil(Math.hypot(...sub(Ps[1], Ps[0])) / cell)), nv = Math.max(1, Math.ceil(Math.hypot(...sub(Ps[3], Ps[0])) / cell)), ids = [];
			const lerp = (A, B, t) => A.map((v, m) => v + (B[m] - v) * t);
			for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, Pw = lerp(lerp(Ps[0], Ps[1], u), lerp(Ps[3], Ps[2], u), v), Uv = lerp(lerp(UVs[0], UVs[1], u), lerp(UVs[3], UVs[2], u), v); ids.push(this._kv(g, Pw, Uv, typeof col === "function" ? col(Pw) : col)); }
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; this._kf(g, [ids[a], ids[a + nv + 1], ids[a + nv + 2], ids[a + 1]], N); }
		};
		const sf = (a, c, yl = 0) => { const P = L(a, 0, c); return this._kFrame(P[0], P[2], yaw + yl); };
		const fcol = (f, a, y, c, hx, hy, hz) => colBox(f.p(a, y, c), f.X, hx, hy, hz);
		const H0 = sf(0, 0, 0);
		// cloth laid over a rectangle (local a0..a1, c0..c1 at height top), rolling over the edges and hanging down
		const drape = (g, f, a0, c0, a1, c1, top, hang, col, uvs = 0.5, step = 0.07, sides = [1, 1, 1, 1]) => {
			const r0 = 0.035, arc = r0 * Math.PI / 2, ex = [sides[0] ? hang + arc : 0, sides[1] ? hang + arc : 0, sides[2] ? hang + arc : 0, sides[3] ? hang + arc : 0];
			const U0 = a0 - ex[0], U1 = a1 + ex[1], W0 = c0 - ex[2], W1 = c1 + ex[3], nu = Math.ceil((U1 - U0) / step), nv = Math.ceil((W1 - W0) / step), ids = [];
			for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
				const u = U0 + (U1 - U0) * i / nu, w = W0 + (W1 - W0) * j / nv;
				const ox = u < a0 ? u - a0 : u > a1 ? u - a1 : 0, oz = w < c0 ? w - c0 : w > c1 ? w - c1 : 0, dd = Math.hypot(ox, oz);
				let out = 0, down = 0;
				if (dd > 0) {
					if (dd < arc) { const t = dd / r0; out = r0 * Math.sin(t); down = r0 * (1 - Math.cos(t)); }
					else { out = r0 + 0.03 * Math.min(1, (dd - arc) / hang) + 0.012 * Math.sin((u + w) * 17) * Math.min(1, (dd - arc) * 6); down = r0 + (dd - arc); }
				}
				const dx = dd > 0 ? ox / dd : 0, dz = dd > 0 ? oz / dd : 0, bump = dd === 0 ? 0.005 * Math.sin(u * 9 + 1) * Math.sin(w * 7) : 0;
				ids.push(this._kv(g, f.p(u - ox + dx * out, top - down + bump, w - oz + dz * out), [u / uvs, w / uvs], col));
			}
			const id = (i, j) => ids[i * (nv + 1) + j];
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); g.i.push(a, d, c, a, c, b); }
		};
		// ---- picture frames: moulding, mat, the photo (cropped to the frame's shape) ----
		const MOULD = { gilt: [0.66, 0.52, 0.24], dark: [0.26, 0.16, 0.1], black: [0.1, 0.09, 0.09], light: [0.62, 0.46, 0.3], white: [0.88, 0.86, 0.8] };
		const pic = (C, Nw, w, h, cell, mould = "dark", mat = 0.03, Uw = [0, 1, 0], art = null) => {
			const Aw = norm(cross(mul(Nw, -1), Uw)), at = (u, v, o) => add(add(add(C, mul(Aw, u)), mul(Uw, v)), mul(Nw, o));
			const fw = mould === "none" ? 0 : 0.035;
			if (fw) {
				const m = MOULD[mould], hi = m.map((v) => Math.min(1, v * 1.35 + 0.05));
				const bar = (u0, v0, u1, v1, wd, dp, col) => this._kBeam(K.paint, at(u0, v0, dp / 2), at(u1, v1, dp / 2), wd, dp, col, Nw);
				bar(-w / 2, h / 2 - fw / 2, w / 2, h / 2 - fw / 2, fw, 0.03, m); bar(-w / 2, -h / 2 + fw / 2, w / 2, -h / 2 + fw / 2, fw, 0.03, m);
				bar(-w / 2 + fw / 2, -h / 2 + fw, -w / 2 + fw / 2, h / 2 - fw, fw, 0.03, m); bar(w / 2 - fw / 2, -h / 2 + fw, w / 2 - fw / 2, h / 2 - fw, fw, 0.03, m);
				const i2 = fw + 0.005;
				bar(-w / 2 + fw, h / 2 - i2, w / 2 - fw, h / 2 - i2, 0.01, 0.018, hi); bar(-w / 2 + fw, -h / 2 + i2, w / 2 - fw, -h / 2 + i2, 0.01, 0.018, hi);
				bar(-w / 2 + i2, -h / 2 + fw, -w / 2 + i2, h / 2 - fw, 0.01, 0.018, hi); bar(w / 2 - i2, -h / 2 + fw, w / 2 - i2, h / 2 - fw, 0.01, 0.018, hi);
				this._kQuad(K.paint, [at(-w / 2 + fw, h / 2 - fw, 0.006), at(w / 2 - fw, h / 2 - fw, 0.006), at(w / 2 - fw, -h / 2 + fw, 0.006), at(-w / 2 + fw, -h / 2 + fw, 0.006)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.9, 0.87, 0.78], Nw);
			}
			const pwd = w / 2 - fw - (fw ? mat : 0), phg = h / 2 - fw - (fw ? mat : 0), ar = pwd / phg, d = 0.242;
			const uw = ar < 1 ? d * ar : d, uh = ar < 1 ? d : d / ar, c0 = (cell % 4) * 0.25 + 0.004 + (d - uw) / 2, r0 = Math.floor(cell / 4) * 0.25 + 0.004 + (d - uh) / 2;
			if (art) { this._kQuad(IN.art, [at(-pwd, phg, 0.01), at(pwd, phg, 0.01), at(pwd, -phg, 0.01), at(-pwd, -phg, 0.01)], [[art[0], art[1]], [art[2], art[1]], [art[2], art[3]], [art[0], art[3]]], [1, 1, 1], Nw); return; }
			this._kQuad(IN.pics, [at(-pwd, phg, 0.01), at(pwd, phg, 0.01), at(pwd, -phg, 0.01), at(-pwd, -phg, 0.01)], [[c0, r0], [c0 + uw, r0], [c0 + uw, r0 + uh], [c0, r0 + uh]], [1, 1, 1], Nw);
		};
		const wallPic = (a, y, c, nx, nz, w, h, cell, mould, mat) => { const N = fr.d(nx, 0, nz); pic(add(L(a, y, c), mul(N, 0.002)), N, w, h, cell, mould, mat); };
		const standPic = (f, a, y, c, w, h, cell, mould = "dark", yl = 0) => { // a frame standing on a shelf or dresser, leaning back on its strut
			const r = yl * Math.PI / 180, Nz = norm(add(mul(f.Z, Math.cos(r)), mul(f.X, Math.sin(r)))), tl = 0.2;
			const Nw = norm(add(mul(Nz, Math.cos(tl)), [0, Math.sin(tl), 0])), Uw = norm(add([0, Math.cos(tl), 0], mul(Nz, -Math.sin(tl)))), B0 = f.p(a, y, c);
			pic(add(B0, mul(Uw, h / 2)), Nw, w, h, cell, mould, 0.02, Uw);
			log(K.paint, add(B0, add(mul(Uw, h * 0.55), mul(Nw, -0.005))), add(B0, mul(Nz, -h * 0.28)), 0.006, MOULD[mould] || DARKW, 4);
		};
		// ---- cardboard boxes: labelled in marker, taped, or open with things wrapped in newspaper ----
		const LABEL = { plain: 0, KITCHEN: 1, DISHES: 2, "FRONT ROOM": 3, BEDROOM: 4, FRAGILE: 5, PHOTOS: 7 };
		const cardBox = (a, y, c, w, h, d, label = "plain", open = false, rot = 0, solid = true) => {
			const P0 = L(a, 0, c), bf = this._kFrame(P0[0], P0[2], yaw + rot), tint = 0.86 + 0.18 * rnd(), col = [tint, tint * 0.98, tint * 0.95];
			const cell = (k) => { const u0 = (k % 4) * 0.25, v0 = Math.floor(k / 4) * 0.5; return [[u0 + 0.004, v0 + 0.008], [u0 + 0.246, v0 + 0.008], [u0 + 0.246, v0 + 0.492], [u0 + 0.004, v0 + 0.492]]; };
			const hx = w / 2, hz = d / 2, yb = y, yt = y + h, q = (Ps, k, N) => this._kQuad(IN.card, Ps, cell(k), col, N), Q = (u, yy, v) => bf.p(u, yy, v), lab = LABEL[label] ?? 0;
			q([Q(-hx, yt, hz), Q(hx, yt, hz), Q(hx, yb, hz), Q(-hx, yb, hz)], lab, bf.Z);
			q([Q(hx, yt, -hz), Q(-hx, yt, -hz), Q(-hx, yb, -hz), Q(hx, yb, -hz)], lab === 2 ? 5 : 0, mul(bf.Z, -1));
			q([Q(hx, yt, hz), Q(hx, yt, -hz), Q(hx, yb, -hz), Q(hx, yb, hz)], 0, bf.X);
			q([Q(-hx, yt, -hz), Q(-hx, yt, hz), Q(-hx, yb, hz), Q(-hx, yb, -hz)], 0, mul(bf.X, -1));
			if (!open) q([Q(-hx, yt, -hz), Q(hx, yt, -hz), Q(hx, yt, hz), Q(-hx, yt, hz)], 6, [0, 1, 0]);
			else {
				this._kQuad(K.paint, [Q(-hx + 0.01, yt - 0.07, -hz + 0.01), Q(hx - 0.01, yt - 0.07, -hz + 0.01), Q(hx - 0.01, yt - 0.07, hz - 0.01), Q(-hx + 0.01, yt - 0.07, hz - 0.01)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.16, 0.12, 0.09], [0, 1, 0]);
				const flap = (A1, A2, out, len) => { const lift = [0, len * 0.45, 0], B1 = add(add(A1, mul(out, len * 0.88)), lift), B2 = add(add(A2, mul(out, len * 0.88)), lift); this._kQuad(IN.card, [A1, A2, B2, B1], cell(0), col, add(out, [0, 1, 0])); };
				flap(Q(-hx, yt, hz), Q(hx, yt, hz), bf.Z, hz * 0.95); flap(Q(hx, yt, -hz), Q(-hx, yt, -hz), mul(bf.Z, -1), hz * 0.95);
				flap(Q(hx, yt, hz), Q(hx, yt, -hz), bf.X, hx * 0.8); flap(Q(-hx, yt, -hz), Q(-hx, yt, hz), mul(bf.X, -1), hx * 0.8);
				for (let k = 0; k < 5; k++) rbw(K.paint, Q((rnd() - 0.5) * (w - 0.16), yt - 0.05 + rnd() * 0.04, (rnd() - 0.5) * (d - 0.16)), bf.X, [0, 1, 0], bf.Z, 0.06 + rnd() * 0.03, 0.045, 0.06 + rnd() * 0.03, [0.8, 0.79, 0.74].map((v) => v * (0.9 + 0.1 * rnd())), 0.75, 8, 5);
			}
			if (solid) colBox(Q(0, y + h / 2, 0), bf.X, hx, h / 2, hz);
		};
		// ---- a wall along a->b in plan. face A sits on the line and faces n; face B is t behind it and faces -n.
		// holes: [u0, u1, y0, y1, kind] with kind win / door. each face is clapboard outside, else that room's finish. ----
		const winQ = [];
		const wall = (ax, az, bx2, bz2, nx, nz, t, holes, top, cuts0 = []) => {
			const len = Math.hypot(bx2 - ax, bz2 - az), dx = (bx2 - ax) / len, dz = (bz2 - az) / len;
			const P = (u, y, off) => L(ax + dx * u + nx * off, y, az + dz * u + nz * off), A = fr.d(dx, 0, dz), N = fr.d(nx, 0, nz);
			const side = (u, off, s) => room(ax + dx * u + nx * (off + s * 0.3), az + dz * u + nz * (off + s * 0.3));
			const wu = (Pw) => { const dd = sub(Pw, O); return dd[0] * A[0] + dd[2] * A[2]; };
			const cuts = [0, len, ...cuts0]; for (const h of holes) cuts.push(h[0], h[1]);
			const us = [...new Set(cuts.map((v) => Math.round(v * 1000) / 1000))].filter((v) => v >= 0 && v <= len + 1e-6).map((v) => Math.min(v, len)).sort((p, q) => p - q); // tolerance: float drift once dropped a whole wall
			const face = (u0, u1, y0, y1, off, s) => {
				const r = side((u0 + u1) / 2, off, s), Nf = mul(N, s);
				const q = (ya, yb, g, col, uvf) => {
					if (yb - ya < 0.005) return;
					const Ps = s > 0 ? [P(u0, yb, off), P(u1, yb, off), P(u1, ya, off), P(u0, ya, off)] : [P(u1, yb, off), P(u0, yb, off), P(u0, ya, off), P(u1, ya, off)];
					this._kQuad(g, Ps, Ps.map(uvf), col, Nf);
				};
				const clapUV = (Pw) => [wu(Pw) + uo, (RIDGE - Pw[1]) / 2 + vo];
				if (r === "out") { q(y0, y1, K.clap, RED, clapUV); return; }
				const [g, col] = SURF[r], sc = g === IN.pine ? 2 : 0.7, ceil = r === "porch" ? PCEIL : CEIL;
				q(Math.max(y0, F), Math.min(y1, ceil), g, col, (Pw) => [wu(Pw) / sc, Pw[1] / sc]);
				if (r === "porch" && s > 0 && off === 0) q(Math.max(y0, PIN - 0.05), y1, K.clap, RED, clapUV); // the house wall above the porch roof
				if (y0 <= F + 0.01) this._kBox(K.paint, P((u0 + u1) / 2, F + 0.06, off + s * 0.012), A, [0, 1, 0], N, (u1 - u0) / 2, 0.06, 0.012, g === IN.pine ? PINEW.map((v) => v * 0.8) : WHITE);
			};
			for (let k = 0; k < us.length - 1; k++) {
				const u0 = us[k], u1 = us[k + 1], um = (u0 + u1) / 2, h = holes.find((q) => um > q[0] && um < q[1]);
				const spans = h ? [[F - 0.15, h[2]], [h[3], top]] : [[F - 0.15, top]];
				for (const [y0, y1] of spans) {
					if (y1 - y0 < 0.005) continue;
					face(u0, u1, y0, y1, 0, 1); face(u0, u1, y0, y1, -t, -1);
					colBox(P(um, (y0 + y1) / 2, -t / 2), A, (u1 - u0) / 2, (y1 - y0) / 2, t / 2);
				}
			}
			for (const [u0, u1, y0, y1, kind, mull] of holes) {
				const rv = (a, b, nn) => this._kQuad(K.paint, [P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], -t), P(a[0], a[1], -t)], [[0, 0], [1, 0], [1, 1], [0, 1]], TRIM, nn);
				rv([u0, y1], [u0, y0], A); rv([u1, y0], [u1, y1], mul(A, -1)); rv([u1, y1], [u0, y1], [0, -1, 0]);
				if (kind === "win") rv([u0, y0], [u1, y0], [0, 1, 0]);
				const rIn = [side((u0 + u1) / 2, 0, 1), side((u0 + u1) / 2, -t, -1)];
				for (const s of [1, -1]) {
					const off = s > 0 ? 0 : -t, r = rIn[s > 0 ? 0 : 1], ext = r === "out", cw = ext ? 0.11 : 0.085;
					const cc = ext ? TRIM : SURF[r][0] === IN.pine ? PINEW : WHITE;
					const b = (u, y, lu, ly, dep, col) => this._kBox(K.paint, P(u, y, off + s * dep / 2), A, [0, 1, 0], N, lu / 2, ly / 2, dep / 2, col);
					const ya = kind === "win" ? y0 - 0.05 : y0;
					b(u0 - cw / 2, (ya + y1 + cw) / 2, cw, y1 + cw - ya, 0.025, cc); b(u1 + cw / 2, (ya + y1 + cw) / 2, cw, y1 + cw - ya, 0.025, cc);
					b((u0 + u1) / 2, y1 + cw / 2, u1 - u0 + 2 * cw + 0.02, cw, 0.03, cc);
					if (ext) b((u0 + u1) / 2, y1 + cw + 0.03, u1 - u0 + 2 * cw + 0.12, 0.05, 0.06, cc);
					if (kind === "win") {
						b((u0 + u1) / 2, y0 - 0.025, u1 - u0 + 2 * cw + 0.08, 0.05, ext ? 0.07 : 0.09, cc);
						if (!ext) b((u0 + u1) / 2, y0 - 0.11, u1 - u0 + 2 * cw, 0.08, 0.02, cc);
					}
				}
				if (kind !== "win") continue;
				// sashes (two-over-two), glass, snow on the outside sill, curtains inside
				const inside = rIn[0] === "out" ? rIn[1] : rIn[0], sIn = rIn[0] === "out" ? -1 : 1, mid = -t / 2;
				const sb = (u, y, lu, ly) => this._kBox(K.paint, P(u, y, mid), A, [0, 1, 0], N, lu / 2, ly / 2, 0.02, WHITE);
				const parts = mull ? [[u0, (u0 + u1) / 2 - 0.04], [(u0 + u1) / 2 + 0.04, u1]] : [[u0, u1]];
				if (mull) sb((u0 + u1) / 2, (y0 + y1) / 2, 0.08, y1 - y0);
				for (const [pa, pb] of parts) {
					const ym = (y0 + y1) / 2;
					sb(pa + 0.025, ym, 0.05, y1 - y0); sb(pb - 0.025, ym, 0.05, y1 - y0); sb((pa + pb) / 2, y1 - 0.025, pb - pa, 0.05); sb((pa + pb) / 2, y0 + 0.03, pb - pa, 0.06);
					sb((pa + pb) / 2, ym, pb - pa, 0.06); sb((pa + pb) / 2, ym, 0.025, y1 - y0);
				}
				const gl = LIT[inside] ? IN.glass : IN.glassDark;
				this._kQuad(gl, [P(u0, y1, mid), P(u1, y1, mid), P(u1, y0, mid), P(u0, y0, mid)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], N);
				const oN = mul(N, -sIn), oOff = sIn > 0 ? -t : 0, So = P(u0 - 0.14, y0, oOff + (sIn > 0 ? 0 : 0)), Uu = sub(P(u1 + 0.14, y0, oOff), So);
				if (inside !== "porch") this._kSnow(K.snow, add(So, mul(oN, 0.0)), Uu, mul(oN, 0.13), [0, 1, 0], 5, 1, (s2) => 0.02 + 0.03 * this._fbm(So[0] * 7 + s2 * 3, So[2] * 7));
				winQ.push({ P, A, N, u0, u1, y0, y1, inside, offIn: sIn > 0 ? 0 : -t, sIn });
			}
		};
		// curtains: pleated panels hanging from a rod on the room side of each window
		const pleat = (Pf, ua, ub, ytop, ybot, offF, g, col, folds, lace) => {
			const nu = folds * 4, nv = 4, ids = [];
			for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
				const s = i / nu, tt = j / nv, uu = ua + (ub - ua) * s, wav = 0.022 * Math.sin(s * folds * Math.PI * 2) * (0.7 + 0.3 * tt);
				ids.push(this._kv(g, Pf(uu, ytop - (ytop - ybot) * tt, offF(wav)), lace ? [(uu - ua) / 0.5, tt] : [uu, tt], col));
			}
			const id = (i, j) => ids[i * (nv + 1) + j];
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) g.i.push(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i + 1, j));
		};
		const dressWindows = () => {
			for (const W of winQ) {
				if (W.inside === "porch") continue;
				const { P, u0, u1, y0, y1, offIn, sIn } = W, off = (o) => offIn + sIn * (0.06 + o), top = y1 + 0.13, rodC = W.inside === "kit" ? CHROME : BRASS;
				log(K.paint, P(u0 - 0.22, top + 0.03, off(0.02)), P(u1 + 0.22, top + 0.03, off(0.02)), 0.011, rodC, 6);
				if (W.inside === "kit") {
					pleat(P, u0 - 0.15, u0 + 0.2, top, y0 - 0.02, off, IN.lace, [1, 1, 1], 3, true); pleat(P, u1 - 0.2, u1 + 0.15, top, y0 - 0.02, off, IN.lace, [1, 1, 1], 3, true);
					pleat(P, u0 - 0.1, u1 + 0.1, top, top - 0.24, (o) => off(o * 0.5 + 0.015), IN.lace, [1, 1, 1], 8, true); // valance
				} else if (W.inside === "front") {
					pleat(P, u0 - 0.05, u1 + 0.05, top - 0.02, y0 - 0.03, (o) => off(o * 0.2 - 0.03), IN.lace, [1, 1, 1], 9, true);
					pleat(P, u0 - 0.38, u0 + 0.12, top, F + 0.05, off, IN.cloth, [0.62, 0.38, 0.36], 4); pleat(P, u1 - 0.12, u1 + 0.38, top, F + 0.05, off, IN.cloth, [0.62, 0.38, 0.36], 4);
				} else {
					pleat(P, u0 - 0.2, u0 + 0.18, top, y0 - 0.15, off, IN.cloth, [0.74, 0.7, 0.52], 3); pleat(P, u1 - 0.18, u1 + 0.2, top, y0 - 0.15, off, IN.cloth, [0.74, 0.7, 0.52], 3);
				}
			}
		};
		// ---------- shell ----------
		const WY0 = F + 0.9, WY1 = F + 2.15;
		wall(-HW, HD, HW, HD, 0, 1, T, [[1.0, 2.8, WY0, WY1, "win", 1], [6.0, 7.2, WY0, WY1, "win"]], E, [4.05, 4.15]); // front: front room (double), kitchen
		wall(HW, -HD, -HW, -HD, 0, -1, T, [[0.5, 1.45, F + 1.15, WY1, "win"], [6.8, 7.8, WY0, WY1, "win"]], E, [3.7, 3.8, 4.85, 4.95]); // back: over the sink, bedroom
		wall(HW, HD, HW, -HD, 1, 0, T, [[2.0, 2.85, F, F + 2.02, "door"]], E, [0.75, 3.75]); // right: door to the porch
		wall(-HW, -HD, -HW, HD, -1, 0, T, [[1.45, 2.45, WY0, WY1, "win"], [4.3, 5.2, WY0, WY1, "win"]], E, [3.65, 3.75]); // left: bedroom, front room
		wall(-0.35, -HD + T, -0.35, HD - T, 1, 0, PT, [[1.09, 1.99, F, F + 2.02, "door"], [4.89, 5.79, F, F + 2.02, "door"]], CEIL, [HD - T]); // kitchen | front room + bedroom (split where the rooms meet, so each side gets its own paper)
		wall(-HW + T, 0, -0.45, 0, 0, 1, PT, [], CEIL);                         // front room | bedroom
		wall(HW, PZ1, PX, PZ1, 0, 1, 0.12, [[0.85, 1.7, F, F + 1.97, "door"]], PE); // porch front with the outside door
		wall(PX, PZ1, PX, PZ0, 1, 0, 0.12, [[1.2, 2.0, F + 1.0, F + 1.75, "win"]], PE);
		wall(PX, PZ0, HW, PZ0, 0, -1, 0.12, [], PE);
		for (const [a, c] of [[-HW, -HD], [HW, -HD], [-HW, HD], [HW, HD], [PX, PZ0], [PX, PZ1]]) this._kLBox(K.paint, fr, a, (F + (a > HW ? PE : E)) / 2 - 0.08, c, 0.18, (a > HW ? PE : E) - F + 0.16, 0.18, TRIM, "y");
		// gables, roof, snow
		for (const nx of [-1, 1]) { const Q = (c, y) => L(nx * HW, y, c), U = (c, y) => [c + uo, (RIDGE - y) / 2 + vo]; this._kQuad(K.clap, [Q(-HD, E), Q(HD, E), Q(0, RIDGE)], [U(-HD, E), U(HD, E), U(0, RIDGE)], RED, fr.d(nx, 0, 0)); }
		const OV = 0.4, OR = 0.28, PITCH = (RIDGE - E) / HD;
		for (const b of [-1, 1]) {
			const R0 = L(-HW - OR, RIDGE + 0.15, 0), R1 = L(HW + OR, RIDGE + 0.15, 0), eY = RIDGE + 0.15 - (HD + OV) * PITCH, E0 = L(-HW - OR, eY, b * (HD + OV)), E1 = L(HW + OR, eY, b * (HD + OV));
			const Nr = norm(fr.d(0, 1, b * PITCH)), sl = Math.hypot(HD + OV, (HD + OV) * PITCH);
			this._kQuad(K.shingle, [R0, R1, E1, E0], [[0, 0], [2 * (HW + OR), 0], [2 * (HW + OR), sl], [0, sl]], [0.3, 0.29, 0.3], Nr);
			this._kLBox(K.paint, fr, 0, eY - 0.1, b * (HD + OV), 2 * (HW + OR), 0.22, 0.05, TRIM);
			this._kQuad(K.paint, [L(-HW - OR, eY - 0.2, b * HD), L(HW + OR, eY - 0.2, b * HD), L(HW + OR, eY - 0.2, b * (HD + OV)), L(-HW - OR, eY - 0.2, b * (HD + OV))], [[0, 0], [1, 0], [1, 1], [0, 1]], mul(TRIM, 0.8), [0, -1, 0]);
			for (const a of [-1, 1]) this._kBeam(K.paint, L(a * (HW + OR), RIDGE + 0.05, 0), L(a * (HW + OR), eY - 0.05, b * (HD + OV)), 0.05, 0.22, TRIM, fr.d(0, 1, 0));
			this._kSnow(K.snow, add(R0, mul(Nr, 0.01)), fr.d(2 * (HW + OR), 0, 0), sub(E0, R0), Nr, 16, 9, (s, t, B) => {
				const n = this._fbm(B[0] * 0.9 + 11, B[2] * 0.9 + b * 3);
				return n < 0.27 ? 0 : (0.05 + 0.13 * cl((n - 0.27) / 0.3)) * (0.35 + 0.65 * Math.min(1, t * 4));
			});
		}
		this._kLBox(K.shingle, fr, 0, RIDGE + 0.17, 0, 2 * (HW + OR), 0.06, 0.34, [0.3, 0.29, 0.3]);
		{ const ch1 = E + 1.65, cz = -3.2, ca = 1.55, brick = (P) => { const k = 0.85 + 0.25 * this._fbm(P[1] * 4, P[0] * 4 + P[2] * 4); return [0.45 * k, 0.21 * k, 0.17 * k]; };
		  this._kLBox(K.paint, fr, ca, (CEIL + ch1) / 2, cz, 0.58, ch1 - CEIL, 0.58, brick, "y");
		  for (let y = E + 0.7; y < ch1 - 0.1; y += 0.15) this._kLBox(K.paint, fr, ca, y, cz, 0.59, 0.012, 0.59, [0.6, 0.57, 0.53], "y");
		  this._kLBox(K.paint, fr, ca, ch1 + 0.04, cz, 0.68, 0.08, 0.68, [0.5, 0.5, 0.48]);
		  this._kLBox(K.paint, fr, ca, ch1 + 0.17, cz, 0.18, 0.18, 0.18, [0.15, 0.15, 0.15], "y"); }
		// the porch: low shed roof off the house wall
		{ const PS = (PIN - PE) / (PX - HW), ry = (a) => PIN - (a - HW) * PS, a1 = PX + 0.3, z0 = PZ0 - 0.25, z1 = PZ1 + 0.25;
		  const Rn = norm(fr.d(PS, 1, 0)), r0 = L(HW, PIN + 0.05, z0), r1 = L(HW, PIN + 0.05, z1), e0 = L(a1, ry(a1) + 0.05, z0), e1 = L(a1, ry(a1) + 0.05, z1);
		  this._kQuad(K.shingle, [r0, r1, e1, e0], [[0, 0], [z1 - z0, 0], [z1 - z0, a1 - HW], [0, a1 - HW]], [0.3, 0.29, 0.3], Rn);
		  this._kLBox(K.paint, fr, a1, ry(a1) - 0.05, (z0 + z1) / 2, 0.05, 0.2, z1 - z0, TRIM, "z");
		  for (const c of [z0, z1]) this._kBeam(K.paint, L(HW, PIN, c), L(a1, ry(a1), c), 0.05, 0.18, TRIM, [0, 1, 0]);
		  this._kLBox(K.paint, fr, HW + 0.02, PIN + 0.07, (z0 + z1) / 2, 0.05, 0.08, z1 - z0, [0.4, 0.4, 0.4], "z"); // flashing
		  for (const [c, nz] of [[PZ0, -1], [PZ1, 1]]) { const Q = (a, y) => L(a, y, c), U = (a, y) => [a + uo, (RIDGE - y) / 2 + vo]; this._kQuad(K.clap, [Q(HW, PE), Q(PX, PE), Q(HW, PIN)], [U(HW, PE), U(PX, PE), U(HW, PIN)], RED, fr.d(0, 0, nz)); }
		  this._kSnow(K.snow, add(r0, mul(Rn, 0.01)), sub(r1, r0), sub(e0, r0), Rn, 8, 6, (s, t, B) => 0.06 + 0.1 * this._fbm(B[0] * 1.5, B[2] * 1.5) * (0.5 + 0.5 * t));
		  this._kQuad(IN.pine, [L(HW, PCEIL, PZ0), L(PX, PCEIL, PZ0), L(PX, PCEIL, PZ1), L(HW, PCEIL, PZ1)], [[0, 0], [1, 0], [1, 1.5], [0, 1.5]], [0.58, 0.7, 0.66], [0, -1, 0]); }
		// foundation, floors, ceilings
		this._kLBox(K.paint, fr, 0, (gmin - 0.6 + F - 0.03) / 2, 0, 2 * HW, F - 0.03 - gmin + 0.6, 2 * HD, [0.5, 0.5, 0.48]);
		this._kLBox(K.paint, fr, (HW + PX) / 2, (gmin - 0.6 + F - 0.03) / 2, (PZ0 + PZ1) / 2, PX - HW, F - 0.03 - gmin + 0.6, PZ1 - PZ0, [0.5, 0.5, 0.48]);
		colBox(L(0.9, (gmin + F) / 2, 0), fr.X, HW + 1.2, (F - gmin) / 2, HD);
		const flr = (g, a0, c0, a1, c1, col, sc, y = F + 0.008) => subQuad(g, [L(a0, y, c0), L(a1, y, c0), L(a1, y, c1), L(a0, y, c1)], [[a0 / sc, c0 / sc], [a1 / sc, c0 / sc], [a1 / sc, c1 / sc], [a0 / sc, c1 / sc]], col, [0, 1, 0]);
		const ceil = (g, a0, c0, a1, c1, col, sc, y = CEIL) => this._kQuad(g, [L(a0, y, c1), L(a1, y, c1), L(a1, y, c0), L(a0, y, c0)], [[a0 / sc, c1 / sc], [a1 / sc, c1 / sc], [a1 / sc, c0 / sc], [a0 / sc, c0 / sc]], col, [0, -1, 0]);
		flr(IN.floor, -0.35, -HD + T, HW - T, HD - T, [0.78, 0.66, 0.56], 1.6); // painted kitchen boards, worn
		flr(IN.lino, 1.25, 1.35, 3.6, HD - T - 0.05, [0.92, 0.9, 0.86], 1.2, F + 0.014); // canvas mat under the table
		flr(IN.floor, -HW + T, 0, -0.45, HD - T, [1, 1, 1], 1.6); flr(IN.floor, -HW + T, -HD + T, -0.45, -0.1, [1, 1, 1], 1.6);
		flr(IN.floor, HW, PZ0 + 0.12, PX - 0.12, PZ1 - 0.12, [0.55, 0.58, 0.56], 1.6);
		ceil(IN.pine, -0.35, -HD + T, HW - T, HD - T, [0.95, 0.92, 0.86], 2);
		for (const [a0, c0, a1, c1] of [[-HW + T, 0, -0.45, HD - T], [-HW + T, -HD + T, -0.45, -0.1]]) ceil(K.paint, a0, c0, a1, c1, [0.88, 0.87, 0.82], 1);
		// ---------- door leaves ----------
		const doorLeaf = (hx, hz, cx, cz, ox, oz, w, h, col, ang, lite = false) => {
			const dl = [Math.cos(ang) * cx + Math.sin(ang) * ox, Math.cos(ang) * cz + Math.sin(ang) * oz], Ad = norm(fr.d(dl[0], 0, dl[1])), Nn = norm(cross(Ad, [0, 1, 0]));
			const C0 = L(hx, F + 0.01, hz), at = (a, y, o = 0) => add(add(add(C0, mul(Ad, a)), [0, y, 0]), mul(Nn, o));
			this._kBox(K.paint, at(w / 2, h / 2), Ad, [0, 1, 0], Nn, w / 2 - 0.01, h / 2, 0.02, col);
			for (const sg of [1, -1]) {
				const rows = lite ? [[0.42, 0.62]] : [[0.38, 0.55], [1.38, 0.85]];
				for (const [py, ph] of rows) for (const a of [0.28, 0.72]) this._kBox(K.paint, at(w * a, py, sg * 0.022), Ad, [0, 1, 0], Nn, w * 0.15, ph / 2, 0.006, col.map((v) => v * 0.88));
				if (lite) this._kQuad(IN.glassDark, [at(0.1, h - 0.1, sg * 0.005), at(w - 0.1, h - 0.1, sg * 0.005), at(w - 0.1, h * 0.52, sg * 0.005), at(0.1, h * 0.52, sg * 0.005)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], mul(Nn, sg));
				rbw(K.paint, at(w - 0.07, 0.98, sg * 0.05), Ad, [0, 1, 0], Nn, 0.028, 0.028, 0.028, BRASS, 0.9, 10, 6);
				this._kBox(K.paint, at(w - 0.07, 0.98, sg * 0.03), Ad, [0, 1, 0], Nn, 0.008, 0.008, 0.02, BRASS);
			}
		};
		doorLeaf(6.2, PZ1 - 0.06, -1, 0, 0, -1, 0.85, 1.95, [0.22, 0.36, 0.3], 1.25, true); // porch storm door, standing open
		doorLeaf(HW - 0.08, 1.75, 0, -1, -1, 0, 0.85, 2.0, [0.86, 0.85, 0.79], 1.35); // porch -> kitchen
		doorLeaf(-0.4, 2.2, 0, -1, -1, 0, 0.9, 2.0, [0.56, 0.38, 0.23], 1.3); // front room
		doorLeaf(-0.4, -2.5, 0, 1, -1, 0, 0.9, 2.0, [0.56, 0.38, 0.23], 1.45); // bedroom
		// pencil height marks on the kitchen side of the porch door frame
		for (let k = 0; k < 7; k++) { const yy = F + 0.8 + k * 0.13 + rnd() * 0.04; this._kLBox(K.paint, fr, HW - T - 0.012, yy, 1.85 + 0.03, 0.004, 0.006, 0.07 + rnd() * 0.05, [0.25, 0.25, 0.27]); }

		// ================= KITCHEN =================
		// cookstove: cream enamel with green trim, warming closet up top, kettle on, a little fire showing
		const fs = sf(1.55, -3.22, 0), ENAM = [0.88, 0.86, 0.77], ENG = [0.33, 0.5, 0.4];
		rb(IN.china, fs, 0, F + 0.5, 0, 0.56, 0.3, 0.33, ENAM, 0.16);
		bx(K.paint, fs, 0, F + 0.82, 0, 1.14, 0.04, 0.7, BLACK);
		for (const [a, c] of [[-0.48, -0.26], [0.48, -0.26], [-0.48, 0.26], [0.48, 0.26]]) lathe(K.paint, fs, a, c, [[0.04, F], [0.03, F + 0.06], [0.045, F + 0.13], [0.04, F + 0.21]], 8, BLACK);
		bx(K.paint, fs, 0.2, F + 0.5, 0.335, 0.54, 0.46, 0.012, ENG); bx(IN.china, fs, 0.2, F + 0.5, 0.343, 0.48, 0.4, 0.01, ENAM);
		log(IN.metal, fs.p(-0.02, F + 0.7, 0.375), fs.p(0.42, F + 0.7, 0.375), 0.013, CHROME);
		for (const a of [-0.02, 0.42]) log(IN.metal, fs.p(a, F + 0.7, 0.34), fs.p(a, F + 0.7, 0.375), 0.008, CHROME, 5);
		rbw(IN.metal, fs.p(0.2, F + 0.56, 0.35), fs.X, fs.Y, fs.Z, 0.045, 0.045, 0.012, CHROME, 0.9, 12, 6);
		bx(K.paint, fs, -0.3, F + 0.6, 0.337, 0.3, 0.24, 0.012, ENG); bx(K.paint, fs, -0.3, F + 0.32, 0.337, 0.28, 0.14, 0.012, BLACK);
		this._kQuad(IN.glow, [fs.p(-0.4, F + 0.565, 0.346), fs.p(-0.2, F + 0.565, 0.346), fs.p(-0.2, F + 0.54, 0.346), fs.p(-0.4, F + 0.54, 0.346)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], fs.Z);
		log(IN.metal, fs.p(-0.58, F + 0.74, 0.4), fs.p(0.58, F + 0.74, 0.4), 0.012, CHROME);
		for (const a of [-0.56, 0.56]) log(IN.metal, fs.p(a, F + 0.74, 0.3), fs.p(a, F + 0.74, 0.4), 0.01, CHROME, 5);
		rb(IN.fabric, fs, -0.28, F + 0.62, 0.41, 0.11, 0.12, 0.012, [0.78, 0.32, 0.28], 0.4, 10, 6); // tea towel over the rail
		for (const [a, c] of [[-0.27, -0.15], [0.27, -0.15], [-0.27, 0.15], [0.27, 0.15]]) lathe(K.paint, fs, a, c, [[0.11, F + 0.84], [0.11, F + 0.85], [0.04, F + 0.858]], 12, [0.1, 0.1, 0.11]);
		bx(IN.china, fs, 0, F + 1.04, -0.31, 1.12, 0.42, 0.04, ENAM);
		rb(IN.china, fs, 0, F + 1.38, -0.2, 0.53, 0.15, 0.15, ENAM, 0.18); bx(K.paint, fs, 0, F + 1.38, -0.048, 0.96, 0.025, 0.01, ENG);
		for (const a of [-0.5, 0.5]) log(IN.metal, fs.p(a, F + 0.84, -0.22), fs.p(a, F + 1.24, -0.22), 0.012, CHROME, 6);
		{ const kc = fs.p(0.27, 0, 0.15); // the kettle
		  this._kLathe(IN.metal, kc[0], kc[2], [[0.1, F + 0.86], [0.135, F + 0.9], [0.14, F + 0.97], [0.11, F + 1.03], [0.05, F + 1.06], [0.035, F + 1.08], [0, F + 1.09]], 14, () => CHROME);
		  log(IN.metal, fs.p(0.38, F + 0.92, 0.15), fs.p(0.5, F + 1.04, 0.15), 0.017, CHROME, 6);
		  const hp = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; hp.push(fs.p(0.27 + 0.1 * Math.cos(a), F + 1.08 + 0.09 * Math.sin(a), 0.15)); } this._kTube(K.paint, hp, 0.01, BLACK, 6);
		  lathe(IN.china, fs, -0.27, -0.15, [[0.125, F + 0.86], [0.13, F + 1.0], [0.135, F + 1.005], [0.11, F + 1.02], [0.02, F + 1.03], [0.0, F + 1.05]], 14, [0.22, 0.32, 0.5]); }
		log(K.paint, fs.p(0, F + 1.53, -0.24), fs.p(0, CEIL, -0.24), 0.075, [0.1, 0.1, 0.11], 12);
		lathe(K.paint, fs, 0, -0.24, [[0.083, F + 1.85], [0.083, F + 1.88]], 12, [0.12, 0.12, 0.13]);
		this._kQuad(K.paint, [L(0.85, F + 2.05, -HD + T + 0.005), L(2.25, F + 2.05, -HD + T + 0.005), L(2.25, F + 0.82, -HD + T + 0.005), L(0.85, F + 0.82, -HD + T + 0.005)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.62, 0.62, 0.6], fr.Z); // tin behind the stove
		fcol(fs, 0, F + 0.5, 0, 0.58, 0.5, 0.36);
		this._stoveGlow = fs.p(-0.3, F + 0.55, 0.7);
		// woodbox with split spruce
		{ const fw = sf(2.45, -3.27, 0), wc = [0.42, 0.3, 0.2];
		  bx(K.wood, fw, 0, F + 0.01, 0, 0.56, 0.02, 0.46, wc);
		  for (const s of [-1, 1]) { bx(K.wood, fw, s * 0.27, F + 0.28, 0, 0.025, 0.55, 0.46, wc); bx(K.wood, fw, 0, F + 0.28, s * 0.22, 0.56, 0.55, 0.025, wc); }
		  for (let k = 0; k < 9; k++) { const yy = F + 0.1 + Math.floor(k / 3) * 0.13, cc = -0.13 + (k % 3) * 0.13 + (rnd() - 0.5) * 0.03, lift = k > 5 ? 0.08 : 0;
			  log(K.wood, fw.p(-0.24, yy + lift, cc), fw.p(0.24 + (rnd() - 0.5) * 0.08, yy + lift + (rnd() - 0.5) * 0.06, cc + (rnd() - 0.5) * 0.04), 0.05 + rnd() * 0.012, (P) => (this._fbm(P[0] * 30, P[1] * 30) > 0.5 ? [0.36, 0.27, 0.2] : [0.82, 0.7, 0.52]), 6); }
		  fcol(fw, 0, F + 0.3, 0, 0.29, 0.3, 0.24); }
		// counter with yellow cabinets, arborite top, enamel sink under the window, canisters, dish rack
		{ const ca = 2.75, cb2 = HW - T, cm = (ca + cb2) / 2, cz = -HD + T + 0.3, cw = cb2 - ca;
		  bx(K.paint, H0, cm, F + 0.47, cz, cw, 0.82, 0.58, CAB);
		  bx(K.paint, H0, cm, F + 0.05, cz + 0.27, cw, 0.1, 0.04, [0.2, 0.15, 0.1]);
		  for (const ux of [ca + cw * 0.25, ca + cw * 0.75]) {
			  bx(K.paint, H0, ux, F + 0.42, cz + 0.295, cw / 2 - 0.05, 0.52, 0.012, CAB.map((v) => v * 1.04));
			  bx(K.paint, H0, ux, F + 0.42, cz + 0.303, cw / 2 - 0.17, 0.38, 0.01, CAB.map((v) => v * 0.93));
			  bx(K.paint, H0, ux, F + 0.78, cz + 0.295, cw / 2 - 0.05, 0.13, 0.012, CAB.map((v) => v * 1.04));
			  for (const [yy, dx] of [[F + 0.78, 0], [F + 0.55, ux < cm ? 0.3 : -0.3]]) rbw(IN.metal, L(ux + dx, yy, cz + 0.32), fr.X, [0, 1, 0], fr.Z, 0.018, 0.018, 0.018, CHROME, 0.8, 8, 5);
		  }
		  rb(K.paint, H0, cm, F + 0.905, cz + 0.02, cw / 2 + 0.01, 0.022, 0.32, [0.84, 0.78, 0.62], 0.2);
		  bx(IN.metal, H0, cm, F + 0.905, cz + 0.335, cw + 0.02, 0.045, 0.008, CHROME);
		  const sx = 3.52;
		  rb(IN.china, H0, sx, F + 0.88, cz, 0.27, 0.06, 0.21, [0.92, 0.92, 0.9], 0.2);
		  this._kQuad(K.paint, [L(sx - 0.23, F + 0.942, cz - 0.17), L(sx + 0.23, F + 0.942, cz - 0.17), L(sx + 0.23, F + 0.942, cz + 0.17), L(sx - 0.23, F + 0.942, cz + 0.17)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.55, 0.6, 0.63], [0, 1, 0]);
		  log(IN.metal, L(sx, F + 0.93, cz - 0.24), L(sx, F + 1.13, cz - 0.24), 0.014, CHROME, 8);
		  log(IN.metal, L(sx, F + 1.13, cz - 0.24), L(sx, F + 1.07, cz - 0.07), 0.012, CHROME, 8);
		  for (const s of [-1, 1]) { log(IN.metal, L(sx + s * 0.11, F + 0.93, cz - 0.24), L(sx + s * 0.11, F + 1.0, cz - 0.24), 0.012, CHROME, 6); rbw(K.paint, L(sx + s * 0.11, F + 1.01, cz - 0.24), fr.X, [0, 1, 0], fr.Z, 0.035, 0.012, 0.035, [0.9, 0.9, 0.9], 0.5, 8, 4); }
		  lathe(IN.china, H0, 2.95, cz + 0.05, [[0.035, F + 0.93], [0.04, F + 1.0], [0.03, F + 1.12], [0.01, F + 1.15]], 8, [0.3, 0.58, 0.35]); // dish soap
		  for (let k = 0; k < 3; k++) { const ux = 2.92 + k * 0.17, h = 0.24 - k * 0.04; lathe(K.paint, H0, ux, cz - 0.17, [[0.075, F + 0.93], [0.075, F + 0.93 + h], [0.078, F + 0.935 + h], [0.04, F + 0.95 + h], [0.0, F + 0.96 + h]], 12, (P) => (P[1] > F + 0.93 + h * 0.4 && P[1] < F + 0.93 + h * 0.7 ? [0.86, 0.84, 0.78] : [0.7, 0.2, 0.18])); }
		  for (let k = 0; k < 5; k++) { const ux = 3.95 + k * 0.06; log(IN.china, L(ux, F + 1.06, cz + 0.02), L(ux + 0.012, F + 1.06, cz + 0.02), 0.1, (P) => [0.92, 0.91, 0.87], 14); }
		  bx(K.paint, H0, 4.07, F + 0.945, cz + 0.02, 0.34, 0.03, 0.26, [0.75, 0.76, 0.78]);
		  colBox(L(cm, F + 0.47, cz), fr.X, cw / 2, 0.47, 0.3);
		 // upper cupboard on the right wall, over the end of the counter
		  const fu = sf(HW - T - 0.17, -2.98, -90);
		  bx(K.paint, fu, 0, F + 1.85, 0, 1.1, 0.8, 0.34, CAB);
		  for (const a of [-0.27, 0.27]) { bx(K.paint, fu, a, F + 1.85, 0.172, 0.52, 0.76, 0.01, CAB.map((v) => v * 1.04)); bx(K.paint, fu, a, F + 1.85, 0.18, 0.38, 0.6, 0.01, CAB.map((v) => v * 0.93)); rbw(IN.metal, fu.p(a + (a < 0 ? 0.2 : -0.2), F + 1.6, 0.2), fu.X, fu.Y, fu.Z, 0.016, 0.016, 0.016, CHROME, 0.8, 8, 5); }
		 // plate rack over the woodbox
		  bx(K.wood, H0, 2.45, F + 1.52, -HD + T + 0.1, 0.62, 0.025, 0.2, PINEW);
		  bx(K.wood, H0, 2.45, F + 1.6, -HD + T + 0.19, 0.62, 0.02, 0.012, PINEW);
		  for (let k = 0; k < 3; k++) { const ux = 2.25 + k * 0.2, PC = L(ux, F + 1.645, -HD + T + 0.07); log(IN.china, PC, L(ux, F + 1.65, -HD + T + 0.088), 0.105, (P) => (Math.hypot(P[0] - PC[0], P[1] - PC[1], P[2] - PC[2]) > 0.088 ? [0.25, 0.35, 0.6] : [0.93, 0.92, 0.88]), 16); } }
		// fridge, rounded, a radio on top, a crayon drawing and the calendar
		{ const ff = sf(HW - T - 0.36, -1.42, -90);
		  rb(IN.china, ff, 0, F + 0.83, 0, 0.36, 0.82, 0.34, [0.92, 0.91, 0.87], 0.22, 18, 12);
		  bx(K.paint, ff, 0, F + 1.22, 0.335, 0.66, 0.008, 0.02, [0.6, 0.6, 0.58]);
		  log(IN.metal, ff.p(0.27, F + 0.95, 0.37), ff.p(0.27, F + 1.15, 0.37), 0.014, CHROME, 8);
		  for (const y of [0.95, 1.15]) log(IN.metal, ff.p(0.27, F + y, 0.33), ff.p(0.27, F + y, 0.37), 0.009, CHROME, 5);
		  pic(add(ff.p(-0.12, F + 1.3, 0.345), [0, 0, 0]), ff.Z, 0.22, 0.17, 14, "none");
		  rbw(K.paint, ff.p(-0.12, F + 1.39, 0.35), ff.X, ff.Y, ff.Z, 0.02, 0.012, 0.01, [0.8, 0.2, 0.2], 0.6, 8, 4);
		  rb(K.paint, ff, 0, F + 1.75, -0.02, 0.19, 0.1, 0.1, [0.42, 0.27, 0.16], 0.25);
		  bx(K.paint, ff, -0.06, F + 1.75, 0.098, 0.22, 0.13, 0.01, [0.72, 0.64, 0.48]);
		  for (const a of [0.1, 0.15]) rbw(K.paint, ff.p(a, F + 1.75, 0.1), ff.X, ff.Y, ff.Z, 0.016, 0.016, 0.012, [0.85, 0.82, 0.7], 0.8, 8, 5);
		  fcol(ff, 0, F + 0.83, 0, 0.36, 0.83, 0.34);
		  wallPic(HW - T, F + 1.55, -0.4, -1, 0, 0.3, 0.44, 6, "none"); this._kLBox(K.paint, fr, HW - T - 0.008, F + 1.79, -0.4, 0.012, 0.012, 0.012, BLACK); // the calendar
		 // pendulum clock on the partition: octagon head, little case, brass bob behind the glass
		  const Nc = fr.d(1, 0, 0), Ac = fr.d(0, 0, 1), cb = L(-0.35, F + 1.6, 0.8), cat = (u, y, o) => add(add(add(cb, mul(Ac, u)), [0, y, 0]), mul(Nc, o)), CW = [0.3, 0.17, 0.09];
		  this._kLog(IN.varnish, cat(0, 0.34, 0), cat(0, 0.34, 0.07), 0.17, () => CW, 8, 1, true);
		  pic(cat(0, 0.34, 0.072), Nc, 0.18, 0.18, 7, "none");
		  { const ring = []; for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI * 2; ring.push(cat(0.13 * Math.cos(a), 0.34 + 0.13 * Math.sin(a), 0.078)); } tube(IN.metal, ring, () => 0.008, BRASS, 8, false); }
		  this._kBox(IN.varnish, cat(0, 0, 0.035), Ac, [0, 1, 0], Nc, 0.1, 0.19, 0.035, CW);
		  this._kBox(IN.varnish, cat(0, -0.21, 0.04), Ac, [0, 1, 0], Nc, 0.12, 0.025, 0.04, CW);
		  this._kQuad(IN.glassDark, [cat(-0.065, 0.13, 0.072), cat(0.065, 0.13, 0.072), cat(0.065, -0.15, 0.072), cat(-0.065, -0.15, 0.072)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], Nc);
		  tube(IN.metal, [cat(0, 0.15, 0.06), cat(0, -0.06, 0.06)], () => 0.003, BRASS, 6);
		  rbw(IN.metal, cat(0, -0.08, 0.06), Ac, [0, 1, 0], Nc, 0.04, 0.04, 0.006, BRASS, 0.9, 14, 8);
		  // a shelf: cloth-bound books, a Bible, the oil lamp kept trimmed for when the power goes
		  const sy = F + 1.48, sa = -0.35 + 0.11;
		  this._kLBox(IN.varnish, fr, sa, sy, -0.05, 0.22, 0.025, 0.8, PINEW, "z");
		  for (const c of [-0.36, 0.26]) this._kBeam(IN.varnish, L(-0.34, sy - 0.17, c), L(-0.16, sy - 0.02, c), 0.025, 0.05, PINEW, fr.d(0, 0, 1));
		  { let c = -0.42; const BK = [[0.45, 0.1, 0.09], [0.12, 0.17, 0.32], [0.2, 0.3, 0.2], [0.82, 0.78, 0.66], [0.38, 0.24, 0.14], [0.1, 0.1, 0.11], [0.55, 0.15, 0.12]];
		    for (let k = 0; k < 11; k++) { const t = 0.025 + rnd() * 0.022, h = 0.16 + rnd() * 0.08, d2 = 0.13 + rnd() * 0.04, col = BK[Math.floor(rnd() * BK.length)].map((v) => v * (0.85 + 0.3 * rnd()));
		      this._kLBox(IN.fabric, fr, -0.35 + 0.02 + d2 / 2, sy + 0.013 + h / 2, c + t / 2, d2, h, t, col); this._kLBox(K.paint, fr, -0.35 + 0.021 + d2, sy + 0.013 + h * 0.75, c + t / 2, 0.003, 0.012, t * 0.8, [0.75, 0.62, 0.3]); c += t + 0.002; }
		    this._kBox(IN.fabric, L(sa, sy + 0.1, c + 0.06), norm(fr.d(0, 0.32, 1)), norm(fr.d(0, 1, -0.32)), fr.X, 0.015, 0.1, 0.08, [0.16, 0.12, 0.1]); }
		  const lp = [sa, 0.2];
		  lathe(IN.china, fr, lp[0], lp[1], [[0.05, sy + 0.013], [0.055, sy + 0.03], [0.06, sy + 0.07], [0.045, sy + 0.1], [0.02, sy + 0.115]], 14, [0.62, 0.78, 0.66]);
		  lathe(IN.metal, fr, lp[0], lp[1], [[0.024, sy + 0.112], [0.03, sy + 0.125], [0.026, sy + 0.14]], 14, BRASS);
		  lathe(IN.glass, fr, lp[0], lp[1], [[0.024, sy + 0.14], [0.042, sy + 0.18], [0.03, sy + 0.24], [0.022, sy + 0.32]], 16, [1, 1, 1]);
		  rbw(IN.glow, L(lp[0], sy + 0.17, lp[1]), fr.X, [0, 1, 0], fr.Z, 0.008, 0.022, 0.008, [1, 1, 1], 0.7, 8, 6);
		  this._oilLamp = L(lp[0] + 0.08, sy + 0.2, lp[1]); }
		// rocking chair facing the stove, a knitting basket beside it
		{ const yl = Math.atan2(1.55 - 2.85, -3.22 + 1.85) * 180 / Math.PI, fk = sf(2.85, -1.85, yl), WC = [0.5, 0.32, 0.19];
		  const ry = (c) => F + 0.03 + 0.55 * (1 - Math.cos(c / 0.55));
		  for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 10; k++) { const c = -0.38 + 0.76 * k / 10; pts.push(fk.p(s * 0.21, ry(c), c)); } this._kTube(IN.varnish, pts, 0.018, WC, 6); }
		  for (const [a, c] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) log(IN.varnish, fk.p(a * 1.03, ry(c), c), fk.p(a, F + 0.44, c * 0.95), 0.018, WC, 6);
		  rb(IN.varnish, fk, 0, F + 0.45, 0, 0.23, 0.022, 0.22, WC, 0.25, 12, 6);
		  rb(IN.fabric, fk, 0, F + 0.49, 0.01, 0.2, 0.03, 0.2, [0.68, 0.26, 0.22], 0.45, 12, 6);
		  for (const a of [-0.21, 0.21]) log(IN.varnish, fk.p(a, F + 0.45, -0.21), fk.p(a * 1.05, F + 1.08, -0.3), 0.017, WC, 6);
		  for (const a of [-0.12, -0.04, 0.04, 0.12]) log(IN.varnish, fk.p(a, F + 0.47, -0.21), fk.p(a, F + 1.0, -0.285), 0.009, WC, 5);
		  rb(IN.varnish, fk, 0, F + 1.04, -0.29, 0.24, 0.045, 0.02, WC, 0.3, 12, 6);
		  for (const s of [-1, 1]) { log(IN.varnish, fk.p(s * 0.22, F + 0.68, -0.21), fk.p(s * 0.23, F + 0.66, 0.2), 0.016, WC, 6); log(IN.varnish, fk.p(s * 0.21, F + 0.45, 0.2), fk.p(s * 0.23, F + 0.66, 0.2), 0.013, WC, 6); }
		  rb(IN.fabric, fk, 0.02, F + 0.86, -0.27, 0.22, 0.17, 0.025, [0.3, 0.42, 0.58], 0.45, 12, 8); // a knitted throw over the back
		  const kb = sf(3.25, -2.25, 0); lathe(IN.fabric, kb, 0, 0, [[0.12, F], [0.16, F + 0.18], [0.165, F + 0.2]], 14, (P) => [0.62, 0.48, 0.28].map((v) => v * (0.85 + 0.15 * Math.sin(P[1] * 120))));
		  for (const [a, c, col] of [[-0.05, 0.03, [0.75, 0.25, 0.25]], [0.06, -0.02, [0.85, 0.82, 0.75]], [0.0, -0.07, [0.3, 0.45, 0.6]]]) rbw(K.paint, kb.p(a, F + 0.2, c), kb.X, kb.Y, kb.Z, 0.055, 0.05, 0.055, col, 0.9, 10, 6);
		  log(K.paint, kb.p(-0.05, F + 0.18, 0.02), kb.p(0.12, F + 0.38, 0.1), 0.004, [0.7, 0.7, 0.72], 4); log(K.paint, kb.p(0.0, F + 0.18, 0.04), kb.p(0.16, F + 0.33, -0.05), 0.004, [0.7, 0.7, 0.72], 4); }
		// hooked mat in front of the stove
		subQuad(IN.rug, [L(1.0, F + 0.014, -2.62), L(2.2, F + 0.014, -2.62), L(2.2, F + 0.014, -1.92), L(1.0, F + 0.014, -1.92)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		// the table under the front window: oilcloth, turned legs, chairs, the teapot and the toutons
		{ const ft = sf(2.4, 2.55, 0), TW = [0.5, 0.33, 0.2];
		  rb(IN.varnish, ft, 0, F + 0.735, 0, 0.66, 0.022, 0.42, TW, 0.2);
		  for (const s of [-1, 1]) { bx(IN.varnish, ft, 0, F + 0.66, s * 0.36, 1.12, 0.1, 0.025, TW); bx(IN.varnish, ft, s * 0.57, F + 0.66, 0, 0.025, 0.1, 0.66, TW); }
		  for (const [a, c] of [[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]]) lathe(IN.varnish, ft, a, c, [[0.026, F], [0.022, F + 0.08], [0.038, F + 0.18], [0.022, F + 0.3], [0.03, F + 0.5], [0.04, F + 0.58], [0.034, F + 0.715]], 10, TW);
		  drape(IN.oil, ft, -0.66, -0.42, 0.66, 0.42, F + 0.762, 0.17, [1, 1, 1], 0.5, 0.06);
		  const CH = [0.62, 0.74, 0.64];
		  const chair = (cf) => {
			  for (const [a, c] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) lathe(IN.varnish, cf, a, c, [[0.021, F], [0.017, F + 0.12], [0.026, F + 0.2], [0.017, F + 0.32], [0.022, F + 0.44]], 8, CH);
			  for (const c of [-0.18, 0.18]) log(IN.varnish, cf.p(-0.19, F + 0.16, c), cf.p(0.19, F + 0.16, c), 0.01, CH, 5);
			  rb(IN.varnish, cf, 0, F + 0.46, 0, 0.22, 0.022, 0.21, CH, 0.25, 12, 6);
			  for (const a of [-0.19, 0.19]) log(IN.varnish, cf.p(a, F + 0.47, -0.18), cf.p(a * 1.04, F + 0.98, -0.23), 0.018, CH, 6);
			  for (const a of [-0.1, 0, 0.1]) log(IN.varnish, cf.p(a, F + 0.48, -0.19), cf.p(a, F + 0.87, -0.222), 0.01, CH, 5);
			  rb(IN.varnish, cf, 0, F + 0.92, -0.228, 0.22, 0.06, 0.018, CH, 0.3, 12, 6);
		  };
		  chair(sf(2.05, 1.85, 8)); chair(sf(2.8, 1.9, -12)); chair(sf(1.45, 2.6, 82));
		  { const P = L(3.55, 0, 2.55); chair(this._kFrame(P[0], P[2], yaw - 100)); }
		  const TOP = F + 0.766, at = (a, y, c) => ft.p(a, TOP + y, c);
		  const dense = (prof) => { const o = [prof[0]]; for (let k = 1; k < prof.length; k++) { const [r0, y0] = prof[k - 1], [r1, y1] = prof[k], n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.005)); for (let q = 1; q <= n; q++) o.push([r0 + (r1 - r0) * q / n, y0 + (y1 - y0) * q / n]); } return o; };
		  const turned = (g, a, c, prof, col, seg = 32) => { const P = ft.p(a, 0, c); this._kLathe(g, P[0], P[2], dense(prof).map(([r, y]) => [r, TOP + y]), seg, (Pw) => (typeof col === "function" ? col(Pw, Math.hypot(Pw[0] - P[0], Pw[2] - P[2]), Pw[1] - TOP) : col)); };
		  // Brown Betty teapot: round glazed body, lid with a knob, short curved spout, loop handle
		  { const ta = -0.06, tc = -0.04, BB = (Pw, r, y) => [0.3, 0.15, 0.07].map((v) => v * (0.8 + 0.3 * Math.min(1, y / 0.12)) * (0.95 + 0.1 * this._fbm(Pw[0] * 40, Pw[1] * 40)));
		    turned(IN.china, ta, tc, [[0, 0.002], [0.055, 0.002], [0.062, 0.006], [0.083, 0.018], [0.1, 0.038], [0.109, 0.062], [0.108, 0.084], [0.099, 0.104], [0.082, 0.12], [0.062, 0.13], [0.058, 0.133], [0.061, 0.137], [0.058, 0.142], [0.045, 0.152], [0.026, 0.158], [0.012, 0.161], [0.01, 0.166], [0.016, 0.174], [0.012, 0.183], [0, 0.186]], BB, 40);
		    tube(IN.china, bez(at(ta + 0.07, 0.04, tc), at(ta + 0.15, 0.05, tc), at(ta + 0.17, 0.09, tc), at(ta + 0.19, 0.135, tc), 14), (t) => 0.028 - 0.016 * t, (Pw) => BB(Pw, 0, 0.1), 16, false);
		    tube(IN.china, bez(at(ta - 0.075, 0.105, tc), at(ta - 0.2, 0.128, tc), at(ta - 0.2, 0.02, tc), at(ta - 0.075, 0.035, tc), 18), (t) => 0.011 + 0.003 * Math.sin(t * Math.PI), (Pw) => BB(Pw, 0, 0.1), 12); }
		  // two mugs, one china with a blue band, one blue enamelware, each with a bit of tea left; saucer + spoon under the china one
		  const mug = (a, c, rot, body, rim, saucer) => {
			const tea = [0.36, 0.2, 0.09], y0 = saucer ? 0.009 : 0;
			if (saucer) turned(IN.china, a, c, [[0, 0], [0.04, 0], [0.046, 0.003], [0.066, 0.008], [0.074, 0.012], [0.072, 0.014], [0.05, 0.008], [0, 0.007]], body);
			turned(IN.china, a, c, [[0, y0], [0.031, y0], [0.036, y0 + 0.004], [0.04, y0 + 0.014], [0.041, y0 + 0.09], [0.039, y0 + 0.095], [0.036, y0 + 0.094], [0.035, y0 + 0.085], [0.034, y0 + 0.068], [0, y0 + 0.066]],
				(Pw, r, y) => (r < 0.0345 && y < y0 + 0.07 ? tea : y > y0 + 0.088 ? rim : typeof body === "function" ? body(Pw, r, y) : body));
			const hr = (rot * Math.PI) / 180, dirA = Math.cos(hr), dirC = Math.sin(hr), h = (k, y) => at(a + dirA * k, y0 + y, c + dirC * k);
			tube(IN.china, bez(h(0.036, 0.075), h(0.085, 0.08), h(0.085, 0.022), h(0.036, 0.025), 14), () => 0.0075, typeof body === "function" ? [0.92, 0.91, 0.87] : body, 10);
		  };
		  const WHITEC = [0.93, 0.92, 0.88];
		  mug(0.3, 0.17, 30, (Pw, r, y) => (y > 0.055 && y < 0.068 ? [0.24, 0.36, 0.62] : WHITEC), WHITEC, true);
		  mug(0.38, -0.2, -70, [0.22, 0.36, 0.56], [0.92, 0.92, 0.9], false);
		  { const sp = [at(0.36, 0.019, 0.2), at(0.43, 0.021, 0.23)]; tube(IN.metal, sp, () => 0.004, CHROME, 6); rbw(IN.metal, at(0.345, 0.018, 0.192), norm(sub(sp[1], sp[0])), ft.Y, norm(cross(norm(sub(sp[1], sp[0])), ft.Y)), 0.016, 0.004, 0.011, CHROME, 0.6, 10, 6); }
		  // plate of toutons with a pool of molasses and a pat of butter going soft
		  { const pa = -0.38, pc2 = 0.12;
		    turned(IN.china, pa, pc2, [[0, 0], [0.065, 0], [0.07, 0.003], [0.1, 0.006], [0.126, 0.016], [0.132, 0.019], [0.128, 0.021], [0.1, 0.011], [0, 0.009]], (Pw, r) => (r > 0.112 && r < 0.124 ? [0.3, 0.42, 0.66] : WHITEC), 40);
		    const tou = [[-0.035, -0.03, 0.3, 0.06, 0.045], [0.04, -0.015, 1.4, 0.055, 0.04], [-0.005, 0.04, 2.3, 0.05, 0.042], [0.01, 0.0, 0.9, 0.052, 0.04]];
		    tou.forEach(([da, dc, yr, rx, rz], k) => {
				const X = norm(ft.d(Math.cos(yr), 0, Math.sin(yr))), Z = cross(X, ft.Y), C = at(pa + da, 0.026 + (k === 3 ? 0.022 : 0), pc2 + dc);
				rbw(K.paint, C, X, ft.Y, Z, rx, 0.019, rz, (Pw) => { const n = this._fbm(Pw[0] * 60, Pw[2] * 60), top = Math.max(0, (Pw[1] - C[1]) / 0.019); return [0.82, 0.6, 0.3].map((v, m) => v * (0.72 + 0.35 * n) * (1 - 0.35 * top * (n > 0.55 ? 1 : 0.3)) + (m === 0 ? 0.03 : 0)); }, 0.62, 14, 8);
		    });
		    rbw(IN.china, at(pa + 0.06, 0.013, pc2 + 0.06), ft.X, ft.Y, ft.Z, 0.04, 0.003, 0.03, [0.09, 0.035, 0.015], 0.7, 14, 6); // molasses
		    bx(K.paint, ft, pa + 0.015, TOP + 0.056, pc2 - 0.005, 0.022, 0.01, 0.018, [0.96, 0.86, 0.48]);
		    tube(IN.metal, [at(pa + 0.07, 0.024, pc2 - 0.06), at(pa + 0.15, 0.022, pc2 - 0.1)], () => 0.0035, CHROME, 6); // knife
		    rbw(IN.metal, at(pa + 0.045, 0.024, pc2 - 0.047), norm(ft.d(0.08, 0, -0.04)), ft.Y, norm(cross(norm(ft.d(0.08, 0, -0.04)), ft.Y)), 0.035, 0.002, 0.009, CHROME, 0.3, 10, 4);
		    for (let k = 0; k < 14; k++) rbw(K.paint, at(pa + (rnd() - 0.5) * 0.36, 0.002, pc2 + (rnd() - 0.5) * 0.32), ft.X, ft.Y, ft.Z, 0.004 + rnd() * 0.004, 0.002, 0.003 + rnd() * 0.004, [0.72, 0.5, 0.25], 0.8, 4, 3); } // crumbs
		  // Crosby's molasses tin, Carnation milk, sugar bowl with a spoon in it, salt + pepper
		  turned(K.paint, -0.18, 0.26, [[0, 0], [0.038, 0], [0.04, 0.004], [0.04, 0.108], [0.038, 0.112], [0.036, 0.11], [0, 0.11]], (Pw, r, y) => (y > 0.103 || y < 0.006 ? [0.66, 0.66, 0.68] : y > 0.05 && y < 0.075 ? [0.68, 0.14, 0.11] : [0.92, 0.76, 0.24].map((v) => v * (0.92 + 0.1 * this._fbm(Pw[0] * 50, Pw[1] * 50)))), 28);
		  turned(IN.china, 0.12, -0.16, [[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.098], [0.034, 0.102], [0, 0.101]], (Pw, r, y) => (y > 0.096 || y < 0.006 ? [0.68, 0.68, 0.7] : y > 0.03 && y < 0.07 ? [0.74, 0.16, 0.14] : [0.92, 0.9, 0.86]), 28);
		  for (const [da, dc] of [[0.13, -0.145], [0.105, -0.17]]) tube(K.paint, [at(da, 0.101, dc), at(da, 0.104, dc)], () => 0.005, [0.2, 0.2, 0.2], 6); // the two holes punched in the lid
		  turned(IN.china, 0.08, 0.3, [[0, 0], [0.035, 0], [0.045, 0.008], [0.056, 0.03], [0.057, 0.05], [0.052, 0.062], [0.047, 0.064], [0.045, 0.058], [0, 0.056]], (Pw, r, y) => (r < 0.046 && y > 0.05 ? [0.97, 0.96, 0.93] : y > 0.025 && y < 0.035 ? [0.24, 0.36, 0.62] : WHITEC));
		  tube(IN.metal, [at(0.08, 0.05, 0.3), at(0.115, 0.1, 0.27)], () => 0.0035, CHROME, 6);
		  for (const [da, col] of [[-0.06, WHITEC], [-0.02, [0.2, 0.2, 0.22]]]) { turned(IN.china, da, 0.36, [[0, 0], [0.016, 0], [0.018, 0.01], [0.017, 0.045], [0.015, 0.05]], col, 20); turned(IN.metal, da, 0.36, [[0.015, 0.05], [0.016, 0.055], [0.012, 0.064], [0, 0.066]], CHROME, 20); }
		  // yesterday's Telegram, folded, one corner lifting
		  { const ra = 0.12 * Math.PI, A = norm(ft.d(Math.cos(ra), 0, Math.sin(ra))), Cc = norm(cross(A, ft.Y)), o = at(0.1, 0.003, -0.02), P = (u, v, y = 0) => add(add(add(o, mul(A, u)), mul(Cc, v)), [0, y, 0]);
		    subQuad(IN.news, [P(-0.15, -0.105), P(0.15, -0.105), P(0.15, 0.105), P(-0.15, 0.105)], [[0, 0], [0.5, 0], [0.5, 1], [0, 1]], [1, 1, 1], [0, 1, 0], 0.05);
		    subQuad(IN.news, [P(-0.148, -0.104, 0.004), P(0.15, -0.104, 0.005), P(0.15, 0.104, 0.024), P(-0.148, 0.104, 0.004)], [[0.5, 0], [1, 0], [1, 1], [0.5, 1]], [0.96, 0.96, 0.94], [0, 1, 0], 0.05); }
		  // the mail: a bundle tied with twine (a letter from away on top, the government envelope under it), and a postcard from the ones who already went
		  { const paper = (a, c, rot, w, d, y, uv) => { const A = norm(ft.d(Math.cos(rot), 0, Math.sin(rot))), Cc = norm(cross(A, ft.Y)), o = at(a, y, c), P = (u, v, h = 0) => add(add(add(o, mul(A, u)), mul(Cc, v)), [0, h, 0]);
		      subQuad(IN.mail, [P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], [1, 1, 1], [0, 1, 0], 0.04); return P; };
		    paper(0.53, 0.03, 0.38, 0.17, 0.1, 0.002, [0.002, 0.002, 0.498, 0.623].map((v, k) => (k % 2 ? v : v + 0.5)));
		    const top = paper(0.515, 0.02, 0.26, 0.16, 0.1, 0.006, [0.002, 0.002, 0.498, 0.623]);
		    for (const u of [-0.035, 0.03]) tube(IN.fabric, [top(u, -0.056, -0.006), top(u, -0.05, 0.003), top(u, 0.05, 0.003), top(u, 0.056, -0.006)], () => 0.0016, [0.78, 0.68, 0.5], 6);
		    tube(IN.fabric, [top(-0.035, 0.0, 0.004), top(-0.002, 0.012, 0.005), top(0.03, 0.0, 0.004)], () => 0.0016, [0.78, 0.68, 0.5], 6); // the knot
		    paper(-0.52, -0.27, -0.25, 0.14, 0.09, 0.002, [0.002, 0.627, 0.342, 0.998]); }
		  fcol(ft, 0, F + 0.4, 0, 0.66, 0.4, 0.42); }
		// shelf in the corner by the front window: photos standing, a china dog
		{ const sh = sf(-0.22, 3.0, 90);
		  bx(K.wood, sh, 0, F + 1.45, 0, 0.9, 0.025, 0.2, PINEW);
		  for (const a of [-0.4, 0.4]) this._kBeam(K.wood, sh.p(a, F + 1.43, -0.08), sh.p(a, F + 1.3, -0.09), 0.02, 0.06, PINEW, sh.Z);
		  standPic(sh, -0.2, F + 1.465, 0, 0.16, 0.2, 11, "gilt"); standPic(sh, 0.12, F + 1.465, -0.02, 0.14, 0.18, 15, "light", -8);
		  lathe(IN.china, sh, 0.33, 0, [[0.03, F + 1.465], [0.03, F + 1.52], [0.022, F + 1.56], [0.025, F + 1.6], [0.0, F + 1.62]], 8, [0.9, 0.88, 0.82]); }
		// kitchen boxes: by the porch door, and one open on the floor by the table
		cardBox(3.95, F, 3.15, 0.55, 0.45, 0.45, "KITCHEN", false, 4); cardBox(3.95, F + 0.45, 3.12, 0.5, 0.4, 0.42, "DISHES", false, -6, false);
		cardBox(3.35, F, 3.2, 0.6, 0.42, 0.46, "KITCHEN", false, 9); cardBox(1.1, F, 3.05, 0.55, 0.42, 0.45, "DISHES", true, -14);
		cardBox(3.9, F, 0.3, 0.5, 0.4, 0.4, "plain", false, 0); cardBox(3.88, F + 0.4, 0.32, 0.46, 0.36, 0.38, "FRAGILE", false, 7, false);
		// ceiling light
		{ const lc = L(2.3, 0, 0.4); this._kLathe(K.paint, lc[0], lc[2], [[0.2, CEIL - 0.015], [0.19, CEIL - 0.09], [0.12, CEIL - 0.15], [0.0, CEIL - 0.17]], 16, () => [1, 0.95, 0.85]);
		  this._kLathe(IN.metal, lc[0], lc[2], [[0.07, CEIL - 0.004], [0.07, CEIL - 0.02]], 10, () => CHROME); this._ceilLight = L(2.3, CEIL - 0.45, 0.4); }

		// ================= FRONT ROOM =================
		const UPH = [0.44, 0.3, 0.26], UPL = [0.52, 0.36, 0.31];
		const sofa = (sfF, W, seats, c1 = UPH, c2 = UPL) => {
			const hw = W / 2;
			rb(IN.fabric, sfF, 0, F + 0.27, 0.02, hw - 0.1, 0.14, 0.4, c1, 0.22);
			rb(IN.fabric, sfF, 0, F + 0.66, -0.31, hw - 0.12, 0.3, 0.11, c1, 0.3);
			for (const s of [-1, 1]) { rb(IN.fabric, sfF, s * (hw - 0.1), F + 0.38, 0.01, 0.1, 0.26, 0.42, c1, 0.3); log(IN.fabric, sfF.p(s * (hw - 0.1), F + 0.64, -0.38), sfF.p(s * (hw - 0.1), F + 0.64, 0.44), 0.105, c1, 14); }
			const cw = (W - 0.4) / seats;
			for (let k = 0; k < seats; k++) {
				const cx = -hw + 0.2 + cw * (k + 0.5);
				rb(IN.fabric, sfF, cx, F + 0.47, 0.06, cw / 2 - 0.01, 0.08, 0.36, c2, 0.45, 14, 8);
				rb(IN.fabric, sfF, cx, F + 0.8, -0.2, cw / 2 - 0.01, 0.23, 0.08, c2, 0.45, 14, 8);
				const qa = sfF.p(cx - 0.16, F + 1.035, -0.24), qb = sfF.p(cx + 0.16, F + 1.035, -0.24), qc = sfF.p(cx + 0.16, F + 0.86, -0.115), qd = sfF.p(cx - 0.16, F + 0.86, -0.115);
				this._kQuad(IN.doily, [qa, qb, qc, qd], [[0, 0], [1, 0], [1, 0.55], [0, 0.55]], [1, 1, 1], sfF.Z); // antimacassars
			}
			for (const [a, c] of [[-(hw - 0.08), -0.36], [hw - 0.08, -0.36], [-(hw - 0.08), 0.36], [hw - 0.08, 0.36]]) lathe(IN.varnish, sfF, a, c, [[0.028, F], [0.024, F + 0.07], [0.035, F + 0.13]], 8, DARKW);
			fcol(sfF, 0, F + 0.4, 0, hw, 0.4, 0.42);
		};
		sofa(sf(-2.3, 0.48, 0), 1.85, 3); // a bit shorter, so the room breathes
		sofa(sf(-3.74, 1.45, Math.atan2(1, 0.3) * 180 / Math.PI), 0.95, 1); // armchair over by the window wall, out of the doorway, turned to the TV
		{ const ft = sf(-2.25, 1.5, 0), CT = [0.36, 0.22, 0.13];
		  rb(IN.varnish, ft, 0, F + 0.42, 0, 0.5, 0.02, 0.27, CT, 0.2);
		  for (const [a, c] of [[-0.44, -0.21], [0.44, -0.21], [-0.44, 0.21], [0.44, 0.21]]) lathe(IN.varnish, ft, a, c, [[0.02, F], [0.024, F + 0.1], [0.03, F + 0.2], [0.02, F + 0.3], [0.028, F + 0.4]], 8, CT);
		  bx(IN.varnish, ft, 0, F + 0.12, 0, 0.9, 0.02, 0.44, CT);
		  this._kQuad(IN.doily, [ft.p(-0.2, F + 0.443, -0.2), ft.p(0.2, F + 0.443, -0.2), ft.p(0.2, F + 0.443, 0.2), ft.p(-0.2, F + 0.443, 0.2)], [[0, 0], [1.25, 0], [1.25, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		  lathe(K.paint, ft, 0, 0, [[0.04, F + 0.445], [0.05, F + 0.46], [0.09, F + 0.5], [0.1, F + 0.52], [0.098, F + 0.525]], 14, [0.72, 0.42, 0.14]);
		  for (let k = 0; k < 5; k++) rbw(K.paint, ft.p((rnd() - 0.5) * 0.08, F + 0.51, (rnd() - 0.5) * 0.08), ft.X, ft.Y, ft.Z, 0.018, 0.012, 0.018, [[0.8, 0.2, 0.2], [0.9, 0.85, 0.3], [0.3, 0.6, 0.3]][k % 3], 0.8, 8, 4);
		  bx(K.paint, ft, 0.3, F + 0.444, 0.08, 0.17, 0.004, 0.23, [0.85, 0.78, 0.55]); }
		// the TV in the corner: wood console, rabbit ears, a doily and a photo on top
		{ const ftv = sf(-0.95, 3.15, Math.atan2(-1.45, -2.25) * 180 / Math.PI), TC = [0.4, 0.26, 0.15];
		  rb(IN.varnish, ftv, 0, F + 0.52, 0, 0.5, 0.31, 0.27, TC, 0.18);
		  for (const [a, c] of [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]]) lathe(IN.varnish, ftv, a, c, [[0.014, F], [0.025, F + 0.21]], 6, TC);
		  bx(K.paint, ftv, -0.11, F + 0.55, 0.268, 0.68, 0.5, 0.006, [0.26, 0.18, 0.12]);
		  rb(K.paint, ftv, -0.11, F + 0.55, 0.262, 0.3, 0.215, 0.035, [0.12, 0.15, 0.14], 0.4, 14, 8);
		  bx(K.paint, ftv, 0.36, F + 0.5, 0.272, 0.2, 0.4, 0.006, [0.72, 0.64, 0.5]);
		  for (const y of [0.72, 0.64]) rbw(IN.china, ftv.p(0.36, F + y, 0.28), ftv.X, ftv.Y, ftv.Z, 0.025, 0.025, 0.015, [0.85, 0.82, 0.72], 0.8, 10, 5);
		  rbw(K.paint, ftv.p(0.1, F + 0.86, -0.05), ftv.X, ftv.Y, ftv.Z, 0.06, 0.025, 0.05, BLACK, 0.6, 10, 5);
		  for (const s of [-1, 1]) log(IN.metal, ftv.p(0.1, F + 0.87, -0.05), ftv.p(0.1 + s * 0.28, F + 1.35, -0.12), 0.004, CHROME, 4);
		  this._kQuad(IN.doily, [ftv.p(-0.42, F + 0.834, -0.2), ftv.p(-0.02, F + 0.834, -0.2), ftv.p(-0.02, F + 0.834, 0.22), ftv.p(-0.42, F + 0.834, 0.22)], [[0, 0], [1.25, 0], [1.25, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		  standPic(ftv, -0.22, F + 0.836, 0.02, 0.18, 0.23, 8, "gilt");
		  fcol(ftv, 0, F + 0.42, 0, 0.5, 0.42, 0.28); }
		// china cabinet on the left wall: the good dishes, cups on hooks, figurines, photos standing on top
		{ const fh = sf(-HW + T + 0.22, 2.72, 90), HC = [0.38, 0.23, 0.13];
		  bx(IN.varnish, fh, 0, F + 0.42, 0, 1.1, 0.82, 0.42, HC);
		  for (const a of [-0.27, 0.27]) { bx(IN.varnish, fh, a, F + 0.44, 0.215, 0.5, 0.66, 0.012, HC.map((v) => v * 1.12)); bx(IN.varnish, fh, a, F + 0.44, 0.223, 0.36, 0.5, 0.01, HC.map((v) => v * 0.9)); rbw(IN.metal, fh.p(a + (a < 0 ? 0.2 : -0.2), F + 0.5, 0.235), fh.X, fh.Y, fh.Z, 0.018, 0.018, 0.018, BRASS, 0.8, 8, 5); }
		  bx(IN.varnish, fh, 0, F + 0.85, 0.02, 1.16, 0.04, 0.46, HC.map((v) => v * 1.1));
		  bx(IN.varnish, fh, 0, F + 1.5, -0.17, 1.06, 1.26, 0.02, HC); for (const s of [-1, 1]) bx(IN.varnish, fh, s * 0.54, F + 1.5, -0.04, 0.03, 1.26, 0.3, HC);
		  rb(IN.varnish, fh, 0, F + 2.16, -0.03, 0.6, 0.04, 0.17, HC.map((v) => v * 1.1), 0.25);
		  for (const y of [1.22, 1.58, 1.94]) bx(IN.varnish, fh, 0, F + y, -0.04, 1.05, 0.02, 0.24, HC);
		  for (const y of [1.233, 1.593]) for (let k = 0; k < 5; k++) { const a = -0.4 + k * 0.2; log(IN.china, fh.p(a, F + y + 0.1, -0.14), fh.p(a, F + y + 0.105, -0.125), 0.095, (P) => [0.93, 0.92, 0.88], 14); }
		  for (let k = 0; k < 4; k++) { const a = -0.36 + k * 0.24; lathe(IN.china, fh, a, -0.01, [[0.025, F + 1.953], [0.035, F + 1.96], [0.042, F + 2.02], [0.04, F + 2.025]], 10, [0.92, 0.9, 0.86]); }
		  lathe(IN.china, fh, 0.02, 0.0, [[0.05, F + 1.243], [0.08, F + 1.3], [0.075, F + 1.38], [0.03, F + 1.42], [0, F + 1.45]], 12, [0.92, 0.9, 0.86]);
		  for (const [a, col] of [[-0.32, [0.85, 0.82, 0.72]], [0.32, [0.6, 0.7, 0.8]]]) lathe(K.paint, fh, a, 0.02, [[0.03, F + 1.603], [0.028, F + 1.66], [0.018, F + 1.72], [0.022, F + 1.76], [0, F + 1.78]], 8, col);
		  this._kQuad(IN.glassDark, [fh.p(-0.53, F + 2.12, 0.11), fh.p(0.53, F + 2.12, 0.11), fh.p(0.53, F + 0.88, 0.11), fh.p(-0.53, F + 0.88, 0.11)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], fh.Z);
		  for (const a of [-0.53, 0, 0.53]) bx(IN.varnish, fh, a, F + 1.5, 0.11, 0.03, 1.24, 0.02, HC.map((v) => v * 1.1));
		  for (const y of [0.89, 2.11]) bx(IN.varnish, fh, 0, F + y, 0.11, 1.08, 0.03, 0.02, HC.map((v) => v * 1.1));
		  standPic(fh, -0.3, F + 0.87, 0.08, 0.2, 0.26, 2, "gilt", 6); standPic(fh, 0.15, F + 0.87, 0.1, 0.15, 0.19, 10, "white", -10);
		  fcol(fh, 0, F + 1.1, 0, 0.56, 1.1, 0.22); }
		// floor lamp by the end of the chesterfield (on), braided rug
		{ const fl = sf(-3.72, 0.38, 0); lathe(IN.metal, fl, 0, 0, [[0.16, F], [0.15, F + 0.03], [0.03, F + 0.06], [0.016, F + 0.1], [0.014, F + 1.42], [0.022, F + 1.45]], 14, BRASS);
		  lathe(IN.shade, fl, 0, 0, [[0.24, F + 1.4], [0.235, F + 1.43], [0.14, F + 1.68], [0.135, F + 1.69]], 16, [0.98, 0.9, 0.72]); this._lampPos = fl.p(0, F + 1.5, 0); }
		subQuad(IN.rug, [L(-3.3, F + 0.014, 0.95), L(-1.2, F + 0.014, 0.95), L(-1.2, F + 0.014, 2.25), L(-3.3, F + 0.014, 2.25)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		// over the chesterfield: Nan's ship portraits in oval frames, the schooners the family sailed on. one already taken down
		{ const A = fr.d(1, 0, 0), Nw = fr.d(0, 0, 1), U = [0, 1, 0], ART = [[0.5, 0, 0.75, 0.5], [0.75, 0, 1, 0.5], [0.5, 0.5, 0.75, 1]];
		  const FR = { black: [IN.varnish, [0.08, 0.07, 0.07]], gilt: [IN.metal, [0.72, 0.56, 0.26]], mahog: [IN.varnish, [0.36, 0.14, 0.08]] };
		  const oval = (a, y, rw, rh, cell, fk) => {
			const C = L(a, y, 0), at = (u, v, o) => add(add(add(C, mul(A, u)), mul(U, v)), mul(Nw, o)), [u0, v0, u1, v1] = ART[cell], n = 40, ids = [];
			const ctr = this._kv(IN.art, at(0, 0, 0.012), [(u0 + u1) / 2, (v0 + v1) / 2], [1, 1, 1]);
			for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; ids.push(this._kv(IN.art, at(rw * Math.cos(t), rh * Math.sin(t), 0.012), [(u0 + u1) / 2 + (u1 - u0) * 0.46 * Math.cos(t), (v0 + v1) / 2 - (v1 - v0) * 0.46 * Math.sin(t)], [1, 1, 1])); }
			for (let k = 0; k < n; k++) this._kf(IN.art, [ctr, ids[k], ids[k + 1]], Nw);
			const ring = []; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; ring.push(at((rw + 0.012) * Math.cos(t), (rh + 0.012) * Math.sin(t), 0.016)); }
			const [g, col] = FR[fk]; tube(g, ring, () => 0.012 + rw * 0.05, col, 10);
		  };
		  oval(-2.3, F + 1.66, 0.25, 0.19, 0, "black"); // the schooner, the coastal boat, the sealer in the ice: one each
		  oval(-2.95, F + 1.72, 0.16, 0.125, 1, "mahog"); oval(-1.65, F + 1.6, 0.16, 0.125, 2, "gilt");
		  const Cg = L(-1.7, F + 2.0, 0.003), atg = (u, v) => add(add(Cg, mul(A, u)), [0, v, 0]), Pg = []; // where the last one hung: brighter paper, the nail
		  for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2; Pg.push(atg(0.085 * Math.cos(t), 0.066 * Math.sin(t))); }
		  const cg = this._kv(IN.rose, atg(0, 0), [Cg[0], Cg[1]], [1.08, 1.06, 1.02]); const gi = Pg.map((P) => this._kv(IN.rose, P, [(P[0] + P[2]) / 0.7, P[1] / 0.7], [1.08, 1.06, 1.02]));
		  for (let k = 0; k < 24; k++) this._kf(IN.rose, [cg, gi[k], gi[k + 1]], Nw);
		  this._kLBox(K.paint, fr, -1.7, F + 2.05, 0.01, 0.01, 0.01, 0.02, [0.3, 0.3, 0.3]); }
		// the outport painting: the harbour as it was, every house painted, the stages, the boats in
		pic(add(L(-0.45, F + 1.72, 2.88), fr.d(-0.002, 0, 0)), fr.d(-1, 0, 0), 1.0, 0.72, 0, "gilt", 0.05, [0, 1, 0], [0.004, 0.004, 0.496, 0.66]);
		// blue-and-white plate with a ship on it, hung by the kitchen window
		{ const Np = fr.d(0, 0, -1), Ap = fr.d(-1, 0, 0), C = L(3.55, F + 1.78, HD - T - 0.012), at = (u, v, o) => add(add(add(C, mul(Ap, u)), [0, v, 0]), mul(Np, o)), n = 36, ids = [];
		  const ctr = this._kv(IN.art, at(0, 0, 0.012), [0.875, 0.75], [1, 1, 1]);
		  for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; ids.push(this._kv(IN.art, at(0.13 * Math.cos(t), 0.13 * Math.sin(t), 0.004), [0.875 + 0.123 * Math.cos(t), 0.75 - 0.243 * Math.sin(t)], [1, 1, 1])); }
		  for (let k = 0; k < n; k++) this._kf(IN.art, [ctr, ids[k], ids[k + 1]], Np);
		  const ring = []; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; ring.push(at(0.132 * Math.cos(t), 0.132 * Math.sin(t), 0.006)); } tube(IN.china, ring, () => 0.006, [0.92, 0.92, 0.9], 8, false); }
		wallPic(-3.95, F + 1.6, HD - T, 0, -1, 0.4, 0.32, 5, "black"); wallPic(-1.2, F + 1.72, HD - T, 0, -1, 0.3, 0.3, 12, "light", 0.02);
		cardBox(-3.0, F, 3.2, 0.6, 0.45, 0.44, "FRONT ROOM", false, 3); cardBox(-2.45, F, 3.25, 0.5, 0.4, 0.4, "PHOTOS", true, -8);
		{ const P0 = L(-2.45, F + 0.38, 3.25), Nw = norm(fr.d(0.1, 0.35, -1)); pic(add(P0, [0, 0.1, 0]), Nw, 0.3, 0.24, 15, "dark", 0.02, norm(cross(Nw, norm(cross([0, 1, 0], Nw))))); }
		

		// ---- the back corner of the kitchen: pantry door, the phone on its little table ----
		bx(K.paint, H0, 0.17, F + 1.0, -HD + T + 0.015, 0.78, 2.0, 0.03, [0.86, 0.85, 0.79]); // pantry door
		for (const [py, ph] of [[0.45, 0.6], [1.45, 0.8]]) for (const a of [-0.17, 0.17]) bx(K.paint, H0, 0.17 + a, F + py, -HD + T + 0.032, 0.26, ph, 0.006, [0.8, 0.79, 0.73]);
		rbw(IN.metal, L(0.48, F + 0.98, -HD + T + 0.05), fr.X, [0, 1, 0], fr.Z, 0.026, 0.026, 0.026, BRASS, 0.9, 10, 6);
		{ const fp = sf(-0.12, -0.8, -90), PC = [0.42, 0.27, 0.16]; // telephone table
		  bx(IN.varnish, fp, 0, F + 0.7, 0, 0.5, 0.03, 0.34, PC);
		  for (const [a, c] of [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]]) lathe(IN.varnish, fp, a, c, [[0.015, F], [0.02, F + 0.3], [0.015, F + 0.68]], 6, PC);
		  bx(IN.varnish, fp, 0, F + 0.3, 0, 0.46, 0.02, 0.3, PC);
		  rb(K.paint, fp, 0.05, F + 0.76, 0.02, 0.1, 0.05, 0.11, BLACK, 0.4, 12, 6);
		  rb(K.paint, fp, 0.05, F + 0.82, -0.02, 0.12, 0.022, 0.03, BLACK, 0.45, 12, 6);
		  rbw(IN.china, fp.p(0.05, F + 0.8, 0.1), fp.X, norm(add(fp.Y, mul(fp.Z, 0.6))), norm(sub(fp.Z, mul(fp.Y, 0.6))), 0.055, 0.008, 0.055, [0.85, 0.84, 0.8], 0.9, 12, 4);
		  bx(K.paint, fp, -0.15, F + 0.735, 0.0, 0.16, 0.04, 0.24, [0.85, 0.75, 0.35]);
		  bx(K.paint, fp, 0, F + 0.33, 0, 0.3, 0.04, 0.24, [0.75, 0.72, 0.65]); }
		wallPic(-0.35, F + 1.6, -3.05, 1, 0, 0.26, 0.34, 8, "light"); wallPic(-0.35, F + 1.55, -0.85, 1, 0, 0.36, 0.28, 15, "dark");

		// ================= BEDROOM =================
		{ const fb = sf(-2.65, -1.13, 180), BW = [0.44, 0.27, 0.15];
		  for (const [a, c, h] of [[-0.72, -1.0, 1.12], [0.72, -1.0, 1.12], [-0.72, 1.0, 0.78], [0.72, 1.0, 0.78]]) lathe(IN.varnish, fb, a, c, [[0.032, F], [0.028, F + 0.2], [0.04, F + 0.3], [0.03, F + 0.42], [0.032, F + h - 0.08], [0.045, F + h - 0.04], [0.02, F + h], [0, F + h + 0.01]], 10, BW);
		  rb(IN.varnish, fb, 0, F + 0.8, -1.0, 0.7, 0.28, 0.022, BW, 0.25); rb(IN.varnish, fb, 0, F + 1.06, -1.0, 0.72, 0.04, 0.032, BW.map((v) => v * 1.1), 0.35);
		  rb(IN.varnish, fb, 0, F + 0.56, 1.0, 0.7, 0.18, 0.022, BW, 0.25);
		  for (const s of [-1, 1]) bx(IN.varnish, fb, s * 0.71, F + 0.32, 0, 0.04, 0.14, 1.98, BW);
		  rb(IN.fabric, fb, 0, F + 0.48, 0, 0.69, 0.1, 0.97, [0.86, 0.85, 0.8], 0.3, 18, 8);
		  drape(IN.quilt, fb, -0.68, -0.4, 0.68, 0.96, F + 0.585, 0.3, [1, 1, 1], 0.6, 0.07, [1, 1, 0, 1]);
		  rb(IN.fabric, fb, 0, F + 0.6, -0.42, 0.7, 0.03, 0.07, [0.92, 0.91, 0.87], 0.4, 18, 6);
		  for (const s of [-1, 1]) rb(IN.fabric, fb, s * 0.33, F + 0.66, -0.78, 0.3, 0.075, 0.16, [0.94, 0.93, 0.9], 0.55, 16, 8);
		 // the suitcase on the bed, half packed
		  const sc = [0.5, 0.33, 0.22];
		  rb(IN.varnish, fb, 0.22, F + 0.67, 0.5, 0.32, 0.06, 0.21, sc, 0.2);
		  bx(K.paint, fb, 0.22, F + 0.728, 0.5, 0.58, 0.005, 0.38, [0.45, 0.15, 0.16]);
		  rbw(IN.varnish, fb.p(0.22, F + 0.88, 0.27), fb.X, norm(add(fb.Y, mul(fb.Z, -0.25))), norm(add(fb.Z, mul(fb.Y, 0.25))), 0.32, 0.2, 0.03, sc, 0.2);
		  for (const [a, c, col] of [[0.1, 0.45, [0.3, 0.38, 0.5]], [0.33, 0.52, [0.85, 0.82, 0.75]], [0.18, 0.6, [0.55, 0.22, 0.2]]]) rb(K.paint, fb, a, F + 0.76, c, 0.12, 0.035, 0.09, col, 0.45, 12, 6);
		  fcol(fb, 0, F + 0.35, 0, 0.75, 0.35, 1.02); }
		{ const fdr = sf(-0.69, -3.06, -90), DC = [0.42, 0.26, 0.15]; // dresser + mirror
		  bx(IN.varnish, fdr, 0, F + 0.42, 0, 0.95, 0.84, 0.46, DC);
		  for (let k = 0; k < 3; k++) { const y = F + 0.17 + k * 0.25; bx(IN.varnish, fdr, 0, y, 0.235, 0.88, 0.21, 0.02, DC.map((v) => v * 1.12)); for (const a of [-0.25, 0.25]) rbw(IN.metal, fdr.p(a, y, 0.255), fdr.X, fdr.Y, fdr.Z, 0.02, 0.02, 0.02, BRASS, 0.8, 8, 5); }
		  rb(IN.varnish, fdr, 0, F + 0.86, 0.01, 0.5, 0.022, 0.25, DC.map((v) => v * 1.1), 0.25);
		  for (const a of [-0.38, 0.38]) log(IN.varnish, fdr.p(a, F + 0.88, -0.18), fdr.p(a, F + 1.65, -0.18), 0.02, DC, 6);
		  pic(fdr.p(0, F + 1.3, -0.18), fdr.Z, 0.66, 0.74, 0, "dark", 0);
		  this._kQuad(IN.mirror, [fdr.p(-0.29, F + 1.63, -0.165), fdr.p(0.29, F + 1.63, -0.165), fdr.p(0.29, F + 0.97, -0.165), fdr.p(-0.29, F + 0.97, -0.165)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], fdr.Z);
		  this._kQuad(IN.doily, [fdr.p(-0.32, F + 0.884, -0.12), fdr.p(0.32, F + 0.884, -0.12), fdr.p(0.32, F + 0.884, 0.2), fdr.p(-0.32, F + 0.884, 0.2)], [[0, 0], [2, 0], [2, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		  rb(IN.fabric, fdr, -0.28, F + 0.92, 0.05, 0.1, 0.04, 0.07, [0.5, 0.12, 0.16], 0.3, 12, 6);
		  for (const [a, col] of [[0.05, [0.85, 0.75, 0.6]], [0.12, [0.7, 0.8, 0.85]]]) lathe(K.paint, fdr, a, 0.08, [[0.025, F + 0.885], [0.03, F + 0.93], [0.012, F + 0.96], [0.015, F + 0.99], [0, F + 1.0]], 8, col);
		  standPic(fdr, 0.32, F + 0.885, 0.04, 0.16, 0.21, 8, "gilt", 10);
		  fcol(fdr, 0, F + 0.45, 0, 0.48, 0.45, 0.24); }
		{ const fws = sf(-3.95, -3.27, 0), WC2 = [0.46, 0.3, 0.18]; // washstand: basin and jug
		  bx(IN.varnish, fws, 0, F + 0.36, 0, 0.6, 0.72, 0.4, WC2); bx(IN.china, fws, 0, F + 0.735, 0, 0.64, 0.03, 0.44, [0.86, 0.86, 0.83]);
		  bx(IN.varnish, fws, 0, F + 0.95, -0.2, 0.6, 0.4, 0.02, WC2);
		  const ring = (P) => (P[1] > F + 0.85 ? [0.28, 0.4, 0.65] : [0.94, 0.93, 0.9]);
		  lathe(IN.china, fws, 0, 0.02, [[0.08, F + 0.752], [0.13, F + 0.775], [0.2, F + 0.85], [0.21, F + 0.865]], 16, ring);
		  lathe(IN.china, fws, 0.02, 0.0, [[0.07, F + 0.77], [0.1, F + 0.86], [0.09, F + 0.98], [0.06, F + 1.04], [0.075, F + 1.1]], 14, (P) => (P[1] > F + 1.06 ? [0.28, 0.4, 0.65] : [0.94, 0.93, 0.9]));
		  { const hp = []; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * k / 8; hp.push(fws.p(-0.09 - 0.07 * Math.cos(a), F + 0.98 + 0.08 * Math.sin(a), 0.0)); } this._kTube(IN.china, hp, 0.012, [0.94, 0.93, 0.9], 5); }
		  fcol(fws, 0, F + 0.4, 0, 0.32, 0.4, 0.22); }
		{ const fn = sf(-1.55, -0.42, 180), NC = [0.42, 0.26, 0.15]; // night table, lamp on, alarm clock, a glass of water
		  bx(IN.varnish, fn, 0, F + 0.3, 0, 0.42, 0.6, 0.36, NC); bx(IN.varnish, fn, 0, F + 0.48, 0.183, 0.38, 0.14, 0.01, NC.map((v) => v * 1.12));
		  lathe(IN.china, fn, -0.08, 0.03, [[0.07, F + 0.6], [0.07, F + 0.62], [0.03, F + 0.66], [0.02, F + 0.82]], 10, [0.85, 0.82, 0.75]);
		  lathe(IN.shade, fn, -0.08, 0.03, [[0.15, F + 0.78], [0.1, F + 0.96]], 14, [0.96, 0.86, 0.66]); this._bedLamp = fn.p(-0.08, F + 0.74, 0.03);
		  rbw(IN.china, fn.p(0.1, F + 0.66, 0.06), fn.X, fn.Y, fn.Z, 0.055, 0.055, 0.03, [0.82, 0.8, 0.75], 0.8, 12, 6);
		  lathe(IN.china, fn, 0.12, -0.08, [[0.03, F + 0.6], [0.034, F + 0.7]], 10, [0.8, 0.86, 0.88]);
		  fcol(fn, 0, F + 0.3, 0, 0.21, 0.3, 0.18); }
		subQuad(IN.rug, [L(-1.85, F + 0.014, -1.85), L(-1.25, F + 0.014, -1.85), L(-1.25, F + 0.014, -0.75), L(-1.85, F + 0.014, -0.75)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1], [0, 1, 0]);
		wallPic(-2.65, F + 1.6, -0.1, 0, -1, 0.42, 0.42, 12, "dark", 0.03); wallPic(-HW + T, F + 1.55, -0.6, 1, 0, 0.3, 0.38, 11, "gilt"); wallPic(-HW + T, F + 1.6, -3.05, 1, 0, 0.26, 0.32, 1, "black");
		cardBox(-3.9, F, -0.55, 0.55, 0.45, 0.45, "BEDROOM", false, 6); cardBox(-3.9, F + 0.45, -0.57, 0.5, 0.4, 0.42, "BEDROOM", false, -3, false);
		cardBox(-2.2, F, -3.2, 0.6, 0.45, 0.45, "BEDROOM", true, 5); cardBox(-2.98, F, -3.22, 0.5, 0.4, 0.4, "plain", false, 12); // out of the doorway, against the back wall by the washstand

		// ================= PORCH =================
		bx(K.paint, H0, 4.95, F + 0.012, 1.32, 0.5, 0.012, 0.8, [0.3, 0.25, 0.2]);
		bx(K.wood, H0, 5.55, F + 1.65, PZ0 + 0.14, 1.5, 0.09, 0.025, PINEW);
		for (const a of [4.95, 5.35, 5.75, 6.15]) log(K.paint, L(a, F + 1.65, PZ0 + 0.15), L(a, F + 1.69, PZ0 + 0.24), 0.01, BLACK, 5);
		rb(IN.fabric, sf(5.0, PZ0 + 0.27, 0), 0, F + 1.25, 0, 0.23, 0.4, 0.1, [0.18, 0.22, 0.32], 0.4, 14, 10); rb(IN.fabric, sf(5.0, PZ0 + 0.25, 0), 0, F + 1.6, -0.02, 0.12, 0.08, 0.08, [0.18, 0.22, 0.32], 0.6, 10, 6);
		rb(IN.fabric, sf(5.62, PZ0 + 0.27, 0), 0, F + 1.28, 0, 0.21, 0.37, 0.09, (P) => (Math.sin(P[1] * 40) > 0.3 || Math.sin((P[0] + P[2]) * 40) > 0.5 ? [0.18, 0.12, 0.1] : [0.6, 0.18, 0.15]), 0.4, 14, 10);
		rbw(K.paint, L(6.15, F + 1.58, PZ0 + 0.24), fr.X, [0, 1, 0], fr.Z, 0.1, 0.09, 0.08, [0.3, 0.5, 0.35], 0.7, 12, 8);
		for (const [a, c, col] of [[5.0, 0.42, BLACK], [5.17, 0.44, BLACK], [5.6, 0.4, [0.32, 0.22, 0.14]], [5.77, 0.42, [0.32, 0.22, 0.14]], [5.92, 0.55, [0.12, 0.25, 0.18]]]) {
			rbw(K.paint, L(a, F + 0.22, c), fr.X, [0, 1, 0], fr.Z, 0.06, 0.21, 0.075, col, 0.45, 12, 8); rbw(K.paint, L(a, F + 0.05, c + 0.07), fr.X, [0, 1, 0], fr.Z, 0.06, 0.05, 0.13, col, 0.45, 12, 6); }
		{ const fw2 = sf(6.25, 0.55, 0), wc = [0.42, 0.3, 0.2]; // woodbox
		  bx(K.wood, fw2, 0, F + 0.01, 0, 0.5, 0.02, 0.6, wc); for (const s of [-1, 1]) { bx(K.wood, fw2, s * 0.24, F + 0.3, 0, 0.025, 0.6, 0.6, wc); bx(K.wood, fw2, 0, F + 0.3, s * 0.29, 0.5, 0.6, 0.025, wc); }
		  for (let k = 0; k < 9; k++) { const yy = F + 0.1 + Math.floor(k / 3) * 0.13, cc = -0.2 + (k % 3) * 0.2; log(K.wood, fw2.p(-0.2, yy, cc), fw2.p(0.2, yy + (rnd() - 0.5) * 0.04, cc + (rnd() - 0.5) * 0.05), 0.055, (P) => (this._fbm(P[0] * 30, P[1] * 30) > 0.5 ? [0.36, 0.27, 0.2] : [0.82, 0.7, 0.52]), 6); }
		  fcol(fw2, 0, F + 0.3, 0, 0.26, 0.3, 0.31); }
		{ const fbk = sf(6.3, 1.45, 0); lathe(K.paint, fbk, 0, 0, [[0.11, F], [0.14, F + 0.3], [0.145, F + 0.3]], 14, [0.64, 0.65, 0.66]);
		  const hp = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; hp.push(fbk.p(0.14 * Math.cos(a), F + 0.3 + 0.08 * Math.sin(a), 0)); } this._kTube(K.paint, hp, 0.005, [0.5, 0.5, 0.5], 4);
		  log(K.wood, fbk.p(0, F + 0.15, 0), fbk.p(0.08, F + 1.45, -0.32), 0.015, [0.7, 0.62, 0.5], 6); rbw(K.paint, fbk.p(0, F + 0.22, 0), fbk.X, fbk.Y, fbk.Z, 0.1, 0.1, 0.1, [0.72, 0.7, 0.62], 0.8, 10, 6); }
		log(K.wood, L(6.4, F + 0.05, 2.7), L(6.52, F + 1.35, 2.82), 0.016, [0.72, 0.62, 0.48], 6);
		this._kBox(K.paint, L(6.41, F + 0.17, 2.71), norm(fr.d(1, 0, -1)), norm(sub(L(6.52, F + 1.35, 2.82), L(6.4, F + 0.05, 2.7))), norm(fr.d(1, 0, 1)), 0.13, 0.17, 0.01, [0.3, 0.32, 0.36]); // snow shovel
		cardBox(6.28, F, 1.95, 0.5, 0.42, 0.45, "KITCHEN", false, -4); cardBox(6.28, F + 0.42, 1.93, 0.46, 0.38, 0.42, "plain", false, 6, false);
		{ const lb2 = L(5.6, 0, 1.5); this._kLathe(K.paint, lb2[0], lb2[2], [[0.035, PCEIL - 0.005], [0.03, PCEIL - 0.06], [0.05, PCEIL - 0.1], [0.04, PCEIL - 0.15], [0, PCEIL - 0.17]], 10, () => [1, 0.94, 0.8]); this._porchIn = L(5.6, PCEIL - 0.25, 1.5); }
		// outside: porch steps, the porch light by the door (on), oil tank round the side
		{ const dx0 = 5.78, fy = Hl(dx0, PZ1 + 1.4), rise = F - fy, nS = Math.max(1, Math.round(rise / 0.18)), sr = rise / nS;
		  this._kLBox(K.wood, fr, dx0, F - 0.05, PZ1 + 0.45, 1.5, 0.1, 0.9, [0.55, 0.52, 0.47]);
		  for (let i = 1; i <= nS; i++) this._kLBox(K.wood, fr, dx0, F - i * sr - 0.04, PZ1 + 0.9 + i * 0.28 - 0.14, 1.2, 0.08, 0.28, [0.55, 0.52, 0.47]);
		  this._kSnow(K.snow, L(dx0 - 0.74, F - 0.0, PZ1 + 0.05), fr.d(1.48, 0, 0), fr.d(0, 0, 0.85), [0, 1, 0], 6, 4, (s, t, B) => (Math.abs(s - 0.5) < 0.22 ? 0 : 0.03 + 0.06 * this._fbm(B[0] * 3, B[2] * 3)));
		  colBox(L(dx0, (gmin + F) / 2 - 0.05, PZ1 + 0.45), fr.X, 0.75, (F - gmin) / 2, 0.45);
		  const lp = L(6.45, F + 1.95, PZ1 + 0.06);
		  this._kBox(K.paint, lp, fr.X, [0, 1, 0], fr.Z, 0.07, 0.11, 0.06, BLACK);
		  this._porchLamp = add(lp, mul(fr.Z, 0.1));
		  this._homeFront = L(dx0, F, PZ1 + 1.0 + nS * 0.28);
		  const tx = -HW - 0.85, tz = -1.6, g = Math.min(Hl(tx, tz - 0.7), Hl(tx, tz + 0.7)), R = 0.42, ty = g + 0.45 + R, tcol = (P) => [0.33, 0.43, 0.34].map((c) => c * (0.85 + 0.25 * this._fbm(P[0] * 5, P[1] * 5 + P[2] * 3)));
		  log(K.paint, L(tx, ty, tz), L(tx, ty, tz - 0.8), R, tcol, 16); log(K.paint, L(tx, ty, tz), L(tx, ty, tz + 0.8), R, tcol, 16);
		  for (const a of [-1, 1]) for (const c of [-1, 1]) this._kBeam(K.paint, L(tx + a * 0.25, Hl(tx + a * 0.25, tz + c * 0.5) - 0.2, tz + c * 0.5), L(tx + a * 0.25, ty - R + 0.05, tz + c * 0.5), 0.05, 0.05, [0.3, 0.3, 0.3], fr.Z);
		  this._kSnow(K.snow, L(tx - 0.14, ty + R - 0.015, tz - 0.78), fr.d(0.28, 0, 0), fr.d(0, 0, 1.56), [0, 1, 0], 2, 6, (s) => (s > 0.1 && s < 0.9 ? 0.05 : 0.015));
		  colBox(L(tx, (g + ty + R) / 2, tz), fr.X, R + 0.05, (ty + R - g) / 2, 0.85); }
		dressWindows();
		// ---------- baked occlusion: dark under and around furniture, in corners, where things meet the floor ----------
		try {
			const boxes = [];
			for (const [P, A, hx2, hy, hz2] of colliders) {
				if (P[1] + hy < F + 0.02) continue; // foundation, steps
				const d = sub(P, O), la = d[0] * fr.X[0] + d[2] * fr.X[2], lc = d[0] * fr.Z[0] + d[2] * fr.Z[2];
				if (la < -HW - 0.4 || la > PX + 0.4 || Math.abs(lc) > HD + 0.4) continue;
				boxes.push({ P, A, W: [-A[2], 0, A[0]], hx: hx2, hy, hz: hz2, R: Math.hypot(hx2, hy, hz2) + 0.5, sz: Math.min(1, (2 * Math.min(hx2, hz2) + hy) / 0.9) });
			}
			const floors = new Set([IN.lino, IN.floor, IN.rug, IN.runner]);
			const groups = [K.paint, K.wood, ...Object.entries(IN).filter(([k]) => !["glass", "glassDark", "glow", "pics", "mirror"].includes(k)).map(([, g]) => g)];
			for (const g of groups) {
				const isFloor = floors.has(g);
				for (let v = 0, nV = g.p.length / 3; v < nV; v++) {
					const px = g.p[v * 3], py = g.p[v * 3 + 1], pz = g.p[v * 3 + 2];
					if (py < F - 0.03 || py > CEIL + 0.02) continue;
					const dx = px - O[0], dz = pz - O[2], la = dx * fr.X[0] + dz * fr.X[2], lc = dx * fr.Z[0] + dz * fr.Z[2];
					if (room(la, lc) === "out") continue;
					let vis = 1;
					for (const b of boxes) {
						const ex = px - b.P[0], ey = py - b.P[1], ez = pz - b.P[2];
						if (ex * ex + ey * ey + ez * ez > b.R * b.R) continue;
						const ou = Math.max(0, Math.abs(ex * b.A[0] + ez * b.A[2]) - b.hx), ov = Math.max(0, Math.abs(ey) - b.hy), ow = Math.max(0, Math.abs(ex * b.W[0] + ez * b.W[2]) - b.hz), dd = Math.hypot(ou, ov, ow);
						if (dd < 0.015) { if (isFloor && py < F + 0.03) vis *= 0.55; continue; } // under a piece of furniture
						vis *= 1 - 0.36 * b.sz * Math.exp(-dd / (0.1 + 0.1 * b.sz)) * (py < b.P[1] + b.hy ? 1 : 0.4); // things beside you shade more than things below
					}
					vis *= 1 - 0.12 * Math.exp(-(py - F) / 0.06) * (isFloor ? 0 : 1); // a little darker where anything meets the floor
					vis *= 1 - 0.1 * Math.exp(-(CEIL - py) / 0.15); // and up in the corners of the ceiling
					vis = Math.max(0.4, vis);
					if (vis < 0.995) for (let m = 0; m < 3; m++) g.c[v * 4 + m] = Math.round(g.c[v * 4 + m] * vis);
				}
			}
		} catch (err) { this.warn?.("home occlusion: " + err); }
		// ---------- finish: kit + interior materials + colliders + lights ----------
		this._finishKit(K);
		const mats = this._homeMats();
		for (const k of Object.keys(IN)) if (IN[k].i.length) this._finishGroup(IN[k], mats[k], "home_" + k);
		for (const [P, A, hx2, hy, hz2] of colliders) {
			const e = new pc.Entity("homeCollider"); this._root.addChild(e);
			e.setLocalPosition(P[0], P[1], P[2]); e.setLocalEulerAngles(0, Math.atan2(A[0], A[2]) * 180 / Math.PI - 90, 0);
			e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(hx2, hy, hz2) }); e.addComponent("rigidbody", { type: "static" });
		}
		if (this.houseLight) {
			const light = (P, col, range, intensity, shadow = 0) => { const l = new pc.Entity("homeLight"); this._root.addChild(l);
				l.addComponent("light", { type: "omni", color: new pc.Color(...col), range, intensity, castShadows: !!shadow, ...(shadow ? { shadowResolution: shadow, shadowBias: 0.06, normalOffsetBias: 0.04, shadowType: pc.SHADOW_PCF5 ?? pc.SHADOW_PCF3 } : {}) });
				l.setLocalPosition(P[0], P[1], P[2]); return l; };
			light(this._ceilLight, [1, 0.8, 0.56], 6.5, 1.6, 1024);
			const fire = light(this._stoveGlow, [1, 0.45, 0.15], 2.4, 0.9);
			const lamp = light(add(this._lampPos, [0, -0.12, 0]), [1, 0.74, 0.46], 5.5, 1.5);
			light(L(-2.4, CEIL - 0.3, 1.9), [1, 0.78, 0.55], 5.5, 0.55); // bounce off the front-room ceiling
			light(L(-2.4, CEIL - 0.3, -1.9), [0.95, 0.8, 0.65], 4.5, 0.25); // spill into the bedroom from the kitchen
			const bed = light(this._bedLamp, [1, 0.72, 0.42], 4.8, 1.5); // the bedside lamp
			const oil = light(this._oilLamp, [1, 0.62, 0.3], 2.6, 0.6); // oil lamp on the kitchen shelf
			light(L(0.6, CEIL - 0.3, -2.2), [1, 0.8, 0.56], 4.5, 0.5); // back of the kitchen, by the phone
			this._flick = [{ l: fire, base: 0.9, ph: 0.3, amt: 0.35 }, { l: lamp, base: 1.5, ph: 2.1, amt: 0.03 }, { l: bed, base: 1.5, ph: 4.4, amt: 0.02 }, { l: oil, base: 0.6, ph: 1.3, amt: 0.22 }];
			light(this._porchIn, [1, 0.85, 0.62], 3.2, 0.6);
			light(add(this._porchLamp, [0, -0.1, 0]), [1, 0.8, 0.55], 6, 1.2);
			const bulb = new pc.Entity("porchBulb"); this._root.addChild(bulb);
			bulb.addComponent("render", { type: "sphere", material: this._pmat("#FFE1B0", 3) }); bulb.setLocalPosition(...this._porchLamp); bulb.setLocalScale(0.12, 0.12, 0.12);
		}
		return { F, front: this._homeFront };
	}
	_homeMats() {
		const M = this._mats;
		if (M.t_homePine) return { pine: M.t_homePine, rose: M.t_homeRose, stripe: M.t_homeStripe, lino: M.t_homeLino, floor: M.t_homeFloor, rug: M.t_homeRug, runner: M.t_homeRunner, pics: M.t_homePics,
			lace: M.t_homeLace, doily: M.t_homeDoily, cloth: M.t_homeCloth, glass: M.t_homeGlass, glassDark: M.t_homeGlassDark, quilt: M.t_homeQuilt, afghan: M.t_homeAfghan, oil: M.t_homeOil, card: M.t_homeCard, mirror: M.t_homeMirror, glow: M.t_homeGlow,
			varnish: M.t_homeVarnish, china: M.t_homeChina, metal: M.t_homeMetal, fabric: M.t_homeFabric, news: M.t_homeNews, art: M.t_homeArt, shade: M.t_homeShade, mail: M.t_homeMail };
		const mk = (key, tex, opts = {}) => {
			const m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; if (tex) m.diffuseMap = tex;
			m.useMetalness = true; m.metalness = opts.metal ?? 0; m.gloss = opts.gloss ?? 0.3;
			if (opts.alpha) { m.opacityMap = tex; m.opacityMapChannel = "a"; m.alphaTest = 0.35; }
			if (opts.sheer) { m.opacityMap = tex; m.opacityMapChannel = "a"; m.blendType = pc.BLEND_NORMAL; m.depthWrite = false; m.cull = pc.CULLFACE_NONE; // see-through net, glows a little with the room light so it reads from outside at night
				m.emissive = new pc.Color(1, 0.92, 0.78); m.emissiveMap = tex; m.emissiveIntensity = 0.3; }
			if (opts.alpha || opts.twoSided) { m.cull = pc.CULLFACE_NONE; m.twoSidedLighting = true; }
			m.update(); return (M[key] = m);
		};
		const P = ResettlingBlockout, tex = (k, w, h, fn) => this._canvasTex(k, w, h, (g, W, H) => fn.call(P, g, W, H));
		mk("t_homePine", tex("homePine", 512, 512, P.paintPine), { gloss: 0.35 });
		mk("t_homeRose", tex("homeRose", 512, 512, P.paintRose), { gloss: 0.15 });
		mk("t_homeStripe", tex("homeStripe", 512, 512, P.paintStripe), { gloss: 0.15 });
		mk("t_homeLino", tex("homeLino", 512, 512, P.paintLino), { gloss: 0.5 });
		mk("t_homeFloor", tex("homeFloor", 512, 512, P.paintFloor), { gloss: 0.45 });
		mk("t_homeRug", tex("homeRug", 512, 384, P.paintRug), { alpha: true, gloss: 0.1 });
		mk("t_homeRunner", tex("homeRunner", 128, 256, P.paintRunner), { gloss: 0.1 });
		mk("t_homePics", tex("homePics2", 1024, 1024, P.paintPics), { gloss: 0.55 });
		mk("t_homeLace", tex("homeLace", 256, 512, P.paintLace), { sheer: true, gloss: 0.1 });
		mk("t_homeDoily", tex("homeDoily", 128, 256, P.paintDoily), { alpha: true, gloss: 0.1 });
		mk("t_homeCloth", null, { twoSided: true, gloss: 0.12 });
		mk("t_homeQuilt", tex("homeQuilt", 512, 512, P.paintQuilt), { twoSided: true, gloss: 0.1 });
		mk("t_homeAfghan", tex("homeAfghan", 512, 512, P.paintAfghan), { twoSided: true, gloss: 0.08 });
		mk("t_homeOil", tex("homeOil", 256, 256, P.paintOil), { twoSided: true, gloss: 0.6 });
		mk("t_homeCard", tex("homeCard", 512, 256, P.paintCard), { twoSided: true, gloss: 0.12 });
		mk("t_homeMirror", null, { metal: 1, gloss: 0.92 });
		mk("t_homeVarnish", tex("homeGrain", 512, 512, P.paintGrain), { gloss: 0.58 }); // old varnish: fine grain, a soft sheen
		mk("t_homeChina", null, { gloss: 0.88, twoSided: true }); // glazed: crisp highlights, lit inside cups too
		mk("t_homeMetal", null, { metal: 0.75, gloss: 0.72 });
		mk("t_homeFabric", tex("homeWeave", 256, 256, P.paintWeave), { gloss: 0.04 }); // cloth drinks the light
		mk("t_homeNews", tex("homeNews", 512, 256, P.paintNews), { gloss: 0.08, twoSided: true });
		M.t_homeFabric.diffuseMapTiling = new pc.Vec2(4, 4); M.t_homeFabric.update(); // finer weave on small things (pillows read as wood grain otherwise)
		mk("t_homeArt", tex("homeArt", 1024, 512, P.paintArt), { gloss: 0.5 });
		mk("t_homeMail", tex("homeMail", 512, 256, P.paintMail), { gloss: 0.12, twoSided: true });
		mk("t_homeShade", null, { gloss: 0.1, twoSided: true }); M.t_homeShade.emissive = new pc.Color(1, 0.72, 0.42); M.t_homeShade.emissiveIntensity = 0.55; M.t_homeShade.update(); // a lit lampshade
		const glass = (key, emi, op) => { const gl = new pc.StandardMaterial(); gl.diffuse = new pc.Color(0.1, 0.1, 0.1); if (emi) { gl.emissive = new pc.Color(1, 0.78, 0.48); gl.emissiveIntensity = emi; }
			gl.opacity = op; gl.blendType = pc.BLEND_NORMAL; gl.depthWrite = false; gl.cull = pc.CULLFACE_NONE; gl.useMetalness = true; gl.metalness = 0; gl.gloss = 0.92; gl.update(); return (M[key] = gl); };
		glass("t_homeGlass", 0.35, 0.3); glass("t_homeGlassDark", 0, 0.35);
		const gw = new pc.StandardMaterial(); gw.diffuse = new pc.Color(0, 0, 0); gw.emissive = new pc.Color(1, 0.5, 0.15); gw.emissiveIntensity = 2.2; gw.update(); M.t_homeGlow = gw;
		return this._homeMats();
	}
	static paintMail(g, w, h) { // 512 x 256: a letter from away (top left), the government envelope (top right), a postcard from Toronto (bottom left)
		let s = 1965; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const scrawl = (x, y, len) => { g.beginPath(); g.moveTo(x, y); let px = x; while (px < x + len) { const wd = 4 + r() * 4, ht = r() < 0.18 ? 11 : 5 + r() * 2; g.quadraticCurveTo(px + wd * 0.2, y - ht, px + wd * 0.5, y - ht * 0.6); g.quadraticCurveTo(px + wd * 0.8, y, px + wd, y); px += wd; if (r() < 0.14) { px += 6; g.moveTo(px, y); } } g.stroke(); }; // loopy cursive
		g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 256, 160); // envelope from away: cream paper, ink address, a 5 cent stamp, a postmark
		g.strokeStyle = "rgba(120,100,70,0.35)"; g.strokeRect(2, 2, 252, 156);
		g.fillStyle = "#b8352c"; g.fillRect(196, 10, 46, 54); g.fillStyle = "#f3ead6"; for (let k = 0; k < 12; k++) { for (const [x, y] of [[196 + k * 4, 10], [196 + k * 4, 64], [196, 10 + k * 4.5], [242, 10 + k * 4.5]]) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } }
		g.fillStyle = "#f3ead6"; g.font = "bold 9px Georgia, serif"; g.textAlign = "center"; g.fillText("CANADA", 219, 22); g.font = "bold 22px Georgia, serif"; g.fillText("5", 219, 52);
		g.strokeStyle = "rgba(40,40,60,0.75)"; g.lineWidth = 1.5; g.beginPath(); g.arc(182, 42, 20, 0, 7); g.stroke(); g.font = "7px Arial"; g.fillStyle = "rgba(40,40,60,0.8)"; g.fillText("TORONTO", 182, 38); g.fillText("1967", 182, 50);
		for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(204, 30 + k * 7); g.lineTo(250, 30 + k * 7); g.stroke(); }
		g.strokeStyle = "#1f2a4a"; g.lineWidth = 1.4; scrawl(70, 86, 110); scrawl(70, 104, 90); g.fillStyle = "#1f2a4a"; g.textAlign = "left"; g.font = "italic 13px Georgia, serif"; g.fillText("Placentia Bay, Nfld.", 70, 128);
		g.fillStyle = "#d9c69c"; g.fillRect(256, 0, 256, 160); // the government one: manila, OHMS, typed
		g.fillStyle = "#2a2a2a"; g.textAlign = "left"; g.font = "bold 10px Courier New, monospace"; g.fillText("ON HER MAJESTY'S SERVICE", 266, 18);
		g.font = "9px Courier New, monospace"; g.fillText("DEPARTMENT OF FISHERIES", 266, 32); g.fillText("Household Resettlement Division", 266, 43); g.fillText("St. John's, Newfoundland", 266, 54);
		g.strokeStyle = "#2a2a2a"; g.lineWidth = 1.5; g.strokeRect(440, 10, 62, 30); g.font = "bold 8px Arial"; g.textAlign = "center"; g.fillText("POSTAGE PAID", 471, 22); g.fillText("PORT PAYE", 471, 33);
		g.textAlign = "left"; g.font = "11px Courier New, monospace"; g.fillText("THE HEAD OF HOUSEHOLD", 330, 98); g.fillText("PLACENTIA BAY, NFLD.", 330, 113);
		g.fillStyle = "rgba(160,40,30,0.8)"; g.font = "bold 12px Arial"; g.save(); g.translate(296, 150); g.rotate(-0.06); g.fillText("IMPORTANT  -  PETITION ENCLOSED", 0, 0); g.restore();
		{ const x0 = 0, y0 = 160, W = 176, H = 96, sky = g.createLinearGradient(0, y0, 0, y0 + 60); sky.addColorStop(0, "#7fb3d9"); sky.addColorStop(1, "#d8e6ee"); g.fillStyle = sky; g.fillRect(x0, y0, W, H); // postcard: the city they went to
		  g.fillStyle = "#2f6e95"; g.fillRect(x0, y0 + 70, W, 26);
		  for (let k = 0; k < 14; k++) { const bw = 8 + r() * 10, bh = 18 + r() * 34, bx = x0 + 4 + k * 12; g.fillStyle = ["#8a8f96", "#b9a888", "#6d7378", "#c4b9a2"][k % 4]; g.fillRect(bx, y0 + 70 - bh, bw, bh); g.fillStyle = "rgba(255,240,180,0.7)"; for (let q = 0; q < 6; q++) g.fillRect(bx + 2 + (q % 2) * 4, y0 + 74 - bh + Math.floor(q / 2) * 7, 2, 3); }
		  g.fillStyle = "#f4efe2"; g.fillRect(x0, y0, W, 17); g.fillStyle = "#b8352c"; g.font = "bold italic 12px Georgia, serif"; g.textAlign = "center"; g.fillText("Greetings from Toronto", x0 + W / 2, y0 + 13);
		  g.strokeStyle = "#f4efe2"; g.lineWidth = 4; g.strokeRect(x0 + 2, y0 + 2, W - 4, H - 4); }
		g.fillStyle = "rgba(110,90,60,0.06)"; for (let k = 0; k < 2500; k++) g.fillRect(r() * w, r() * h, 2, 2);
	}
	static paintArt(g, w, h) { // left: the outport painting (512 x 340). right: three ship portraits + the blue-and-white plate (256 cells)
		let s = 1949; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
		g.fillStyle = "#e9dfc8"; g.fillRect(0, 0, w, h);
		{ const W = 512, H = 340, sky = g.createLinearGradient(0, 0, 0, 150); sky.addColorStop(0, "#9fbfd6"); sky.addColorStop(1, "#e8e4d4"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
		  for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(40 + k * 85 + r() * 30, 30 + r() * 40, 30 + r() * 25, 9 + r() * 6, 0, 0, 7); g.fill(); }
		  poly([[0, 150], [70, 95], [150, 120], [230, 80], [330, 115], [420, 70], [512, 105], [512, 230], [0, 230]], "#4f6b4a"); // the hills round the harbour
		  poly([[0, 175], [90, 140], [180, 165], [260, 150], [360, 168], [440, 140], [512, 160], [512, 240], [0, 240]], "#6f7f58");
		  const wg = g.createLinearGradient(0, 220, 0, H); wg.addColorStop(0, "#3d6b8a"); wg.addColorStop(1, "#24465e"); g.fillStyle = wg; g.fillRect(0, 222, W, H - 222);
		  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1.2; for (let k = 0; k < 40; k++) { const x = r() * W, y = 232 + r() * 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 14, y); g.stroke(); }
		  const cols = ["#b8352c", "#e2b33c", "#2e5c8a", "#f2efe6", "#3f7a4a", "#d9773a", "#7a2a2a", "#5aa0b8"];
		  const house = (x, y, sc, c) => { const hw = 13 * sc, hh = 15 * sc; poly([[x - hw, y], [x + hw, y], [x + hw, y - hh], [x - hw, y - hh]], c); poly([[x - hw - 2, y - hh], [x + hw + 2, y - hh], [x, y - hh - 11 * sc]], "#2c2a2a");
			g.fillStyle = "#f4ecd0"; for (const dx of [-0.5, 0.5]) g.fillRect(x + dx * hw - 2.5 * sc, y - hh * 0.72, 5 * sc, 5 * sc); };
		  for (let k = 0; k < 16; k++) { const x = 25 + k * 30 + r() * 12, y = 170 + Math.sin(k * 1.7) * 18 + r() * 10; if (x > 300 && x < 400) continue; house(x, y, 0.85 + r() * 0.3, cols[k % cols.length]); }
		  for (let k = 0; k < 8; k++) { const x = 30 + k * 34 + r() * 8, y = 205 + r() * 10; house(x, y, 1, cols[(k * 3) % cols.length]); }
		  poly([[340, 158], [372, 158], [372, 130], [340, 130]], "#f2efe6"); poly([[336, 130], [376, 130], [356, 112]], "#3a3a3a"); poly([[350, 112], [362, 112], [362, 88], [350, 88]], "#f2efe6"); poly([[348, 88], [364, 88], [356, 70]], "#3a3a3a"); // church
		  for (const [x0, ww] of [[20, 70], [120, 60], [210, 80]]) { g.fillStyle = "#6b4a33"; g.fillRect(x0, 214, ww, 6); g.fillStyle = "#8a6a4a"; g.fillRect(x0 + 6, 200, ww * 0.55, 15); poly([[x0 + 3, 200], [x0 + ww * 0.55 + 9, 200], [x0 + ww * 0.3 + 6, 191]], "#4a3a2e"); g.fillStyle = "#4a3627"; for (let k = 0; k < ww; k += 9) g.fillRect(x0 + k, 220, 2, 14); } // stages on stilts
		  for (const [x, y, c] of [[90, 262, "#d9d2c0"], [170, 280, "#3f7a4a"], [300, 250, "#b8352c"], [400, 290, "#e2b33c"]]) { poly([[x - 18, y], [x + 18, y], [x + 12, y + 7], [x - 12, y + 7]], c); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 14, y + 7, 28, 2); }
		  poly([[440, 210], [490, 210], [496, 214], [486, 222], [444, 222]], "#2a2a2a"); g.fillStyle = "#e8e0c8"; g.fillRect(452, 196, 26, 14); // ferry at the wharf
		  poly([[470, 150], [486, 150], [482, 100], [474, 100]], "#f2efe6"); g.fillStyle = "#b8352c"; g.fillRect(473, 92, 10, 9); g.fillRect(472, 120, 12, 6); // lighthouse
		  g.fillStyle = "rgba(120,90,50,0.08)"; for (let k = 0; k < 3000; k++) g.fillRect(r() * W, r() * H, 2, 2); }
		// three different boats the family knew, each its own naive painting
		const sky = (ox, oy, sz, c0, c1, sea, hz = 0.66) => { const gr = g.createLinearGradient(0, oy, 0, oy + sz * hz); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(ox, oy, sz, sz); g.fillStyle = sea; g.fillRect(ox, oy + sz * hz, sz, sz * (1 - hz)); };
		const chop = (ox, oy, sz, n, col, y0 = 0.7) => { g.strokeStyle = col; g.lineWidth = 1.5; for (let k = 0; k < n; k++) { const x = ox + r() * sz, y = oy + sz * y0 + r() * sz * (0.98 - y0); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 12, y); g.stroke(); } };
		const grain = (ox, oy, sz) => { g.fillStyle = "rgba(90,70,40,0.1)"; for (let k = 0; k < 900; k++) g.fillRect(ox + r() * sz, oy + r() * sz, 2, 2); };
		const mast = (x, y0, y1, w = 2) => { g.strokeStyle = "#3a2a1e"; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); };
		{ const ox = 512, oy = 0, S = 256; // 1. the Banks schooner, green hull, gaff sails, a gold evening sky
		  sky(ox, oy, S, "#e9c98a", "#c98d5a", "#3d5f63", 0.68); g.fillStyle = "rgba(255,240,200,0.5)"; g.beginPath(); g.arc(ox + 196, oy + 150, 22, 0, 7); g.fill();
		  chop(ox, oy, S, 16, "rgba(255,230,190,0.6)");
		  const hx = ox + 52, hy = oy + 176; poly([[hx, hy], [hx + 150, hy - 6], [hx + 138, hy + 14], [hx + 12, hy + 14]], "#2f5b3c"); g.fillStyle = "#efe8d6"; g.fillRect(hx + 8, hy + 2, 136, 3);
		  mast(hx + 50, hy, oy + 44); mast(hx + 104, hy - 3, oy + 36);
		  poly([[hx + 52, oy + 50], [hx + 52, hy - 8], [hx + 4, hy - 6], [hx + 10, oy + 64]], "#f1e7cf"); // foresail (gaff)
		  poly([[hx + 106, oy + 42], [hx + 106, hy - 10], [hx + 56, hy - 8], [hx + 62, oy + 58]], "#ece0c4"); // main
		  poly([[hx + 106, oy + 40], [hx + 150, hy - 10], [hx + 110, hy - 10]], "#f4ecd8"); // jib
		  g.strokeStyle = "rgba(80,60,40,0.5)"; g.lineWidth = 1; for (const [x, y] of [[hx + 10, oy + 64], [hx + 62, oy + 58]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 42, y - 14); g.stroke(); }
		  poly([[hx + 104, oy + 36], [hx + 118, oy + 39], [hx + 104, oy + 42]], "#a8322a"); grain(ox, oy, S); }
		{ const ox = 768, oy = 0, S = 256; // 2. the coastal boat that brought the mail: black hull, white house, red funnel, a grey day and the cliffs
		  sky(ox, oy, S, "#b9c2c6", "#dfe2df", "#4e6670", 0.64); poly([[ox, oy + 166], [ox, oy + 92], [ox + 30, oy + 84], [ox + 62, oy + 104], [ox + 84, oy + 140], [ox + 96, oy + 166]], "#5d6458"); poly([[ox, oy + 92], [ox + 30, oy + 84], [ox + 52, oy + 96], [ox + 10, oy + 100]], "#e9ece9");
		  chop(ox, oy, S, 14, "rgba(235,240,240,0.6)", 0.68);
		  const hx = ox + 80, hy = oy + 178; poly([[hx, hy - 8], [hx + 160, hy - 12], [hx + 150, hy + 14], [hx + 10, hy + 14]], "#1c1c1e"); g.fillStyle = "#a8322a"; g.fillRect(hx + 10, hy + 9, 140, 4);
		  g.fillStyle = "#f2efe6"; g.fillRect(hx + 46, hy - 32, 72, 22); g.fillRect(hx + 60, hy - 46, 40, 14); g.fillStyle = "#3d4a52"; for (let k = 0; k < 6; k++) g.fillRect(hx + 50 + k * 11, hy - 27, 6, 6);
		  g.fillStyle = "#c79a3a"; g.fillRect(hx + 102, hy - 74, 14, 30); g.fillStyle = "#a8322a"; g.fillRect(hx + 102, hy - 66, 14, 6); g.fillStyle = "#1c1c1e"; g.fillRect(hx + 102, hy - 78, 14, 6); // funnel
		  g.fillStyle = "rgba(80,80,80,0.35)"; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(hx + 104 - k * 11, hy - 86 - k * 3, 6 + k * 2, 0, 7); g.fill(); }
		  mast(hx + 24, hy - 10, oy + 70, 1.5); mast(hx + 140, hy - 12, oy + 80, 1.5); g.strokeStyle = "rgba(40,40,40,0.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(hx + 24, oy + 70); g.lineTo(hx + 140, oy + 80); g.stroke();
		  grain(ox, oy, S); }
		{ const ox = 512, oy = 256, S = 256; // 3. the sealing steamer jammed in the ice, men out on the pans
		  sky(ox, oy, S, "#cfdbe3", "#eef1f0", "#3c5866", 0.6);
		  const hx = ox + 60, hy = oy + 158; poly([[hx, hy - 6], [hx + 140, hy - 10], [hx + 128, hy + 12], [hx + 12, hy + 12]], "#3a2e28");
		  mast(hx + 22, hy - 8, oy + 70); mast(hx + 74, hy - 8, oy + 58); mast(hx + 126, hy - 10, oy + 76);
		  for (const [x, y] of [[hx + 22, oy + 82], [hx + 74, oy + 70], [hx + 126, hy - 70]]) { g.fillStyle = "#d9d2c0"; g.fillRect(x - 12, y, 24, 5); }
		  g.fillStyle = "#1c1c1e"; g.fillRect(hx + 90, hy - 40, 12, 32); g.fillStyle = "rgba(60,60,60,0.4)"; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(hx + 92 + k * 10, hy - 48 - k * 4, 5 + k * 2, 0, 7); g.fill(); }
		  g.fillStyle = "#f4f6f6"; for (let k = 0; k < 26; k++) { const x = ox + r() * S, y = oy + S * 0.62 + r() * S * 0.36, w2 = 14 + r() * 40; poly([[x, y], [x + w2, y - 2], [x + w2 - 6, y + 6 + r() * 4], [x + 4, y + 7]], k % 3 ? "#f4f6f6" : "#dfe7ec"); }
		  g.fillStyle = "#2a2422"; for (let k = 0; k < 9; k++) { const x = ox + 30 + r() * 200, y = oy + 176 + r() * 60; g.fillRect(x, y - 6, 2, 6); }
		  grain(ox, oy, S); }
		{ const cx = 896, cy = 384; g.fillStyle = "#f4f2ec"; g.fillRect(768, 256, 256, 256); g.strokeStyle = "#2a4c8c"; // the plate: blue rim pattern, ship in the well
		  g.lineWidth = 3; for (const rr of [122, 100, 62]) { g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); }
		  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.fillStyle = "#2a4c8c"; g.beginPath(); g.ellipse(cx + Math.cos(a) * 111, cy + Math.sin(a) * 111, 9, 5, a, 0, 7); g.fill(); }
		  g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 40, cy + 22); g.lineTo(cx + 40, cy + 22); g.lineTo(cx + 30, cy + 34); g.lineTo(cx - 32, cy + 34); g.closePath(); g.stroke();
		  for (const mx of [cx - 18, cx + 14]) { g.beginPath(); g.moveTo(mx, cy + 22); g.lineTo(mx, cy - 42); g.stroke(); for (let k = 0; k < 3; k++) g.strokeRect(mx - 13 + k, cy - 36 + k * 18, 26 - 2 * k, 14); }
		  for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(cx - 48 + k * 24, cy + 46, 10, Math.PI, 0); g.stroke(); } }
	}
	static paintGrain(g, w, h) { // pale wood grain (tinted by vertex colour): long wavy late-wood lines, a few pores and a knot
		let s = 3301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		g.fillStyle = "#f2f0ec"; g.fillRect(0, 0, w, h);
		for (let k = 0; k < 140; k++) {
			const y0 = r() * h, amp = 2 + r() * 7, fq = 0.004 + r() * 0.01, ph = r() * 6, a = 0.05 + r() * 0.16, lw = 0.6 + r() * 2.4;
			g.strokeStyle = `rgba(60,35,15,${a})`; g.lineWidth = lw; g.beginPath();
			for (let x = -4; x <= w + 4; x += 8) { const y = y0 + Math.sin(x * fq * 6.283 + ph) * amp + Math.sin(x * 0.031 + ph * 2) * 1.2; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
			g.stroke();
		}
		for (let k = 0; k < 1800; k++) { g.fillStyle = `rgba(50,30,15,${0.05 + r() * 0.12})`; g.fillRect(r() * w, r() * h, 2 + r() * 5, 1); }
		g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
	}
	static paintWeave(g, w, h) { // plain weave + a little slub and pilling, near white so the vertex colour carries the hue
		let s = 4111; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		g.fillStyle = "#eeeeee"; g.fillRect(0, 0, w, h);
		for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (((x + y) / 2) % 2) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.06})`; g.fillRect(x, y, 2, 2); }
		for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; g.fillRect(0, r() * h, w, 1 + r() * 2); g.fillRect(r() * w, 0, 1, h); }
		for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.25})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r(), 0, 7); g.fill(); }
	}
	static paintNews(g, w, h) { // two pages of a local paper: masthead, headlines, grey columns, a halftone photo
		let s = 777; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		g.fillStyle = "#e9e5d8"; g.fillRect(0, 0, w, h);
		for (const x0 of [0, w / 2]) {
			const pw = w / 2, m = 14;
			if (x0 === 0) { g.fillStyle = "#1a1a1a"; g.font = "bold 22px Georgia, serif"; g.textAlign = "center"; g.fillText("The Evening Telegram", pw / 2, 34); g.fillRect(m, 42, pw - 2 * m, 2);
				g.font = "bold 15px Georgia, serif"; g.fillText("LAST FERRY SAILS SATURDAY", pw / 2, 64); g.font = "10px Georgia, serif"; g.fillText("Families leave island under resettlement plan", pw / 2, 78); }
			const top = x0 === 0 ? 90 : 20, cols = 4, cw = (pw - 2 * m - (cols - 1) * 8) / cols;
			for (let c = 0; c < cols; c++) for (let y = top; y < h - 12; y += 5) { if (x0 === 0 && c < 2 && y > top + 6 && y < top + 70) continue; g.fillStyle = `rgba(30,30,30,${0.35 + r() * 0.2})`; g.fillRect(x0 + m + c * (cw + 8), y, cw * (y % 40 === 0 ? 0.6 : 0.92 + r() * 0.08), 2); }
			if (x0 === 0) { const px = m, py = top + 8, pw2 = 2 * cw + 8, ph = 60; for (let y = 0; y < ph; y += 3) for (let x = 0; x < pw2; x += 3) { const v = 0.5 + 0.5 * Math.sin(x * 0.06) * Math.cos(y * 0.09) + (y > ph * 0.6 ? 0.3 : 0); g.fillStyle = "#222"; g.beginPath(); g.arc(px + x, py + y, 1.4 * (1 - Math.min(1, v)) + 0.2, 0, 7); g.fill(); } }
		}
		g.fillStyle = "rgba(160,140,90,0.1)"; g.fillRect(w / 2 - 3, 0, 6, h);
	}
	static paintRose(g, w, h) { // front room paper: cream ground, faded pink rose sprays on a trellis of fine stripes
		let s = 811; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, w, h);
		for (let k = 0; k < 2000; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "160,130,100" : "255,250,235"},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
		g.strokeStyle = "rgba(170,140,110,0.22)"; g.lineWidth = 2;
		for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, 0); g.lineTo(x + 32, h); g.stroke(); }
		const rose = (cx, cy, sc) => {
			g.strokeStyle = "rgba(95,120,80,0.75)"; g.lineWidth = 2.2 * sc;
			for (const a of [-0.9, 0.6, 2.4]) { g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * 18 * sc, cy + Math.sin(a) * 6 * sc, cx + Math.cos(a) * 28 * sc, cy + Math.sin(a) * 22 * sc); g.stroke();
				g.fillStyle = "rgba(105,135,85,0.8)"; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26 * sc, cy + Math.sin(a) * 20 * sc, 7 * sc, 3.5 * sc, a, 0, 7); g.fill(); }
			for (let q = 0; q < 3; q++) { const rr = (11 - q * 3) * sc; g.fillStyle = ["#c98a86", "#b8706e", "#a35c5c"][q]; g.beginPath(); g.ellipse(cx + (q - 1) * 1.5 * sc, cy - q * sc, rr * 1.1, rr, 0.3 * q, 0, 7); g.fill(); }
			g.strokeStyle = "rgba(120,60,60,0.5)"; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy - 2 * sc, 4 * sc, 0.5, 4.5); g.stroke();
			g.fillStyle = "#c98a86"; g.beginPath(); g.ellipse(cx + 20 * sc, cy - 14 * sc, 5 * sc, 4 * sc, 0, 0, 7); g.fill();
		};
		for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
			const cx = col * 128 + (row % 2) * 64 + 32 + dx, cy = row * 128 + 64 + dy; if (cx < -60 || cx > w + 60 || cy < -60 || cy > h + 60) continue; rose(cx, cy, row % 2 ? 0.8 : 1.0);
		}
		g.fillStyle = "rgba(120,90,60,0.06)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
	}
	static paintStripe(g, w, h) { // bedroom/hall paper: soft sage stripes with a small sprig between
		let s = 923; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		g.fillStyle = "#dfe0cc"; g.fillRect(0, 0, w, h);
		for (let x = 0; x < w; x += 64) { g.fillStyle = "rgba(130,150,115,0.45)"; g.fillRect(x, 0, 14, h); g.fillStyle = "rgba(130,150,115,0.25)"; g.fillRect(x + 18, 0, 3, h); g.fillRect(x - 7, 0, 3, h); }
		for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) {
			const cx = x + 40, cy = y + ((x / 64) % 2 ? 16 : 48);
			g.strokeStyle = "rgba(110,125,90,0.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy + 9); g.quadraticCurveTo(cx + 3, cy, cx, cy - 8); g.stroke();
			for (const [dx, dy, c] of [[-4, -6, "#d8a6a0"], [4, -3, "#d8a6a0"], [0, -10, "#e8c890"]]) { g.fillStyle = c; g.beginPath(); g.arc(cx + dx, cy + dy, 3, 0, 7); g.fill(); }
		}
		for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,110,90" : "255,255,245"},${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
	}
	static paintLino(g, w, h) { // kitchen canvas/lino: worn floral squares, walked pale in the middle
		let s = 515; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const B = 128;
		for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
			g.fillStyle = (x / B + y / B) % 2 ? "#8c3b32" : "#b88d4a"; g.fillRect(x, y, B, B);
			g.fillStyle = "#e3d7b4"; g.fillRect(x + 8, y + 8, B - 16, B - 16);
			g.fillStyle = (x / B + y / B) % 2 ? "#4f6b58" : "#8c3b32"; g.save(); g.translate(x + B / 2, y + B / 2); g.rotate(Math.PI / 4); g.fillRect(-26, -26, 52, 52); g.restore();
			g.fillStyle = "#e3d7b4"; g.beginPath(); g.arc(x + B / 2, y + B / 2, 13, 0, 7); g.fill();
			for (const [dx, dy] of [[14, 14], [B - 14, 14], [14, B - 14], [B - 14, B - 14]]) { g.fillStyle = "#4f6b58"; g.beginPath(); g.arc(x + dx, y + dy, 6, 0, 7); g.fill(); }
		}
		for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(235,225,200,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 40, 4 + r() * 20, r() * 3, 0, 7); g.fill(); }
		for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(40,30,20,${0.1 + r() * 0.2})`; g.lineWidth = 1; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30); g.stroke(); }
	}
	static paintRunner(g, w, h) { // hooked hall runner: stripes and a diamond band
		const C = ["#5a3a32", "#8a6a3a", "#3e5a5a", "#a88a62", "#6a2e2a"];
		for (let y = 0; y < h; y += 16) { g.fillStyle = C[(y / 16) % C.length]; g.fillRect(0, y, w, 16); }
		g.fillStyle = "#3a2a22"; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h);
		for (let y = 0; y < h; y += 64) { g.fillStyle = "#d8c8a0"; g.beginPath(); g.moveTo(w / 2, y + 8); g.lineTo(w - 26, y + 32); g.lineTo(w / 2, y + 56); g.lineTo(26, y + 32); g.fill(); g.fillStyle = "#8a2e2a"; g.beginPath(); g.arc(w / 2, y + 32, 9, 0, 7); g.fill(); }
		g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) if ((x + y) % 6 === 0) g.fillRect(x, y, 2, 2);
	}
	static paintQuilt(g, w, h) { // patchwork: little squares of shirting, florals, ginghams, with a stitched border
		let s = 3301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const C = ["#b85450", "#e8dcb8", "#5a7aa0", "#d8b860", "#7a9a6a", "#c88a9a", "#f2ece0", "#8a5a3a"], B = 64;
		for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
			const c = C[Math.floor(r() * C.length)]; g.fillStyle = c; g.fillRect(x, y, B, B);
			const kind = Math.floor(r() * 4);
			if (kind === 0) { g.fillStyle = "rgba(255,255,255,0.35)"; for (let q = 0; q < B; q += 8) { g.fillRect(x + q, y, 4, B); g.fillRect(x, y + q, B, 4); } }
			if (kind === 1) for (let q = 0; q < 10; q++) { g.fillStyle = C[Math.floor(r() * C.length)]; g.beginPath(); g.arc(x + r() * B, y + r() * B, 3 + r() * 3, 0, 7); g.fill(); }
			if (kind === 2) { g.fillStyle = "rgba(0,0,0,0.12)"; for (let q = 0; q < B; q += 6) g.fillRect(x + q, y, 2, B); }
			g.strokeStyle = "rgba(255,250,235,0.7)"; g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeRect(x + 3, y + 3, B - 6, B - 6); g.setLineDash([]);
			g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(x, y, B, 1); g.fillRect(x, y, 1, B);
		}
	}
	static paintAfghan(g, w, h) { // granny squares: rings of colour, black edge, crocheted texture
		let s = 4411; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const C = ["#c0392b", "#e6b33c", "#2e6b8a", "#5d8a3c", "#8e44ad", "#d35400", "#f0e6cc"], B = 64;
		g.fillStyle = "#1e1a18"; g.fillRect(0, 0, w, h);
		for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
			const ring = [C[Math.floor(r() * C.length)], C[Math.floor(r() * C.length)], C[Math.floor(r() * C.length)]];
			for (let q = 0; q < 3; q++) { const m = 5 + q * 9; g.fillStyle = ring[q]; g.fillRect(x + m, y + m, B - 2 * m, B - 2 * m); g.fillStyle = "rgba(30,26,24,0.85)"; g.fillRect(x + m + 6, y + m + 6, B - 2 * m - 12, B - 2 * m - 12); g.fillStyle = ring[q]; g.fillRect(x + m + 7, y + m + 7, B - 2 * m - 14, B - 2 * m - 14); }
			g.fillStyle = "rgba(0,0,0,0.25)"; for (let q = 0; q < 60; q++) g.fillRect(x + r() * B, y + r() * B, 2, 2);
		}
	}
	static paintOil(g, w, h) { // oilcloth: red-and-white check with little blue flowers
		const B = 32;
		for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) { const a = (x / B) % 2, b = (y / B) % 2; g.fillStyle = a && b ? "#b23a34" : a || b ? "#e8a8a0" : "#f6f0e6"; g.fillRect(x, y, B, B); }
		for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = "#3a5a9a"; for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283; g.beginPath(); g.arc(x + 16 + Math.cos(a) * 4, y + 16 + Math.sin(a) * 4, 3, 0, 7); g.fill(); } g.fillStyle = "#f0d060"; g.beginPath(); g.arc(x + 16, y + 16, 2.5, 0, 7); g.fill(); }
		g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, 0, w, h);
	}
	static paintCard(g, w, h) { // cardboard box faces (4 x 2 cells): plain, marker labels, taped top
		let s = 6661; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const labels = [null, "KITCHEN", "DISHES", "FRONT ROOM", "BEDROOM", "FRAGILE", "TOP", "PHOTOS"];
		for (let k = 0; k < 8; k++) {
			const x0 = (k % 4) * 128, y0 = Math.floor(k / 4) * 128;
			g.fillStyle = "#b08a5a"; g.fillRect(x0, y0, 128, 128);
			for (let q = 0; q < 300; q++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,60,30" : "220,190,140"},${r() * 0.12})`; g.fillRect(x0 + r() * 128, y0 + r() * 128, 2, 2); }
			g.fillStyle = "rgba(80,55,30,0.18)"; for (let q = 0; q < 128; q += 4) g.fillRect(x0 + q, y0, 1, 128);
			if (k === 6) { g.fillStyle = "rgba(60,40,20,0.35)"; g.fillRect(x0, y0 + 62, 128, 3); g.fillStyle = "rgba(215,190,140,0.85)"; g.fillRect(x0 + 50, y0, 28, 128); g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(x0 + 52, y0, 6, 128); continue; }
			if (labels[k]) {
				g.save(); g.translate(x0 + 64, y0 + 70); g.rotate((r() - 0.5) * 0.18);
				g.fillStyle = "#1c1c22"; g.font = `bold ${labels[k].length > 8 ? 18 : 24}px "Marker Felt", "Comic Sans MS", "Segoe Print", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
				g.fillText(labels[k], 0, 0); if (k === 5) { g.strokeStyle = "#1c1c22"; g.lineWidth = 2; g.beginPath(); g.moveTo(-40, 16); g.lineTo(40, 16); g.stroke(); }
				g.restore();
			}
			g.fillStyle = "rgba(215,190,140,0.75)"; g.fillRect(x0, y0, 128, 10);
		}
	}
	static paintPics(g, w, h) { // 16 cells (4 x 4, each 256 px): family photographs, prints, the calendar, the clock, a crayon drawing
		let s = 2024; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const cell = (i, f) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
		const grad = (x0, y0, x1, y1, a, b) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
		const bg = (a, b) => { g.fillStyle = grad(0, 0, 0, 256, a, b); g.fillRect(0, 0, 256, 256); };
		const vignette = (k = 0.45) => { const gr = g.createRadialGradient(128, 118, 60, 128, 128, 190); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, `rgba(20,12,4,${k})`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
		const grain = (a = 0.07) => { for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * a})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); } };
		const tone = (col, a) => { g.globalCompositeOperation = "multiply"; g.fillStyle = col; g.globalAlpha = a; g.fillRect(0, 0, 256, 256); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
		// a person, head-and-shoulders or full: soft studio light from the left, no real likeness
		const person = (cx, cy, sc, o) => {
			const skin = o.skin || "#d6b08c", dark = o.dark || "#2b2420", hair = o.hair || "#3a2a1e";
			g.fillStyle = dark; g.beginPath(); g.moveTo(cx - 62 * sc, cy + 150 * sc); g.bezierCurveTo(cx - 64 * sc, cy + 70 * sc, cx - 40 * sc, cy + 52 * sc, cx, cy + 50 * sc); g.bezierCurveTo(cx + 40 * sc, cy + 52 * sc, cx + 64 * sc, cy + 70 * sc, cx + 62 * sc, cy + 150 * sc); g.fill();
			if (o.collar) { g.fillStyle = o.collar; g.beginPath(); g.moveTo(cx - 16 * sc, cy + 48 * sc); g.lineTo(cx, cy + 72 * sc); g.lineTo(cx + 16 * sc, cy + 48 * sc); g.fill(); }
			if (o.tie) { g.fillStyle = o.tie; g.fillRect(cx - 4 * sc, cy + 56 * sc, 8 * sc, 40 * sc); }
			g.fillStyle = skin; g.fillRect(cx - 9 * sc, cy + 26 * sc, 18 * sc, 26 * sc);
			g.fillStyle = grad(cx - 30 * sc, 0, cx + 30 * sc, 0, skin, o.shade || "#9c7a5c"); g.beginPath(); g.ellipse(cx, cy, 24 * sc, 31 * sc, 0, 0, 7); g.fill();
			g.fillStyle = "rgba(60,35,20,0.55)"; for (const dx of [-9, 9]) { g.beginPath(); g.ellipse(cx + dx * sc, cy - 3 * sc, 3.2 * sc, 1.8 * sc, 0, 0, 7); g.fill(); }
			g.fillStyle = "rgba(90,50,40,0.35)"; g.fillRect(cx - 6 * sc, cy + 15 * sc, 12 * sc, 2 * sc);
			g.fillStyle = "rgba(0,0,0,0.12)"; g.beginPath(); g.ellipse(cx + 3 * sc, cy + 6 * sc, 3 * sc, 7 * sc, 0, 0, 7); g.fill();
			g.fillStyle = hair;
			if (o.long) { g.beginPath(); g.ellipse(cx, cy - 6 * sc, 30 * sc, 34 * sc, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 30 * sc, cy - 6 * sc, 10 * sc, 44 * sc); g.fillRect(cx + 20 * sc, cy - 6 * sc, 10 * sc, 44 * sc); }
			else if (o.bun) { g.beginPath(); g.ellipse(cx, cy - 14 * sc, 27 * sc, 22 * sc, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(cx, cy - 36 * sc, 11 * sc, 0, 7); g.fill(); }
			else { g.beginPath(); g.ellipse(cx, cy - 12 * sc, 26 * sc, 21 * sc, 0, Math.PI * 1.02, -0.02); g.fill(); }
			if (o.cap) { g.fillStyle = o.cap; g.beginPath(); g.ellipse(cx, cy - 22 * sc, 28 * sc, 14 * sc, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 6 * sc, cy - 24 * sc, 40 * sc, 6 * sc); }
			if (o.veil) { g.fillStyle = "rgba(245,240,230,0.55)"; g.beginPath(); g.moveTo(cx - 26 * sc, cy - 20 * sc); g.quadraticCurveTo(cx - 70 * sc, cy + 60 * sc, cx - 60 * sc, cy + 150 * sc); g.lineTo(cx + 60 * sc, cy + 150 * sc); g.quadraticCurveTo(cx + 70 * sc, cy + 60 * sc, cx + 26 * sc, cy - 20 * sc); g.fill(); }
			if (o.mortar) { g.fillStyle = "#151515"; g.beginPath(); g.moveTo(cx - 34 * sc, cy - 30 * sc); g.lineTo(cx, cy - 42 * sc); g.lineTo(cx + 34 * sc, cy - 30 * sc); g.lineTo(cx, cy - 20 * sc); g.fill(); g.strokeStyle = "#d8b040"; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(cx, cy - 31 * sc); g.lineTo(cx + 28 * sc, cy - 10 * sc); g.stroke(); }
		};
		const sepia = "#b08a5a", bw = "#9a9a96";
		// 0: oval studio portrait, a woman with her hair up, sepia
		cell(0, () => { bg("#d8c4a0", "#9c8060"); g.save(); g.beginPath(); g.ellipse(128, 128, 104, 122, 0, 0, 7); g.clip(); bg("#cdb592", "#7d6446"); person(128, 108, 1.15, { bun: 1, dark: "#2a201a", collar: "#e8dcc8", skin: "#dcc0a0", shade: "#a0805e" }); vignette(0.6); g.restore(); tone(sepia, 0.35); grain(); });
		// 1: a man in a peaked cap and a heavy sweater, black and white
		cell(1, () => { bg("#c8c8c4", "#6a6a66"); person(128, 112, 1.05, { cap: "#222", dark: "#3a3a3a", skin: "#bcbcb6", shade: "#7a7a76" }); g.fillStyle = "rgba(255,255,255,0.08)"; for (let y = 175; y < 256; y += 6) g.fillRect(70, y, 116, 2); vignette(0.5); tone(bw, 0.25); grain(0.09); });
		// 2: a wedding: the bride in her veil, him in a dark suit, sepia
		cell(2, () => { bg("#d6c2a0", "#8a6e4e"); person(92, 112, 0.82, { veil: 1, dark: "#f2ece0", long: 1, hair: "#4a3424", skin: "#dec4a4", shade: "#a48464" }); person(166, 104, 0.86, { dark: "#1e1a18", collar: "#f2ece0", tie: "#2a2a2a", skin: "#d6b896", shade: "#9a7a5a" });
			g.fillStyle = "#f6f0e2"; for (let q = 0; q < 8; q++) { g.beginPath(); g.arc(84 + Math.cos(q) * 10, 214 + Math.sin(q) * 8, 6, 0, 7); g.fill(); } vignette(0.55); tone(sepia, 0.3); grain(); });
		// 3: a little girl in a red dress outside, faded colour print with a white border
		cell(3, () => { g.fillStyle = "#f2eee4"; g.fillRect(0, 0, 256, 256); g.save(); g.beginPath(); g.rect(14, 14, 228, 200); g.clip(); bg("#9ab8cc", "#d6d0b8"); g.fillStyle = "#a8b49a"; g.fillRect(14, 160, 228, 60); g.fillStyle = "#e8e0d0"; g.fillRect(150, 70, 70, 90); g.fillStyle = "#7a4a3a"; g.beginPath(); g.moveTo(144, 72); g.lineTo(185, 40); g.lineTo(226, 72); g.fill();
			person(100, 104, 0.72, { dark: "#c0453c", long: 1, hair: "#7a4a2a", skin: "#e8c2a0", shade: "#b89070", collar: "#f2ece0" }); g.restore(); g.fillStyle = "rgba(255,240,200,0.18)"; g.fillRect(0, 0, 256, 256); grain(0.05); });
		// 4: oil painting of the island: the hill, the white houses, the lighthouse, a punt on the water
		cell(4, () => { bg("#c4d2dc", "#eef0ea"); g.fillStyle = "#e8d8b0"; g.fillRect(0, 120, 256, 6);
			g.fillStyle = grad(0, 140, 0, 256, "#4a6a8a", "#2e4a66"); g.fillRect(0, 140, 256, 116);
			for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,150,180" : "30,50,70"},0.6)`; g.fillRect(r() * 256, 146 + r() * 105, 10 + r() * 24, 2); }
			g.fillStyle = "#4e6a44"; g.beginPath(); g.moveTo(-10, 146); g.bezierCurveTo(40, 60, 170, 50, 266, 146); g.fill();
			g.fillStyle = "#6a8a58"; g.beginPath(); g.moveTo(-10, 146); g.bezierCurveTo(50, 90, 120, 92, 160, 146); g.fill();
			g.fillStyle = "#8a8a84"; g.beginPath(); g.moveTo(190, 146); g.lineTo(206, 120); g.lineTo(236, 128); g.lineTo(246, 146); g.fill();
			g.fillStyle = "#f2efe6"; g.fillRect(214, 82, 12, 40); g.fillStyle = "#b03028"; g.fillRect(212, 74, 16, 9); g.fillStyle = "#f8e8a0"; g.fillRect(216, 76, 8, 5);
			for (const [hx, hy, c] of [[60, 112, "#f2efe6"], [92, 104, "#c8543a"], [124, 112, "#e8d88a"], [40, 126, "#f2efe6"]]) { g.fillStyle = c; g.fillRect(hx, hy, 18, 13); g.fillStyle = "#3a2a2a"; g.beginPath(); g.moveTo(hx - 2, hy + 1); g.lineTo(hx + 9, hy - 8); g.lineTo(hx + 20, hy + 1); g.fill(); }
			g.fillStyle = "#e8e2d2"; g.beginPath(); g.moveTo(80, 200); g.lineTo(132, 200); g.lineTo(124, 211); g.lineTo(88, 211); g.fill(); g.fillStyle = "#2a2a2a"; g.fillRect(104, 186, 2, 14);
			for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},0.06)`; g.fillRect(r() * 256, r() * 256, 3, 1); } });
		// 5: family group on the church steps, black and white
		cell(5, () => { bg("#d0d0cc", "#7a7a76"); g.fillStyle = "#e6e6e0"; g.fillRect(30, 20, 196, 120); g.fillStyle = "#3a3a3a"; g.fillRect(110, 70, 36, 70); g.fillStyle = "#b0b0aa"; for (let q = 0; q < 4; q++) g.fillRect(20, 140 + q * 10, 216, 5);
			const fam = [[46, 150, 0.36, { dark: "#2a2a28", cap: "#1a1a1a" }], [80, 146, 0.38, { dark: "#4a4a48", bun: 1 }], [112, 160, 0.3, { dark: "#6a6a66" }], [140, 164, 0.27, { dark: "#8a8a84", long: 1 }], [170, 148, 0.37, { dark: "#2a2a28" }], [204, 152, 0.35, { dark: "#3a3a38", bun: 1 }]];
			for (const [x, y, sc, o] of fam) person(x, y, sc, { skin: "#c4c4be", shade: "#8a8a86", ...o }); vignette(0.45); tone(bw, 0.2); grain(0.09); });
		// 6: the calendar: December, every day crossed off up to the 31st, which is circled
		cell(6, () => { g.fillStyle = "#f6f2e8"; g.fillRect(0, 0, 256, 256); g.fillStyle = grad(0, 8, 0, 96, "#6a8aa8", "#c8d8e0"); g.fillRect(10, 8, 236, 88); g.fillStyle = "#e8eef0"; g.beginPath(); g.moveTo(10, 96); g.lineTo(60, 60); g.lineTo(110, 80); g.lineTo(170, 50); g.lineTo(246, 90); g.lineTo(246, 96); g.fill(); g.fillStyle = "#3a5a7a"; g.fillRect(10, 76, 236, 20);
			g.fillStyle = "#2a2a2a"; g.font = "bold 20px Georgia, serif"; g.textAlign = "center"; g.fillText("DECEMBER", 128, 122);
			g.font = "11px Arial, sans-serif"; for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) { const n = row * 7 + col + 1; if (n > 31) continue; const x = 24 + col * 34, y = 146 + row * 22; g.fillStyle = "#333"; g.fillText(String(n), x, y);
				if (n < 31) { g.strokeStyle = "rgba(60,60,60,0.55)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 7, y - 9); g.lineTo(x + 7, y + 2); g.stroke(); } else { g.strokeStyle = "#3a3a3a"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 4, 13, 11, 0.2, 0, 7); g.stroke(); } } });
		// 7: clock face
		cell(7, () => { g.fillStyle = "#4a2e1a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#f2ecdc"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = "#2a2a2a";
			for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, r0 = k % 5 ? 100 : 88; g.lineWidth = k % 5 ? 2 : 5; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke(); }
			g.lineCap = "round"; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(-1.2) * 55, 128 + Math.sin(-1.2) * 55); g.stroke();
			g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(3.14) * 85, 128 + Math.sin(3.14) * 85); g.stroke(); g.fillStyle = "#2a2a2a"; g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill(); });
		// 8: school picture: a boy against the mottled blue backdrop, 70s colour
		cell(8, () => { const gr = g.createRadialGradient(128, 110, 20, 128, 128, 170); gr.addColorStop(0, "#8ab0d0"); gr.addColorStop(1, "#3a5a80"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
			for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.beginPath(); g.arc(r() * 256, r() * 256, 10 + r() * 30, 0, 7); g.fill(); }
			person(128, 104, 1.0, { dark: "#7a4a2a", collar: "#e8d8a0", hair: "#6a4426", skin: "#ecc6a2", shade: "#c09670" }); g.fillStyle = "rgba(255,220,160,0.12)"; g.fillRect(0, 0, 256, 256); grain(0.04); });
		// 9: two men on the stagehead with a punt behind, black and white
		cell(9, () => { bg("#dcdcd6", "#9a9a94"); g.fillStyle = "#8a8a84"; g.fillRect(0, 150, 256, 106); g.fillStyle = "#5a5a54"; for (let q = 0; q < 256; q += 22) g.fillRect(q, 150, 4, 106);
			g.fillStyle = "#c8c8c2"; g.beginPath(); g.moveTo(150, 140); g.lineTo(250, 140); g.lineTo(236, 158); g.lineTo(160, 158); g.fill();
			person(80, 100, 0.62, { cap: "#1a1a1a", dark: "#2e2e2c", skin: "#c0c0ba", shade: "#7a7a74" }); person(132, 96, 0.66, { dark: "#4a4a46", skin: "#c6c6c0", shade: "#80807a" });
			g.fillStyle = "#2e2e2c"; g.fillRect(56, 190, 44, 66); g.fillStyle = "#4a4a46"; g.fillRect(110, 190, 44, 66); vignette(0.4); tone(bw, 0.22); grain(0.1); });
		// 10: a baby in a long white christening gown, soft faded colour
		cell(10, () => { bg("#e8dcc8", "#b8a68a"); g.fillStyle = "#f8f4ec"; g.beginPath(); g.moveTo(96, 120); g.quadraticCurveTo(80, 220, 110, 256); g.lineTo(160, 256); g.quadraticCurveTo(180, 200, 160, 120); g.fill();
			person(128, 100, 0.72, { dark: "#f8f4ec", hair: "#d8c0a0", skin: "#f0d4b8", shade: "#d0a888" }); g.fillStyle = "#f8f4ec"; g.beginPath(); g.ellipse(128, 86, 30, 20, 0, Math.PI, 0); g.fill(); vignette(0.35); grain(0.04); });
		// 11: graduation, cap and gown, colour
		cell(11, () => { bg("#a8b8c8", "#5a6a7a"); person(128, 110, 1.0, { dark: "#141414", collar: "#f2ece0", long: 1, hair: "#5a3a22", skin: "#e8c4a0", shade: "#b89070", mortar: 1 }); g.fillStyle = "rgba(255,230,190,0.1)"; g.fillRect(0, 0, 256, 256); grain(0.04); });
		// 12: cross-stitch sampler: a saltbox house, flowers, a border, stitched in thread
		cell(12, () => { g.fillStyle = "#f0e8d6"; g.fillRect(0, 0, 256, 256);
			const st = (x, y, c) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y); g.lineTo(x, y + 5); g.stroke(); };
			for (let x = 14; x < 242; x += 7) { st(x, 14, "#8a3a3a"); st(x, 236, "#8a3a3a"); } for (let y = 21; y < 236; y += 7) { st(14, y, "#8a3a3a"); st(236, y, "#8a3a3a"); }
			for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) st(84 + x * 7, 110 + y * 7, "#b84a40");
			for (let y = 0; y < 6; y++) for (let x = 0; x <= 12 - y * 2; x++) st(84 + (x + y) * 7, 103 - y * 7, "#3a3a4a");
			for (const [x, y] of [[98, 124], [140, 124], [119, 145]]) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) st(x + a * 7, y + b * 7, "#f0e8d6");
			for (let k = 0; k < 6; k++) { const x = 44 + k * 32; for (let q = 0; q < 3; q++) st(x, 196 - q * 7, "#4a7a4a"); st(x - 7, 175, "#c86a8a"); st(x + 7, 175, "#c86a8a"); st(x, 168, "#c86a8a"); st(x, 175, "#e8c040"); }
			for (let x = 40; x < 216; x += 7) st(x, 58, "#3a5a8a"); });
		// 13: a lighthouse print, blue and white
		cell(13, () => { bg("#dce6ee", "#9ab4c8"); g.fillStyle = "#5a7a9a"; g.fillRect(0, 190, 256, 66); g.fillStyle = "#3a4a5a"; g.beginPath(); g.moveTo(40, 200); g.lineTo(90, 160); g.lineTo(170, 168); g.lineTo(230, 200); g.fill();
			g.fillStyle = "#f6f6f0"; g.beginPath(); g.moveTo(112, 168); g.lineTo(118, 70); g.lineTo(138, 70); g.lineTo(144, 168); g.fill(); g.fillStyle = "#c03a30"; for (const y of [90, 130]) g.fillRect(114, y, 28, 14); g.fillStyle = "#2a2a2a"; g.fillRect(114, 56, 28, 16); g.fillStyle = "#f8e8a0"; g.fillRect(120, 58, 16, 10);
			g.strokeStyle = "rgba(255,255,255,0.6)"; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(r() * 256, 200 + r() * 50); g.lineTo(r() * 256, 200 + r() * 50); g.stroke(); } });
		// 14: a crayon drawing: our house, a big sun, four of us holding hands, the boat
		cell(14, () => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 256, 256);
			const cr = (c, w2, pts) => { g.strokeStyle = c; g.lineWidth = w2; g.lineCap = "round"; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) g.lineTo(x + (r() - 0.5) * 2, y + (r() - 0.5) * 2); g.stroke(); };
			cr("#e8b020", 6, [[200, 40], [200, 40]]); g.fillStyle = "#f0c030"; g.beginPath(); g.arc(205, 45, 22, 0, 7); g.fill(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; cr("#f0c030", 3, [[205 + Math.cos(a) * 28, 45 + Math.sin(a) * 28], [205 + Math.cos(a) * 42, 45 + Math.sin(a) * 42]]); }
			g.fillStyle = "#c03a30"; g.fillRect(40, 100, 90, 70); cr("#2a2a2a", 4, [[34, 102], [85, 60], [136, 102]]); g.fillStyle = "#f0c860"; g.fillRect(56, 116, 22, 20); g.fillRect(96, 116, 22, 20);
			cr("#3a8a3a", 5, [[0, 190], [256, 186]]); cr("#3a6ac0", 5, [[0, 226], [256, 230]]);
			for (let k = 0; k < 4; k++) { const x = 150 + k * 24, hh = k > 1 ? 30 : 40; g.fillStyle = "#e8b890"; g.beginPath(); g.arc(x, 186 - hh - 8, 7, 0, 7); g.fill(); cr(["#3a6ac0", "#c03a8a", "#2a8a3a", "#e07020"][k], 4, [[x, 186 - hh], [x, 178]]); cr("#2a2a2a", 3, [[x, 178], [x - 5, 188]]); cr("#2a2a2a", 3, [[x, 178], [x + 5, 188]]); if (k < 3) cr("#2a2a2a", 2, [[x + 3, 186 - hh + 6], [x + 21, 186 - (k + 1 > 1 ? 30 : 40) + 6]]); }
			cr("#7a4a2a", 5, [[30, 238], [90, 238], [80, 248], [40, 248], [30, 238]]); });
		// 15: three youngsters on the back step, squinting, faded colour
		cell(15, () => { g.fillStyle = "#f2eee4"; g.fillRect(0, 0, 256, 256); g.save(); g.beginPath(); g.rect(12, 12, 232, 208); g.clip(); bg("#c8b8a0", "#9a8a70"); g.fillStyle = "#b85a48"; g.fillRect(12, 12, 232, 130); g.fillStyle = "#7a6a5a"; g.fillRect(12, 160, 232, 60);
			person(70, 118, 0.5, { dark: "#3a5a9a", hair: "#7a4a2a", skin: "#ecc4a0", shade: "#c09670" }); person(128, 108, 0.6, { dark: "#d0a040", long: 1, hair: "#5a3a22", skin: "#e8c09c", shade: "#b88e6a" }); person(186, 122, 0.46, { dark: "#a03a3a", hair: "#9a6a3a", skin: "#f0caa6", shade: "#c49a74" });
			g.restore(); g.fillStyle = "rgba(255,230,180,0.22)"; g.fillRect(0, 0, 256, 256); grain(0.05); });
	}
	// the way home: shovelled path from the end of the road to the porch steps, banks either side, old half-filled
	// footprints up the last stretch of road, a lantern post at the road end
	_homePath(front) {
		const K = this._newKit(), rnd = K.rnd;
		const roadEnd = [76, -56], door = [front[0], front[2]];
		const pts = [[roadEnd[0], roadEnd[1]], [(roadEnd[0] * 0.5 + door[0] * 0.5), (roadEnd[1] * 0.5 + door[1] * 0.5) + 0.5], door];
		this._layPath(K, pts, [roadEnd[0], 0, roadEnd[1]]);
		const bank = (A, B, side) => {
			const dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len, ids = [], nu = Math.ceil(len / 0.35), nv = 5;
			for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
				const t = i / nu, v = j / nv, off = side * (0.75 + v * 0.7), x = A[0] + dx * t + nx * off, z = A[1] + dz * t + nz * off;
				const hgt = 0.4 * Math.sin(Math.PI * v) * Math.min(1, Math.min(t, 1 - t) * 6) * (0.75 + 0.5 * this._fbm(x * 2, z * 2));
				const P = [x, this._Hmesh(x, z) + hgt - 0.02, z], k = 0.9 + 0.1 * this._fbm(x * 1.3, z * 1.3);
				ids.push(this._kv(K.snow, P, [x * 0.8, z * 0.8], [0.93 * k, 0.96 * k, k]));
			}
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; this._kf(K.snow, [ids[a], ids[a + 1], ids[a + nv + 2], ids[a + nv + 1]], [0, 1, 0]); }
		};
		for (let k = 0; k < pts.length - 1; k++) for (const sd of [-1, 1]) bank(pts[k], pts[k + 1], sd);
		const trail = [[62, -32], [67, -39], [72, -46], [74.5, -51], ...pts];
		const print = (x, z, a) => {
			const c = Math.cos(a), s = Math.sin(a), y = this._Hmesh(x, z) + 0.012, col = [0.6, 0.66, 0.78];
			const Q = (u, v) => [x + u * c + v * s, y, z - u * s + v * c];
			this._kQuad(K.snow, [Q(-0.06, 0.14), Q(0.06, 0.14), Q(0.05, -0.13), Q(-0.05, -0.13)], [[0, 0], [1, 0], [1, 1], [0, 1]], col, [0, 1, 0]);
		};
		for (let k = 0; k < trail.length - 1; k++) {
			const [ax, az] = trail[k], [bx, bz] = trail[k + 1], len = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
			for (let d = 0; d < len; d += 0.38) {
				const t = d / len, sd = Math.round(d / 0.38) % 2 ? 1 : -1, px = ax + (bx - ax) * t + Math.cos(a) * 0.12 * sd + (rnd() - 0.5) * 0.04, pz = az + (bz - az) * t - Math.sin(a) * 0.12 * sd;
				if (k < 4 && rnd() < 0.25) continue;
				print(px, pz, a + (rnd() - 0.5) * 0.15);
			}
		}
		const lx = roadEnd[0] - 1.6, lz = roadEnd[1] + 0.6, ly = this._Hmesh(lx, lz);
		this._kLBox(K.wood, this._kFrame(lx, lz, 0), 0, ly + 1.0, 0, 0.12, 2.2, 0.12, [0.32, 0.26, 0.2], "y");
		this._kLBox(K.paint, this._kFrame(lx, lz, 0), 0, ly + 2.18, 0, 0.26, 0.06, 0.26, [0.1, 0.1, 0.1]);
		this._kLBox(K.paint, this._kFrame(lx, lz, 0), 0, ly + 2.42, 0, 0.3, 0.08, 0.3, [0.1, 0.1, 0.1]);
		this._finishKit(K);
		const glow = new pc.Entity("lanternGlass"); this._root.addChild(glow);
		glow.addComponent("render", { type: "box", material: this._pmat("#FFD9A0", 2.5) }); glow.setLocalPosition(lx, ly + 2.3, lz); glow.setLocalScale(0.2, 0.2, 0.2);
		if (this.houseLight) { const l = new pc.Entity("lanternLight"); this._root.addChild(l); l.addComponent("light", { type: "omni", color: new pc.Color(1, 0.8, 0.55), range: 7, intensity: 1.1, castShadows: false }); l.setLocalPosition(lx, ly + 2.2, lz); }
	}
	_sec_home() {
		const P = this._P;
		// THE HOUSE: ours. the last lit windows, the door left open, the way up from the road shovelled and walked
		try { const home = this._buildHome(78, -62, -18.43); try { this._homePath(home.front); } catch (err) { this.warn?.("home path: " + err); } }
		catch (err) { this.warn?.("home: " + err); const hx = 78, hz = -62, hy = this._house(P.red, hx, hz, 8, 6.5, 7); this._box(P.glow, hx - 1.5, hy + 1.8, hz + 3.53, 1.4, 1.2, 0.05, 0, false, 2); }
	}
}
export class ResettlingHome extends ArrivalScript {
	static scriptName = "resettlingHome";
	initialize() {
		const R = (globalThis.__resettling = globalThis.__resettling || { pending: [] });
		this._reg = { name: "home", deps: [], build: "_sec_home", attach: (cls) => {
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
