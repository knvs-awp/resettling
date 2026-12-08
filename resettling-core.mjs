// "Resettling" v5 (painterly ground): walkable terrain following the island reference picture.
// West = sunset side (wharf, ferry, fish plant, stages, village up the slope).
// Shore road runs east past shop, hall, church, lighthouse to the house in the spruce (night side).
// Hills rise across the north; roads and building spots are flattened into the terrain.
export class ResettlingBlockout extends ArrivalScript {
	static scriptName = "resettlingBlockout";

	houseLight = true;
	hillHeight = 1;
	seaGlow = 1;
	daylight = true;
	static properties = {
		daylight: { title: "Work light (bright daylight for building)" },
		houseLight: { title: "Warm light in the house" },
		hillHeight: { title: "Hill height", min: 0.3, max: 2, step: 0.1 },
		seaGlow: { title: "Sea brightness", min: 0, max: 3, step: 0.1 },
	};

	_mats = {};
	_root = null;

	initialize() {
		this._initSections();
		this._build();
		// put the visitor on the shore road by the wharf once the space has loaded
		const go = () => setTimeout(() => this._placePlayer(), 300);
		if (this.app.loadTracker?.loadingSpace) this.app.once("hideLoadingScreen", go); else go();
	}
	// temporary work light: bright sun + ambient + brighter sky; switched off restores the night look
	_applyDaylight() {
		const sc = this.app.scene;
		if (!this._orig) this._orig = { amb: sc.ambientLight.clone(), sky: sc.skyboxIntensity, exp: sc.exposure };
		if (this.daylight) {
			sc.ambientLight = new pc.Color(0.42, 0.46, 0.55); // cool sky fill, so shadows read blue
			sc.skyboxIntensity = 2.5;
			const sun = new pc.Entity("workSun");
			this._root.addChild(sun);
			sun.addComponent("light", { type: "directional", color: new pc.Color(1, 0.93, 0.82), intensity: 1.9,
				castShadows: true, shadowDistance: 90, shadowResolution: 2048, shadowBias: 0.3, normalOffsetBias: 0.06 });
			sun.setEulerAngles(35, -60, 0); // low, from the west
		} else this._restoreLight();
	}
	_restoreLight() {
		if (!this._orig) return;
		const sc = this.app.scene;
		sc.ambientLight = this._orig.amb; sc.skyboxIntensity = this._orig.sky;
	}
	_placePlayer() {
		try {
			let p = ArrivalSpace.getPlayer();
			if (p && p.entity && !p.getPosition) p = p.entity;
			if (!p) { this.warn?.("no player found"); return; }
			const w = this.entity.getPosition();
			const x = w.x - 74, y = w.y + this._H(-74, -15) + 1.5, z = w.z - 15;
			if (p.rigidbody) p.rigidbody.teleport(x, y, z); else p.setPosition(x, y, z);
		} catch (err) { this.warn?.("could not place player: " + err); }
	}
	update(dt) {
		try { this._animWater(dt); } catch (err) { if (!this._warned) { this._warned = true; this.warn?.("water: " + err); } }
		try { this._flagT = (this._flagT || 0) + Math.min(dt, 0.1); for (const F of this._flags || []) this._flagPose(F, this._flagT, true); } catch (e) {}
		try { // stove fire breathing, lamp bulb barely wavering
			const t = (this._flickT = (this._flickT || 0) + Math.min(dt, 0.1));
			for (const f of this._flick || []) if (f.l.light) f.l.light.intensity = f.base * (1 + f.amt * (0.5 * Math.sin(t * 7.3 + f.ph) + 0.3 * Math.sin(t * 17.9 + f.ph * 3) + 0.2 * Math.sin(t * 31.7 + f.ph * 5)));
		} catch (e) {}
	}
	// flag cloth in the wind: a wave travelling from the hoist to the fly, bigger toward the free end, a little flutter
	_flagPose(F, t, commit) {
		const { p, NX, NY, x, yTop, zHoist, W, H, ph } = F, nrm = new Float32Array(p.length);
		const wave = (u, v) => Math.sin(u * 8.5 - t * 5.5 + ph + v * 0.9) * 0.1 * Math.pow(u, 1.2) + Math.sin(u * 19 - t * 11 + ph * 2) * 0.022 * u;
		for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) {
			const u = i / NX, v = j / NY, k = (i * (NY + 1) + j) * 3, w = wave(u, v);
			p[k] = x + w; p[k + 1] = yTop - v * H - u * u * 0.05 + Math.sin(u * 6 - t * 4.5 + ph) * 0.02 * u; p[k + 2] = zHoist - u * W;
			const d = (wave(Math.min(1, u + 0.02), v) - wave(Math.max(0, u - 0.02), v)) / 0.04;
			const l = Math.hypot(W, d) || 1; nrm[k] = W / l; nrm[k + 1] = 0; nrm[k + 2] = d / l;
		}
		F.mesh.setPositions(p); F.mesh.setNormals(nrm);
		if (commit) F.mesh.update(pc.PRIMITIVE_TRIANGLES);
	}
	onPropertyChanged() { this._build(); }
	destroy() {
		{ const R = globalThis.__resettling; if (R && R.core === this) { R.pending.push(...this._sections.values()); R.core = null; R.add = null; R.remove = null; } }
		clearTimeout(this._waterTimer); clearTimeout(this._graceTimer);
		this._closeNotice?.();
		if (this._nbClick) { window.removeEventListener("pointerdown", this._nbClick.pd, true); window.removeEventListener("pointerup", this._nbClick.pu, true); this._nbClick = null; }
		this._restoreLight(); this._clear(); for (const m of Object.values(this._mats)) m.destroy(); this._mats = {}; }

	// ---------- materials + primitives ----------
	_rgb(hex) { const c = (i) => parseInt(hex.slice(i, i + 2), 16); return [c(1), c(3), c(5)]; }
	_mat(hex, glow = 0) {
		const key = hex + glow;
		if (this._mats[key]) return this._mats[key];
		const [r, g, b] = this._rgb(hex).map((v) => v / 255);
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(r, g, b);
		if (glow) { m.emissive = new pc.Color(r, g, b); m.emissiveIntensity = glow; }
		m.update();
		return (this._mats[key] = m);
	}
	_shape(type, hex, x, y, z, w, h, d, yaw = 0, solid = false, glow = 0) {
		const e = new pc.Entity("bo");
		this._root.addChild(e);
		e.addComponent("render", { type, material: this._mat(hex, glow) });
		e.setLocalPosition(x, y, z);
		e.setLocalEulerAngles(0, yaw, 0);
		e.setLocalScale(w, h, d);
		if (solid) {
			e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(w / 2, h / 2, d / 2) });
			e.addComponent("rigidbody", { type: "static" });
		}
		return e;
	}
	_box(hex, x, y, z, w, h, d, yaw = 0, solid = false, glow = 0) {
		return this._shape("box", hex, x, y + h / 2, z, w, h, d, yaw, solid, glow);
	}
	// building sitting on the terrain (walls go 2 m into the ground so nothing floats)
	_house(hex, x, z, w, h, d, yaw = 0, roof = "#14181D") {
		const y = this._H(x, z);
		this._box(hex, x, y - 2, z, w, h + 2, d, yaw, true);
		this._box(roof, x, y + h, z, w + 0.4, 0.4, d + 0.4, yaw);
		return y;
	}

	// ---------- ferry v2 (curved hull, raked wheelhouse); these definitions replace the ones above ----------
	_pmat(hex, glow = 0, twoSided = false) { // flat colour + painted brush texture
		if (this._shipLook) return this._wmat(hex, glow, twoSided); // the ferry uses worn steel instead
		const key = "p" + hex + glow + twoSided;
		if (this._mats[key]) return this._mats[key];
		const [r, g, b] = this._rgb(hex).map((v) => v / 255);
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(r, g, b);
		m.useMetalness = true; m.metalness = 0; m.gloss = 0.15;
		try { m.diffuseMap = this._paintTex(); } catch (e) {}
		if (glow) { m.emissive = new pc.Color(r, g, b); m.emissiveIntensity = glow; }
		if (twoSided) { m.cull = pc.CULLFACE_NONE; m.twoSidedLighting = true; }
		m.update();
		return (this._mats[key] = m);
	}

	// ---------- water: painted swell, surf that breaks along the coast, spray on the rocks ----------
	_waveY(x, z, t) { // gentle swell rolling in from the south-west
		return 0.16 * Math.sin(0.11 * x + 0.07 * z - 1.1 * t)
			 + 0.09 * Math.sin(-0.05 * x + 0.17 * z - 1.7 * t + 1.3)
			 + 0.05 * Math.sin(0.23 * x - 0.11 * z - 2.3 * t + 0.4);
	}
	_canvasTex(key, w, h, paint, alpha = false) {
		this._tex = this._tex || {};
		if (this._tex[key]) return this._tex[key];
		const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
		paint(cv.getContext("2d"), w, h);
		const t = new pc.Texture(this.app.graphicsDevice, { width: w, height: h, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
			addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT, anisotropy: 8 });
		t.setSource(cv);
		return (this._tex[key] = t);
	}
	// sky reflection for the sea: use the space's environment if it has one, else build a cubemap from the night-sky picture
	_seaReflection(sea, tries = 0) {
		if (tries > 0 && sea !== this._mats.t_sea) return;
		if (this._seaCube) { sea.cubeMap = this._seaCube; sea.update(); return; }
		const sc = this.app.scene;
		try {
			if (sc.skybox && sc.skybox.cubemap) { sea.cubeMap = sc.skybox; sea.update(); return; }
		} catch (e) {}
		if (tries < 3) { setTimeout(() => this._seaReflection(sea, tries + 1), 700); return; }
		const url = "https://ugc.arrival.space/18798481/assets/space-agent/outport-night-sky-1796189420527-18612.webp";
		ArrivalSpace.loadTexture(url, { mipmaps: false }).then(({ texture }) => {
			texture.projection = pc.TEXTUREPROJECTION_EQUIRECT;
			const cube = new pc.Texture(this.app.graphicsDevice, { name: "seaReflect", cubemap: true, width: 512, height: 512,
				format: pc.PIXELFORMAT_RGBA8, mipmaps: false });
			pc.reprojectTexture(texture, cube);
			this._seaCube = cube;
			if (this._mats.t_sea) { this._mats.t_sea.cubeMap = cube; this._mats.t_sea.update(); }
		}).catch((err) => this.warn?.("sea reflection: " + err));
	}
	// ---------- Newfoundland shore rocks: chunky granite boulders, wet dark band + weed at the waterline, snow on top ----------
	_buildRocks(coast) {
		const dev = this.app.graphicsDevice, root = this._root;
		let sd = 4242; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const cl = (v) => Math.min(1, Math.max(0, v));
		// base icosphere (detail 2)
		const g = (1 + Math.sqrt(5)) / 2;
		const V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]
			.map((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); });
		let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
				 [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
		for (let s = 0; s < 3; s++) { // detail 3: smooth enough that no facets show
			const cache = {}, nf = [];
			const mid = (a, b) => {
				const k = a < b ? a + "_" + b : b + "_" + a; if (cache[k] !== undefined) return cache[k];
				const m = [0, 1, 2].map((i) => (V[a][i] + V[b][i]) / 2), l = Math.hypot(...m);
				V.push(m.map((c) => c / l)); return (cache[k] = V.length - 1);
			};
			for (const [a, b, c] of F) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
			F = nf;
		}
		// scatter along the coast: dense on the rocky stretches, clusters elsewhere, harbour kept clear for the ferry
		const rocks = [];
		// keep clear: the wharf + ferry berth and its approach, and the stages on stilts
		const blocked = (x, z) => (x > -107 && x < -76 && z > -19 && z < 25)
			|| Math.hypot(x + 42, z - 6) < 6.5 || Math.hypot(x + 34, z - 8) < 6.5
			|| (this._stageZones || []).some((q) => x > q[0] && x < q[1] && z > q[2] && z < q[3]);
		for (let i = 0; i < coast.length && rocks.length < 170; i++) {
			const c = coast[i], harb = c.x < -25 && c.z > -25; // the harbour shore by the wharf gets a full rocky edge too
			if (i % (harb ? 2 : 3)) continue;
			if (blocked(c.x, c.z)) continue;
			const rk = c.rocky || harb;
			if (rnd() > (rk ? 0.8 : 0.45)) continue;
			const n = 1 + Math.floor(rnd() * (rk ? 3 : 2));
			for (let j = 0; j < n; j++) {
				const d = -2.5 + rnd() * 4.5, side = (rnd() - 0.5) * 3.2; // boulders at the waterline, some in the wash
				const x = c.x + c.dx * d - c.dz * side, z = c.z + c.dz * d + c.dx * side;
				if (blocked(x, z)) continue;
				const big = rnd() < 0.13;
				const r = (big ? 1.5 + rnd() * 1.3 : 0.35 + rnd() * 0.95) * (d > 3 ? 0.8 : 1);
				const sq = 0.5 + rnd() * 0.3, gh = this._H(x, z);
				const cy = Math.max(gh - r * sq * 0.3, -r * sq * 0.12 + (rnd() - 0.4) * 0.25);
				rocks.push({ x, z, r, d, ci: i, sq, cy, top: cy + r * sq * 0.85, yaw: rnd() * 6.283, tilt: (rnd() - 0.5) * 0.45,
						     seed: rnd() * 100, tone: Math.floor(rnd() * 5), last: -1, hit: 0 });
			}
		}
		const TONES = [[0.36, 0.35, 0.33], [0.30, 0.31, 0.32], [0.42, 0.38, 0.34], [0.26, 0.27, 0.29], [0.46, 0.40, 0.37]];
		const SNOW = [1, 1, 1], WEED = [0.12, 0.13, 0.08], WARM = [1.0, 0.94, 0.85], COOL = [0.68, 0.74, 0.86];
		const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
		const mat = new pc.StandardMaterial();
		mat.diffuse = new pc.Color(1, 1, 1); mat.diffuseVertexColor = true;
		mat.useMetalness = true; mat.metalness = 0; mat.gloss = 0.5;
		try { mat.diffuseMap = this._paintTex(); mat.diffuseMapTiling = new pc.Vec2(0.45, 0.45); } catch (e) {}
		mat.update();
		this._mats.t_rock = mat;
		mat.gloss = 0.32; mat.update();
		// fine grain on the stone surface (reuses the snow relief texture at a smaller scale)
		try {
			this._tex = this._tex || {};
			this._tex.normal = this._tex.normal || ArrivalSpace.loadTexture(ResettlingBlockout.SNOW_NORMAL, { mipmaps: true, anisotropy: 8 })
				.then(({ texture }) => { texture.addressU = texture.addressV = pc.ADDRESS_REPEAT; return texture; });
			this._tex.normal.then((n) => {
				if (mat !== this._mats.t_rock) return;
				mat.normalMap = n; mat.normalMapTiling = new pc.Vec2(1.4, 1.4); mat.bumpiness = 0.8; mat.update();
			}).catch(() => {});
		} catch (e) {}
		// one mesh per batch of rocks (flat-shaded facets read as split granite)
		const PER = 55;
		this._buildRockMeshes(rocks, F, V, mat);
		if (this._villageRocks?.length) this._buildRockMeshes(this._villageRocks, F, V, mat); // the village boulders share the shore rocks' look
		for (let b = 0; b < 0 /* old flat-shaded version, switched off */; b += PER) {
			const batch = rocks.slice(b, b + PER), nv = batch.length * F.length * 3;
			const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Uint8Array(nv * 4);
			let o = 0;
			for (const R of batch) {
				const cy = Math.cos(R.yaw), sy = Math.sin(R.yaw), ct = Math.cos(R.tilt), st = Math.sin(R.tilt);
				const W = V.map((v) => {
					const n = 0.6 * this._fbm(v[0] * 1.6 + R.seed, v[1] * 1.6 + v[2]) + 0.4 * this._fbm(v[2] * 2.3 + R.seed, v[0] * 2.3 + 3);
					const rr = R.r * (0.72 + 0.6 * n);
					let lx = v[0] * rr, ly = v[1] * rr * R.sq, lz = v[2] * rr;
					const cap = R.r * R.sq * 0.55; if (ly > cap) ly = cap + (ly - cap) * 0.35; // flattish tops hold snow
					const ty = ly * ct - lx * st, tx = lx * ct + ly * st; // tilt
					return [R.x + tx * cy + lz * sy, R.cy + ty, R.z - tx * sy + lz * cy];
				});
				for (const [a, bb, c] of F) {
					const A = W[a], B = W[bb], Cc = W[c];
					const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
					let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
					const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
					const mx = (A[0] + B[0] + Cc[0]) / 3, my = (A[1] + B[1] + Cc[1]) / 3, mz = (A[2] + B[2] + Cc[2]) / 3;
					if (nx * (mx - R.x) + ny * (my - R.cy) + nz * (mz - R.z) < 0) { nx = -nx; ny = -ny; nz = -nz; }
					let col = TONES[R.tone].map((k) => k * (0.8 + 0.4 * this._fbm(mx * 0.9 + mz * 0.3, my * 2.6 + mz * 0.9)));
					col = col.map((k) => k * (0.5 + 0.5 * cl(my / 0.7))); // wet and dark near the water
					col = mix(col, WEED, 0.65 * cl((0.18 - my) / 0.3)); // weed / barnacle band
					const snow = cl((ny - 0.62) / 0.18) * cl((my - 0.4) / 0.35) * (0.75 + 0.25 * this._fbm(mx * 1.3, mz * 1.3));
					col = mix(col, SNOW, snow);
					const lam = Math.max(0, -0.78 * nx + 0.55 * ny + 0.3 * nz);
					const light = mix(COOL, WARM, 0.35 + 0.65 * cl(Math.round(lam * 4) / 4));
					const rgb = [0, 1, 2].map((m) => Math.round(255 * Math.min(1, col[m] * light[m])));
					for (const Q of [A, B, Cc]) {
						P.set(Q, o * 3); Nn.set([nx, ny, nz], o * 3);
						U[o * 2] = Q[0] + Q[1] * 0.7; U[o * 2 + 1] = Q[2] - Q[1] * 0.7;
						C.set([rgb[0], rgb[1], rgb[2], 255], o * 4); o++;
					}
				}
			}
			const idx = new Array(nv); for (let k = 0; k < nv; k++) idx[k] = k;
			const mesh = new pc.Mesh(dev);
			mesh.setPositions(P); mesh.setNormals(Nn); mesh.setUvs(0, U); mesh.setColors32(C); mesh.setIndices(idx);
			mesh.update(pc.PRIMITIVE_TRIANGLES);
			this._terrainMeshes.push(mesh);
			const e = new pc.Entity("rocks"); root.addChild(e);
			const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
			e.addComponent("render", { meshInstances: [mi] });
		}
		// you can't walk through the bigger shore rocks
		for (const R of rocks) {
			if (R.r < 0.55 || R.d > 1.5) continue;
			const e = new pc.Entity("rockCollider"); root.addChild(e);
			e.setLocalPosition(R.x, R.cy, R.z);
			try { e.addComponent("collision", { type: "sphere", radius: R.r * 0.8 }); e.addComponent("rigidbody", { type: "static" }); } catch (err) {}
		}
		// foam that swirls round the rocks standing in the water
		const ringTex = this._canvasTex("foamRing", 256, 256, (gc, w, h) => {
			gc.clearRect(0, 0, w, h);
			let s2 = 77; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
			for (let i = 0; i < 5000; i++) {
				const a = r2() * Math.PI * 2, rr = Math.sqrt(r2()) * 0.5, x = w / 2 + Math.cos(a) * rr * w, y = h / 2 + Math.sin(a) * rr * h;
				const dens = cl((rr - 0.17) / 0.07) * cl((0.5 - rr) / 0.22) * (0.4 + 0.8 * this._fbm(x * 0.04, y * 0.04));
				if (r2() > dens) continue;
				gc.globalAlpha = 0.4 + r2() * 0.6; gc.fillStyle = r2() < 0.8 ? "#FFFFFF" : "#DCE6EC";
				gc.beginPath(); gc.arc(x, y, 0.7 + r2() * 2.2, 0, Math.PI * 2); gc.fill();
			}
			gc.globalAlpha = 1;
		});
		const dm = new pc.StandardMaterial();
		dm.diffuse = new pc.Color(1, 1, 1); dm.diffuseMap = ringTex; dm.opacityMap = ringTex; dm.opacityMapChannel = "a";
		dm.blendType = pc.BLEND_NORMAL; dm.depthWrite = false; dm.emissive = new pc.Color(0.25, 0.27, 0.3);
		dm.useMetalness = true; dm.metalness = 0; dm.gloss = 0.3; dm.cull = pc.CULLFACE_NONE; dm.update();
		this._mats.t_disc = dm;
		for (const R of rocks) {
			if (R.d < -0.2) continue;
			const e = new pc.Entity("rockFoam"); root.addChild(e);
			e.addComponent("render", { type: "plane", material: dm, castShadows: false });
			const s = R.r * 3; e.setLocalScale(s, 1, s); e.setLocalEulerAngles(0, R.yaw * 57.3, 0);
			e.setLocalPosition(R.x, 0.07, R.z);
			R.disc = e; R.discMi = e.render.meshInstances[0];
		}
		return rocks;
	}
	// smooth, cracked granite: fractured faces (cut planes), craggy noise, crevices, orange + grey lichen, thin snow on top
	_buildRockMeshes(rocks, F, V, mat) {
		const dev = this.app.graphicsDevice, root = this._root;
		const cl = (v) => Math.min(1, Math.max(0, v));
		const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
		const TONES = [[0.30, 0.29, 0.28], [0.25, 0.26, 0.27], [0.35, 0.31, 0.28], [0.21, 0.22, 0.24], [0.38, 0.33, 0.31]];
		const SNOW = [0.95, 0.96, 0.98], WEED = [0.10, 0.11, 0.07], LICHEN_O = [0.62, 0.40, 0.16], LICHEN_G = [0.55, 0.56, 0.48];
		const WARM = [1.0, 0.94, 0.85], COOL = [0.68, 0.74, 0.86];
		const idxBase = []; for (const f of F) idxBase.push(f[0], f[1], f[2]);
		const NV = V.length, PER = 50;
		for (let b = 0; b < rocks.length; b += PER) {
			const batch = rocks.slice(b, b + PER), nv = batch.length * NV;
			const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Uint8Array(nv * 4), idx = [];
			batch.forEach((R, ri) => {
				const o = ri * NV;
				let s = Math.floor(R.seed * 1e5) || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
				// 2-4 fracture planes: big flat-ish split faces like real coastal granite
				const cuts = [];
				for (let k = 0, nk = 2 + Math.floor(rnd() * 3); k < nk; k++) {
					const a = rnd() * 6.283, el = (rnd() - 0.3) * 1.2;
					cuts.push([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el), 0.5 + rnd() * 0.3]);
				}
				const cy = Math.cos(R.yaw), sy = Math.sin(R.yaw), ct = Math.cos(R.tilt), st = Math.sin(R.tilt);
				const crev = new Float32Array(NV);
				for (let k = 0; k < NV; k++) {
					const v = V[k];
					const n1 = 0.6 * this._fbm(v[0] * 1.5 + R.seed, v[1] * 1.5 + v[2]) + 0.4 * this._fbm(v[2] * 2.2 + R.seed, v[0] * 2.2 + 3);
					const n2 = this._fbm(v[0] * 6 + v[2] * 2 + R.seed, v[1] * 6 - v[2] * 3);
					crev[k] = n2;
					let lx = v[0] * (0.82 + 0.32 * n1 + 0.07 * n2), ly = v[1] * (0.82 + 0.32 * n1 + 0.07 * n2), lz = v[2] * (0.82 + 0.32 * n1 + 0.07 * n2);
					for (const [cx, cyy, cz, off] of cuts) {
						const dd = lx * cx + ly * cyy + lz * cz - off;
						if (dd > 0) { const p = dd * 0.92; lx -= cx * p; ly -= cyy * p; lz -= cz * p; }
					}
					lx *= R.r; lz *= R.r; ly *= R.r * R.sq;
					const cap = R.r * R.sq * 0.6; if (ly > cap) ly = cap + (ly - cap) * 0.4;
					const ty = ly * ct - lx * st, tx = lx * ct + ly * st;
					P[(o + k) * 3] = R.x + tx * cy + lz * sy; P[(o + k) * 3 + 1] = R.cy + ty; P[(o + k) * 3 + 2] = R.z - tx * sy + lz * cy;
				}
				for (const i of idxBase) idx.push(o + i);
				// smooth normals
				for (let t = 0; t < idxBase.length; t += 3) {
					const a = (o + idxBase[t]) * 3, bb = (o + idxBase[t + 1]) * 3, c = (o + idxBase[t + 2]) * 3;
					const ux = P[bb] - P[a], uy = P[bb + 1] - P[a + 1], uz = P[bb + 2] - P[a + 2];
					const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
					const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
					for (const q of [a, bb, c]) { Nn[q] += nx; Nn[q + 1] += ny; Nn[q + 2] += nz; }
				}
				for (let k = 0; k < NV; k++) {
					const q = (o + k) * 3;
					let nx = Nn[q], ny = Nn[q + 1], nz = Nn[q + 2];
					if (nx * (P[q] - R.x) + ny * (P[q + 1] - R.cy) + nz * (P[q + 2] - R.z) < 0) { nx = -nx; ny = -ny; nz = -nz; }
					const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
					Nn[q] = nx; Nn[q + 1] = ny; Nn[q + 2] = nz;
					const x = P[q], y = P[q + 1], z = P[q + 2];
					let col = TONES[R.tone].map((c) => c * (0.78 + 0.42 * this._fbm(x * 1.1 + z * 0.4, y * 3 + z * 1.1)));
					col = col.map((c) => c * (0.6 + 0.55 * crev[k])); // dark crevices
					const li = this._fbm(x * 2.3 + 11, z * 2.3 + y * 1.7);
					if (y > 0.6) col = mix(col, li > 0.6 ? LICHEN_O : LICHEN_G, 0.55 * cl((Math.abs(li - 0.5) - 0.12) / 0.08));
					col = col.map((c) => c * (0.45 + 0.55 * cl(y / 0.8))); // wet and dark near the water
					col = mix(col, WEED, 0.7 * cl((0.2 - y) / 0.3)); // weed / barnacles
					col = mix(col, SNOW, cl((ny - 0.8) / 0.12) * cl((y - 0.5) / 0.4) * cl((this._fbm(x * 1.6, z * 1.6) - 0.35) / 0.2));
					const lam = Math.max(0, -0.78 * nx + 0.55 * ny + 0.3 * nz);
					const light = mix(COOL, WARM, 0.35 + 0.65 * cl(Math.round(lam * 6) / 6));
					for (let m = 0; m < 3; m++) C[(o + k) * 4 + m] = Math.round(255 * Math.min(1, col[m] * light[m]));
					C[(o + k) * 4 + 3] = 255;
					U[(o + k) * 2] = x + y * 0.7; U[(o + k) * 2 + 1] = z - y * 0.7;
				}
			});
			const mesh = new pc.Mesh(dev);
			mesh.setPositions(P); mesh.setNormals(Nn); mesh.setUvs(0, U); mesh.setColors32(C); mesh.setIndices(idx);
			mesh.update(pc.PRIMITIVE_TRIANGLES);
			this._terrainMeshes.push(mesh);
			const e = new pc.Entity("rocks"); root.addChild(e);
			const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
			e.addComponent("render", { meshInstances: [mi] });
		}
	}
	// ---------- the wharf: salt-grey boards (Poly Haven "wood_planks_grey", CC0), uneven and patched, rough pilings, tire fenders, rope ----------
	static WOOD_DIFF = "https://ugc.arrival.space/18798481/api_uploads/f2b4a70fed329c13850917c5f2d1498c_wood_planks_grey_diff_1k.jpg";
	static WOOD_NOR = "https://ugc.arrival.space/18798481/api_uploads/fe633ea606ac22b732d4204a7fa52b03_wood_planks_grey_nor_gl_1k.jpg";
	// ---------- boats: a generated hull (stations x cross-section), shell with thickness, gunwale, transom, seats, ribs, broken planks ----------
	_boatGeom(g, S, Pl) {
		const cl = (v) => Math.min(1, Math.max(0, v));
		const K = 12, NS = 18;
		let sd = (Math.floor(Math.abs(Pl.x * 7919 + Pl.z * 104729)) % 2147483646) + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const wAt = (s) => s < 0.4 ? S.B / 2 * (S.tf + (1 - S.tf) * Math.sin(Math.PI / 2 * s / 0.4)) : S.B / 2 * Math.pow(Math.max(0, Math.cos(Math.PI / 2 * (s - 0.4) / 0.6)), 0.8);
		const hAt = (s) => S.H * (1 + 0.35 * Math.pow(s, 2.5));
		const kAt = (s) => S.H * 0.3 * Math.pow(Math.max(0, (s - 0.72) / 0.28), 2);
		const sec = (s, a, inset) => {
			const f = Math.abs(a), sg = a < 0 ? -1 : 1, w = wAt(s), h = hAt(s), k = kAt(s);
			let x = f < 0.35 ? S.bf * f / 0.35 : S.bf + (1 - S.bf) * (f - 0.35) / 0.65;
			let y = f < 0.35 ? 0.08 * f / 0.35 : 0.08 + 0.92 * (f - 0.35) / 0.65;
			x = sg * x * w; y = k + y * (h - k);
			if (inset) { x -= sg * Math.min(0.03, Math.abs(x)); y = Math.min(h, y + 0.03); }
			return [x, y, (s - 0.5) * S.L];
		};
		const cy = Math.cos(Pl.yaw || 0), sy = Math.sin(Pl.yaw || 0), cr = Math.cos(Pl.roll || 0), sr = Math.sin(Pl.roll || 0), cp = Math.cos(Pl.pitch || 0), sp = Math.sin(Pl.pitch || 0);
		const T = ([x, y, z]) => {
			if (Pl.flip) { x = -x; y = S.H - y; }
			[x, y] = [x * cr - y * sr, x * sr + y * cr];
			[y, z] = [y * cp - z * sp, y * sp + z * cp];
			[x, z] = [x * cy + z * sy, -x * sy + z * cy];
			return [Pl.x + x, Pl.y + y, Pl.z + z];
		};
		const loc = [];
		let part = "outer"; // S.only = "outer" | "inner" builds just that part (inside goes in a separate wooden mesh)
		g.snow = g.snow || [];
		const add = (L, U, C, snowy) => {
			g.p.push(...T(L)); g.n.push(0, 0, 0); g.uv.push(...U);
			g.c.push(...C.map((k) => Math.round(255 * cl(k))), 255); g.snow.push(snowy ? 1 : 0);
			loc.push(L); return g.p.length / 3 - 1;
		};
		const base0 = g.p.length / 3;
		const L0 = (i) => loc[i - base0];
		const quad = (a, b, c, d, ref, out = true) => { // winding so the normal points away from (or toward) ref
			if (S.only && S.only !== part) return;
			const A = L0(a), B = L0(b), C = L0(c);
			const n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
			const m = [(A[0] + C[0]) / 2 - ref[0], (A[1] + C[1]) / 2 - ref[1], (A[2] + C[2]) / 2 - ref[2]];
			const ok = (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) === out;
			if (ok) g.i.push(a, b, c, a, c, d); else g.i.push(a, c, b, a, d, c);
		};
		const weather = (c, P) => c.map((k) => k * (0.82 + 0.22 * this._fbm(P[2] * 1.7 + Pl.x, P[1] * 3 + P[0])));
		const peel = (c, P) => {
			if (!S.peel) return c;
			const n = this._fbm(P[2] * 2.6 + Pl.z, P[1] * 5 + P[0] * 2);
			return n > 1 - S.peel.amt ? S.peel.col : c;
		};
		const outerCol = (P, s, f) => {
			const yf = (P[1] - kAt(s)) / Math.max(0.01, hAt(s) - kAt(s));
			let c = S.hull;
			if (S.bottom && yf < 0.22) c = S.bottom;
			if (S.stripe && yf >= S.stripe.a && yf <= S.stripe.b) c = S.stripe.col;
			return weather(peel(c, P), P);
		};
		// planks knocked out (correlated along each strake)
		const gone = {};
		if (S.broken) for (let j = 0; j < K; j++) for (let s = 1; s < NS - 1; s++) {
			if (j === 0 || j === K - 1) continue;
			const key = (si) => si + "_" + j;
			if (rnd() < S.broken * 0.35) { const run = 1 + Math.floor(rnd() * 4); for (let r = 0; r < run && s + r < NS; r++) gone[key(s + r)] = 1; }
		}
		const O = [], I = [];
		for (let si = 0; si <= NS; si++) {
			const s = si / NS; O.push([]); I.push([]);
			for (let j = 0; j <= K; j++) {
				const a = -1 + 2 * j / K, f = Math.abs(a);
				const po = sec(s, a, false), pi = sec(s, a, true);
				O[si].push(add(po, [po[2] / 1.5, f * 0.8], outerCol(po, s, f), !!Pl.flip));
				// inside: darker, dirtier toward the bottom (old bilge water, leaves, grime)
				const yf = (pi[1] - kAt(s)) / Math.max(0.01, hAt(s) - kAt(s));
				const BILGE = [0.2, 0.17, 0.13], ic = weather(S.inner, pi).map((k, m) => (k + (BILGE[m] - k) * 0.75 * (1 - cl(yf / 0.45))) * 0.85);
				I[si].push(add(pi, [pi[2] / 1.5 + 0.3, f * 0.8], ic, !Pl.flip));
			}
		}
		for (let si = 0; si < NS; si++) {
			const zc = ((si + 0.5) / NS - 0.5) * S.L, axis = [0, hAt((si + 0.5) / NS) * 0.75, zc];
			for (let j = 0; j < K; j++) {
				if (gone[si + "_" + j]) continue;
				quad(O[si][j], O[si][j + 1], O[si + 1][j + 1], O[si + 1][j], axis, true);
				part = "inner"; quad(I[si][j], I[si][j + 1], I[si + 1][j + 1], I[si + 1][j], axis, false); part = "outer";
			}
			// gunwale caps (rail), both sides
			for (const j of [0, K]) {
				const tc = weather(S.trim || S.hull, L0(O[si][j]));
				const a = add(L0(O[si][j]), [0, 0], tc, true), b = add(L0(O[si + 1][j]), [0.3, 0], tc, true);
				const c = add(L0(I[si + 1][j]), [0.3, 0.05], tc, true), d = add(L0(I[si][j]), [0, 0.05], tc, true);
				const P = L0(a); quad(a, b, c, d, [P[0], P[1] - 1, P[2]], true);
			}
		}
		// transom
		if (S.tf > 0.05 && (!S.only || S.only === "outer")) {
			const ctr = add([0, hAt(0) * 0.55, -S.L / 2 - 0.005], [0, 0.4], weather(S.hull, [0, 0.3, -S.L / 2]), false);
			for (let j = 0; j < K; j++) {
				const a = add(L0(O[0][j]), [j / K, 0], outerCol(L0(O[0][j]), 0, 1), false), b = add(L0(O[0][j + 1]), [(j + 1) / K, 0], outerCol(L0(O[0][j + 1]), 0, 1), false);
				const A = L0(a), B = L0(b), C = L0(ctr);
				const nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
				if (nz <= 0) g.i.push(a, b, ctr); else g.i.push(a, ctr, b);
			}
		}
		part = "inner"; // seats + ribs belong to the wooden inside
		// box helper (local, axis-aligned) for seats
		const box = (cx, cyy, cz, hx, hy, hz, C) => {
			const ids = [];
			for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) ids.push(add([cx + dx * hx, cyy + dy * hy, cz + dz * hz], [dz * hz, dx * hx], C, !Pl.flip));
			const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
			for (const f of F) quad(ids[f[0]], ids[f[1]], ids[f[2]], ids[f[3]], [cx, cyy, cz], true);
		};
		for (const s0 of S.seats || []) {
			const k = kAt(s0), h = hAt(s0), y = k + 0.62 * (h - k);
			const xw = wAt(s0) * (S.bf + (1 - S.bf) * (0.62 - 0.08) / 0.92 * 0.65 / 0.65) - 0.035;
			box(0, y, (s0 - 0.5) * S.L, Math.max(0.1, xw), 0.022, 0.11, weather(S.seat || S.inner, [0, y, s0]));
		}
		// ribs inside the wooden boats
		if (S.ribs) for (let si = 1; si < NS; si += 2) {
			const s = si / NS;
			for (let j = 0; j < K; j++) {
				const p = [sec(s, -1 + 2 * j / K, true), sec(s, -1 + 2 * (j + 1) / K, true)].map((q) => [q[0] - Math.sign(q[0]) * 0.02, q[1] + 0.02, q[2]]);
				const C = weather(S.rib || S.inner, p[0]);
				const a = add([p[0][0], p[0][1], p[0][2] - 0.025], [0, 0], C, !Pl.flip), b = add([p[1][0], p[1][1], p[1][2] - 0.025], [0.1, 0], C, !Pl.flip);
				const c = add([p[1][0], p[1][1], p[1][2] + 0.025], [0.1, 0.03], C, !Pl.flip), d = add([p[0][0], p[0][1], p[0][2] + 0.025], [0, 0.03], C, !Pl.flip);
				quad(a, b, c, d, [0, hAt(s) * 1.5, s], true);
			}
		}
	}
	_finishGroup(g, mat, name, snowAbove = -99) {
		const P = g.p, N = new Float32Array(P.length);
		for (let t = 0; t < g.i.length; t += 3) {
			const a = g.i[t] * 3, b = g.i[t + 1] * 3, c = g.i[t + 2] * 3;
			const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
			const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
			for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; }
		}
		for (let k = 0; k < N.length; k += 3) {
			const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l;
			const v = k / 3;
			if (g.snow?.[v] && N[k + 1] > 0.5 && P[k + 1] > snowAbove) { // snow settled on whatever faces up
				const s = 0.8 * Math.min(1, Math.max(0, (this._fbm(P[k] * 2.2, P[k + 2] * 2.2) - 0.52) / 0.2)) * Math.max(0, Math.min(1, (N[k + 1] - 0.6) / 0.3)); // thin, patchy
				for (let m = 0; m < 3; m++) g.c[v * 4 + m] = Math.round(g.c[v * 4 + m] + (245 - g.c[v * 4 + m]) * s);
			}
		}
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(new Float32Array(P)); mesh.setNormals(N); mesh.setUvs(0, new Float32Array(g.uv));
		mesh.setColors32(new Uint8Array(g.c)); mesh.setIndices(g.i); mesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
		const e = new pc.Entity(name); this._root.addChild(e);
		const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		return e;
	}
	_boatMat() {
		if (this._mats.t_boat) return this._mats.t_boat;
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; m.useMetalness = true; m.metalness = 0; m.gloss = 0.42; m.cull = pc.CULLFACE_NONE;
		try { m.diffuseMap = this._paintTex(); m.diffuseMapTiling = new pc.Vec2(0.6, 0.6); } catch (e) {}
		m.update(); return (this._mats.t_boat = m);
	}
	// the abandoned one: half sunk in the shallows on the quiet north shore, planks gone, ribs showing
	_buildWreck(coast) {
		let best = null, bd = 1e9;
		for (const c of coast) { const d = Math.hypot(c.x - 6, c.z - 30); if (d < bd) { bd = d; best = c; } }
		if (!best) return;
		const x = best.x + best.dx * 4, z = best.z + best.dz * 4, D = Math.PI / 180;
		const g = { p: [], n: [], uv: [], c: [], i: [] };
		this._boatGeom(g, { L: 5.0, B: 1.6, H: 0.7, tf: 0.3, bf: 0.5, hull: [0.62, 0.6, 0.56], peel: { col: [0.8, 0.8, 0.76], amt: 0.18 },
			inner: [0.52, 0.5, 0.47], trim: [0.58, 0.56, 0.52], rib: [0.4, 0.38, 0.35], ribs: true, broken: 0.32, seats: [0.45] },
			{ x, y: -0.42, z, yaw: Math.atan2(best.dx, best.dz) + 30 * D, roll: 18 * D, pitch: -8 * D });
		this._finishGroup(g, this._mats.t_wood || this._boatMat(), "wreck", 0.12);
	}
	// textured quad (corners TL, TR, BR, BL) as its own mesh
	_quadMesh(Ps, mat, name, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], parent = null) {
		const [A, B, C] = Ps;
		let n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
		const l = Math.hypot(...n) || 1; n = n.map((v) => -v / l);
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(new Float32Array(Ps.flat())); mesh.setNormals(new Float32Array([...n, ...n, ...n, ...n]));
		mesh.setUvs(0, new Float32Array(uv.flat())); mesh.setColors32(new Uint8Array(16).fill(255)); // white vertex colour, so vertex-coloured materials work too
		mesh.setIndices([0, 1, 2, 0, 2, 3]); mesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(mesh);
		const e = new pc.Entity(name); (parent || this._root).addChild(e);
		const mi = new pc.MeshInstance(mesh, mat, e); mi.castShadow = true; mi.receiveShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		return e;
	}
	// ---------- ferry realism: worn painted steel, real glass, portholes, nav lights, deck light, life rings, roof railing ----------
	_shipStreakTex() {
		return this._canvasTex("shipStreaks", 512, 512, (g, w, h) => {
			g.fillStyle = "#F1F0EC"; g.fillRect(0, 0, w, h);
			let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			for (let i = 0; i < 300; i++) { g.globalAlpha = 0.04 + r() * 0.07; g.fillStyle = r() < 0.5 ? "#8E8A80" : "#D8D4CA"; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 50, 4 + r() * 20, r() * 3, 0, 7); g.fill(); }
			const run = (x, y, len, wd, col, a) => { for (const ox of [-w, 0, w]) {
				const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
				g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x + ox, y, wd, len); } };
			for (let i = 0; i < 80; i++) run(r() * w, r() * h * 0.8, 30 + r() * 220, 1 + r() * 5, "120,62,32", 0.25 + r() * 0.4); // rust runs
			for (let i = 0; i < 50; i++) run(r() * w, r() * h * 0.5, 60 + r() * 300, 2 + r() * 10, "50,48,44", 0.1 + r() * 0.2); // grime
			for (let i = 0; i < 160; i++) { g.globalAlpha = 0.3 + r() * 0.4; g.fillStyle = r() < 0.5 ? "#7B4A30" : "#A49C8E"; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.8, 0, 7); g.fill(); }
			g.globalAlpha = 1;
		});
	}
	_wmat(hex, glow = 0, twoSided = false) {
		const key = "w" + hex + glow + twoSided;
		if (this._mats[key]) return this._mats[key];
		const [r, g, b] = this._rgb(hex).map((v) => v / 255);
		const m = new pc.StandardMaterial();
		m.useMetalness = true; m.metalness = 0;
		if (hex === "#1C242C") { // glass: dark, glossy, a dim warm light behind it
			m.diffuse = new pc.Color(0.02, 0.025, 0.03); m.gloss = 0.93;
			if (glow >= 0.5) { m.emissive = new pc.Color(1.0, 0.8, 0.55); m.emissiveIntensity = 0.8; } // only the few lit portholes glow
			m.metalness = 0.1;
		} else {
			m.diffuse = new pc.Color(r, g, b); m.gloss = 0.34;
			try { m.diffuseMap = this._shipStreakTex(); } catch (e) {}
			if (glow) { m.emissive = new pc.Color(r, g, b); m.emissiveIntensity = glow; }
		}
		if (twoSided) { m.cull = pc.CULLFACE_NONE; m.twoSidedLighting = true; }
		m.update();
		return (this._mats[key] = m);
	}

	// ---------- notice board at the head of the wharf: torn old notices, one fresh one about tomorrow ----------
	_plainWood() {
		if (this._mats.t_woodPlain) return this._mats.t_woodPlain;
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(0.82, 0.8, 0.76); m.useMetalness = true; m.metalness = 0; m.gloss = 0.2; m.update();
		ArrivalSpace.loadTexture(ResettlingBlockout.WOOD_DIFF, { mipmaps: true, anisotropy: 8 }).then(({ texture }) => {
			if (m !== this._mats.t_woodPlain) return;
			texture.addressU = texture.addressV = pc.ADDRESS_REPEAT; m.diffuseMap = texture; m.update();
		}).catch(() => {});
		return (this._mats.t_woodPlain = m);
	}
	// click/tap the notice (a short click, not a camera drag) -> open it large in an overlay
	_initNoticeClick() {
		if (this._nbClick) return;
		let down = null;
		const pd = (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
		const pu = (e) => {
			if (!down || this._noticeOpen) { down = null; return; }
			const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
			if (moved > 8 || dt > 600) return;
			try {
				const camE = ArrivalSpace.getCamera(), cam = camE?.camera; if (!cam) return;
				const cv = this.app.graphicsDevice.canvas, r = cv.getBoundingClientRect();
				let x = e.clientX - r.left, y = e.clientY - r.top;
				if (document.pointerLockElement) { x = r.width / 2; y = r.height / 2; }
				const a = new pc.Vec3(), b = new pc.Vec3();
				cam.screenToWorld(x, y, cam.nearClip, a); cam.screenToWorld(x, y, 25, b);
				const hits = this.app.systems.rigidbody.raycastAll(a, b) || [];
				const n = [{ hit: this._noticeHit, tex: this._noticeTex }, ...(this._extraNotes || [])].find((q) => q.hit && hits.some((h) => h.entity === q.hit));
				if (n) this._openNotice(n.tex);
			} catch (err) { this.warn?.("notice click: " + err); }
		};
		window.addEventListener("pointerdown", pd, true);
		window.addEventListener("pointerup", pu, true);
		this._nbClick = { pd, pu };
	}
	_openNotice(tex = this._noticeTex) {
		if (this._noticeOpen) return;
		const ui = this.getUIContainer?.(); if (!ui) return;
		let src = "";
		try { src = tex.getSource().toDataURL("image/jpeg", 0.92); } catch (e) {}
		const el = document.createElement("div");
		el.style.cssText = "position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(4,7,14,0.78);pointer-events:auto;";
		el.innerHTML = `<img alt="Notice" src="${src}" style="max-height:88vh;max-width:92vw;transform:rotate(-0.8deg);box-shadow:0 14px 50px rgba(0,0,0,.7);border-radius:2px;">
			<button aria-label="Close" style="position:fixed;top:18px;right:22px;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font:28px/46px sans-serif;cursor:pointer;">×</button>`;
		const close = (ev) => { if (ev && ev.target && ev.target.tagName === "IMG") return; this._closeNotice(); };
		el.addEventListener("click", close);
		this._noticeKey = (ev) => { if (ev.key === "Escape") this._closeNotice(); };
		window.addEventListener("keydown", this._noticeKey);
		try { document.exitPointerLock?.(); } catch (e) {}
		try { this.lockInput?.(); } catch (e) {}
		ui.appendChild(el);
		this._noticeModal = el; this._noticeOpen = true;
	}
	_closeNotice() {
		if (!this._noticeOpen) return;
		this._noticeModal?.remove(); this._noticeModal = null; this._noticeOpen = false;
		if (this._noticeKey) window.removeEventListener("keydown", this._noticeKey);
		try { this.unlockInput?.(); } catch (e) {}
	}
	_buildWater() {
		const dev = this.app.graphicsDevice, root = this._root;
		// --- open sea: animated grid ---
		const x0 = -220, x1 = 220, z0 = -200, z1 = 130, st = 5;
		const nx = (x1 - x0) / st + 1, nz = (z1 - z0) / st + 1, N = nx * nz;
		const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx = [];
		for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
			const k = j * nx + i; pos[k * 3] = x0 + i * st; pos[k * 3 + 2] = z0 + j * st;
			uv[k * 2] = pos[k * 3]; uv[k * 2 + 1] = pos[k * 3 + 2];
		}
		for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
		}
		// realistic sea: deep North Atlantic colour, glossy surface reflecting the sky (fresnel), two drifting ripple layers
		const sea = new pc.StandardMaterial();
		// real water: almost no colour of its own, it's mostly reflection (dark looking down, sky at the horizon = fresnel)
		sea.diffuse = new pc.Color(0.008, 0.02, 0.028);
		sea.useMetalness = true; sea.metalness = 0; sea.gloss = 0.96;
		try { if (pc.FRESNEL_SCHLICK !== undefined) sea.fresnelModel = pc.FRESNEL_SCHLICK; } catch (e) {}
		this._seaReflection(sea);
		// fake sky reflection: per-vertex glow, teal-grey in the shallows, deep navy offshore, paler toward the horizon
		sea.emissive = new pc.Color(1, 1, 1); sea.emissiveVertexColor = true; sea.emissiveIntensity = 0.12 * (this.seaGlow ?? 1);
		sea.update();
		this._mats.t_sea = sea;
		ArrivalSpace.loadTexture("https://ugc.arrival.space/18798481/api_uploads/4418dde3f6abc21dc32506acf5f5b093_waternormals.jpg", { mipmaps: true, anisotropy: 8 })
			.then(({ texture }) => {
				if (sea !== this._mats.t_sea) return;
				texture.addressU = texture.addressV = pc.ADDRESS_REPEAT;
				// two ripple layers at different scales drifting in different directions = no visible tiling
				sea.normalMap = texture; sea.normalMapTiling = new pc.Vec2(0.07, 0.07); sea.bumpiness = 0.9;
				sea.normalDetailMap = texture; sea.normalDetailMapTiling = new pc.Vec2(0.31, 0.31); sea.normalDetailMapBumpiness = 0.55;
				sea.update();
			}).catch((err) => this.warn?.("water ripples failed: " + err));
		const seaMesh = new pc.Mesh(dev);
		const sc = new Uint8Array(N * 4);
		const SH = [40, 78, 82], DP = [16, 30, 52], HZ = [36, 50, 90];
		for (let k = 0; k < N; k++) {
			const x = pos[k * 3], z = pos[k * 3 + 2];
			const depth = Math.min(1, Math.max(0, -this._H(x, z) / 6));
			const far = Math.min(1, Math.max(0, (Math.hypot(x, z + 40) - 110) / 90)) * 0.8;
			for (let m = 0; m < 3; m++) {
				const c = SH[m] + (DP[m] - SH[m]) * depth;
				sc[k * 4 + m] = Math.round(c + (HZ[m] - c) * far);
			}
			sc[k * 4 + 3] = 255;
		}
		seaMesh.setPositions(pos); seaMesh.setNormals(new Float32Array(N * 3)); seaMesh.setUvs(0, uv); seaMesh.setColors32(sc); seaMesh.setIndices(idx);
		seaMesh.update(pc.PRIMITIVE_TRIANGLES);
		(this._terrainMeshes = this._terrainMeshes || []).push(seaMesh);
		const se = new pc.Entity("sea"); root.addChild(se);
		se.addComponent("render", { meshInstances: [new pc.MeshInstance(seaMesh, sea, se)] });

		// --- coastline: march in from the open sea along rays from the island centre ---
		const A = 540, cx = 0, cz = -40, coast = [];
		for (let i = 0; i < A; i++) {
			const a = i / A * Math.PI * 2, dx = Math.cos(a), dz = -Math.sin(a);
			let r = 112;
			while (r > 2 && this._H(cx + dx * r, cz + dz * r) < 0) r -= 2;
			let lo = r, hi = r + 2; // refine the crossing
			for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (this._H(cx + dx * m, cz + dz * m) >= 0) lo = m; else hi = m; }
			const x = cx + dx * lo, z = cz + dz * lo;
			const steep = this._H(x - dx * 3, z - dz * 3); // how fast the land rises behind the waterline
			coast.push({ x, z, dx, dz, rocky: steep > 3.2, phase: (this._fbm(i * 0.02, 3) * 2.2) });
		}
		// --- surf: foam rings following the coast ---
		const RINGS = Array.from({ length: 27 }, (_, k) => -0.6 + k * 0.45); // dense rings so a breaking wave has a real shape
		const R = RINGS.length, fN = A * R;
		const fp = new Float32Array(fN * 3), fc = new Uint8Array(fN * 4), fuv = new Float32Array(fN * 2), fi = [];
		for (let i = 0; i < A; i++) for (let k = 0; k < R; k++) {
			const c = coast[i], v = i * R + k;
			fp[v * 3] = c.x + c.dx * RINGS[k]; fp[v * 3 + 2] = c.z + c.dz * RINGS[k];
			fuv[v * 2] = i * 0.12; fuv[v * 2 + 1] = RINGS[k] * 0.08;
			fc.set([255, 255, 255, 0], v * 4);
		}
		for (let i = 0; i < A; i++) for (let k = 0; k < R - 1; k++) {
			const a = i * R + k, b = ((i + 1) % A) * R + k; fi.push(a, b, a + 1, a + 1, b, b + 1);
		}
		const foamTex = this._canvasTex("foam2", 512, 256, (g, W, H) => { // natural foam: clustered bubbles with holes
			g.clearRect(0, 0, W, H);
			let sd = 91; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
			const cell = (x, y) => this._fbm(x * 0.025, y * 0.05) * 0.7 + this._fbm(x * 0.09 + 7, y * 0.18) * 0.3;
			for (let i = 0; i < 7000; i++) {
				const x = r() * W, y = r() * H, v = cell(x, y);
				if (v < 0.5) continue;
				g.globalAlpha = Math.min(1, (v - 0.5) * 3) * (0.5 + r() * 0.5);
				g.fillStyle = r() < 0.8 ? "#FFFFFF" : "#DCE6EC";
				const rad = 0.8 + r() * (v > 0.62 ? 4 : 2);
				g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
			}
			g.globalAlpha = 1;
		});
		const foam = new pc.StandardMaterial();
		foam.diffuse = new pc.Color(1, 1, 1); foam.diffuseMap = foamTex; foam.diffuseVertexColor = true;
		foam.opacityMap = foamTex; foam.opacityMapChannel = "a"; foam.opacityVertexColor = true; foam.opacityVertexColorChannel = "a";
		foam.blendType = pc.BLEND_NORMAL; foam.depthWrite = false; foam.emissive = new pc.Color(0.25, 0.27, 0.3);
		foam.useMetalness = true; foam.metalness = 0; foam.gloss = 0.3; foam.cull = pc.CULLFACE_NONE; foam.update();
		this._mats.t_foam = foam;
		const foamMesh = new pc.Mesh(dev);
		foamMesh.setPositions(fp); foamMesh.setColors32(fc); foamMesh.setUvs(0, fuv); foamMesh.setIndices(fi);
		foamMesh.update(pc.PRIMITIVE_TRIANGLES);
		this._terrainMeshes.push(foamMesh);
		const fe = new pc.Entity("surf"); root.addChild(fe);
		fe.addComponent("render", { meshInstances: [new pc.MeshInstance(foamMesh, foam, fe)] });

		// --- breakers: a band of real water along the coast that rises into a wave, steepens and collapses on the shore ---
		const rp = new Float32Array(fp), rn = new Float32Array(fN * 3), rc = new Uint8Array(fN * 4), ruv = new Float32Array(fN * 2);
		for (let v = 0; v < fN; v++) { ruv[v * 2] = fp[v * 3]; ruv[v * 2 + 1] = fp[v * 3 + 2]; rn[v * 3 + 1] = 1;
			const dep = Math.min(1, Math.max(0, -this._H(fp[v * 3], fp[v * 3 + 2]) / 6)); // same tint as the open sea, so no seam
			for (let m = 0; m < 3; m++) rc[v * 4 + m] = Math.round(SH[m] + (DP[m] - SH[m]) * dep);
			rc[v * 4 + 3] = 255; }
		const ridgeMesh = new pc.Mesh(dev);
		ridgeMesh.setPositions(rp); ridgeMesh.setNormals(rn); ridgeMesh.setUvs(0, ruv); ridgeMesh.setColors32(rc); ridgeMesh.setIndices(fi);
		ridgeMesh.update(pc.PRIMITIVE_TRIANGLES);
		this._terrainMeshes.push(ridgeMesh);
		sea.cull = pc.CULLFACE_NONE; sea.update();
		const re = new pc.Entity("breakers"); root.addChild(re);
		re.addComponent("render", { meshInstances: [new pc.MeshInstance(ridgeMesh, sea, re)] });

		// --- spray puffs for the rocky stretches ---
		const puff = new pc.StandardMaterial();
		puff.diffuse = new pc.Color(0.95, 0.97, 1); puff.emissive = new pc.Color(0.35, 0.37, 0.42);
		// soft wispy sprite: tiny droplets and fine mist instead of solid balls
		const mistTex = this._canvasTex("mist", 128, 128, (gc, w, h) => {
			gc.clearRect(0, 0, w, h);
			let s3 = 5; const r3 = () => (s3 = (s3 * 16807) % 2147483647) / 2147483647;
			for (let i = 0; i < 40; i++) {
				const a = r3() * 6.283, rr = r3() * 0.25 * w, x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr, rad = (0.12 + r3() * 0.18) * w;
				const gr = gc.createRadialGradient(x, y, 0, x, y, rad);
				gr.addColorStop(0, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
				gc.fillStyle = gr; gc.fillRect(0, 0, w, h);
			}
		});
		puff.diffuseMap = mistTex; puff.opacityMap = mistTex; puff.opacityMapChannel = "a"; puff.cull = pc.CULLFACE_NONE;
		puff.blendType = pc.BLEND_NORMAL; puff.depthWrite = false; puff.opacity = 1; puff.update();
		this._mats.t_puff = puff;
		const spots = coast.map((c, i) => ({ ...c, i })).filter((c, i) => c.rocky && !(c.x < -25 && c.z > -25) && i % 14 === 0); // not in the harbour
		const pool = [];
		for (let p = 0; p < 320; p++) {
			const e = new pc.Entity("spray"); root.addChild(e);
			e.addComponent("render", { type: "plane", material: puff, castShadows: false });
			e.enabled = false;
			pool.push({ e, life: 0 });
		}
		let rocks = [];
		try { rocks = this._buildRocks(coast); } catch (err) { this.warn?.("rocks skipped: " + err); }
		try { this._buildCobbles(coast); } catch (err) { this.warn?.("cobbles skipped: " + err); }
		try { this._buildWreck(coast); } catch (err) { this.warn?.("wreck skipped: " + err); }
		this._water = { rocks, seaMesh, pos, sc, ridgeMesh, rp, rn, rc, nx, N, foamMesh, fp, fc, coast, RINGS, A, R, spots, pool, t: 0,
						lastCycle: spots.map(() => -1) };
	}
	_animWater(dt) {
		const W = this._water;
		if (!W) return;
		W.t += Math.min(dt, 0.1);
		const t = W.t, PERIOD = 7;
		// sea surface + normals from the wave slope
		const p = W.pos, nrm = new Float32Array(W.N * 3);
		for (let k = 0; k < W.N; k++) {
			const x = p[k * 3], z = p[k * 3 + 2];
			p[k * 3 + 1] = this._waveY(x, z, t);
			const e = 0.5, dx = (this._waveY(x + e, z, t) - p[k * 3 + 1]) / e, dz = (this._waveY(x, z + e, t) - p[k * 3 + 1]) / e;
			const l = Math.hypot(dx, 1, dz); nrm[k * 3] = -dx / l; nrm[k * 3 + 1] = 1 / l; nrm[k * 3 + 2] = -dz / l;
		}
		W.seaMesh.setPositions(p); W.seaMesh.setNormals(nrm); W.seaMesh.setColors32(W.sc); W.seaMesh.update(pc.PRIMITIVE_TRIANGLES);
		const sm = this._mats.t_sea;
		if (sm && sm.normalMap) {
			sm.normalMapOffset = new pc.Vec2(t * 0.006, t * 0.004);
			if (sm.normalDetailMap) sm.normalDetailMapOffset = new pc.Vec2(-t * 0.011, t * 0.017);
			sm.update();
		}
		// surf: a wave front runs in from 11 m to the waterline, breaks into foam, washes up and drains back
		for (let i = 0; i < W.A; i++) {
			const c = W.coast[i], f = ((t / PERIOD + c.phase) % 1 + 1) % 1;
			const front = 11 * (1 - f / 0.8); // where the breaking wave is
			const boost = c.rocky ? 1.25 : 1;
			// breaker height: grows as the wave shoals, peaks ~2-3 m out, collapses at the waterline
			const shoal = Math.max(0, 1 - front / 11);
			const Hc = f < 0.8 ? 0.65 * Math.pow(shoal, 0.8) * Math.min(1, front / 2.5) * (c.rocky ? 1.3 : 1) : 0;
			for (let k = 0; k < W.R; k++) {
				const v = i * W.R + k, d = W.RINGS[k];
				let a;
				if (f < 0.8) a = Math.exp(-(((d - front) / 1.6) ** 2)) * (0.25 + 0.75 * (1 - front / 11)); // incoming, stronger as it breaks
				else a = Math.exp(-(((d - 0.6) / 2.2) ** 2)) * (1 - (f - 0.8) / 0.2); // wash on the shore, fading
				a = Math.min(1, a * boost + 0.18 * Math.exp(-((d / 1.2) ** 2))); // thin constant edge foam
				W.fc[v * 4 + 3] = Math.round(255 * a);
				const x = W.fp[v * 3], z = W.fp[v * 3 + 2];
				// steep face toward the shore, long gentle back toward the sea
				const g = d < front ? Math.exp(-(((front - d) / 0.7) ** 2)) : Math.exp(-(((d - front) / 2.4) ** 2));
				const base = this._waveY(x, z, t) * (Math.min(1, Math.max(0, d) / 6)) + Hc * g;
				W.fp[v * 3 + 1] = base + 0.05;
				W.rp[v * 3 + 1] = base + 0.015;
			}
			for (let k = 0; k < W.R; k++) { // normals for the breaker so the light catches the wave face
				const v = i * W.R + k, k0 = Math.max(0, k - 1), k1 = Math.min(W.R - 1, k + 1);
				const s = (W.rp[(i * W.R + k1) * 3 + 1] - W.rp[(i * W.R + k0) * 3 + 1]) / (W.RINGS[k1] - W.RINGS[k0]);
				const l = Math.hypot(s, 1);
				W.rn[v * 3] = -s * c.dx / l; W.rn[v * 3 + 1] = 1 / l; W.rn[v * 3 + 2] = -s * c.dz / l;
			}
		}
		W.foamMesh.setPositions(W.fp); W.foamMesh.setColors32(W.fc); W.foamMesh.update(pc.PRIMITIVE_TRIANGLES);
		W.ridgeMesh.setPositions(W.rp); W.ridgeMesh.setNormals(W.rn); W.ridgeMesh.setColors32(W.rc); W.ridgeMesh.update(pc.PRIMITIVE_TRIANGLES);
		// spray on the rocks when a wave arrives
		W.spots.forEach((s, j) => {
			const cyc = Math.floor(t / PERIOD + s.phase), f = ((t / PERIOD + s.phase) % 1 + 1) % 1;
			if (f > 0.78 && W.lastCycle[j] !== cyc) {
				W.lastCycle[j] = cyc;
				for (let n = 0; n < 0; n++) { // off: the spray now comes off the boulders instead
					const q = W.pool.find((o) => o.life <= 0); if (!q) break;
					const side = (Math.random() - 0.5) * 3;
					q.life = q.max = 1.2 + Math.random() * 0.8;
					q.p = [s.x - s.dz * side + s.dx * 0.5, 0.3, s.z + s.dx * side + s.dz * 0.5];
					q.v = [s.dx * (-0.5 - Math.random()), 2.5 + Math.random() * 3, s.dz * (-0.5 - Math.random())];
					q.size = 0.5 + Math.random() * 0.9;
					q.e.enabled = true;
				}
			}
		});
		let camPos = null;
		try { this._cam = this._cam || this.app.systems.camera.cameras[0]?.entity; camPos = this._cam?.getPosition(); } catch (e) {}
		for (const q of W.pool) {
			if (q.life <= 0) continue;
			q.life -= dt;
			if (q.life <= 0) { q.e.enabled = false; continue; }
			if (q.mist) { q.v[1] -= 1.2 * dt; const k = 1 - Math.min(1, 2.2 * dt); q.v[0] *= k; q.v[1] *= k; q.v[2] *= k; } // mist hangs and drifts
			else q.v[1] -= 9.8 * dt;                                    // droplets fall
			for (let m = 0; m < 3; m++) q.p[m] += q.v[m] * dt;
			const age = 1 - q.life / q.max;
			const sc = q.mist ? q.size * (0.6 + age * 2.2) : q.size;
			q.e.setLocalPosition(q.p[0], q.p[1], q.p[2]);
			if (camPos) { q.e.lookAt(camPos); q.e.rotateLocal(90, 0, 0); } // face the viewer
			q.e.setLocalScale(sc, sc, sc);
			const mi = q.e.render?.meshInstances?.[0];
			const op = q.mist ? 0.45 * Math.min(1, age * 6) * Math.pow(1 - age, 1.5) : 0.95 * (1 - age);
			if (mi) mi.setParameter("material_opacity", op);
		}
		// waves hitting the boulders: burst of spray over the rock when the breaker reaches it, foam swirling round it after
		for (const R of W.rocks || []) {
			const c = W.coast[R.ci], ph = t / PERIOD + c.phase, f = ((ph % 1) + 1) % 1, cyc = Math.floor(ph);
			const front = 11 * (1 - f / 0.8);
			if (f < 0.8 && front <= Math.max(0.4, R.d + R.r * 0.5) && R.last !== cyc) {
				R.last = cyc; R.hit = 1;
				const n = (R.d < -0.5 || R.r < 0.45) ? 0 : 4 + Math.round(R.r * 6 * (c.rocky ? 1.3 : 1)); // only rocks out in the surf throw spray
				for (let s = 0; s < n; s++) {
					const q = W.pool.find((o) => o.life <= 0); if (!q) break;
					const mist = s % 4 === 0; // 1 in 4 is a soft mist puff, the rest fine droplets
					const side = (Math.random() - 0.5) * R.r * 1.6;
					q.mist = mist;
					q.life = q.max = mist ? 1.6 + Math.random() * 1.2 : 0.7 + Math.random() * 0.6;
					q.p = [R.x - c.dz * side + c.dx * R.r * 0.6, R.top - 0.15, R.z + c.dx * side + c.dz * R.r * 0.6];
					const up = (2.2 + Math.random() * 3.2) * (0.7 + Math.min(1.5, R.r) * 0.35) * (mist ? 0.6 : 1);
					q.v = [-c.dx * (0.8 + Math.random() * 1.6) + (Math.random() - 0.5), up, -c.dz * (0.8 + Math.random() * 1.6) + (Math.random() - 0.5)];
					q.size = mist ? 0.3 + R.r * 0.2 + Math.random() * 0.25 : 0.06 + Math.random() * 0.08;
					q.e.enabled = true;
				}
			}
			if (R.disc) {
				R.hit = Math.max(0, (R.hit || 0) - dt * 0.3);
				R.disc.setLocalPosition(R.x, this._waveY(R.x, R.z, t) + 0.07, R.z);
				R.discMi?.setParameter("material_opacity", Math.min(1, 0.06 + 0.85 * Math.pow(R.hit, 0.6)));
			}
		}
		// the ferry rides the swell
		if (this._ferryEnt) {
			const [fx, fz] = this._ferryAt;
			this._ferryEnt.setLocalPosition(fx, this._waveY(fx, fz, t) * 0.6, fz);
			this._ferryEnt.setLocalEulerAngles(Math.sin(t * 0.7) * 0.6, 0, Math.sin(t * 0.9 + 1) * 1.1);
		}
	}

	// ---------- terrain height ----------
	_hash(i, j) { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
	_noise(x, z) {
		const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
		const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
		const a = this._hash(i, j), b = this._hash(i + 1, j), c = this._hash(i, j + 1), d = this._hash(i + 1, j + 1);
		return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
	}
	_fbm(x, z) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 4; o++) { s += a * this._noise(x * f, z * f); a *= 0.5; f *= 2; } return s / 0.9375; }
	_ss(e0, e1, x) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

	_coastD(x, z) { return Math.hypot(x / 100, (z + 40) / 48) + (this._fbm(x * 0.03, z * 0.03) - 0.5) * 0.25; } // 1 ~ the old waterline
	_land(x, z) { // 1 = island, 0 = sea; long island ~200 x 96 m with a ragged coast
		return this._ss(1.02, 0.9, this._coastD(x, z));
	}
	_raw(x, z) {
		const north = Math.min(1, Math.max(0, (-z - 22) / 50));
		let hill = (0.6 + 18 * north * north) * (0.55 + 0.9 * this._fbm(x * 0.02 + 3, z * 0.02 + 7)) + 1.2 * this._fbm(x * 0.08, z * 0.08);
		hill *= 1 - 0.5 * this._ss(50, 95, x); // lower towards the house end
		hill *= 1 - 0.6 * this._ss(-60, -95, x); // low by the wharf
		const d = this._coastD(x, z);
		{ // the back of the island: the high ground crowns behind the village, then the barrens roll down to the sea in broken steps,
		  // ending in a low rocky bank (a few headlands keep a short cliff) instead of one 20 m wall
		  const hd = this._ss(0.5, 0.78, this._fbm(x * 0.035 - 9, z * 0.035 + 21)), floor = 0.05 + 0.2 * hd;
		  const k = this._ss(0.36, 0.97, d) * (1 - this._ss(62, 72, x)) * this._ss(-34, -54, z), step = (this._fbm(x * 0.09 + 5, z * 0.09 - 2) - 0.5) * 0.18 * k * (1 - k) * 4;
		  hill *= 1 - (1 - floor) * Math.min(1, Math.max(0, k + step));
		}
		hill *= this.hillHeight;
		const L = this._ss(1.02, 0.9, d), old = L * (1.2 + hill) + (1 - L) * -4;
		const harb = this._ss(-20, -30, x) * this._ss(-30, -20, z); // the harbour keeps its deep edge for the wharf + stages
		if (harb >= 1) return old;
		// everywhere else: the land ends in a low eroded bank, then a sloping cobble beach runs down under the water
		const Pl = this._ss(0.935, 0.86, d), bn = this._fbm(x * 0.21 + 4, z * 0.21 - 7);
		const top = 0.55 + 0.5 * bn, t = Math.min(1, Math.max(0, (d - 0.905) / 0.125));
		const beach = top + (-0.6 - top) * t + 0.1 * (this._fbm(x * 0.9, z * 0.9) - 0.5) - this._ss(1.03, 1.1, d) * 3.4;
		const neu = Pl * (1.2 + hill) + (1 - Pl) * beach;
		return neu + (old - neu) * harb;
	}
	_roadInfo(x, z) { // nearest road: distance + road height there
		let best = 1e9, by = 0;
		for (const road of this._roads) for (let i = 0; i < road.length - 1; i++) {
			const [ax, az, ay] = road[i], [bx, bz, bY] = road[i + 1];
			const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
			const dist = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
			if (dist < best) { best = dist; by = ay + (bY - ay) * t; }
		}
		return [best, by];
	}
	_H(x, z, noHum = false) {
		let h = this._raw(x, z);
		const [dist, ry] = this._roadInfo(x, z);
		h += (ry - h) * (1 - this._ss(3, 9, dist));
		h += 0.45 * Math.exp(-(((dist - 3.4) / 0.9) ** 2)) * this._land(x, z); // plowed snowbank on each side
		let wp = 0, lw = 0;
		for (const p of this._pads) {
			let d;
			if (p.q) { const lx = (x - p.x) * p.q[0] - (z - p.z) * p.q[1], lz = (x - p.x) * p.q[1] + (z - p.z) * p.q[0]; d = Math.hypot(Math.max(0, Math.abs(lx) - p.q[2]), Math.max(0, Math.abs(lz) - p.q[3])); }
			else d = Math.hypot(x - p.x, z - p.z);
			const w = 1 - this._ss(p.r, p.r + (p.b || 5), d);
			h += (p.y - h) * w; if (w > wp) wp = w;
		}
		for (const ln of this._lanes || []) { // footpath lanes cut into the slope
			if (x < ln.bb[0] || x > ln.bb[1] || z < ln.bb[2] || z > ln.bb[3]) continue;
			const [d, y] = this._laneAt(ln, x, z), w2 = 1 - this._ss(0.9, 3.4, d); h += (y - h) * w2; if (w2 > lw) lw = w2;
		}
		if (!noHum && wp < 1) { const hw = (1 - wp) * (1 - lw) * this._ss(3.5, 9, dist) * this._ss(1.2, 2.6, h); if (hw > 0) h += this._hummock(x, z) * hw; } // rolling ground + knolls
		if (wp < 1 && dist > 3.5) h += this._shoreRug(x, z, h) * this._ss(3.5, 7, dist) * (1 - wp); // broken granite where the land meets the sea
		return h;
	}
	// rugged shoreline: stepped, ridged ledges in a band from just under the water to ~2 m up; none in the harbour (wharf, stages)
	_shoreRug(x, z, h) {
		if (x < -25 && z > -25) return 0;
		const out = this._ss(0.56, 0.68, this._fbm(x * 0.06 + 3, z * 0.06 - 11)); // ledges only come through on some stretches
		if (out <= 0) return 0;
		const band = this._ss(-2.8, -0.2, h) * this._ss(2.1, 1.0, h) * out;
		if (band <= 0) return 0;
		const r1 = 1 - Math.abs(2 * this._fbm(x * 0.31 + 17, z * 0.31 - 5) - 1), r2 = 1 - Math.abs(2 * this._fbm(x * 0.95 - 3, z * 0.95 + 11) - 1);
		const ledge = Math.round((r1 * 1.4 + r2 * 0.5) * 3) / 3; // stepped: reads as split ledges, not a smooth bank
		return band * (ledge * 1.05 + 0.4 * r2 - 0.75);
	}
	// open ground is never quite flat: low rolling hummocks and narrow wind-scoured granite knolls (fades out by the wharf)
	_hummock(x, z) {
		const fade = this._ss(-95, -55, x) * this._land(x, z);
		if (fade <= 0) return 0;
		const roll = (this._fbm(x * 0.07 + 31, z * 0.07 - 17) - 0.5) * 1.5 + (this._fbm(x * 0.19 - 7, z * 0.19 + 3) - 0.5) * 0.55;
		return fade * (roll + this._knoll(x, z) * 2.2);
	}
	_knoll(x, z) { return Math.max(0, (1 - Math.abs(2 * this._fbm(x * 0.045 + 50, z * 0.045 - 20) - 1)) - 0.74) / 0.26; }
	_pad(x, z, r, dy = 0) { this._pads.push({ x, z, r, y: this._H(x, z, true) + dy }); }

	// ground look: painted snow brush strokes (colour) + scanned snow relief (normal map, Poly Haven CC0)
	static SNOW_NORMAL = "https://ugc.arrival.space/18798481/api_uploads/f16b5701f9ad521cdd6af10c1d6d2b48_snow_02_nor_gl_1k.jpg";
	_paintTex() {
		this._tex = this._tex || {};
		if (this._tex.paint) return this._tex.paint;
		const S = 512, cv = document.createElement("canvas"); cv.width = cv.height = S;
		const g = cv.getContext("2d");
		let seed = 4243; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const strokes = ["#FFFFFF", "#E9EEF3", "#DCE4EC", "#CFD9E4", "#F4EEE2", "#E2E8EE"];
		g.fillStyle = "#EEF2F5"; g.fillRect(0, 0, S, S);
		const layers = [[220, 50, 110, 16, 30, 0.22], [900, 16, 50, 5, 12, 0.26], [1600, 5, 18, 2, 5, 0.3]]; // washes -> dabs
		for (const [n, l0, l1, w0, w1, a] of layers) for (let i = 0; i < n; i++) {
			const x = r() * S, y = r() * S, len = l0 + r() * (l1 - l0), w = w0 + r() * (w1 - w0), ang = 0.35 + (r() - 0.5) * 0.7;
			g.fillStyle = strokes[Math.floor(r() * strokes.length)];
			g.globalAlpha = a * (0.5 + r() * 0.7);
			for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { // wrap so it tiles seamlessly
				if (x + ox < -l1 || x + ox > S + l1 || y + oy < -l1 || y + oy > S + l1) continue;
				g.beginPath(); g.ellipse(x + ox, y + oy, len / 2, w / 2, ang, 0, Math.PI * 2); g.fill();
			}
		}
		g.globalAlpha = 1;
		const t = new pc.Texture(this.app.graphicsDevice, { width: S, height: S, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
			addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT, anisotropy: 8 });
		t.setSource(cv);
		return (this._tex.paint = t);
	}
	_groundMaterial() {
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true;
		m.useMetalness = true; m.metalness = 0; m.gloss = 0.38; // soft sheen on snow
		try { m.diffuseMap = this._paintTex(); m.diffuseMapTiling = new pc.Vec2(0.16, 0.16); }
		catch (err) { this.warn?.("paint texture failed: " + err); }
		m.update();
		this._mats.t_ground = m;
		this._tex = this._tex || {};
		this._tex.normal = this._tex.normal || ArrivalSpace.loadTexture(ResettlingBlockout.SNOW_NORMAL, { mipmaps: true, anisotropy: 8 })
			.then(({ texture }) => { texture.addressU = texture.addressV = pc.ADDRESS_REPEAT; return texture; });
		this._tex.normal.then((n) => {
			if (m !== this._mats.t_ground) return;
			m.normalMap = n; m.normalMapTiling = new pc.Vec2(0.35, 0.35); m.bumpiness = 0.9; m.update();
		}).catch((err) => this.warn?.("snow relief failed: " + err));
		return m;
	}

	_buildTerrain(P) {
		const x0 = -124, x1 = 124, z0 = -104, z1 = 26, step = 1.5;
		const nx = Math.floor((x1 - x0) / step) + 1, nz = Math.floor((z1 - z0) / step) + 1, N = nx * nz;
		const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Uint8Array(N * 4), road = new Float32Array(N);
		for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
			const k = j * nx + i, x = x0 + i * step, z = z0 + j * step;
			pos[k * 3] = x; pos[k * 3 + 1] = this._H(x, z); pos[k * 3 + 2] = z;
			uv[k * 2] = x; uv[k * 2 + 1] = z;
			road[k] = this._roadInfo(x, z)[0];
		}
		const idx = [];
		for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
			idx.push(a, c, b, b, c, d);
		}
		const nrm = new Float32Array(pos.length);
		for (let t = 0; t < idx.length; t += 3) {
			const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
			const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
			const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
			const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
			for (const q of [a, b, c]) for (let m = 0; m < 3; m++) nrm[q + m] += n[m];
		}
		const mix = (p, q, t) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t);
		const SNOW = [1, 1, 1], SLUSH = [0.5, 0.45, 0.39], PACKED = [0.74, 0.71, 0.66], ROCK = [0.36, 0.38, 0.4], WET = [0.24, 0.27, 0.3];
		const WARM = [1.0, 0.94, 0.85], COOL = [0.68, 0.74, 0.86];
		for (let k = 0; k < N; k++) {
			const l = Math.hypot(nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]) || 1;
			for (let m = 0; m < 3; m++) nrm[k * 3 + m] /= l;
			if (nrm[k * 3 + 1] < 0) for (let m = 0; m < 3; m++) nrm[k * 3 + m] *= -1;
			const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], up = nrm[k * 3 + 1], d = road[k];
			// surface: road (packed snow centre, slushy tyre tracks) -> snow -> exposed rock on steep slopes / shoreline
			let c = SNOW;
			const track = Math.exp(-(((d - 0.95) / 0.35) ** 2));
			const roadC = mix(PACKED, SLUSH, Math.min(1, 0.35 + track * 0.9 + (this._fbm(x * 0.4, z * 0.4) - 0.5) * 0.5));
			c = mix(c, roadC, 1 - this._ss(2.0, 3.3, d));
			c = mix(c, ROCK, this._ss(0.86, 0.68, up) * (0.75 + 0.25 * this._fbm(x * 0.2, z * 0.2)));
			{ // shore: wet dark gravel at the water, a grey-brown cobble beach above it with patchy snow,
				// then the eroded bank in dead grass and peat; layered grey slate only where the ledges come through
				const harb = x < -25 && z > -25, cd = this._coastD(x, z), road = this._ss(1.6, 3.0, d);
				const beachBand = harb ? this._ss(1.9, 0.9, y) * 0.6 : this._ss(1.75, 1.15, y) * this._ss(0.86, 0.9, cd);
				if (beachBand > 0) {
					const m1 = this._fbm(x * 1.4 + 3, z * 1.4), m2 = this._fbm(x * 2.6 - 7, z * 2.6 + 5);
					let cob = mix(mix([0.43, 0.42, 0.39], [0.55, 0.47, 0.35], m1), [0.38, 0.41, 0.27], 0.35 * this._ss(0.6, 0.75, m2));
					cob = mix(cob, [0.2, 0.21, 0.22], this._ss(0.55, -0.3, y)); // wet low down
					const snowy = this._ss(0.8, 1.4, y) * this._ss(0.45, 0.62, this._fbm(x * 0.7 + 2, z * 0.7)) * this._ss(0.85, 0.95, up);
					const ledge = this._ss(0.56, 0.68, this._fbm(x * 0.06 + 3, z * 0.06 - 11)) * this._ss(0.9, 0.7, up);
					cob = mix(cob, mix([0.3, 0.31, 0.33], [0.42, 0.42, 0.42], m1), ledge);
					c = mix(c, cob, beachBand * road * (1 - snowy));
				}
				const bank = harb ? 0 : this._ss(0.84, 0.9, cd) * this._ss(0.97, 0.92, cd) * this._ss(0.95, 0.75, up) * this._ss(0.8, 1.6, y) * road;
				if (bank > 0) c = mix(c, mix([0.44, 0.37, 0.25], [0.3, 0.25, 0.19], this._fbm(x * 1.1 + 9, z * 1.1)), bank * 0.85); // dead grass + peat on the bank face
			}
			{ // open ground: wind-scoured granite on the knolls, dead grass showing through thin snow
				const kn = this._knoll(x, z) * this._ss(3.0, 5.0, d), scour = kn * this._ss(0.35, 0.75, this._fbm(x * 0.6 + 3, z * 0.6 - 8));
				if (scour > 0) c = mix(c, mix([0.3, 0.3, 0.31], [0.45, 0.42, 0.38], this._fbm(x * 1.1, z * 1.1)), Math.min(0.85, scour * 1.3));
				const gr = this._ss(0.58, 0.72, this._fbm(x * 0.32 + 71, z * 0.32 - 13)) * this._ss(3.0, 5.0, d) * this._ss(2.2, 3.0, y) * this._ss(0.85, 0.95, up);
				if (gr > 0) c = mix(c, mix([0.4, 0.36, 0.27], [0.5, 0.45, 0.33], this._fbm(x * 2.3, z * 2.3)), gr * 0.5 * this._ss(0.45, 0.65, this._fbm(x * 1.7 - 5, z * 1.7 + 2)));
			}
			c = mix(c, WET, this._ss(1.0, 0.2, y));
			// painted light: warm toward the sunset (west), cool blue in shadow, softly banded
			const lam = Math.max(0, -0.78 * nrm[k * 3] + 0.55 * nrm[k * 3 + 1] + 0.3 * nrm[k * 3 + 2]);
			const band = Math.min(1, Math.max(0, Math.round(lam * 4 + (this._fbm(x * 0.05, z * 0.05) - 0.5) * 1.2) / 4));
			const light = mix(COOL, WARM, 0.35 + 0.65 * band);
			const patch = 0.9 + 0.1 * this._fbm(x * 0.012 + 5, z * 0.012);
			col.set([0, 1, 2].map((m) => Math.round(255 * Math.min(1, c[m] * light[m] * patch))).concat(255), k * 4);
		}
		const mesh = new pc.Mesh(this.app.graphicsDevice);
		mesh.setPositions(pos); mesh.setNormals(nrm); mesh.setUvs(0, uv); mesh.setColors32(col); mesh.setIndices(idx);
		mesh.update(pc.PRIMITIVE_TRIANGLES);
		this._terrainMeshes = [mesh];
		const e = new pc.Entity("terrain");
		this._root.addChild(e);
		const mat = this._groundMaterial();
		const mi = new pc.MeshInstance(mesh, mat, e);
		mi.castShadow = true; mi.receiveShadow = true;
		e.addComponent("render", { meshInstances: [mi] });
		try { // walkable
			const model = new pc.Model();
			model.graph = new pc.GraphNode("terrainCollision");
			model.meshInstances = [new pc.MeshInstance(mesh, mat, model.graph)];
			e.addComponent("collision", { type: "mesh", model });
			e.addComponent("rigidbody", { type: "static" });
		} catch (err) { this.warn?.("terrain collision failed: " + err); }
	}

	// ---------- kit for the fishing stages + village houses: everything merged into a few meshes, a handful of shared materials ----------
	static KV = {
		add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
		sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
		mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
		dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
		cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
		norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
	};
	_newKit() {
		const G = () => ({ p: [], n: [], uv: [], c: [], i: [] });
		let sd = 52711;
		return { wood: G(), paint: G(), rope: G(), snow: G(), clap: G(), shingle: G(), win: G(), ply: G(), sign: G(), rnd: () => (sd = (sd * 16807) % 2147483647) / 2147483647 };
	}
	_kitMark(K) { const m = {}; for (const k of ["wood", "paint", "rope", "snow", "clap", "shingle", "win", "ply", "sign"]) m[k] = [K[k].p.length, K[k].uv.length, K[k].c.length, K[k].i.length]; return m; }
	_kitUndo(K, m) { for (const k in m) { const g = K[k], [a, b, c, d] = m[k]; g.p.length = a; g.uv.length = b; g.c.length = c; g.i.length = d; } }
	_kv(g, P, U, C) {
		g.p.push(P[0], P[1], P[2]); g.uv.push(U[0], U[1]);
		for (let m = 0; m < 3; m++) g.c.push(Math.round(255 * Math.min(1, Math.max(0, C[m]))));
		g.c.push(255);
		return g.p.length / 3 - 1;
	}
	_kf(g, ids, N) { // triangle or quad, wound so it faces N
		const { sub, cross, dot } = ResettlingBlockout.KV, p = (k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]];
		const a = p(ids[0]), b = p(ids[1]), c = p(ids[2]), ok = dot(cross(sub(b, a), sub(c, a)), N) >= 0;
		if (ids.length === 3) { if (ok) g.i.push(ids[0], ids[1], ids[2]); else g.i.push(ids[0], ids[2], ids[1]); }
		else if (ok) g.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else g.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
	}
	_kFrame(ox, oz, yawDeg) {
		const a = yawDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
		return { yaw: yawDeg, X: [c, 0, -s], Y: [0, 1, 0], Z: [s, 0, c],
			p: (x, y, z) => [ox + x * c + z * s, y, oz - x * s + z * c], d: (x, y, z) => [x * c + z * s, y, -x * s + z * c] };
	}
	// oriented box: centre C, unit axes A (length, wood grain), B (height), N (width), half sizes
	_kBox(g, C, A, B, N, hl, hh, hw, col, TS = 1.5) {
		const { add, mul } = ResettlingBlockout.KV, ax = [[A, hl], [B, hh], [N, hw]];
		const h = C[0] * 12.9898 + C[1] * 78.233 + C[2] * 37.719, uo = Math.abs(Math.sin(h) * 43758.5453) % 1, vo = Math.abs(Math.sin(h * 1.7) * 12543.13) % 1;
		for (let f = 0; f < 3; f++) for (const sf of [-1, 1]) {
			const [F, hf] = ax[f], [[U, hu], [V, hv]] = f === 0 ? [ax[1], ax[2]] : [ax[0], ax[f === 1 ? 2 : 1]], ids = [];
			for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
				const P = add(add(add(C, mul(F, sf * hf)), mul(U, su * hu)), mul(V, sv * hv));
				ids.push(this._kv(g, P, [su * hu / TS + uo, sv * hv / TS + vo], typeof col === "function" ? col(P) : col));
			}
			this._kf(g, ids, mul(F, sf));
		}
	}
	_kLBox(g, fr, x, y, z, lx, ly, lz, col, grain = "x") { // box in a frame's local axes, centred at (x, y, z)
		const C = fr.p(x, y, z);
		if (grain === "z") this._kBox(g, C, fr.Z, fr.Y, fr.X, lz / 2, ly / 2, lx / 2, col);
		else if (grain === "y") this._kBox(g, C, fr.Y, fr.X, fr.Z, ly / 2, lx / 2, lz / 2, col);
		else this._kBox(g, C, fr.X, fr.Y, fr.Z, lx / 2, ly / 2, lz / 2, col);
	}
	_kBeam(g, P0, P1, w, h, col, up = [0, 1, 0]) { // timber from P0 to P1, h measured along `up`
		const { add, sub, mul, cross, norm } = ResettlingBlockout.KV, d = sub(P1, P0), L = Math.hypot(...d), A = norm(d);
		let N = cross(A, up); if (Math.hypot(...N) < 1e-3) N = cross(A, [1, 0, 0]); N = norm(N);
		this._kBox(g, mul(add(P0, P1), 0.5), A, cross(N, A), N, L / 2, h / 2, w / 2, col);
	}
	_kQuad(g, Ps, UVs, col, N) { const ids = Ps.map((P, k) => this._kv(g, P, UVs[k], typeof col === "function" ? col(P) : col)); this._kf(g, ids, N); }
	// rough round log from P0 to P1 (rings at the tide marks so the weed band is crisp), capped on top
	_kLog(g, P0, P1, r, colFn, SEG = 8, TS = 1.5, smooth = false) {
		const { add, sub, mul, cross, norm } = ResettlingBlockout.KV, d = sub(P1, P0), L = Math.hypot(...d), A = norm(d);
		const S = norm(cross(A, Math.abs(A[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), T = cross(A, S);
		const ts = [0, 1]; for (let q = 0.7; q < L; q += 0.7) ts.push(q / L);
		if (Math.abs(d[1]) > 1e-3) for (const y of [0.15, 0.6]) { const t = (y - P0[1]) / d[1]; if (t > 0.02 && t < 0.98) ts.push(t); }
		ts.sort((a, b) => a - b);
		const wob = Math.abs(Math.sin(P0[0] * 3.1 + P0[2] * 1.7)) * 6, uo = wob / 6, rows = [];
		for (const t of ts) {
			const C = add(P0, mul(d, t)), row = [];
			for (let s = 0; s <= SEG; s++) {
				const a = s / SEG * Math.PI * 2, rr = smooth ? r : r * (0.9 + 0.1 * Math.sin(a * 3 + wob + t * 4) + 0.04 * Math.sin(t * L * 5 + wob));
				const D = add(mul(S, Math.cos(a)), mul(T, Math.sin(a))), P = add(C, mul(D, rr));
				row.push(this._kv(g, P, [t * L / TS + uo, s / SEG * 2 * Math.PI * r / TS], colFn(P)));
			}
			rows.push(row);
		}
		for (let k = 0; k < rows.length - 1; k++) for (let s = 0; s < SEG; s++) {
			const a = (s + 0.5) / SEG * Math.PI * 2;
			this._kf(g, [rows[k][s], rows[k][s + 1], rows[k + 1][s + 1], rows[k + 1][s]], add(mul(S, Math.cos(a)), mul(T, Math.sin(a))));
		}
		const top = rows[rows.length - 1], ctr = this._kv(g, add(P1, mul(A, 0.015)), [uo, 0.3], mul(colFn(P1), 0.85));
		for (let s = 0; s < SEG; s++) this._kf(g, [ctr, top[s], top[s + 1]], A);
	}
	// turned shape around a vertical axis: prof = [[r, y], ...] bottom to top (absolute y), caps closed
	_kLathe(g, cx, cz, prof, SEG, colFn, TS = 1.2) {
		const { sub } = ResettlingBlockout.KV, ymid = (prof[0][1] + prof[prof.length - 1][1]) / 2, ctr = [cx, ymid, cz], rows = [];
		const rmax = Math.max(...prof.map((q) => q[0]));
		for (const [r, y] of prof) {
			const row = [];
			for (let s = 0; s <= SEG; s++) { const a = s / SEG * Math.PI * 2, P = [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; row.push(this._kv(g, P, [y / TS, a * rmax / TS], colFn(P, a))); }
			rows.push(row);
		}
		const pos = (k) => [g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]];
		for (let k = 0; k < rows.length - 1; k++) for (let s = 0; s < SEG; s++) {
			const q = [rows[k][s], rows[k][s + 1], rows[k + 1][s + 1], rows[k + 1][s]], m = q.map(pos);
			const c = [0, 1, 2].map((i) => (m[0][i] + m[2][i]) / 2);
			this._kf(g, q, sub(c, ctr));
		}
		for (const [k, dir] of [[0, -1], [rows.length - 1, 1]]) {
			if (prof[k][0] < 1e-3) continue;
			const y = prof[k][1], c = this._kv(g, [cx, y, cz], [y / TS, 0], colFn([cx, y, cz], 0));
			for (let s = 0; s < SEG; s++) this._kf(g, [c, rows[k][s], rows[k][s + 1]], [0, dir, 0]);
		}
	}
	_kTube(g, pts, r, col, SEG = 6) { // rope along a path, twisted light/dark stripe
		const { sub, norm, cross, add, mul } = ResettlingBlockout.KV, rows = []; let along = 0;
		for (let k = 0; k < pts.length; k++) {
			const p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], o = pts[Math.max(0, k - 1)], t = norm(sub(q, o));
			if (k) along += Math.hypot(...sub(p, o)) / (k === pts.length - 1 ? 1 : 2) + (k === pts.length - 1 ? 0 : 0);
			const s = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, t), row = [];
			for (let j = 0; j <= SEG; j++) {
				const a = j / SEG * Math.PI * 2, N = add(mul(s, Math.cos(a)), mul(u, Math.sin(a))), tw = 0.8 + 0.2 * Math.sin(along * 60 + a * 3);
				row.push({ id: this._kv(g, add(p, mul(N, r)), [along, j / SEG], col.map((c) => c * tw)), N });
			}
			rows.push(row);
		}
		for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < SEG; j++)
			this._kf(g, [rows[k][j].id, rows[k][j + 1].id, rows[k + 1][j + 1].id, rows[k + 1][j].id], add(rows[k][j].N, rows[k][j + 1].N));
	}
	// a layer of snow lying on a surface: grid O + U*s + V*t lifted along N by thick(); bare patches dip under the surface; thin skirts on the edges
	_kSnow(g, O, U, V, N, nu, nv, thick) {
		const { add, mul } = ResettlingBlockout.KV, ids = [], base = [];
		const col = (P) => { const k = 0.9 + 0.1 * this._fbm(P[0] * 1.3 + 7, P[2] * 1.3); return [0.93 * k, 0.96 * k, 1.0 * k]; };
		for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
			const s = i / nu, t = j / nv, B = add(add(O, mul(U, s)), mul(V, t)), th = thick(s, t, B);
			const P = th > 0.004 ? add(B, mul(N, th)) : add(B, mul(N, -0.03));
			ids.push(this._kv(g, P, [P[0] * 0.8, P[2] * 0.8 + P[1] * 0.5], col(P))); base.push(B);
		}
		const id = (i, j) => ids[i * (nv + 1) + j];
		for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this._kf(g, [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)], N);
		const skirt = (list, out) => {
			for (let k = 0; k < list.length - 1; k++) {
				const [a, b] = [list[k], list[k + 1]], Pa = add(base[a], mul(N, -0.035)), Pb = add(base[b], mul(N, -0.035));
				const c = [0.8, 0.84, 0.9], ia = this._kv(g, Pa, [Pa[0] * 0.8, Pa[2] * 0.8], c), ib = this._kv(g, Pb, [Pb[0] * 0.8, Pb[2] * 0.8], c);
				this._kf(g, [ids[a], ids[b], ib, ia], out);
			}
		};
		const r = (n) => [...Array(n + 1).keys()];
		skirt(r(nv).map((j) => j), mul(U, -1)); skirt(r(nv).map((j) => nu * (nv + 1) + j), U);
		skirt(r(nu).map((i) => i * (nv + 1)), mul(V, -1)); skirt(r(nu).map((i) => i * (nv + 1) + nv), V);
	}
	_kitMats() {
		const M = this._mats, mk = (key, fn) => {
			if (M[key]) return M[key];
			const m = new pc.StandardMaterial();
			m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; m.useMetalness = true; m.metalness = 0; m.gloss = 0.25;
			fn(m); m.update(); return (M[key] = m);
		};
		return {
			wood: M.t_wood || this._boatMat(), paint: this._boatMat(), rope: M.t_rope || this._boatMat(),
			snow: mk("t_snowLayer", (m) => { m.gloss = 0.35; m.cull = pc.CULLFACE_NONE; try { m.diffuseMap = this._paintTex(); m.diffuseMapTiling = new pc.Vec2(0.5, 0.5); } catch (e) {} }),
			clap: mk("t_clap", (m) => { m.gloss = 0.22; m.diffuseMap = this._clapTex(); m.normalMap = this._clapNor(); m.bumpiness = 0.55; }),
			shingle: mk("t_shingle", (m) => { m.gloss = 0.16; m.diffuseMap = this._shingleTex(); }),
			win: mk("t_window", (m) => { m.gloss = 0.86; m.cull = pc.CULLFACE_NONE; m.diffuseMap = this._windowTex(); }),
			ply: mk("t_plySign", (m) => { m.gloss = 0.2; m.cull = pc.CULLFACE_NONE; m.diffuseMap = this._plyTex(); }),
			sign: mk("t_signTres", (m) => { m.gloss = 0.35; m.cull = pc.CULLFACE_NONE; m.diffuseMap = this._trespassTex(); }),
		};
	}
	_finishKit(K) {
		const M = this._kitMats();
		for (const k of ["wood", "paint", "rope", "snow", "clap", "shingle", "win", "ply", "sign"]) if (K[k].i.length) this._finishGroup(K[k], M[k], "kit_" + k);
	}
	// painted clapboard: 1 m x 2 m tile, 16 boards (12.5 cm to the weather), lap shadows, seams, a little flaking
	_clapTex() {
		return this._canvasTex("clapDiff", 256, 512, (g, w, h) => {
			let s = 2203; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#F1F0EB"; g.fillRect(0, 0, w, h);
			const B = h / 16;
			for (let k = 0; k < 16; k++) {
				const y0 = k * B, t = 236 + Math.round(r() * 14);
				g.fillStyle = `rgb(${t},${t - 1},${t - 5})`; g.fillRect(0, y0, w, B);
				for (let i = 0; i < 6; i++) { g.globalAlpha = 0.05 + r() * 0.05; g.fillStyle = r() < 0.5 ? "#C9C6BC" : "#FFFFFF"; g.fillRect(0, y0 + 4 + r() * (B - 6), w, 1); }
				g.globalAlpha = 1;
				const sh = g.createLinearGradient(0, y0, 0, y0 + 7); sh.addColorStop(0, "rgba(40,38,34,0.42)"); sh.addColorStop(1, "rgba(40,38,34,0)");
				g.fillStyle = sh; g.fillRect(0, y0, w, 7);
				g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(0, y0 + B - 2, w, 1);
				const sx = Math.floor(r() * w); g.fillStyle = "rgba(60,56,50,0.5)"; g.fillRect(sx, y0 + 1, 1, B - 2); // butt joint
				for (let i = 0; i < 5; i++) { // paint lifting off the bottom edge of the board
					g.globalAlpha = 0.25 + r() * 0.35; g.fillStyle = r() < 0.6 ? "#8E897E" : "#B3ADA0";
					g.beginPath(); g.ellipse(r() * w, y0 + B - 3 - r() * 6, 2 + r() * 9, 1 + r() * 2, 0, 0, 7); g.fill();
				}
				g.globalAlpha = 1;
			}
			for (let i = 0; i < 14; i++) { // faint grime running down
				const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(90,86,76,0)"); gr.addColorStop(0.5 + r() * 0.4, "rgba(90,86,76,0.08)"); gr.addColorStop(1, "rgba(90,86,76,0)");
				g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 6, h);
			}
		});
	}
	_clapNor() {
		return this._canvasTex("clapNor", 64, 512, (g, w, h) => {
			const img = g.createImageData(w, h), B = h / 16;
			for (let y = 0; y < h; y++) {
				const ph = y % B; let ny = -0.05;
				if (ph < 3) ny = 0.32 * (1 - ph / 3); else if (ph > B - 3) ny = -0.28 * ((ph - (B - 3)) / 3);
				const l = Math.hypot(ny, 1);
				for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; img.data[k] = 128; img.data[k + 1] = Math.round((ny / l * 0.5 + 0.5) * 255); img.data[k + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); img.data[k + 3] = 255; }
			}
			g.putImageData(img, 0, 0);
		});
	}
	// three-tab asphalt shingles, 1 m tile: granules, keyways, shadow lines, a few tabs blown off
	_shingleTex() {
		return this._canvasTex("shingle", 512, 512, (g, w, h) => {
			let s = 9091; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#1C1C1D"; g.fillRect(0, 0, w, h);
			const R = 64, T = 128;
			for (let row = 0; row < 8; row++) {
				const y0 = row * R, off = row % 2 ? T / 2 : 0;
				for (let k = -1; k < w / T + 1; k++) {
					const x0 = k * T + off, v = 70 + Math.round(r() * 30), warm = r() < 0.3 ? 6 : 0;
					if (r() < 0.04) continue; // tab gone: black felt shows
					g.fillStyle = `rgb(${v + warm},${v},${v - 2})`; g.fillRect(x0 + 2, y0, T - 4, R);
					for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + r() * 0.4; const c = 40 + Math.round(r() * 90); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(x0 + 2 + r() * (T - 4), y0 + r() * R, 1.5, 1.5); }
					g.globalAlpha = 1;
				}
				const sh = g.createLinearGradient(0, y0 + R - 9, 0, y0 + R); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.55)");
				g.fillStyle = sh; g.fillRect(0, y0 + R - 9, w, 9);
				g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, y0, w, 2);
			}
			for (let i = 0; i < 40; i++) { g.globalAlpha = 0.06 + r() * 0.08; g.fillStyle = r() < 0.5 ? "#5E6A4E" : "#8A8270"; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 4 + r() * 12, 0, 0, 7); g.fill(); }
			g.globalAlpha = 1;
		});
	}
	// window panes seen at night, 4 cells: curtains, half-drawn blind, yellowed newspaper taped inside, bare grimy glass
	_windowTex() {
		return this._canvasTex("windows", 1024, 512, (g, w, h) => {
			let s = 6151; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			const C = 256;
			const room = (x0) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0E1217"); gr.addColorStop(1, "#090B0E"); g.fillStyle = gr; g.fillRect(x0, 0, C, h); };
			const shine = (x0) => { // cold sky reflection + dirt on the glass
				const gr = g.createLinearGradient(x0, 0, x0 + C, h); gr.addColorStop(0, "rgba(150,170,200,0.16)"); gr.addColorStop(0.45, "rgba(150,170,200,0.03)"); gr.addColorStop(0.55, "rgba(150,170,200,0.08)"); gr.addColorStop(1, "rgba(150,170,200,0.0)");
				g.fillStyle = gr; g.fillRect(x0, 0, C, h);
				for (let i = 0; i < 30; i++) { g.globalAlpha = 0.015 + r() * 0.03; g.fillStyle = "#8A8778"; g.beginPath(); g.ellipse(x0 + r() * C, h - r() * 70, 30 + r() * 60, 6 + r() * 14, 0, 0, 7); g.fill(); }
				g.globalAlpha = 1;
			};
			// 0: curtains, drawn nearly shut, dim
			room(0);
			for (const [xa, xb] of [[0, 104], [152, 256]]) for (let x = xa; x < xb; x++) {
				const f = 0.5 + 0.5 * Math.sin((x - xa) * 0.33); g.fillStyle = `rgb(${Math.round(58 + f * 30)},${Math.round(46 + f * 22)},${Math.round(44 + f * 20)})`; g.fillRect(x, 18, 1, h - 18);
			}
			g.fillStyle = "#3A302C"; g.fillRect(0, 0, C, 22);
			shine(0);
			// 1: roller blind two thirds down
			room(C);
			g.fillStyle = "#6E6758"; g.fillRect(C, 0, C, h * 0.62);
			for (let i = 0; i < 40; i++) { g.globalAlpha = 0.08; g.fillStyle = r() < 0.5 ? "#4F493E" : "#8A8270"; g.fillRect(C, r() * h * 0.62, C, 1); }
			g.globalAlpha = 1; g.fillStyle = "#3C3830"; g.fillRect(C, h * 0.62 - 6, C, 8);
			g.fillStyle = "#2A2722"; g.fillRect(C + C / 2 - 1, h * 0.62, 2, 60); g.beginPath(); g.arc(C + C / 2, h * 0.62 + 64, 5, 0, 7); g.fill();
			shine(C);
			// 2: old newspaper sheets taped over the inside of the glass, yellowed and water-stained (no readable words)
			const X = 2 * C; room(X);
			g.save(); g.beginPath(); g.rect(X, 0, C, h); g.clip();
			for (const [cx, cy, rot, pw, ph] of [[X + 70, 140, -0.04, 190, 300], [X + 180, 200, 0.05, 180, 290], [X + 110, 390, 0.02, 230, 250]]) {
				g.save(); g.translate(cx, cy); g.rotate(rot);
				const pg = g.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2); pg.addColorStop(0, "#BBA676"); pg.addColorStop(1, "#A38E5F");
				g.fillStyle = pg; g.fillRect(-pw / 2, -ph / 2, pw, ph);
				g.fillStyle = "rgba(40,34,24,0.75)"; g.fillRect(-pw / 2 + 10, -ph / 2 + 10, pw - 20, 12); // masthead band
				g.fillRect(-pw / 2 + 10, -ph / 2 + 30, pw * 0.7, 7);      // headline bars
				const cols = 3, cw = (pw - 26) / cols;
				for (let c = 0; c < cols; c++) for (let y = -ph / 2 + 46; y < ph / 2 - 10; y += 5) {
					if (c === 1 && y > -ph / 2 + 60 && y < -ph / 2 + 130) continue;
					g.fillStyle = `rgba(55,48,36,${0.22 + r() * 0.2})`; g.fillRect(-pw / 2 + 10 + c * (cw + 3), y, cw * (0.7 + r() * 0.3), 2);
				}
				g.fillStyle = "rgba(60,54,44,0.55)"; g.fillRect(-pw / 2 + 13 + cw, -ph / 2 + 62, cw, 66); // photo
				for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(110,80,40,0.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse((r() - 0.5) * pw * 0.7, (r() - 0.5) * ph * 0.7, 14 + r() * 30, 10 + r() * 22, r() * 3, 0, 7); g.stroke(); }
				g.fillStyle = "rgba(205,190,150,0.6)"; g.fillRect(-pw / 2 - 8, -ph / 2 - 4, 34, 14); g.fillRect(pw / 2 - 26, -ph / 2 - 4, 34, 14); // tape
				g.restore();
			}
			g.fillStyle = "#0B0D10"; g.beginPath(); g.moveTo(X + C, h); g.lineTo(X + C - 60, h); g.lineTo(X + C, h - 80); g.fill(); // torn corner
			g.fillStyle = "rgba(10,12,16,0.25)"; g.fillRect(X, 0, C, h);      // behind dirty glass
			g.restore();
			shine(X);
			// 3: bare grimy glass with cobwebs (stage window)
			const Y = 3 * C; room(Y);
			for (let i = 0; i < 60; i++) { g.globalAlpha = 0.02 + r() * 0.04; g.fillStyle = r() < 0.6 ? "#4A4A40" : "#6B6A5C"; g.beginPath(); g.ellipse(Y + r() * C, r() * h, 40 + r() * 80, 20 + r() * 50, r() * 3, 0, 7); g.fill(); }
			g.globalAlpha = 0.35; g.strokeStyle = "#9A9890"; g.lineWidth = 1;
			for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(Y + 2, 2); g.lineTo(Y + 2 + Math.cos(k * 0.22) * 70, 2 + Math.sin(k * 0.22) * 70); g.stroke(); }
			for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(Y + 2, 2, k * 14, 0, Math.PI / 2); g.stroke(); }
			g.globalAlpha = 1; shine(Y);
		});
	}
	// sheet of plywood nailed over the door, spray-painted by hand
	_plyTex() {
		return this._canvasTex("plyKeepOut", 512, 1024, (g, w, h) => {
			let s = 3301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#B49A70"; g.fillRect(0, 0, w, h);
			for (let i = 0; i < 70; i++) { // wavy veneer figure
				const x0 = r() * w, amp = 6 + r() * 16, ph = r() * 6; g.strokeStyle = r() < 0.5 ? "rgba(120,92,58,0.22)" : "rgba(210,185,140,0.22)"; g.lineWidth = 1 + r() * 3;
				g.beginPath(); for (let y = 0; y <= h; y += 16) { const x = x0 + Math.sin(y * 0.012 + ph) * amp; if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
			}
			for (let i = 0; i < 26; i++) { g.globalAlpha = 0.18 + r() * 0.2; g.fillStyle = "#8E8A82"; g.beginPath(); g.ellipse(r() * w, r() * h * 0.6, 30 + r() * 120, 20 + r() * 80, 0, 0, 7); g.fill(); } // weathered grey
			g.globalAlpha = 1;
			for (let i = 0; i < 6; i++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(70,55,38,0)"); gr.addColorStop(1, "rgba(70,55,38,0.35)"); g.fillStyle = gr; g.fillRect(x, h * 0.3, 8 + r() * 30, h); }
			const e = 14; g.strokeStyle = "rgba(60,48,34,0.55)"; g.lineWidth = e; g.strokeRect(e / 2, e / 2, w - e, h - e);
			g.fillStyle = "#2A241C"; for (let y = 40; y < h; y += 150) for (const x of [16, w - 16, w / 2]) { if (x === w / 2 && y > 60 && y < h - 60) continue; g.beginPath(); g.arc(x + (r() - 0.5) * 4, y + r() * 10, 3, 0, 7); g.fill(); }
			// spray paint: soft overspray, a little uneven, drips
			const spray = (txt, y, size, maxW) => {
				g.font = `bold ${size}px Impact, "Arial Black", Arial, sans-serif`;
				const mw = Math.max(1, g.measureText(txt).width), sc = Math.min(1, maxW / mw), fs = Math.max(20, Math.round(size * sc));
				g.font = `bold ${fs}px Impact, "Arial Black", Arial, sans-serif`;
				g.textAlign = "center"; g.textBaseline = "middle";
				g.save(); g.translate(w / 2 + (r() - 0.5) * 10, y); g.rotate((r() - 0.5) * 0.06);
				g.shadowColor = "rgba(150,20,16,0.7)"; g.shadowBlur = 9; g.fillStyle = "#9E1A14"; g.fillText(txt, 0, 0);
				g.shadowBlur = 0; g.globalAlpha = 0.5; g.fillText(txt, 1.5, -1); g.globalAlpha = 1; g.restore();
				for (let i = 0; i < 6; i++) {
					const x = w / 2 + (r() - 0.5) * Math.min(maxW, mw * sc) * 0.9, y0 = y + fs * 0.35, len = 15 + r() * 70, gr = g.createLinearGradient(0, y0, 0, y0 + len);
					gr.addColorStop(0, "rgba(150,24,18,0.85)"); gr.addColorStop(1, "rgba(150,24,18,0)"); g.fillStyle = gr; g.fillRect(x, y0, 2 + r() * 2, len);
				}
			};
			spray("PRIVATE", 190, 130, w - 70);
			spray("PROPERTY", 330, 130, w - 60);
			g.save(); g.strokeStyle = "#9E1A14"; g.lineWidth = 16; g.lineCap = "round"; g.shadowColor = "rgba(150,20,16,0.6)"; g.shadowBlur = 8;
			g.beginPath(); g.moveTo(w / 2 - 70, 445); g.lineTo(w / 2 + 75, 440); g.stroke(); g.restore();
			spray("KEEP", 600, 200, w - 70);
			spray("OUT", 800, 220, w - 90);
			for (let i = 0; i < 300; i++) { g.globalAlpha = 0.25; g.fillStyle = "#9E1A14"; g.fillRect(60 + r() * (w - 120), 120 + r() * 780, 1.5, 1.5); }
			g.globalAlpha = 1;
		});
	}

	// ---------- village houses v2: each one a little different (roof, porch, windows, yard things, a sign or two) ----------
	_trespassTex() {
		return this._canvasTex("signTres", 256, 128, (g, w, h) => {
			let s = 7121; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#D9A92B"; g.fillRect(0, 0, w, h);
			g.strokeStyle = "#1A1712"; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14);
			g.fillStyle = "#1A1712"; g.textAlign = "center"; g.textBaseline = "middle";
			g.font = "bold 40px Arial, Helvetica, sans-serif"; g.fillText("NO", w / 2, 40);
			g.font = "bold 34px Arial, Helvetica, sans-serif"; const mw = Math.max(1, g.measureText("TRESPASSING").width);
			g.save(); g.translate(w / 2, 86); g.scale(Math.min(1, (w - 34) / mw), 1); g.fillText("TRESPASSING", 0, 0); g.restore();
			g.globalAlpha = 0.35; g.fillStyle = "#EDE3C4"; g.fillRect(0, 0, w, h); // sun-faded
			for (let i = 0; i < 40; i++) { g.globalAlpha = 0.2 + r() * 0.5; g.fillStyle = r() < 0.6 ? "#7A4426" : "#5A3420"; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 6, 1 + r() * 4, 0, 0, 7); g.fill(); }
			for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) {
				const gr = g.createLinearGradient(0, y, 0, y + 50); gr.addColorStop(0, "rgba(120,60,28,0.6)"); gr.addColorStop(1, "rgba(120,60,28,0)");
				g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - 2, y, 4, 50); g.fillStyle = "#2A221C"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
			}
			g.globalAlpha = 1;
		});
	}
	// height of the ground mesh itself (the terrain is drawn as 1.5 m triangles of _H), so things laid on it don't sink or float
	_Hmesh(x, z) {
		const x0 = -124, z0 = -104, st = 1.5, fi = (x - x0) / st, fj = (z - z0) / st, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
		const h = (a, b) => this._H(x0 + a * st, z0 + b * st);
		if (u + v <= 1) return h(i, j) + (h(i + 1, j) - h(i, j)) * u + (h(i, j + 1) - h(i, j)) * v;
		return h(i + 1, j + 1) + (h(i, j + 1) - h(i + 1, j + 1)) * (1 - u) + (h(i + 1, j) - h(i + 1, j + 1)) * (1 - v);
	}
	_layPath(K, pts, S) {
		const cl = (v) => Math.min(1, Math.max(0, v));
		// a path people actually walked: a soft trough trodden into the snow, never quite straight, never the same width,
		// snow kicked up into low berms either side, packed grey-white in the middle with dirt and gravel showing through in patches
		const line = [];
		for (let k = 0; k < pts.length - 1; k++) {
			const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az);
			for (let s = 0; s < L; s += 0.25) line.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L]);
		}
		line.push(pts[pts.length - 1]);
		for (let it = 0; it < 6; it++) for (let k = 1; k < line.length - 1; k++) line[k] = [(line[k - 1][0] + 2 * line[k][0] + line[k + 1][0]) / 4, (line[k - 1][1] + 2 * line[k][1] + line[k + 1][1]) / 4];
		// a gentle wander off the planned line (people cut corners, step round a lump), pinned at both ends
		const sd = S[0] * 0.37 + S[2] * 0.11, walk = [];
		line.forEach(([cx, cz], k) => {
			const [qx, qz] = line[Math.min(line.length - 1, k + 1)], [ox, oz] = line[Math.max(0, k - 1)], tl = Math.hypot(qx - ox, qz - oz) || 1;
			const pin = Math.min(1, k / 6, (line.length - 1 - k) / 6), w = (this._fbm(k * 0.045 + sd, 3.1) - 0.5) * 0.7 * pin;
			walk.push([cx - (qz - oz) / tl * w, cz + (qx - ox) / tl * w]);
		});
		line.splice(0, line.length, ...walk);
		const g = K.snow, rows = [], OFF = [-1.0, -0.78, -0.55, -0.3, -0.12, 0, 0.12, 0.3, 0.55, 0.78, 1.0];
		const SNOW = [0.93, 0.95, 0.99], PACK = [0.76, 0.77, 0.79], DIRT = [0.42, 0.37, 0.31];
		line.forEach(([cx, cz], k) => {
			const [qx, qz] = line[Math.min(line.length - 1, k + 1)], [ox, oz] = line[Math.max(0, k - 1)], tl = Math.hypot(qx - ox, qz - oz) || 1, nx = -(qz - oz) / tl, nz = (qx - ox) / tl;
			const wl = 0.34 + 0.16 * this._fbm(k * 0.11 + sd, 7.7), wr = 0.34 + 0.16 * this._fbm(k * 0.11 + sd, 19.3); // each side wanders on its own
			const fade = Math.min(1, k / 3, (line.length - 1 - k) / 3), row = [];
			for (const o of OFF) {
				const tread = o < 0 ? wl : wr, ao = Math.abs(o), off = o * (tread + 0.55);
				const px = cx + nx * off, pz = cz + nz * off, gnd = this._Hmesh(px, pz), d = Math.abs(off) / tread; // d < 1 inside the tread
				const berm = cl(1 - Math.abs(d - 1.35) / 0.5) * (0.07 + 0.08 * this._fbm(px * 2.3, pz * 2.3));
				const dip = d < 1 ? -0.015 * (1 - d * d) : 0;
				const y = ao > 0.99 ? gnd - 0.03 : gnd + 0.035 + (berm + dip) * fade;
				// colour: packed snow down the middle, dirt where boots wore through, clean snow up on the berms
				const n1 = this._fbm(px * 1.6 + 3, pz * 1.6), n2 = this._fbm(px * 7, pz * 7), wear = cl((n1 - 0.48) / 0.18) * cl(1.1 - d) * (0.55 + 0.45 * n2);
				const toSnow = cl((d - 0.75) / 0.5) * (1 - 0.3 * n2) + (1 - fade) * 0.6;
				let c = PACK.map((v, m) => v * (0.94 + 0.1 * n2) + (DIRT[m] - v) * wear);
				c = c.map((v, m) => v + (SNOW[m] - v) * cl(toSnow));
				row.push(this._kv(g, [px, y, pz], [px * 0.8, pz * 0.8], c));
			}
			rows.push(row);
		});
		for (let k = 0; k < rows.length - 1; k++) for (let m = 0; m < OFF.length - 1; m++) this._kf(g, [rows[k][m], rows[k][m + 1], rows[k + 1][m + 1], rows[k + 1][m]], [0, 1, 0]);
		// boot prints pressed into the packed middle: staggered left/right, some scuffed, some doubled up
		let rs = Math.floor(Math.abs(sd * 1e4)) % 2147483646 + 1; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
		for (let k = 2; k < line.length - 2; k++) {
			if (rnd() < 0.35) continue;
			const [cx, cz] = line[k], [qx, qz] = line[k + 1], [ox, oz] = line[k - 1], ang = Math.atan2(qx - ox, qz - oz) + (rnd() - 0.5) * 0.35, side = k % 2 ? 1 : -1;
			const ca = Math.cos(ang), sa = Math.sin(ang), x = cx + ca * 0.1 * side + (rnd() - 0.5) * 0.06, z = cz - sa * 0.1 * side, y = this._Hmesh(x, z) + 0.04;
			const Q = (u, v) => [x + u * ca + v * sa, y, z - u * sa + v * ca], sh = 0.75 + 0.2 * rnd(), col = [0.62 * sh, 0.64 * sh, 0.7 * sh];
			this._kQuad(g, [Q(-0.05, 0.13), Q(0.05, 0.13), Q(0.045, -0.12), Q(-0.045, -0.12)], [[0, 0], [1, 0], [1, 1], [0, 1]], col, [0, 1, 0]);
		}
		(this._pathPts = this._pathPts || []).push(...line);
		let maxGrade = 0;
		for (let k = 0; k < line.length - 4; k += 2) maxGrade = Math.max(maxGrade, Math.abs(this._H(...line[k + 4]) - this._H(...line[k])) / (Math.hypot(line[k + 4][0] - line[k][0], line[k + 4][1] - line[k][1]) || 1));
		return { from: S, to: pts[pts.length - 1], legs: pts.length - 1, maxGrade };
	}
	// footpath lanes for the hillside houses: planned before the ground is built, then cut/filled into the slope at an even, walkable grade
	_planLanes(village) {
		const lanes = [], rects = village.map(([, x, z, yaw]) => ({ x, z, s: Math.sin(yaw * Math.PI / 180), c: Math.cos(yaw * Math.PI / 180) }));
		village.forEach(([, x, z, yaw], idx) => {
			const a = yaw * Math.PI / 180, S = [x - 1.6 * Math.cos(a) + 6.8 * Math.sin(a), z + 1.6 * Math.sin(a) + 6.8 * Math.cos(a)];
			if (this._roadInfo(S[0], S[1])[0] < 5) return;
			const CS = 0.7, R = 22, x0 = S[0] - R, z0 = S[1] - R, NX = Math.ceil(2 * R / CS), NZ = NX, N = NX * NZ;
			const hh = new Float32Array(N), bad = new Uint8Array(N), goal = new Uint8Array(N);
			for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
				const k = j * NX + i, px = x0 + i * CS, pz = z0 + j * CS; hh[k] = this._H(px, pz);
				bad[k] = this._land(px, pz) < 0.7 || rects.some((r) => Math.abs((px - r.x) * r.c - (pz - r.z) * r.s) < 3 + 2.4 && Math.abs((px - r.x) * r.s + (pz - r.z) * r.c) < 3.5 + 2.4) ? 1 : 0;
				goal[k] = this._roadInfo(px, pz)[0] < 2.8 ? 1 : 0;
			}
			const start = Math.round((S[1] - z0) / CS) * NX + Math.round((S[0] - x0) / CS); bad[start] = 0;
			const dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), heap = [[0, start]]; dist[start] = 0;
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
					const len = CS * Math.hypot(di, dj), gr = Math.abs(hh[n2] - hh[k]) / len, c2 = dk + len * (1 + 40 * Math.max(0, gr - 0.1) ** 2);
					if (c2 < dist[n2]) { dist[n2] = c2; prev[n2] = k; push([c2, n2]); }
				}
			}
			if (end < 0) return;
			let pts = []; for (let k = end; k >= 0; k = prev[k]) pts.push([x0 + (k % NX) * CS, z0 + Math.floor(k / NX) * CS]);
			pts.reverse(); pts[0] = S.slice();
			for (let it = 0; it < 8; it++) for (let k = 1; k < pts.length - 1; k++) pts[k] = [(pts[k - 1][0] + 2 * pts[k][0] + pts[k + 1][0]) / 4, (pts[k - 1][1] + 2 * pts[k][1] + pts[k + 1][1]) / 4];
			const hS = this._H(S[0], S[1]) - 0.1, hE = this._H(...pts[pts.length - 1]);
			if (hS - hE < 1.2) return;
			let L = 0; const cum = [0]; for (let k = 1; k < pts.length; k++) { L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(L); }
			const P = pts.map(([px, pz], k) => [px, pz, hS + (hE - hS) * cum[k] / L]);
			const xs = P.map((q) => q[0]), zs = P.map((q) => q[1]);
			lanes.push({ idx, pts: P, bb: [Math.min(...xs) - 4, Math.max(...xs) + 4, Math.min(...zs) - 4, Math.max(...zs) + 4], grade: (hS - hE) / L });
		});
		return lanes;
	}
	_laneAt(ln, x, z) { // [distance to the lane centreline, lane height there]
		let best = 1e9, by = 0; const P = ln.pts;
		for (let k = 0; k < P.length - 1; k++) {
			const [ax, az, ay] = P[k], [bx, bz, bY] = P[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
			const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
			if (d < best) { best = d; by = ay + (bY - ay) * t; }
		}
		return [best, by];
	}
	// cobble beach: thousands of small rounded stones in the beach band, mixed colours (grey, blue-grey, ochre, rust,
	// mossy olive, cream), dark and wet low down, patchy snow on the upper beach. low-poly so it stays light.
	_buildCobbles(coast) {
		const g = { p: [], n: [], uv: [], c: [], i: [] };
		let sd = 7171; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const cl = (v) => Math.min(1, Math.max(0, v));
		const PAL = [[0.46, 0.46, 0.44], [0.36, 0.38, 0.41], [0.6, 0.5, 0.33], [0.55, 0.38, 0.27], [0.42, 0.45, 0.26], [0.7, 0.67, 0.6], [0.25, 0.25, 0.27], [0.5, 0.47, 0.42]];
		const W = [3, 3, 2, 1.2, 1.6, 0.8, 1.4, 2];
		const pick = () => { let s = 0, t = rnd() * W.reduce((a, b) => a + b, 0); for (let k = 0; k < W.length; k++) { s += W[k]; if (t <= s) return PAL[k]; } return PAL[0]; };
		// base shape: icosahedron, squashed + jittered per stone (20 faces)
		const q = (1 + Math.sqrt(5)) / 2;
		const V0 = [[-1, q, 0], [1, q, 0], [-1, -q, 0], [1, -q, 0], [0, -1, q], [0, 1, q], [0, -1, -q], [0, 1, -q], [q, 0, -1], [q, 0, 1], [-q, 0, -1], [-q, 0, 1]].map((v) => { const l = Math.hypot(...v); return v.map((c) => c / l); });
		const F0 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
		const blocked = (x, z) => (x > -107 && x < -60 && z > -40 && z < 25) || Math.hypot(x + 42, z - 6) < 7 || Math.hypot(x + 34, z - 8) < 7;
		let n = 0;
		for (let i = 0; i < coast.length && n < 2400; i++) {
			const c = coast[i]; if (blocked(c.x, c.z)) continue;
			const per = 4 + Math.floor(rnd() * 3);
			for (let j = 0; j < per; j++) {
				const along = (rnd() - 0.5) * 1.6, inland = -0.6 + rnd() * 6.5; // from just in the water up to the top of the beach
				const x = c.x - c.dx * inland - c.dz * along, z = c.z - c.dz * inland + c.dx * along, gy = this._H(x, z);
				if (gy > 1.9 || gy < -0.5 || blocked(x, z)) continue;
				const big = rnd() < 0.08, r = big ? 0.32 + rnd() * 0.3 : 0.07 + rnd() * rnd() * 0.22;
				const sq = 0.45 + rnd() * 0.3, yaw = rnd() * 6.283, cy = Math.cos(yaw), sy = Math.sin(yaw), sx = 1 + rnd() * 0.5;
				const base = pick(), wet = cl((0.55 - gy) / 0.7), tone = 0.85 + 0.3 * rnd();
				const o = g.p.length / 3;
				const P = V0.map((v) => {
					const k = 0.85 + 0.3 * rnd(), lx = v[0] * r * sx * k, ly = v[1] * r * sq * k, lz = v[2] * r * k;
					return [x + lx * cy + lz * sy, gy - r * sq * 0.35 + ly, z - lx * sy + lz * cy];
				});
				for (const Pp of P) {
					const up = (Pp[1] - (gy - r * sq * 0.35)) / (r * sq);
					let col = base.map((cc) => cc * tone * (1 - 0.45 * wet));
					if (base === PAL[4] || rnd() < 0.15) col = col.map((cc, m) => cc + ([0.3, 0.36, 0.16][m] - cc) * 0.35 * cl(up)); // moss on the tops
					const snow = gy > 0.9 && up > 0.55 && this._fbm(x * 0.5, z * 0.5) > 0.5 ? cl((gy - 0.9) / 0.6) : 0;
					col = col.map((cc, m) => cc + ([0.92, 0.94, 0.98][m] - cc) * snow);
					g.p.push(...Pp); g.uv.push(Pp[0] * 1.3, Pp[2] * 1.3);
					for (let m = 0; m < 3; m++) g.c.push(Math.round(255 * cl(col[m]))); g.c.push(255);
				}
				for (const [a, b, cc] of F0) g.i.push(o + a, o + b, o + cc);
				n++;
			}
		}
		if (!g.i.length) return 0;
		// per-stone smooth-ish normals come from _finishGroup; rock material gives the grain
		this._finishGroup(g, this._mats.t_rock || this._boatMat(), "cobbles");
		return n;
	}
	_clear() {
		clearTimeout(this._churchTimer); this._extraNotes = [];
		if (this._root) { this._root.destroy(); this._root = null; }
		this._secRoots = {};
		this._water = null; this._ferryEnt = null; this._flags = []; this._flick = [];
		for (const k of ["t_ground", "t_hull", "t_sea", "t_foam", "t_puff", "t_rock", "t_disc", "t_wood", "t_rubber", "t_rope", "t_fpClad", "t_fpConc", "t_fpDark", "t_fpSteel", "t_boat", "t_letters", "t_signKeepOut", "t_signNoLoitering", "t_doorSteel", "t_lifering", "t_woodPlain", "t_scraps", "t_noticeFerry", "t_flagCA", "t_flagNL", "t_snowLayer", "t_clap", "t_shingle", "t_window", "t_plySign", "t_signTres"]) if (this._mats[k]) { this._mats[k].destroy(); delete this._mats[k]; }
		for (const m of this._terrainMeshes || []) m.destroy?.();
		this._terrainMeshes = [];
	}

	_build() {
		this._clear();
		this._root = new pc.Entity("blockout");
		this.entity.addChild(this._root);
		this._applyDaylight();

		const P = { ink: "#14181D", blue: "#3B4F82", fog: "#9BA7B6", snow: "#C3CBD1", grass: "#5F5A48",
					red: "#A15D54", ochre: "#B89A55", white: "#E4E6E3", rock: "#4A4D4F",
					spruce: "#1F2B25", glow: "#D5C18D", road: "#6B6455" };

		// roads as [x, z, height]
		const shore = [[-80, -14, 1.4], [-50, -16, 1.4], [-10, -14, 1.6], [20, -16, 1.8], [45, -20, 2.2],
					   [62, -32, 3], [72, -46, 5], [76, -56, 6.5]];
		const branch = [[-50, -16, 1.4], [-56, -30, 2.6], [-54, -46, 4.5], [-42, -58, 6], [-24, -60, 7]];
		const lane = [[-6, -15, 1.9], [-7, -27, 2.7], [-9, -38, 4.1], [-12, -50, 6.6], [-9, -57, 8.4]]; // village lane up from the shore road between the houses
		this._roads = [shore, branch, lane];
		this._pads = [];

		// flat spots for buildings and ponds (heights taken from the terrain there)
		const village = [[P.red, -60, -58, 10], [P.red, -50, -65, -10], [P.ochre, -46, -41, -60], [P.ochre, -34, -50, -20],
						 [P.fog, -30, -41, 80], [P.white, -40, -24, 0], [P.red, -30, -26, 0], [P.grass, -21, -52.5, 0],
						 [P.fog, 2.5, -30, -80], [P.red, 3, -44, -75], [P.fog, -18, -32, 80], [P.white, 0, -57, -80]]; // + four along the lane
		this._pad(-82, -14, 5); // wharf head
		this._poleClear = village.map(([, x, z, yaw]) => [x, z, yaw]); this._poleXZ = []; this._propPts = []; this._pathPts = [];
		this._pad(-78, -32, 13); // fish plant
		this._pad(-66, -26, 3);
		// village ground: ease the steep bluff under the top two houses into a bench people could actually build on,
		// give hillside houses a level front yard, then keep every footprint level
		const bench = { x: -55, z: -61.5, r: 8, b: 7.5, y: Math.min(9.5, this._H(-55, -61.5) + 0.4) }, preY = village.map(([, x, z]) => this._H(x, z));
		this._lanes = []; this._pads.push(bench);
		const vy = village.map(([, x, z], i) => (Math.hypot(x - bench.x, z - bench.z) < bench.r + 2 ? this._H(x, z) : preY[i]));
		village.forEach(([, x, z, yaw], i) => {
			const a = yaw * Math.PI / 180, fx = x - 1.6 * Math.cos(a) + 6.2 * Math.sin(a), fz = z + 1.6 * Math.sin(a) + 6.2 * Math.cos(a);
			const clear = village.every(([, ox, oz]) => (ox === x && oz === z) || Math.hypot(ox - fx, oz - fz) > 7.5);
			if (clear && this._H(fx + 2 * Math.sin(a), fz + 2 * Math.cos(a)) < vy[i] - 1.2 && this._roadInfo(fx, fz)[0] > 7) this._pads.push({ x: fx, z: fz, r: 2.2, b: 4.5, y: vy[i] - 0.35 });
		});
		village.forEach(([, x, z], i) => this._pads.push({ x, z, r: 4.6, b: 3.5, y: vy[i] }));
		village.forEach(([, x, z, yaw], i) => { const a = yaw * Math.PI / 180; this._pads.push({ x, z, y: vy[i], r: 0.6, b: 1.6, q: [Math.cos(a), Math.sin(a), 3.2, 3.7] }); });
		this._lanes = this._planLanes(village);
		this._pad(3, -4.4, 7.5); this._pad(15, -26, 7); this._pad(36, -31, 10); // shop, hall, church + graves
		{ const cy = this._pads[this._pads.length - 1].y; this._pads.push({ x: 45.8, z: -33.1, y: cy, r: 0, b: 7, q: [1, 0, 7.8, 8.6] }); } // the graveyard sits on level ground; the hill only starts behind the fence
		this._pads.push({ x: -15.5, z: 5.0, r: 2.4, b: 2.5, y: 0.8 }); // level spot at the top of the beach where the old boat is hauled up
		for (const [px, pz, py, pr] of [[52, -9, 2.6, 3.0], [54.5, -5.5, 2.65, 3.0], [57, -1.5, 2.75, 3.4], [60, 4, 3.0, 4.8]]) this._pads.push({ x: px, z: pz, r: pr, b: 6.5, y: py }); // rocky point out into the sea for the lighthouse, sloping gently into the water
		this._pad(79.5, -60.5, 9.5); this._pads[this._pads.length - 1].y = 7; // the house, level with the road end
		{ const y = (this._H(19, -6, true) + this._H(39, -6, true) + this._H(29, -2, true) + this._H(29, -10, true)) / 4; this._school = { x: 29, z: -6, y }; this._pads.push({ x: 29, z: -6, r: 1, b: 5, y, q: [1, 0, 12.5, 5.8] }); } // the old school + its gravel yard
		// frozen ponds sit in real hollows on the flattest bits of the barrens: the ice level is just below the lowest ground around it, so it never sticks out
		this._ponds = [[29, -65, 8, 3], [56, -61, 5, 2.5]].map(([x, z, rx, rz]) => { let lo = 1e9; for (let a = 0; a < 32; a++) for (const e of [1, 2.5]) lo = Math.min(lo, this._H(x + (rx + e) * Math.cos(a * 0.196), z + (rz + e) * Math.sin(a * 0.196))); return { x, z, rx, rz, r: rx + 0.6, y: lo - 0.3 }; });
		for (const p of this._ponds) this._pads.push({ x: p.x, z: p.z, r: 0.9, b: 6, y: p.y, q: [1, 0, p.rx - 0.6, p.rz - 0.3] });

		// sea + terrain
		this._buildTerrain(P);
		this._P = P; this._village = village;
		// sea + terrain. the sea waits for the harbour (its rocks steer round the stages), or 2.5 s, whichever comes first
		const token = (this._buildToken = (this._buildToken || 0) + 1);
		this._waterDone = false; this._built = new Set(); this._depGrace = false;
		clearTimeout(this._waterTimer); this._waterTimer = setTimeout(() => this._ensureWater(token), 2500);
		clearTimeout(this._graceTimer); this._graceTimer = setTimeout(() => { if (token === this._buildToken) { this._depGrace = true; this._runSections(); } }, 3000);
		for (const p of this._ponds) this._shape("cylinder", P.fog, p.x, p.y + 0.03, p.z, p.rx * 2, 0.05, p.rz * 2); // frozen ponds
		this._runSections();
	}
	// ---------- sections: harbour / village / landmarks / home live in their own plugins and plug in here ----------
	_initSections() {
		const R = (globalThis.__resettling = globalThis.__resettling || { pending: [] });
		R.cls = ResettlingBlockout; R.core = this; this._sections = new Map(); this._secRoots = {};
		R.add = (reg) => {
			try { reg.attach(ResettlingBlockout); } catch (err) { this.warn?.("attach " + reg.name + ": " + err); return; }
			const old = this._sections.get(reg.name); if (old && old !== reg) R.remove(old);
			this._sections.set(reg.name, reg); if (this._built) this._runSections();
		};
		R.remove = (reg) => {
			if (this._sections.get(reg.name) !== reg) return;
			this._sections.delete(reg.name); this._secRoots[reg.name]?.destroy(); delete this._secRoots[reg.name]; this._built?.delete(reg.name);
		};
		for (const reg of R.pending.splice(0)) R.add(reg);
	}
	_runSections() {
		if (!this._root || !this._built) return;
		for (let more = true; more; ) {
			more = false;
			for (const [n, reg] of this._sections) {
				if (this._built.has(n) || !reg.deps.every((d) => this._built.has(d) || (this._depGrace && !this._sections.has(d)))) continue;
				this._built.add(n); more = true;
				const prev = this._root, sub = new pc.Entity("sec_" + n); prev.addChild(sub); this._secRoots[n] = sub; this._root = sub;
				try { this[reg.build](); } catch (err) { this.warn?.(n + ": " + err); } finally { this._root = prev; }
			}
		}
		if (this._built.has("harbour")) this._ensureWater(this._buildToken);
	}
	_ensureWater(tk) {
		if (tk !== this._buildToken || this._waterDone || !this._root) return;
		this._waterDone = true;
		setTimeout(() => { if (tk !== this._buildToken || !this._root) return; try { this._buildWater(); } catch (err) { this._water = null; this.warn?.("water skipped: " + err); } }, 50);
	}
}
