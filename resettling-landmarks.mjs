// "Resettling" — landmarks: the shop, the saltbox, church dressing + cemetery, the lighthouse, the trees.
// Needs the core plugin (resettling-core.mjs, scriptName resettlingBlockout) in the same space: this file plugs its
// build code into the core when both are loaded, in any order, and the core builds it once its dependencies are up.
let ResettlingBlockout = null; // the core class, handed over when this section attaches
class Parts {
	_buildCemetery() {
		const K = this._newKit(), g = K.paint, path = K.rope, rnd = K.rnd;
		const rand = (a, b) => a + (b - a) * rnd();
		const H = (x, z) => this._Hmesh(x, z);
		const N = [0, 1, 0], { add, sub, mul, norm, cross } = ResettlingBlockout.KV;
		const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
		const timber = [0.88, 0.88, 0.84], stone = [0.49, 0.48, 0.43], iron = [0.17, 0.15, 0.13], rust = [0.31, 0.20, 0.13];
		const S = K.snow, snowCol = (P) => { const k = .9 + .1 * this._fbm(P[0] * 1.3 + 7, P[2] * 1.3); return [.93 * k, .96 * k, k]; };
		// weathered fence wood: silvered grey-brown, last flakes of white paint, rust bleeding down from the nails, damp dark foot
		const wf = (P, paint = .3) => {
			const n = this._fbm(P[0] * 6.1 + P[2] * 5.3, P[1] * 9), m = this._fbm(P[0] * 23 + 3, P[1] * 31 + P[2] * 17), y = P[1] - H(P[0], P[2]);
			let c = mix([.34, .31, .27], [.52, .48, .42], n);
			if (m > 1 - paint) c = mix(c, [.78, .77, .72], Math.min(1, (m - (1 - paint)) * 6));
			for (const ry of [.25, .6]) { const dd = ry - y; if (dd > 0 && dd < .3) c = mix(c, [.45, .22, .11], (1 - dd / .3) * .6 * (.5 + .5 * m)); }
			if (y < .2) c = mul(c, .72 + y * 1.4);
			return c;
		};
		const beam = (a, b, w, h, c, up = N) => this._kBeam(g, a, b, w, h, c, up);
		const p = (x, z, lift = 0) => [x, H(x, z) + lift, z];
		const quad = (grp, a, b, c, d, col, n = N) => this._kQuad(grp, [a, b, c, d], [[0, 0], [1, 0], [1, 1], [0, 1]], col, n);
		// The entrance is on the shore-road side. A clear curved aisle divides the two burial sections.
		const aisle = [[43.15, -25.85], [43.35, -28.6], [43.9, -31.2], [44.5, -34], [44.35, -37.1], [44.7, -39.85]];
		const trace = (nodes, width) => {
			let prev = null;
			for (let s = 0; s < nodes.length - 1; s++) {
				const [ax, az] = nodes[s], [bx, bz] = nodes[s + 1], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.23);
				const dx = (bx - ax) / l, dz = (bz - az) / l;
				for (let j = 0; j <= n; j++) {
					const t = j / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
					const row = [-1, -0.57, 0, 0.57, 1].map((f, i) => {
						const d = f * (width * (0.93 + 0.12 * this._fbm(x * 2, z * 2))), px = x + dz * d, pz = z - dx * d;
						const n = this._fbm(px * 8, pz * 8), fr = i === 0 || i === 4 ? 0.94 : 0.18 + 0.27 * n;
						const col = mix([0.46 + n * 0.11, 0.43 + n * 0.1, 0.37 + n * 0.1], [0.93, 0.94, 0.96], fr);
						return this._kv(path, p(px, pz, 0.029), [px, pz], col);
					});
					if (prev && j > 0) for (let i = 0; i < 4; i++) this._kf(path, [prev[i], prev[i + 1], row[i + 1], row[i]], N);
					prev = row;
				}
			}
		};
		trace(aisle, 0.84);
		trace([[39.25, -33.56], [41.9, -33.72], [44.4, -33.98], [48.4, -34.18], [51.45, -34.49]], 0.49);
		trace([[43.15, -25.92], [43.05, -24.98], [42.67, -23.72]], 0.63);
		// Weathered white pickets follow the sloped perimeter; a low stone footing varies in height.
		const rail = (A, B, pickets = true) => {
			const dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), steps = Math.ceil(len / 1.78);
			const at = (t, y = 0) => p(A[0] + t * dx, A[1] + t * dz, y);
			for (let j = 0; j < steps; j++) {
				const a = j / steps, b = (j + 1) / steps;
				for (const h of [0.25, 0.60]) beam(at(a, h), at(b, h), 0.068, 0.09, (P) => wf(P));
				for (let k = 0; k < 5; k++) {
					const u = a + (b - a) * (k + 0.46) / 5, h = rand(0.71, 0.83), at0 = at(u, 0.07), at1 = at(u, h), tip = add(at1, [rand(-0.027, 0.027), 0.046, 0]);
					if (!pickets || rnd() < 0.041) continue;
					beam(at0, at1, 0.069, 0.063, (P) => wf(P), [dx / len, 0, dz / len]);
					const pp = [dx / len * 0.032, 0, dz / len * 0.032], nn = [dz / len, 0, -dx / len];
					for (const side of [-1, 1]) {
						const bump = mul(nn, 0.035 * side), v = [add(sub(at1, pp), bump), add(add(at1, pp), bump), add(tip, bump)];
						this._kf(g, v.map(P => this._kv(g, P, [0, 0], wf(P))), mul(nn, side));
					}
				}
				beam(at(a, -0.06), at(a, 0.92), 0.14, 0.14, (P) => mul(wf(P, .2), .9));
			}
		};
		const left = [42.09, -25.63], right = [44.29, -25.85];
		const fence = [right, [47.0, -26.2], [52.9, -30.15], [52.4, -41.0], [39.3, -40.4], [38.75, -34.9], [38.68, -25.28], left];
		for (let i = 1; i < fence.length; i++) rail(fence[i - 1], fence[i]);
		// Plain wooden picket gate, both leaves left standing open (nobody to close them now).
		for (const [i, Q] of [left, right].entries()) {
			const [x, z] = Q, o = p(x, z), B = (u, v, t) => add(o, [u, v, t]);
			beam(B(0, -.06, 0), B(0, 1.25, 0), 0.15, 0.15, (P) => mul(wf(P, .2), .9));
			beam(B(0, 1.25, 0), B(0, 1.33, 0), 0.21, 0.21, (P) => mul(wf(P, .2), .8));
			const dir = i ? -.22 : .25;
			for (const h of [.22, .62]) beam(B(0, h, 0), B(dir, h, -1.04), .07, .09, (P) => wf(P));
			beam(B(0, .2, 0), B(dir, .64, -1.04), .06, .08, (P) => wf(P));
			for (let j = 1; j <= 6; j++) { const u = (j - .4) / 6; beam(B(dir * u, .08, -1.04 * u), B(dir * u, .8 + rand(-.03, .03), -1.04 * u), .065, .06, (P) => wf(P)); }
			for (const h of [.25, .6]) beam(B(-.02, h - .04, -.01), B(-.02, h + .04, -.01), .1, .03, [.4, .2, .1]); // rusted strap hinges
			this._kSnow(S, B(-.1, 1.33, -.1), [.2, 0, 0], [0, 0, .2], [0, 1, 0], 2, 2, (s, t) => .05 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t));
		}
		// Stone profiles and carved faces. Each grave has its own age, lean, colour, and orientation.
		const slab = (P, pts, depth, col, F) => {
			const faces = [-depth / 2, depth / 2].map(z => pts.map(([x, y]) => P(x, y, z)));
			for (let s = 0; s < 2; s++) {
				const v = faces[s].map(A => this._kv(g, A, [0,0], col));
				for (let j = 1; j < v.length - 1; j++) this._kf(g, [v[0],v[j],v[j+1]], mul(F.Z, s ? 1 : -1));
			}
			for (let j = 0; j < pts.length; j++) {
				const k = (j + 1) % pts.length, a = faces[0][j], b = faces[0][k];
				quad(g, a,b,faces[1][k],faces[1][j], mix(col, stone, rand(.10,.31)), norm(cross(sub(b,a), F.Z)));
			}
		};
		const grave = (x, z, type, age, yaw = 0) => {
			const fr = this._kFrame(x, z, yaw), y0 = H(x, z), lean = rand(-.10,.10)*age, pitch=rand(-.13,.12)*age;
			const P=(u,v,w=0)=>fr.p(u+v*lean,y0+v,w+v*pitch);
			const tall = type === 'obelisk', crossStone = type === 'cross', broken = type === 'broken', newer = type === 'granite';
			const w = rand(.45,.67)*(type === 'double' ? 1.70 : 1), h = tall ? rand(1.46,1.94) : crossStone ? rand(.93,1.43) : broken ? rand(.31,.57) : rand(.64,1.16);
			const d = newer ? .206 : rand(.114,.18), half = w/2;
			const wood = crossStone && rnd() < .7; // most crosses are painted wood, a few are marble
			const kind = rnd();
			const col = wood ? mix([.5,.46,.4],[.31,.29,.26], rand(0,.8)*age) // wooden cross, paint long gone
				: newer ? mix([.7,.7,.68],[.56,.56,.55], rnd()) // newer grey marble
				: kind < .35 ? mix([.34,.36,.38],[.23,.24,.26], rnd()) // dark slate
				: mix([.68,.67,.62],[.42,.41,.36], rand(.2,.9)*age); // old marble, greyed with lichen
			const base = newer || tall || crossStone ? .15 : .03;
			if (base > .1) this._kLBox(g, fr, 0, y0 + base / 2 - .018, .01, w+.21, base+.055, tall ? .46 : .32, mix(col, stone, .34));
			if (crossStone) {
				beam(P(0,base,0),P(0,h,0),w*.27,w*.28,col);
				beam(P(-half,h*.71,0),P(half,h*.71,0),w*.21,w*.23,col);
				beam(P(-half*.75,h*.76,.013),P(half*.61,h*.76,.013),.019,.023,mix(col,[.87,.87,.85],.43));
				return;
			}
			let points;
			if (tall) points=[[-half,base],[half,base],[half*.52,h-.22],[half*.37,h-.107],[0,h],[-half*.38,h-.11],[-half*.52,h-.22]];
			else if (broken) points=[[-half,base-.12],[half,base-.12],[half,h*.56],[half*.32,h*.81],[.015,h*.74],[-half*.23,h],[-half*.69,h*.89],[-half,h*.72]];
			else if (newer || type === 'double') points=[[-half,base],[half,base],[half,h-.105],[half*.75,h],[0,h+.024],[-half*.72,h],[-half,h-.105]];
			else points=[[-half,base-.12],[half,base-.12],[half,h*.67],[half*.81,h*.84],[half*.45,h*.95],[0,h],[-half*.45,h*.95],[-half*.83,h*.84],[-half,h*.67]];
			slab(P,points,d,col,fr);
			for(let j=0;j<(broken?2:5);j++) {
				const yy=base+(h-base)*(.26+j*.092), ww = w * rand(.26,.57)*(tall?.76:1), xx = rand(-.043,.043);
				const c=mix(col,newer?[.73,.71,.68]:[.30,.30,.27],newer?.58:rand(.23,.57));
				for(let k=0;k<7;k++) {
					const a=xx-ww/2+k*ww/7, b=a+ww/7*rand(.26,.76);
					quad(g,P(a,yy,d/2+.0028),P(b,yy,d/2+.0028),P(b,yy+.013,d/2+.0028),P(a,yy+.013,d/2+.0028),c,fr.Z);
				}
			}
			for(let j=0;j<Math.floor(age*22);j++) {
				const v=rand(base+.025,h*(j%4===0?.65:.40)), u=rand(-half*.83,half*.83)*(tall?(1-.60*v/h):1);
				const r=rand(.012,.057)*age, ratio=rand(.43,1.1), face=j%4===0?-1:1, zf=face*(d/2+.0033);
				const c=mix(col,j%5===0?[.53,.37,.21]:j%3===0?[.50,.52,.32]:[.27,.34,.23],rand(.34,.81)*age);
				const mid=this._kv(g,P(u,v,zf),[0,0],c), ids=[];
				for(let k=0;k<6;k++){ const a=k*Math.PI/3, rr=r*rand(.52,1.18); ids.push(this._kv(g,P(u+rr*Math.cos(a),v+rr*ratio*Math.sin(a),zf),[0,0],c)); }
				for(let k=0;k<ids.length;k++) this._kf(g,[mid,ids[k],ids[(k+1)%ids.length]],mul(fr.Z,face));
			}
		};
		const plots = [
			// Older church-side ground: small mixed rows, gaps, and visibly tilted stones.
			[39.75,-28.8,'arch',.85,-7],[41.35,-29.27,'cross',.89,8],[42.15,-31.56,'broken',1,-12],
			[39.95,-31.5,'arch',1,5],[41.17,-32.0,'arch',.87,-6],[39.9,-35.73,'obelisk',.87,2],
			[41.85,-36.0,'arch',.93,-12],[42.96,-36.42,'broken',1,13],[39.96,-38.19,'cross',.9,-4],
			[41.55,-38.87,'arch',.86,6],[42.73,-39.01,'arch',1,-10],
			// Newer family plots across the aisle: granite and marble mixed with a handful of older burials.
			[45.94,-28.7,'double',.31,3],[47.89,-29.76,'granite',.21,-4],[46.2,-31.33,'cross',.73,8],
			[48.24,-32.31,'arch',.71,0],[50.15,-32.31,'cross',.74,-8],[51.67,-32.86,'arch',.72,11],
			[46.48,-36.48,'double',.32,-3],[48.38,-36.22,'arch',.77,1],[50.38,-36.13,'arch',.84,6],
			[51.52,-36.43,'broken',1,-15],[46.5,-39.06,'granite',.27,4],[48.69,-39.42,'cross',.76,-4],
			[50.45,-39.14,'arch',.69,2],[51.55,-39.87,'arch',.8,9]
		];
		for (const args of plots) grave(...args);
		// Low granite kerbs mark family plots. One older enclosure retains its rusted iron rail.
		const enclosure = (x0,z0,x1,z1,metal=false) => {
			const poly=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
			for(let i=0;i<4;i++) {
				const [a,b]=poly[i], [c,d]=poly[(i+1)%4], l=Math.hypot(c-a,d-b), n=Math.ceil(l/.31);
				const at=(t,h)=>p(a+t*(c-a),b+t*(d-b),h);
				for(let k=0;k<n;k++) {
					const t=k/n, tt=(k+1)/n;
					beam(at(t+.009,.057),at(tt-.009,.057),.12,.145,mix(stone,[.69,.67,.63],rand(.2,.64)));
					if(metal){beam(at(t,.06),at(t,.62+rand(-.03,.03)),.05,.045,(P)=>wf(P));}
				}
				if(metal) for(const h of [.2,.48])beam(at(0,h),at(1,h),.05,.07,(P)=>wf(P));
			}
		};
		enclosure(45.08,-26.94,46.91,-29.13);
		enclosure(45.61,-34.89,47.47,-36.91);
		enclosure(49.53,-34.99,51.00,-36.58,true);
		enclosure(39.12,-34.73,40.72,-36.13,true);
		// winter: a mound of snow over each grave, drifts along the fence foot, patchy snow on whatever faces up
		const mound = (x, z, yaw, lw, ll, ht, off) => {
			const fr = this._kFrame(x, z, yaw), nu = 6, nv = Math.max(4, Math.ceil(ll / .35)), ids = [];
			for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
				const u = i / nu * 2 - 1, v = j / nv, Q = fr.p(u * lw / 2, 0, off + v * ll);
				const bump = ht * Math.max(0, 1 - u * u) * Math.pow(Math.sin(Math.PI * v), .6) * (.8 + .4 * this._fbm(Q[0] * 3, Q[2] * 3));
				const P = [Q[0], H(Q[0], Q[2]) + bump - .02, Q[2]]; ids.push(this._kv(S, P, [P[0] * .8, P[2] * .8], snowCol(P)));
			}
			const id = (i, j) => ids[i * (nv + 1) + j];
			for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this._kf(S, [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)], [0, 1, 0]);
		};
		for (const [x, z, type, , yaw] of plots) mound(x, z, yaw, type === 'double' ? 1.9 : 1.1, 1.7, .22, -.2);
		for (let i = 1; i < fence.length; i++) { const [ax, az] = fence[i - 1], [bx, bz] = fence[i]; mound(ax, az, Math.atan2(bx - ax, bz - az) * 180 / Math.PI, .9, Math.hypot(bx - ax, bz - az), .2, 0); }
		this._finishGroup(g, this._boatMat(), "cemeteryStonesAndEnclosures");
		this._finishGroup(S, this._kitMats().snow, "cemeterySnow");
		this._finishGroup(path, this._boatMat(), "cemeteryFootpaths");
	}

	// harbour light on its own rocky point: square tapered wooden tower (~15 m to the rod), white clapboard,
	// red corner boards, red lantern, iron-railed gallery. dark: nobody keeps the light now.
	// a small fog-alarm shed beside it and a trodden path back to the shore road. door faces the path.
	_buildLighthouse(x, z, yaw = 0) {
		const K = this._newKit(), rnd = K.rnd, { add, mul, sub, norm, cross } = ResettlingBlockout.KV;
		const fr = this._kFrame(x, z, yaw), L = (a, b, c) => fr.p(a, b, c);
		const RED = [0.66, 0.15, 0.12], TRIM = [0.68, 0.16, 0.13], IRON = [0.12, 0.12, 0.12], CONC = [0.56, 0.56, 0.54];
		let gmin = 1e9; for (const a of [-2.2, 0, 2.2]) for (const c of [-2.2, 0, 2.2]) { const P = L(a, 0, c); gmin = Math.min(gmin, this._H(P[0], P[2])); }
		const F = this._H(x, z) + 0.45, TH = 10.4, T = F + TH, B0 = 1.95, B1 = 1.2;
		const half = (y) => B0 + (B1 - B0) * (y - F) / TH;
		const white = (P) => { const k = 0.86 + 0.14 * Math.min(1, Math.max(0, (P[1] - F) / 3)), n = 0.96 + 0.05 * this._fbm(P[0] * 3, P[1] * 3); return [0.95 * k * n, 0.95 * k * n, 0.92 * k * n]; };
		// concrete footing poured on the rock
		this._kLBox(K.paint, fr, 0, (gmin - 0.8 + F) / 2, 0, 2 * B0 + 0.7, F - gmin + 0.8, 2 * B0 + 0.7, (P) => { const k = 0.85 + 0.2 * this._fbm(P[0] * 2, P[2] * 2); return CONC.map((c) => c * k); });
		// tapered clapboard walls
		const uo = rnd() * 3, vo = rnd();
		for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
			const P = (s, y) => { const h = half(y); return nz ? L(s * h * nz, y, h * nz) : L(h * nx, y, -s * h * nx); };
			const uv = (s, y) => [s * half(y) + uo, (T - y) / 2 + vo];
			this._kQuad(K.clap, [P(-1, T), P(1, T), P(1, F), P(-1, F)], [uv(-1, T), uv(1, T), uv(1, F), uv(-1, F)], white, fr.d(nx, 0.07, nz));
		}
		// red corner boards + belt boards
		for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kBeam(K.paint, L(a * (B0 + 0.03), F - 0.05, c * (B0 + 0.03)), L(a * (B1 + 0.03), T + 0.02, c * (B1 + 0.03)), 0.2, 0.2, TRIM);
		for (const y of [F + 0.12, T - 0.18]) { const h = half(y) + 0.04; this._kLBox(K.paint, fr, 0, y, 0, 2 * h, 0.26, 2 * h, TRIM); }
		// red door on the path side (-Z), padlocked, white surround
		const doorFace = (y) => -(half(y) + 0.05);
		this._kLBox(K.paint, fr, 0, F + 1.05, doorFace(F + 1.05), 0.95, 2.05, 0.07, RED);
		for (const s of [-1, 1]) this._kLBox(K.paint, fr, s * 0.56, F + 1.1, doorFace(F + 1.1) - 0.02, 0.12, 2.2, 0.06, [0.93, 0.93, 0.9]);
		this._kLBox(K.paint, fr, 0, F + 2.25, doorFace(F + 2.25) - 0.02, 1.25, 0.14, 0.08, [0.93, 0.93, 0.9]);
		this._kLBox(K.paint, fr, 0.32, F + 1.05, doorFace(F + 1.05) - 0.06, 0.16, 0.05, 0.03, IRON);
		this._kLBox(K.paint, fr, 0.32, F + 0.96, doorFace(F + 1.0) - 0.09, 0.07, 0.09, 0.04, [0.3, 0.27, 0.22]);
		this._kLBox(K.paint, fr, 0, F - 0.2, -(B0 + 0.6), 1.4, 0.4, 0.7, CONC); // step
		// small dark windows climbing the tower, on alternating faces
		for (const [nx, nz, yw] of [[0, 1, F + 3.0], [1, 0, F + 5.2], [0, -1, F + 7.0], [-1, 0, F + 8.4]]) {
			const h = half(yw + 0.35) + 0.03, w = 0.55, wh = 0.75;
			const Q = (u, y, off = 0) => (nz ? L(u * nz, y, (h + off) * nz) : L((h + off) * nx, y, -u * nx));
			this._kQuad(K.win, [Q(-w / 2, yw + wh), Q(w / 2, yw + wh), Q(w / 2, yw), Q(-w / 2, yw)], [[0.756, 0], [0.994, 0], [0.994, 1], [0.756, 1]], [0.95, 0.95, 0.95], fr.d(nx, 0, nz));
			const A = nz ? fr.d(nz, 0, 0) : fr.d(0, 0, -nx), N = fr.d(nx, 0, nz), bx = (u, y, lu, ly, off, dep) => this._kBox(K.paint, Q(u, y, off), A, [0, 1, 0], N, lu / 2, ly / 2, dep / 2, TRIM);
			for (const s of [-1, 1]) bx(s * (w / 2 + 0.05), yw + wh / 2, 0.1, wh + 0.1, 0.02, 0.06);
			bx(0, yw + wh + 0.06, w + 0.2, 0.12, 0.02, 0.06); bx(0, yw - 0.04, w + 0.24, 0.06, 0.04, 0.12);
		}
		// gallery deck on red timber brackets, snow on it
		const DK = 1.75, DY = T + 0.1;
		this._kLBox(K.paint, fr, 0, DY, 0, 2 * DK, 0.22, 2 * DK, [0.4, 0.38, 0.37]);
		for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kBeam(K.paint, L(a * B1 * 0.95, T - 1.2, c * B1 * 0.95), L(a * (DK - 0.1), DY - 0.09, c * (DK - 0.1)), 0.13, 0.13, TRIM);
		this._kSnow(K.snow, L(-DK, DY + 0.11, -DK), fr.d(2 * DK, 0, 0), fr.d(0, 0, 2 * DK), [0, 1, 0], 8, 8, (s, t, Bp) => {
			const edge = Math.min(s, t, 1 - s, 1 - t), inside = Math.abs(s - 0.5) < 0.3 && Math.abs(t - 0.5) < 0.3;
			return inside ? 0 : 0.04 + 0.09 * Math.min(1, edge * 6) * this._fbm(Bp[0] * 3, Bp[2] * 3);
		});
		const RH = 1.05, step = 0.6;
		for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
			const S = (u) => (az ? L(u, 0, az * (DK - 0.05)) : L(ax * (DK - 0.05), 0, u)), y0 = DY + 0.11;
			for (let u = -DK + 0.05; u <= DK - 0.04; u += step) { const P = S(u); this._kBeam(K.paint, [P[0], y0, P[2]], [P[0], y0 + RH, P[2]], 0.05, 0.05, IRON, fr.d(1, 0, 0)); }
			for (const yy of [y0 + RH, y0 + RH * 0.5]) { const P0 = S(-DK + 0.05), P1 = S(DK - 0.05); this._kBeam(K.paint, [P0[0], yy, P0[2]], [P1[0], yy, P1[2]], 0.05, 0.05, IRON); }
		}
		// red octagonal lantern: solid base, black glazing between mullions, red cone roof, ventilator ball, rod
		const R = 0.95, NS = 8, L0 = DY + 0.11, L1 = L0 + 0.8, L2 = L1 + 1.3, ang = (k) => (k + 0.5) * 2 * Math.PI / NS;
		const ring = (r, y, k) => L(Math.cos(ang(k)) * r, y, Math.sin(ang(k)) * r);
		for (let k = 0; k < NS; k++) {
			const mid = (ang(k) + ang(k + 1)) / 2, N = fr.d(Math.cos(mid), 0, Math.sin(mid));
			this._kQuad(K.paint, [ring(R, L1, k), ring(R, L1, k + 1), ring(R, L0, k + 1), ring(R, L0, k)], [[0, 0], [1, 0], [1, 1], [0, 1]], RED, N);
			this._kQuad(K.win, [ring(R, L2, k), ring(R, L2, k + 1), ring(R, L1, k + 1), ring(R, L1, k)], [[0.756, 0], [0.994, 0], [0.994, 1], [0.756, 1]], [0.95, 0.95, 0.95], N);
			this._kBeam(K.paint, ring(R + 0.02, L1, k), ring(R + 0.02, L2, k), 0.07, 0.07, RED);
		}
		for (const yy of [L1, L2]) for (let k = 0; k < NS; k++) this._kBeam(K.paint, ring(R + 0.03, yy, k), ring(R + 0.03, yy, k + 1), 0.08, 0.08, RED);
		const RR = 1.2, apex = L(0, L2 + 0.95, 0);
		for (let k = 0; k < NS; k++) {
			const a = ring(RR, L2 + 0.05, k), b = ring(RR, L2 + 0.05, k + 1), N = norm(cross(sub(b, a), sub(apex, a)));
			this._kQuad(K.paint, [a, b, apex], [[0, 0], [1, 0], [0.5, 1]], (P) => { const s = 0.88 + 0.12 * this._fbm(P[0] * 5, P[2] * 5); return RED.map((c) => c * s); }, N[1] < 0 ? mul(N, -1) : N);
			this._kQuad(K.paint, [ring(RR, L2 + 0.05, k), ring(RR, L2 + 0.05, k + 1), ring(R, L2, k + 1), ring(R, L2, k)], [[0, 0], [1, 0], [1, 1], [0, 1]], mul(RED, 0.7), [0, -1, 0]);
			const m0 = ring(RR * 0.55, L2 + 0.05 + 0.95 * 0.45, k), m1 = ring(RR * 0.55, L2 + 0.05 + 0.95 * 0.45, k + 1); // a crust of snow on the lower cone
			this._kQuad(K.snow, [add(m0, [0, 0.03, 0]), add(m1, [0, 0.03, 0]), add(b, [0, 0.03, 0]), add(a, [0, 0.03, 0])], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.9, 0.93, 0.97], N[1] < 0 ? mul(N, -1) : N);
		}
		this._kLBox(K.paint, fr, 0, L2 + 1.05, 0, 0.24, 0.24, 0.24, IRON, "y");
		this._kLBox(K.paint, fr, 0, L2 + 1.17, 0, 0.32, 0.05, 0.32, IRON);
		this._kBeam(K.paint, L(0, L2 + 1.15, 0), L(0, L2 + 1.95, 0), 0.025, 0.025, IRON, fr.d(1, 0, 0));
		// fog-alarm shed beside the tower: white clapboard, red roof, shut
		{
			const sx = 3.3, sz = -0.4, sw = 1.6, sd = 1.9, sfr = this._kFrame(...L(sx, 0, sz).filter((_, i) => i !== 1), yaw), SL = (a, b, c) => sfr.p(a, b, c);
			let smin = 1e9; for (const a of [-sw, sw]) for (const c of [-sd, sd]) { const P = SL(a, 0, c); smin = Math.min(smin, this._H(P[0], P[2])); }
			const SF = Math.max(smin, this._H(...SL(0, 0, 0).filter((_, i) => i !== 1))) + 0.25, SE = SF + 2.4, SR = SE + 1.1;
			this._kLBox(K.paint, sfr, 0, (smin - 0.5 + SF) / 2, 0, 2 * sw, SF - smin + 0.5, 2 * sd, CONC);
			for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
				const al = nz ? sw : sd, Pp = (s, y) => (nz ? SL(s * nz, y, sd * nz) : SL(sw * nx, y, -s * nx)), uv = (s, y) => [s + uo, (SR - y) / 2 + vo];
				this._kQuad(K.clap, [Pp(-al, SE), Pp(al, SE), Pp(al, SF - 0.1), Pp(-al, SF - 0.1)], [uv(-al, SE), uv(al, SE), uv(al, SF - 0.1), uv(-al, SF - 0.1)], white, sfr.d(nx, 0, nz));
				if (nz) this._kQuad(K.clap, [Pp(-al, SE), Pp(al, SE), Pp(0, SR - 0.08)], [uv(-al, SE), uv(al, SE), uv(0, SR - 0.08)], white, sfr.d(0, 0, nz));
			}
			for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kLBox(K.paint, sfr, a * sw, (SF + SE) / 2, c * sd, 0.14, SE - SF + 0.1, 0.14, TRIM, "y");
			for (const b of [-1, 1]) { // gable roof, ridge front-to-back, snow on it
				const R0 = SL(0, SR, -sd - 0.3), R1 = SL(0, SR, sd + 0.3), E0 = SL(b * (sw + 0.3), SE - 0.25, -sd - 0.3), E1 = SL(b * (sw + 0.3), SE - 0.25, sd + 0.3), Nr = norm(sfr.d(b * (SR - SE + 0.25) / (sw + 0.3), 1, 0));
				this._kQuad(K.shingle, [R0, R1, E1, E0], [[0, 0], [2 * sd + 0.6, 0], [2 * sd + 0.6, 2], [0, 2]], RED, Nr);
				this._kSnow(K.snow, add(R0, mul(Nr, 0.01)), sub(R1, R0), sub(E0, R0), Nr, 8, 5, (s, t, B) => { const n = this._fbm(B[0] + 2, B[2]); return n < 0.25 ? 0.01 : 0.05 + 0.12 * Math.min(1, (n - 0.25) / 0.3) * Math.min(1, t * 4); });
			}
			this._kLBox(K.paint, sfr, 0, SF + 1.0, -sd - 0.04, 0.9, 2.0, 0.06, RED); // door, toward the path
			this._kLBox(K.paint, sfr, 0.28, SF + 1.0, -sd - 0.08, 0.14, 0.05, 0.03, IRON);
			this._kQuad(K.win, [SL(sw + 0.01, SF + 1.9, -0.35), SL(sw + 0.01, SF + 1.9, 0.35), SL(sw + 0.01, SF + 1.3, 0.35), SL(sw + 0.01, SF + 1.3, -0.35)], [[0.756, 0], [0.994, 0], [0.994, 1], [0.756, 1]], [0.95, 0.95, 0.95], sfr.d(1, 0, 0));
			this._kLog(K.paint, SL(-0.6, SR - 0.35, 0.6), SL(-0.6, SR + 0.6, 0.6), 0.07, () => [0.18, 0.18, 0.19], 8, 1.5, true); // vent pipe
			const col = new pc.Entity("fogShedCollider"); this._root.addChild(col);
			const C = SL(0, (smin + SE) / 2, 0); col.setLocalPosition(C[0], C[1], C[2]); col.setLocalEulerAngles(0, yaw, 0);
			col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(sw, (SE - smin) / 2, sd) }); col.addComponent("rigidbody", { type: "static" });
		}
		// trodden path from the shore road out along the point to the door
		try { this._layPath(K, [[48, -22], [50.6, -13], [54.2, -6], [56.8, -1.5], ...[L(0, 0, -(B0 + 1.3))].map((P) => [P[0], P[2]])], [x, 0, z]); } catch (e) {}
		this._finishKit(K);
		const col = new pc.Entity("lighthouseCollider");
		this._root.addChild(col);
		col.setLocalPosition(x, (gmin + T) / 2, z); col.setLocalEulerAngles(0, yaw, 0);
		col.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(B0, (T - gmin) / 2, B0) });
		col.addComponent("rigidbody", { type: "static" });
		return { F, T, top: L2 + 1.95 };
	}
	// ---------- trees: layered, ragged, snow-loaded conifers + a few bare birches and dead snags ----------
	// species: fir (full, dark), black spruce (narrow, scraggly, clubbed top), tuckamore (wind-stunted mats near the sea),
	// birch (bare white), snag (dead grey). groves on the back hills and round the last house; sparse in the village.
	_buildTrees() {
		const K = this._newKit(), rnd = K.rnd, { add, mul } = ResettlingBlockout.KV, cl = (v) => Math.min(1, Math.max(0, v));
		K.fol = { p: [], n: [], uv: [], c: [], i: [] };
		const roadD = (x, z) => this._roadInfo(x, z)[0];
		const paths = this._pathPts || [], rects = this._villageRects || [];
		const nearPath = (x, z, r) => { for (let i = 0; i < paths.length; i += 2) if (Math.abs(paths[i][0] - x) < r && Math.abs(paths[i][1] - z) < r && Math.hypot(paths[i][0] - x, paths[i][1] - z) < r) return true; return false; };
		const blocked = (x, z, r) =>
			roadD(x, z) < 4.5 + r * 0.5 || nearPath(x, z, 2 + r * 0.5)
			|| rects.some((q) => Math.hypot(x - q.x, z - q.z) < 8.5 + r * 0.4)
			|| (this._ponds || []).some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 2) // frozen ponds
			|| (x > 24 && x < 55 && z > -43 && z < -21) // church + graveyard
			|| (x > -8 && x < 15 && z > -13 && z < 3) // store
			|| (x > 13 && x < 46 && z > -14 && z < 4) // the old school
			|| Math.hypot(x - 15, z + 26) < 8.5 // mansard house
			|| (x > 46 && x < 68 && z > -12 && z < 14) // lighthouse point
			|| Math.hypot(x - 80.5, z + 60) < 10.5 // the house: a clearing in the spruce
			|| (x < -55 && z > -45) // wharf, fish plant, stages
			|| (this._poleXZ || []).some(([px, pz]) => Math.hypot(px - x, pz - z) < 2.5);
		// density by area: thick on the back hills and around the house, thin in the village, nothing on the shore
		const density = (x, z) => {
			const grove = this._ss(0.42, 0.62, this._fbm(x * 0.045 + 13, z * 0.045 - 9)); // clumps, with open meadows between
			const north = this._ss(-52, -66, z), east = this._ss(42, 56, x) * this._ss(-30, -40, z);
			const village = x > -66 && x < 12 && z < -18 && z > -68 ? 1 : 0;
			return Math.max(north * (0.25 + 0.6 * grove), east * (0.45 + 0.5 * grove)) * (village ? 0.35 : 1) + 0.04 * grove;
		};
		const trees = [];
		const STEP = 3.1;
		for (let gx = -72; gx <= 98; gx += STEP) for (let gz = -92; gz <= -14; gz += STEP) {
			const x = gx + (rnd() - 0.5) * STEP * 0.9, z = gz + (rnd() - 0.5) * STEP * 0.9, L = this._land(x, z), h0 = this._H(x, z);
			if (L < 0.6 || h0 < 1.4) continue;
			const exposed = L < 0.93 || h0 < 2.3; // near the sea: wind-cut tuckamore
			if (exposed) continue;       // nothing grows down by the shore (snowed under)
			const p = density(x, z);
			if (rnd() > p) continue;
			const r = rnd();
			const type = exposed ? "tuck" : r < 0.52 ? "fir" : "spruce";
			const size = type === "tuck" ? 0.9 + rnd() * 1.1 : type === "birch" ? 5 + rnd() * 3.5 : type === "snag" ? 3.5 + rnd() * 4 : 4.2 + rnd() * 6.5 * (0.6 + 0.4 * density(x, z));
			const fp = type === "tuck" ? 1.6 : 1.2;
			if (blocked(x, z, fp)) continue;
			if (trees.some((t) => Math.abs(t.x - x) < 2.2 && Math.abs(t.z - z) < 2.2)) continue;
			trees.push({ x, z, type, size, g: h0 });
			if (trees.length > 260) break;
		}
		for (const t of trees) {
			try { this._tree(K, t); } catch (e) {}
			if (t.type !== "tuck" && t.size > 3) {
				const e = new pc.Entity("treeCollider"); this._root.addChild(e);
				e.setLocalPosition(t.x, t.g + 1.5, t.z);
				e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(0.22, 1.5, 0.22) }); e.addComponent("rigidbody", { type: "static" });
			}
		}
		const fol = K.fol; delete K.fol;
		this._finishKit(K);
		if (fol.i.length) this._finishGroup(fol, this._foliageMat(), "treeFoliage");
		return trees.length;
	}
	_tree(K, t) {
		const { add, mul, norm } = ResettlingBlockout.KV, rnd = K.rnd, cl = (v) => Math.min(1, Math.max(0, v));
		const { x, z, type } = t, h = t.size, g0 = t.g - 0.12;
		const lean = [(rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.08 - (type === "tuck" ? 0.25 : 0.03)]; // the sea wind comes from the south
		const at = (y) => [x + lean[0] * (y - g0), y, z + lean[2] * (y - g0)];
		const bark = (P) => { const k = 0.8 + 0.3 * this._fbm(P[1] * 3, P[0] + P[2]); return [0.22 * k, 0.18 * k, 0.15 * k]; };
		if (type === "birch" || type === "snag") {
			const birch = type === "birch", top = g0 + h * (birch ? 1 : 0.85), r0 = birch ? 0.11 : 0.16;
			const col = birch ? (P) => { const m = this._fbm(P[1] * 6 + x, P[0] * 3); return m > 0.62 ? [0.16, 0.15, 0.14] : [0.84 * (0.9 + 0.1 * m), 0.82, 0.78]; }
						      : (P) => { const k = 0.85 + 0.25 * this._fbm(P[1] * 2, x); return [0.47 * k, 0.45 * k, 0.42 * k]; };
			const mid = add(at((g0 + top) / 2), [(rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3]);
			this._kLog(K.paint, at(g0 - 0.2), mid, r0, col, 7, 1.5, true);
			this._kLog(K.paint, mid, add(at(top), [(rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4]), r0 * 0.6, col, 6, 1.5, !birch);
			const nb = birch ? 9 : 4;
			for (let i = 0; i < nb; i++) {
				const y = g0 + h * (0.4 + 0.55 * rnd()), a = rnd() * 6.283, len = (birch ? 0.9 + rnd() * 1.6 : 0.4 + rnd() * 0.9) * (1.2 - (y - g0) / h);
				const P0 = at(y), P1 = add(P0, [Math.cos(a) * len, len * (birch ? 0.9 : 0.25) * (0.6 + rnd() * 0.6), Math.sin(a) * len]);
				this._kBeam(K.paint, P0, P1, birch ? 0.035 : 0.06, birch ? 0.035 : 0.06, birch ? [0.3, 0.26, 0.24] : [0.42, 0.4, 0.37]);
				if (birch) for (let k = 0; k < 3; k++) { const Q = add(P0, mul([P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], 0.5 + 0.5 * rnd())); this._kBeam(K.paint, Q, add(Q, [(rnd() - 0.5) * 0.7, 0.3 + rnd() * 0.4, (rnd() - 0.5) * 0.7]), 0.015, 0.015, [0.28, 0.24, 0.22]); }
			}
			return;
		}
		// conifers: a trunk with whorls of branch "sprays" (bent cards carrying a painted spray of twigs + needles, alpha-cut),
		// a dark core so the crown reads solid, snow-loaded sprays higher up. fir = full, level branches;
		// black spruce = narrow, ragged, drooping with upturned tips and a clubbed top; tuckamore = a low wind-sheared clump.
		const fir = type === "fir", tuck = type === "tuck", F = K.fol;
		const tone = 0.85 + 0.3 * rnd(), tint = fir ? [0.95 * tone, 1.0 * tone, 0.95 * tone] : [0.86 * tone, 0.95 * tone, 1.02 * tone];
		const spray = (P0, az, len, rise, droop, wid, cell, cross, upturn = 0) => {
			const dir = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)];
			const pt = (s) => add(P0, [dir[0] * len * s, len * (rise * s - droop * s * s + upturn * Math.max(0, s - 0.6) * (s - 0.6) * 2.5), dir[2] * len * s]);
			const S = [0, 0.5, 1], W = [wid * 0.5, wid * 0.62, wid * 0.5], u0 = cell * 0.5 + 0.004, du = 0.492;
			const col = (k) => tint.map((c) => c * (0.88 + 0.14 * k));
			const row = (k, ax, w) => { const P = pt(S[k]); return [this._kv(F, add(P, mul(ax, -w)), [u0 + du * S[k], 0.02], col(k)), this._kv(F, add(P, mul(ax, w)), [u0 + du * S[k], 0.98], col(k))]; };
			const flat = add(side, [0, -0.3, 0]); // card tipped a little, outer edge down
			let prev = row(0, flat, W[0]);
			for (let k = 1; k < 3; k++) { const cur = row(k, flat, W[k]); this._kf(F, [prev[0], prev[1], cur[1], cur[0]], [0, 1, 0]); prev = cur; }
			if (cross) {                    // a second, upright card for volume from the side
				prev = row(0, [0, 1, 0], W[0] * 0.7);
				for (let k = 1; k < 3; k++) { const cur = row(k, [0, 1, 0], W[k] * 0.7); this._kf(F, [prev[0], prev[1], cur[1], cur[0]], side); prev = cur; }
			}
		};
		const stem = (sx, sz, hh, Lmax, spacing, lenExp, rise, droop, upturn, perWhorl, irregular, club, snowBias, downwind) => {
			const base = [x + sx, g0, z + sz], atS = (y) => [base[0] + lean[0] * (y - g0), y, base[2] + lean[2] * (y - g0)];
			const bare = tuck ? 0.05 : fir ? 0.4 + rnd() * 0.4 : 0.8 + rnd() * 1.0, crown0 = g0 + bare, top = g0 + hh;
			// trunk, tapering, + dark core cone inside the crown
			const tr = tuck ? 0.05 : 0.06 + hh * 0.01;
			this._kLog(K.wood, atS(g0 - 0.2), atS(g0 + hh * 0.35), tr, bark, 7, 1.5, true);
			this._kLog(K.wood, atS(g0 + hh * 0.35), atS(top - 0.4), tr * 0.4, bark, 5, 1.5, true);
			{ const SEG = 7, cb = crown0 + 0.15, ct = top - 0.35, rc = Lmax * (fir ? 0.3 : 0.24), core = [0.07, 0.11, 0.085];
			  for (let k = 0; k < SEG; k++) {
				  const a0 = k / SEG * 6.283, a1 = (k + 1) / SEG * 6.283, B0 = add(atS(cb), [Math.cos(a0) * rc, 0, Math.sin(a0) * rc]), B1 = add(atS(cb), [Math.cos(a1) * rc, 0, Math.sin(a1) * rc]), T = atS(ct);
				  this._kf(K.paint, [this._kv(K.paint, T, [0, 0], core), this._kv(K.paint, B0, [0, 0], core), this._kv(K.paint, B1, [0, 0], core)], [Math.cos((a0 + a1) / 2), 0.3, Math.sin((a0 + a1) / 2)]);
			  } }
			let y = crown0, i = 0;
			while (y < top - 0.18) {
				const f = (y - crown0) / Math.max(0.5, top - crown0);
				const n = perWhorl + (rnd() < 0.5 ? 1 : 0);
				const baseLen = Lmax * Math.pow(Math.max(0, 1 - f), lenExp) + (tuck ? 0.2 : 0.22);
				for (let j = 0; j < n; j++) {
					if (irregular && rnd() < 0.18) continue; // ragged gaps
					const az = j / n * 6.283 + i * 0.83 + (rnd() - 0.5) * 0.7;
					let len = baseLen * (irregular ? 0.5 + 0.85 * rnd() : 0.8 + 0.4 * rnd());
					if (club && f > 0.78) len = Math.max(len, Lmax * 0.34 * (0.8 + 0.4 * rnd()));
					if (downwind) len *= 1 + 0.7 * Math.max(0, -Math.sin(az)); // tuckamore streams away from the sea wind
					const P0 = add(atS(y), [Math.cos(az) * tr * 0.8, 0, Math.sin(az) * tr * 0.8]);
					const snowy = rnd() < snowBias * (0.55 + 0.6 * f) ? 1 : 0;
					spray(P0, az, len, rise * (0.7 + 0.6 * rnd()), droop * (0.7 + 0.6 * rnd()), Math.max(0.4, len * (fir ? 0.95 : 0.85)), snowy, rnd() < (tuck ? 0.6 : 0.55), upturn);
				}
				y += spacing * (0.85 + 0.35 * rnd()); i++;
			}
			if (!tuck) { // leader + a tuft at the very top
				this._kBeam(K.wood, atS(top - 0.5), add(atS(top), [0, 0.3, 0]), 0.035, 0.035, [0.14, 0.18, 0.14]);
				for (let j = 0; j < 4; j++) { const az = j * 1.57 + rnd(); spray(atS(top - 0.15), az, 0.35, 0.5, 0.1, 0.3, rnd() < snowBias ? 1 : 0, false); }
			}
		};
		if (tuck) { // a clump of 3-5 short stems, sheared flat on top by the wind
			const k = 3 + Math.floor(rnd() * 3);
			for (let s = 0; s < k; s++) { const a = rnd() * 6.283, r = rnd() * 0.9; stem(Math.cos(a) * r, Math.sin(a) * r, h * (0.65 + 0.4 * rnd()), 0.9 + rnd() * 0.6, 0.2, 0.35, 0.1, 0.25, 0, 5, true, false, 0.7, true); }
		} else if (fir) stem(0, 0, h, h * 0.3, 0.24, 0.92, 0.1, 0.22, 0.15, 6, false, false, 0.75, false);
		else stem(0, 0, h, h * 0.2, 0.26, 0.75, 0.0, 0.55, 0.5, 5, true, true, 0.7, false);
	}
	// painted branch sprays for the conifers: left cell plain, right cell carrying snow. alpha-cut, two-sided.
	_foliageMat() {
		if (this._mats.t_foliage) return this._mats.t_foliage;
		const tex = this._canvasTex("sprayAtlas", 1024, 512, (g, w, h) => ResettlingBlockout.paintSprays(g, w, h));
		const m = new pc.StandardMaterial();
		m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; m.diffuseMap = tex;
		m.opacityMap = tex; m.opacityMapChannel = "a"; m.alphaTest = 0.42;
		m.useMetalness = true; m.metalness = 0; m.gloss = 0.16; m.cull = pc.CULLFACE_NONE; m.update();
		return (this._mats.t_foliage = m);
	}
	static paintSprays(g, w, h) {
		g.clearRect(0, 0, w, h);
		let s = 90210; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
		const NEED = ["#132019", "#1a2a21", "#21342a", "#2a4033", "#34503d", "#41604a"];
		for (let cell = 0; cell < 2; cell++) {
			const x0 = cell * (w / 2), cw = w / 2, cy = h / 2;
			const twigs = [];
			// main twig: from the trunk end (left) out to the tip (right), a slight wave
			const main = []; for (let t = 0; t <= 1.0001; t += 0.02) main.push([x0 + 10 + t * (cw - 26), cy + Math.sin(t * 5 + cell) * 6 * t]);
			twigs.push({ pts: main, w: 5 });
			// side twigs, alternate, angled forward, shorter toward the tip
			for (let t = 0.08; t < 0.93; t += 0.075 + r() * 0.03) for (const sg of [-1, 1]) {
				const base = main[Math.floor(t * (main.length - 1))], ang = (0.72 + r() * 0.38) * sg, len = (1 - t) * cy * 0.92 + 26 + r() * 18;
				const pts = []; for (let q = 0; q <= 1.0001; q += 0.08) pts.push([base[0] + Math.cos(ang * (1 - 0.25 * q)) * len * q, base[1] + Math.sin(ang * (1 - 0.25 * q)) * len * q]);
				twigs.push({ pts, w: 2.6 });
				// third-order twiglets
				for (let q = 0.25; q < 0.9; q += 0.22) { const b = pts[Math.floor(q * (pts.length - 1))], a2 = ang + sg * (0.5 + r() * 0.3) * (r() < 0.5 ? 1 : -1), l2 = len * (1 - q) * 0.45 + 8;
					const p2 = []; for (let k = 0; k <= 1.0001; k += 0.2) p2.push([b[0] + Math.cos(a2) * l2 * k, b[1] + Math.sin(a2) * l2 * k]); twigs.push({ pts: p2, w: 1.6 }); }
			}
			// bark of the twigs
			g.lineCap = "round";
			for (const tw of twigs) { g.strokeStyle = "#2b2219"; g.lineWidth = tw.w; g.beginPath(); tw.pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); }
			// needles: short strokes all round every twig, lighter and bluer toward the tips
			for (const tw of twigs) {
				const P = tw.pts;
				for (let i = 0; i < P.length - 1; i++) {
					const [ax, ay] = P[i], [bx, by] = P[i + 1], dl = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / dl, dy = (by - ay) / dl;
					for (let d = 0; d < dl; d += 2.2) {
						const px = ax + dx * d, py = ay + dy * d, tipness = (i + d / dl) / (P.length - 1), xf = (px - x0) / cw;
						for (const sg of [-1, 1]) {
						    const ang = Math.atan2(dy, dx) + sg * (0.75 + r() * 0.5), nl = 7 + r() * 7 - tipness * 2;
						    const ci = Math.min(NEED.length - 1, Math.floor(r() * 3 + tipness * 2.2 + xf * 1.4));
						    g.strokeStyle = NEED[ci]; g.lineWidth = 1.5 + r() * 1.1;
						    g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ang) * nl, py + Math.sin(ang) * nl); g.stroke();
						}
					}
				}
			}
			if (cell === 1) { // snow: soft clumps lodged along the twigs, blue-grey shadow under each
				for (const tw of twigs) {
					if (tw.w < 2) continue;
					for (let i = 1; i < tw.pts.length - 1; i += 2) {
						if (r() > (tw.w > 3 ? 0.95 : 0.62)) continue;
						const [px, py] = tw.pts[i], rr = (tw.w > 3 ? 9 : 6.5) + r() * 7, ang = (r() - 0.5) * 0.8;
						for (let q = 0; q < 3; q++) { // a lumpy clump, not a ball
						    const ox = (r() - 0.5) * rr * 1.6, oy = (r() - 0.5) * rr * 0.8, rq = rr * (0.5 + r() * 0.5);
						    g.fillStyle = "rgba(110,125,150,0.5)"; g.beginPath(); g.ellipse(px + ox + 1.5, py + oy + 2.5, rq * 1.05, rq * 0.55, ang, 0, 7); g.fill();
						    g.fillStyle = q ? "#E6ECF3" : "#F2F5F9"; g.beginPath(); g.ellipse(px + ox, py + oy, rq, rq * 0.5, ang, 0, 7); g.fill();
						}
					}
				}
			}
		}
	}
	// outport saltbox: two storeys at the front, the roof sweeping long and low to one storey at the back, a little
	// enclosed porch ("the bridge") on the front, three windows up and two down, brick chimney at the ridge.
	// deep forest green clapboard, white trim. dark, like the rest.
	_buildSaltbox(x, z, yaw = 0) {
		const K = this._newKit(), rnd = K.rnd, { add, sub, mul, norm } = ResettlingBlockout.KV, cl = (v) => Math.min(1, Math.max(0, v));
		const fr = this._kFrame(x, z, yaw), L = (a, y, c) => fr.p(a, y, c);
		const Hl = (a, c) => { const P = L(a, 0, c); return this._H(P[0], P[2]); };
		const HW = 4.2, HD = 3.6, RZ = 1.2, PITCH = 0.72; // ridge sits toward the front
		let gmin = 1e9, gmax = -1e9;
		for (let a = -HW; a <= HW + 0.01; a += 1) for (let c = -HD; c <= HD + 2; c += 0.9) { const h = Hl(a, c); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
		const F = Math.min(gmax, gmin + 0.5) + 0.45, y0 = F - 0.12, EF = F + 5.0, RIDGE = EF + PITCH * (HD - RZ), EB = RIDGE - PITCH * (HD + RZ); // one pitch, the back side just runs longer
		const TRIM = [0.9, 0.9, 0.86], ROOF = [0.3, 0.29, 0.29], DOOR = [0.55, 0.14, 0.12];
		const green = (P) => { const k = (0.84 + 0.16 * cl((P[1] - F) / 1.8)) * (0.93 + 0.1 * this._fbm(P[0] * 0.8, P[1] * 1.3 + P[2] * 0.8)); return [0.15 * k, 0.29 * k, 0.21 * k]; };
		const uo = rnd() * 3, vo = rnd(), uv = (s, y) => [s + uo, (RIDGE - y) / 2 + vo];
		const side = (nx, nz) => ({ P: (u, y, d) => (nz ? L(u * nz, y, d * nz) : L(d * nx, y, -u * nx)), A: nz ? fr.d(nz, 0, 0) : fr.d(0, 0, -nx), N: fr.d(nx, 0, nz), D: nz ? HD : HW });
		const FR = side(0, 1), BK = side(0, -1), RT = side(1, 0), LT = side(-1, 0);
		const win = (S, s, yb, ww, wh, code, d = S.D) => {
			const cell = { C: 0, L: 1, N: 2, K: 3, B: 3, X: 3 }[code] ?? 3, u0 = cell * 0.25 + 0.006, u1 = (cell + 1) * 0.25 - 0.006, f = rnd() < 0.5;
			this._kQuad(K.win, [S.P(s - ww / 2, yb + wh, d + 0.012), S.P(s + ww / 2, yb + wh, d + 0.012), S.P(s + ww / 2, yb, d + 0.012), S.P(s - ww / 2, yb, d + 0.012)], f ? [[u1, 0], [u0, 0], [u0, 1], [u1, 1]] : [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], [0.95, 0.95, 0.95], S.N);
			const bx = (u, y, lu, ly, off, dep) => this._kBox(K.paint, S.P(u, y, d + off), S.A, [0, 1, 0], S.N, lu / 2, ly / 2, dep / 2, TRIM);
			bx(s - ww / 2 - 0.05, yb + wh / 2, 0.1, wh + 0.1, 0.03, 0.06); bx(s + ww / 2 + 0.05, yb + wh / 2, 0.1, wh + 0.1, 0.03, 0.06);
			bx(s, yb + wh + 0.06, ww + 0.2, 0.12, 0.03, 0.06); bx(s, yb + wh + 0.15, ww + 0.32, 0.06, 0.045, 0.09); bx(s, yb - 0.03, ww + 0.26, 0.06, 0.06, 0.13);
			bx(s, yb + wh * 0.5, ww, 0.05, 0.025, 0.03);
			const board = (a, b) => { const k = 0.72 + rnd() * 0.25; this._kBeam(K.wood, a, b, 0.028, 0.16, [k, k * 0.95, k * 0.86]); };
			if (code === "B") for (const tt of [0.2, 0.52, 0.82]) board(S.P(s - ww / 2 - 0.15, yb + wh * tt, d + 0.09), S.P(s + ww / 2 + 0.15, yb + wh * tt + (rnd() - 0.5) * 0.1, d + 0.09));
			if (code === "X") { board(S.P(s - ww / 2 - 0.1, yb - 0.05, d + 0.09), S.P(s + ww / 2 + 0.1, yb + wh + 0.05, d + 0.09)); board(S.P(s - ww / 2 - 0.1, yb + wh + 0.05, d + 0.11), S.P(s + ww / 2 + 0.1, yb - 0.05, d + 0.11)); }
			const So = S.P(s - ww / 2 - 0.1, yb, d), Uu = sub(S.P(s + ww / 2 + 0.1, yb, d), So);
			this._kSnow(K.snow, So, Uu, mul(S.N, 0.11), [0, 1, 0], 5, 1, (u2) => 0.02 + 0.03 * this._fbm(So[0] * 7 + u2 * 3, So[2] * 7));
		};
		// foundation + walls: tall front, low back, pentagon gable ends following the uneven roof
		this._kLBox(K.paint, fr, 0, (gmin - 0.6 + F) / 2, 0, 2 * HW - 0.04, F - gmin + 0.6, 2 * HD - 0.04, [0.52, 0.52, 0.5]);
		this._kQuad(K.clap, [FR.P(-HW, EF, HD), FR.P(HW, EF, HD), FR.P(HW, y0, HD), FR.P(-HW, y0, HD)], [uv(-HW, EF), uv(HW, EF), uv(HW, y0), uv(-HW, y0)], green, FR.N);
		this._kQuad(K.clap, [BK.P(-HW, EB, HD), BK.P(HW, EB, HD), BK.P(HW, y0, HD), BK.P(-HW, y0, HD)], [uv(-HW, EB), uv(HW, EB), uv(HW, y0), uv(-HW, y0)], green, BK.N);
		for (const nx of [-1, 1]) {
			const N = fr.d(nx, 0, 0), Q = (c, y) => L(nx * HW, y, c), U = (c, y) => [c + uo, (RIDGE - y) / 2 + vo];
			const pts = [[-HD, y0], [HD, y0], [HD, EF], [RZ, RIDGE], [-HD, EB]];
			for (let k = 1; k < pts.length - 1; k++) this._kQuad(K.clap, [Q(...pts[0]), Q(...pts[k]), Q(...pts[k + 1])], [U(...pts[0]), U(...pts[k]), U(...pts[k + 1])], green, N);
		}
		for (const [a, c, top] of [[-1, 1, EF], [1, 1, EF], [-1, -1, EB], [1, -1, EB]]) this._kLBox(K.paint, fr, a * HW, (y0 + top) / 2, c * HD, 0.17, top - y0, 0.17, TRIM, "y");
		this._kLBox(K.paint, fr, 0, EF - 0.13, HD + 0.025, 2 * HW, 0.26, 0.05, TRIM); this._kLBox(K.paint, fr, 0, EB - 0.13, -HD - 0.025, 2 * HW, 0.26, 0.05, TRIM);
		for (const c of [-1, 1]) this._kLBox(K.paint, fr, 0, F + 0.02, c * (HD + 0.02), 2 * HW, 0.2, 0.05, TRIM);
		// roof: short steep front slope, long low back slope (the saltbox line), rake + fascia boards, patchy snow
		const OV = 0.35, OR = 0.25, XA = -HW - OR, XB = HW + OR;
		const slopes = [[RZ, RIDGE, HD + OV, EF - (OV * (RIDGE - EF) / (HD - RZ)), 1], [RZ, RIDGE, -HD - OV, EB - (OV * (RIDGE - EB) / (HD + RZ)), -1]];
		for (const [zr, yr, ze, ye, b] of slopes) {
			const R0 = L(XA, yr + 0.15, zr), R1 = L(XB, yr + 0.15, zr), E0 = L(XA, ye + 0.15, ze), E1 = L(XB, ye + 0.15, ze);
			const Nr = norm(fr.d(0, Math.abs(ze - zr), b * (yr - ye))), slope = Math.hypot(ze - zr, yr - ye);
			this._kQuad(K.shingle, [R0, R1, E1, E0], [[0, 0], [XB - XA, 0], [XB - XA, slope], [0, slope]], ROOF, Nr);
			this._kLBox(K.paint, fr, 0, ye + 0.05, ze, XB - XA, 0.22, 0.05, TRIM);
			for (const a of [XA, XB]) this._kBeam(K.paint, L(a, yr + 0.05, zr), L(a, ye + 0.05, ze), 0.05, 0.22, TRIM, fr.d(0, 1, 0));
			const D = sub(E0, R0);
			this._kSnow(K.snow, add(R0, mul(Nr, 0.01)), fr.d(XB - XA, 0, 0), D, Nr, 14, 9, (s, t, B) => { // same drifted, patchy snow as the other houses
				const n = this._fbm(B[0] * 0.9 + 11, B[2] * 0.9 + b * 3);
				return n < 0.29 ? 0 : (b < 0 ? 1.25 : 0.9) * (0.05 + 0.13 * cl((n - 0.29) / 0.3)) * (0.35 + 0.65 * Math.min(1, t * 4));
			});
		}
		this._kLBox(K.shingle, fr, 0, RIDGE + 0.17, RZ, XB - XA, 0.06, 0.34, ROOF);
		{ const cx = 0.6, ch0 = RIDGE - 0.6, ch1 = RIDGE + 1.0; // brick chimney through the ridge
		  this._kLBox(K.paint, fr, cx, (ch0 + ch1) / 2, RZ, 0.62, ch1 - ch0, 0.62, (P) => { const k = 0.85 + 0.25 * this._fbm(P[1] * 4, P[0] * 4); return [0.45 * k, 0.21 * k, 0.17 * k]; }, "y");
		  this._kLBox(K.paint, fr, cx, ch1 + 0.04, RZ, 0.72, 0.08, 0.72, [0.5, 0.5, 0.48]);
		  this._kSnow(K.snow, L(cx - 0.34, ch1 + 0.08, RZ - 0.34), fr.d(0.68, 0, 0), fr.d(0, 0, 0.68), [0, 1, 0], 3, 3, (s, t) => (Math.abs(s - 0.5) < 0.2 && Math.abs(t - 0.5) < 0.2 ? 0 : 0.05)); }
		// windows: three up, two down on the front; small ones on the back and gables
		for (const s of [-2.6, 0, 2.6]) win(FR, s, F + 3.25, 0.82, 1.2, s === 0 ? "C" : s < 0 ? "K" : "L");
		win(FR, -2.4, F + 0.8, 0.82, 1.28, "B"); win(FR, 2.5, F + 0.8, 0.82, 1.28, "K");
		win(BK, -1.8, F + 0.85, 0.75, 1.1, "K"); win(BK, 1.9, F + 0.95, 0.6, 0.8, "N");
		for (const S of [RT, LT]) { win(S, -1.5, F + 0.8, 0.8, 1.25, S === RT ? "X" : "K"); win(S, -1.6, F + 3.3, 0.7, 1.0, "K"); }
		// the porch: a small enclosed box on the front with a shed roof, door on its side, a window to the road
		{ const X0 = -0.75, X1 = 1.15, PD = 1.7, PH = F + 2.5, z0 = HD, z1 = HD + PD;
		  const pq = (Ps, uvs, N) => this._kQuad(K.clap, Ps, uvs, green, N);
		  pq([L(X0, PH, z1), L(X1, PH, z1), L(X1, y0, z1), L(X0, y0, z1)], [uv(X0, PH), uv(X1, PH), uv(X1, y0), uv(X0, y0)], fr.d(0, 0, 1));
		  for (const [xx, sg] of [[X0, -1], [X1, 1]]) pq([L(xx, PH + 0.35, z0), L(xx, PH, z1), L(xx, y0, z1), L(xx, y0, z0)], [uv(0, PH + 0.35), uv(PD, PH), uv(PD, y0), uv(0, y0)], fr.d(sg, 0, 0));
		  const R0 = L(X0 - 0.2, PH + 0.5, z0), R1 = L(X1 + 0.2, PH + 0.5, z0), E1 = L(X1 + 0.2, PH + 0.05, z1 + 0.25), E0 = L(X0 - 0.2, PH + 0.05, z1 + 0.25), Np = norm(fr.d(0, PD + 0.25, 0.45));
		  this._kQuad(K.shingle, [R0, R1, E1, E0], [[0, 0], [2.3, 0], [2.3, 2], [0, 2]], ROOF, Np);
		  this._kSnow(K.snow, add(R0, mul(Np, 0.01)), sub(R1, R0), sub(E0, R0), Np, 5, 3, (s, t) => 0.05 + 0.07 * Math.min(1, t * 3) * (0.6 + 0.4 * this._fbm(s * 4, t * 4)));
		  for (const xx of [X0, X1]) this._kLBox(K.paint, fr, xx, (y0 + PH) / 2, z1, 0.14, PH - y0, 0.14, TRIM, "y");
		  this._kLBox(K.paint, fr, (X0 + X1) / 2, (gmin - 0.4 + F) / 2, (z0 + z1) / 2, X1 - X0, F - gmin + 0.4, PD, [0.52, 0.52, 0.5]);
		  const PS = { P: (u, y, d) => L(u, y, d), A: fr.d(1, 0, 0), N: fr.d(0, 0, 1), D: z1 };
		  win(PS, (X0 + X1) / 2, F + 1.0, 0.75, 1.0, "C");
		  const SD = { P: (u, y, d) => L(d, y, -u), A: fr.d(0, 0, -1), N: fr.d(1, 0, 0), D: X1 }; // door on the porch's east side
		  this._kBox(K.paint, SD.P(-(z0 + PD / 2), F + 1.0, X1 + 0.03), SD.A, [0, 1, 0], SD.N, 0.42, 1.0, 0.025, DOOR);
		  for (const s of [-1, 1]) this._kBox(K.paint, SD.P(-(z0 + PD / 2) + s * 0.5, F + 1.05, X1 + 0.04), SD.A, [0, 1, 0], SD.N, 0.06, 1.1, 0.03, TRIM);
		  const fy = Hl(X1 + 0.9, z0 + PD / 2), rise = F - fy, nS = Math.max(1, Math.round(rise / 0.19)), sr = rise / nS;
		  for (let i = 1; i <= nS; i++) this._kLBox(K.wood, fr, X1 + 0.15 + i * 0.3, F - i * sr - 0.04, z0 + PD / 2, 0.3, 0.08, 1.1, [0.5, 0.47, 0.42], "z"); }
		// yard: oil tank on the gable end, a woodpile under a tarp
		{ const a = HW + 0.9, c = -1.4, g0 = Hl(a, c), P0 = L(a, g0 + 0.95, c - 0.8), P1 = L(a, g0 + 0.95, c + 0.8);
		  this._kLog(K.paint, P0, P1, 0.5, (P) => { const k = 0.9 + 0.1 * this._fbm(P[0] * 4, P[1] * 4); return [0.5 * k, 0.33 * k, 0.24 * k]; }, 12, 1.5, true);
		  for (const q of [-0.5, 0.5]) for (const p of [-0.28, 0.28]) this._kLBox(K.paint, fr, a + p, g0 + 0.25, c + q, 0.06, 0.5, 0.06, [0.2, 0.2, 0.21], "y"); }
		{ const a = -HW - 1.2, c = -1.0, g0 = Hl(a, c);
		  for (let row = 0; row < 4; row++) for (let k = 0; k < 6; k++) this._kLog(K.wood, L(a - 0.5, g0 + 0.12 + row * 0.2, c - 1.2 + k * 0.42 + (row % 2) * 0.2), L(a + 0.5, g0 + 0.12 + row * 0.2, c - 1.2 + k * 0.42 + (row % 2) * 0.2), 0.09, (P) => [0.45, 0.36, 0.26], 6, 1.5, true);
		  const T0 = L(a - 0.65, g0 + 0.95, c - 1.5), T1 = L(a + 0.65, g0 + 0.95, c - 1.5), T2 = L(a + 0.65, g0 + 0.95, c + 1.3), T3 = L(a - 0.65, g0 + 0.95, c + 1.3);
		  this._kQuad(K.paint, [T0, T1, T2, T3], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.18, 0.3, 0.5], [0, 1, 0]);
		  this._kSnow(K.snow, add(T0, [0, 0.02, 0]), sub(T1, T0), sub(T3, T0), [0, 1, 0], 3, 6, (s, t) => 0.04 + 0.06 * Math.sin(Math.PI * s) * this._fbm(t * 5, s * 3)); }
		this._finishKit(K);
		const e = new pc.Entity("saltboxCollider"); this._root.addChild(e);
		const C = L(0, (gmin + EF) / 2, 0); e.setLocalPosition(C[0], C[1], C[2]); e.setLocalEulerAngles(0, yaw, 0);
		e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(HW, (EF - gmin) / 2, HD) }); e.addComponent("rigidbody", { type: "static" });
		return { F, EF, EB, RIDGE };
	}
	// outport superette + liquor agency + lounge: a low, wide commercial box in corrugated metal with a big sign band,
	// aluminium shop front, concrete steps, meters + conduit on the side, a dead string of Christmas lights on the fascia.
	// closed for good: shop windows papered over or black. signs unlit.
	_buildStore(x, z, yaw = 180) {
		const K = this._newKit(), rnd = K.rnd, { add, sub, mul, norm } = ResettlingBlockout.KV, cl = (v) => Math.min(1, Math.max(0, v));
		K.corr = { p: [], n: [], uv: [], c: [], i: [] };
		const fr = this._kFrame(x, z, yaw), L = (a, y, c) => fr.p(a, y, c);
		const Hl = (a, c) => { const P = L(a, 0, c); return this._H(P[0], P[2]); };
		const HW = 5, HD = 5, WX0 = -5, WX1 = -11, WZ = 3.5; // shop 10 x 10 m, lounge 6 x 7 m on the local -x side
		let gmin = 1e9, gmax = -1e9;
		for (let a = WX1; a <= HW + 0.01; a += 1) for (let c = -HD; c <= HD + 0.01; c += 1) { const h = Hl(a, c); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
		const F = Math.min(gmax, gmin + 0.4) + 0.3, y0 = F - 0.25, E = F + 4.0, PITCH = 0.22, RIDGE = E + HW * PITCH;
		const TRIM = [0.9, 0.9, 0.87], ALU = [0.66, 0.67, 0.68], IRON = [0.2, 0.2, 0.21], CONC = [0.55, 0.55, 0.53];
		const teal = (P) => { const k = (0.86 + 0.14 * cl((P[1] - F) / 2)) * (0.94 + 0.08 * this._fbm(P[0] * 0.6, P[1] * 0.9 + P[2] * 0.6)); return [0.36 * k, 0.58 * k, 0.55 * k]; };
		const slate = (P) => { const k = (0.86 + 0.14 * cl((P[1] - F) / 2)) * (0.94 + 0.08 * this._fbm(P[0] * 0.7 + 4, P[1] * 0.9)); return [0.46 * k, 0.5 * k, 0.54 * k]; };
		// corrugated wall panel: u in metres along the wall (texture has the ribs), v up the wall
		const corr = (Ps, along, colFn, N) => this._kQuad(K.corr, Ps, Ps.map((P, i) => [along[i], P[1] * 0.5]), colFn, N);
		const face = (ox, oz, hw, hd, nx, nz) => [
			(u, y, off = 0) => (nz ? L(ox + u * nz, y, oz + (hd + off) * nz) : L(ox + (hw + off) * nx, y, oz - u * nx)),
			nz ? fr.d(nz, 0, 0) : fr.d(0, 0, -nx), fr.d(nx, 0, nz)];
		const bxOn = (Pf, A, N) => (u, y, lu, ly, off, dep, col, g = K.paint) => this._kBox(g, Pf(u, y, off), A, [0, 1, 0], N, lu / 2, ly / 2, dep / 2, col);
		const glass = (Pf, N, s, yb, ww, wh, code, off = 0.02) => {
			const cell = { C: 0, L: 1, N: 2, K: 3 }[code] ?? 3, u0 = cell * 0.25 + 0.006, u1 = (cell + 1) * 0.25 - 0.006;
			this._kQuad(K.win, [Pf(s - ww / 2, yb + wh, off), Pf(s + ww / 2, yb + wh, off), Pf(s + ww / 2, yb, off), Pf(s - ww / 2, yb, off)], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], [0.95, 0.95, 0.95], N);
		};
		const aluWin = (Pf, A, N, s, yb, ww, wh, code, split = true) => { // flat aluminium shop window, flush in the metal wall
			glass(Pf, N, s, yb, ww, wh, code);
			const bx = bxOn(Pf, A, N);
			for (const e of [-1, 1]) bx(s + e * (ww / 2 + 0.04), yb + wh / 2, 0.08, wh + 0.16, 0.04, 0.06, ALU);
			bx(s, yb + wh + 0.04, ww + 0.16, 0.08, 0.04, 0.06, ALU); bx(s, yb - 0.05, ww + 0.2, 0.1, 0.07, 0.12, ALU);
			if (split) bx(s, yb + wh / 2, 0.06, wh, 0.035, 0.04, ALU);
			const So = Pf(s - ww / 2 - 0.1, yb, 0), Uu = sub(Pf(s + ww / 2 + 0.1, yb, 0), So);
			this._kSnow(K.snow, So, Uu, mul(N, 0.13), [0, 1, 0], 5, 1, (u2) => 0.02 + 0.03 * this._fbm(So[0] * 7 + u2 * 3, So[2] * 7));
		};
		const snowOn = (O, U, V, N, nu, nv, deep = 1) => this._kSnow(K.snow, add(O, mul(N, 0.01)), U, V, N, nu, nv, (s, t, B) => {
			const n = this._fbm(B[0] * 0.9 + 11, B[2] * 0.9 + 3);
			return n < 0.22 ? 0.02 : deep * (0.06 + 0.14 * cl((n - 0.22) / 0.3)) * (0.5 + 0.5 * Math.min(1, t * 4)) * (0.5 + 0.5 * Math.min(1, (1 - t) * 6));
		});

		// ---------- the shop ----------
		this._kLBox(K.paint, fr, 0, (gmin - 0.5 + F) / 2, 0, 2 * HW, F - gmin + 0.5, 2 * HD, (P) => CONC.map((c) => c * (0.85 + 0.2 * this._fbm(P[0] * 2, P[2] * 2))));
		for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
			const [Pf, , N] = face(0, 0, HW, HD, nx, nz), al = nz ? HW : HD;
			corr([Pf(-al, E), Pf(al, E), Pf(al, y0), Pf(-al, y0)], [-al, al, al, -al], teal, N);
			if (nz) corr([Pf(-al, E), Pf(al, E), Pf(0, RIDGE)], [-al, al, 0], teal, N);
		}
		for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kLBox(K.paint, fr, a * HW, (y0 + E) / 2, c * HD, 0.12, E - y0, 0.12, TRIM, "y"); // corner trim
		// shallow metal roof, wide white fascia on the eaves and rakes
		const OV = 0.3, ZA = -HD - 0.25, ZB = HD + 0.25, eY = RIDGE - (HW + OV) * PITCH;
		for (const b of [-1, 1]) {
			const R0 = L(0, RIDGE + 0.06, ZA), R1 = L(0, RIDGE + 0.06, ZB), E0 = L(b * (HW + OV), eY + 0.06, ZA), E1 = L(b * (HW + OV), eY + 0.06, ZB), Nr = norm(fr.d(b * PITCH, 1, 0));
			this._kQuad(K.paint, [R0, R1, E1, E0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.3, 0.31, 0.32], Nr);
			this._kQuad(K.paint, [L(0, RIDGE - 0.04, ZA), L(0, RIDGE - 0.04, ZB), L(b * (HW + OV), eY - 0.04, ZB), L(b * (HW + OV), eY - 0.04, ZA)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.55, 0.55, 0.54], mul(Nr, -1));
			this._kLBox(K.paint, fr, b * (HW + OV), eY - 0.08, 0, 0.05, 0.3, ZB - ZA + 0.05, TRIM, "z");
			for (const c of [ZA, ZB]) this._kBeam(K.paint, L(0, RIDGE - 0.08, c), L(b * (HW + OV), eY - 0.08, c), 0.06, 0.3, TRIM, fr.d(0, 1, 0));
			snowOn(R0, sub(R1, R0), sub(E0, R0), Nr, 14, 6, 1.6);
		}
		// a string of Christmas lights left up along the front rake: dull, dead bulbs
		{
			const BUL = [[0.55, 0.12, 0.1], [0.12, 0.4, 0.16], [0.15, 0.2, 0.55], [0.62, 0.5, 0.12], [0.5, 0.2, 0.45]];
			for (const b of [-1, 1]) {
				const P0 = L(0, RIDGE - 0.28, ZB + 0.05), P1 = L(b * (HW + OV), eY - 0.26, ZB + 0.05), n = 18;
				for (let i = 0; i <= n; i++) {
					const t = i / n, P = add(add(P0, mul(sub(P1, P0), t)), [0, -0.05 - (i % 2) * 0.035, 0]);
					if (i < n) this._kBeam(K.paint, P, add(add(P0, mul(sub(P1, P0), (i + 1) / n)), [0, -0.05 - ((i + 1) % 2) * 0.035, 0]), 0.012, 0.012, [0.08, 0.1, 0.08]);
					this._kBox(K.paint, add(P, [0, -0.04, 0]), [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.022, 0.035, 0.022, BUL[(i + (b > 0 ? 0 : 2)) % BUL.length]);
				}
			}
		}
		// shop front
		const front = face(0, 0, HW, HD, 0, 1), [Pfr, Afr, Nfr] = front, bfr = bxOn(Pfr, Afr, Nfr);
		aluWin(Pfr, Afr, Nfr, -3.0, F + 0.7, 2.1, 1.35, "N"); aluWin(Pfr, Afr, Nfr, 3.0, F + 0.7, 2.1, 1.35, "K");
		// recessed-look entrance: aluminium door + sidelight, white surround, black glass
		glass(Pfr, Nfr, 0, F + 0.05, 0.9, 2.05, "K", 0.03);
		glass(Pfr, Nfr, 0.68, F + 0.05, 0.3, 2.05, "N", 0.03);
		for (const u of [-0.49, 0.45, 0.88]) bfr(u, F + 1.1, 0.07, 2.15, 0.05, 0.06, ALU);
		bfr(0.2, F + 2.14, 1.45, 0.08, 0.05, 0.06, ALU); bfr(0.2, F + 0.04, 1.45, 0.08, 0.05, 0.06, ALU);
		bfr(0.33, F + 1.0, 0.03, 0.32, 0.1, 0.03, ALU); // pull handle
		bfr(-0.6, F + 1.16, 0.14, 2.42, 0.07, 0.1, TRIM); bfr(1.0, F + 1.16, 0.14, 2.42, 0.07, 0.1, TRIM); bfr(0.2, F + 2.34, 1.74, 0.14, 0.07, 0.1, TRIM);
		bfr(1.3, F + 1.55, 0.06, 0.32, 0.04, 0.02, [0.12, 0.12, 0.12]); // little house-number plate, numbers worn off
		// concrete steps up to the door
		const fy = Hl(0.2, HD + 0.9), rise = Math.max(0.15, F - fy), nStep = Math.max(1, Math.round(rise / 0.18)), sr = rise / nStep;
		this._kLBox(K.paint, fr, 0.2, (fy - 0.2 + F) / 2, HD + 0.45, 2.0, F - fy + 0.2, 0.9, CONC);
		for (let i = 1; i < nStep; i++) this._kLBox(K.paint, fr, 0.2, (fy - 0.2 + F - i * sr) / 2, HD + 0.9 + i * 0.3 - 0.15, 2.0, F - i * sr - fy + 0.2, 0.3, CONC);
		this._kSnow(K.snow, Pfr(-0.8, F + 0.005, 0.05), fr.d(2.0, 0, 0), fr.d(0, 0, 0.85), [0, 1, 0], 6, 2, (s, t) => (Math.abs(s - 0.5) < 0.2 ? 0.004 : 0.02 + 0.04 * t));
		// sign band: two signs bolted to the front, a few cm proud of the wall (textures applied after the kit)
		const SB = { w: 8.2, h: 0.92, y: F + 3.05, off: 0.16 }, SL = { w: 5.0, h: 0.46, y: F + 2.5, off: 0.12 };
		bfr(0, SB.y + SB.h / 2, SB.w + 0.16, SB.h + 0.16, SB.off / 2, SB.off, [0.85, 0.85, 0.82]);
		bfr(0, SL.y + SL.h / 2, SL.w + 0.1, SL.h + 0.1, SL.off / 2, SL.off, [0.15, 0.15, 0.14]);
		for (const u of [-3.4, 3.4]) bfr(u, SB.y - 0.12, 0.05, 0.3, 0.1, 0.05, IRON);
		// far side + back
		{ const [Pf, A, N] = face(0, 0, HW, HD, 1, 0); aluWin(Pf, A, N, 2.2, F + 1.3, 1.0, 0.8, "K", false); }
		{ const [Pf, A, N] = face(0, 0, HW, HD, 0, -1), bx = bxOn(Pf, A, N);
		  bx(-2.5, F + 1.05, 0.95, 2.1, 0.03, 0.05, [0.35, 0.33, 0.3]); bx(-2.5, F + 2.18, 1.15, 0.1, 0.04, 0.06, TRIM); // back delivery door
		  for (const s of [-1, 1]) bx(-2.5 + s * 0.53, F + 1.1, 0.1, 2.2, 0.04, 0.06, TRIM); }

		// ---------- the lounge (lower metal box on the side) ----------
		const Eh = F + 3.4, El = F + 3.1, wOX = (WX0 + WX1) / 2, wHW = (WX0 - WX1) / 2;
		this._kLBox(K.paint, fr, wOX, (gmin - 0.5 + F) / 2, 0, 2 * wHW, F - gmin + 0.5, 2 * WZ, (P) => CONC.map((c) => c * (0.85 + 0.2 * this._fbm(P[0] * 2, P[2] * 2))));
		for (const [nx, nz] of [[0, 1], [0, -1], [-1, 0]]) {
			const [Pf, , N] = face(wOX, 0, wHW, WZ, nx, nz), al = nz ? wHW : WZ;
			if (nz) corr([Pf(-al, nz > 0 ? El : Eh), Pf(al, nz > 0 ? Eh : El), Pf(al, y0), Pf(-al, y0)], [-al, al, al, -al], slate, N); // sloped top follows the roof
			else corr([Pf(-al, El), Pf(al, El), Pf(al, y0), Pf(-al, y0)], [-al, al, al, -al], slate, N);
		}
		for (const c of [-1, 1]) this._kLBox(K.paint, fr, WX1, (y0 + El) / 2, c * WZ, 0.12, El - y0, 0.12, TRIM, "y");
		{ // flat roof falling to the outer side, with a white fascia and a stovepipe
			const a0 = WX0, a1 = WX1 - 0.2, R0 = L(a0, Eh + 0.05, -WZ - 0.2), R1 = L(a0, Eh + 0.05, WZ + 0.2), Q1 = L(a1, El + 0.05, WZ + 0.2), Q0 = L(a1, El + 0.05, -WZ - 0.2), Nw = norm(fr.d(-(Eh - El) / (a0 - a1), 1, 0));
			this._kQuad(K.paint, [R0, R1, Q1, Q0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.28, 0.28, 0.29], Nw);
			this._kLBox(K.paint, fr, a1, El - 0.06, 0, 0.05, 0.26, 2 * WZ + 0.45, TRIM, "z");
			for (const c of [-1, 1]) this._kBeam(K.paint, L(a0, Eh - 0.06, c * (WZ + 0.2)), L(a1, El - 0.06, c * (WZ + 0.2)), 0.05, 0.26, TRIM, fr.d(0, 1, 0));
			snowOn(R0, sub(R1, R0), sub(Q0, R0), Nw, 12, 8, 2);
			const sp = L(-9.3, El + (Eh - El) * (-9.3 - WX1) / (WX0 - WX1) + 0.05, -1.6);
			this._kLog(K.paint, sp, add(sp, [0, 1.2, 0]), 0.09, () => [0.16, 0.16, 0.17], 8, 1.5, true);
			this._kLog(K.paint, add(sp, [0, 1.2, 0]), add(sp, [0, 1.32, 0]), 0.16, () => [0.22, 0.2, 0.19], 8, 1.5, true);
		}
		const LS = { u: 1.9, w: 2.0, h: 0.5, y: F + 2.45 };
		{
			const [Pf, A, N] = face(wOX, 0, wHW, WZ, 0, 1), bx = bxOn(Pf, A, N);
			bx(1.9, F + 1.03, 0.95, 2.06, 0.035, 0.05, [0.32, 0.17, 0.12]); // steel lounge door, brown
			bx(1.65, F + 1.0, 0.05, 0.2, 0.08, 0.04, ALU);
			for (const s of [-1, 1]) bx(1.9 + s * 0.54, F + 1.08, 0.1, 2.2, 0.04, 0.06, TRIM);
			bx(1.9, F + 2.2, 1.18, 0.1, 0.04, 0.06, TRIM);
			bx(LS.u, LS.y + LS.h / 2, LS.w + 0.08, LS.h + 0.08, 0.05, 0.06, [0.12, 0.1, 0.09]);
			aluWin(Pf, A, N, -0.9, F + 1.5, 0.75, 0.75, "K", false);
			// meters + conduit by the shop corner, service mast up past the roof
			for (const [u, k] of [[-2.35, 0], [-1.85, 1]]) { bx(u, F + 1.45, 0.34, 0.48, 0.1, 0.2, [0.62, 0.63, 0.62]); bx(u, F + 1.52, 0.2, 0.2, 0.22, 0.05, [0.12, 0.13, 0.14]); }
			for (const u of [-2.35, -1.85]) bx(u, F + 2.4, 0.05, 1.42, 0.08, 0.05, [0.55, 0.56, 0.55]);
			bx(-2.6, F + 3.6, 0.07, 1.6, 0.1, 0.07, [0.55, 0.56, 0.55]); bx(-2.6, F + 4.42, 0.14, 0.08, 0.13, 0.14, [0.3, 0.3, 0.3]);
			const gs = Hl(wOX + 1.9, WZ + 0.45); this._kLBox(K.paint, fr, wOX + 1.9, (gs - 0.2 + F - 0.18) / 2, WZ + 0.38, 1.3, F - 0.18 - gs + 0.2, 0.75, CONC);
		}
		{ const [Pf, A, N] = face(wOX, 0, wHW, WZ, -1, 0); aluWin(Pf, A, N, -1.6, F + 1.75, 0.9, 0.5, "K", false); aluWin(Pf, A, N, 1.6, F + 1.75, 0.9, 0.5, "K", false); }

		// ---------- left outside ----------
		{ const c = [HW + 0.55, 0, 3.2], g0 = Hl(c[0], c[2]), col = (P) => (P[1] < g0 + 0.2 ? [0.5, 0.32, 0.2] : [0.84, 0.85, 0.84]); // ice freezer against the far wall
		  this._kLBox(K.paint, fr, c[0], g0 + 0.45, c[2], 0.72, 0.9, 1.35, col, "z");
		  this._kLBox(K.paint, fr, c[0] + 0.37, g0 + 0.75, c[2], 0.02, 0.03, 1.3, [0.45, 0.46, 0.46], "z");
		  this._kSnow(K.snow, L(c[0] - 0.36, g0 + 0.91, c[2] - 0.67), fr.d(0.72, 0, 0), fr.d(0, 0, 1.34), [0, 1, 0], 3, 4, (s, t) => 0.04 + 0.03 * Math.sin(Math.PI * s) * Math.sin(Math.PI * t)); }
		for (const [a, c, lvl, k] of [[-5.4, 4.0, 0, 0], [-5.4, 4.47, 0, 1], [-5.4, 4.03, 1, 2], [-5.85, 4.4, 0, 3]]) { // drink crates by the lounge
			const g0 = Hl(a, c), cc = [[0.55, 0.14, 0.12], [0.18, 0.3, 0.5], [0.55, 0.14, 0.12], [0.62, 0.5, 0.15]][k];
			this._kLBox(K.paint, fr, a, g0 + 0.15 + lvl * 0.3, c, 0.42, 0.29, 0.45, cc);
			if (lvl === 1 || k === 3) this._kSnow(K.snow, L(a - 0.21, g0 + 0.3 + lvl * 0.3, c - 0.22), fr.d(0.42, 0, 0), fr.d(0, 0, 0.45), [0, 1, 0], 2, 2, () => 0.04);
		}
		{ const a = HW + 0.9, c = -1.8, g0 = Hl(a, c), cw = 0.7, cd = 1.5, ch = 1.45; // propane cage
		  for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this._kLBox(K.paint, fr, a + p * cw / 2, g0 + ch / 2, c + q * cd / 2, 0.05, ch, 0.05, IRON, "y");
		  for (const y of [0.05, ch / 2, ch]) { for (const q of [-1, 1]) this._kLBox(K.paint, fr, a, g0 + y, c + q * cd / 2, cw, 0.04, 0.04, IRON); for (const p of [-1, 1]) this._kLBox(K.paint, fr, a + p * cw / 2, g0 + y, c, 0.04, 0.04, cd, IRON, "z"); }
		  for (let i = -1; i <= 1; i++) { const P0 = L(a, g0 + 0.06, c + i * 0.45); this._kLog(K.paint, P0, add(P0, [0, 1.15, 0]), 0.17, () => [0.82, 0.82, 0.8], 10, 1.5, true); }
		  this._kSnow(K.snow, L(a - cw / 2, g0 + ch + 0.02, c - cd / 2), fr.d(cw, 0, 0), fr.d(0, 0, cd), [0, 1, 0], 2, 4, () => 0.035); }
		{ const a = WX1 - 0.9, c = -1.6, g0 = Hl(a, c), P0 = L(a, g0 + 0.95, c - 0.85), P1 = L(a, g0 + 0.95, c + 0.85); // oil tank behind the lounge
		  this._kLog(K.paint, P0, P1, 0.52, (P) => { const k = 0.9 + 0.1 * this._fbm(P[0] * 4, P[1] * 4); return [0.36 * k, 0.42 * k, 0.36 * k]; }, 12, 1.5, true);
		  this._kLog(K.paint, add(P0, mul(norm(sub(P1, P0)), 0.02)), P0, 0.52, () => [0.33, 0.38, 0.33], 12, 1.5, true);
		  for (const q of [-0.55, 0.55]) for (const p of [-0.3, 0.3]) this._kLBox(K.paint, fr, a + p, g0 + 0.25, c + q, 0.06, 0.5, 0.06, IRON, "y"); }

		// corrugated siding gets its own material (ribbed texture, tinted per vertex)
		const corrK = K.corr; delete K.corr;
		this._finishKit(K);
		if (corrK.i.length) {
			let m = this._mats.t_corr;
			if (!m) {
				m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; m.useMetalness = true; m.metalness = 0.15; m.gloss = 0.35;
				m.diffuseMap = this._canvasTex("corrugated", 256, 64, (g, w, h) => {
					const ribs = 6;
					for (let x = 0; x < w; x++) { const t = (x / w) * ribs, f = 0.5 + 0.5 * Math.cos(t * Math.PI * 2), v = Math.round(150 + 80 * f + (f > 0.9 ? 20 : 0)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); }
					let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
					for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,70,50,${0.04 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 4 + r() * 30); } // streaks
				});
				m.update(); this._mats.t_corr = m;
			}
			this._finishGroup(corrK, m, "storeSiding");
		}
		// signs: canvas textures on quads (unlit; just a touch of emissive so they read in the blue hour)
		const sign = (key, W, H, paint, Pf, u, yb, w, h, off) => {
			const tex = this._canvasTex(key, W, H, paint);
			let m = this._mats["t_" + key];
			if (!m) { m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = tex; m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = tex; m.emissiveIntensity = 0.12; m.cull = pc.CULLFACE_NONE; m.useMetalness = true; m.metalness = 0; m.gloss = 0.3; m.update(); this._mats["t_" + key] = m; }
			this._quadMesh([Pf(u - w / 2, yb + h, off), Pf(u + w / 2, yb + h, off), Pf(u + w / 2, yb, off), Pf(u - w / 2, yb, off)], m, key);
		};
		const grime = (g, w, h, seed) => {
			let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			const vg = g.createLinearGradient(0, 0, 0, h); vg.addColorStop(0, "rgba(40,35,25,0.05)"); vg.addColorStop(1, "rgba(40,35,25,0.25)"); g.fillStyle = vg; g.fillRect(0, 0, w, h);
			for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,50,35,${0.05 + r() * 0.12})`; g.fillRect(r() * w, r() * h * 0.5, 2 + r() * 6, h * (0.2 + r() * 0.6)); }
			for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.08})`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 10, 0, 7); g.fill(); }
		};
		sign("storeSignMain", 2048, 230, (g, w, h) => {
			const P1 = 400, P2 = 1650;
			g.fillStyle = "#7E1F1A"; g.fillRect(0, 0, P1, h);
			g.fillStyle = "#F1E9D2"; g.fillRect(P1, 0, P2 - P1, h);
			const og = g.createLinearGradient(P2, 0, w, h); og.addColorStop(0, "#D9762B"); og.addColorStop(1, "#B9521C"); g.fillStyle = og; g.fillRect(P2, 0, w - P2, h);
			g.fillStyle = "#2A2A2A"; g.fillRect(P1 - 4, 0, 8, h); g.fillRect(P2 - 4, 0, 8, h);
			g.textAlign = "center"; g.textBaseline = "middle";
			g.fillStyle = "#F3EEE2"; g.font = "bold 104px Arial Black, Arial, sans-serif"; g.fillText("BEER", P1 / 2, h / 2 + 6);
			g.fillStyle = "#1B1B1B"; g.textAlign = "left";
			const f1 = "italic bold 128px Georgia, 'Times New Roman', serif", f2 = "italic 112px 'Brush Script MT', 'Segoe Script', cursive";
			g.font = f1; const w1 = g.measureText("Hollett's").width; g.font = f2; const w2 = g.measureText("Superette").width;
			const sc = Math.min(1, (P2 - P1 - 120) / (w1 + w2 + 50)), x0 = (P1 + P2) / 2 - (w1 + w2 + 50) * sc / 2;
			g.save(); g.translate(x0, h / 2 + 8); g.scale(sc, 1);
			g.font = f1; g.fillText("Hollett's", 0, 0); g.font = f2; g.fillText("Superette", w1 + 50, 6);
			g.restore(); g.textAlign = "center";
			g.fillStyle = "#FFF6E8"; g.font = "bold 84px Arial Black, Arial, sans-serif"; g.fillText("LOTTO", (P2 + w) / 2, h / 2 + 4);
			grime(g, w, h, 4242);
		}, Pfr, 0, SB.y, SB.w, SB.h, SB.off + 0.003);
		sign("storeSignLow", 1536, 140, (g, w, h) => {
			g.fillStyle = "#1F3A2C"; g.fillRect(0, 0, w, h);
			g.strokeStyle = "#D9CFA8"; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
			g.fillStyle = "#E9DFBE"; g.textAlign = "center"; g.textBaseline = "middle";
			g.font = "bold 54px Georgia, 'Times New Roman', serif"; g.fillText("GROCERIES  ·  BEER, WINE & SPIRITS", w / 2, h / 2 + 4);
			grime(g, w, h, 777);
		}, Pfr, 0, SL.y, SL.w, SL.h, SL.off + 0.003);
		const [Pl] = face(wOX, 0, wHW, WZ, 0, 1);
		sign("storeSignLounge", 512, 128, (g, w, h) => {
			g.fillStyle = "#2B211C"; g.fillRect(0, 0, w, h);
			g.fillStyle = "#E7D7AE"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 78px Georgia, 'Times New Roman', serif"; g.fillText("LOUNGE", w / 2, h / 2 + 4);
			grime(g, w, h, 99);
		}, Pl, LS.u, LS.y, LS.w, LS.h, 0.085);

		// colliders: shop, lounge, steps
		const box = (a, y, c, hx, hy, hz) => {
			const e = new pc.Entity("storeCollider"); this._root.addChild(e);
			const P = L(a, y, c); e.setLocalPosition(P[0], P[1], P[2]); e.setLocalEulerAngles(0, yaw, 0);
			e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(hx, hy, hz) }); e.addComponent("rigidbody", { type: "static" });
		};
		box(0, (gmin + E) / 2, 0, HW, (E - gmin) / 2, HD);
		box(wOX, (gmin + Eh) / 2, 0, wHW, (Eh - gmin) / 2, WZ);
		box(0.2, (fy - 0.2 + F) / 2, HD + 0.45, 1.0, (F - fy + 0.2) / 2, 0.45);
		for (let i = 1; i < nStep; i++) box(0.2, (fy - 0.2 + F - i * sr) / 2, HD + 0.9 + i * 0.3 - 0.15, 1.0, (F - i * sr - fy + 0.2) / 2, 0.15);
		return { F, E, RIDGE };
	}
	// (previous house-style store, no longer called; kept only until it is cleaned out)
	// the church is its own model (entity at world 106, 1.45, -15). once it has loaded: lay snow on its roof
	// (built from the model's own upward-facing triangles) and pin a note to the front door that opens when clicked
	_dressChurch(token, tries = 0) {
		if (token !== this._buildToken || !this._root) return;
		const W = [106, 1.45, -15];
		let church = null;
		const find = (e) => {
			if (church || e === this._root) return;
			const p = e.getPosition?.();
			if (p && e !== this.app.root && Math.abs(p.x - W[0]) < 0.05 && Math.abs(p.y - W[1]) < 0.05 && Math.abs(p.z - W[2]) < 0.05) { church = e; return; }
			for (const c of e.children || []) find(c);
		};
		find(this.app.root);
		const mis = [];
		const collect = (e) => { for (const mi of (e.render?.meshInstances || e.model?.meshInstances || [])) mis.push(mi); for (const c of e.children || []) collect(c); };
		if (church) collect(church);
		if (!mis.length) { if (tries < 60) this._churchTimer = setTimeout(() => this._dressChurch(token, tries + 1), 1000); else this.warn?.("church model not found"); return; }
		let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], top = null;
		for (const mi of mis) {
			const a = mi.aabb, lo = a.getMin(), hi = a.getMax();
			mn = [Math.min(mn[0], lo.x), Math.min(mn[1], lo.y), Math.min(mn[2], lo.z)]; mx = [Math.max(mx[0], hi.x), Math.max(mx[1], hi.y), Math.max(mx[2], hi.z)];
			if (!top || hi.y > top[1]) top = [a.center.x, hi.y, a.center.z];
		}
		const o = this.entity.getPosition(), L = (P) => [P[0] - o.x, P[1] - o.y, P[2] - o.z];
		const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, dx = top[0] - cx, dz = top[2] - cz;
		const front = Math.abs(dx) > Math.abs(dz) && Math.abs(dx) > 0.5 ? [Math.sign(dx), 0] : [0, Math.abs(dz) > 0.5 ? Math.sign(dz) : 1];
		const rb = this.app.systems.rigidbody;
		// door: ground in front of it (ray down), then the door surface at chest height (ray in)
		const ex = front[0] ? (front[0] > 0 ? mx[0] : mn[0]) : top[0], ez = front[1] ? (front[1] > 0 ? mx[2] : mn[2]) : top[2];
		let floorY = mn[1], door = null;
		try {
			const down = rb?.raycastFirst(new pc.Vec3(ex + front[0] * 0.6, mx[1] - 2, ez + front[1] * 0.6), new pc.Vec3(ex + front[0] * 0.6, mn[1] - 4, ez + front[1] * 0.6));
			if (down) floorY = down.point.y;
			const y = floorY + 1.5, hit = rb?.raycastFirst(new pc.Vec3(ex + front[0] * 3, y, ez + front[1] * 3), new pc.Vec3(ex - front[0] * 3, y, ez - front[1] * 3));
			if (hit) door = [hit.point.x, y, hit.point.z];
		} catch (e) {}
		if (!door) door = [ex, floorY + 1.5, ez];
		if (front[0]) door[2] = top[2]; else door[0] = top[0];
		const K = this._newKit();
		try { this._churchRoofSnow(K, mis, floorY + 4.2, o); } catch (err) { this.warn?.("church roof snow: " + err); }
		try { this._finishKit(K); } catch (err) { this.warn?.("church kit: " + err); }
		try { this._churchNote(L(door), front); } catch (err) { this.warn?.("church note: " + err); }
	}
	// snow layer over the roof: every model triangle facing up (and above the eaves line) is lifted along its normal
	// by a drifting thickness, with a skirt down its open edges so it reads as a layer, not a floating sheet
	_churchRoofSnow(K, mis, minY, o) {
		const { add, mul, sub, cross, norm } = ResettlingBlockout.KV, S = K.snow;
		const col = (P) => { const k = .9 + .1 * this._fbm(P[0] * 1.3 + 7, P[2] * 1.3); return [.93 * k, .96 * k, k]; };
		let budget = 30000;
		for (const mi of mis) {
			const mesh = mi.mesh; if (!mesh?.getPositions) continue;
			const pos = [], idx = [];
			mesh.getPositions(pos); mesh.getIndices(idx);
			const n = pos.length / 3; if (!n) continue;
			const ind = idx.length ? idx : [...Array(n).keys()];
			const M = mi.node.getWorldTransform(), v = new pc.Vec3(), Wp = new Array(n), nrm = [];
			try { mesh.getNormals?.(nrm); } catch (e) {}
			const Wn = nrm.length === pos.length ? new Array(n) : null;
			for (let i = 0; i < n; i++) {
				M.transformPoint(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), v); Wp[i] = [v.x - o.x, v.y - o.y, v.z - o.z];
				if (Wn) { M.transformVector(v.set(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]), v); Wn[i] = norm([v.x, v.y, v.z]); }
			}
			const vn = new Map(), tris = [];
			for (let t = 0; t + 2 < ind.length && budget > 0; t += 3) {
				const a = ind[t], b = ind[t + 1], c = ind[t + 2], A = Wp[a], B = Wp[b], C = Wp[c];
				let N = cross(sub(B, A), sub(C, A)); const area = Math.hypot(...N); if (area < 1e-6) continue; N = mul(N, 1 / area);
				if (Wn) { const sn = add(add(Wn[a], Wn[b]), Wn[c]); if (N[0] * sn[0] + N[1] * sn[1] + N[2] * sn[2] < 0) N = mul(N, -1); } // trust the model's own normals for which way is out
				else if (N[1] < 0) continue;
				if (N[1] < 0.42 || (A[1] + B[1] + C[1]) / 3 + o.y < minY) continue;
				tris.push([a, b, c]); budget--;
				for (const k of [a, b, c]) { const q = vn.get(k) || [0, 0, 0]; vn.set(k, add(q, N)); }
			}
			if (!tris.length) continue;
			const lifted = new Map(), id = (k) => {
				if (lifted.has(k)) return lifted.get(k);
				const P = Wp[k], N = norm(vn.get(k)), th = 0.05 + 0.13 * this._fbm(P[0] * 0.7 + 3, P[2] * 0.7 - 2);
				const Q = add(P, mul(N, th)); const r = this._kv(S, Q, [Q[0] * 0.8, Q[2] * 0.8], col(Q)); lifted.set(k, r); return r;
			};
			const edges = new Map();
			for (const [a, b, c] of tris) {
				this._kf(S, [id(a), id(b), id(c)], [0, 1, 0]);
				for (const [p, q] of [[a, b], [b, c], [c, a]]) { const key = p < q ? p + "_" + q : q + "_" + p; edges.set(key, edges.has(key) ? null : [p, q]); }
			}
			for (const e of edges.values()) { // open edges: drop a skirt back to the roof
				if (!e) continue;
				const [p, q] = e, P0 = Wp[p], P1 = Wp[q], out = norm(cross(sub(P1, P0), [0, 1, 0]));
				const s0 = this._kv(S, P0, [P0[0] * 0.8, P0[2] * 0.8], [0.82, 0.86, 0.92]), s1 = this._kv(S, P1, [P1[0] * 0.8, P1[2] * 0.8], [0.82, 0.86, 0.92]);
				this._kf(S, [id(p), id(q), s1, s0], out);
			}
		}
	}
	// a handwritten note pinned to the door; click it to read
	_churchNote(D, front) {
		const tex = this._canvasTex("churchNote", 720, 960, (g, w, h) => {
			g.fillStyle = "#F2EEE2"; g.fillRect(0, 0, w, h);
			const vg = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(110,90,55,0.22)");
			g.fillStyle = vg; g.fillRect(0, 0, w, h);
			g.strokeStyle = "rgba(90,120,170,0.35)"; g.lineWidth = 2;
			for (let y = 150; y < h - 40; y += 52) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
			g.strokeStyle = "rgba(190,80,80,0.35)"; g.beginPath(); g.moveTo(92, 0); g.lineTo(92, h); g.stroke();
			const hand = (sz) => `${sz}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
			g.fillStyle = "#1C2433"; g.textBaseline = "alphabetic";
			const lines = [["To our parish family,", 40, 140], ["", 0, 0],
				["The last service in this church", 32, 244], ["was held on December 16th.", 32, 296],
				["We are resettling too.", 32, 400], ["Thank you for every Sunday.", 32, 452],
				["For baptism, marriage and", 32, 556], ["burial records, call the", 32, 608], ["minister at", 32, 660],
				["God keep you all.", 34, 816]];
			for (const [t, sz, y] of lines) if (t) { g.font = hand(sz); g.fillText(t, 110, y); }
			g.font = hand(32); g.fillText("(709) 629-3184", 300, 660);
			// the number blacked out with a marker: a solid bar just over it, slightly uneven edges
			const tw = g.measureText("(709) 629-3184").width;
			let s = 9091; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
			g.fillStyle = "#0C0C0E"; g.fillRect(292, 630, tw + 16, 40);
			g.strokeStyle = "#0C0C0E"; g.lineCap = "round"; g.lineWidth = 7;
			for (const y of [632, 668]) { g.beginPath(); g.moveTo(294, y + (r() - 0.5) * 3); for (let x = 300; x <= 300 + tw + 8; x += 14) g.lineTo(x, y + (r() - 0.5) * 4); g.stroke(); }
			// water stain + a crease, and the tack
			g.fillStyle = "rgba(140,115,70,0.12)"; g.beginPath(); g.ellipse(w * 0.78, h * 0.2, 90, 70, 0.4, 0, 7); g.fill();
			g.strokeStyle = "rgba(0,0,0,0.07)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.48); g.lineTo(w, h * 0.5); g.stroke();
			g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.arc(w / 2 + 4, 44, 13, 0, 7); g.fill();
			g.fillStyle = "#9A9A96"; g.beginPath(); g.arc(w / 2, 40, 13, 0, 7); g.fill();
		});
		let m = this._mats.t_churchNote;
		if (!m) { m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = tex; m.useMetalness = true; m.metalness = 0; m.gloss = 0.2; m.cull = pc.CULLFACE_NONE; m.update(); this._mats.t_churchNote = m; }
		// quad on the left door leaf, slightly tilted, 3 cm off the door
		const along = front[0] ? [0, 0, -front[0]] : [front[1], 0, 0], N = [front[0], 0, front[1]];
		const C = [D[0] + N[0] * 0.03 - along[0] * 0.35, D[1], D[2] + N[2] * 0.03 - along[2] * 0.35];
		const NW = 0.3, NH = 0.4, rot = -0.04, P = (u, v) => { const uu = u * Math.cos(rot) - v * Math.sin(rot), vv = u * Math.sin(rot) + v * Math.cos(rot); return [C[0] + along[0] * uu, C[1] + vv, C[2] + along[2] * uu]; };
		this._quadMesh([P(-NW / 2, NH / 2), P(NW / 2, NH / 2), P(NW / 2, -NH / 2), P(-NW / 2, -NH / 2)], m, "churchNote", [[0, 0], [1, 0], [1, 1], [0, 1]]);
		const hit = new pc.Entity("churchNoteHit"); this._root.addChild(hit);
		hit.setLocalPosition(C[0], C[1], C[2]); hit.setLocalEulerAngles(0, front[0] ? 90 : 0, 0);
		hit.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(0.2, 0.24, 0.03) });
		hit.addComponent("rigidbody", { type: "static" });
		(this._extraNotes = this._extraNotes || []).push({ hit, tex });
		this._initNoticeClick();
		return C;
	}
	// the all-grade school: a long flat-roofed prefab from the 70s, sage-green ribbed siding, red bands under and over the windows,
	// red fascia, wooden steps up to the door. closed: some windows boarded, the name missing letters, snow on the roof, the swings gone
	_buildSchool() {
		const S = this._school; if (!S) return;
		const K = this._newKit(); K.corr = { p: [], n: [], uv: [], c: [], i: [] };
		const { add, mul } = ResettlingBlockout.KV;
		let sd = 4471; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		const fr = this._kFrame(S.x, S.z, 180), LEN = 22, DEP = 9, F0 = S.y + 0.55, WH = 3.3, TOP = F0 + WH;
		const GREEN = [0.5, 0.6, 0.55], RED = [0.55, 0.16, 0.13], WHITE = [0.88, 0.88, 0.85], CONC = [0.62, 0.62, 0.6];
		const fade = (c) => { const k = 0.85 + rnd() * 0.2; return c.map((v) => Math.min(1, v * k + 0.04)); };
		const panel = (P0, A, N, w, y0, y1, col) => { // ribbed siding panel: base point on the wall line, along A, outward N
			const a = add(P0, [0, y0, 0]), b = add(add(P0, mul(A, w)), [0, y0, 0]), c = [b[0], P0[1] + y1, b[2]], d = [a[0], P0[1] + y1, a[2]], u0 = (P0[0] + P0[2]) / 0.6;
			this._kQuad(K.corr, [a, b, c, d], [[u0, 0], [u0 + w / 0.6, 0], [u0 + w / 0.6, (y1 - y0) / 2], [u0, (y1 - y0) / 2]], col, N);
		};
		// walls: front (local +z, faces the road), back, two ends. front + back get the window bays
		const walls = [
			{ o: fr.p(LEN / 2, 0, DEP / 2), A: fr.d(-1, 0, 0), N: fr.Z, len: LEN, wins: true, front: true },
			{ o: fr.p(-LEN / 2, 0, -DEP / 2), A: fr.d(1, 0, 0), N: mul(fr.Z, -1), len: LEN, wins: true },
			{ o: fr.p(LEN / 2, 0, -DEP / 2), A: fr.d(0, 0, 1), N: fr.X, len: DEP },
			{ o: fr.p(-LEN / 2, 0, DEP / 2), A: fr.d(0, 0, -1), N: mul(fr.X, -1), len: DEP, name: true },
		];
		const W0 = 0.85, W1 = 2.45, BW = 1.6; // window sill / head above the floor, bay width
		let boardN = 0;
		for (const w of walls) {
			const base = [w.o[0], F0, w.o[2]], nb = Math.round(w.len / BW), bw = w.len / nb;
			this._kQuad(K.paint, [add(base, [0, -0.6, 0]), add(add(base, mul(w.A, w.len)), [0, -0.6, 0]), add(add(base, mul(w.A, w.len)), [0, 0.02, 0]), add(base, [0, 0.02, 0])].map((P) => add(P, mul(w.N, -0.03))), [[0, 0], [1, 0], [1, 1], [0, 1]], CONC, w.N); // concrete skirt
			for (let k = 0; k < nb; k++) {
				const P0 = add(base, mul(w.A, k * bw)), door = w.front && (k === 3 || k === 4), win = w.wins && !door && k % 2 === 1;
				if (door) { if (k === 3) { // recessed entry: dark red door, white frame
					const D0 = add(P0, mul(w.A, 0.55)), D1 = add(P0, mul(w.A, bw * 2 - 0.55)), dw = bw * 2 - 1.1;
					panel(P0, w.A, w.N, 0.55, 0, WH, fade(GREEN)); panel(add(P0, mul(w.A, bw * 2 - 0.55)), w.A, w.N, 0.55, 0, WH, fade(GREEN)); panel(D0, w.A, w.N, dw, 2.2, WH, fade(RED));
					const inn = (P, y) => add(add(P, [0, y, 0]), mul(w.N, -0.35));
					this._kQuad(K.paint, [inn(D0, 0), inn(D1, 0), inn(D1, 2.2), inn(D0, 2.2)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.42, 0.12, 0.1], w.N);
					for (const [P, s2] of [[D0, 1], [D1, -1]]) this._kQuad(K.paint, [add(P, [0, 0, 0]), add(P, [0, 2.2, 0]), inn(P, 2.2), inn(P, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.7, 0.7, 0.68], mul(w.A, s2));
					this._kQuad(K.ply, [inn(add(D0, mul(w.A, 0.15)), 0.7), inn(add(D1, mul(w.A, -0.15)), 0.7), inn(add(D1, mul(w.A, -0.15)), 1.5), inn(add(D0, mul(w.A, 0.15)), 1.5)].map((P) => add(P, mul(w.N, 0.03))), [[0, 0], [1, 0], [1, 0.5], [0, 0.5]], [1, 1, 1], w.N); // board nailed across the door
					w.doorAt = mul(add(D0, D1), 0.5); }
					continue; }
				if (!win) { panel(P0, w.A, w.N, bw, 0, WH, fade(GREEN)); continue; }
				panel(P0, w.A, w.N, bw, 0, W0, fade(RED)); panel(P0, w.A, w.N, bw, W1, WH, fade(RED));
				const m = 0.14, a = add(P0, mul(w.A, m)), b = add(P0, mul(w.A, bw - m)), O = (P, y, o = 0) => add(add(P, [0, y, 0]), mul(w.N, o));
				panel(P0, w.A, w.N, m, W0, W1, fade(RED)); panel(b, w.A, w.N, m, W0, W1, fade(RED));
				const boarded = (k + (w.front ? 0 : 3)) % 5 === 0 || rnd() < 0.18;
				if (boarded) { boardN++; this._kQuad(K.ply, [O(a, W0, 0.03), O(b, W0, 0.03), O(b, W1, 0.03), O(a, W1, 0.03)], [[0, 0], [1, 0], [1, 1.2], [0, 1.2]], [1, 1, 1], w.N); }
				else this._kQuad(K.win, [O(a, W0, -0.06), O(b, W0, -0.06), O(b, W1, -0.06), O(a, W1, -0.06)], [[0, 0], [1, 0], [1, 1], [0, 1]], rnd() < 0.25 ? [0.45, 0.45, 0.48] : [0.85, 0.85, 0.85], w.N);
				for (const [P, Q] of [[O(a, W0), O(b, W0)], [O(a, W1), O(b, W1)], [O(a, W0), O(a, W1)], [O(b, W0), O(b, W1)], [O(mul(add(a, b), 0.5), W0), O(mul(add(a, b), 0.5), W1)]]) this._kBeam(K.paint, add(P, mul(w.N, 0.02)), add(Q, mul(w.N, 0.02)), 0.07, 0.06, WHITE, w.N);
			}
			if (w.name) { // the name on the end wall, toward the road: cream letters, two of them gone (the ghost of the paint still there)
				const C = add(add(base, mul(w.A, w.len / 2)), mul(w.N, 0.04)), Pf = (u, y) => add(add(C, mul(w.A, -u)), [0, y, 0]);
				const tex = this._canvasTex("schoolName", 1024, 256, (g, W, H) => {
					g.clearRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 92px Arial, Helvetica, sans-serif";
					const lines = [["ST. BRENDAN'S", 70], ["ALL-GRADE", 190]], gone = { "0,6": 1, "1,4": 1 };
					for (const [li, [t, y]] of lines.entries()) { const tw = g.measureText(t).width; let x = W / 2 - tw / 2;
						for (let ci = 0; ci < t.length; ci++) { const ch = t[ci], cw = g.measureText(ch).width; g.textAlign = "left";
							if (gone[li + "," + ci]) { g.strokeStyle = "rgba(230,225,205,0.35)"; g.lineWidth = 3; g.strokeText(ch, x, y); }
							else { g.fillStyle = "#EDE6CF"; g.fillText(ch, x, y); g.fillStyle = "rgba(120,90,60,0.25)"; g.fillRect(x, y + 20, cw, 18); }
							x += cw; } }
				}, true);
				let mt = this._mats.t_schoolName;
				if (!mt) { mt = new pc.StandardMaterial(); mt.diffuseMap = tex; mt.opacityMap = tex; mt.opacityMapChannel = "a"; mt.alphaTest = 0.3; mt.cull = pc.CULLFACE_NONE; mt.useMetalness = true; mt.metalness = 0; mt.gloss = 0.3; mt.update(); this._mats.t_schoolName = mt; }
				this._quadMesh([Pf(-2.6, 2.9), Pf(2.6, 2.9), Pf(2.6, 1.6), Pf(-2.6, 1.6)], mt, "schoolName");
			}
		}
		// flat roof: red fascia all round, a bit of it hanging loose at one corner, snow lying flat on top
		const fas = (P, Q, N, drop = 0) => { this._kQuad(K.corr, [add(P, mul(N, 0.15)), add(Q, mul(N, 0.15)), add(add(Q, mul(N, 0.15)), [0, 0.5, 0]), add(add(P, mul(N, 0.15)), [0, 0.5 - drop, 0])].map((V, i) => i === 0 ? add(V, [0, -drop, 0]) : V), [[0, 0], [Math.hypot(Q[0] - P[0], Q[2] - P[2]) / 0.6, 0], [Math.hypot(Q[0] - P[0], Q[2] - P[2]) / 0.6, 0.25], [0, 0.25]], fade(RED), N); };
		const c = [fr.p(LEN / 2, TOP - 0.05, DEP / 2), fr.p(-LEN / 2, TOP - 0.05, DEP / 2), fr.p(-LEN / 2, TOP - 0.05, -DEP / 2), fr.p(LEN / 2, TOP - 0.05, -DEP / 2)];
		fas(c[0], c[1], fr.Z); fas(c[2], c[3], mul(fr.Z, -1)); fas(c[3], c[0], fr.X); fas(c[1], c[2], mul(fr.X, -1), 0.0);
		this._kBeam(K.corr, add(fr.p(-LEN / 2 + 0.1, TOP - 0.5, -DEP / 2), mul(fr.Z, -0.2)), add(fr.p(-LEN / 2 + 2.4, TOP - 1.4, -DEP / 2), mul(fr.Z, -0.35)), 0.03, 0.45, fade(RED), fr.Z); // fascia torn loose, hanging
		this._kLBox(K.paint, fr, 0, TOP + 0.2, 0, LEN + 0.25, 0.25, DEP + 0.25, [0.3, 0.29, 0.28]);
		this._kSnow(K.snow, fr.p(-LEN / 2 + 0.05, TOP + 0.33, -DEP / 2 + 0.05), fr.d(LEN - 0.1, 0, 0), fr.d(0, 0, DEP - 0.1), [0, 1, 0], 22, 9, (a, b, B) => 0.12 + 0.12 * this._fbm(B[0] * 0.3, B[2] * 0.3));
		this._kLBox(K.paint, fr, 4, TOP + 0.55, -1.5, 1.2, 0.5, 0.9, [0.55, 0.55, 0.53]); // rooftop vent box
		// the steps up to the door: red-painted wood, railings, a landing
		{ const D = walls[0].doorAt, sx = 0.0, fr2 = this._kFrame(D[0], D[2], 180), Lz = 0.3, h = F0 - S.y, n = 4, WD = [0.5, 0.18, 0.14];
		  this._kLBox(K.wood, fr2, sx, F0 - 0.05, 0.9, 2.6, 0.1, 1.4, WD); // landing
		  for (const x of [-1.2, 1.2]) for (const z of [0.3, 1.5]) this._kLBox(K.wood, fr2, x, S.y + (F0 - S.y) / 2 - 0.1, z, 0.1, F0 - S.y + 0.1, 0.1, WD, "y");
		  for (let i = 0; i < n; i++) { const y = F0 - (i + 1) * h / (n + 1), z = 1.6 + (i + 0.5) * Lz; this._kLBox(K.wood, fr2, sx, y, z, 1.5, 0.06, Lz, WD); }
		  for (const x of [-0.8, 0.8]) { this._kBeam(K.wood, fr2.p(x, F0 + 0.9, 1.6), fr2.p(x, S.y + 0.95, 1.6 + (n + 0.5) * Lz), 0.05, 0.05, WD); for (const z of [1.6, 1.6 + (n + 0.5) * Lz]) this._kLBox(K.wood, fr2, x, (z < 2 ? F0 : S.y) + 0.45, z, 0.06, 0.95, 0.06, WD, "y"); }
		  for (const x of [-1.25, 1.25]) { this._kBeam(K.wood, fr2.p(x, F0 + 0.95, 0.25), fr2.p(x, F0 + 0.95, 1.6), 0.05, 0.05, WD); this._kLBox(K.wood, fr2, x, F0 + 0.47, 1.6, 0.06, 0.95, 0.06, WD, "y"); }
		  this._kSnow(K.snow, fr2.p(-1.3, F0 + 0.01, 0.2), fr2.d(2.6, 0, 0), fr2.d(0, 0, 1.4), [0, 1, 0], 5, 3, (a, b, B) => 0.04 + 0.05 * this._fbm(B[0] * 2, B[2] * 2));
		}
		// the yard: the swing frame with the swings taken down, a flagpole with nothing on it, a basketball post with the hoop gone
		{ const sw = this._kFrame(S.x + 6, S.z + 8.2, 10), y = this._H(S.x + 6, S.z + 8.2), RUST = [0.42, 0.26, 0.18];
		  for (const s2 of [-1, 1]) for (const z of [-0.8, 0.8]) this._kLog(K.paint, sw.p(s2 * 1.9, y - 0.2, z), sw.p(s2 * 1.9, y + 2.3, 0), 0.04, () => RUST, 6);
		  this._kLog(K.paint, sw.p(-2.0, y + 2.32, 0), sw.p(2.0, y + 2.32, 0), 0.05, () => RUST, 6);
		  for (const x of [-0.8, 0.8]) this._kLog(K.paint, sw.p(x, y + 2.3, 0), sw.p(x + 0.05, y + 1.7, 0.08), 0.008, () => [0.3, 0.28, 0.27], 4); // a bit of chain left
		  const fx = S.x - 9, fz = S.z - 6.8, fy = this._H(fx, fz); this._kLog(K.paint, [fx, fy - 0.3, fz], [fx + 0.25, fy + 7.5, fz + 0.1], 0.05, () => [0.7, 0.7, 0.7], 6);
		  const bx2 = S.x - 4, bz = S.z + 8.5, by = this._H(bx2, bz); this._kLog(K.paint, [bx2, by - 0.3, bz], [bx2, by + 3.2, bz], 0.06, () => RUST, 6);
		  this._kLBox(K.paint, this._kFrame(bx2, bz, 190), 0, by + 3.25, 0.35, 1.2, 0.8, 0.04, [0.82, 0.82, 0.8]); }
		const corrK = K.corr; delete K.corr;
		this._finishKit(K);
		let m = this._mats.t_corr;
		if (!m) { m = new pc.StandardMaterial(); m.diffuse = new pc.Color(1, 1, 1); m.diffuseVertexColor = true; m.useMetalness = true; m.metalness = 0.15; m.gloss = 0.35;
			m.diffuseMap = this._canvasTex("corrugated", 256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const t = (x / w) * 6, f = 0.5 + 0.5 * Math.cos(t * Math.PI * 2), v = Math.round(150 + 80 * f); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
			m.update(); this._mats.t_corr = m; }
		this._finishGroup(corrK, m, "schoolSiding");
		const e = new pc.Entity("schoolCol"); this._root.addChild(e); e.setLocalPosition(S.x, F0 + WH / 2 - 0.3, S.z);
		e.addComponent("collision", { type: "box", halfExtents: new pc.Vec3(LEN / 2, WH / 2 + 0.3, DEP / 2) }); e.addComponent("rigidbody", { type: "static" });
	}
	_sec_landmarks() {
		const P = this._P;
		// ALONG THE SHORE ROAD: shop, hall, church + graveyard, lighthouse
		try { this._buildStore(0, -4.2, 180); } catch (err) { this.warn?.("store: " + err); this._house(P.grass, 0, -6, 7, 5, 6); } // general store + lounge
		try { this._buildSaltbox(15, -26, 0); } catch (err) { this.warn?.("saltbox house: " + err); this._house(P.fog, 15, -26, 10, 6, 9); } // outport saltbox
		try { this._buildSchool(); } catch (err) { this.warn?.("school: " + err); }
		// Church is a separate 3D model; grade the cemetery details against the existing terrain.
		this._buildCemetery();
		clearTimeout(this._churchTimer); { const tk = this._buildToken; this._churchTimer = setTimeout(() => this._dressChurch(tk), 400); }
		try { this._buildLighthouse(60, 4, 32.7); } catch (err) { // lighthouse on its point (dark: nobody keeps the light now)
			this.warn?.("lighthouse: " + err); const ly = this._H(60, 4);
			this._shape("cylinder", P.white, 60, ly + 5, 4, 3, 10, 3, 0, true); this._shape("cylinder", P.red, 60, ly + 11, 4, 3.4, 2, 3.4);
		}

		// trees: groves of fir and black spruce on the back hills and round the house, tuckamore by the sea, a few birches + snags
		try { this._buildTrees(); } catch (err) { this.warn?.("trees: " + err); }
	}
}
export class ResettlingLandmarks extends ArrivalScript {
	static scriptName = "resettlingLandmarks";
	initialize() {
		const R = (globalThis.__resettling = globalThis.__resettling || { pending: [] });
		this._reg = { name: "landmarks", deps: ["village"], build: "_sec_landmarks", attach: (cls) => {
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
