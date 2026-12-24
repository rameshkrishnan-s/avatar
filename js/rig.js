'use strict';
// Toon materials, the "hush" colour-drain shader, character rigs and every animation.
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const ramp = (stops) => { const n = 64, d = new Uint8Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); let v = stops[0][1]; for (const [at, to, w] of stops.slice(1)) { const k = clamp((x - at) / w + .5, 0, 1); v += (to - v) * k * k * (3 - 2 * k); } d[i] = v; } const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const grad = ramp([[0, 122], [.5, 196, .1], [.78, 255, .08]]), gradC = ramp([[0, 138], [.46, 205, .1], [.74, 255, .14]]);
// Colour returns to the world inside these circles (x, z, radius).
const RINGS = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));
function hushify(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uR = { value: RINGS };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp4 = vec4(transformed,1.0);
      #ifdef USE_INSTANCING
      wp4 = instanceMatrix * wp4;
      #endif
      vWP = (modelMatrix * wp4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec4 uR[8];')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float k=0.0, edge=0.0;
      for(int i=0;i<8;i++){ float d=distance(vWP.xz,uR[i].xy)+sin(vWP.x*2.0)*0.3+cos(vWP.z*2.3)*0.3; if(uR[i].z>0.05){ k=max(k,1.0-smoothstep(uR[i].z-1.2,uR[i].z,d)); edge=max(edge,uR[i].w*(1.0-smoothstep(0.0,0.9,abs(d-uR[i].z+0.6)))); } }
      float g=dot(gl_FragColor.rgb,vec3(0.3,0.59,0.11));
      vec3 hush=mix(vec3(0.36,0.43,0.48),vec3(0.86,0.89,0.9),smoothstep(0.05,0.85,g));
      gl_FragColor.rgb=mix(hush,gl_FragColor.rgb,k)+vec3(1.0,0.85,0.5)*edge*0.8;`);
  };
  m.customProgramCacheKey = () => 'hush' + (m.vertexColors ? 1 : 0); return m;
}
const matCache = {};
const W = (c, o = {}) => matCache['w' + c + JSON.stringify(o)] ??= hushify(new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o }));
const T = (c, o = {}) => { const k = 't' + c + JSON.stringify(o); if (!matCache[k]) { matCache[k] = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o }); matCache[k].userData.plain = !Object.keys(o).length; } return matCache[k]; };
const glow = (c, o = 1) => matCache['g' + c + o] ??= new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
const outline = new THREE.MeshBasicMaterial({ color: '#1d2230', side: THREE.BackSide });
outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.02;'); };

const geoCache = {};
const geo = (k, ...a) => geoCache[k + a.join()] ??= new THREE[k + 'Geometry'](...a);
const sph = (r, w = 14, h = 10) => geo('Sphere', r, w, h), cyl = (a, b, h, s = 12, o = false) => geo('Cylinder', a, b, h, s, 1, o),
  box = (x, y, z) => geo('Box', x, y, z), cap = (r, l) => geo('Capsule', r, l, 4, 10), cone = (r, h, s = 10) => geo('Cone', r, h, s), tor = (r, t, arc = TAU) => geo('Torus', r, t, 6, 22, arc);
function put(parent, g, m, x = 0, y = 0, z = 0, o = {}) {
  const e = new THREE.Mesh(g, typeof m === 'string' ? T(m) : m); e.position.set(x, y, z);
  if (o.r) e.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? e.scale.set(...o.s) : e.scale.setScalar(o.s);
  e.castShadow = o.shadow !== false; if (o.line !== false) { const l = new THREE.Mesh(g, outline); e.add(l); l.raycast = () => {}; }
  parent.add(e); return e;
}
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

// Convention: facing +z. arm x<0 lifts forward, armL z>0 / armR z<0 lifts sideways, shin x>0 bends the knee.
const S = Math.sin, C = Math.cos;
// ---- Emote toolkit ----
// emRise eases 0 to 1 between two times; emHold eases in, stays, and eases out again.
const emRise = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const emHold = (t, a, b, c, d) => emRise(t, a, b) * (1 - emRise(t, c, d));
const emV = Array.from({ length: 8 }, () => new V3()), emM = new THREE.Matrix4(), emE = new THREE.Euler(), emE2 = new THREE.Euler(0, 0, 0, 'YXZ'), emQ = new THREE.Quaternion(), emQ2 = new THREE.Quaternion(), emUp = new V3(0, 1, 0), emFront = new V3(0, 0, 1);
// Put a hand at a point. i is 1 for left and -1 for right; x counts outward from the spine, y up from the hips and z forward,
// all in torso space. k blends from arms at rest, (ex, ey, ez) is where the elbow points.
function emHand(p, r, i, x, y, z, k = 1, ex = .5, ey = -.6, ez = -.45) {
  const n = i > 0 ? 'L' : 'R', s = r.j['arm' + n].position, sx = Math.abs(s.x), [U, E, X, B, D] = emV;
  U.set(i * (lerp(sx + .1, x, k) - sx), lerp(.02, y, k) - s.y, lerp(.12, z, k) - s.z); const l1 = .31, l2 = .37, d = clamp(U.length(), .14, .675); U.normalize();
  E.set(i * ex, ey, ez); E.addScaledVector(U, -E.dot(U)); if (E.lengthSq() < 1e-5) E.set(0, 0, -1).addScaledVector(U, U.z); E.normalize(); X.crossVectors(U, E);
  const c = clamp((d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1), f = Math.acos(c), a = -(l1 + l2 * c) / d, b = l2 * Math.sin(f) / d;
  B.copy(U).multiplyScalar(a).addScaledVector(E, -b); D.copy(U).multiplyScalar(b).addScaledVector(E, a); emE.setFromRotationMatrix(emM.makeBasis(X, B, D));
  // Two sets of angles give the same pose. Take the one nearest to where the arm is now, so it never takes the long way round.
  const q = r.cur['arm' + n], near = (v, o) => o + wrap(v - o), A = p['arm' + n], F = p['fore' + n]; let best = 1e9;
  for (const v of [[emE.x, emE.y, emE.z], [emE.x + Math.PI, Math.PI - emE.y, emE.z + Math.PI]]) { const w = v.map((h, j) => near(h, q[j])), cost = Math.abs(w[0] - q[0]) + Math.abs(w[1] - q[1]) + Math.abs(w[2] - q[2]) + (Math.abs(w[0]) + Math.abs(w[1]) + Math.abs(w[2])) * .2; if (cost < best) { best = cost; A[0] = w[0]; A[1] = w[1]; A[2] = w[2]; } }
  F[0] = -f; F[1] = F[2] = 0;
}
// Hold a prop at a fixed angle in torso space, whatever the arm is doing. emAim points its +y axis along a direction instead, emPoint its +z axis.
const emFree = (r, i, o) => { const n = i > 0 ? 'L' : 'R'; o.quaternion.copy(emQ2.copy(r.j['arm' + n].quaternion).multiply(r.j['fore' + n].quaternion).invert()).multiply(emQ); };
const emLevel = (r, i, o, x, y, z) => { if (o) { emQ.setFromEuler(emE2.set(x, y, z)); emFree(r, i, o); } };
const emPoint = (r, i, o, x, y, z) => { if (o) { emQ.setFromUnitVectors(emFront, emV[5].set(x, y, z).normalize()); emFree(r, i, o); } };
const emAim = (r, i, o, x, y, z) => { if (o) { emQ.setFromUnitVectors(emUp, emV[5].set(x, y, z).normalize()); emFree(r, i, o); } };
// Where a joint or prop is, measured from the hero's feet.
const emSpot = (r, o, v) => { o.updateWorldMatrix(true, false); r.root.updateWorldMatrix(true, false); return r.root.worldToLocal(v.setFromMatrixPosition(o.matrixWorld)); };
const emFlow = (m, t, from = -.2, to = 1.2, wide = 1) => { const u = m.material.uniforms; u.uT.value = t; u.uFrom.value = from; u.uTo.value = to; u.uWide.value = wide; m.visible = wide > .01 && to > from; };
const emSize = (o, k) => { o.visible = k > .02; o.scale.setScalar(Math.max(.001, k)); };
// Relaxed standing pose that the gestures build on.
const emStand = (p, r, bend = .06) => { p.legL[0] = p.legR[0] = -bend; p.shinL[0] = p.shinR[0] = bend * 2; p.legL[2] = .1; p.legR[2] = -.1; r.toff[1] = -bend * bend * .4; p.armL[2] = .16; p.armR[2] = -.16; p.foreL[0] = p.foreR[0] = -.3; };
// Both feet stay planted while the hips drop: h is how far down they go.
const emSquat = (p, r, h) => { const a = Math.acos(clamp(1 - h / .8, -1, 1)); p.legL[0] = p.legR[0] = -a; p.shinL[0] = p.shinR[0] = a * 2; r.toff[1] = h > .2 ? -h / (r.hipY / .74) : -h; };

// Body language per hero for the shared gestures. Everyone else uses the plain versions in ANIM.
const OWN = {
  wave: {
    // Two hops, one arm, then both.
    suri(t, p, r) {
      const k = emHold(t, 0, .16, 1.74, 1.98), two = emHold(t, 1.0, 1.15, 1.72, 1.9), h = Math.abs(S(t * 7.4)) * k, w = S(t * 18); r.quick = 22; emStand(p, r);
      emHand(p, r, -1, .62 + w * .13, .95 - Math.abs(w) * .03, .2, k, .8, -.6, 0); emHand(p, r, 1, lerp(.27, .62 - w * .13, two), lerp(.1, .95 - Math.abs(w) * .03, two), lerp(.1, .16, two) + S(two * Math.PI) * .2, k, 1, .1 - two * .7, -.5 + two * .5);
      r.toff[1] = -.03 + h * (.13 + .1 * two); p.legR[0] = .15 + h * .35; p.shinR[0] = h * (1 + two * .5); p.legL[0] = -h * .2; p.shinL[0] = h * (.35 + two); p.root[2] = S(t * 7.4) * .09 * k; p.head[2] = S(t * 7.4) * .2 * k; p.torso[0] = -.06 * k; p.root[1] = S(t * 3.7) * .16 * k;
    },
    // One hand on the brim, the other swinging like a barn door.
    bram(t, p, r) {
      const k = emHold(t, 0, .35, 1.66, 1.98), a = t * 6.4 - .6, w = S(a); emStand(p, r, .2); r.quick = 10;
      emHand(p, r, -1, .86 + w * .12, .97 - w * .14, .28, k, .6, -.8, 0); emHand(p, r, 1, .57, 1.17, .18, k, 1, -.3, 0);
      p.torso[2] = (.05 - w * .11) * k; p.root[2] = -w * .04 * k; p.head[2] = -.13 * k; p.head[0] = -.12 * k; p.legL[2] = .2; p.legR[2] = -.2; r.toff[0] = w * -.04 * k; r.toff[1] -= .02 + C(a * 2) * .02 * k;
    },
    // A small, exact figure of eight; the other hand holds back the sleeve.
    nerin(t, p, r) {
      const k = emHold(t, 0, .3, 1.66, 1.96), a = t * 8.6 - .5; emStand(p, r, .03);
      emHand(p, r, -1, .6 + S(a) * .17, 1.06 + S(a * 2) * .045, .26, k, .6, -.9, 0); p.foreR[2] = S(a - 1.1) * .34 * k; emHand(p, r, 1, -.1, .5, .34, k, .7, -.7, 0);
      p.torso[2] = S(a - .7) * .05 * k; p.torso[1] = -.12 * k; p.head[2] = (.12 + S(a - 1.2) * .05) * k; p.head[0] = -.05 * k; p.legR[0] = .16 * k; p.shinR[0] = .3 * k; r.toff[1] += .015 * S(t * 4.3) * k;
    },
    // Salute from the brow, flick it away, then a loose springy wave.
    ozan(t, p, r) {
      const k = emHold(t, 0, .14, 1.72, 1.96), go = emRise(t, .42, .58), w = S((t - .5) * 15) * go; emStand(p, r, .1); r.quick = 19;
      emHand(p, r, -1, lerp(.34, .7 + w * .17, go), lerp(1.17, 1.02 - Math.abs(w) * .04, go), lerp(.32, .16, go), k, .9, -.45, 0); emHand(p, r, 1, .3, .08, .1, k, 1, .1, -.5);
      const b = Math.abs(S((t - .42) * 7.5)) * go * k; r.toff[1] += b * .07 - .02; r.toff[0] = .05 * k; p.root[2] = -.05 * k; p.torso[2] = (.1 + w * .04) * k; p.torso[0] = (-.12 * go + .1 * (1 - go)) * k; p.torso[1] = (.25 - go * .4) * k; p.head[0] = (.14 - go * .2) * k; p.head[2] = lerp(-.1, .16, go) * k; p.legR[2] = -.24; p.legR[0] = -.2; p.shinR[0] = .3 + b * .3;
    }
  },
  bow: {
    // A showman's bow: arm sweeps wide, one leg swings back, and up again with a bounce.
    suri(t, p, r) {
      const d = emHold(t, .18, .44, 1.32, 1.6), up = emHold(t, 0, .16, .2, .5), ta = emHold(t, 1.38, 1.72, 1.95, 2.18); emStand(p, r); r.quick = 17;
      const s = emRise(t, .16, .55); emHand(p, r, -1, lerp(.5, .82, s), lerp(.92, .52, s) + ta * .4, lerp(.25, .1, s), Math.max(up, d, ta), .6, -.6, -.3); emHand(p, r, 1, lerp(.02, .72, ta), lerp(.24, .92, ta), lerp(.36, .1, ta), Math.max(d, ta), .8, -.3, 0);
      p.torso[0] = .62 * d - .12 * (up + ta); p.head[0] = -.34 * d; p.head[2] = .22 * d + S(t * 16) * .08 * ta; p.torso[2] = -.08 * d; p.legR[0] = .62 * d; p.shinR[0] = .45 * d + .1; p.legL[0] = -.38 * d; p.shinL[0] = .62 * d; r.toff[1] = -.03 * (1 - d) - .07 * d + .16 * S(clamp((t - 1.42) / .36, 0, 1) * Math.PI) + .08 * up; r.mood = ta > .3 ? 'happy' : 'soft';
    },
    // Slow and heavy, hat held on, a fist against the apron.
    bram(t, p, r) {
      const d = emHold(t, .12, .75, 1.45, 2.05), h = emHold(t, 0, .4, 1.7, 2.1); emStand(p, r, .1); r.quick = 9;
      emHand(p, r, -1, .57, 1.17, .16, h, 1, -.3, 0); emHand(p, r, 1, .06, .3, .46, h, 1, -.3, -.1); p.torso[0] = .5 * d; p.head[0] = -.52 * d; p.head[2] = .15 * h; p.torso[2] = .04 * d; emSquat(p, r, .015 + .085 * d); p.legL[2] = .22; p.legR[2] = -.22; r.toff[2] = -.07 * d; r.mood = d > .5 ? 'shut' : 'soft';
    },
    // A level, unhurried curtsey: hand on heart, sleeve drawn out to the side.
    nerin(t, p, r) {
      const d = emHold(t, .12, .7, 1.45, 2.04), h = emHold(t, 0, .35, 1.75, 2.12); emStand(p, r, .03); r.quick = 11;
      emHand(p, r, -1, -.01, .47, .3, h, 1, -.35, 0); emHand(p, r, 1, lerp(.4, .72, d), lerp(.2, .22, d), lerp(.25, .02, d), h, .4, -.3, -.8); p.torso[0] = .5 * d; p.head[0] = -.28 * d; p.head[2] = -.16 * d; p.legL[0] = -.5 * d; p.shinL[0] = .72 * d; p.legR[0] = .42 * d; p.shinR[0] = .75 * d; r.toff[1] = -.12 * d; p.root[1] = -.16 * d; r.mood = d > .6 ? 'shut' : 'soft';
    },
    // Two lazy circles with the hand, then a deep lean on one heel, looking up with a grin.
    ozan(t, p, r) {
      const d = emHold(t, .3, .72, 1.46, 1.9), h = emHold(t, 0, .2, 1.72, 2.08), s = emRise(t, .5, .85), a = t * 15; emStand(p, r); r.quick = 18;
      emHand(p, r, -1, lerp(.52 + C(a) * .11, .78, s), lerp(.88 + S(a) * .11, .3, s), lerp(.4, .3, s), h, .7, -.6, 0); emHand(p, r, 1, .04, .1, -.33, h, 1, -.2, -.5);
      p.torso[0] = .56 * d - .1 * emHold(t, 0, .2, .3, .6); p.head[0] = -.46 * d; p.head[2] = .16 * d; p.torso[1] = .18 * d; p.legL[0] = -.62 * d; p.shinL[0] = .12; p.legR[0] = .1 * d - .06; p.shinR[0] = .62 * d + .1; r.toff[1] = -.1 * d; r.toff[2] = -.1 * d; r.mood = 'calm';
    }
  },
  comfort: {
    // Arms flung open, then a quick rocking hug.
    suri(t, p, r) {
      const k = emHold(t, 0, .2, 2.3, 2.56), g = emRise(t, .62, .9) * (1 - emRise(t, 2.2, 2.45)), w = S(t * 6.6) * g; emStand(p, r); r.quick = 16;
      emHand(p, r, 1, lerp(.76, -.13, g), lerp(.72, .4, g), lerp(.42, .37, g), k, .8, -.3 - g * .4, 0); emHand(p, r, -1, lerp(.76, -.15, g), lerp(.72, .5, g), lerp(.42, .33, g), k, .8, -.3 - g * .4, 0);
      p.torso[0] = (.12 + .1 * g) * k; p.torso[2] = w * .16; p.root[2] = w * .07; p.head[2] = -w * .1 + .16 * g; p.head[0] = -.12 * k; r.toff[0] = -w * .05; r.toff[1] = -.03 + Math.abs(S(t * 6.6)) * .05 * g; p.shinL[0] = .15 + Math.max(0, w) * .8; p.shinR[0] = .15 + Math.max(0, -w) * .8; r.mood = g > .5 ? 'happy' : 'soft';
    },
    // Opens slowly, folds someone in, and pats their back.
    bram(t, p, r) {
      const k = emHold(t, 0, .45, 2.2, 2.55), g = emHold(t, .75, 1.2, 2.1, 2.45), pat = Math.max(0, S((t - 1.2) * 11)) * emHold(t, 1.2, 1.3, 2.0, 2.1); emStand(p, r, .2); r.quick = 11;
      emHand(p, r, 1, lerp(.92, .12, g), lerp(.66, .4, g), lerp(.4, .56, g), k, .9, -.35, 0); emHand(p, r, -1, lerp(.92, .1, g), lerp(.66, .6, g), lerp(.4, .5, g) + pat * .11, k, .9, -.2, 0);
      const w = S(t * 3.1) * k; p.torso[0] = (.08 + .16 * g) * k; p.torso[2] = w * .09; p.root[2] = w * .03; p.head[0] = -.2 * k; p.head[2] = .14 * g - w * .05; r.toff[0] = -w * .05; r.toff[1] -= .03 * g; p.legL[2] = .22; p.legR[2] = -.22;
    },
    // One hand on her heart; the other reaches out, turns, and draws the worry in.
    nerin(t, p, r) {
      const k = emHold(t, 0, .35, 2.25, 2.56), o = emHold(t, .15, .75, 1.15, 1.75), w = S(t * 2.6) * k; emStand(p, r, .03); r.quick = 10;
      emHand(p, r, -1, -.02, .46, .3, k, 1, -.4, 0); emHand(p, r, 1, lerp(.03, .52, o), lerp(.38, .66, o) + S(o * Math.PI) * .06, lerp(.34, .5, o), k, .8, -.6, 0); p.torso[0] = (.1 + .1 * o) * k; p.torso[2] = w * .06; p.torso[1] = -.14 * o; p.head[2] = (.2 - w * .06) * k; p.head[0] = -.04 * k; p.legL[0] = -.3 * k; p.shinL[0] = .34 * k + .06; p.legR[0] = .14 * k; r.toff[1] -= .02 * k;
      r.mood = t > 1.55 && t < 2.3 ? 'shut' : 'soft';
    },
    // Gets down to eye level, pats a shoulder, and thumps his heart.
    ozan(t, p, r) {
      const k = emHold(t, 0, .22, 2.25, 2.55), g = emRise(t, 1.35, 1.6), pat = Math.max(0, S((t - .3) * 12.5)) * (1 - g), th = Math.max(0, S((t - 1.6) * 12)) * emHold(t, 1.6, 1.65, 2.1, 2.2); emStand(p, r); r.quick = 19;
      emSquat(p, r, .015 + .13 * k); emHand(p, r, -1, lerp(.6, -.02, g), lerp(.84 - pat * .2, .45, g), lerp(.4, .3 + th * .13, g), k, .8, -.5, 0); emHand(p, r, 1, lerp(.26, .62, g), lerp(.12, .46, g), lerp(.18, .5, g), k, 1, -.3, -.3);
      p.torso[0] = (.24 - .12 * g) * k; p.torso[1] = (.2 - .2 * g) * k; p.head[0] = (-.2 + pat * .05 + th * .06) * k; p.head[2] = (.18 - .3 * g) * k; r.toff[1] -= pat * .015 + th * .02;
    }
  }
};

const ANIM = {
  idle(t, p, r) { if (HEROES[r.id]) return guard(t,p,r); const b = S(t * 2.2); p.torso[0] = .03 + b * .025; p.head[1] = S(t * .6) * .18; p.armL[2] = .16 + b * .03; p.armR[2] = -.16 - b * .03; p.foreL[0] = p.foreR[0] = -.25; r.toff[1] = b * .012;
  },
  run(t, p, r) { const f = r.id === 'bram' ? 9 : 12.5, a = S(t * f), h = r.id === 'nerin' ? .6 : .95; p.legL[0] = a * h; p.legR[0] = -a * h; p.shinL[0] = Math.max(0, -C(t * f)) * 1.2 + .15; p.shinR[0] = Math.max(0, C(t * f)) * 1.2 + .15;
    p.armL[0] = -a * .9; p.armR[0] = a * .9; p.armL[2] = .15; p.armR[2] = -.15; p.foreL[0] = p.foreR[0] = -1; p.torso[0] = .24; p.torso[1] = a * .15; r.toff[1] = Math.abs(C(t * f)) * .1;
    if (r.id === 'nerin') { p.armL[0] = p.armR[0] = .75; p.foreL[0] = p.foreR[0] = -.1; } },
  dash(t, p) { p.root[0] = .5; p.armL[0] = p.armR[0] = 1.1; p.legL[0] = -.7; p.legR[0] = .8; p.shinR[0] = .8; p.shinL[0] = .5; },
  hurt(t, p) { p.torso[0] = -.35; p.head[0] = -.25; p.armL[2] = .8; p.armR[2] = -.8; },
  down(t, p, r) { p.root[0] = -1.5; r.toff[1] = -.5; p.armL[2] = 1; p.armR[2] = -1; },
  // attacks
  a1(t, p) { const k = t < .09; p.torso[1] = k ? .7 : -.7; p.armR[0] = k ? -2.4 : -1.1; p.foreR[0] = k ? -1 : -.1; p.armL[0] = -.8; p.foreL[0] = -1.2; p.legL[0] = -.4; p.legR[0] = .4; },
  a2(t, p) { const k = t < .09; p.torso[1] = k ? -.7 : .7; p.armL[0] = k ? -2.4 : -1.1; p.foreL[0] = k ? -1 : -.1; p.armR[0] = -.8; p.foreR[0] = -1.2; p.legR[0] = -.4; p.legL[0] = .4; },
  a3(t, p, r) { const k = t < .14; p.armL[0] = p.armR[0] = k ? -2.9 : -.9; p.foreL[0] = p.foreR[0] = k ? -.6 : 0; p.torso[0] = k ? -.3 : .6; r.toff[1] = k ? .35 : -.1; p.shinL[0] = p.shinR[0] = k ? 1 : .3; },
  sweep1(t, p) { const k = t < .24; p.torso[1] = k ? 1.1 : -1; p.torso[0] = .2; p.armR[0] = p.armL[0] = -1.35; p.armR[2] = k ? -.3 : .7; p.armL[2] = k ? -.6 : .2; p.legL[0] = -.5; p.legR[0] = .4; },
  sweep2(t, p) { const k = t < .24; p.torso[1] = k ? -1.1 : 1; p.torso[0] = .2; p.armR[0] = p.armL[0] = -1.35; p.armR[2] = k ? .6 : -.2; p.armL[2] = k ? .3 : -.7; p.legR[0] = -.5; p.legL[0] = .4; },
  smash(t, p, r) { const k = t < .28; p.armL[0] = p.armR[0] = k ? -3 : -.7; p.torso[0] = k ? -.4 : .75; r.toff[1] = k ? .1 : -.18; p.legL[0] = -.5; p.shinL[0] = .7; p.legR[0] = .3; },
  flick(t, p) { const k = t < .08; p.armR[0] = -1.5; p.armR[2] = k ? .8 : -.7; p.torso[1] = k ? .5 : -.4; p.foreR[0] = k ? -1 : -.05; p.armL[0] = .5; p.armL[2] = .3; },
  breath(t, p) { p.torso[0] = .18 + S(t * 30) * .02; p.head[0] = -.05; p.armR[0] = p.armL[0] = -1.35; p.armR[2] = .45; p.armL[2] = -.45; p.foreR[0] = p.foreL[0] = -.5; p.legL[0] = -.45; p.legR[0] = .4; p.shinR[0] = .2; },
  cast(t, p, r) { const k = t < .15; p.armL[0] = p.armR[0] = k ? -2.6 : -1.5; p.armL[2] = k ? .6 : .25; p.armR[2] = k ? -.6 : -.25; p.torso[0] = k ? -.25 : .25; r.toff[1] = k ? .1 : 0; },
  ult(t, p, r) { const k = Math.min(1, t * 4); p.armL[0] = p.armR[0] = -2.7 * k; p.armL[2] = .55; p.armR[2] = -.55; p.head[0] = -.4; p.torso[0] = -.15; r.toff[1] = .3 * k + S(t * 9) * .04; p.shinL[0] = .6; p.legL[0] = -.3; },
  mirror(t, p) { p.armL[0] = p.armR[0] = -1.55; p.armL[2] = .35; p.armR[2] = -.35; p.torso[0] = .1; p.legL[0] = -.5; p.shinL[0] = .5; p.legR[0] = .35; },
  // shared gestures
  wave(t, p, r) { if (OWN.wave[r.id]) return OWN.wave[r.id](t, p, r); p.armR[2] = -2.65 + S(t * 11) * .3; p.foreR[2] = -.25 + S(t * 11) * .35; p.armL[2] = .3; p.foreL[0] = -.4; p.head[2] = .15; p.torso[2] = S(t * 5.5) * .06; r.toff[1] = Math.abs(S(t * 5.5)) * .06; r.mouth.scale.y = 1.2; },
  bow(t, p, r) { if (OWN.bow[r.id]) return OWN.bow[r.id](t, p, r); const k = clamp(t < 1.6 ? t * 3 : (2.2 - t) * 2, 0, 1); p.torso[0] = 1.05 * k; p.head[0] = .3 * k; p.armR[0] = -.9 * k; p.foreR[2] = .9 * k; p.foreR[0] = -1.1 * k; p.armL[0] = .6 * k; p.armL[2] = .5; p.legR[0] = .3 * k; },
  comfort(t, p, r) { if (OWN.comfort[r.id]) return OWN.comfort[r.id](t, p, r); const k = Math.min(1, t * 3); p.armL[0] = p.armR[0] = -1.3 * k; p.armL[2] = .75 - k * .6; p.armR[2] = -.75 + k * .6; p.foreL[0] = p.foreR[0] = -.9 * k; p.foreL[2] = -.5; p.foreR[2] = .5; p.torso[0] = .28; p.head[2] = S(t * 2.5) * .16; p.torso[2] = S(t * 2.5) * .08; p.legL[0] = -.35; p.shinL[0] = .5; r.toff[1] = -.05; },
  dance(t, p, r) { (DANCE[r.id] || DANCE.folk)(t, p, r); r.mouth.scale.y = 1.3; },
  // signature emotes
  // Alternating hits land on the drum sound, a crouching roll builds up, then a jump and a two-stick crash.
  solo(t, p, r) {
    const D = r.prop('soloDrum'), beat = .19, up = emRise(t, 2.1, 2.38), hit = emRise(t, 2.4, 2.5), post = emRise(t, 2.62, 2.8), end = emRise(t, 3.12, 3.34), play = 1 - up, q = (t + .05) / beat / 2, hop = S(clamp((t - 2.12) / .36, 0, 1) * Math.PI); r.prop('stickL'); r.prop('stickR'); r.quick = 24; emStand(p, r);
    const roll = emRise(t, 1.25, 2.0), hR = Math.abs(S(Math.PI * q)), hL = Math.abs(C(Math.PI * q)), pose = post * (1 - end), acc = 1 - roll * .35;
    for (const [i, h] of [[1, hL], [-1, hR]]) { const y0 = .22 + roll * .05 + h * .34 * acc * play, y = lerp(lerp(lerp(y0, 1.02, up), .38, hit), 1.0, pose), x = lerp(lerp(lerp(.2, .5, up), .2, hit), .56, pose), z = lerp(lerp(lerp(.34, .3, up), .4, hit), .22, pose); emHand(p, r, i, x, y, z, emHold(t, 0, .14, 3.2, 3.4), .9, -.35, -.2); const o = r.props[i > 0 ? 'stickL' : 'stickR'], a = lerp(.35 - h * .95 * play, -.3, hit), air = Math.max(up * (1 - hit), pose); emPoint(r, i, o, lerp(-i * .24, i * .5, air), lerp(-S(a), .85, air), lerp(C(a), .1, air)); }
    const crash = t > 2.46 ? Math.exp(-(t - 2.46) * 6) * C((t - 2.46) * 30) : 0, tap = Math.pow(1 - Math.min(hR, hL), 6) * play; p.torso[0] = (.2 + roll * .16) * play - .3 * up * (1 - hit) + .42 * hit * (1 - post) - .16 * pose; p.head[0] = -.2 + S(t * 16.5) * .16 * play - .1 * pose; p.head[2] = S(t * 8.3) * .16 * play + .14 * pose; p.torso[1] = S(t * 8.3) * .12 * play;
    const bend = .02 + .07 * roll * play + .09 * hit * (1 - post); emSquat(p, r, bend); p.legL[2] = .26; p.legR[2] = -.26; r.toff[1] += -.03 + hop * .42 + Math.abs(S(t * 8.3)) * .03 * play; p.shinL[0] += hop * 1.1; p.shinR[0] += hop * 1.1; p.legL[0] -= hop * .4; p.legR[0] -= hop * .4; p.shinR[0] += pose * 1.45; p.legR[0] -= pose * 1.15;
    if (D) { const s = emRise(t, 0, .16) * (1 - emRise(t, 3.2, 3.38)); D.visible = s > .02; D.scale.set(Math.max(.001, s * (1 + tap * .03 + crash * .09)), Math.max(.001, s * (1 - tap * .06 - crash * .2)), Math.max(.001, s * (1 + tap * .03 + crash * .09))); }
    const g = r.prop('gustRing'); if (g) { const u = clamp((t - 2.46) / .6, 0, 1); g.visible = u > 0 && u < 1; g.position.set(0, .7 * (1 - u), .62); g.scale.set(.5 + u * 1.7, 1.4, .5 + u * 1.7); g.rotation.y = t * 7; g.rings.forEach(m => emFlow(m, t, -.2 + u * .7, 1.2, 1 - u * u)); } r.mood = t < 1.25 ? 'happy' : t < 2.42 ? 'fierce' : 'shout'; r.mouth.scale.y = 1.4;
  },
  // Crouch and gather wind, ride it up through a tight tuck, open out and sink into a soft landing.
  flip(t, p, r) {
    const T0 = .25, T1 = .98, u = clamp((t - T0) / (T1 - T0), 0, 1), load = emHold(t, 0, .17, .2, .3), land = emHold(t, .95, 1.03, 1.08, 1.26), tuck = emHold(u, .08, .36, .6, .9); r.quick = 24;
    if (u > 0 && u < 1) { const y = 2.05 * 4 * u * (1 - u); p.root[0] = -TAU * emRise(u, .06, .92); r.snap = true; r.toff[1] = r.off[1] = y; p.legL[0] = -.1 - 1.75 * tuck; p.legR[0] = .1 - 1.75 * tuck; p.shinL[0] = p.shinR[0] = .15 + 1.85 * tuck; p.torso[0] = .5 * tuck; p.head[0] = .25 * tuck; const ex = 1 - tuck; emHand(p, r, 1, .34 + ex * .1, .22 + ex * .95 * (u < .5 ? 1 : .55), .5 - ex * .3, emRise(u, -.05, .2) * (1 - emRise(u, .82, 1.04)), .9, 0, 0); emHand(p, r, -1, .34 + ex * .1, .22 + ex * .95 * (u < .5 ? 1 : .55), .5 - ex * .3, emRise(u, -.05, .2) * (1 - emRise(u, .82, 1.04)), .9, 0, 0); }
    else { r.snap = true; emStand(p, r); emSquat(p, r, .02 + .27 * load + .2 * land); p.torso[0] = .5 * load + .34 * land; p.head[0] = -.4 * load - .3 * land; const w = emRise(t, T1, 1.1) * (1 - emRise(t, 1.14, 1.3)); p.armL[0] = p.armR[0] = .95 * load - .3 * w; p.armL[2] = .16 + 1.35 * w; p.armR[2] = -p.armL[2]; p.foreL[0] = p.foreR[0] = -.3; }
    r.mood = t < T0 ? 'fierce' : 'happy';
    const g = r.prop('gust'); if (g) { const k = emHold(t, .02, .24, .74, 1.02), h = Math.max(0, r.off[1]); g.position.y = h * .28; g.scale.set(.85 + load * .35 + u * .25, .55 + h * .52, .85 + load * .35 + u * .25); g.coils.forEach((m, i) => { m.rotation.y = -t * (13 + i * 2); emFlow(m, t, -.2 + emRise(t, .66, 1.02) * 1.1, emRise(t, .02 + i * .04, .3 + i * .05) * 1.4 - .2, k * 1.7); }); }
    const f = r.prop('gustRing'); if (f) { const v = clamp((t - .93) / .35, 0, 1); f.visible = v > 0 && v < 1; f.position.set(0, .02, 0); f.scale.set(.55 + v * 1.25, 1.3, .55 + v * 1.25); f.rotation.y = -t * 8; f.rings.forEach(m => emFlow(m, t, -.2 + v * .6, 1.2, 1 - v * v)); }
  },
  // Stretch, topple back, sleep while a flower rises and falls with each breath, then a twitch awake.
  nap(t, p, r) {
    r.prop('spade'); const fall = emRise(t, .5, .86), wake = emRise(t, 4.12, 4.45), s = emHold(t, 0, .3, .42, .7), lie = Math.min(1, fall * fall), b = S((t - 1) * 2.7) * emRise(t, 1, 1.3) * (1 - wake), bump = t > .86 ? Math.exp(-(t - .86) * 9) * Math.abs(S((t - .86) * 13)) : 0; r.quick = 15; emStand(p, r);
    p.root[0] = -1.45 * lie - .12 * s; r.toff[1] = lerp(-.02, -.48 + bump * .14, lie); r.toff[2] = .3 * lie; p.torso[0] = -.18 * s + (b * .05 + wake * .12) * lie; p.head[0] = -.2 * s + (.1 + b * .04 + wake * .2) * lie; p.head[2] = lie * (.13 + S(t * 1.35) * .05); const arms = emRise(t, 0, .32); p.armL[2] = .16 + 2.44 * arms; p.armR[2] = -p.armL[2]; p.foreL[0] = p.foreR[0] = -.3 * (1 - arms); p.foreL[2] = 1.4 * Math.max(arms * .45, lie); p.foreR[2] = -p.foreL[2];
    p.legL[0] = -.7 * lie - .06; p.shinL[0] = 1.2 * lie + .12; p.legR[2] = -.15; p.legR[0] = -.06 * (1 - lie) - bump * .8; p.shinR[0] = .12 * (1 - lie) + bump * .5; p.legL[2] = .1 + S(t * 1.35) * .07 * lie; r.mood = t < .5 ? 'ouch' : t > 4.2 ? 'calm' : 'shut';
    const f = r.prop('napFlower'); if (f) { const k = emRise(t, 1.05, 2.3) * (1 - emRise(t, 4.08, 4.4)); emSize(f, k * (1.12 + b * .1)); f.rotation.set(Math.PI / 2 + b * .07, S(t * 1.6) * .1, S(t * 1.35 + .5) * .13); }
  },
  // Rocks lift out of the soil and circle him while a jet from the can arcs onto the hat. The sprout grows gulp by gulp.
  water(t, p, r) {
    const k = emHold(t, .05, .4, 2.75, 3.1), pour = emHold(t, .5, .75, 2.35, 2.6), a = S(t * 5.4), gulp = pour * Math.max(0, S(t * 8.6)); emStand(p, r, .12); r.quick = 13;
    emHand(p, r, 1, .93, .88 + a * .03 * pour, .32, k, .7, -.8, 0); emLevel(r, 1, r.prop('can'), 0, .55, .06 + pour * .1 + a * .06); emHand(p, r, -1, .42, .16 + S(t * 8.6) * .03 * pour, .3, k, 1, .1, -.3);
    p.torso[2] = -.05 * k + a * .02 * pour; p.root[2] = a * .025 * k; p.head[2] = (.1 + S(t * 4.3) * .05) * k; p.head[0] = -.16 * k; p.legL[2] = .2; p.legR[2] = -.2; r.toff[1] += Math.abs(S(t * 4.3)) * .035 * k;
    const g = r.prop('stones'); if (g) g.children.forEach((c, i) => { const up = emHold(t, .04 + i * .07, .62 + i * .09, 2.35 + i * .05, 2.86 + i * .04), v = i / 5 * TAU + t * 1.5 + emRise(t, 0, 1.4) * .8, q = 1.12 + .16 * up; c.position.set(S(v) * q, .1 + up * (.62 + (i % 2) * .42 + S(t * 2.6 + i * 2) * .09), C(v) * q); c.rotation.set(t * 1.7 * (i % 2 ? 1 : -1) + i, t * 1.1 + i, 0); emSize(c, emHold(t, i * .03, .16 + i * .04, 2.96, 3.16) * 1.12); });
    const w = r.prop('pour'); if (w) { w.visible = pour > .01; emFlow(w.jet, t, -.2 + emRise(t, 2.3, 2.62) * 1.4, -.1 + emRise(t, .46, .74) * 1.35, 1 + a * .12); w.drops.forEach((c, i) => { const u = (t * 1.9 + i / 6) % 1, v = i * 2.4; c.position.set(-.04 + S(v) * (.1 + u * .66), 1.62 + u * .55 - u * u * 1.15, C(v) * (.1 + u * .66) - .1); emSize(c, pour * emHold(u, 0, .12, .75, 1) * 1.3 * emRise(t, .72, .85)); }); }
    const s = r.props.sprout; if (s) { const n = 1 + clamp((t - .75) / 1.75, 0, 1) * 1.15 + emHold(t, 2.4, 2.5, 2.52, 2.75) * .18; s.scale.set(n * (1 + gulp * .1), n * (1 - gulp * .09), n * (1 + gulp * .1)); s.rotation.set(S(t * 3.1) * .06 * k, 0, S(t * 4.3) * .1 * k); }
  },
  // Four strokes in the air beside her, then a flourish while a water fish loops the finished sign. Repeats if held.
  sign(t0, p, r) {
    const t = t0 % 3.4, g = r.prop('glyph'), f = r.prop('koi'), B = r.prop('brush'), done = emHold(t, 1.78, 2.05, 3.05, 3.35), wipe = emRise(t, 2.98, 3.32); emStand(p, r, .04); r.quick = 18;
    p.torso[1] = -.3 * (1 - done * .5); p.head[1] = -.24 - .2 * done; p.head[0] = -.16; p.legL[0] = -.22; p.shinL[0] = .3; p.legR[0] = .12; r.toff[1] = .02 + S(t * 3) * .015;
    let i = 0, u = 0; const at = [.22, .84, .9, 1.14, 1.2, 1.5, 1.56, 1.8]; for (let q = 0; q < 4; q++) if (t >= at[q * 2]) { i = q; u = emRise(t, at[q * 2], at[q * 2 + 1]); }
    if (g) { g.position.set(-1.02, 2.02 + S(t * 2.2) * .02, .42); g.rotation.set(-.1, .16, 0); const b = 1 + emHold(t, 1.8, 1.9, 1.92, 2.15) * .16; g.scale.setScalar(b); g.strokes.forEach((m, q) => emFlow(m, t, -.2 + wipe * 1.3, q < i ? 1.2 : q > i || t < at[0] ? -.2 : u * 1.2, 1)); }
    // The brush tip sits on the stroke being drawn; the hand follows with a shorter reach.
    const v = emV[6], w = emV[7]; if (g && B) { const s = g.strokes[i].geometry.userData.curve; s.getPoint(u, v); const ox = v.x, oy = v.y; v.applyEuler(g.rotation).add(g.position); r.root.updateWorldMatrix(true, false); r.j.torso.updateWorldMatrix(true, false); r.j.torso.worldToLocal(r.root.localToWorld(v)); const hx = .74 - ox * .42, hy = .46 + oy * .42; emHand(p, r, -1, lerp(hx, .62, done), lerp(hy, .2, done), lerp(.02, .22, done), emHold(t, 0, .2, 3.16, 3.38), .5, -.7, -.5); w.copy(emSpot(r, r.handR, w)); r.j.torso.worldToLocal(r.root.localToWorld(w)); v.sub(w); const len = v.length(); v.normalize(); v.lerp(emV[4].set(-.5, .8, .35), done).normalize(); emAim(r, -1, B, v.x, v.y, v.z); const slide = lerp(clamp(len - .74, -.28, .3), 0, done); B.position.set(0, -.05, 0).addScaledVector(emV[4].set(0, 1, 0).applyQuaternion(B.quaternion), slide); }
    emHand(p, r, 1, lerp(.42, .56, done), lerp(.16, .74, done), lerp(-.06, .34, done), emHold(t, 0, .25, 3.12, 3.38), .7, -.7, -.4);
    if (f) { const k = emHold(t, 1.8, 2.05, 2.98, 3.3), a = (t - 1.8) * 5.6 + .4; f.visible = k > .02; f.position.set(-1.02, 2.02, .42); f.rotation.set(.32, 0, -.38); f.fish.position.set(S(a) * .74, 0, C(a) * .74); f.fish.rotation.set(0, a + Math.PI / 2, S(a * 2) * .15); f.fish.scale.setScalar(Math.max(.001, k)); f.tail.rotation.y = S(t * 15) * .55; f.wake.rotation.y = a - .3; emFlow(f.wake, t, -.2, k * 1.4 - .2, 1); } r.mood = done > .4 ? 'happy' : 'soft';
  },
  // Settle down, breathe in the steam, two slow sips held in both hands, and a sigh.
  tea(t, p, r) {
    const c = r.prop('cup'), sit = emRise(t, 0, .4), sip = Math.max(emHold(t, .75, 1.1, 1.45, 1.8), emHold(t, 2.15, 2.45, 2.75, 3.05)), sigh = emHold(t, 3.0, 3.2, 3.35, 3.6), sm = emHold(t, .35, .7, 3.05, 3.4), n = S(t * 1.8); r.quick = 12;
    r.toff[1] = -.44 * sit; r.toff[0] = n * .012; p.legL[0] = p.legR[0] = -1.5 * sit; p.legL[2] = .55 * sit; p.legR[2] = -.55 * sit; p.shinL[0] = p.shinR[0] = 2 * sit; p.shinL[2] = -.7 * sit; p.shinR[2] = .7 * sit;
    const y = lerp(.5 + n * .012, .86, sip), z = lerp(.4, .42, sip), k = emRise(t, .02, .35); emHand(p, r, -1, .1, y, z, k, .9, -.75, 0); emHand(p, r, 1, .09, y - .02, z + .02, k, .9, -.75, 0); p.torso[0] = .06 - .06 * sip + .05 * sigh; p.torso[2] = n * .025; p.head[0] = lerp(.1, -.1, sip) - .1 * sigh; p.head[2] = n * .05 + .08 * sigh;
    if (c) { emLevel(r, -1, c, -.62 * sip, 0, 0); c.position.set(0, -.04, 0).addScaledVector(emV[4].set(.1, .06, .07).applyQuaternion(c.quaternion), 1); }
    const s = r.prop('steam'); if (s && c) { emSpot(r, c, s.position); s.position.y += .06; s.wisps.forEach((m, i) => { const u = (t * .55 + i * .37) % 1; emFlow(m, t, u * 1.5 - .5, u * 1.5, sm * (1 - sip * .75)); }); } r.mood = t < .5 || sigh > .5 ? 'soft' : 'shut';
  },
  // Three breaths swell a glowing bird on the end of the pipe. It shakes loose, circles him and lands on the glass hand.
  bird(t, p, r) {
    const P = r.prop('pipe'), b = r.prop('bird'), puff = Math.max(emHold(t, .28, .4, .56, .68), emHold(t, .72, .84, .98, 1.1), emHold(t, 1.12, 1.24, 1.44, 1.56)), off = emRise(t, 1.66, 2.12), perch = emRise(t, 3.0, 3.32), gone = emRise(t, 3.55, 3.76); emStand(p, r, .08); r.quick = 15;
    const hy = -.42 * (1 - off), blow = emHold(t, 0, .22, 1.55, 1.85), dx = S(hy - .42), dz = C(hy - .42), ph = 1 - off; p.torso[1] = -.42 * ph; p.head[1] = hy; p.torso[0] = (-.1 + puff * .16) * ph; p.head[0] = -.06 * ph;
    // The pipe goes from his lips to standing at his side.
    if (P) { const s = emHold(t, 0, .2, 3.55, 3.76); P.visible = s > .02; P.scale.setScalar(Math.max(.001, .82 * s)); emV[5].set(dx, .3, dz).normalize(); emV[6].set(S(hy) * .39, 1.0 + p.head[0] * -.1, C(hy) * .39 + .01).addScaledVector(emV[5], .405 * .82); emV[5].lerp(emV[7].set(-.08, 1, .06), off).normalize(); P.position.copy(emV[6]).lerp(emV[7].set(-.62, -.57, .2), off); P.quaternion.setFromUnitVectors(emUp, emV[5]); emSize(P.bulb, 1 - emRise(t, .3, 1.0) * (1 - emRise(t, 1.7, 2.4) * .75)); }
    emHand(p, r, -1, lerp(-dx * .1 + S(-hy) * .42 + .02, .6, off), lerp(1.0, .28, off), lerp(.52, .22, off), emHold(t, 0, .2, 3.5, 3.78), .8, -.6, 0);
    const wave = S(t * 5.2) * .05; emHand(p, r, 1, lerp(lerp(.34, .62, off), .7, perch), lerp(lerp(.1, .74 + wave, off), .72 - .1 * emHold(t, 3.2, 3.28, 3.32, 3.5), perch), lerp(lerp(.12, .3, off), .36, perch), emHold(t, 0, .2, 3.5, 3.78), .9, -.5, -.2);
    if (b) {
      const grow = (emRise(t, .3, .62) + emRise(t, .74, 1.06) + emRise(t, 1.14, 1.5)) / 3, tip = P ? emSpot(r, P.tip, emV[6]) : emV[6].set(-.9, 1.9, .9), fly = t - 1.66, a = -.95 + Math.max(0, fly) * 5.3, free = emHold(t, 1.62, 1.95, 3.0, 3.3), flap = S(t * 24) * .75;
      emV[7].set(S(a) * 1.12, 1.92 - C(a) * .5 + S(t * 6) * .05, C(a) * 1.12); emV[7].lerp(emSpot(r, r.handL, emV[4]).add(emV[3].set(.02, .26, .04)), perch); b.position.copy(tip).lerp(emV[7], off); b.rotation.set(-.15 * free, lerp(-.9 + S(t * 30) * .12 * emHold(t, 1.45, 1.55, 1.62, 1.7), lerp(a + Math.PI / 2, TAU + .1, perch), off), -.28 * free); emSize(b, grow * (1 + puff * .1) * 1.12 * (1 - gone) * emRise(t, .28, .4));
      const w = lerp(-1.15, lerp(flap, .7 - 1.75 * emRise(t, 3.3, 3.48), perch), emRise(t, 1.5, 1.7)); b.wings[0].rotation.z = w; b.wings[1].rotation.z = -w;
    }
    if (off > .4) { p.head[1] = lerp(S(-.95 + (t - 1.66) * 5.3) * .5, .3, perch) * emRise(t, 1.85, 2.1); p.head[0] = -.26 * (1 - perch); p.torso[1] = p.head[1] * .3; p.torso[2] = -.05; } r.toff[1] += .03 * emHold(t, 1.62, 1.75, 1.8, 2.0); r.mood = blow > .5 ? (puff > .4 ? 'shut' : 'calm') : 'happy'; r.mouth.scale.y = 1.6;
  },
  // The glove catches fire: notice, hop and shake, blow it out in two breaths, and wave off the smoke.
  hot(t, p, r) {
    const see = emHold(t, 0, .12, .28, .4), sh = emHold(t, .3, .4, 1.22, 1.4), bl = emHold(t, 1.3, 1.52, 1.98, 2.12), ok = emHold(t, 2.05, 2.25, 2.4, 2.58), s = S(t * 27), hop = Math.abs(S(t * 10.5)) * sh, side = S(t * 10.5) > 0 ? 1 : 0, puff = Math.max(emHold(t, 1.5, 1.56, 1.66, 1.74), emHold(t, 1.76, 1.82, 1.92, 2.0)); emStand(p, r); r.quick = 26;
    const x = .42 * see + (.62 + s * .17) * sh + .2 * bl + .4 * ok, y = .82 * see + (.62 + C(t * 27) * .1) * sh + .7 * bl + .3 * ok, z = .46 * see + .36 * sh + .5 * bl + .34 * ok, n = Math.max(.001, see + sh + bl + ok); emHand(p, r, -1, x / n, y / n, z / n, emHold(t, 0, .1, 2.36, 2.58), .8, -.6, 0);
    emHand(p, r, 1, lerp(lerp(.7, .12, bl), .02, ok), lerp(lerp(.72 + s * .06 * sh, .42, bl), 1.2, ok), lerp(lerp(.1, .42, bl), .42, ok), emHold(t, .1, .25, 2.28, 2.58), .9, -.4, 0);
    r.toff[1] = hop * .2 + .07 * S(clamp((t - .1) / .2, 0, 1) * Math.PI); p.legL[0] = -.1 - hop * side * .95; p.shinL[0] = .15 + hop * side * 1.3; p.legR[0] = -.1 - hop * (1 - side) * .95; p.shinR[0] = .15 + hop * (1 - side) * 1.3; p.torso[2] = S(t * 10.5) * .12 * sh; p.root[1] = -.16 * sh + S(t * 5.2) * .22 * sh; p.head[2] = S(t * 10.5) * .14 * sh + .1 * ok; p.torso[0] = -.12 * sh - .1 * see + (.02 + puff * .16) * bl - .08 * ok; p.head[0] = .1 * see + (.2 + puff * .06) * bl - .12 * ok; p.head[1] = -.35 * see - .3 * sh;
    const heat = emRise(t, .02, .22) * (1 - .45 * emRise(t, 1.5, 1.7)) * (1 - emRise(t, 1.78, 1.96)), F = r.prop('flames'); if (F) { F.visible = heat > .02; emAim(r, -1, F, -s * .55 * sh, 1, -.15 + puff * .9 * bl); F.tongues.forEach((f, i) => { const q = f.big * heat * (1.45 + S(t * (19 + i * 3) + i * 2) * .24); f.visible = q > .02; f.scale.set(Math.max(.001, q * .95), Math.max(.001, q * (1.1 + S(t * 23 + i * 4) * .28)), Math.max(.001, q * .95)); f.rotation.z = S(t * 13 + i * 1.7) * .2; }); emSize(F.halo, heat * (1 + S(t * 31) * .12)); }
    const S0 = r.prop('puff'); if (S0) { const u = (t - 1.86) / .68; S0.visible = u > 0 && u < 1; if (t < 1.9 || !S0.userData.at) { emSpot(r, r.handR, S0.position); S0.userData.at = 1; } S0.balls.forEach((c, i) => { const v = clamp(u * 1.15 - i * .035, 0, 1), a = i * 2.4; c.position.set(S(a) * .13 * (.4 + v) - v * .42, .06 + v * (.75 + i * .05), C(a) * .13 * (.4 + v)); emSize(c, emHold(v, 0, .25, .5, 1) * (1.15 + v * .7)); }); } r.mood = t < .14 ? 'calm' : t < 1.36 ? 'ouch' : t < 2.04 ? 'shut' : 'happy';
  },
  // folk and story
  sad(t, p) { p.head[0] = .5; p.torso[0] = .22; p.armL[2] = .05; p.armR[2] = -.05; p.torso[2] = S(t) * .03; },
  shake(t, p) { p.head[1] = S(t * 13) * .5; p.torso[0] = .15; p.head[0] = .25; },
  kneel(t, p, r) { r.toff[1] = -.36; p.legL[0] = -1.5; p.shinL[0] = 1.5; p.legR[0] = .15; p.shinR[0] = 1.5; p.torso[0] = .45; p.head[0] = .5; p.armL[0] = -.7; p.foreL[0] = -.8; p.armR[2] = -.2; },
  float(t, p, r) { r.toff[1] = .35 + S(t * 1.7) * .12; p.armL[2] = .7 + S(t * 1.7) * .1; p.armR[2] = -.7 - S(t * 1.7) * .1; p.legL[0] = .25; p.shinL[0] = .5; p.shinR[0] = .3; p.torso[0] = -.05; },
  toll(t, p, r) { r.toff[1] = .6; p.armL[0] = p.armR[0] = t < .5 ? -2.9 : -1.2; p.torso[0] = t < .5 ? -.3 : .3; p.shinL[0] = .7; }
};
const DANCE = {
  // Rimshot Shuffle: sticks patter on the air, clack overhead on every fourth beat, and end in a spinning jump.
  suri(t0, p, r) {
    const t = t0 % 4.2, b = t / .35, bar = b % 4, s = S(b * Math.PI), c = S(b * Math.PI / 2), run = 1 - emRise(t, 3.1, 3.3), clack = emHold(bar, 2.7, 3.02, 3.4, 3.85) * run, jump = S(clamp((t - 3.24) / .42, 0, 1) * Math.PI), pose = emRise(t, 3.46, 3.7) * (1 - emRise(t, 3.98, 4.2)); emStand(p, r); r.quick = 20; r.prop('stickL'); r.prop('stickR');
    r.toff[0] = c * .2 * run; r.toff[1] = -.03 + Math.abs(s) * .1 * run + jump * .55 + clack * .05; p.root[1] = S(b * Math.PI / 4) * .42 * run + TAU * emRise(t, 3.22, 3.68); r.snap = t > 3.2; p.root[2] = -c * .1 * run; p.torso[2] = c * .22 * run; p.torso[1] = s * .26 * run; p.head[2] = -c * .16 * run - .16 * pose; p.head[0] = -.1 * clack - .14 * pose;
    p.legL[0] = -Math.max(0, s) * .75 * run - jump * .9 - pose * 1.3; p.shinL[0] = .1 + Math.max(0, s) * 1.0 * run + jump * 1.3 + pose * 1.65; p.legR[0] = -Math.max(0, -s) * .75 * run - jump * .5; p.shinR[0] = .1 + Math.max(0, -s) * 1.0 * run + jump * 1.1; p.legL[2] = .12 + Math.max(0, c) * .3 * run; p.legR[2] = -.12 + Math.min(0, c) * .3 * run;
    for (const i of [1, -1]) { const h = Math.max(0, s * i) * run, up = Math.max(clack, pose); emHand(p, r, i, lerp(.32 + h * .06, lerp(.32, .56, pose), up), lerp(.34 + h * .36, 1.2, up), lerp(.42, .14, up), 1 - emRise(t, 4.02, 4.2), .9, -.4, 0); const a = .3 - h * .9; emPoint(r, i, r.props[i > 0 ? 'stickL' : 'stickR'], lerp(-i * .3, i * lerp(-.72, .5, pose), up), lerp(-S(a), .8, up), lerp(C(a), .3, up)); } r.mood = pose > .5 || clack > .5 ? 'shout' : 'happy';
  },
  // Barn Stomp: stomp, stomp, clap, slap, one slow turn, and a two-footed landing that jolts the stones out of the ground.
  bram(t0, p, r) {
    const t = t0 % 4.2, B = .46, b = t / B, n = Math.floor(b), f = b - n, bar = n % 4, go = 1 - emRise(t, 3.05, 3.2), i = n % 2 ? -1 : 1, lift = S(Math.PI * Math.min(1, f / .72)) * go, thud = Math.exp(-((f + .28) % 1) * 9) * go, leap = S(clamp((t - 3.22) / .36, 0, 1) * Math.PI), slam = emRise(t, 3.5, 3.6), pose = slam * (1 - emRise(t, 4.0, 4.2)), jolt = t > 3.56 ? Math.exp(-(t - 3.56) * 7) : 0; emStand(p, r, .22); r.quick = 17;
    const hop = i > 0 ? 'L' : 'R', st = i > 0 ? 'R' : 'L'; p['leg' + hop][0] -= lift * 1.05; p['shin' + hop][0] += lift * 1.15; p.legL[2] = .2 + pose * .16; p.legR[2] = -.2 - pose * .16; p['leg' + st][2] -= i * -.06 * lift; r.toff[1] += -thud * .05 + leap * .42; r.toff[0] = -i * .09 * lift; p.torso[2] = i * .15 * lift; p.head[2] = -i * .12 * lift; p.root[1] = TAU * [0, 1, 2, 3].reduce((q, k) => q + emRise(t, (3 + k) * B, (3 + k) * B + .3) / 4, 0); r.snap = t < 3.2;
    const clap = bar === 2 ? emHold(f, 0, .5, .75, 1) * go : 0, slap = bar === 3 ? emHold(f, 0, .32, .55, .95) * go : 0; p.torso[0] = .06 + .2 * slap + .16 * jolt - .1 * leap;
    for (const q of [1, -1]) { const sw = q === i ? lift : -lift * .4, open = 1 - emRise(f, .1, .5); let x = .52, y = .26 + sw * .3, z = .34 + sw * .12; x = lerp(x, .09 + open * .5, clap); y = lerp(y, .82, clap); z = lerp(z, .5, clap); x = lerp(x, .3, slap); y = lerp(y, .02, slap); z = lerp(z, .52, slap); x = lerp(x, .72, leap); y = lerp(y, .95, leap); const h = pose; x = lerp(x, .88, h); y = lerp(y, .56 - jolt * .16, h); z = lerp(z, .32, h); emHand(p, r, q, x, y, z, 1 - emRise(t, 4.02, 4.2), .9, -.3, -.2); }
    if (slam > .3) r.toff[1] -= .1 * pose + .08 * jolt; p.shinL[0] += .25 * pose + leap * .7; p.shinR[0] += .25 * pose + leap * .7; p.legL[0] -= .2 * pose + leap * .4; p.legR[0] -= .2 * pose + leap * .4; p.head[0] = -.12 - .16 * pose; const g = r.prop('stones'); if (g) { const u = clamp((t - 3.54) / .6, 0, 1); g.visible = u > 0 && u < 1; g.children.forEach((c, k) => { const a = k / 5 * TAU + .5, w = clamp(u * 1.12 - k * .02, 0, 1); c.position.set(S(a) * (1.0 + w * .22), .04 + 4 * w * (1 - w) * (.62 + (k % 2) * .3), C(a) * (1.0 + w * .22)); c.rotation.set(w * 5 + k, k, w * 3); emSize(c, emHold(w, 0, .1, .84, 1)); }); } r.mood = pose > .4 ? 'shout' : 'happy';
  },
  // Ribbon Turn: two gliding turns that rise and dip with the ribbon trailing from her hand, closing on a long still line.
  nerin(t0, p, r) {
    const t = t0 % 4.2, sp = emRise(t, .1, 3.25), a = TAU * 2 * sp, v = S(clamp(t / 3.3, 0, 1) * Math.PI), w = S(t * 3.4), fin = emRise(t, 2.95, 3.4), end = emRise(t, 4.0, 4.2), k = 1 - end; emStand(p, r, .03); r.quick = 14; r.snap = true; p.root[1] = a;
    r.toff[1] = .03 + (.07 + w * .09) * v; p.torso[2] = (w * .2 * v + .12 * fin) * k; p.root[2] = -w * .06 * v; p.head[0] = (-.14 - .1 * fin) * k; p.head[2] = (-w * .14 * v + .1 * fin) * k; p.head[1] = -.25 * fin * k; p.legR[0] = .75 * v + .3 * fin * k; p.shinR[0] = .55 * v + .3 * fin * k + .06; p.legR[2] = -.1 + .28 * fin * k; p.legL[0] = -.12 * v - .1 * fin * k;
    const hy = lerp(.86 + w * .2, 1.17, fin); emHand(p, r, -1, lerp(.72, .62, fin), hy, lerp(.16, .1, fin), emRise(t, 0, .25) * k, .7, -.6, -.2); emHand(p, r, 1, .8, lerp(.5 - w * .24, .5, fin), lerp(-.06, .12, fin), emRise(t, 0, .25) * k, .5, -.6, -.4);
    const g = r.prop('ribbon'); if (g) { const h = emSpot(r, r.handR, emV[6]); g.position.set(0, h.y - .02, 0); g.rotation.y = Math.atan2(h.x, h.z); const q = Math.hypot(h.x, h.z); g.scale.set(clamp(q / .78, .7, 1.15), .82 + w * .1, clamp(q / .78, .7, 1.15)); g.bands.forEach((m, i) => emFlow(m, t * .9, -.2 + emRise(t, 3.6, 4.15) * 1.45, -.2 + emRise(t, .08 + i * .12, .95 + i * .12) * 1.45, 1)); } r.mood = fin > .5 ? 'shut' : 'happy';
  },
  // Kiln Strut: two struts each way with rolling forearms, a flick of sparks, a heel spin and a lean with a flame in hand.
  ozan(t0, p, r) {
    const t = t0 % 4.2, b = t / .4, s = S(b * Math.PI) * 1.15, bar = b % 4, way = S(b * Math.PI / 4 + .4), go = 1 - emRise(t, 2.75, 2.95), spin = emRise(t, 2.72, 3.22), pose = emRise(t, 3.16, 3.4) * (1 - emRise(t, 4.02, 4.2)), k = 1 - emRise(t, 4.0, 4.2), fl = emHold(bar, 2.6, 2.95, 3.4, 3.95) * go, a = t * 13; emStand(p, r, .16); r.quick = 19;
    r.toff[0] = way * .27 * go - .06 * pose; r.toff[1] += -Math.abs(s) * .045 * go + S(spin * Math.PI) * .1; p.root[1] = way * .42 * go + TAU * spin; r.snap = t > 2.7; p.root[2] = -s * .12 * go + .07 * pose; p.torso[2] = s * .2 * go - .2 * pose; p.torso[1] = s * .34 * go + .2 * pose; p.torso[0] = -.1 * go - .16 * pose; p.head[0] = .08 * Math.abs(s) * go - .04 * pose; p.head[1] = -s * .22 * go - .12 * pose; p.head[2] = -s * .1 * go + .2 * pose;
    p.legL[0] -= Math.max(0, s) * .8 * go + .3 * pose; p.shinL[0] += Math.max(0, s) * .95 * go; p.legR[0] -= Math.max(0, -s) * .8 * go + S(spin * Math.PI) * .8; p.shinR[0] += Math.max(0, -s) * .95 * go + S(spin * Math.PI) * 1.2 + .2 * pose; p.legL[2] = .16 + .16 * pose; p.legR[2] = -.16 - .06 * pose;
    for (const i of [1, -1]) { const o = i > 0 ? 0 : Math.PI; let x = .12, y = .5 + S(a + o) * .14, z = .46 + C(a + o) * .1; x = lerp(x, .74, fl); y = lerp(y, i > 0 ? .92 : .5, fl); z = lerp(z, .3, fl); const w = S(spin * Math.PI); x = lerp(x, .16, w); y = lerp(y, .52, w); z = lerp(z, .36, w); x = lerp(x, i > 0 ? .7 : .33, pose); y = lerp(y, i > 0 ? .86 : .1, pose); z = lerp(z, i > 0 ? .3 : .1, pose); emHand(p, r, i, x, y, z, emRise(t, 0, .15) * k, .9, -.5, 0); }
    const F = r.prop('palm'); if (F) { const h = Math.max(emHold(t, 3.3, 3.55, 3.95, 4.15), fl * .8); emSpot(r, r.handL, F.position); F.position.y += .1; F.visible = h > .02; F.tongues.forEach((f, i) => { const q = f.big * h * (1.2 + S(t * (17 + i * 3) + i * 2) * .22); f.scale.set(Math.max(.001, q), Math.max(.001, q * (1.1 + S(t * 21 + i * 4) * .25)), Math.max(.001, q)); f.rotation.z = S(t * 11 + i * 1.7) * .18; }); } r.mood = go > .5 ? (fl > .4 ? 'happy' : 'calm') : pose > .3 ? 'happy' : 'calm';
  },
  folk(t, p, r) { const s = S(t * 8); r.toff[1] = Math.abs(s) * .13; p.armL[2] = 2.2 + s * .4; p.armR[2] = -2.2 + s * .4; p.legL[0] = -Math.max(0, s) * .7; p.legR[0] = -Math.max(0, -s) * .7; p.torso[2] = s * .14; }
};
