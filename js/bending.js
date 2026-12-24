'use strict';

// How far a spinning kick has turned, in radians, some seconds after contact. The pose and the fire share it.
const WHIP = 0.26;
const whip = (t) => TAU * (1 - (1 - clamp(t / WHIP, 0, 1)) ** 1.6);

// Pose in local joint space. The planted leg compensates for the hip drop.
function guard(t, p, r) {
  const breath = S(t * 2.6),
    earth = r.id === 'bram',
    water = r.id === 'nerin';
  const bend = earth ? 0.51 : water ? 0.19 : 0.29;
  p.legL[0] = -bend - 0.25;
  p.legR[0] = 0.25 - bend;
  p.shinL[0] = p.shinR[0] = bend * 2;
  p.legL[2] = earth ? 0.38 : 0.16;
  p.legR[2] = -p.legL[2];
  r.toff[1] = (earth ? -0.16 : -0.05) + breath * 0.017;
  p.torso[1] = earth ? -0.14 : -0.46;
  p.head[1] = -p.torso[1] * 0.83;
  p.armL[0] = -1.1 + breath * 0.05;
  p.foreL[0] = -0.45;
  p.armR[0] = -0.24;
  p.foreR[0] = -1.55;
  p.armL[2] = 0.27;
  p.armR[2] = -0.4;
  if (water) {
    p.armL[2] = 1.1 + breath * 0.22;
    p.armR[2] = -0.82 + breath * 0.17;
    p.foreR[0] = -0.9;
    p.torso[1] += breath * 0.18;
  } else if (r.id === 'ozan') {
    p.foreR[0] = -2.15;
    p.foreL[0] = -1.3;
    p.armL[0] = -0.8;
  } else if (r.id === 'suri') {
    p.armR[2] = -1.3;
    p.foreR[0] = -0.22;
    p.armR[0] = 0.4;
    r.toff[0] = 0.06 * breath;
  }
}
function form(t, p, r, side, duration) {
  guard(t, p, r);
  const u = clamp(t / duration, 0, 1),
    out = Math.sin(Math.PI * u);
  const lead = side > 0 ? 'L' : 'R',
    back = side > 0 ? 'R' : 'L';
  p.legL[0] -= 0.22 * out;
  p.shinL[0] += 0.3 * out;
  r.toff[1] -= 0.07 * out;
  p.torso[1] = side * (0.65 - 1.34 * out);
  p.head[1] = -p.torso[1] * 0.75;
  const arm = p['arm' + lead],
    fore = p['fore' + lead];
  arm[0] = -0.35 - 1.24 * out;
  arm[2] = side * (1 - out);
  fore[0] = -1.5 * (1 - out);
  p['arm' + back][0] = 0.22;
  p['fore' + back][0] = -1.36;
  if (r.id === 'suri' || r.id === 'nerin') {
    arm[2] = side * C(u * Math.PI) * 1.3;
    p['arm' + back][2] = -side * 1.4;
    p['fore' + back][0] = -0.2;
    arm[0] -= 0.46 * S(2 * Math.PI * u);
  }
  if (r.id === 'bram') {
    r.prop('rock' + lead);
    p.torso[0] = 0.28 * out;
  }
}
Object.assign(ANIM, {
  bendLeft(t, p, r) {
    form(t, p, r, 1, HEROES[r.id].beat);
  },
  bendRight(t, p, r) {
    form(t, p, r, -1, HEROES[r.id].beat);
  },
  bendKick(t, p, r) {
    const u = clamp(t / 0.52, 0, 1),
      k = S(Math.PI * u) ** 0.6;
    // Wind up away from the strike, extend facing forward, then whip all the way round.
    p.root[1] = u < 0.5 ? -1.28 * S(TAU * u) : wrap(whip((u - 0.5) * 0.52));
    r.snap = true;
    p.legR[0] = -1.84 * k;
    p.legR[2] = -0.65 * S(TAU * u);
    p.shinR[0] = Math.max(0, 0.8 * C(u * Math.PI));
    p.legL[0] = -0.3;
    p.shinL[0] = 0.55;
    p.armR[2] = -1.36;
    p.armL[2] = 1.6;
    p.torso[0] = -0.4 * k;
    r.toff[1] = (r.id === 'suri' ? 0.66 : 0.23) * 4 * u * (1 - u);
  },
  // Nerin's third strike: scoop low behind the hip, then push the wave away with both palms.
  bendSurge(t, p, r) {
    guard(t, p, r);
    const u = clamp(t / HEROES[r.id].beat, 0, 1),
      load = S(Math.PI * clamp(u / 0.46, 0, 1)),
      push = clamp((u - 0.3) / 0.22, 0, 1) * clamp((1 - u) * 6, 0, 1);
    r.toff[1] -= 0.2 * load;
    r.toff[2] = 0.14 * push - 0.08 * load;
    p.torso[1] = 0.7 * load;
    p.torso[0] = 0.24 * load + 0.3 * push;
    p.head[1] = -p.torso[1] * 0.8;
    p.armR[0] = 0.7 * load - 1.55 * push;
    p.armL[0] = -0.2 * load - 1.5 * push;
    p.armR[2] = -0.5 * (1 - push);
    p.armL[2] = 0.5 * (1 - push);
    p.foreL[0] = p.foreR[0] = -0.7 * (1 - push);
    p.legL[0] -= 0.45 * push;
    p.legR[0] += 0.3 * push;
    p.shinL[0] += 0.4 * push + 0.3 * load;
  },
  bendTide(t, p, r) {
    guard(t, p, r);
    const u = clamp(t / 0.96, 0, 1),
      wave = S(Math.PI * u);
    // Shift from the back heel to the front as one palm scoops and the other presses.
    r.toff[0] = 0.15 * C(Math.PI * u);
    r.toff[1] -= 0.14 * wave;
    p.torso[1] = 0.85 - 1.6 * u;
    p.head[1] = -p.torso[1] * 0.8;
    p.torso[0] = 0.18 - 0.34 * S(TAU * u);
    p.armR[0] = -0.25 - 2.2 * wave;
    p.armL[0] = -2.2 + 1.5 * wave;
    p.armR[2] = -0.4 - 0.9 * wave;
    p.armL[2] = 1.1 - 0.85 * wave;
    p.foreL[0] = -0.45;
    p.foreR[0] = -0.55;
    p.shinL[0] += 0.75 * wave;
    p.legL[0] -= 0.65 * wave;
  },
  bendLift(t, p, r) {
    guard(t, p, r);
    const k = (1 - C(Math.PI * clamp((t - 0.13) / 0.32, 0, 1))) / 2;
    p.torso[0] = 0.58 - k * 0.82;
    p.torso[1] = 0;
    p.armR[0] = p.armL[0] = -0.32 - 2.51 * k;
    p.foreR[0] = p.foreL[0] = -0.25;
    p.armL[2] = 0.42;
    p.armR[2] = -0.42;
    r.toff[1] = -0.19 + 0.18 * k;
    p.head[0] = -0.28 * k;
  },
  bendVortex(t, p, r) {
    const u = clamp(t / 0.96, 0, 1),
      k = S(u * Math.PI);
    r.snap = true;
    p.root[1] = wrap(TAU * u);
    p.torso[2] = 0.24 * S(TAU * u);
    p.armR[2] = -1.5 - k;
    p.armL[2] = 1.5 + k;
    p.legL[0] = -1.12 * k;
    p.shinL[0] = k;
    p.shinR[0] = 0.4 * k;
    r.toff[1] = 0.96 * 4 * u * (1 - u);
  },
});
for (const key of Object.keys(ANIM)) if (key.startsWith('bend')) EXPR[key] = 'fierce';

// Reuse tapered 3D strokes across casts. Only scale, spin and opacity change.
const WIND = ['#eaffff', '#91e2e2', '#ffffff'];
const WAVE = ['#168dd8', '#52ddff', '#d9fcff'];
const HEAT = ['#f23919', '#ff921b', '#fff2a1'];
const STONE = ['#79452f', '#a86c3b', '#e9ae63'];

// Bake coloured shapes into one cached mesh: [geometry, colour, position, scale, rotation]. Upward faces are lighter.
// A colour can also be a function of the vertex number.
const baked = (key, parts) =>
  cacheG(key, () => {
    const pos = [], col = [], c = new THREE.Color(), n = new V3(), M = new THREE.Matrix4(), E = new THREE.Euler();
    for (const [g, colour, at = [0, 0, 0], size = [1, 1, 1], turn = [0, 0, 0]] of parts()) {
      const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(
        M.compose(new V3(...at), new THREE.Quaternion().setFromEuler(E.set(...turn)), new V3(...size)),
      );
      q.computeVertexNormals();
      const p = q.attributes.position, N = q.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        if (typeof colour === 'function') colour(c, i);
        else c.set(colour).multiplyScalar(0.8 + 0.2 * n.fromBufferAttribute(N, i).y);
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        col.push(c.r, c.g, c.b);
      }
      q.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
  });
// Play a baked shape as a short effect.
function bakedFX(g, dur, up, x, z, op = 1) {
  const m = G.fx.mat('#ffffff', op);
  m.vertexColors = true;
  m.depthWrite = true;
  return G.fx.mesh(g, m, dur, (e, k, t) => up(e, k, m, t), x, 0, z).e;
}

// A ribbon is a strip of three colour bands that turns its face to the camera. draw(f) asks f(u, p) to place
// each point and set its half width w, opacity a and whiteness h. Finished ribbons are picked up again.
const RIB = 48, ribbons = [];
const WATER = [[-1, -0.35, '#0f86dc', 0.8], [-0.35, 0.45, '#35bdfb', 0.84], [0.45, 1, '#e6fbff', 0.96]];
const WINDY = [[-1, -0.3, '#7fd9dc', 0.62], [-0.3, 0.45, '#d3f7f7', 0.72], [0.45, 1, '#ffffff', 0.95]];
const FLAME = [[-1, -0.25, '#f23919', 0.85], [-0.25, 0.4, '#ff921b', 0.92], [0.4, 1, '#fff2a1', 0.95]];
function ribbon(bands, parent = G.scene) {
  const idle = (q) => {
    let o = q.m;
    while (o.parent) o = o.parent;
    return o !== G.scene;
  };
  let r = ribbons.find(idle);
  if (!r) {
    const g = new THREE.BufferGeometry(), index = [], rows = (RIB + 1) * 6;
    for (let i = 0; i < RIB; i++)
      for (let j = 0; j < 6; j += 2) {
        const v = i * 6 + j;
        index.push(v, v + 1, v + 6, v + 1, v + 7, v + 6);
      }
    g.setIndex(index);
    for (const [n, size] of [['position', 3], ['color', 4]])
      g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(rows * size), size).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.Mesh(g, (matCache.ribbon ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
    m.frustumCulled = false;
    const pts = Array.from({ length: RIB + 1 }, () => new V3()), along = new V3(), n = new V3(), last = new V3();
    r = { m, c: [0, 1, 2].map(() => new THREE.Color()) };
    r.draw = (f) => {
      const P = g.attributes.position.array, K = g.attributes.color.array;
      pts.forEach((p, i) => {
        p.w = 0.1;
        p.a = 1;
        p.h = 0;
        f(i / RIB, p);
      });
      last.set(0, 1, 0);
      pts.forEach((p, i) => {
        along.subVectors(pts[Math.min(i + 1, RIB)], pts[Math.max(i - 1, 0)]);
        n.subVectors(G.cam.position, p).cross(along);
        if (n.lengthSq() < 1e-8) n.copy(last);
        else if (n.normalize().dot(last) < 0) n.negate();
        last.copy(n);
        for (let j = 0; j < 6; j++) {
          const b = r.bands[j >> 1], c = r.c[j >> 1], v = i * 6 + j, w = p.w * b[j & 1];
          P[v * 3] = p.x + n.x * w;
          P[v * 3 + 1] = p.y + n.y * w;
          P[v * 3 + 2] = p.z + n.z * w;
          K[v * 4] = c.r + (1 - c.r) * p.h;
          K[v * 4 + 1] = c.g + (1 - c.g) * p.h;
          K[v * 4 + 2] = c.b + (1 - c.b) * p.h;
          K[v * 4 + 3] = b[3] * p.a;
        }
      });
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    };
    ribbons.push(r);
  }
  r.bands = bands;
  bands.forEach((b, i) => r.c[i].set(b[2]));
  parent.add(r.m);
  return r;
}

// Jagged cracks that open in the ground and close again. They draw beneath the red warnings.
function crack(x, z, size, dur = 1.1) {
  const g = cacheG('crack', () => {
    const v = [];
    for (let i = 0; i < 8; i++) {
      let a = i * 0.785 + S(i * 9) * 0.25, px = 0, pz = 0, w = 0.1;
      const len = 0.2 + 0.14 * Math.abs(S(i * 4 + 1));
      for (let j = 0; j < 4; j++) {
        a += S(i * 5 + j * 2.6) * 0.62;
        const nx = px + S(a) * len, nz = pz + C(a) * len, W = j === 3 ? 0 : w * 0.66, sx = C(a), sz = -S(a);
        v.push(px - sx * w, 0, pz - sz * w, px + sx * w, 0, pz + sz * w, nx + sx * W, 0, nz + sz * W);
        v.push(px - sx * w, 0, pz - sz * w, nx + sx * W, 0, nz + sz * W, nx - sx * W, 0, nz - sz * W);
        px = nx; pz = nz; w = W;
      }
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  });
  const m = G.fx.mat('#4b2b1b', 0.7), e = G.fx.mesh(g, m, dur, (q, k) => {
    q.scale.setScalar(size * Math.min(1, 0.3 + k * 9));
    m.opacity = 0.7 * Math.min(1, (1 - k) * 2.5);
  }, x, 0.05, z).e;
  e.rotation.y = rnd(TAU);
  e.renderOrder = -1;
}

function spiral(x, z, r, h, colors, life, turns = 1, wide = false) {
  for (let i = 0; i < 6; i++) {
    const points = Array.from({ length: 25 }, (_, j) => {
      const t = j / 24,
        a = t * TAU * turns,
        radius = wide ? 1 - 0.8 * t : 1 - 0.62 * t;
      return [S(a) * radius, 1 - t, C(a) * radius];
    });
    const m = G.fx.mat(colors[i % 3]);
    m.side = THREE.FrontSide;
    G.fx.mesh(
      strand(points, i % 3 === 2 ? 0.009 : 0.032, 0.002, 1, 80),
      m,
      life,
      (mesh, k, t) => {
        const size = Math.min(1, k * 7, (1 - k) * 5),
          s = r * size * (1 - i * 0.07);
        mesh.scale.set(s, h * size, s);
        mesh.rotation.y = i * 2.4 + t * (4 + i * 0.65);
        m.opacity = (0.76 - i * 0.045) * size;
      },
      x,
      0.1,
      z,
    );
  }
}
function sweepFX(P, r, palette, side, full = false, fat = 1) {
  const a = P.face, h = palette === WIND ? 'suri' : '';
  for (let i = 0; i < 3; i++) {
    const pts = Array.from({ length: 21 }, (_, j) => {
      const t = j / 20,
        b = (0.5 - t) * (full ? TAU : 2.1),
        d = 1 - t * 0.26;
      return [side * S(b) * d, S(b) * 0.4, C(b) * d];
    });
    const m = G.fx.mat(palette[i]);
    m.side = THREE.FrontSide;
    G.fx.mesh(
      strand(pts, [0.078, 0.045, 0.018][i] * fat, 0.003, 1, 36),
      m,
      0.38,
      (mesh, k) => {
        const s = r * (0.42 + 0.58 * (1 - (1 - k) ** 3)) * (1 + i * 0.055);
        mesh.scale.set(s, 1.6, s);
        mesh.rotation.y = a + side * (k - 0.45) * 1.7;
        m.opacity = (h === 'suri' ? [0.5, 0.7, 0.9][i] : 0.84) * (1 - k * k);
      },
      P.x,
      1 + i * 0.06,
      P.z,
    );
  }
}
function rock(x, z, size, dur = 0.8) {
  const slab = grp(G.scene, x, 0, z);
  G.zone({
    t: dur,
    m: slab,
    up: (q) => {
      const rise = clamp(Math.min((q.age * 6) / dur, (q.t * 3) / dur), 0, 1);
      slab.scale.set(0.65 * size, rise * size, 0.74 * size);
      slab.position.y = rise * size * 0.54 - 0.2;
    },
  });
  slab.rotation.set(rnd(-0.25, 0.25), rnd(TAU), rnd(-0.27, 0.27));
  const shape = geo('Dodecahedron', 1);
  put(slab, shape, STONE[1]);
  put(slab, shape, STONE[2], 0, 0.52, 0, { s: [0.86, 0.52, 0.86], line: false });
  G.fx.burst(x, 0.15, z, STONE, 6, 4);
  G.fx.dust(x, z, 4, 2.6 * size, 0.5 * size);
}
function frost(x, z, size) {
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      m = G.fx.mat(i % 2 ? '#bdfaff' : '#53bdff', 0.68);
    G.fx.mesh(
      cone(0.42, 2, 5),
      m,
      5,
      (e, k) => {
        const s = size * Math.min(1, k * 22, 20 * (1 - k));
        e.scale.set(s, s * (1 + (i % 3) * 0.3), s);
        e.rotation.set(C(a) * 0.32, a, -S(a) * 0.32);
      },
      x + S(a) * size * 0.69,
      size * 0.68,
      z + C(a) * size * 0.69,
    );
  }
}
// A dart of flame or water: pointed nose, full shoulder, long thinning tail.
const dartGeo = () =>
  cacheG('dart', () => {
    const g = lathe([[0, 1.3], [0.5, 0.75], [0.85, 0.05], [0.72, -0.9], [0.42, -2.4], [0.16, -4], [0, -5.4]].reverse(), 14, true, 9).clone().rotateX(Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const b = Math.max(0, -p.getZ(i));
      p.setX(i, p.getX(i) + S(b * 1.5) * 0.09 * b);
      p.setY(i, p.getY(i) + 0.016 * b * b);
    }
    return g;
  });
function dart(s, colors, op = 1) {
  s.m.geometry = dartGeo();
  s.m.material = glow(colors[0], op);
  s.m.castShadow = false;
  put(s.m, dartGeo(), glow(colors[1]), 0, 0.5, 0.2, { s: [0.55, 0.5, 0.66], line: false, shadow: false });
  return s;
}
function stream(s, colors) {
  const fire = colors === HEAT;
  dart(s, fire ? [HEAT[0], HEAT[1]] : ['#39b2f2', WAVE[2]], fire ? 0.9 : 0.72);
  if (fire) {
    put(s.m, dartGeo(), glow(HEAT[2]), 0, 0.8, 0.3, { s: [0.28, 0.24, 0.36], line: false, shadow: false });
    s.anim = (q) => G.fx.lick(q.x + rnd(-0.12, 0.12), q.y - 0.1, q.z + rnd(-0.12, 0.12), { vx: q.vx * 0.22, vz: q.vz * 0.22, vy: 0.9, lean: -0.3, s: rnd(0.35, 0.6), l: 0.28 });
  }
  G.shots.push(s);
  return s;
}

// Each jet has a hot core, a cooler outer tongue and two smaller flames peeling off.
function fireJet(x, z, a, side) {
  const flame = strand(
    [
      [0, 0, 0],
      [0.13, 0.1, -0.45],
      [-0.08, 0.18, -1.3],
      [0.13, 0.42, -2.1],
      [0.03, 0.3, -3],
    ],
    0.45,
    0.005,
    1,
    24,
  );
  for (let i = 0; i < 5; i++) {
    const m = G.fx.mat(HEAT[i % 3], 0.95);
    m.side = THREE.FrontSide;
    const b = a + (i > 2 ? (i === 3 ? 0.21 : -0.22) : 0);
    G.fx.mesh(flame, m, 0.39, (e, k) => {
      const distance = 0.62 + 3.85 * (1 - (1 - k) ** 1.65);
      const size = (i > 2 ? 0.5 : 1 - i * 0.28) * S(Math.PI * (0.15 + 0.85 * k));
      e.rotation.set(0, b, side * S(k * 7) * 0.56, 'YXZ');
      e.scale.set(size, size, Math.min((distance - 0.6) / 3, 1) * (1 - 0.78 * k * k));
      e.position.set(x + S(b) * distance, 1.37 + 0.42 * k * k, z + C(b) * distance);
      m.opacity = 1 - k ** 3;
    });
  }
}

// Carry the body forward into a blow, stopping short of whoever is in the way.
function stepIn(P, pose, dur, far) {
  let t = 0;
  G.zone({
    t: dur * 0.6,
    up: (q, dt) => {
      if (P.act !== pose) { q.t = 0; return; }
      const at = (v) => { const u = clamp((v / dur - 0.16) / 0.4, 0, 1); return u * u * (3 - 2 * u); },
        d = far * (at(t + dt) - at(t));
      t += dt;
      const x = P.x + S(P.face) * d, z = P.z + C(P.face) * d;
      if (alive().every((f) => Math.hypot(f.x - x, f.z - z) > f.r + 0.95)) G.world.move(P, x - P.x, z - P.z, G.lock, 0.42);
    },
  });
}

// Time impacts to the arms or the extended leg. Cancelling a pose cancels the wind-up.
function strike(P) {
  const h = P.id,
    beat = HEROES[h].beat;
  P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
  const last = P.combo === 2,
    side = P.combo === 1 ? 1 : -1;
  const kick = last && (h === 'suri' || h === 'ozan');
  const dur = kick ? MOTION.heroes[h].kickTime || 0.52 : last && h === 'bram' ? 0.62 : beat;
  P.comboT = dur + 0.45;
  P.cd.a = dur + 0.02;
  act(
    kick ? 'bendKick' : last && h === 'bram' ? 'smash' : last && h === 'nerin' ? 'bendSurge' : side === 1 ? 'bendLeft' : 'bendRight',
    dur,
    h === 'bram' ? 0.22 : h === 'suri' ? 0.42 : 0.54,
  );
  const pose = P.act;
  if (h === 'suri') stepIn(P, pose, dur, last ? 0.75 : 0.5);
  // Her weight comes down after the kick: the ground answers.
  if (h === 'suri' && last)
    G.after(dur * MOTION.heroes.suri.landAt, () => {
      if (P.act !== pose || P.down) return;
      G.fx.dust(P.x, P.z, 7, 3.4, 0.46);
      G.shake = Math.max(G.shake, 0.2);
      Snd.play('stone');
    });
  G.after(dur * 0.48, () => {
    if (P.act !== pose || P.down) return;
    const { x, z, face: a } = P,
      dx = S(a),
      dz = C(a);
    if (h === 'suri') {
      Snd.play(last ? 'whirl' : 'swing');
      sweepFX(P, last ? 5 : 3.3, WIND, side, last, 0.8);
      leaves(x + dx * 1.9, z + dz * 1.9, last ? 7 : 4, last ? 6 : 4, a);
      // Slower swings than before, and each lands harder, so she deals the same over time.
      const hits = arcHit(last ? 5 : 3.4, last ? TAU : 2.4, last ? 46 : 23, { knock: last ? 15 : 4.5, stun: last ? 0.65 : 0.22 });
      // Contact holds for a moment.
      if (hits) {
        G.slow = Math.max(G.slow, last ? 0.17 : 0.095);
        G.shake = Math.max(G.shake, last ? 0.42 : 0.2);
        if (last) Snd.play('drum');
      }
      // slivers of wind fly on from where the blow lands, clear of her face and hands
      for (let i = 0; i < (last ? 14 : 7); i++) {
        const w = a + rnd(-0.75, 0.75), v = rnd(3, 7.5);
        G.fx.spark(x + S(w) * 1.7, rnd(0.6, 1.5), z + C(w) * 1.7, WIND[i % 3], { vx: S(w) * v, vz: C(w) * v, vy: rnd(-0.2, 1.8), g: 2, s: rnd(0.45, 0.95), l: rnd(0.25, 0.5), thin: 0.2 });
      }
    } else if (h === 'bram') {
      Snd.play('stone');
      G.shake = last ? 0.36 : 0.16;
      G.fx.dust(x, z, last ? 9 : 5, last ? 4.6 : 2.8, last ? 0.62 : 0.42);
      if (!last) {
        crack(x + 2.3 * dx, z + 2.3 * dz, 1.25, 0.9);
        rock(x + 2.3 * dx, z + 2.3 * dz, 0.87, 0.52);
        arcHit(3.3, 2.9, 27, { knock: 6 });
      } else {
        crack(x + 0.7 * dx, z + 0.7 * dz, 1.5);
        for (let i = 1; i <= 4; i++)
          G.after(0.085 * i, () => {
            const X = x + dx * i * 1.65,
              Z = z + dz * i * 1.65;
            rock(X, Z, 0.9 + i * 0.28);
            crack(X, Z, 1.1 + i * 0.22);
            // The first stone to land on something holds the moment for a few frames.
            if (area(X, Z, 1.7, 22, { h, stun: 0.45 }) && !pose.held) {
              pose.held = true;
              G.slow = Math.max(G.slow, 0.09);
            }
          });
      }
    } else if (h === 'nerin' || P.kiln > 0) {
      const water = h === 'nerin',
        palette = water ? WAVE : HEAT;
      Snd.play(water ? 'lash' : 'boom');
      if (water) !last && lash(P, a, side);
      else if (kick) kickRing(P, 2.7);
      else fireJet(x, z, a, side);
      const surge = water && last;
      (surge ? crest : stream)(
        new Shot({
          x: x + 0.76 * dx,
          z: z + 0.76 * dz,
          vx: dx * 18,
          vz: dz * 18,
          h,
          d: water ? (last ? 24 : 15) : 26,
          y: surge ? 0.04 : 1,
          r: last ? 0.46 : 0.31,
          col: surge ? WAVE[2] : palette[0],
          life: 0.8,
          trail: 1,
          splash: water && !last ? 0 : 2.4,
          o: { mark: water && last, burn: !water, knock: 2 },
          home: nearest(P, 13),
        }),
        palette,
      );
    } else {
      Snd.play(last ? 'boom' : 'fire');
      if (last) kickRing(P, 4.4);
      else fireJet(x, z, a, side);
      for (let i = 0; i < 14; i++) {
        const b = a + (last ? rnd(TAU) : rnd(-0.4, 0.4)),
          v = rnd(8, 14);
        G.fx.spark(x + dx * 0.8, 1.18, z + dz * 0.8, HEAT[i % 3], {
          vx: S(b) * v,
          vz: C(b) * v,
          vy: rnd(-1.2, 1.2),
          g: -3,
          s: rnd(0.45, 1.45),
          l: 0.36,
        });
      }
      arcHit(4.5, last ? TAU : 1.1, last ? 23 : 13, { burn: 1, knock: last ? 5 : 1 });
    }
  });
}

function gust(P) {
  act('dash', 0.34, 0);
  Snd.play('gust');
  leaves(P.x, P.z, 7, 5);
  P.inv = Math.max(P.inv, 0.44);
  const a = P.face,
    seen = new Set(),
    pose = P.act;
  windTrail(P, pose);
  G.zone({
    t: 0.32,
    up: (q, dt) => {
      if (P.act !== pose) {
        q.t = 0;
        return;
      }
      const step = Math.min(dt, q.t + dt) * 25;
      for (let i = 0; i < 4; i++) {
        G.world.move(P, (S(a) * step) / 4, (C(a) * step) / 4, G.lock, 0.4);
        G.touchNodes(P.x, P.z, 1, 'suri');
        for (const f of alive())
          if (!seen.has(f) && dist(P, f) < f.r + 1.3) {
            seen.add(f);
            hurt(f, 30, { h: 'suri', stun: 0.72 });
          }
      }
      if (q.age >= (q.trail || 0)) {
        q.trail = q.age + 0.055;
        leaves(P.x - S(a) * 1.3, P.z - C(a) * 1.3, 1, 2.5);
        G.fx.burst(P.x - S(a) * 0.9, 0.35, P.z - C(a) * 0.9, WIND, 2, 2, { g: -2, s: 0.55, thin: 0.2 });
        for (const d of [-1, 1]) G.fx.puff(P.x + C(a) * d * 0.4, 0.22, P.z - S(a) * d * 0.4, WIND[d > 0 ? 0 : 2], { vx: C(a) * d * 1.6, vz: -S(a) * d * 1.6, s: rnd(0.35, 0.6), l: rnd(0.35, 0.55) });
      }
    },
  });
}
// The air Suri rode on: one broad ribbon along her path with two thin ones coiling round it.
function windTrail(P, pose) {
  const g = grp(G.scene), path = [new V3(P.x, 0, P.z)], sx = C(P.face), sz = -S(P.face);
  const parts = [0, 1, 2].map(() => ribbon(WINDY, g));
  G.zone({
    t: 0.86,
    m: g,
    up: (q) => {
      if (q.age < 0.36 && P.act === pose) path.push(new V3(P.x, 0, P.z));
      const from = clamp((q.age - 0.3) / 0.56, 0, 1), end = path.length - 1;
      parts.forEach((r, i) =>
        r.draw((u, p) => {
          const at = lerp(from ** 1.5, 1, u) * end, n = Math.min(Math.floor(at), Math.max(0, end - 1));
          p.lerpVectors(path[n], path[Math.min(n + 1, end)], at - n);
          const turn = u * 8.5 - q.age * 13 + i * Math.PI, wide = i ? 0.5 + 0.35 * from : 0.1;
          p.x += sx * C(turn) * wide;
          p.z += sz * C(turn) * wide;
          p.y = 0.9 + S(turn) * wide * (i ? 0.95 : 1);
          p.w = (i ? 0.13 : 0.5) * Math.min(1, u * 2.4) * Math.min(1, (1 - u) * 5) * (1 - from * 0.6);
          p.a = (i ? 1 : 0.85) * (1 - from ** 2);
        }),
      );
    },
  });
}
// Autumn leaves make moving air readable against grass and sky.
const LEAF = ['#ff9a2e', '#e8552d', '#ffd04f'];
// With a heading they fly off that way; without one they circle.
function leaves(x, z, n, v, way) {
  for (let i = 0; i < n; i++) {
    const a = way === undefined ? rnd(TAU) : way - Math.PI / 2 + rnd(-0.7, 0.7);
    G.fx.spark(x + S(a) * (way === undefined ? 1 : 0.5), rnd(0.4, 1.8), z + C(a) * (way === undefined ? 1 : 0.5), LEAF[i % 3], {
      vx: C(a) * v, vz: -S(a) * v, vy: rnd(0.8, 3), g: 1.5, s: rnd(0.8, 1.3), l: rnd(0.5, 0.9), thin: 0.16,
    });
  }
}
// A ribbon of water that sweeps across in front of the hero, drawn from the leading hand to a bright tip.
function lash(P, a, side) {
  const r = ribbon(WATER), hand = G.rig()['hand' + (side > 0 ? 'L' : 'R')], from = new V3(), tip = new V3();
  G.zone({
    t: 0.42,
    m: r.m,
    up: (q) => {
      hand.getWorldPosition(from);
      const gone = clamp((q.age - 0.23) / 0.19, 0, 1), reach = 3.8 * Math.min(1, q.age * 8);
      r.draw((u, p) => {
        const k = clamp(q.age / 0.24 - u * 0.4, 0, 1), w = a + side * lerp(1.15, -1.15, k * k * (3 - 2 * k)), d = 0.72 + u * reach;
        p.set(P.x + S(w) * d, 1.12 + S(u * 5 - q.age * 15) * 0.24 * u - gone * u * 0.4, P.z + C(w) * d);
        p.lerp(from, clamp(1 - u / 0.38, 0, 1) ** 2);
        p.w = 0.27 * Math.min(1, 0.3 + u * 3.6) * (1 - u ** 1.8) + 0.014;
        p.a = clamp(1 + (u - gone * 1.25) * 5, 0, 1);
        p.h = 0.85 * u ** 4;
        if (u === 1) tip.copy(p);
      });
      const out = a + side * -1.4;
      if (Math.random() < 0.75)
        G.fx.spark(tip.x, tip.y, tip.z, WAVE[1 + Math.floor(rnd(2))], { vx: S(out) * rnd(2, 5), vz: C(out) * rnd(2, 5), vy: rnd(0.5, 2.4), s: rnd(0.4, 0.85), l: 0.42 });
    },
  });
}
// The breaking wave of Nerin's third strike: a curled sheet of water, swept back at both ends, with foam on the lip.
function waveGeo() {
  // Profile from the back toe over the crest to the lip, then down the hollow face: [forward, up].
  const line = [[-1.7, 0], [-1.05, 0.2], [-0.5, 0.62], [-0.05, 1.08], [0.38, 1.3], [0.78, 1.22], [0.98, 0.95], [0.74, 1.04], [0.42, 0.92], [0.24, 0.6], [0.3, 0.25], [0.62, 0]];
  // Colour climbs from deep to pale with height; every few columns a lighter streak runs up the back.
  const rise = [0, 0.16, 0.42, 0.7, 0.9, 1, 1, 0.75, 0.35, 0.08, 0.2, 0.5], n = 20;
  const deep = new THREE.Color('#0c78cf'), pale = new THREE.Color('#8fe6ff'), foam = new THREE.Color('#ffffff');
  const at = ([f, y], s) => {
    const e = C((s * Math.PI) / 2) ** 1.15;
    return [s * 1.5, y * e, f * (0.03 + 0.97 * e) - (1 - e) * 1.15];
  };
  return baked('wave', () => {
    const v = [], shade = [];
    for (let i = 0; i < line.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const s0 = (j / n) * 2 - 1, s1 = ((j + 1) / n) * 2 - 1, streak = j % 4 === 1 ? 0.3 : j % 4 === 2 ? 0.12 : 0;
        const A = at(line[i], s0), B = at(line[i], s1), D = at(line[i + 1], s0), E = at(line[i + 1], s1);
        v.push(...A, ...D, ...B, ...B, ...D, ...E);
        for (const q of [i, i + 1, i, i, i + 1, i + 1]) shade.push([rise[q] + streak * (i < 5), i === 5]);
      }
    const parts = [[new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), (c, q) => (shade[q][1] ? c.copy(foam) : c.lerpColors(deep, pale, Math.min(1, shade[q][0])))]];
    for (let i = 0; i < 11; i++) {
      const s = (i / 10) * 1.56 - 0.78, r = (0.12 + 0.07 * Math.abs(S(i * 5))) * (1.15 - s * s * 0.95);
      parts.push([geo('Icosahedron', 1, 1), '#ffffff', at([0.86, 1.1], s), [r, r, r]]);
      if (i % 2) parts.push([geo('Icosahedron', 1, 1), '#d9f7ff', at([0.72, 0.09], s), [r, r * 0.7, r]]);
    }
    return parts;
  });
}
function crest(s) {
  const a0 = Math.atan2(s.vx, s.vz);
  s.m.geometry = waveGeo();
  s.m.material = matCache.wave ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
  s.m.castShadow = false;
  s.m.rotation.order = 'YXZ';
  s.m.scale.setScalar(0.01);
  let age = 0;
  s.anim = (q, dt) => {
    age += dt;
    const k = Math.min(1, 0.35 + age * 7);
    q.m.scale.set(k, k * (1 + S(age * 22) * 0.06), k);
    q.m.rotation.x = -0.16 + Math.min(0.3, age * 0.8);
    for (const d of [-1, 1]) {
      const a = q.m.rotation.y;
      G.fx.spark(q.x + C(a) * d * 1.2 * k, 0.3, q.z - S(a) * d * 1.2 * k, WAVE[1 + (d > 0)], { vx: C(a) * d * 2, vz: -S(a) * d * 2, vy: rnd(1, 2.6), s: rnd(0.4, 0.9), l: 0.4 });
    }
  };
  // The wave rolls on over whatever it met, then collapses into spray.
  s.onEnd = (q) => {
    const a = Number.isFinite(q.vx) ? Math.atan2(q.vx, q.vz) : a0, size = Math.min(1, q.m.scale.x + 0.3), { x, z } = q;
    const e = bakedFX(waveGeo(), 0.4, (w, k, m) => {
      const go = 1.7 * (1 - (1 - k) ** 2);
      w.position.set(x + S(a) * go, 0.04, z + C(a) * go);
      w.scale.set(size * (1 + k * 0.3), size * (1 - 0.8 * k ** 1.7), size * (1 + k * 0.35));
      w.rotation.set(0.42 * k, a, 0, 'YXZ');
      m.opacity = 0.93 * Math.min(1, (1 - k) * 1.7);
    }, x, z, 0.93);
    e.renderOrder = 1;
    for (let i = 0; i < 20; i++) {
      const b = a + rnd(-1, 1), v = rnd(2.5, 7);
      G.fx.spark(x + S(b) * 0.7, rnd(0.5, 1.2), z + C(b) * 0.7, WAVE[1 + (i % 2)], { vx: S(b) * v, vz: C(b) * v, vy: rnd(2, 5), g: 11, s: rnd(0.5, 1.3), l: rnd(0.4, 0.7) });
    }
  };
  G.shots.push(s);
  return s;
}
// Fire peels off the foot of Ozan's spinning kick and rolls outward until it closes into a ring.
function kickRing(P, R) {
  const r = ribbon(FLAME), { x, z, face } = P, reach = (since) => 1 + (R - 1) * (1 - (1 - clamp(since / 0.24, 0, 1)) ** 2);
  const passed = (th) => WHIP * (1 - (1 - th / TAU) ** (1 / 1.6)), foot = new V3();
  G.zone({
    t: 0.5,
    m: r.m,
    up: (q) => {
      const turned = whip(q.age), die = clamp((q.age - 0.3) / 0.2, 0, 1);
      r.draw((u, p) => {
        const th = turned * u, since = q.age - passed(th), d = reach(since);
        p.set(x + S(face + th) * d, 0.95 - 0.35 * clamp(since * 4, 0, 1) + S(th * 9 + q.age * 20) * 0.06, z + C(face + th) * d);
        p.w = (0.12 + 0.2 * clamp(since * 7, 0, 1)) * (1 - 0.75 * die) * (1 + 0.24 * S(th * 13 - q.age * 34) + 0.16 * S(th * 29 + q.age * 41));
        p.a = Math.min(1, 0.25 + u * 6 + die) * (1 - die ** 2);
      });
      for (let i = 0; i < (die ? 2 : 6); i++) {
        const th = turned * Math.random(), since = q.age - passed(th), d = reach(since), b = face + th;
        if (since > 0.12) G.fx.lick(x + S(b) * d, 0.5, z + C(b) * d, { vx: S(b) * 3, vz: C(b) * 3, vy: 1.1, s: rnd(0.55, 1.05), l: rnd(0.24, 0.4) });
      }
      if (P.act && P.id === 'ozan') {
        G.rig().j.shinR.localToWorld(foot.set(0, -0.42, 0.05));
        G.fx.lick(foot.x, foot.y - 0.1, foot.z, { s: 0.55, l: 0.2, vy: 0.6 });
      }
    },
  });
}
// Kilnheart: flames lick from both fists and shoulders while embers climb. They trail behind when he runs.
function blaze(P, r, dt) {
  P.ember = (P.ember || 0) - dt;
  if (P.ember > 0) return;
  P.ember = 0.038;
  const at = blaze.at ??= new V3(), last = P.kiln < 1.2 ? 0.45 + P.kiln * 0.46 : 1, bx = S(P.face), bz = C(P.face);
  for (const [n, i] of [['L', 1], ['R', -1]]) {
    r['hand' + n].getWorldPosition(at);
    G.fx.lick(at.x + rnd(-0.06, 0.06), at.y - 0.1, at.z + rnd(-0.06, 0.06), { vy: rnd(1, 1.9), s: rnd(0.42, 0.68) * last, l: rnd(0.24, 0.38) });
    if (Math.random() < 0.6) {
      // Just behind and outside the shoulder, so the face and hands stay clear.
      r.j['arm' + n].getWorldPosition(at);
      G.fx.lick(at.x + bz * i * 0.07 - bx * 0.14, at.y - 0.02, at.z - bx * i * 0.07 - bz * 0.14, { vx: -bx * 0.7, vz: -bz * 0.7, vy: rnd(0.9, 1.5), lean: 0.4, s: rnd(0.42, 0.7) * last, l: rnd(0.26, 0.42) });
    }
  }
  r.j.torso.getWorldPosition(at);
  G.fx.lick(at.x - bx * 0.26 + rnd(-0.16, 0.16), at.y + rnd(0, 0.3), at.z - bz * 0.26 + rnd(-0.16, 0.16), { vx: -bx * 0.9, vz: -bz * 0.9, vy: rnd(0.9, 1.6), lean: 0.4, s: rnd(0.5, 0.8) * last });
  const a = rnd(TAU), d = rnd(0.45, 0.85);
  G.fx.spark(P.x + S(a) * d, rnd(0.1, 1.1), P.z + C(a) * d, HEAT[1 + Math.floor(rnd(2))], { vx: C(a) * 0.9, vz: -S(a) * 0.9, vy: rnd(1.8, 3.6), g: -1.5, s: rnd(0.35, 0.8), l: rnd(0.5, 0.95) });
}
// Tapering funnel of spinning bands. Returns the group and a spin callback.
function funnel(x, z, r, h, tube = 0.12, op = 0.66) {
  const g = grp(G.scene, x, 0, z), bands = [];
  for (let i = 0; i < 9; i++) {
    const u = i / 8, m = put(g, geo('Torus', 1, tube, 6, 40, 4.9), G.fx.mat(i % 3 === 1 ? '#7fdbe6' : i % 3 ? '#ffffff' : '#c9f5f7', op), 0, 0.2 + u * h, 0, { r: [Math.PI / 2, 0, i], line: false, shadow: false });
    m.scale.setScalar(r * (0.24 + 0.76 * u ** 1.25));
    bands.push(m);
  }
  let t = 0;
  return [g, (dt) => {
    t += dt;
    bands.forEach((m, i) => {
      m.rotation.z -= dt * (14 - i);
      m.position.x = S(t * 5 + i * 0.7) * 0.03 * i * r;
      m.position.z = C(t * 4 + i * 0.7) * 0.03 * i * r;
    });
  }];
}
function gale(P, ult) {
  act('bendVortex', 0.96, 0.18);
  Snd.play('whirl');
  Snd.play('gust');
  let x = P.x + (ult ? 0 : S(P.face) * 2.7),
    z = P.z + (ult ? 0 : C(P.face) * 2.7);
  const r = ult ? 13 : 3.6, life = ult ? 2.6 : 4.2, lifted = new Set();
  const [g, spin] = ult ? funnel(x, z, 6, 2.6, 0.035, 0.5) : funnel(x, z, 2.1, 3.6);
  if (ult) spiral(x, z, 9, 1.6, WIND, life, 1.6);
  G.zone({
    t: life,
    every: ult ? 0.35 : 0.7,
    m: g,
    up: (q, dt) => {
      spin(dt);
      g.scale.setScalar(clamp(Math.min(q.age * 4, q.t * 4), 0.01, 1));
      const prey = !ult && nearest({ x, z }, 14);
      if (prey) {
        const d = Math.hypot(prey.x - x, prey.z - z), s = (3.6 * dt) / Math.max(d, 0.01);
        const X = x + (prey.x - x) * s, Z = z + (prey.z - z) * s;
        if (d > 0.3 && G.world.ok(X, Z, G.lock)) { x = X; z = Z; }
      }
      g.position.set(x, 0, z);
      for (const f of alive()) {
        const d = Math.hypot(f.x - x, f.z - z);
        if (d < r + 1 && !f.boss && !f.shield && d > 1.1) {
          f.kx += (x - f.x) * dt * 13;
          f.kz += (z - f.z) * dt * 13;
        }
        if (ult && d < r + 1 && !f.shield) {
          lifted.add(f);
          f.lift = clamp(Math.min(q.age * 2.2, q.t * 7), 0, 1) * (f.boss ? 0.6 : 2.2);
          if (!f.boss) f.stun = Math.max(f.stun, 0.2);
        }
      }
      if (Math.random() < (ult ? 0.8 : 0.35)) leaves(x + rnd(-1, 1) * (ult ? 4 : 1), z + rnd(-1, 1) * (ult ? 4 : 1), 1, ult ? 7 : 4);
    },
    tick: () => {
      area(x, z, r, ult ? 24 : 14, { h: 'suri', stun: 0.53, ult });
      G.fx.ring(x, z, WIND[1], r, 0.64, 0.16, 0.05);
      Snd.play('swing');
    },
    end: () => {
      lifted.forEach((f) => (f.lift = 0));
      if (!ult) return;
      Snd.play('thunder');
      G.shake = 0.7;
      for (const f of lifted) {
        if (f.dead) continue;
        G.fx.ring(f.x, f.z, '#ffffff', 3.2);
        G.fx.burst(f.x, 0.4, f.z, WIND, 14, 7);
        hurt(f, 110, { h: 'suri', stun: 1.2, ult: 1 });
      }
    },
  });
}
function mountain(P) {
  act('bendLift', 0.85, 0);
  Snd.play('stone');
  const f = nearest(P, 12),
    x = f ? f.x : P.x + S(P.face) * 4,
    z = f ? f.z : P.z + C(P.face) * 4;
  const g = grp(G.scene, x, -2, z);
  g.scale.setScalar(0.8);
  put(g, geo('Dodecahedron', 2.1), STONE[0]);
  for (let i = 0; i < 9; i++)
    put(g, geo('Dodecahedron', 0.94), STONE[1 + (i % 2)], S(i * 2.4) * 1.6, S(i * 5) * 1.25, C(i * 2.4) * 1.6);
  G.fx.disc(x, z, STONE[2], 5.4, 1.35);
  G.zone({
    t: 1.35,
    m: g,
    up: (q) => {
      const t = q.age;
      g.position.y = t < 0.8 ? -2 + 6 * (1 - (1 - t / 0.8) ** 2) : 4 - 4 * ((t - 0.8) / 0.55) ** 2;
      g.rotation.y = t * 2.5;
    },
    end: () => {
      G.shake = 0.8;
      Snd.play('boom');
      crack(x, z, 3.3, 1.5);
      G.fx.dust(x, z, 18, 9, 1.05);
      area(x, z, 5.5, 180, { h: 'bram', stun: 2, knock: 10, ult: true });
      for (let i = 0; i < 11; i++) rock(x + S((i * TAU) / 11) * 4, z + C((i * TAU) / 11) * 4, 1.4);
      G.fx.ring(x, z, '#ffdb85', 6);
    },
  });
}

// Two elements on one foe react. Each foe can only react once every couple of seconds.
function react(f, h, o) {
  if (o.reaction || f.dead || G.time < (f.react || 0)) return;
  const kind = f.mark > 0 ? { ozan: o.burn && 'steam', bram: 'mud', suri: 'spray' }[h] : f.burn > 0 && h === 'suri' ? 'wildfire' : 0;
  if (!kind) return;
  f.react = G.time + 2.5;
  const R = REACT[kind], { x, z } = f, near = alive().filter((q) => q !== f && dist(q, f) < 5);
  UI.num(f, R.name, 'react');
  // Several foes can react in one frame. Only the first of a group gets the wide version.
  const seen = (react.seen ??= {}), was = seen[kind], lead = !was || Math.abs(G.time - was.t) > 0.25 || dist(was, f) > 7;
  if (lead) seen[kind] = { x, z, t: G.time };
  if (kind === 'steam') {
    // A tall white plume.
    f.mark = 0;
    Snd.play('steam');
    for (let i = 0; i < (lead ? 16 : 9); i++) {
      const a = i * 2.4, d = 0.25 + (i % 3) * 0.28;
      G.fx.puff(x + S(a) * d, 0.4 + i * 0.1, z + C(a) * d, ['#ffffff', '#eef8fa', '#ffe9d6'][i % 3], { vx: S(a) * 0.9, vz: C(a) * 0.9, vy: rnd(1, 2.4), drag: 2, s: rnd(0.65, 1.2), l: rnd(0.45, 0.85) });
    }
    G.after(0.05, () => area(x, z, 3.6, 34, { h: 'ozan', stun: 0.6, reaction: 1 }));
  } else if (kind === 'mud') {
    // A collar of mud that grips the foe for as long as it is stuck.
    Snd.play('stone');
    f.stun = Math.max(f.stun, f.boss ? 0.5 : 2.2);
    const size = f.r + 0.25;
    bakedFX(mudGeo(), f.boss ? 0.8 : 2.2, (e, k, m) => {
      const s = size * Math.min(1, k * 14, (1 - k) * 7) * (1 + 0.12 * Math.max(0, 1 - k * 12));
      e.position.set(f.x, 0.03, f.z);
      e.scale.set(size * Math.min(1, 0.4 + k * 10), Math.max(0.01, s), size * Math.min(1, 0.4 + k * 10));
      m.opacity = f.dead ? 0 : Math.min(1, (1 - k) * 6);
    }, x, z);
    G.fx.burst(x, 0.3, z, ['#6b3f29', '#8a5636', '#a86c3b'], 9, 4);
  } else if (kind === 'wildfire') {
    // A standing flame, with one tongue leaping to each neighbour.
    Snd.play('fire');
    Snd.play('gust');
    for (const q of near) { q.burn = 3; q.burnN = Math.min(6, (q.burnN || 0) + 2); }
    for (let i = 0; i < 9; i++) G.fx.lick(x + rnd(-0.5, 0.5), 0.2 + i * 0.1, z + rnd(-0.5, 0.5), { vx: rnd(-1, 1), vz: rnd(-1, 1), vy: rnd(1.5, 3.4), s: rnd(0.6, 1.05), l: rnd(0.35, 0.6) });
    if (lead) for (const q of near.slice(0, 3)) leap(f, q);
    G.after(0.05, () => area(x, z, 4.6, 16, { h: 'suri', reaction: 1 }));
  } else {
    // A crown of water thrown open.
    Snd.play('lash');
    for (const q of near) q.mark = 6;
    const wide = lead ? 1.9 : 1.05;
    bakedFX(crownGeo(), 0.5, (e, k, m) => {
      const s = wide * (0.35 + 0.65 * (1 - (1 - k) ** 2.5));
      e.scale.set(s, wide ** 0.5 * 0.95 * S(Math.PI * Math.min(1, 0.22 + k * 0.78)) + 0.01, s);
      e.rotation.y = k * 1.3;
      m.opacity = 0.85 * Math.min(1, (1 - k) * 2.2);
    }, x, z, 0.85);
    G.fx.burst(x, 1, z, WAVE, lead ? 12 : 5, 7, { s: 0.8 });
    G.after(0.05, () => area(x, z, 4.6, 12, { h: 'nerin', knock: 8, mark: 1, reaction: 1 }));
  }
}
function leap(f, q) {
  const r = ribbon(FLAME), { x, z } = f;
  G.zone({
    t: 0.46,
    m: r.m,
    up: (o) => {
      const head = clamp(o.age / 0.22, 0, 1), tail = clamp((o.age - 0.16) / 0.3, 0, 1);
      r.draw((u, p) => {
        const k = lerp(tail, head, u);
        p.set(lerp(x, q.x, k), 0.8 + S(Math.PI * k) * 1.25, lerp(z, q.z, k));
        p.w = 0.24 * S(Math.PI * (0.06 + 0.88 * u ** 0.7)) + 0.01;
      });
    },
  });
}
const mudGeo = () =>
  baked('mud', () => {
    const v = [], edge = (i) => { const a = (i / 22) * TAU, r = 1.32 + S(a * 3 + 1) * 0.16 + S(a * 7) * 0.09; return [S(a) * r, 0.02, C(a) * r]; };
    for (let i = 0; i < 22; i++) v.push(0, 0.05, 0, ...edge(i), ...edge(i + 1));
    const parts = [[new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), '#6b3f29']];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, h = 0.46 + 0.16 * S(i * 4);
      parts.push([geo('Icosahedron', 1, 1), i % 2 ? '#8a5636' : '#7a4a30', [S(a) * 0.98, h * 0.55, C(a) * 0.98], [0.33, h, 0.27], [-C(a) * 0.38, a, S(a) * 0.38, 'YXZ']]);
    }
    return parts;
  });
const crownGeo = () =>
  baked('crown', () => {
    // A thin flared wall whose rim pulls up into nine points of foam.
    const n = 54, v = [], shade = [], deep = new THREE.Color('#1488dc'), light = new THREE.Color('#7fe0ff'), foam = new THREE.Color('#ffffff');
    const at = (q, i) => {
      const a = (i / n) * TAU, tip = (0.5 + 0.5 * C(a * 9)) ** 1.6 * (0.75 + 0.25 * S(a * 2 + 1));
      const [r, y] = [[0.82, 0], [0.88, 0.24], [0.98 + 0.12 * tip, 0.34 + 0.42 * tip], [1.02 + 0.3 * tip, 0.4 + 0.72 * tip]][q];
      return [S(a) * r, y, C(a) * r];
    };
    for (let q = 0; q < 3; q++)
      for (let i = 0; i < n; i++) {
        v.push(...at(q, i), ...at(q, i + 1), ...at(q + 1, i), ...at(q + 1, i), ...at(q, i + 1), ...at(q + 1, i + 1));
        for (const k of [0, 0, 1, 1, 0, 1]) shade.push(q + k);
      }
    return [[new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), (c, k) => (shade[k] > 2 ? c.copy(foam) : c.lerpColors(deep, light, shade[k] / 2))]];
  });
