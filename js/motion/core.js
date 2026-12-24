'use strict';

// Shared tools for character motion. Every hero registers their own stance, run and strikes in this folder,
// moves.js plays them, and body.js solves arms, legs and planted feet.
const MOTION = (() => {
// A pose is 40 numbers, so any two can be mixed.
const SLOT = { hip: 0, root: 3, torso: 6, head: 9, hL: 12, hR: 18, L: 24, R: 29, wL: 34, wR: 37 }, SLOTS = 40;
const ELBOW = [0.55, -0.7, -0.5];
function pose(o, base) {
  const a = base ? Float32Array.from(base) : new Float32Array(SLOTS);
  if (!base) { a.set(ELBOW, 15); a.set(ELBOW, 21); }
  for (const k in o) a.set(o[k], SLOT[k]);
  return a;
}
// Swap left and right. Hands and feet store their distance outward, so they only trade places.
function flip(a) {
  const b = Float32Array.from(a);
  b[0] = -a[0];
  for (const i of [3, 6, 9]) { b[i + 1] = -a[i + 1]; b[i + 2] = -a[i + 2]; }
  for (let i = 0; i < 6; i++) { b[12 + i] = a[18 + i]; b[18 + i] = a[12 + i]; }
  for (let i = 0; i < 5; i++) { b[24 + i] = a[29 + i]; b[29 + i] = a[24 + i]; }
  for (let i = 0; i < 3; i++) { const s = i ? -1 : 1; b[34 + i] = s * a[37 + i]; b[37 + i] = s * a[34 + i]; }
  return b;
}
const EASE = {
  soft: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 3,
};
const mixed = new Float32Array(SLOTS);
const mix = (a, b, k, out = mixed) => { for (let i = 0; i < SLOTS; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out; };
// Keys are [time, pose, ease into it].
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, B, e] = keys[i], [a, A] = keys[i - 1];
    if (t < b) return mix(A, B, EASE[e || 'soft']((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
// Send a pose to the rig.
function show(a, p, r) {
  for (let i = 0; i < 3; i++) { r.toff[i] = a[i]; p.root[i] = a[3 + i]; p.torso[i] = a[6 + i]; p.head[i] = a[9 + i]; r.wrist.L[i] = a[34 + i]; r.wrist.R[i] = a[37 + i]; }
  emHand(p, r, 1, a[12], a[13], a[14], 1, a[15], a[16], a[17]);
  emHand(p, r, -1, a[18], a[19], a[20], 1, a[21], a[22], a[23]);
  r.step = 1;
  for (let i = 0; i < 5; i++) { r.want.L[i] = a[24 + i]; r.want.R[i] = a[29 + i]; }
}
// Like track, but the speed carries through every key instead of stopping at it.
// Keys are [time, pose]. The first and last key are at rest.
const glided = new Float32Array(SLOTS);
function glide(t, keys, out = glided) {
  const n = keys.length - 1;
  if (t <= keys[0][0]) { out.set(keys[0][1]); return out; }
  if (t >= keys[n][0]) { out.set(keys[n][1]); return out; }
  let i = 1; while (t > keys[i][0]) i++;
  const [a, A] = keys[i - 1], [b, B] = keys[i], h = b - a, u = (t - a) / h, P = keys[i - 2], N = keys[i + 1];
  const h00 = (1 + 2 * u) * (1 - u) * (1 - u), h10 = u * (1 - u) * (1 - u), h01 = u * u * (3 - 2 * u), h11 = u * u * (u - 1);
  for (let j = 0; j < SLOTS; j++) {
    const v = (B[j] - A[j]) / h, m0 = P ? slope((A[j] - P[1][j]) / (a - P[0]), v) : 0, m1 = N ? slope(v, (N[1][j] - B[j]) / (N[0] - b)) : 0;
    out[j] = h00 * A[j] + h10 * h * m0 + h01 * B[j] + h11 * h * m1;
  }
  return out;
}
// No overshoot between keys: turn around gently where the direction changes.
const slope = (p, q) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q));
// The same curve for single numbers: curve(t, [[0, 0], [0.5, 1], ...]).
function curve(t, keys) {
  const n = keys.length - 1;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n][0]) return keys[n][1];
  let i = 1; while (t > keys[i][0]) i++;
  const [a, A] = keys[i - 1], [b, B] = keys[i], h = b - a, u = (t - a) / h, v = (B - A) / h, P = keys[i - 2], N = keys[i + 1];
  const m0 = P ? slope((A - P[1]) / (a - P[0]), v) : 0, m1 = N ? slope(v, (N[1] - B) / (N[0] - b)) : 0;
  return A + (B - A) * u * u * (3 - 2 * u) + h * u * (1 - u) * ((1 - u) * m0 - u * m1);
}
// Two strikes from two sets of keys: [wind up, hit, follow through], both written for the right hand.
function strikes(ready, right, left) {
  return [[left, flip], [right, (a) => a]].map(([keys, side]) => {
    const [w, h, f] = keys.map((o) => pose(o, ready));
    return [[0, ready], [0.2, side(w), 'out'], [0.46, side(h), 'in'], [0.66, side(f), 'out'], [1, ready]];
  });
}
const heroes = {};
return { SLOT, SLOTS, EASE, pose, flip, mix, track, glide, curve, show, strikes, heroes, hero(id, def) { heroes[id] = def; } };
})();
