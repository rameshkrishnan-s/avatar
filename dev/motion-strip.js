// Dev only. Draws a move as a strip of stills, side on:  await import('/dev/motion-strip.js').then(m => m.strip('suri', ['idle', 'run']))
export function strip(hero, moves, yaw = 0.9, cols = 10, far = 6.2) {
  document.querySelector('#sheet')?.remove();
  const step = (G._step ||= G.step.bind(G)); G.step = () => {}; G.title(); G.start(-1, hero); if (G.P.id !== hero) G.swap(hero); for (let i = 0; i < 30; i++) step(1 / 60);
  const P = G.P, cam = new THREE.PerspectiveCamera(33, G.rend.domElement.width / G.rend.domElement.height, 0.1, 200), rows = [];
  for (const m of moves) {
    const [name, dur, how] = m; G.key = {}; G.foes.forEach(f => f.g.removeFromParent()); G.foes = []; G.shots.forEach(s => s.m.removeFromParent()); G.shots = []; Object.assign(P, { x: 0, z: 0, face: 0, act: null, emote: null, combo: 0, comboT: 0, hot: 0, hurt: 0, dash: 0, kiln: 0, mirror: 0 }); P.cd = { a: 0, d: 0 }; P.cds[hero] = { q: 0, e: 0 }; P.en[hero] = 100;
    const r = G.rig(); r.root.rotation.y = 0; r.play('idle'); for (let i = 0; i < 50; i++) step(1 / 60); how?.(G, r); const cells = []; let at = 0; // seconds since the row began, printed on every cell
    for (let i = 0; i < cols; i++) { let left = Math.max(1, Math.round(dur * 60 / cols)); at += left / 60; while (left--) { m[3]?.(G, r); step(1 / 60); } const h = r.look.h; cam.position.set(P.x + Math.sin(yaw) * far, 1.3, P.z + Math.cos(yaw) * far); cam.lookAt(P.x, 0.95 * h, P.z); cam.updateProjectionMatrix(); const fog = G.scene.fog; G.rend.render(G.scene, cam); const c = document.createElement('canvas'); c.width = 256; c.height = 320; const s = G.rend.domElement, w = s.height * 0.8; const sx = (s.width - w) / 2; const g = c.getContext('2d'); g.drawImage(s, sx, 0, w, s.height, 0, 0, 256, 320); g.fillStyle = '#000a'; g.fillRect(200, 298, 56, 22); g.fillStyle = '#fff'; g.font = '600 15px sans-serif'; g.textAlign = 'center'; g.fillText(at.toFixed(2) + 's', 228, 314); cells.push(c); }
    rows.push([name, cells]);
  }
  G.key = {}; G.title(); const d = document.createElement('div'); d.id = 'sheet'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;overflow:auto';
  for (const [n, cells] of rows) { const q = document.createElement('div'); q.style.cssText = 'display:flex;gap:1px;position:relative;margin-bottom:2px'; cells.forEach(c => { c.style.cssText = 'width:calc(100%/' + cells.length + ');min-width:0;height:auto'; q.append(c); }); const b = document.createElement('b'); b.textContent = n; b.style.cssText = 'position:absolute;left:2px;top:1px;color:#fff;background:#000a;padding:0 5px;font:600 13px sans-serif'; q.append(b); d.append(q); }
  document.body.append(d); return rows.length;
}
const hold = (k) => (G) => { G.key[k] = true; };
export const BASE = [['idle', 5], ['fidget', 2.4, (G, r) => { r.t = 5.6; }], ['run', 0.6, (G) => { G.key.s = true; }, hold('s')], ['stop', 0.5, (G) => { }]];
export const FIGHT = [['strikes', 1.2, null, hold('j')], ['q', 0.8, (G) => G.press('q')], ['e', 1, (G) => G.press('e')], ['r', 1, (G) => G.press('r')]];
export const MORE = [['dash', 0.5, (G) => G.press('d')], ['hurt', 0.4, (G) => { G.P.hurt = 0.22; }], ['turn', 0.6, (G) => { G.P.face = 2.4; }], ['run and strike', 0.9, (G) => { G.key.s = true; }, (G) => { G.key.s = G.key.j = true; }]];
// Numbers instead of pictures: slip of planted feet, jumps between frames, and anything that is not finite.
export function measure(hero) {
  const step = (G._step ||= G.step.bind(G)); G.step = () => {}; const out = {}, v = new THREE.Vector3(), a = new THREE.Vector3();
  const go = (name, secs, before, each) => {
    G.title(); G.start(-1, hero); if (G.P.id !== hero) G.swap(hero); Object.assign(G.P, { x: 0, z: 0 }); G.P.en[hero] = 100; for (let i = 0; i < 40; i++) step(1 / 60); before?.();
    const r = G.rig(), last = {}, was = {}; let slip = 0, n = 0, jump = 0, where = '', bad = 0, low = 9;
    for (let i = 0; i < secs * 60; i++) { each?.(i); step(1 / 60); r.root.updateWorldMatrix(true, true);
      for (const s of ['L', 'R']) { r.j['foot' + s].getWorldPosition(v); const down = v.y < 0.115 * r.look.h && r.j['foot' + s].userData; low = Math.min(low, v.y / r.look.h); if (down && last[s]) { slip += Math.hypot(v.x - last[s].x, v.z - last[s].z); n++; } last[s] = down ? v.clone() : null; }
      for (const k of JOINTS) { const e = r.j[k].quaternion; if (![e.x, e.y, e.z, e.w].every(Number.isFinite)) bad++; if (was[k]) { const d = was[k].angleTo(e); if (d > jump && !(k === 'root')) { jump = d; where = k + '@' + (i / 60).toFixed(2) + ' ' + r.anim; } } was[k] = e.clone(); } }
    out[name] = { slipCmPerFrame: n ? +(slip / n * 100).toFixed(1) : null, maxJumpDeg: Math.round(jump * 57.3), where, bad, lowestAnkle: +low.toFixed(2) }; G.key = {};
  };
  go('idle 20s', 20); go('run straight', 1.6, null, () => { G.key = { d: true }; }); go('run', 3, () => {}, (i) => { G.key = i % 90 < 45 ? { s: true } : { w: true }; }); go('strikes', 4, null, () => { G.key.j = true; }); go('run+strikes', 3, null, (i) => { G.key = { j: true, [i % 80 < 40 ? 's' : 'w']: true }; });
  for (const k of 'qer') go(k, 2.5, () => G.press(k)); go('dash', 1.2, () => G.press('d')); go('hurt', 1, () => { G.P.hurt = 0.22; }); go('down', 1.5, () => { G.P.down = true; }, () => {}); G.P.down = false; go('turn', 1.2, () => { G.P.face += 2.6; });
  G.title(); G.step = step; return out;
}
export const EMOTE = Object.keys(EMOTES).map((k) => [k, EMOTES[k].dur, (G) => { G.P.hot = 0; G.emote(k); }]);
const wait = (n, k) => (G) => { if (k) G.key[k] = true; else G.P.hot = G.time + 99; for (let i = 0; i < n; i++) G._step(1 / 60); };
// Hold attack until this strike begins, then let go: the row runs from its wind-up to the recovery.
const upto = (name) => (G, r) => { G.key.j = true; for (let i = 0; i < 200 && r.anim !== name; i++) G._step(1 / 60); G.key.j = false; };
export const CLOSE = [['strike 1', 0.64, upto('bendRight')], ['strike 2', 0.64, upto('bendLeft')], ['strike 3', 0.96, upto('bendKick')], ['alert', 1.2, wait(40)]];
// How a move reads as numbers: steps a second, bounce, hand speed and roughness (how sharply the hand changes its speed).
export function feel(hero) {
  const step = (G._step ||= G.step.bind(G)); G.step = () => {}; const out = {}, v = new THREE.Vector3(), FPS = 120;
  const go = (name, secs, before, each) => {
    G.title(); G.start(-1, hero); if (G.P.id !== hero) G.swap(hero); Object.assign(G.P, { x: 0, z: 0 }); G.key = {}; for (let i = 0; i < 80; i++) step(1 / FPS); before?.();
    const r = G.rig(), hand = [], hips = [], anims = []; let downs = 0, was = false, x0 = G.P.x, z0 = G.P.z;
    for (let i = 0; i < secs * FPS; i++) {
      each?.(i); G.slow = 0; step(1 / FPS); r.root.updateWorldMatrix(true, true); r.handR.getWorldPosition(v); r.root.worldToLocal(v); hand.push(v.clone()); hips.push(r.j.root.position.y); anims.push(r.anim + '@' + r.t.toFixed(2));
      r.j.footL.getWorldPosition(v); const down = v.y < 0.125 * r.look.h; if (down && !was) downs++; was = down;
    }
    const vel = hand.slice(1).map((p, i) => p.clone().sub(hand[i]).multiplyScalar(FPS)), acc = vel.slice(1).map((p, i) => p.clone().sub(vel[i]).multiplyScalar(FPS)), jerk = acc.slice(1).map((p, i) => p.clone().sub(acc[i]).length() * FPS);
    const worst = jerk.map((j, i) => [Math.round(j), i]).sort((a, b) => b[0] - a[0]).slice(0, 60).map(q => q[1]), marks = [...new Set(worst.map(i => anims[i + 2]))];
    const peak = Math.max(...vel.map(p => p.length())), rms = Math.sqrt(jerk.reduce((a, b) => a + b * b, 0) / jerk.length);
    out[name] = { stepsPerSecond: +(downs * 2 / secs).toFixed(1), hipTravelCm: Math.round((Math.max(...hips) - Math.min(...hips)) * 100), handPeak: +peak.toFixed(1), roughness: Math.round(rms / peak), worstAt: marks.slice(0, 12).join(' '), moved: +Math.hypot(G.P.x - x0, G.P.z - z0).toFixed(2) }; G.key = {};
  };
  // A wide circle, so the edge of the yard never gets in the way.
  let n = 0; const round = () => { n++; G.stick = [Math.cos(n / FPS * 2.1), Math.sin(n / FPS * 2.1)]; };
  go('run', 3, () => { G.P.z = -3; for (let i = 0; i < 80; i++) { round(); step(1 / FPS); } }, round); G.stick = [0, 0];
  go('combo', 1.6, null, () => { G.key.j = true; });
  G.title(); G.step = step; return out;
}
