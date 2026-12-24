'use strict';

// Turns poses into bodies: springs, planted feet, leaning, landing and cloth.
(() => {
const { EASE } = MOTION;
// ---- how quickly the body answers. Loose moves drag and overshoot, strikes are tight.
const LOOSE = { torso: [15, 0.85], head: [12, 0.8], arm: [14, 0.68], fore: [12, 0.58], hand: [11, 0.5], leg: [16, 0.9], hip: [15, 0.8] };
const TIGHT = { torso: [46, 0.86], head: [24, 0.8], arm: [44, 0.8], fore: [38, 0.68], hand: [26, 0.45], leg: [40, 0.9], hip: [36, 0.85] };
const DRIVEN = new Set(['idle', 'run', 'dash', 'hurt', 'down', 'bendLeft', 'bendRight', 'bendKick', 'bendTide', 'bendLift', 'bendVortex', 'bendSurge', 'smash', 'cast', 'flick', 'mirror', 'ult']);
const KIND = Object.fromEntries(JOINTS.map((n) => [n, n === 'root' ? 'torso' : n.replace(/[LR]$/, '').replace('shin', 'leg')]));
const gaitOf = (r) => (MOTION.heroes[r.id] || MOTION.heroes.folk).gait;
const THIGH = 0.4, SHANK = 0.36, ANKLE = 0.1;
const ftV = new THREE.Vector3(), ftQ = new THREE.Quaternion(), ftE = new THREE.Euler(), solE = new THREE.Euler(), legE = new THREE.Euler();

function spring(c, v, i, to, w, z, dt) {
  for (let n = dt > 0.012 ? 2 : 1, h = dt / n; n--;) { v[i] = (v[i] + h * w * w * (to - c[i])) / (1 + 2 * z * w * h + w * w * h * h); c[i] += v[i] * h; }
}

Object.assign(Rig.prototype, {
  // Called once per rig before its meshes are merged: boots move onto an ankle so soles can stay flat.
  joints() {
    const J = this.j;
    this.vel3 = {}; this.offV = [0, 0, 0]; this.wrist = { L: [0, 0, 0], R: [0, 0, 0] }; this.wrC = { L: [0, 0, 0], R: [0, 0, 0] }; this.wrV = { L: [0, 0, 0], R: [0, 0, 0] };
    this.lift = 0; this.bob = [0, 0, 0, 0, 0]; this.bobC = [0, 0, 0, 0, 0]; this.want = { L: [0.13, 0, 0, 0, 0], R: [0.13, 0, 0, 0, 0] }; this.step = 0; this.stood = 0; this.since = 1; this.swing = 9; this.phase = 0; this.duty = 0.4; this.pace = 0; this.sq = [0]; this.sqV = [0]; this.lean = [0, 0]; this.look3 = [0]; this.look3V = [0]; this.ground = {}; this.yaw0 = 0; this.wv = [0, 0];
    for (const n of JOINTS) this.vel3[n] = [0, 0, 0];
    for (const n of ['L', 'R']) {
      const s = J['shin' + n], f = J['foot' + n] = grp(s, 0, -SHANK, 0);
      for (const c of [...s.children]) {
        if (!c.isMesh) continue;
        c.geometry.boundingBox || c.geometry.computeBoundingBox(); c.updateMatrix();
        if (c.geometry.boundingBox.clone().applyMatrix4(c.matrix).max.y < -0.25) { f.add(c); c.position.y += SHANK; }
      }
      this.ground[n] = { x: 0, z: 0, yaw: 0, h: 0, pitch: 0, s: 1, fx: 0, fz: 0, fh: 0, fp: 0, fy: 0 };
    }
  },
  // Solve one leg so the ankle reaches a point given in the rig's own space.
  leg(n, x, y, z, pitch, yaw) {
    const i = n === 'L' ? 1 : -1, J = this.j, R0 = J.root;
    ftV.set(x, y, z).sub(R0.position).applyQuaternion(ftQ.copy(R0.quaternion).invert()).sub(J['leg' + n].position);
    let d = clamp(ftV.length(), 0.3, THIGH + SHANK - 0.002);
    const soft = this.anim !== 'run' && gaitOf(this).soft; if (soft && d > soft) { const room = 0.752 - soft; d = soft + room * (1 - Math.exp((soft - d) / room)); } // a knee never snaps straight
    const b = Math.PI - Math.acos(clamp((THIGH * THIGH + SHANK * SHANK - d * d) / (2 * THIGH * SHANK), -1, 1));
    ftV.setLength(d);
    const reach = THIGH + SHANK * C(b), back = -SHANK * S(b), c0 = Math.asin(clamp(ftV.x / reach, -0.9, 0.9)), a0 = wrap(Math.atan2(ftV.z, ftV.y) - Math.atan2(back, -C(c0) * reach));
    // a leg can only swing so fast, slower still when it has just come out of a kick or a dash
    const cur = this.cur, L = cur['leg' + n], K = cur['shin' + n], v = this.vel3, m = this.swing, near = (o, q) => o + clamp(q - o, -m, m), c = near(L[2], c0); let a = near(L[0], a0), bend = near(K[0], b);
    if (gaitOf(this).clear) for (let q = 0; q < 12; q++) { // a leg still on its way folds up rather than going through the ground
      ftV.set(0, -THIGH - SHANK * C(bend), -SHANK * S(bend)).applyEuler(legE.set(a, L[1], c)).add(J['leg' + n].position).applyQuaternion(R0.quaternion); if (R0.position.y + ftV.y > ANKLE - 0.012) break; bend += 0.07; a -= 0.035;
    }
    L[0] = a; L[1] = near(L[1], 0); L[2] = c; K[0] = bend; K[1] = K[2] = 0; v['leg' + n].fill(0); v['shin' + n].fill(0);
    J['leg' + n].rotation.set(a, L[1], c); J['shin' + n].rotation.set(bend, 0, 0);
    J['foot' + n].rotation.set(clamp(pitch - R0.rotation.x - a - bend, -1.2, 1.2), clamp(yaw * i - R0.rotation.y, -0.9, 0.9), clamp(-c - R0.rotation.z, -0.5, 0.5), 'YXZ');
    if (gaitOf(this).flat) { // the sole lies true on the ground however far the foot is turned out
      ftQ.copy(R0.quaternion).multiply(J['leg' + n].quaternion).multiply(J['shin' + n].quaternion).invert();
      const f = J['foot' + n].quaternion.setFromEuler(solE.set(pitch, clamp(yaw * i, R0.rotation.y - 1.1, R0.rotation.y + 1.1), 0, 'YXZ')).premultiply(ftQ), w = 2 * Math.acos(Math.min(1, Math.abs(f.w)));
      if (w > 1.5) f.slerp(ftQ.identity(), 1 - 1.5 / w); // as far as an ankle bends
    }
  },
  feet(dt, fresh) {
    const r = this.root, k = this.look.h * r.scale.x, yaw = r.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw), G0 = this.ground;
    const toW = (x, z) => [r.position.x + (x * cy + z * sy) * k, r.position.z + (z * cy - x * sy) * k], toL = (x, z) => { const X = (x - r.position.x) / k, Z = (z - r.position.z) / k; return [X * cy - Z * sy, X * sy + Z * cy]; };
    if (fresh) for (const n of ['L', 'R']) { // pick up from wherever the last pose left the foot
      const f = G0[n]; this.j['foot' + n].updateWorldMatrix(true, false); ftV.setFromMatrixPosition(this.j['foot' + n].matrixWorld); r.updateWorldMatrix(true, false); r.worldToLocal(ftV);
      const w = toW(ftV.x / this.look.h, ftV.z / this.look.h); f.x = f.fx = w[0]; f.z = f.fz = w[1]; f.h = f.fh = Math.max(0, ftV.y / this.look.h - ANKLE); f.yaw = f.fy = yaw; f.fp = f.pitch; f.s = 0;
    }
    const sp = Math.hypot(this.wv[0], this.wv[1]) / k, g = gaitOf(this), going = !this.hurry && !this.slide && sp > (this.anim === 'run' ? (g.path ? 0.05 : 0.6) : this.anim.startsWith('bend') ? g.lunge || 2.2 : 2.2);
    if (!going) this.runT = 0;
    if (going) {
      const first = !this.runT || fresh; if (first) this.runT = 0; this.runT += dt; const q0 = 1 - Math.exp(-lerp(13, 260, clamp((this.runT - 0.03) / 0.16, 0, 1) ** 2) * dt);
      const len = lerp(1.1, g.len, clamp(sp / 8, 0, 1.15)); this.duty = clamp((g.stance || 0.74) / len, 0.24, 0.62); this.phase = (this.phase + sp * dt / len) % 1;
      const vx = (this.wv[0] * cy - this.wv[1] * sy) / k / sp, vz = (this.wv[0] * sy + this.wv[1] * cy) / k / sp, A = this.duty * len / 2, back = (g.reach || 0) * this.pace, trail = (g.trail || 0) * this.pace;
      if (g.path && first) { // the foot in front carries the first step, from where it already stands
        const a = toL(G0.L.x, G0.L.z), b = toL(G0.R.x, G0.R.z), l = a[0] * vx + a[1] * vz > b[0] * vx + b[1] * vz, at = l ? a : b, q = clamp((A + back - at[0] * vx - (at[1] - 0.03) * vz) / (2 * A), 0.15, 0.6); this.phase = (q * this.duty + (l ? 0 : 0.5)) % 1;
      }
      for (const [i, n] of [[1, 'L'], [-1, 'R']]) {
        const f = G0[n], u = (this.phase + (i > 0 ? 0 : 0.5)) % 1, D = this.duty; let along, h, pitch;
        if (g.land && !first && u < D && f.u >= D) g.land(f.x, f.z, this.pace); f.u = u;
        if (u < D) { const q = u / D; along = A + back - 2 * A * q; pitch = q < 0.2 ? -0.3 * (1 - q / 0.2) : q > 0.55 ? ((q - 0.55) / 0.45) ** 1.5 * 0.75 : 0; h = 0; }
        else { const q = (u - D) / (1 - D), e = EASE.soft(q); along = back - A + 2 * A * e - trail * q * (1 - q) * (1 - 2 * q); h = g.kick * S(Math.PI * q ** 0.75) * this.pace; pitch = lerp(0.75, -0.3, EASE.soft(clamp(q * 1.15, 0, 1))) + 0.35 * S(Math.PI * q) * (1 - q); if (g.path) [along, h] = g.path(q, back - A, back + A, this.pace); }
        const w0 = this.want[n][0], X = i * (g.wide || Math.min(w0, 0.12)) + vx * along, Z = vz * along + 0.03, at = first ? toL(f.x, f.z) : [f.bx, f.bz], q = q0; f.bx = lerp(at[0], X, q); f.bz = lerp(at[1], Z, q); if (g.path) this.track(f, u < D, u < D ? 0 : (u - D) / (1 - D), X, Z, toL, first, k); const w = toW(f.bx, f.bz);
        f.x = w[0]; f.z = w[1]; f.h += (h - f.h) * q; f.pitch += (pitch - f.pitch) * q; f.yaw = yaw; f.s = 1;
        this.leg(n, ...this.foot([f.bx, f.bz], f), f.pitch, 0);
      }
      return;
    }
    if (this.slide) { // both feet travel with the body
      for (const n of ['L', 'R']) { const f = G0[n], w = this.want[n], i = n === 'L' ? 1 : -1, at = toL(f.x, f.z), q = 1 - Math.exp(-34 * dt), x = i * w[0], z = w[1]; f.bx = fresh || f.bx === undefined || !this.slid ? at[0] : f.bx; f.bz = fresh || f.bz === undefined || !this.slid ? at[1] : f.bz; f.bx = lerp(f.bx, x, q); f.bz = lerp(f.bz, z, q); const g = toW(f.bx, f.bz); f.x = g[0]; f.z = g[1]; f.h += (w[2] - f.h) * q; f.pitch += (w[3] - f.pitch) * q; f.yaw = yaw; f.s = 1; this.leg(n, ...this.foot([f.bx, f.bz], f), f.pitch, w[4]); }
      this.slid = 1; return;
    }
    this.slid = 0;
    const quick = this.anim !== 'idle' || this.alert || this.hurry, len = quick ? g.step || 0.11 : 0.24, near = quick ? this.grip || g.near || 0.09 : 0.14;
    for (const [i, n, m] of [[1, 'L', 'R'], [-1, 'R', 'L']]) {
      const f = G0[n], w = this.want[n], to = toW(i * w[0], w[1]), aim = yaw, on = this.hurry > 1 ? 0 : Math.min(g.ahead || 0, 0.32 / (sp + 0.01)), d = Math.hypot(to[0] - f.x, to[1] - f.z) / k, turn = Math.abs(wrap(aim - f.yaw));
      if (w[2] > 0.02) { const q = 1 - Math.exp(-30 * dt); f.x += (to[0] - f.x) * q; f.z += (to[1] - f.z) * q; f.h += (w[2] - f.h) * q; f.yaw += wrap(aim - f.yaw) * q; f.pitch += (w[3] - f.pitch) * q; f.s = 1; }
      else {
        if (f.s >= 1 && (d > near + (on && (f.x - to[0]) * this.wv[0] + (f.z - to[1]) * this.wv[1] > 0.04 * sp ? 0.22 : 0) || turn > 0.45 || f.h > 0.02) && (G0[m].s >= 0.6 || d > (g.apart || 0.42))) { f.s = 0; f.fx = f.x; f.fz = f.z; f.fh = f.h; f.fp = f.pitch; f.fy = f.yaw; f.far = d; }
        if (f.s < 1) {
          f.s = Math.min(1, f.s + dt / len); const e = EASE.soft(f.s); to[0] += this.wv[0] * on; to[1] += this.wv[1] * on; // land where the body is going
          f.x = lerp(f.fx, to[0], e); f.z = lerp(f.fz, to[1], e); f.yaw = f.fy + wrap(aim - f.fy) * e; f.h = f.fh * (1 - e) + S(Math.PI * f.s) * clamp((f.far || 0.2) * 0.35, 0.03, 0.12); f.pitch = lerp(f.fp, w[3], e) + S(Math.PI * f.s) * 0.3;
        } else { f.h = 0; f.pitch += (w[3] - f.pitch) * (1 - Math.exp(-20 * dt)); if (d > Math.max(0.5, g.apart || 0)) { f.x = lerp(f.x, to[0], 0.4); f.z = lerp(f.z, to[1], 0.4); } }
      }
      this.leg(n, ...this.foot(toL(f.x, f.z), f), f.pitch, w[4] + wrap(f.yaw - yaw) * i);
    }
  },
  // For heroes with their own foot path: a foot that is down stays exactly where it landed, and leaves from there.
  track(f, down, q, X, Z, toL, first) {
    const at = toL(f.x, f.z), far = Math.hypot(at[0] - X, at[1] - Z);
    if (down) { if (far > 0.5) { f.bx = lerp(at[0], X, 0.3); f.bz = lerp(at[1], Z, 0.3); } else [f.bx, f.bz] = at; f.held = 1; return; }
    if (f.held || first) { f.held = 0; f.ox = at[0] - X; f.oz = at[1] - Z; }
    const e = 1 - EASE.soft(clamp(q * 1.6, 0, 1)); f.bx = X + (f.ox || 0) * e; f.bz = Z + (f.oz || 0) * e;
  },
  // Rolling onto the toes lifts the ankle and carries it forward.
  foot(at, f) { const t = Math.max(0, f.pitch); return [at[0], ANKLE + f.h + S(Math.min(t, 1.3)) * 0.14, at[1] + (1 - C(t)) * 0.12]; },

  update(dt) {
    const r = this.root, p = this.tar, own = DRIVEN.has(this.anim);
    // ground speed, turning and acceleration, all measured from what the body really did
    if (dt > 0) {
      const dx = r.position.x - this.last.x, dz = r.position.z - this.last.z, jump = Math.abs(dx) + Math.abs(dz) > 2, vx = jump ? 0 : dx / dt, vz = jump ? 0 : dz / dt, sm = 1 - Math.exp(-16 * dt), y = r.rotation.y, cy = Math.cos(y), sy = Math.sin(y);
      const ox = this.wv[0], oz = this.wv[1]; this.wv[0] += (vx - ox) * sm; this.wv[1] += (vz - oz) * sm;
      const ax = (this.wv[0] - ox) / dt, az = (this.wv[1] - oz) / dt, fw = ax * sy + az * cy, rt = ax * cy - az * sy, q = 1 - Math.exp(-9 * dt);
      const on = own && !['dash', 'down', 'bendKick', 'bendVortex', 'ult'].includes(this.anim) ? 1 : 0;
      this.lean[0] += (clamp(fw * 0.0042, -0.22, 0.2) * on - this.lean[0]) * q; this.lean[1] += (clamp(-rt * 0.0042, -0.2, 0.2) * on - this.lean[1]) * q;
      this.pace = clamp(Math.hypot(this.wv[0], this.wv[1]) / 5.5, 0, 1);
      if (jump) for (const n of ['L', 'R']) { this.ground[n].x += dx; this.ground[n].z += dz; }
    }
    this.t += dt * (this.anim === 'run' ? 1 : this.speed);
    for (const n of JOINTS) p[n][0] = p[n][1] = p[n][2] = 0; this.toff[0] = this.toff[1] = this.toff[2] = 0; this.wrist.L.fill(0); this.wrist.R.fill(0); this.step = 0; this.heft = null; this.bob.fill(0);
    for (const k in this.props) { const q = this.props[k]; q.visible = !!q.userData.always; if (q.visible) q.scale.addScalar((1 - q.scale.x) * Math.min(1, dt * 1.6)); }
    this.mood = ''; this.quick = 0; this.shut = 0; this.palm = this.grip = this.hurry = this.toes = this.slide = 0; (MOTION.heroes[this.id]?.acts?.[this.anim] || ANIM[this.anim] || ANIM.idle)(this.t, p, this); // a hero's own version of a move comes first

    { const c = this.cur.root, q = p.root; for (let i = 0; i < 3; i++) if (Math.abs(q[i] - c[i]) > Math.PI) c[i] = q[i] + wrap(c[i] - q[i]); } // a finished spin never unwinds
    // The same arm pose can be written with two sets of angles: rewrite the current one to sit nearest the target.
    for (const n of ['armL', 'armR']) {
      const c = this.cur[n], q = p[n], w = (o, v) => v + wrap(o - v), gap = (a) => Math.abs(a[0] - q[0]) + Math.abs(a[1] - q[1]) + Math.abs(a[2] - q[2]);
      if (gap(c) < 2) continue;
      const a = [w(c[0], q[0]), w(c[1], q[1]), w(c[2], q[2])], b = [w(c[0] + Math.PI, q[0]), w(Math.PI - c[1], q[1]), w(c[2] + Math.PI, q[2])], best = gap(b) < gap(a) - 0.3 ? b : a;
      if (best === b) this.vel3[n][1] *= -1;
      c[0] = best[0]; c[1] = best[1]; c[2] = best[2];
    }
    if (own) {
      // the head keeps facing forward while the body twists, and follows whatever is interesting
      let look = 0; if (this.gaze) { look = wrap(Math.atan2(this.gaze.x - r.position.x, this.gaze.z - r.position.z) - r.rotation.y); look = Math.abs(look) > 2.2 ? 0 : clamp(look, -0.85, 0.85); }
      spring(this.look3, this.look3V, 0, look, 9, 0.9, dt);
      if (!this.snap) { p.head[1] += clamp(this.look3[0] - (p.torso[1] + p.root[1]) * 0.86, -1.1, 1.1); p.head[0] -= p.torso[0] * 0.55; }
      const tight = this.anim !== 'idle', from = tight ? clamp(this.t / (this.anim === 'run' ? gaitOf(this).start || 0.22 : 0.07), 0, 1) : 1;
      for (const n of JOINTS) {
        if (this.step && KIND[n] === 'leg') continue;
        const k = KIND[n], [w0, z0] = LOOSE[k], [w1, z1] = (this.heft || (tight ? TIGHT : LOOSE))[k], w = lerp(w0, w1, from), z = lerp(z0, z1, from), c = this.cur[n], v = this.vel3[n], q = p[n];
        for (let i = 0; i < 3; i++) { if (n === 'root' && this.snap) { c[i] = q[i]; v[i] = 0; } else spring(c, v, i, q[i], w, z, dt); }
      }
      const [w, z] = (this.heft || (tight ? TIGHT : LOOSE)).hip; for (let i = 0; i < 3; i++) spring(this.off, this.offV, i, this.toff[i], w, z, dt);
    } else {
      const k = 1 - Math.exp(-(this.quick ? 7 + (this.quick - 7) * Math.min(1, this.t / .2) : this.k) * dt), low = this.hipY / .74;
      for (const n of JOINTS) { const c = this.cur[n], q = p[n]; for (let i = 0; i < 3; i++) c[i] += (q[i] - c[i]) * (n === 'root' && this.snap ? 1 : k); this.vel3[n].fill(0); }
      for (let i = 0; i < 3; i++) { this.off[i] += (this.toff[i] * (i === 1 && this.toff[i] < -.2 ? low : 1) - this.off[i]) * Math.min(1, k * 1.6); this.offV[i] = 0; }
    }
    this.snap = false;
    for (const n of JOINTS) { const c = this.cur[n]; this.j[n].rotation.set(c[0], c[1], c[2]); }
    this.j.root.rotation.x += this.lean[0]; this.j.root.rotation.z += this.lean[1];
    this.j.root.position.set(this.off[0], this.hipY + this.off[1], this.off[2]);
    { // the bounce of a run, exactly in time with the feet. It fades out when the run ends.
      const b = this.bobC, q = 1 - Math.exp(-(this.anim === 'run' ? 60 : 12) * dt), J = this.j.root; for (let i = 0; i < 5; i++) b[i] += (this.bob[i] - b[i]) * q;
      J.position.y += b[0]; J.position.x += b[4]; J.rotation.z += b[1]; J.rotation.x += b[2]; J.rotation.y += b[3];
    }
    for (const n of ['L', 'R']) { for (let i = 0; i < 3; i++) spring(this.wrC[n], this.wrV[n], i, this.wrist[n][i], own ? 22 : 30, own ? 0.45 : 1, dt); const c = this.wrC[n]; this['hand' + n].rotation.set(c[0], c[1], c[2]); }

    // open the fingers for a flat palm
    if (this.fingL && gaitOf(this).flat) { // each hand opens or closes on its own; shut makes a fist
      const c = this.curl ||= { L: 0, R: 0 }, q = 1 - Math.exp(-30 * dt); for (const n of ['L', 'R']) { c[n] += ((this.shut && this.shut[n] ? -2.5 : this.palm) - c[n]) * q; this['fing' + n].rotation.z = n === 'L' ? c.L : -c.R; }
    } else if (this.fingL) { this.spread = (this.spread || 0) + (this.palm - (this.spread || 0)) * (1 - Math.exp(-22 * dt)); this.fingL.rotation.z = this.spread; this.fingR.rotation.z = -this.spread; }

    let need = 0;
    if (own && !this.step) {
      const X = this.cur.root[0]; let low = 9; for (const n of ['L', 'R']) { const a = this.cur['leg' + n][0] + X, b = this.cur['shin' + n][0] + a; low = Math.min(low, this.j.root.position.y - 0.03 * C(X) - THIGH * C(a) - SHANK * C(b)); }
      need = Math.max(0, ANKLE - low);
    }
    this.lift += (need - this.lift) * (1 - Math.exp(-(need > this.lift ? (gaitOf(this).clear ? 400 : 70) : 28) * dt)); this.j.root.position.y += this.lift;
    if (this.step) { this.since = this.stood ? this.since + dt : 0; this.swing = dt * lerp(14, 40, clamp(this.since / 0.16, 0, 1)); this.feet(dt, !this.stood); }
    else for (const n of ['L', 'R']) { // free legs: flatten the sole when it is near the ground
      const a = this.cur['leg' + n][0], b = this.cur['shin' + n][0], x = this.cur.root[0], y = this.hipY + this.off[1] - 0.03 - THIGH * C(a) - SHANK * C(a + b), flat = Math.abs(x) > 0.5 ? 0 : 1 - clamp((y - ANKLE - 0.05) / 0.16, 0, 1), f = this.j['foot' + n].rotation, to = lerp(this.toes || 0.3, clamp(-(a + b + x), -0.7, 0.7), flat), q = 1 - Math.exp(-20 * dt);
      f.x += (to - f.x) * q; f.y += (0 - f.y) * q; f.z += (clamp(-this.cur['leg' + n][2], -0.35, 0.35) * flat - f.z) * q; this.ground[n].pitch = 0;
    }
    this.stood = this.step;

    // a touch of squash on landing and stretch on launch
    const up = this.off[1]; if (dt > 0) { const fall = (up - (this.up0 ?? up)) / dt; if ((this.fall0 || 0) < -1.4 && fall > this.fall0 * 0.35) this.sqV[0] -= clamp(-this.fall0 * 0.55, 0, 2.4); if (this.anim === 'dash' && this.t <= dt * 1.5) this.sqV[0] += 1.6; this.fall0 = fall; this.up0 = up; }
    spring(this.sq, this.sqV, 0, 0, 24, 0.42, dt); const q = clamp(this.sq[0], -0.13, 0.1), h = this.look.h; this.body.scale.set(h * (1 - q * 0.5), h * (1 + q), h * (1 - q * 0.5));

    this.blink -= dt; if (this.blink < -.13) this.blink = rnd(1.6, 4.6); let e = this.expr || this.mood || (this.anim === 'idle' && this.alert ? 'fierce' : EXPR[this.anim]) || 'calm'; if (this.blink < 0 && ['calm', 'soft', 'sad'].includes(e)) e = 'blink'; if (e !== this.ex) { this.ex = e; if (this.cast) this.cast.mood(e); else this.fm.map = paintFace(this.look, e); } if (this.cast) this.cast.tick(dt, this.look3[0] - this.cur.head[1] - this.cur.torso[1]);
    // cloth and hair lag behind movement
    if (dt > 0) {
      const v = clamp(this.wv[0] * Math.sin(r.rotation.y) + this.wv[1] * Math.cos(r.rotation.y), -4, 14); this.last.copy(r.position); this.vel += (v - this.vel) * Math.min(1, dt * 9);
      const bob = up * 1.2 - clamp(this.offV[1], -3, 3) * 0.12, whirl = Math.min(0.5, Math.abs(this.vel3.torso[1]) * 0.035);
      for (const d of this.dangles) { const t = clamp(this.vel * .1 * d.k, -.2, 1.15) + whirl * d.k + Math.sin(this.t * 2.1 + d.o) * .05 * d.k + (this.anim === 'dance' ? Math.sin(this.t * 7 + d.o) * .22 : 0) + bob * .3 - this.cur.torso[0] * .5; d.v += ((t - d.a) * 90 - d.v * 9) * Math.min(dt, .03); d.a = clamp(d.a + d.v * Math.min(dt, .03), -.6, 1.4); d.g.rotation.x = d.b + d.a; }
    }
  },
});
})();
