'use strict';
// Hero skills, foes and bosses. Foe brains are generators: "yield n" waits n seconds.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const alive = () => G.foes.filter(f => !f.dead);
// Shielded foes sort last so auto-aim prefers something you can actually hurt.
const nearest = (p, r, skip = []) => alive().filter(f => !skip.includes(f) && dist(p, f) < r + f.r).sort((a, b) => !!a.shield - !!b.shield || dist(p, a) - dist(p, b))[0];

function hurt(f, d, o = {}) {
  if (f.dead) return; const P = G.P, h = o.h || P.id;
  if (f.shield) { UI.num(f, 'Shielded', 'dim'); G.fx.burst(f.x, 1.5, f.z, '#8ff0e6', 3, 3); return; }
  if (f.mark > 0) d *= 1.25; if (P.kiln > 0 && h === 'ozan') d *= 1.3; d = Math.round(d * rnd(.92, 1.08));
  P.en[h] = Math.min(100, P.en[h] + d * (o.ult ? .03 : .2)); G.party.forEach(q => { if (q !== h) P.en[q] = Math.min(100, P.en[q] + d * .05); });
  P.tempo = Math.min(1, P.tempo + .12); P.tempoT = 2;
  if (G.freeze > 0) { f.stored += d; UI.num(f, d, 'ink'); G.fx.burst(f.x, 1.2, f.z, WAVE[2], 3, 3); return; }
  react(f, h, o); f.hp -= d; f.flash = .1; UI.num(f, d, d >= 28 ? 'big' : ''); Snd.play('hit'); G.fx.burst(f.x, f.r + .4, f.z, [HEROES[h].color, '#fff'], d > 25 ? 9 : 4, 4);
  if (o.knock && !f.boss) { const a = o.from ? ang(o.from, f) : P.face; f.kx += Math.sin(a) * o.knock; f.kz += Math.cos(a) * o.knock; }
  if (o.stun) { f.stun = Math.max(f.stun, f.boss ? o.stun * .25 : o.stun); } if (o.mark) f.mark = 6; if (o.burn) { f.burn = 3; f.burnN = Math.min(6, (f.burnN || 0) + 1); }
  if (d > 22) G.shake = Math.max(G.shake, .16);
  if (f.hp <= 0) kill(f);
}
function kill(f) {
  f.dead = true; f.t = 0; f.bar.visible = false; G.fx.burst(f.x, 1, f.z, ['#f4f7f8', '#c4d0d6', '#e8504a'], f.boss ? 60 : 16, f.boss ? 9 : 5); G.fx.ring(f.x, f.z, '#ffffff', f.r * 3); Snd.play(f.boss ? 'thunder' : 'boom');
  if (f.burn > 0) { G.fx.ring(f.x, f.z, '#ff7a3d', 3.6, .4); G.fx.burst(f.x, .8, f.z, ['#ff7a3d', '#ffd24a'], 16, 7); G.after(.08, () => area(f.x, f.z, 3.4, 18, { h: 'ozan', from: f, knock: 5 })); }
  if (!f.boss && f.type !== 'crystal' && Math.random() < .35) G.drops.push(new Drop(f.x, f.z)); if (f.boss) { G.slow = 1.1; G.shake = .8; }
}
function area(x, z, r, d, o = {}) { let n = 0; for (const f of alive()) if (Math.hypot(f.x - x, f.z - z) < r + f.r) { hurt(f, d, { from: { x, z }, ...o }); n++; } G.touchNodes(x, z, r, o.h || G.P.id); return n; }
function arcHit(r, w, d, o = {}) { const P = G.P; let n = 0; for (const f of alive()) if (dist(P, f) < r + f.r && (dist(P, f) < f.r + .7 || Math.abs(wrap(ang(P, f) - P.face)) < w / 2)) { hurt(f, d, { from: P, ...o }); n++; } G.touchNodes(P.x + Math.sin(P.face) * r * .5, P.z + Math.cos(P.face) * r * .5, r * .75, P.id); return n; }

class Shot {
  constructor(o) { Object.assign(this, { y: 1, r: .32, life: 2.6, team: 'p', col: '#fff', hit: new Set() }, o); this.m = put(G.scene, sph(1, 10, 8), glow(this.col), this.x, this.y, this.z, { s: this.r, line: this.team !== 'p' }); if (o.long) this.m.scale.z = this.r * o.long; }
  update(dt) {
    this.life -= dt; if (this.home && !this.home.dead) { const a = ang(this, this.home), c = Math.atan2(this.vx, this.vz), s = Math.hypot(this.vx, this.vz), n = c + clamp(wrap(a - c), -6 * dt, 6 * dt); this.vx = Math.sin(n) * s; this.vz = Math.cos(n) * s; }
    this.x += this.vx * dt; this.z += this.vz * dt; if (this.vy !== undefined) { this.vy -= 14 * dt; this.y += this.vy * dt; if (this.y < .2) return this.end(); }
    this.m.position.set(this.x, this.y, this.z); this.m.rotation.y = Math.atan2(this.vx, this.vz); this.anim?.(this, dt); if (this.trail && Math.random() < .5) G.fx.spark(this.x, this.y, this.z, this.col, { vx: 0, vz: 0, vy: .5, g: 1, s: .8, l: .3 });
    if (this.life <= 0) return this.end();
    if (this.team === 'p') { for (const f of alive()) if (this.vy === undefined && !this.hit.has(f) && Math.hypot(f.x - this.x, f.z - this.z) < f.r + this.r) { this.hit.add(f); if (this.splash) return this.end(); hurt(f, this.d, { from: this, h: this.h, ...this.o }); if (!this.pierce) return this.end(); } if (G.touchNodes(this.x, this.z, this.r, this.h)) return this.end(); }
    else { const P = G.P; for (const w of G.walls) if (Math.hypot(w.x - this.x, w.z - this.z) < w.r + this.r + .1) { G.fx.burst(this.x, 1, this.z, STONE, 4, 3); return this.end(); }
      if (P.mirror > 0 && Math.hypot(P.x - this.x, P.z - this.z) < 2) { const f = nearest(P, 40); const a = f ? ang(P, f) : P.face; this.team = 'p'; this.h = 'ozan'; this.vx = Math.sin(a) * 19; this.vz = Math.cos(a) * 19; this.d = this.d * 2.4 + 10; this.life = 2; this.m.material = glow('#ff9226'); Snd.play('glass'); G.fx.burst(this.x, 1, this.z, HEAT, 8, 5); return true; }
      const D = G.decoy; if (D && Math.hypot(D.x - this.x, D.z - this.z) < .8) { D.hp -= this.d; return this.end(); }
      if (Math.hypot(P.x - this.x, P.z - this.z) < .42 + this.r) { if (P.inv <= 0) { hurtP(this.d, null); return this.end(); } } }
    return true;
  }
  end() { if (this.splash) { G.fx.ring(this.x, this.z, this.col, this.splash); area(this.x, this.z, this.splash, this.d, { h: this.h, ...this.o }); } this.onEnd?.(this); G.fx.burst(this.x, this.y, this.z, this.col, 5, 3); this.m.removeFromParent(); return false; }
}
class Drop { constructor(x, z) { this.x = x; this.z = z; this.t = 0; this.m = put(G.scene, geo('Octahedron', .24), glow('#ff5d73'), x, .6, z); } update(dt) { this.t += dt; const P = G.P, d = dist(this, P); if (d < 3.2) { this.x += (P.x - this.x) * dt * 7; this.z += (P.z - this.z) * dt * 7; } this.m.position.set(this.x, .6 + Math.sin(this.t * 4) * .12, this.z); this.m.rotation.y = this.t * 3; if (d < .8) { heal(12, P.id); P.en[P.id] = Math.min(100, P.en[P.id] + 8); Snd.play('heal'); this.m.removeFromParent(); return false; } if (this.t > 14) { this.m.removeFromParent(); return false; } return true; } }
function heal(n, only) { const P = G.P; for (const h of G.party) if ((!only || h === only) && P.hp[h] > 0) P.hp[h] = Math.min(HEROES[h].hp, P.hp[h] + n); if (n >= 5) UI.num(P, '+' + Math.round(n), 'heal'); }
function hurtP(d, src) {
  const P = G.P; if (P.inv > 0 || G.mode !== 'play' || P.down) return false;
  if (P.mirror > 0) { Snd.play('glass'); G.fx.ring(P.x, P.z, '#ff8321', 3.4); G.fx.burst(P.x, 1, P.z, HEAT, 14, 7); P.mirror = Math.min(P.mirror, .25); P.inv = .5; if (src && src.hp) area(P.x, P.z, 3.2, 26 + d, { h: 'ozan', knock: 9, stun: .8, burn: 1 }); return false; }
  d *= G.gentle ? .45 : 1; P.hp[P.id] -= d; P.inv = .55; P.hurt = .22; G.shake = .3; P.tempo = 0; Snd.play('hurt'); UI.num(P, Math.round(d), 'ouch'); UI.flash(); P.emote = null; G.fx.burst(P.x, 1, P.z, '#ff5238', 7, 4);
  if (P.hp[P.id] <= 0) { P.hp[P.id] = 0; Snd.play('down'); const n = G.party.find(h => P.hp[h] > 0); if (n) { UI.toast(HEROES[P.id].name + ' is down. ' + HEROES[n].name + ' steps in!'); G.swap(n, true); P.inv = 1.6; } else { P.down = true; P.act = null; G.after(1.5, () => G.defeat()); } } return true;
}
// Warning shapes on the ground, then the hit.
function tele(o) { const src = o.src, m = G.fx.mat('#ff3a2a', .22), m2 = G.fx.mat('#ff3a2a', .42); const line = o.len !== undefined, g = line ? (geoCache.unit ??= new THREE.PlaneGeometry(1, 1).translate(0, .5, 0)) : geo('Circle', 1, 36);
  const set = (e, k) => { e.rotation.set(-Math.PI / 2, 0, line ? o.a + Math.PI : 0); if (line) e.scale.set(o.w * 2, o.len * k, 1); else e.scale.setScalar(o.r * k); };
  G.fx.mesh(g, m, o.t, e => { set(e, 1); m.opacity = src?.dead ? 0 : .24; }, o.x, .07, o.z); G.fx.mesh(g, m2, o.t, (e, k) => { set(e, k); m2.opacity = src?.dead ? 0 : .42; }, o.x, .08, o.z);
  G.after(o.t, () => { if (src?.dead || G.freeze > 0) return; const P = G.P, inside = p => { const x = p.x - o.x, z = p.z - o.z; if (!line) return Math.hypot(x, z) < o.r + .25; const f = x * Math.sin(o.a) + z * Math.cos(o.a), s = x * Math.cos(o.a) - z * Math.sin(o.a); return f > -.3 && f < o.len && Math.abs(s) < o.w + .3; }; if (o.d) { if (inside(P)) hurtP(o.d, src); if (G.decoy && inside(G.decoy)) G.decoy.hp -= o.d; } if (!line) { G.fx.ring(o.x, o.z, '#ffffff', o.r * 1.1, .3); } o.cb?.(); }); }

const FOES = {
  hushling: { hp: 42, r: .55, sp: 3.5 }, lancer: { hp: 58, r: .5, sp: 3.8 }, choir: { hp: 48, r: .55, sp: 2.4 }, moth: { hp: 20, r: .45, sp: 5.4 }, bolster: { hp: 150, r: 1.05, sp: 2 }, crystal: { hp: 70, r: .8, sp: 0 },
  muffler: { hp: 760, r: 1.9, sp: 2.7, boss: 1, name: 'The Muffler' }, vael: { hp: 980, r: 1.4, sp: 4, boss: 1, name: 'Vael, the Moth Regent' }, cullet: { hp: 1250, r: 1.9, sp: 2.3, boss: 1, name: 'Cullet, the Broken Window' }, oressa: { hp: 1650, r: .8, sp: 3.4, boss: 1, name: 'Oressa, the Bellkeeper' }
};
const FELT = '#eef2f3', FELT2 = '#aebcc6', THREAD = '#e8504a';
const eyes = (g, y, z, s, dx) => [-1, 1].forEach(i => put(g, sph(.09, 8, 6), glow('#1a1420'), i * dx, y, z, { line: false, s: [s, s * 1.4, s * .5] }));
const stitch = (g, y, z, n, s) => { for (let i = 0; i < n; i++) put(g, box(.03 * s, .2 * s, .04), THREAD, (i - (n - 1) / 2) * .13 * s, y, z, { line: false, r: [0, 0, i % 2 ? .4 : -.4] }); };
const BODY = {
  hushling(g) { put(g, sph(.55), FELT, 0, .55, 0, { s: [1, .95, .95] }); put(g, cone(.42, .75, 10), FELT2, 0, 1.2, -.1, { r: [-.35, 0, 0] }); put(g, sph(.1), THREAD, 0, 1.52, -.27); eyes(g, .68, .5, 1, .19); stitch(g, .42, .52, 4, 1); [-1, 1].forEach(i => put(g, sph(.15), FELT2, i * .55, .45, .12)); },
  lancer(g) { put(g, cone(.5, 1.5, 9), FELT2, 0, .75, 0); put(g, sph(.33), FELT, 0, 1.55, 0); put(g, tor(.36, .07), THREAD, 0, 1.25, 0, { r: [1.57, 0, 0] }); eyes(g, 1.6, .3, .85, .12); put(g, cyl(.02, .06, 2, 7), '#cfd8dc', .5, 1.05, .6, { r: [1.57, 0, 0] }); put(g, tor(.13, .04), THREAD, .5, 1.05, -.4); },
  choir(g) { put(g, sph(.5, 14, 10), FELT, 0, 1.35, 0, { s: [.85, 1.2, .6] }); eyes(g, 1.5, .28, 1, .17); put(g, sph(.12), THREAD, 0, 1.08, .28, { line: false }); g.orb = grp(g, 0, 1.3, 0); for (let i = 0; i < 3; i++) put(g.orb, cyl(.05, .16, .24, 9), '#c9a24a', Math.cos(i * 2.094) * .85, 0, Math.sin(i * 2.094) * .85); put(g, cone(.35, .8, 9), FELT2, 0, .6, 0, { r: [Math.PI, 0, 0] }); },
  moth(g) { put(g, sph(.22), FELT, 0, 1.2, 0, { s: [1, 1, 1.5] }); eyes(g, 1.26, .28, .7, .1); g.w = [1, -1].map(i => { const w = grp(g, i * .12, 1.25, 0); put(w, sph(.42, 8, 6), FELT2, i * .4, 0, 0, { s: [1, .1, .8] }); put(w, sph(.1, 6, 5), THREAD, i * .5, .05, .05, { line: false }); return w; }); },
  bolster(g) { put(g, cap(.85, .7), FELT2, 0, 1.15, 0); put(g, tor(.88, .09), THREAD, 0, 1.45, 0, { r: [1.57, 0, 0] }); put(g, tor(.88, .09), THREAD, 0, .85, 0, { r: [1.57, 0, 0] }); eyes(g, 1.75, .75, 1.2, .26); [-1, 1].forEach(i => put(g, sph(.38), FELT, i * 1.05, .9, .25)); },
  crystal(g) { const c = T('#8ff0e6', { transparent: true, opacity: .85, emissive: '#1a6a70' }); for (let i = 0; i < 5; i++) put(g, cone(.42 - i * .04, 2.4 - i * .4, 5), c, i ? Math.cos(i * 1.6) * .45 : 0, 1.05 - i * .14, i ? Math.sin(i * 1.6) * .45 : 0, { r: [i ? Math.sin(i * 1.6) * .4 : 0, i, i ? -Math.cos(i * 1.6) * .4 : 0] }); },
  muffler(g) { put(g, sph(1.65, 18, 14), FELT, 0, 1.8, 0, { s: [1.08, .95, .95] }); put(g, sph(.95), FELT, 0, 3.4, .1); put(g, tor(1.2, .3), THREAD, 0, 2.75, 0, { r: [1.57, 0, 0] }); eyes(g, 3.6, .92, 2, .32); stitch(g, 3.08, 1, 7, 1.5); [-1, 1].forEach(i => { put(g, sph(.33), '#ffcf6b', i * .75, 3.8, .1, { s: [.5, 1, 1] }); put(g, sph(.55), FELT2, i * .85, .4, .2); }); g.a = [1, -1].map(i => { const a = grp(g, i * 1.65, 2.4, 0); put(a, cap(.45, .8), FELT2, i * .2, -.6, .2); put(a, sph(.72), FELT, i * .3, -1.4, .4); return a; }); for (let i = 0; i < 3; i++) put(g, sph(.14), '#5d6b78', 0, 1.2 + i * .55, 1.55 - Math.abs(i - 1) * .1); },
  vael(g) { put(g, cone(.85, 2.6, 12), '#d9b7e8', 0, 1.5, 0, { r: [Math.PI, 0, 0] }); put(g, sph(.7), '#fff3f8', 0, 2.8, 0); put(g, tor(.65, .24), '#fff', 0, 2.3, 0, { r: [1.57, 0, 0] }); eyes(g, 2.88, .6, 1.8, .26); [-1, 1].forEach(i => { put(g, cap(.04, .8), '#6b4a7a', i * .35, 3.65, .1, { r: [.2, 0, -i * .5] }); put(g, sph(.13), '#ffb81f', i * .58, 4.1, .18); }); g.w = [1, -1].map(i => { const w = grp(g, i * .4, 2.4, -.3); put(w, sph(1.5, 14, 8), '#b98bd9', i * 1.55, .7, 0, { s: [1.1, .85, .07], r: [0, 0, i * .4] }); put(w, sph(.5), '#ffb81f', i * 1.8, .85, .07, { s: [1, 1, .2] }); put(w, sph(1, 12, 8), '#ff8fb5', i * 1.15, -.75, 0, { s: [1, .9, .08] }); return w; }); },
  cullet(g) { const A = T('#7fe3da', { transparent: true, opacity: .88, emissive: '#17585c' }), B = T('#ff8fa0', { transparent: true, opacity: .88, emissive: '#6a2030' }), Y = T('#ffd98a', { transparent: true, opacity: .9, emissive: '#7a4a10' }); const D = r => geo('Dodecahedron', r); put(g, D(1.3), A, 0, 2.2, 0, { s: [1.15, 1.1, .9] }); put(g, D(.7), Y, 0, 3.75, .1); put(g, sph(.5), glow('#ff7a3d'), 0, 2.3, .85, { line: false }); eyes(g, 3.85, .65, 1.9, .24); put(g, D(.65), B, -.6, .6, 0); put(g, D(.65), B, .6, .6, 0); [0, 1, 2, 3, 4].forEach(i => put(g, cone(.24, 1.2, 4), i % 2 ? B : A, (i - 2) * .5, 3.6 - Math.abs(i - 2) * .2, -.6, { r: [-.5, 0, (2 - i) * .3] })); g.a = [1, -1].map(i => { const a = grp(g, i * 1.6, 2.7, 0); put(a, D(.6), Y, i * .1, 0, 0); put(a, D(.55), A, i * .3, -.9, .2); put(a, cone(.42, 1.3, 5), B, i * .35, -1.8, .3, { r: [Math.PI, 0, 0] }); return a; }); }
};
class Foe {
  constructor(type, x, z) {
    const D = FOES[type]; Object.assign(this, { type, x, z, r: D.r, boss: !!D.boss, name: D.name, hp: D.hp, max: D.hp, sp: D.sp, stun: 0, burn: 0, burnN: 0, mark: 0, stored: 0, kx: 0, kz: 0, wait: rnd(.3, .9), mv: 0, face: Math.PI, t: rnd(5), flash: 0, slow: 0, born: .5, y: 0 });
    this.g = new THREE.Group(); G.scene.add(this.g); if (type === 'oressa') { this.rig = new Rig('oressa'); this.g.add(this.rig.root); this.rig.root.scale.setScalar(1.25); this.b = this.rig.root; } else { this.b = grp(this.g); BODY[type](this.b); }
    this.bar = grp(this.g, 0, this.boss ? 5 : type === 'bolster' ? 2.7 : 2.1, 0); this.bar.rotation.x = -.82; if (!this.boss) { const q = geo('Plane', 1, 1); put(this.bar, q, glow('#12343b'), 0, 0, 0, { line: false, s: [1.2, .17, 1], shadow: false }); this.fill = put(this.bar, q, glow('#ff5238'), 0, 0, .01, { line: false, s: [1.12, .1, 1], shadow: false }); }
    this.gen = BRAIN[type](this); this.b.scale.multiplyScalar(1); this.bs = this.b.scale.x; G.fx.burst(x, .5, z, [FELT, FELT2], 10, 4);
  }
  get T() { return G.decoy && dist(this, G.decoy) < 15 ? G.decoy : G.P; }
  d() { return dist(this, this.T); }
  go(k = 1) { this.mv = k; } stop() { this.mv = 0; } aim() { this.face = ang(this, this.T); return this.face; }
  shoot(a, v = 7, d = 10, o = {}) { G.shots.push(new Shot({ x: this.x + Math.sin(a) * this.r, z: this.z + Math.cos(a) * this.r, vx: Math.sin(a) * v, vz: Math.cos(a) * v, d, team: 'e', col: '#ff3a5c', r: .3, life: 5, ...o })); }
  lunge(a, v, t, d) { this.lg = { vx: Math.sin(a) * v, vz: Math.cos(a) * v, t, d, hit: false }; }
  update(dt) {
    this.t += dt; const g = this.g;
    if (this.dead) { const k = this.t / (this.boss ? 1.4 : .35); if (this.boss) { g.position.x = this.x + rnd(-.1, .1); if (Math.random() < .3) G.fx.burst(this.x, rnd(1, 4), this.z, [FELT, THREAD, '#ffd24a'], 5, 6); } g.scale.setScalar(Math.max(.001, 1 - k * k)); if (k >= 1) { g.removeFromParent(); return false; } return true; }
    if (this.born > 0) { this.born -= dt; g.scale.setScalar(clamp(1 - this.born * 2, .01, 1)); }
    if (G.freeze > 0) { this.pose(0); return true; }
    if (this.burn > 0) { this.burn -= dt; this.bt = (this.bt || 0) - dt; if (this.bt <= 0) { this.bt = .5; const d = 2 + this.burnN * 1.4; this.hp -= d; UI.num(this, Math.round(d), 'burn'); for (let i = 0; i < 3; i++) G.fx.lick(this.x + rnd(-.4, .4) * this.r * 2, this.r + rnd(0, .5), this.z + rnd(-.1, .5) * this.r * 2, { s: rnd(.45, .75), l: rnd(.35, .55) }); if (this.hp <= 0 && !this.shield) kill(this); if (this.dead) return true; } } else this.burnN = 0;
    this.mark -= dt; this.slow -= dt; this.flash -= dt; const f = Math.exp(-6 * dt); if (this.kx || this.kz) { G.world.move(this, this.kx * dt, this.kz * dt, G.lock, this.r * .6, true, G.walls); this.kx *= f; this.kz *= f; }
    if (this.stun > 0) { this.stun -= dt; if (Math.random() < .15) G.fx.spark(this.x + rnd(-.5, .5), 2, this.z, '#fff3a0', { vy: 1, g: 2 }); this.pose(dt); return true; }
    if (this.lg) { const L = this.lg; L.t -= dt; const ox = this.x, oz = this.z; G.world.move(this, L.vx * dt, L.vz * dt, G.lock, this.r * .5, true, G.walls); if (!L.hit && dist(this, G.P) < this.r + .75) { L.hit = true; hurtP(L.d, this); } if (G.decoy && dist(this, G.decoy) < this.r + .8) G.decoy.hp -= 30 * dt; if (L.t <= 0 || Math.hypot(this.x - ox, this.z - oz) < .2 * dt) this.lg = null; }
    else if (this.wait > 0) this.wait -= dt; else { const n = this.gen.next(); this.wait = n.value || 0; }
    if (this.mv && !this.lg) { const a = ang(this, this.T); this.face += wrap(a - this.face) * Math.min(1, dt * 8); let vx = Math.sin(a) * this.mv, vz = Math.cos(a) * this.mv; for (const o of G.foes) if (o !== this && !o.dead) { const d = dist(this, o), m = this.r + o.r + .3; if (d < m && d > .01) { vx += (this.x - o.x) / d * 1.4; vz += (this.z - o.z) / d * 1.4; } } const s = this.sp * (this.slow > 0 ? .4 : 1) * dt; G.world.move(this, vx * s, vz * s, G.lock, this.r * .7, true, G.walls); }
    this.pose(dt); return true;
  }
  pose(dt) {
    const g = this.g, b = this.b, t = this.t; this.up = lerp(this.up || 0, this.lift || 0, Math.min(1, dt * 14)); g.position.set(this.x, this.y + this.up, this.z); b.rotation.y += wrap(this.face - b.rotation.y) * Math.min(1, dt * 12); this.bar.children[1] && (this.bar.children[1].scale.x = 1.12 * Math.max(0, this.hp / this.max), this.bar.children[1].position.x = -.56 * (1 - this.hp / this.max));
    if (this.rig) { this.rig.update(dt); } else { const hop = this.mv ? Math.abs(Math.sin(t * 8)) : 0, sq = 1 + Math.sin(t * 5) * .03 + (this.flash > 0 ? .16 : 0) + (this.wind ? .12 : 0); b.scale.set(this.bs * sq, this.bs * (2 - sq) + hop * .06, this.bs * sq); if (!b.w && this.type !== 'choir' && this.type !== 'crystal') b.position.y = hop * (this.boss ? .25 : .22); if (this.stun > 0) b.rotation.z = Math.sin(t * 30) * .08; else b.rotation.z = 0; }
    if (b.w) { const fl = Math.sin(t * (this.boss ? 6 : 20)) * (this.boss ? .35 : .8); if (this.boss) { b.w[0].rotation.y = fl; b.w[1].rotation.y = -fl; } else { b.w[0].rotation.z = fl; b.w[1].rotation.z = -fl; } b.position.y = (this.boss ? .8 : .1) + Math.sin(t * 2.4) * .22; } if (b.orb) { b.orb.rotation.y = t * 2; b.position.y = .2 + Math.sin(t * 2) * .15; } if (b.a) b.a.forEach((a, i) => { a.rotation.x += ((this.wind ? -2.4 : Math.sin(t * 3 + i * 3) * .3) - a.rotation.x) * Math.min(1, dt * 9); });
    if (this.shield && !this.sh) { this.sh = put(this.g, sph(2.9, 20, 14), G.fx.mat('#8ff0e6', .3), 0, 2.2, 0, { line: false, shadow: false }); } if (this.sh) this.sh.visible = !!this.shield;
  }
}
const summon = (t, n, e, r = 5) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(1), I = G.world.isles[G.lock < 0 ? 0 : G.lock]; let x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r; if (!G.world.ok(x, z, G.lock)) { x = I.x + Math.cos(a) * 5; z = I.z + Math.sin(a) * 5; } G.foes.push(new Foe(t, x, z)); } };
const BRAIN = {
  *hushling(e) { for (;;) { while (e.d() > 1.9) { e.go(); yield 0; } e.stop(); const a = e.aim(); e.wind = 1; tele({ x: e.x + Math.sin(a) * 1.1, z: e.z + Math.cos(a) * 1.1, r: 1.35, t: .62, d: 9, src: e }); yield .62; e.wind = 0; e.lunge(a, 4, .14, 0); yield rnd(.7, 1.2); } },
  *lancer(e) { for (;;) { while (e.d() > 7) { e.go(); yield 0; } e.go(e.d() < 4 ? -.7 : .15); yield rnd(.4, .9); e.stop(); const a = e.aim(); e.wind = 1; tele({ x: e.x, z: e.z, a, len: 8, w: .6, t: .8, src: e }); Snd.play('warn'); yield .8; e.wind = 0; e.lunge(a, 24, .33, 14); yield 1.3; } },
  *choir(e) { for (;;) { const d = e.d(); e.go(d > 10 ? 1 : d < 6 ? -1 : 0); yield .7; e.stop(); e.wind = 1; yield .5; e.wind = 0; const a = e.aim(); [-.28, 0, .28].forEach(o => e.shoot(a + o, 6.2, 9)); Snd.play('ink'); yield 1.5; } },
  *moth(e) { for (;;) { e.go(); yield rnd(.6, 1.3); if (e.d() < 5) { e.stop(); const a = e.aim(); e.wind = 1; yield .35; e.wind = 0; e.lunge(a, 13, .4, 6); yield .6; e.go(-1); yield .5; } } },
  *bolster(e) { for (;;) { while (e.d() > 3.2) { e.go(); yield 0; } e.stop(); e.aim(); e.wind = 1; tele({ x: e.x, z: e.z, r: 3.7, t: 1, d: 18, src: e, cb: () => { Snd.play('boom'); G.shake = .3; } }); yield 1.05; e.wind = 0; yield 1.3; } },
  *crystal() { for (;;) yield 1; },
  *muffler(e) { let k = 0, s1 = 0, s2 = 0; yield 1; for (;;) {
    if (!s1 && e.hp < e.max * .66) { s1 = 1; UI.toast('The Muffler sheds its stuffing!'); summon('hushling', 3, e); yield 1; } if (!s2 && e.hp < e.max * .33) { s2 = 1; summon('hushling', 2, e); summon('lancer', 1, e); yield 1; }
    e.go(); yield 1.3; e.stop(); const f = e.hp < e.max * .5;
    if (k++ % 3 === 0) for (let i = 0; i < 3; i++) { const T = e.T; e.aim(); e.wind = 1; tele({ x: T.x, z: T.z, r: 2.7, t: f ? .75 : .95, d: 15, src: e, cb: () => { Snd.play('boom'); G.shake = .35; } }); yield f ? .5 : .7; e.wind = 0; yield .25; }
    else if (k % 3 === 2) { for (let i = 0; i < (f ? 2 : 1); i++) { const a = e.aim(); e.wind = 1; tele({ x: e.x, z: e.z, a, len: 15, w: 1.8, t: 1, src: e }); Snd.play('warn'); yield 1; e.wind = 0; e.lunge(a, 21, .7, 20); yield .8; } }
    else { e.wind = 1; tele({ x: e.x, z: e.z, r: 5.2, t: 1.15, d: 18, src: e, cb: () => { Snd.play('thunder'); G.shake = .5; for (let i = 0; i < 12; i++) e.shoot(i / 12 * TAU, 5.5, 9); } }); yield 1.2; e.wind = 0; } yield f ? .5 : .9; } },
  *vael(e) { let k = 0, s = 0; yield 1; for (;;) {
    if (s < 2 && e.hp < e.max * (s ? .33 : .66)) { s++; UI.toast('Vael calls the forgotten moths!'); summon('moth', 4 + s, e); yield .8; }
    e.go(e.d() > 7 ? 1 : -.6); yield 1; e.stop(); const f = e.hp < e.max * .5;
    if (k % 3 === 0) { e.wind = 1; yield .4; const b = rnd(TAU); for (let i = 0; i < (f ? 26 : 18); i++) { for (let j = 0; j < 3; j++) e.shoot(b + i * .24 + j * TAU / 3, 6, 8, { col: '#ff7ac0' }); if (i % 3 === 0) Snd.play('ink'); yield .11; } e.wind = 0; }
    else if (k % 3 === 1) for (let i = 0; i < (f ? 4 : 3); i++) { const a = e.aim(); tele({ x: e.x, z: e.z, a, len: 13, w: 1.2, t: .65, src: e }); yield .65; e.lunge(a, 26, .45, 15); Snd.play('dash'); yield .7; }
    else { const T = e.T; for (let i = 0; i < (f ? 9 : 6); i++) { const q = i ? { x: T.x + rnd(-5, 5), z: T.z + rnd(-5, 5) } : T; tele({ x: q.x, z: q.z, r: 1.9, t: 1.1, d: 13, src: e, cb: () => G.fx.burst(q.x, .5, q.z, ['#ff8fb5', '#ffd6e4'], 8, 4) }); yield .16; } yield 1; } k++; yield f ? .6 : 1; } },
  *cullet(e) { let k = 0, s = 0; yield 1; for (;;) {
    if (s < 2 && e.hp < e.max * (s ? .35 : .7)) { s++; e.shield = true; e.aim(); UI.toast('Break the crystals to crack the shield!'); Snd.play('glass'); summon('crystal', 3, G.world.isles[G.lock], 9); const mine = G.foes.filter(f => f.type === 'crystal'); while (mine.some(f => !f.dead)) { const a = rnd(TAU); for (let i = 0; i < 9; i++) e.shoot(a + i / 9 * TAU, 5, 8, { col: '#ff5d73' }); yield 1.7; } e.shield = false; e.stun = 0; UI.toast('The shield shatters! Strike now!'); Snd.play('glass'); G.fx.burst(e.x, 2.5, e.z, '#8ff0e6', 30, 9); yield 3; }
    e.go(); yield 1.1; e.stop(); const f = e.hp < e.max * .5;
    if (k % 3 === 0) for (let i = 0; i < (f ? 4 : 3); i++) { e.wind = 1; yield .35; e.wind = 0; const a = e.aim(); for (let j = -3; j <= 3; j++) e.shoot(a + j * .17 + (i % 2) * .08, 9, 9, { col: '#ff5d73', long: 2, r: .24 }); Snd.play('glass'); yield .4; }
    else if (k % 3 === 1) { e.wind = 1; tele({ x: e.x, z: e.z, r: 4.6, t: .95, d: 18, src: e, cb: () => { Snd.play('boom'); Snd.play('glass'); G.shake = .5; } }); yield 1; e.wind = 0; const a = e.aim(); for (let i = 1; i <= 5; i++) { tele({ x: e.x + Math.sin(a) * (3 + i * 2.4), z: e.z + Math.cos(a) * (3 + i * 2.4), r: 1.7, t: .5, d: 14, src: e, cb: () => Snd.play('glass') }); yield .15; } yield .5; }
    else { const b = e.aim(); for (let i = 0; i < 6; i++) { tele({ x: e.x, z: e.z, a: b + (i - 2.5) * .55, len: 17, w: .75, t: .8, d: 15, src: e, cb: () => { Snd.play('zap'); } }); yield .2; } yield .9; } k++; yield f ? .6 : 1; } },
  *oressa(e) { let k = 0, s = 0; const I = G.world.isles[G.lock], R = a => e.rig.play(a); const ring = (n, gap, v) => { const a0 = rnd(TAU); for (let i = 0; i < n; i++) if (Math.abs(wrap(i / n * TAU - a0)) > gap) e.shoot(i / n * TAU, v, 11, { col: '#c79cf2', r: .36 }); Snd.play('bell'); }; R('float'); yield 1.2; for (;;) {
    if (s < 2 && e.hp < e.max * (s ? .36 : .7)) { s++; e.aim(); R('toll'); UI.toast(s === 1 ? '"Hush, all of you. Please."' : '"I will not hear it again!"'); summon(s === 1 ? 'choir' : 'lancer', 2, e); summon('hushling', 2, e, 7); yield 1.2; }
    const f = e.hp < e.max * .5; G.fx.burst(e.x, 1.5, e.z, '#c79cf2', 14, 5); const a = rnd(TAU), q = rnd(3, I.r * .6); e.x = I.x + Math.cos(a) * q; e.z = I.z + Math.sin(a) * q; G.fx.burst(e.x, 1.5, e.z, '#c79cf2', 14, 5); Snd.play('dash'); e.aim(); R('float'); yield .5;
    const m = k++ % 5; R('toll');
    if (m === 0) for (let i = 0; i < (f ? 4 : 3); i++) { R('toll'); yield .45; ring(26, .42, 6.5); yield .55; }
    else if (m === 1) { for (let i = 0; i < (f ? 12 : 8); i++) { const T = e.T, p = i % 3 ? { x: T.x + rnd(-6, 6), z: T.z + rnd(-6, 6) } : { x: T.x, z: T.z }; tele({ x: p.x, z: p.z, r: 2.1, t: 1, d: 14, src: e, cb: () => Snd.play('boom') }); yield .18; } yield .8; }
    else if (m === 2 && G.party.length > 1) { yield .5; const h = G.P.id; if (G.P.hp[h] > 0 && G.party.some(q => q !== h && G.P.hp[q] > 0)) { G.P.mute[h] = 9; UI.toast(HEROES[h].name + ' is silenced! Swap heroes.'); Snd.play('freeze'); G.fx.ring(G.P.x, G.P.z, '#c79cf2', 3); } yield .8; }
    else if (m === 3) for (let i = 0; i < 3; i++) { const b = e.aim() + (i % 2) * .39; for (let j = 0; j < 8; j++) tele({ x: e.x, z: e.z, a: b + j * TAU / 8, len: 18, w: .6, t: .85, d: 14, src: e }); yield .85; Snd.play('zap'); yield .25; }
    else { const b = rnd(TAU); for (let i = 0; i < 22; i++) { for (let j = 0; j < 4; j++) e.shoot(b + i * (f ? .21 : -.17) + j * TAU / 4, 6, 9, { col: '#c79cf2' }); if (i % 4 === 0) Snd.play('ink'); yield .12; } } yield f ? .7 : 1.2; } }
};

// Each skill returns nothing; act() locks the hero into a pose for a moment.
const act = (anim, dur, mv = .25) => { const P = G.P; P.act = { t: dur, mv }; P.hot = G.time + dur + 2.4; G.rig().play(anim); };
const SKILL = {
  suri: { a: strike, q: gust, e: P => gale(P,false), r: P => gale(P,true) },
  bram: {
    a: strike,
    q(P) {
      act('bendLift',.65,0); Snd.play('stone');
      const a=P.face, x=P.x+Math.sin(a)*2.1, z=P.z+Math.cos(a)*2.1;
      const wall=[], g=grp(G.scene);
      for(let i=-3;i<=3;i++) {
        const w={x:x+Math.cos(a)*i*.95,z:z-Math.sin(a)*i*.95,r:.62,foe:true};
        wall.push(w); G.walls.push(w);
        const q=grp(g,w.x,0,w.z); q.rotation.y=a;
        const h=2.1-Math.abs(i)*.18;
        put(q,box(1,h,.92),STONE[i%2?0:1],0,h/2,0);
        put(q,box(1.04,.22,.96),STONE[2],0,h,0);
        put(q,box(1.04,.1,.96),STONE[2],0,h-.32,0);
        G.fx.burst(w.x,.1,w.z,STONE,4,3); G.fx.dust(w.x,w.z,2,2.4,.55);
      }
      G.touchNodes(x,z,1.8,'bram');
      G.zone({t:7,every:.5,m:g,up:q=>g.scale.y=clamp(Math.min(q.age*3,q.t*4),.01,1),
        tick:()=>{ for(const f of alive()) if(wall.some(w=>dist(w,f)<f.r+1))
          hurt(f,7,{h:'bram',from:{x,z},knock:3}); },
        end:()=>{ G.walls=G.walls.filter(w=>!wall.includes(w)); }
      });
    },
    e(P) { act('cast', .5, 0); Snd.play('heal'); const x = P.x, z = P.z, g = grp(G.scene, x, 0, z); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .8 + (i % 4) * .85; put(g, cyl(.03, .03, .5, 5), '#4d8f2f', Math.cos(a) * r, .25, Math.sin(a) * r, { line: false }); put(g, sph(.17, 8, 6), ['#ff8fb5', '#ffd24a', '#ffffff'][i % 3], Math.cos(a) * r, .55, Math.sin(a) * r); } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; put(g, geo('Dodecahedron', .34), STONE[1 + i % 2], Math.sin(a) * 3.9, .12, Math.cos(a) * 3.9, { r: [i, i * 2, 0], s: [1.2, .7, 1] }); } G.fx.disc(x, z, '#9fd65a', 4, 7, .3); G.touchNodes(x, z, 3, 'bram'); G.zone({ t: 7, every: .7, m: g, up: q => g.scale.setScalar(clamp(Math.min(q.age * 4, q.t * 3), .01, 1)), tick: () => { G.fx.ring(x, z, '#c8f08a', 4, .6); if (Math.hypot(P.x - x, P.z - z) < 4.2) { heal(7); Snd.play('heal'); } area(x, z, 4, 4, { h: 'bram' }); } }); },
    r: mountain
  },
  nerin: {
    a: strike,
    q(P) { act('bendTide', .85, .15); Snd.play('ink'); G.decoy?.pop?.(); const r = new Rig('nerin'), x = P.x, z = P.z; r.tint('ink'); r.root.position.set(x, 0, z); r.root.rotation.y = P.face; G.scene.add(r.root); spiral(x,z,1.1,2.3,WAVE,5); r.play('dance'); const D = G.decoy = { x, z, hp: 60, r: .5 }; const a = P.face + Math.PI; P.inv = .5; for (let i = 0; i < 12; i++) G.world.move(P, Math.sin(a) * .3, Math.cos(a) * .3, G.lock, .4); G.fx.burst(x, 1, z, ['#1976c4', '#6de2ff'], 14, 5); const zone = G.zone({ t: 5, m: r.root, rig:r, up: (q, dt) => { r.update(dt); if (D.hp <= 0) q.t = 0; }, end: () => { r.dispose(); if (G.decoy === D) G.decoy = null; Snd.play('boom'); G.fx.ring(x, z, '#6de2ff', 4); G.fx.burst(x, 1, z, ['#1976c4', '#6de2ff', '#4fc7c0'], 26, 8); area(x, z, 3.8, 38, { h: 'nerin', mark: 1, knock: 6 }); } }); D.pop = () => { zone.t = 0; zone.end(); zone.end = null; }; },
    e(P) { act('bendTide', .96, .2); Snd.play('whirl'); const f = nearest(P, 11), x = f ? f.x : P.x + Math.sin(P.face) * 5, z = f ? f.z : P.z + Math.cos(P.face) * 5, g = grp(G.scene, x, .1, z), ms = []; for (let i = 0; i < 4; i++) { const m = put(g, geo('Ring', .72, 1, 34, 1, 0, 4.6), glow(i % 2 ? '#1976c4' : '#6de2ff', .52), 0, i * .05, 0, { r: [-Math.PI / 2, 0, i * 1.5], line: false, shadow: false }); m.scale.setScalar(4 - i * .95); ms.push(m); } spiral(x,z,4.5,1.35,WAVE,3.4,1.3,true); G.touchNodes(x, z, 3, 'nerin'); G.zone({ t: 3.4, every: .4, m: g, up: (q, dt) => { ms.forEach((m, i) => m.rotation.z += dt * (3 + i * 2)); g.scale.setScalar(clamp(Math.min(q.age * 5, q.t * 4), .01, 1)); for (const f of alive()) { const d = Math.hypot(f.x - x, f.z - z); if (d < 5.2) { f.slow = .3; if (d > .5 && !f.boss) { f.kx += (x - f.x) / d * 55 * dt; f.kz += (z - f.z) / d * 55 * dt; } } } }, tick: () => { area(x, z, 4.2, 9, { h: 'nerin', mark: 1 }); G.fx.burst(x, .4, z, ['#1976c4', '#6de2ff'], 4, 4); } }); },
    r(P) { act('ult', .7, 0); Snd.play('freeze'); Snd.play('ice'); G.freeze = 5; frost(P.x,P.z,.8); for(const f of alive()) frost(f.x,f.z,f.r+.55); G.fx.ring(P.x, P.z, '#6de2ff', 22, 1, .2, .06); G.fx.ring(P.x, P.z, '#1976c4', 18, 1.1, .25, .05); alive().forEach(f => f.stored = 0); UI.root.classList.add('frozen'); }
  },
  ozan: {
    a: strike,
    q(P) { act('mirror', .5, .3); P.mirror = 1.5; Snd.play('fire'); Snd.play('glass'); G.fx.burst(P.x, .6, P.z, HEAT, 12, 5, { g: -3 }); G.fx.ring(P.x, P.z, '#ff7b21', 2); G.touchNodes(P.x, P.z, 2, 'ozan'); },
    e(P) { act('flick', .3, .2); Snd.play('swing'); const f = nearest(P, 11), a = f ? ang(P, f) : P.face, d = f ? Math.max(2, dist(P, f)) : 6; const sun = new Shot({ x: P.x, z: P.z, y: 1.4, trail: 1, vx: Math.sin(a) * d / .82, vz: Math.cos(a) * d / .82, vy: 4.2, r: .42, col: '#ff7b21', h: 'ozan', d: 26, splash: 2.4, o: { burn: 1, stun: .5 }, onEnd: s => { Snd.play('boom'); G.shake = .35; spiral(s.x,s.z,2.2,2.3,HEAT,.55); G.fx.burst(s.x, .8, s.z, ['#ff7b21', '#ffce50', '#fff'], 20, 8); for (let i = 0; i < 8; i++) { const b = i / 8 * TAU; G.shots.push(dart(new Shot({ x: s.x, z: s.z, vx: Math.sin(b) * 14, vz: Math.cos(b) * 14, d: 13, r: .24, col: i % 2 ? '#ffce50' : '#ff7b21', life: .5, pierce: 1, h: 'ozan', o: { burn: 1 }, anim: q => { if (Math.random() < .5) G.fx.lick(q.x, .75, q.z, { vx: q.vx * .15, vz: q.vz * .15, vy: .8, lean: -.35, s: rnd(.3, .5), l: .26 }); } }), i % 2 ? [HEAT[1], HEAT[2]] : [HEAT[0], '#ffb03a'])); } } }); G.shots.push(sun); sun.m.material = glow('#ff7b21', .55); [['#ffb03a', .78], ['#fff2a1', .5]].forEach(([c, s]) => put(sun.m, sph(1, 12, 9), glow(c), 0, 0, 0, { s, line: false, shadow: false })); for (let i = 0; i < 5; i++) { const b = i / 5 * TAU; put(sun.m, strand([[Math.cos(b) * .5, Math.sin(b) * .5, 0], [Math.cos(b + .5) * .9, Math.sin(b + .5) * .9, -1], [Math.cos(b + 1) * .4, Math.sin(b + 1) * .4, -2.4]], .32, .02, 1, 12), glow(HEAT[i % 2], .85), 0, 0, 0, { line: false, shadow: false }); } },
    r(P) { act('ult', .6, 0); P.kiln = 8; spiral(P.x,P.z,4.2,3.4,HEAT,1.1); Snd.play('thunder'); G.fx.ring(P.x, P.z, '#ff7a3d', 5, .6); G.fx.burst(P.x, 1, P.z, ['#ff7a3d', '#ffd24a'], 30, 9); area(P.x, P.z, 4.6, 45, { h: 'ozan', burn: 1, knock: 9, ult: 1 }); }
  }
};
