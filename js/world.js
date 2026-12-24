'use strict';
// Floating isles, bridges, scenery and the sky. All geometry is generated.
const THEMES = [
  { grass: ['#8fd06a', '#79c25e', '#a5da72'], path: '#f3d9a4', rock: ['#b07a5a', '#8d5c4a'], sky: ['#ffd9b0', '#7fd0c8'], cloud: ['#fff4e2', '#5fbcb8'], sun: '#fff0d0', leaf: ['#ff9d5c', '#ffb81f', '#f47c5d'], hemi: ['#fff2dc', '#7fb8a8'] },
  { grass: ['#5fb85a', '#4aa653', '#7dc85c'], path: '#d9b98a', rock: ['#8a6a4e', '#6a4d3d'], sky: ['#e8f3b8', '#6cc3a0'], cloud: ['#fbffe6', '#4aa58c'], sun: '#fff6c9', leaf: ['#ff8fb5', '#f9b6cf', '#7ccc4a'], hemi: ['#fbffe0', '#5a9c78'] },
  { grass: ['#e0b072', '#d69a5c', '#edc58a'], path: '#7b4a44', rock: ['#a04e3e', '#7a3a36'], sky: ['#ffb48a', '#d9647a'], cloud: ['#ffe3cf', '#c65a72'], sun: '#ffdcb0', leaf: ['#e8504a', '#ff8648', '#c43f5a'], hemi: ['#ffe5cc', '#a8606a'] },
  { grass: ['#4fa39a', '#3f8f8e', '#66b5a4'], path: '#d8cfe6', rock: ['#6b5a8c', '#4c3f6b'], sky: ['#7a6bb0', '#2f6f86'], cloud: ['#c9d6f0', '#2c5f7c'], sun: '#f4e6ff', leaf: ['#c79cf2', '#f0c6ff', '#8f7be0'], hemi: ['#e8e4ff', '#3f6f80'] }
];
const isleEdge = (I, a) => I.r * (1 + .05 * Math.sin(3 * a + I.seed) + .035 * Math.sin(5 * a + I.seed * 2));

class World {
  constructor(def, theme) {
    this.def = def; this.th = THEMES[theme]; this.idx = theme; this.g = new THREE.Group(); this.obs = []; this.nodes = []; this.spin = [];
    this.isles = def.isles.map((a, i) => ({ x: a[0], z: a[1], r: a[2], kind: a[3], seed: i * 2.3 + theme * 1.7, i }));
    this.bridges = def.bridges.map(([a, b, open]) => ({ a, b, open: !!open, k: open ? 1 : 0, planks: [] }));
    RINGS.forEach(r => r.set(0, 0, 0, 0)); this.rings = this.isles.map(() => 0);
    this.isles.forEach(I => this.isle(I)); this.bridges.forEach(b => this.bridge(b)); this.isles.forEach(I => this.decorate(I)); this.sky();
  }
  add(o) { this.g.add(o); return o; }
  isle(I) {
    const N = 96, rows = [0, .05, .1, .15, .2, .25, .3, .35, .4, .45, .5, .55, .6, .65, .7, .75, .8, .85, .9, .95, 1], T0 = rows.length, th = this.th, pos = [], col = [], c = new THREE.Color(), dirs = this.bridges.filter(b => b.a === I.i || b.b === I.i).map(b => this.isles[b.a === I.i ? b.b : b.a]);
    const h = (a, k) => Math.sin(a * 7 + I.seed) * .5 + Math.sin(a * 13 + k * 3 + I.seed * 5) * .5;
    const P = (r, i) => { const a = (i % N) / N * TAU, e = isleEdge(I, a); if (r < T0) return [Math.cos(a) * e * rows[r], r === T0 - 1 ? -.06 : 0, Math.sin(a) * e * rows[r]]; const q = [[1.03, -.7], [.93, -2.1], [.72, -4.4], [.44, -7.2], [.12, -10.5]][r - T0]; return [Math.cos(a) * e * (q[0] + h(a, r) * .06), q[1] + h(a, r + 4) * .5, Math.sin(a) * e * (q[0] + h(a, r) * .06)]; };
    const pathAt = (x, z) => { let d = Math.hypot(x, z) - I.r * .3 + Math.sin(Math.atan2(z, x) * 6) * .25; for (const o of dirs) { const dx = o.x - I.x, dz = o.z - I.z, l = Math.hypot(dx, dz), t = clamp((x * dx + z * dz) / l, 0, 99); d = Math.min(d, Math.hypot(x - dx / l * t, z - dz / l * t) - 1.5 + Math.sin(t * 1.7) * .25); } return d; };
    // Grass and path blend per vertex, so edges stay soft; rock below stays faceted.
    const gA = new THREE.Color(th.grass[1]), gB = new THREE.Color(th.grass[2]), pC = new THREE.Color(th.path);
    const ground = (x, z) => { const n = Math.sin(x * .42 + I.seed) * Math.cos(z * .5 - I.seed) * .5 + .5, q = pathAt(x, z), k = clamp(.5 - q * 1.6, 0, 1); return c.copy(gA).lerp(gB, n * n * (3 - 2 * n)).lerp(pC, k * k * (3 - 2 * k)); };
    const tri = (A, B, D, r, cx, cz) => { if (r === T0 - 1) c.set(th.grass[1]).multiplyScalar(.72); else if (r >= T0) c.set(th.rock[(r + Math.floor(cx * 3)) & 1]); for (const p of [A, B, D]) { if (r < T0 - 1) ground(p[0], p[2]); pos.push(...p); col.push(c.r, c.g, c.b); } };
    for (let r = 0; r < T0 + 4; r++) for (let i = 0; i < N; i++) { const a = P(r, i), b = P(r, i + 1), d = P(r + 1, i), e = P(r + 1, i + 1); const cx = (a[0] + e[0]) / 2, cz = (a[2] + e[2]) / 2; if (r) tri(a, b, d, r, cx, cz); tri(b, e, d, r, cx, cz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, W('#ffffff', { vertexColors: true })); m.position.set(I.x, 0, I.z); m.receiveShadow = true; this.add(m); this.own = (this.own || []).concat(g);
    // grass tufts and small flowers, instanced
    const tuft = geoCache.tuft ??= (() => { const v = []; for (let i = 0; i < 4; i++) { const a = i * 1.6, x = Math.cos(a) * .1, z = Math.sin(a) * .1; v.push(x - .05, 0, z, x + .05, 0, z, x * 2.4, .38 + i * .05, z * 2.4); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return q; })();
    const n = Math.floor(I.r * 9), M = new THREE.InstancedMesh(tuft, W(th.grass[2], { side: THREE.DoubleSide }), n), F = new THREE.InstancedMesh(sph(.09, 6, 5), W(th.leaf[0]), n >> 1), mt = new THREE.Matrix4(); let a = 0, b = 0;
    for (let t = 0; t < n * 6 && (a < n || b < n >> 1); t++) { const an = rnd(TAU), rr = Math.sqrt(Math.random()) * .93 * isleEdge(I, an), x = Math.cos(an) * rr, z = Math.sin(an) * rr; if (pathAt(x, z) < .4) continue; const s = rnd(.8, 1.5); if (a < n) { mt.makeRotationY(rnd(6)).scale(new V3(s, s, s)).setPosition(I.x + x, 0, I.z + z); M.setMatrixAt(a++, mt); } else { mt.makeScale(s, s * .7, s).setPosition(I.x + x, .14, I.z + z); F.setMatrixAt(b++, mt); } }
    M.count = a; F.count = b; M.frustumCulled = F.frustumCulled = false; this.add(M); this.add(F); this.inst = (this.inst || []).concat(M, F);
  }
  bridge(b) {
    const A = this.isles[b.a], B = this.isles[b.b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), s = A.r * .97, e = L - B.r * .97, n = Math.max(3, Math.round((e - s) / .8)); b.ux = dx / L; b.uz = dz / L; b.L = L; b.s = s; b.e = e;
    for (let i = 0; i <= n; i++) { const t = s + (e - s) * i / n, p = grp(this.g, A.x + b.ux * t, 0, A.z + b.uz * t); p.rotation.y = Math.atan2(b.ux, b.uz); put(p, box(2.9, .16, .62), W('#c98f5a'), 0, -.1, 0, { line: false }); if (i % 2 === 0) for (const k of [-1, 1]) { put(p, cyl(.07, .09, 1, 7), W('#7a4a35'), k * 1.4, .35, 0, { line: false }); put(p, sph(.13, 8, 6), W('#ffcf6b'), k * 1.4, .92, 0, { line: false }); } p.userData.k = i / n; b.planks.push(p); p.visible = b.open; }
  }
  prop(kind, x, z, s = 1, rot = 0) {
    const g = grp(this.g, x, 0, z), th = this.th, p = (q, c, X, Y, Z, o) => put(g, q, typeof c === 'string' ? W(c) : c, X, Y, Z, { line: false, ...o }); g.rotation.y = rot; g.scale.setScalar(s); let r = 0;
    const leaf = i => th.leaf[Math.abs(Math.floor(x * 3 + z * 7 + i)) % 3];
    switch (kind) {
      case 'tree': p(cyl(.16, .28, 1.7, 8), '#7a4a35', 0, .8, 0); p(sph(1.05, 12, 9), leaf(0), 0, 2.4, 0, { s: [1, .8, 1] }); p(sph(.75, 12, 9), leaf(1), .7, 2, .25, { s: [1, .8, 1] }); p(sph(.7, 12, 9), leaf(0), -.7, 2.15, -.1, { s: [1, .8, 1] }); p(sph(.6, 12, 9), leaf(2), .05, 3.1, 0, { s: [1, .8, 1] }); r = .5; break;
      case 'poplar': p(cyl(.12, .2, 1, 7), '#7a4a35', 0, .5, 0); p(sph(.62, 10, 10), leaf(0), 0, 2.1, 0, { s: [1, 2.1, 1] }); r = .4; break;
      case 'rock': p(geo('Dodecahedron', .7), th.rock[0], 0, .3, 0, { s: [1.2, .9, 1], r: [.3, x, .2] }); p(geo('Dodecahedron', .4), th.rock[1], .7, .15, .3); r = .85; break;
      case 'lantern': p(cyl(.07, .1, 2.3, 7), '#5a3a34', 0, 1.1, 0); p(box(.8, .08, .1), '#5a3a34', .3, 2.25, 0); p(sph(.28, 12, 9), T('#ffcf6b', { emissive: '#b85a12' }), .6, 1.85, 0, { s: [1, 1.15, 1] }); p(cyl(.12, .12, .06, 8), '#5a3a34', .6, 2.18, 0); r = .25; break;
      case 'stall': { const c = ['#e8504a', '#19a7a0', '#ffb81f'][Math.abs(Math.floor(x + z)) % 3]; p(box(2.3, .8, .9), '#a86f45', 0, .4, 0); for (const k of [-1, 1]) p(cyl(.06, .06, 2.3, 6), '#7a4a35', k * 1.08, 1.15, .4), p(cyl(.06, .06, 2.6, 6), '#7a4a35', k * 1.08, 1.3, -.4); for (let i = 0; i < 6; i++) p(box(.42, .08, 1.5), i % 2 ? '#fff3d6' : c, -1.05 + i * .42, 2.45, .1, { r: [.22, 0, 0] }); for (let i = 0; i < 6; i++) p(sph(.16, 8, 6), ['#ff7a4a', '#ffd24a', '#8ccc4a'][i % 3], -.85 + i * .34, .92, .1 + (i % 2) * .2); r = 1.25; break; }
      case 'house': { const wall = ['#fff0d8', '#f6d3b0', '#d9e8d8'][Math.abs(Math.floor(x * 2)) % 3], roof = ['#d9643a', '#2f7f86', '#7d5ba6', '#5b4a86'][this.idx]; p(cyl(1.7, 1.85, 2.3, 8), wall, 0, 1.1, 0); p(cone(2.6, 1.6, 8), roof, 0, 3, 0); p(cone(1.1, 1, 8), roof, 0, 4, 0); p(sph(.2, 8, 6), '#ffcf6b', 0, 4.6, 0); p(cap(.42, .7), '#7a4a35', 0, .7, 1.52, { s: [1, 1, .3] }); for (const k of [-1, 1]) p(cyl(.3, .3, .1, 12), T('#ffe09a', { emissive: '#a86a1a' }), k * 1.02, 1.5, 1.36, { r: [Math.PI / 2, 0, k * -.6] }); r = 2.1; break; }
      case 'banner': p(cyl(.06, .08, 3.2, 7), '#7a4a35', 0, 1.6, 0); p(box(.75, 1.7, .05), leaf(1), .45, 2.2, 0); p(cyl(.2, .2, .07, 14), '#fff3d6', .45, 2.35, .02, { r: [Math.PI / 2, 0, 0] }); r = .2; break;
      case 'pots': p(sph(.38, 10, 8), '#c8643e', 0, .32, 0); p(cyl(.18, .24, .2, 10), '#c8643e', 0, .7, 0); p(sph(.27, 10, 8), '#2f7f86', .6, .24, .2); r = .7; break;
      case 'bush': p(sph(.6, 10, 8), th.grass[1], 0, .35, 0, { s: [1.2, .8, 1] }); p(sph(.4, 10, 8), th.grass[0], .55, .28, .1); for (let i = 0; i < 5; i++) p(sph(.1, 6, 5), th.leaf[0], Math.sin(i * 2) * .5, .55 + (i % 2) * .15, .3 + Math.cos(i) * .15); r = .7; break;
      case 'shroom': p(cyl(.16, .24, .9, 8), '#fbeedb', 0, .45, 0); p(sph(.62, 12, 8), '#e8504a', 0, .9, 0, { s: [1, .55, 1] }); for (let i = 0; i < 5; i++) p(sph(.1, 6, 5), '#fff3d6', Math.cos(i * 1.3) * .4, 1.13, Math.sin(i * 1.3) * .4); r = .4; break;
      case 'crystal': { const c = T('#8ff0e6', { transparent: true, opacity: .85, emissive: '#1a6a70' }); for (let i = 0; i < 4; i++) p(cone(.3 - i * .03, 1.7 - i * .3, 5), c, Math.cos(i * 1.7) * .32 * (i > 0), .75 - i * .12, Math.sin(i * 1.7) * .32, { r: [Math.sin(i * 2) * .4, i, Math.cos(i * 2) * .4] }); r = .6; break; }
      case 'kiln': p(sph(1.5, 14, 10), '#b5553d', 0, .5, 0, { s: [1, 1.05, 1] }); p(cyl(.45, .62, 2.6, 10), '#94432f', 0, 2.3, -.3); p(tor(.5, .13), '#5a2f2a', 0, .75, 1.35); p(sph(.48, 10, 8), T('#ffb03a', { emissive: '#e0561a' }), 0, .75, 1.25, { s: [1, 1, .3] }); r = 1.65; break;
      case 'shelf': p(box(2, 2.4, .6), '#6a4032', 0, 1.2, 0); for (let i = 0; i < 18; i++) p(box(.16, .5, .3), ['#e8504a', '#ffb81f', '#19a7a0', '#f5f3ec', '#7d5ba6'][(i * 7) % 5], -.8 + (i % 9) * .2, .75 + Math.floor(i / 9) * .8, .2); r = 1.1; break;
      case 'arch': for (const k of [-1, 1]) p(cyl(.24, .32, 3.4, 8), '#8f82b8', k * 1.9, 1.7, 0); p(tor(1.9, .22, Math.PI), '#8f82b8', 0, 3.3, 0); p(sph(.3, 10, 8), '#ffcf6b', 0, 5.2, 0); r = 0; this.obs.push({ x: x + Math.cos(rot) * 1.9 * s, z: z - Math.sin(rot) * 1.9 * s, r: .45 }, { x: x - Math.cos(rot) * 1.9 * s, z: z + Math.sin(rot) * 1.9 * s, r: .45 }); break;
      case 'bell': { for (const k of [-1, 1]) { p(cyl(.4, .7, 9, 9), '#8f82b8', k * 3.8, 4.5, 0); p(sph(.6, 10, 8), '#ffcf6b', k * 3.8, 9.4, 0); } p(box(9, .7, .9), '#6b5a8c', 0, 8.6, 0); const b = grp(g, 0, 8.2, 0); const q = (a, c, y, o) => put(b, a, W(c), 0, y, 0, { line: false, ...o }); q(cyl(.7, 1.5, 1.8, 20), '#e0a83a', -1.3); q(cyl(1.5, 2.3, 1.2, 20), '#e0a83a', -2.8); q(tor(2.3, .2), '#f6cf6a', -3.4, { r: [Math.PI / 2, 0, 0] }); q(tor(1.5, .1), '#f6cf6a', -2.2, { r: [Math.PI / 2, 0, 0] }); q(sph(.75, 12, 9), '#e0a83a', -.4); q(sph(.5, 10, 8), '#6b4a1a', -3.7); this.bell = b; this.obs.push({ x: x - 3.8 * s, z, r: .9 }, { x: x + 3.8 * s, z, r: .9 }); break; }
    }
    if (r) this.obs.push({ x, z, r: r * s }); return g;
  }
  decorate(I) {
    if (this.def.bare) { for (const [k, x, z, s, r] of this.def.props[I.i]) this.prop(k, I.x + x, I.z + z, s || 1, r || 0); return; }
    const sets = [['tree', 'poplar', 'bush', 'rock', 'pots'], ['tree', 'shroom', 'bush', 'poplar', 'rock'], ['rock', 'poplar', 'crystal', 'pots', 'bush'], ['crystal', 'poplar', 'rock', 'tree', 'bush']][this.idx], low = ['bush', 'rock', 'pots', 'shroom'];
    const open = this.bridges.filter(b => b.a === I.i || b.b === I.i).map(b => { const o = this.isles[b.a === I.i ? b.b : b.a]; return Math.atan2(o.z - I.z, o.x - I.x); }), n = Math.round(I.r * 1.05);
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU + .1, south = Math.sin(a) > .25; if (open.some(o => Math.abs(wrap(a - o)) < 3.4 / I.r + .06)) continue; const e = isleEdge(I, a) * .89; const set = south ? low : sets; this.prop(set[(i * 3 + I.i) % set.length], I.x + Math.cos(a) * e, I.z + Math.sin(a) * e, south ? .8 : rnd(.9, 1.2), rnd(TAU)); }
    for (const [k, x, z, s, r] of (this.def.props?.[I.i] || [])) this.prop(k, I.x + x, I.z + z, s || 1, r || 0);
  }
  sky() {
    const t = this.th; this.u = { t: { value: 0 }, a: { value: new THREE.Color(t.cloud[0]) }, b: { value: new THREE.Color(t.cloud[1]) }, h: { value: new THREE.Color(t.sky[0]) }, off: { value: new THREE.Vector2() } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 v; varying float d; void main(){ v=position.xy; vec4 p=modelViewMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec2 v; varying float d; uniform float t; uniform vec3 a,b,h; uniform vec2 off;
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 q=fract(sin(vec4(dot(i,vec2(12.98,78.2)),dot(i+vec2(1,0),vec2(12.98,78.2)),dot(i+vec2(0,1),vec2(12.98,78.2)),dot(i+vec2(1,1),vec2(12.98,78.2))))*43758.5); return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y); }
      float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+3.)*.28+n2(p*4.3)*.14+n2(p*8.7)*.08; }
      void main(){ vec2 p=(v+off)*.045; float f=fb(p+vec2(t*.05,t*.02)+fb(p*1.3-t*.03)*.9); float c=smoothstep(.3,.62,f); float s=smoothstep(.44,.47,f)*.35+smoothstep(.56,.585,f)*.35+smoothstep(.36,.385,f)*.3; vec3 k=mix(b,a,s*.75+c*.25); gl_FragColor=vec4(mix(k,h,smoothstep(45.,190.,d)),1.); #include <colorspace_fragment>
      }`.replace(' #include', '\n#include') });
    this.cloud = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), m); this.cloud.rotation.x = -Math.PI / 2; this.cloud.position.y = -13; this.add(this.cloud);
    for (let i = 0; i < 9; i++) { const g = grp(this.g, rnd(-90, 90), rnd(-9, -4), -rnd(40, 170)); put(g, cone(4, 7, 9), W(t.rock[1]), 0, -3.5, 0, { r: [Math.PI, 0, 0], line: false, shadow: false }); put(g, cyl(4.2, 4, .7, 9), W(t.grass[0]), 0, 0, 0, { line: false, shadow: false }); put(g, sph(1.6), W(t.leaf[i % 3]), .5, 1.6, 0, { line: false, shadow: false }); this.spin.push(g); g.userData.y = g.position.y; }
  }
  onIsle(I, x, z, m = .5) { const dx = x - I.x, dz = z - I.z; return Math.hypot(dx, dz) < isleEdge(I, Math.atan2(dz, dx)) - m; }
  onBridge(b, x, z) { if (!b.open || b.k < .98) return false; const A = this.isles[b.a], dx = x - A.x, dz = z - A.z, t = dx * b.ux + dz * b.uz; return t > b.s - 2.4 && t < b.e + 2.4 && Math.abs(dx * b.uz - dz * b.ux) < 1.2; }
  ok(x, z, lock = -1) { if (lock >= 0) return this.onIsle(this.isles[lock], x, z, .9); return this.isles.some(I => this.onIsle(I, x, z)) || this.bridges.some(b => this.onBridge(b, x, z)); }
  isleAt(x, z) { return this.isles.findIndex(I => this.onIsle(I, x, z, 0)); }
  // slide a mover along edges and out of solid props
  move(o, dx, dz, lock, r = .45, enemy = false, extra = []) {
    if (this.ok(o.x + dx, o.z + dz, lock)) { o.x += dx; o.z += dz; } else if (this.ok(o.x + dx, o.z, lock)) o.x += dx; else if (this.ok(o.x, o.z + dz, lock)) o.z += dz;
    // Catching the corner beside an open bridge slides you onto it, a little back from the rim where the rim curves in.
    if (lock < 0) for (const b of this.bridges) { if (!b.open || b.k < .98) continue; const A = this.isles[b.a], X = o.x - A.x, Z = o.z - A.z, t = X * b.ux + Z * b.uz, side = X * b.uz - Z * b.ux; if (t > b.s - 2.6 && t < b.e + 2.6 && Math.abs(side) > .9 && Math.abs(side) < 3 && Math.abs(dx * b.ux + dz * b.uz) > .02) { const n = Math.min(Math.abs(side), Math.hypot(dx, dz) * .8) * Math.sign(side), q = (t < b.L / 2 ? -1 : 1) * Math.abs(n); for (const w of [0, .5, 1, 2]) { const x = o.x - b.uz * n + b.ux * q * w, z = o.z + b.ux * n + b.uz * q * w; if (this.ok(x, z, lock)) { o.x = x; o.z = z; break; } } } }
    for (const L of [this.obs, extra]) for (const b of L) { if (b.foe && !enemy) continue; const X = o.x - b.x, Z = o.z - b.z, d = Math.hypot(X, Z), m = b.r + r; if (d < m && d > .001) { const nx = b.x + X / d * m, nz = b.z + Z / d * m; if (this.ok(nx, nz, lock)) { o.x = nx; o.z = nz; } } }
  }
  restore(i) { if (this.rings[i]) return; const I = this.isles[i]; this.rings[i] = I.r + 9; RINGS[i].set(I.x, I.z, .1, 1); Snd.play('wake'); }
  openBridge(i) { const b = this.bridges[i]; if (!b.open) { b.open = true; Snd.play('wake'); } }
  update(dt, P) {
    this.u.t.value += dt; if (P) { this.cloud.position.x = P.x; this.cloud.position.z = P.z - 60; this.u.off.value.set(P.x, -P.z + 60); }
    this.isles.forEach((I, i) => { const R = RINGS[i]; if (this.rings[i]) { if (R.z < this.rings[i]) R.z = Math.min(this.rings[i], R.z + dt * 13); else R.w = Math.max(0, R.w - dt * 2); } });
    for (const b of this.bridges) if (b.open && (b.k < 1 || !b.done)) { b.k = Math.min(1, b.k + dt * .8); for (const p of b.planks) { const q = clamp((b.k * 1.6 - p.userData.k) / .6, 0, 1), e = 1 - (1 - q) ** 3; p.visible = q > 0; p.position.y = (1 - e) * -5; p.rotation.z = (1 - e) * 1.2; } b.done = b.k >= 1; }
    for (const s of this.spin) s.position.y = s.userData.y + Math.sin(this.u.t.value * .4 + s.position.x) * .7;
  }
  dispose() { this.g.removeFromParent(); this.own.forEach(g => g.dispose()); this.inst.forEach(m => m.dispose()); this.cloud.geometry.dispose(); this.cloud.material.dispose(); }
}

// Pooled particles, rings, lightning and other short-lived meshes.
class Effects {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.N = 420; this.im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13), new THREE.MeshBasicMaterial({ color: '#fff' }), this.N); this.im.frustumCulled = false; this.g.add(this.im);
    this.p = Array.from({ length: this.N }, () => ({ l: 0 })); this.i = 0; this.tmp = []; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); for (let i = 0; i < this.N; i++) this.im.setColorAt(i, this.c); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
    this.up = new V3(0, 1, 0); this.v = new V3(); this.o = new V3(); this.z = new V3(); this.r = new THREE.Quaternion();
    const tongue = cacheG('lick', () => { const g = lathe([[0, 0], [.2, .07], [.27, .24], [.19, .5], [.08, .77], [0, 1]], 12, true, 7).clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * 5) * .07 * p.getY(i)); return g; });
    this.licks = this.pool(tongue, new THREE.MeshBasicMaterial({ transparent: true, opacity: .88, depthWrite: false }), 150, 2);
    this.puffs = this.pool(geo('Icosahedron', .5, 1), new THREE.MeshToonMaterial({ gradientMap: gradC, emissive: '#34343a', transparent: true, opacity: .84, depthWrite: false }), 90);
  }
  // Instanced shapes, one draw call each: a lick is a flame with a pale core, a puff is a ball of dust or steam.
  pool(g, m, n, copies = 1) { const im = new THREE.InstancedMesh(g, m, n * copies); im.frustumCulled = false; im.count = 0; im.setColorAt(0, this.c); this.g.add(im); return { im, i: 0, p: Array.from({ length: n }, () => ({ l: 0 })) }; }
  lick(x, y, z, o = {}) { const L = this.licks; Object.assign(L.p[L.i = (L.i + 1) % L.p.length], { x, y, z, vx: 0, vy: 1.3, vz: 0, s: .5, l: .36, lean: .12, drag: 2, turn: rnd(TAU), c: HEAT[Math.random() < .6 ? 1 : 0], core: HEAT[2] }, o).m = o.l || .36; }
  puff(x, y, z, c, o = {}) { const L = this.puffs; Object.assign(L.p[L.i = (L.i + 1) % L.p.length], { x, y, z, vx: 0, vy: .5, vz: 0, s: .6, l: .6, drag: 3.5, turn: rnd(TAU), c }, o).m = o.l || .6; }
  dust(x, z, n = 6, v = 3, s = .5) { for (let i = 0; i < n; i++) { const a = (i + rnd(.8)) / n * TAU, k = rnd(.6, 1) * v; this.puff(x + Math.sin(a) * .3, .16, z + Math.cos(a) * .3, ['#ead0a6', '#d3b083', '#f4e4c4'][i % 3], { vx: Math.sin(a) * k, vz: Math.cos(a) * k, vy: rnd(.3, .9), s: s * rnd(.7, 1.2), l: rnd(.4, .7) }); } }
  flow(L, dt) { for (const p of L.p) if (p.l > 0) { p.l -= dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } }
  stamp(im, n, c) { im.setMatrixAt(n, this.m.compose(this.o, this.q, this.z)); im.setColorAt(n, this.c.set(c)); }
  soft(dt) {
    let n = 0, { im, p: L } = this.licks; this.flow(this.licks, dt);
    for (const core of [0, 1]) for (const p of L) if (p.l > 0) { const k = 1 - p.l / p.m, e = Math.sin(Math.PI * (.2 + .8 * k)), w = p.s * e * (core ? .62 : 1.25), h = p.s * (.75 + .6 * k) * Math.min(1, e * 1.5) * (core ? .55 : 1); this.q.setFromUnitVectors(this.up, this.v.set(p.vx * p.lean, 1, p.vz * p.lean).normalize()); this.q.multiply(this.r.setFromAxisAngle(this.up, p.turn + k * 3)); this.o.set(p.x, p.y, p.z); this.z.set(w, h, w); this.stamp(im, n++, core ? p.core : p.c); }
    this.sent(im, n); n = 0; ({ im, p: L } = this.puffs); this.flow(this.puffs, dt);
    for (const p of L) if (p.l > 0) { const k = 1 - p.l / p.m, s = p.s * Math.min(1, .45 + k * 3) * (1 - k * k * k); this.q.setFromAxisAngle(this.up, p.turn + k); this.o.set(p.x, p.y, p.z); this.z.set(s, s * .86, s); this.stamp(im, n++, p.c); }
    this.sent(im, n);
  }
  sent(im, n) { if (n || im.count) { im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; } im.count = n; }
  spark(x, y, z, c, o = {}) { const p = this.p[this.i = (this.i + 1) % this.N]; Object.assign(p, { x, y, z, vx: rnd(-1, 1), vy: rnd(1, 3), vz: rnd(-1, 1), g: 7, s: 1, l: .6, m: .6, thin: 0 }, o); p.m = p.l; this.im.setColorAt(this.i, this.c.set(c)); this.im.instanceColor.needsUpdate = true; }
  burst(x, y, z, c, n = 12, v = 5, o = {}) { const L = Array.isArray(c) ? c : [c]; for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(.4, 1) * v; this.spark(x, y, z, L[i % L.length], { vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rnd(.3, 1) * v, s: rnd(.6, 1.7), l: rnd(.35, .75), ...o }); } }
  mesh(g, m, dur, up, x = 0, y = 0, z = 0) { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); this.g.add(e); const o = { e, t: 0, dur, up }; this.tmp.push(o); up(e, 0, 0); return o; }
  mat(c, o = .8) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }); }
  ring(x, z, c, r, dur = .45, y = .15, th = .16) { const m = this.mat(c); this.mesh(geo('Ring', 1 - th, 1, 40), m, dur, (e, k) => { const q = 1 - (1 - k) ** 3; e.scale.setScalar(.05 + r * q); m.opacity = .9 * (1 - k); }, x, y, z).e.rotation.x = -Math.PI / 2; }
  disc(x, z, c, r, dur, op = .35) { const m = this.mat(c, op); this.mesh(geo('Circle', 1, 40), m, dur, (e, k) => { e.scale.setScalar(r * Math.min(1, k * 8)); m.opacity = op * Math.min(1, (1 - k) * 4); }, x, .06, z).e.rotation.x = -Math.PI / 2; }
  arc(x, z, f, c, r, w, dur = .2) { const m = this.mat(c), g = geo('Ring', .45, 1, 24, 1, 0, 1), o = this.mesh(g, m, dur, (e, k) => { e.scale.setScalar(r * (.75 + .3 * k)); m.opacity = .85 * (1 - k); }, x, .9, z); o.e.geometry = geo('Ring', .55, 1, 24, 1, Math.PI / 2 - w / 2, w); o.e.rotation.set(-Math.PI / 2, 0, f + Math.PI, 'XYZ'); }
  bolt(a, b, c = '#fff3a0', w = .09) { let p = a.clone(), n = 7; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(new V3(rnd(-.45, .45), rnd(-.3, .3), rnd(-.45, .45))); const l = p.distanceTo(q), m = this.mat(i % 2 ? c : '#fff', 1), o = this.mesh(geo('Box', 1, 1, 1), m, .2, (e, k) => { e.scale.set(w * (1 - k * .6), w * (1 - k * .6), l); m.opacity = 1 - k; }); o.e.position.copy(p).lerp(q, .5); o.e.lookAt(q); p = q; } }
  strike(x, z, c = '#fff3a0') { this.bolt(new V3(x + rnd(-2, 2), 13, z - 2), new V3(x, 0, z), c, .2); this.ring(x, z, c, 2.2, .35); this.burst(x, .4, z, [c, '#fff'], 8, 5); }
  update(dt) {
    for (let i = 0; i < this.N; i++) { const p = this.p[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.g > 0) { p.y = .05; p.vy *= -.3; } const s = Math.max(0, p.l / p.m) * p.s; this.e.set(p.l * 7, p.l * 9, 0); this.m.makeRotationFromEuler(this.e).scale(p.thin ? this.v.set(s * .5, s * 1.25, s * p.thin) : this.v.set(s, s, s)).setPosition(p.x, p.y, p.z); } else this.m.makeScale(0, 0, 0); this.im.setMatrixAt(i, this.m); }
    this.im.instanceMatrix.needsUpdate = true; this.soft(dt);
    this.tmp = this.tmp.filter(o => { o.t += dt; const k = o.t / o.dur; if (k >= 1) { o.e.removeFromParent(); o.e.material.dispose(); return false; } o.up(o.e, k, o.t); return true; });
  }
  clear() { this.tmp.forEach(o => { o.e.removeFromParent(); o.e.material.dispose(); }); this.tmp = []; for (const L of [this.p, this.licks.p, this.puffs.p]) L.forEach(p => p.l = 0); this.soft(0); }
}
