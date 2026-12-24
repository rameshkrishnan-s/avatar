'use strict';

// Moves everyone shares, and the ones that play a hero's own keys.
(() => {
const { EASE, mix, track, show, heroes } = MOTION;
const plainCast = ANIM.cast, plainUlt = ANIM.ult, kick = ANIM.bendKick, spin = ANIM.bendVortex, blows = (side) => (t, p, r) => {
  const own = heroes[r.id];
  if (own.strike) return own.strike(t, p, r, side);
  show(track((t + 0.025) / HEROES[r.id].beat, own.strikes[side > 0 ? 0 : 1]), p, r);
  if (r.id === 'bram') r.prop('rock' + (side > 0 ? 'L' : 'R'));
};
Object.assign(ANIM, {
  idle(t, p, r) {
    const own = heroes[r.id] || heroes.folk, rest = own.rest;
    if (r.alert && own.ready) { const a = mix(own.ready, own.ready, 0); own.alert(a, t); show(a, p, r); return; }
    // Breathe, shift weight, look around, and every so often do something with their hands.
    const turn = 8.5, n = Math.floor(t / turn), u = t - n * turn, f = own.fidget;
    const a = mix(f && u > 5.6 && !r.talk ? track(u - 5.6, f) : rest, rest, 0), b = S(t * 1.9), sway = S(t * 0.74);
    a[1] += b * 0.007; a[6] += b * 0.022; a[0] += sway * 0.018; a[5] += sway * 0.014; a[8] -= sway * 0.02; a[13] += b * 0.012; a[19] += b * 0.012;
    a[10] += EASE.soft(clamp(S(t * 0.55) * 2 + 0.5, 0, 1)) * 0.34 - 0.17;
    if (r.talk) { const g = S(t * 3.1), q = S(t * 2.3 + 1); a[18] = 0.27 + q * 0.07; a[19] = 0.5 + g * 0.09; a[20] = 0.36 + q * 0.05; a[21] = 0.6; a[22] = -0.7; a[23] = -0.4; a[37] = 0.5 + g * 0.3; a[9] += S(t * 4.3) * 0.05; a[7] += q * 0.07; }
    show(a, p, r);
  },
  run(t, p, r) {
    const own = heroes[r.id] || heroes.folk;
    if (own.run) return own.run(t, p, r);
    const g = own.gait, k = r.pace, c = C(r.phase * TAU), s2 = C((r.phase - r.duty / 2) * TAU * 2);
    r.toff[1] = -0.1 - 0.02 * k - g.up * s2 * k;
    p.root[1] = -c * 0.16 * k;
    p.root[2] = (g.roll || 0.03) * S(r.phase * TAU) * k;
    p.torso[0] = g.lean * k + 0.05 * s2;
    p.torso[1] = c * g.twist * k;
    p.torso[2] = -p.root[2] * 1.4;
    for (const [i, n] of [[1, 'L'], [-1, 'R']]) {
      p['arm' + n][0] = i * c * g.swing * k + (g.back || 0.1) * k;
      p['arm' + n][2] = i * g.out;
      p['fore' + n][0] = g.fore - i * c * 0.4 * g.swing * k;
      r.wrist[n][0] = i * c * 0.3;
    }
    r.step = 1; r.want.L[0] = r.want.R[0] = g.wide || 0.1;
  },
  dash(t, p, r) {
    const u = clamp(t / 0.2, 0, 1), k = EASE.out(clamp(u * 2.4, 0, 1)), id = r.id;
    p.root[0] = 0.62 * k; r.toff[1] = 0.05 * k - 0.1; p.head[0] = -0.4 * k;
    p.legL[0] = -1.15 * k; p.shinL[0] = 1.2 * k; p.legR[0] = 0.6 * k; p.shinR[0] = 0.35;
    p.armL[0] = p.armR[0] = 1.05 * k; p.armL[2] = 0.5; p.armR[2] = -0.5; p.foreL[0] = p.foreR[0] = -0.25;
    if (id === 'bram') { p.torso[1] = 0.75 * k; p.armR[0] = -0.7; p.armR[2] = -0.35; p.foreR[0] = -1.9; p.head[1] = -0.6 * k; }
    if (id === 'nerin') { p.root[0] = 0.35 * k; p.armL[2] = 1.1; p.armR[2] = -0.7; p.torso[1] = -0.35 * k; }
    if (id === 'ozan') { p.root[0] = 0.78 * k; p.armL[0] = -0.7; p.foreL[0] = -1.8; p.torso[1] = -0.4 * k; }
  },
  hurt(t, p, r) {
    const base = heroes[r.id]?.ready || heroes.folk.rest, a = mix(base, base, 0), k = EASE.out(clamp(t / 0.06, 0, 1)) * (1 - 0.6 * clamp((t - 0.1) / 0.14, 0, 1));
    a[1] -= 0.05 * k; a[2] -= 0.17 * k; a[6] -= 0.5 * k; a[7] += 0.35 * k; a[9] += 0.35 * k; a[12] += 0.24 * k; a[18] += 0.22 * k; a[13] += 0.1 * k; a[30] -= 0.14 * k;
    show(a, p, r);
  },
  down(t, p, r) {
    // Knees go, then the rest of the body, with one small bounce.
    const a = EASE.out(clamp(t / 0.28, 0, 1)), b = EASE.in(clamp((t - 0.24) / 0.34, 0, 1)), j = t > 0.58 ? Math.exp(-(t - 0.58) * 9) * Math.abs(S((t - 0.58) * 13)) * 0.14 : 0;
    p.root[0] = -1.5 * b + j; r.toff[1] = -0.36 * a * (1 - b) - 0.5 * b + j * 0.5; r.toff[2] = -0.2 * b;
    p.legL[0] = -0.95 * a * (1 - b) - 0.35 * b; p.shinL[0] = 1.7 * a * (1 - b) + 0.7 * b; p.legR[0] = -0.5 * a * (1 - b); p.shinR[0] = 1.5 * a * (1 - b) + 0.1 * b;
    p.legL[2] = 0.15; p.legR[2] = -0.15; p.torso[0] = 0.4 * a * (1 - b); p.head[0] = 0.4 * a * (1 - b) - 0.1 * b;
    p.armL[2] = 0.25 + 0.9 * b; p.armR[2] = -0.25 - 0.7 * b; p.foreL[0] = p.foreR[0] = -0.4;
  },
  bendLeft: blows(1),
  bendRight: blows(-1),
  bendSurge(t, p, r) { show(track(t / HEROES[r.id].beat, heroes.nerin.moves.bendSurge), p, r); },
  // Nerin rolls her weight from heel to toe while the hands trace two slow circles, one chasing the other.
  bendTide(t, p, r) {
    const u = clamp(t / 0.96, 0, 1), k = Math.min(1, u * 6, (1 - u) * 5), a = u * TAU * 1.15 - 0.6, N = heroes.nerin.ready, q = mix(N, N, 0), w = S(a);
    q[0] = lerp(N[0], 0.13 * C(a * 0.8), k); q[1] = lerp(N[1], -0.2 + 0.07 * w, k); q[2] = lerp(N[2], 0.12 * w, k);
    q[6] = lerp(N[6], 0.2 * w, k); q[7] = lerp(N[7], -0.75 * C(a), k); q[8] = lerp(N[8], 0.12 * C(a), k);
    q[12] = lerp(N[12], 0.24 + 0.2 * C(a), k); q[13] = lerp(N[13], 0.62 + 0.36 * w, k); q[14] = lerp(N[14], 0.48 - 0.06 * w, k);
    q[18] = lerp(N[18], 0.24 - 0.2 * C(a - 0.7), k); q[19] = lerp(N[19], 0.6 - 0.36 * S(a - 0.7), k); q[20] = lerp(N[20], 0.46, k);
    q[24] = lerp(N[24], 0.2, k); q[25] = lerp(N[25], 0.24, k); q[29] = lerp(N[29], 0.22, k); q[34] = -C(a) * 0.7 * k; q[37] = C(a - 0.7) * 0.7 * k;
    show(q, p, r);
  },
  bendLift(t, p, r) { show(track(t, heroes.bram.moves.bendLift), p, r); },
  smash(t, p, r) { show(track(t, heroes.bram.moves.smash), p, r); },
  cast(t, p, r) { if (r.id === 'bram') show(track(t, heroes.bram.moves.cast), p, r); else plainCast(t, p, r); },
  flick(t, p, r) { show(track(t, heroes.ozan.moves.flick), p, r); },
  mirror(t, p, r) { show(track(t, heroes.ozan.moves.mirror), p, r); },
  // Gather low, then burst upward with everything open.
  ult(t, p, r) {
    if (!heroes[r.id]?.ready) return plainUlt(t, p, r);
    const load = clamp(t / 0.13, 0, 1) * (1 - clamp((t - 0.13) / 0.08, 0, 1)), k = EASE.out(clamp((t - 0.14) / 0.24, 0, 1)), h = S(t * 9) * 0.03, n = r.id === 'nerin';
    r.toff[1] = -0.26 * load + (0.42 + h) * k;
    p.torso[0] = 0.6 * load - 0.34 * k; p.head[0] = 0.2 * load - 0.35 * k;
    p.legL[0] = -0.75 * load - 0.75 * k; p.shinL[0] = 1.5 * load + 1.25 * k; p.legR[0] = -0.75 * load + 0.22 * k; p.shinR[0] = 1.5 * load + 0.3 * k;
    emHand(p, r, 1, lerp(0.1, n ? 0.62 : 0.5, k), lerp(0.35, n ? 0.98 : 1.1, k), lerp(0.34, 0.12, k), 1, 0.6, -0.5, -0.5);
    emHand(p, r, -1, lerp(0.1, n ? 0.52 : 0.5, k), lerp(0.35, n ? 1.16 : 1.1, k), lerp(0.34, 0.12, k), 1, 0.6, -0.5, -0.5);
    r.wrist.L[0] = r.wrist.R[0] = 0.5 * k;
  },
  bendKick(t, p, r) {
    if (heroes[r.id].kick) return heroes[r.id].kick(t, p, r);
    kick(t, p, r);
    const u = clamp(t / 0.52, 0, 1), k = S(Math.PI * u);
    p.torso[2] = 0.3 * k; p.armL[0] = -0.35 * k; p.armR[0] = 0.4 * k; p.foreL[0] = -0.5 * (1 - k); p.foreR[0] = -0.6 * (1 - k); p.shinL[0] = 0.55 + 0.5 * k; p.head[2] = -0.2 * k;
  },
  bendVortex(t, p, r) {
    spin(t, p, r);
    const u = clamp(t / 0.96, 0, 1), e = EASE.soft(u);
    p.root[1] = wrap(TAU * 2 * e); p.foreL[0] = p.foreR[0] = -0.5 * (1 - S(Math.PI * u)); p.head[0] = -0.2 * S(Math.PI * u);
    r.toff[1] = 0.96 * 4 * u * (1 - u) - 0.2 * Math.max(0, 1 - t / 0.1);
  },
});
})();
