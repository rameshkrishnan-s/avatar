// Suri, after the title art: wrapped golden jacket with purple edges, a wide red sash tied at the hip, full trousers, two great curly puffs.
import { S, C, abs, min, max, hypot, sqrt, PI, floor, atan2, clamp, lerp, sm, bell, smin, smax, rng, boxed, grow, ell, cone, ring, curve, strand, union, mirror, place, lofted, only } from './lib.mjs';
import { figure, head, HEAD } from './figure.mjs';

import hair from './suri-hair.mjs';

export const mats = [
  ['skin', '#ca805a'], ['cloth', '#ec9c28'], ['cloth', '#6b4363'], ['cloth', '#c05560'], ['cloth', '#7b4f6d'], ['leather', '#8a4a28'], ['leather', '#3f2418'], ['metal', '#f0b638'], ['hair', '#6b4b7a'], ['cloth', '#d2b98b'], ['skin', '#a8643c'], ['teeth', '#efe6da'], ['hair', '#1d1016'], ['leather', '#5e3320'], ['cloth', '#f3a532'], ['cloth', '#875a78'],
];
const [SKIN, YEL, PUR, RED, TRO, BOOT, DARK, GOLD, HAIR, SOLE, , TEETH, LASH, CAP, SUN, SHEEN] = mats.map((_, i) => i);

// ---- drawn cloth. u is metres around a body or limb (0 in front), v is height.
// One fold: a long wedge. A broad plane climbs gently to a crest, then drops away sharply. It starts strong at a and runs out to nothing at b.
// w is its width (negative puts the steep side on the other side), h its height, from/to its strength at the two ends.
const fold = (a, b, w, h, o = {}) => {
  const X = b[0] - a[0], Y = b[1] - a[1], l2 = X * X + Y * Y, l = sqrt(l2), nx = -Y / l * Math.sign(w), ny = X / l * Math.sign(w), W = abs(w), bow = o.bow || 0, fall = o.fall || 2.3, z1 = 1.8 / fall, from = o.from ?? 1, to = o.to ?? 0, R = W * 1.5 + abs(bow);
  const x0 = min(a[0], b[0]) - R, x1 = max(a[0], b[0]) + R, y0 = min(a[1], b[1]) - R, y1 = max(a[1], b[1]) + R;
  return (u, v) => {
    if (u < x0 || u > x1 || v < y0 || v > y1) return 0; const px = u - a[0], py = v - a[1], t = (px * X + py * Y) / l2; if (t < -0.15 || t > 1.05) return 0;
    const q = clamp(t), g = lerp(from, to, q) + 0.4 * S(PI * q), k = W * (0.3 + 0.7 * min(1, g)), s = (px * nx + py * ny + bow * 4 * q * (1 - q)) / k; if (s < -1 || s > z1) return 0;
    return h * 1.2 * g * sm(-0.15, 0.12, t) * (to ? sm(1.05, 0.9, t) : 1) * smax(smin((1 + s) ** 1.25, 1 - s * fall, 0.34), -0.18 * sm(z1, z1 * 0.5, s), 0.3) * sm(z1, z1 * 0.7, s) * sm(-1, -0.85, s);
  };
};
const around = (L, R) => { const full = 2 * PI * R; return (a, v) => { const u = a * R; let d = 0; for (const f of L) d += f(u, v) + (u > full * 0.2 ? f(u - full, v) : u < -full * 0.2 ? f(u + full, v) : 0); return d; }; };
// ---- painted folds. Shadow shapes drawn on the cloth in the same u, v: full at a, curving out to a point at b. w is the widest half width,
// bow how far it bends, neck how narrow it starts (1 is full width at once, 0 a point at both ends). The result is a distance, negative inside.
const stroke = (a, b, w, bow = 0, neck = 1) => {
  const X = b[0] - a[0], Y = b[1] - a[1], l = hypot(X, Y), c = [(a[0] + b[0]) / 2 - Y / l * bow * 2, (a[1] + b[1]) / 2 + X / l * bow * 2], n = 9, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = 1 - t; return [0, 1].map((k) => q * q * a[k] + 2 * q * t * c[k] + t * t * b[k]); });
  const x0 = min(a[0], b[0], c[0]) - w, x1 = max(a[0], b[0], c[0]) + w, y0 = min(a[1], b[1], c[1]) - w, y1 = max(a[1], b[1], c[1]) + w, half = (t) => w * lerp(neck, 1, sm(0, 0.3, t)) * (1 - t) ** 0.8;
  const f = (u, v) => { const o = max(x0 - u, u - x1, y0 - v, v - y1); if (o > 0.012) return o; let d = 1; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy)); d = min(d, hypot(u - p[0] - dx * t, v - p[1] - dy * t) - half((i + t) / n)); } return d; }; f.of = [a, b, w, bow]; return f;
};
// The lit plane beside each broad shadow: a thinner stroke along its upper side.
const litBy = (L, least = 0.0105, side = 1) => L.filter((f) => f.of[2] >= least).map((f) => { const [a, b, w, bow] = f.of, X = b[0] - a[0], Y = b[1] - a[1], l = hypot(X, Y), k = (X / l < 0 ? -1 : 1) * side, n = [-Y / l * k, X / l * k], m = [lerp(a[0], b[0], 0.16), lerp(a[1], b[1], 0.16)]; return stroke([m[0] + n[0] * w * 2.1, m[1] + n[1] * w * 2.1], [b[0] + n[0] * w * 0.7, b[1] + n[1] * w * 0.7], w * 0.95, bow, 0.1); });
const drawnOn = (L, R) => { const full = 2 * PI * R; return (a, v) => { const u = a * R; let d = 0.05; for (const f of L) d = min(d, f(u, v), u > 0 ? f(u - full, v) : f(u + full, v)); return d; }; };
// True distance to an uneven surface, so thin cloth keeps one thickness.
const even = (f, b) => boxed((x, y, z) => { const d = f(x, y, z); if (abs(d) > 0.04) return d * 0.6; const e = 0.0015, l = hypot(f(x + e, y, z) - d, f(x, y + e, z) - d, f(x, y, z + e) - d) / e; return d / max(l, 0.6); }, b || f.box);
// Cloth on a body: a smooth form pushed out by its folds.
const folded = (form, disp, b, k = 0.8) => boxed((x, y, z) => { const d = form(x, y, z); return abs(d) > 0.05 ? d * k : (d - disp(x, y, z)) * k; }, b || form.box);
const box3 = (P) => [0, 1, 2].map((k) => min(...P.map((p) => p[k]))).concat([0, 1, 2].map((k) => max(...P.map((p) => p[k]))));
// A flat strip of cloth along a curve. side(t) is the way its width runs, wide(t) half its width, roof how far its crest stands up,
// crest(t) where that crest runs across the width (-1 to 1), rag(u) how much is torn off the end at u.
const ribbon = (pts, n, wide, side, o = {}) => {
  const P = curve(pts, n), R0 = o.round ?? 0.0038, roof = o.roof ?? 0.2, crest = o.crest || (() => -0.18), TG = P.map((p, i) => { const a = P[max(i - 1, 0)], b = P[min(i + 1, n)], d = b.map((v, k) => v - a[k]), l = hypot(...d); return d.map((v) => v / l); });
  const sd = P.map((p, i) => { const s = side(i / n), T = TG[i], k = s[0] * T[0] + s[1] * T[1] + s[2] * T[2], q = s.map((v, j) => v - T[j] * k), m = hypot(...q); return q.map((v) => v / m); }), W = P.map((_, i) => wide(i / n)), big = max(...W);
  const at = [0]; for (let i = 0; i < n; i++) at.push(at[i] + hypot(...P[i + 1].map((v, k) => v - P[i][k])));
  const f = boxed((x, y, z, ask) => {
    let bd = 1e9, bi = 0, bt = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z)), d = (x - a[0] - X * t) ** 2 + (y - a[1] - Y * t) ** 2 + (z - a[2] - Z * t) ** 2; if (d < bd) { bd = d; bi = i; bt = t; } }
    if (!ask && bd > (big * 2.2) ** 2) return sqrt(bd) - big;
    const a = P[bi], b = P[bi + 1], T = TG[bi].map((v, k) => lerp(v, TG[bi + 1][k], bt)), l = hypot(...T), s = sd[bi].map((v, k) => lerp(v, sd[bi + 1][k], bt)), m = hypot(...s), q = [x - lerp(a[0], b[0], bt), y - lerp(a[1], b[1], bt), z - lerp(a[2], b[2], bt)];
    const U = (q[0] * s[0] + q[1] * s[1] + q[2] * s[2]) / m, N = (q[0] * (T[1] * s[2] - T[2] * s[1]) + q[1] * (T[2] * s[0] - T[0] * s[2]) + q[2] * (T[0] * s[1] - T[1] * s[0])) / l / m, A = (q[0] * T[0] + q[1] * T[1] + q[2] * T[2]) / l, u = bi + bt, w = lerp(W[bi], W[bi + 1], bt); if (ask) return [U, lerp(at[bi], at[bi + 1], bt), N];
    const E = u <= 0 ? max(0, -A) : max(0, lerp(at[bi], at[bi + 1], bt) + (u >= n ? A : 0) - at[n] + (o.rag ? o.rag(U / w) : 0));
    const dn = abs(N - roof * (w * 0.5 - sqrt((U - w * crest(u / n)) ** 2 + 0.00004))) - (o.thin ?? 0.0012), du = abs(U) - w + R0; return min(max(dn, du * 0.93), 0) * 0.9 + hypot(max(dn, 0), max(du, 0), E) * 0.85 - R0;
  }, grow(box3(P), big * 1.15)); f.along = (x, y, z) => f(x, y, z, 1); return f;
};
// Finds x on a line drawn on the front for a given height.
const across = (pts) => { const P = curve(pts, 24); return (y) => { if (y >= P[0][1]) return P[0][0]; for (let i = 0; i < 24; i++) if (y >= P[i + 1][1]) return lerp(P[i][0], P[i + 1][0], (P[i][1] - y) / (P[i][1] - P[i + 1][1])); return P[24][0]; }; };
const turn = (a) => (a < -PI ? a + 2 * PI : a > PI ? a - 2 * PI : a);

export default function () {
  const F = figure({
    sx: 0.15, hx: 0.09, arm: 0.92, leg: 0.92, hand: 1.0, pose: { curl: 0.12, slim: 0.9, long: 1.24, taper: 0.15, join: 0.008, web: 1, knuckle: 1.02, even: [1.1, 1.04, 0.92, 0.66], wrist: 0.88, up: 0.05,
      fingers: [[0.0295, 0.073, 0.0098, 0.19], [0.0105, 0.087, 0.0102, 0.045], [-0.009, 0.079, 0.0097, -0.1], [-0.0275, 0.058, 0.0084, -0.27]], thumb: [[-0.002, -0.014, 0.018, 0.0155], [-0.0125, -0.043, 0.0455, 0.0145], [-0.0175, -0.073, 0.0625, 0.0102], [-0.0185, -0.09, 0.0685, 0.0108], [-0.0185, -0.106, 0.0725, 0.0072]], pads: [[[-0.0095, -0.042, 0.027], [0.0145, 0.03, 0.0165], 0.5], [[-0.008, -0.052, -0.02], [0.013, 0.034, 0.015]]] },
    rows: [[0.8, 0.085, 0.078, -0.012], [0.87, 0.142, 0.1, -0.014], [0.93, 0.15, 0.106, -0.018], [1.0, 0.136, 0.095, -0.012], [1.08, 0.108, 0.08, -0.003], [1.145, 0.093, 0.073, 0.001], [1.21, 0.099, 0.076, 0.003], [1.29, 0.113, 0.083, 0.004], [1.38, 0.123, 0.087, 0.001], [1.45, 0.121, 0.079, -0.006], [1.505, 0.099, 0.066, -0.013], [1.545, 0.061, 0.054, -0.019], [1.58, 0.043, 0.045, -0.021], [1.62, 0.035, 0.037, -0.0195], [1.7, 0.033, 0.035, -0.016]],
    yoke: [[0.035, 1.553, -0.018], [0.138, 1.526, -0.006], 0.022, 0.034],
    extra: [mirror(cone([0.012, 1.513, 0.038], [0.088, 1.534, 0.013], 0.0085, 0.007))], belt: 1.1, hem: 0.78, sway: 0.7, ease: [-0.055, 0.125], bend: [0.08, -0.14], fork: [-0.022, 0.046], reach: 0.17, near: 0.09, bell: [0.215, 0.145],
  });
  const T = F.torso, parts = [], body = (name, mat, f, h, weigh, o = {}) => parts.push({ name, mat, f, h, weigh: typeof weigh === 'function' ? weigh : F.weigh(weigh || ''), ...o });

  // ---- skin that shows: neck and collarbones, arms, hands
  const collar = [stroke([0.011, 1.508], [0.066, 1.523], 0.0026, -0.004, 0.5), stroke([0.013, 1.522], [0.02, 1.556], 0.0022, 0.002, 0.3)], bones = (x, y) => min(...collar.map((f) => f(x, y)));
  body('chest', SKIN, only(T, (x, y) => 1.4 - y, 0.004, [-0.2, 1.4, -0.14, 0.2, 1.71, 0.16]), 0.0046, '', { clear: 0.4, tone: 0.2, paint: (x, y, z) => (z < 0 ? 0.05 : bones(abs(x), y)) });
  // one clean taper from shoulder to wrist, with a soft swell below the elbow
  const arm = lofted([[-0.64, 0.0205, 0.025], [-0.56, 0.0255, 0.0285], [-0.47, 0.0345, 0.0355, 0.001], [-0.4, 0.0385, 0.039, 0.002], [-0.33, 0.0375, 0.0385], [-0.26, 0.0395, 0.0415, 0.001], [-0.17, 0.0435, 0.0455, 0.002], [-0.08, 0.046, 0.048]], { slope: 0.95 });
  body('arms', SKIN, F.arms(only(arm, (x, y) => -0.595 - y)), 0.0044, 'arm', { err: 0.0003 });
  const grip = F.weigh('hand'), wrist = (x, y, z) => { const w = grip(x, y, z), k = x > 0 ? 4 : 8, all = w[k] + w[k + 1] + w[k + 2], [, l, d] = F.armLocal(x, y, z), h = sm(0.57, 0.71, -l), f = sm(0.685, 0.765, -l) * sm(0.056, 0.032, d); w[k] = all * (1 - h); w[k + 1] = all * h * (1 - f); w[k + 2] = all * h * f; return w; };
  // two lines across the palm and one round the thumb
  const lines = [stroke([0.034, -0.062], [-0.016, -0.074], 0.0016, 0.005, 0.2), stroke([0.03, -0.052], [-0.028, -0.05], 0.0016, -0.006, 0.3), stroke([0.026, -0.05], [0.004, -0.014], 0.0017, -0.007, 0.3)];
  const palm = (x, y, z) => { const l = F.armLocal(x, y, z), v = l[1] + 0.63; let d = 0.05 + max(0, l[0]) * 9; if (l[0] < 0) for (const f of lines) d = min(d, f(l[2], v)); return d; };
  body('hands', SKIN, F.arms(place(F.hand_, [0, -0.63, 0], 0)), 0.0032, wrist, { clear: 0.6, tone: 0.2, line: 0.0006, paint: palm });

  // ---- jacket. One surface from the collar to the waist. The short sleeves puff out round the shoulder and are gathered into a cuff.
  // Wide sleeves hang open like bells, longer below than above.
  const hemAt = (x, z) => -0.222 + 0.12 * x + 0.05 * z + 0.004 * S(z * 55 + x * 30), sleeveForm = lofted([[-0.32, 0.104, 0.11, 0.002, 2, -0.034], [-0.25, 0.0985, 0.104, 0.002, 2, -0.03], [-0.2, 0.093, 0.099, 0.001, 2, -0.025], [-0.15, 0.086, 0.094, 0, 2, -0.018], [-0.1, 0.078, 0.087, 0, 2, -0.01], [-0.05, 0.07, 0.079, 0, 2, -0.002], [0.0, 0.058, 0.066, 0, 2, -0.004], [0.04, 0.03, 0.04, 0, 2, -0.014]]);
  const sleeveFolds = around([
    // soft hanging folds that open towards the hem
    fold([-0.09, -0.29], [-0.03, -0.07], 0.07, 0.013, { from: 0.9, fall: 1.6 }), fold([0.1, -0.29], [0.04, -0.08], -0.065, 0.012, { from: 0.9, fall: 1.6 }), fold([0.25, -0.29], [0.2, -0.1], 0.07, 0.012, { from: 0.9, fall: 1.6 }), fold([-0.24, -0.29], [-0.2, -0.11], -0.07, 0.012, { from: 0.9, fall: 1.6 }),
  ], 0.09);
  const sleeve = folded(sleeveForm, (x, y, z) => sleeveFolds(atan2(x, z), y)), arm1 = F.arms(sleeve);
  // the cloth is pulled up and spills a little over the sash, most on her left, away from the knot
  const spill = (a, y) => bell(y, 1.222, 0.034) * (0.0075 * C(a - 0.75) + 0.0035 * S(a * 5 + 0.6));
  const form = union([lofted([[1.0, 0.118, 0.096, -0.008], [1.1, 0.093, 0.079, 0], [1.155, 0.093, 0.08, 0.002], [1.178, 0.102, 0.089, 0.004], [1.196, 0.119, 0.105, 0.006], [1.216, 0.1275, 0.112, 0.008], [1.245, 0.1285, 0.111, 0.009], [1.3, 0.1275, 0.104, 0.008], [1.36, 0.132, 0.102, 0.005], [1.41, 0.134, 0.099, 0.002], [1.46, 0.13, 0.092, -0.006], [1.51, 0.106, 0.078, -0.0135], [1.548, 0.071, 0.065, -0.0185], [1.58, 0.0555, 0.057, -0.021], [1.612, 0.053, 0.055, -0.0225], [1.66, 0.053, 0.055, -0.0225]], { disp: spill }), mirror(cone([0.04, 1.553, -0.018], [0.13, 1.523, -0.006], 0.033, 0.046)), mirror(ell([0.05, 1.358, 0.054], [0.066, 0.066, 0.069], -0.12, 0.3))], 0.04);
  // the neckline crosses just under the collarbones, climbs the neck and runs level round the back. Her left side lies on top.
  const over = across([[0.0605, 1.62], [0.0585, 1.572], [0.048, 1.522], [0.022, 1.47], [-0.022, 1.39], [-0.062, 1.29], [-0.088, 1.215], [-0.098, 1.1]]), under = across([[-0.0605, 1.62], [-0.0585, 1.572], [-0.048, 1.522], [-0.022, 1.47], [0.03, 1.38], [0.05, 1.34]]), NAPE = 1.6, wrapd = (z) => sm(0.012, -0.03, z);
  const open = (x, y, z) => lerp(min(over(y) - x, x - under(y)) * 0.9, y - NAPE, wrapd(z)), OUT = [-0.19, 1.1, -0.1, 0.19, 1.62, 0.17], LAP = 0.043;
  const drapes = around([
    // gathers rising out of the sash
    fold([-0.015, 1.19], [0.07, 1.33], 0.05, 0.012, { bow: 0.008 }), fold([0.075, 1.19], [0.14, 1.3], 0.045, 0.011), fold([-0.12, 1.19], [-0.15, 1.31], 0.045, 0.011),
    // out of the armpits
    fold([0.17, 1.43], [0.08, 1.345], 0.05, 0.009), fold([-0.17, 1.43], [-0.11, 1.35], -0.045, 0.009),
    // back: two from the shoulders, three up from the sash
    fold([0.23, 1.45], [0.335, 1.31], -0.08, 0.008), fold([-0.23, 1.45], [-0.335, 1.31], 0.08, 0.008), fold([0.25, 1.19], [0.31, 1.33], 0.055, 0.012), fold([-0.25, 1.19], [-0.31, 1.31], -0.055, 0.012), fold([0.36, 1.19], [0.35, 1.29], 0.05, 0.01),
  ], 0.12);
  const calm = (x, y, z) => { if (z < 0) return sm(1.17, 1.2, y); const m = LAP / 2; return sm(1.17, 1.2, y) * min(sm(m + 0.004, m + 0.03, abs(x - over(y) - m)), y > 1.4 ? sm(m + 0.004, m + 0.03, abs(x - under(y) + m)) : 1); };
  const trunk = folded(form, (x, y, z) => drapes(atan2(x, z), y) * calm(x, y, z), [-0.2, 1.0, -0.16, 0.2, 1.64, 0.17]);
  const J = boxed((x, y, z) => smin(trunk(x, y, z), arm1(x, y, z), 0.055), [-0.5, 1.05, -0.19, 0.5, 1.64, 0.19]);
  const jacket = boxed((x, y, z) => { let d = smax(J(x, y, z), 1.1 - y, 0.004); if (y > 1.4 && abs(x) < 0.12) d = smax(d, open(x, y, z), 0.003); if (abs(x) > 0.18) { const l = F.armLocal(x, y, z); if (l[1] < -0.05) { d = smax(d, hemAt(l[0], l[2]) - l[1], 0.003); d = smax(d, -smax(arm1(x, y, z) / 0.8 + 0.0095, l[1] + 0.105, 0.02), 0.003); } } return d; }, J.box);
  // where the cloth pulls: out of the sash, out of the armpits, off the shoulder blades
  const frontL = [
    // out of the sash, leaning away from the knot
    stroke([-0.004, 1.198], [0.118, 1.312], 0.014, 0.016), stroke([0.08, 1.198], [0.158, 1.252], 0.01, 0.009), stroke([-0.112, 1.198], [-0.146, 1.322], 0.012, 0.01), stroke([-0.158, 1.202], [-0.18, 1.25], 0.007, 0.003),
    // across the chest and under the bust
    stroke([-0.05, 1.468], [-0.128, 1.448], 0.008, 0.006, 0.4), stroke([0.082, 1.482], [0.158, 1.462], 0.008, -0.006, 0.3), stroke([-0.014, 1.352], [-0.092, 1.322], 0.011, -0.01, 0.4), stroke([0.03, 1.345], [0.115, 1.306], 0.012, 0.012, 0.3),
    // from the armpits
    stroke([0.182, 1.425], [0.092, 1.358], 0.012, -0.012), stroke([0.188, 1.39], [0.125, 1.312], 0.009, -0.008), stroke([-0.182, 1.425], [-0.112, 1.362], 0.011, 0.009), stroke([-0.186, 1.385], [-0.13, 1.315], 0.008, 0.007),
    // back
    stroke([0.262, 1.196], [0.325, 1.335], 0.012, 0.012), stroke([-0.262, 1.196], [-0.335, 1.3], 0.012, -0.011), stroke([0.355, 1.196], [0.35, 1.275], 0.009, 0.004), stroke([0.2, 1.42], [0.315, 1.35], 0.012, -0.014, 0.1), stroke([-0.2, 1.42], [-0.3, 1.33], 0.012, 0.014, 0.1),
  ], sleeveL = [
    // off the shoulder, and long shadows between the folds of the open mouth
    stroke([-0.125, -0.26], [-0.055, -0.09], 0.013, 0.01), stroke([0.07, -0.26], [0.03, -0.12], 0.011, -0.008), stroke([-0.02, -0.255], [-0.012, -0.165], 0.007, 0.004), stroke([0.205, -0.26], [0.15, -0.1], 0.013, -0.01), stroke([-0.225, -0.26], [-0.2, -0.13], 0.011, 0.006), stroke([0.14, -0.045], [0.06, -0.13], 0.009, 0.012, 0.1),
  ], front = drawnOn(frontL, 0.12), onSleeve = drawnOn(sleeveL, 0.09), frontLit = drawnOn(litBy(frontL, 0.0115), 0.12), sleeveLit = drawnOn(litBy(sleeveL), 0.09);
  const pulls = (x, y, z) => { const l = F.armLocal(x, y, z), k = arm1(x, y, z) - trunk(x, y, z); return min(front(atan2(x, z), y) + max(0, -k), max(onSleeve(atan2(l[0], l[2]), l[1]), hemAt(l[0], l[2]) + 0.016 - l[1]) + max(0, k)); };
  // the inside of the sleeve and a soft, uneven edge round its mouth are purple
  const inside = (x, y, z) => { if (abs(x) < 0.16) return 0.05; const l = F.armLocal(x, y, z), a = atan2(l[0], l[2]); return max(l[1] + 0.05, min(arm1(x, y, z) / 0.8 + 0.0045, l[1] - hemAt(l[0], l[2]) - 0.0095 - 0.0025 * S(a * 3 + 1))); };
  const lit = (x, y, z) => { const l = F.armLocal(x, y, z), k = arm1(x, y, z) - trunk(x, y, z); return max(min(frontLit(atan2(x, z), y) + max(0, -k), max(sleeveLit(atan2(l[0], l[2]), l[1]), hemAt(l[0], l[2]) + 0.02 - l[1]) + max(0, k)), 0.0012 - pulls(x, y, z)); };
  body('jacket', YEL, jacket, 0.0044, 'jacket', { bury: 0.02, err: 0.0007, paint: pulls, clear: 0.5, trims: [[inside, PUR], [lit, SUN]] });
  const flat = even(boxed((x, y, z) => smin(form(x, y, z) * 0.8, arm1(x, y, z), 0.055), J.box), OUT);
  const lapel = boxed((x, y, z) => {
    if (y < 1.5 && z < 0.02) return 0.05; const q = flat(x, y, z), strip = (e, lift, w = LAP) => smax(abs(q - lift) - 0.0072, abs(e - w / 2) - w / 2 - 0.001, 0.006);
    if (y > 1.474) { const m = wrapd(z); return strip(lerp((abs(x) - over(y)) * 0.9, NAPE - y + 1.1 * max(0, hypot(x, z + 0.0225) - 0.0545), m), lerp(0.002, 0.0085, sm(-0.02, 0.02, x)), lerp(LAP, 0.032, m)); }
    return min(strip((x - over(y)) * 0.92, 0.0085), max(strip((under(y) - x) * 0.9, 0.002), 1.39 - y, (x - over(y)) * 0.92));
  }, OUT);
  // a fine gold line runs along the outer edge
  const piping = (x, y, z) => { if (y > 1.474) { const m = wrapd(z); return abs(lerp((abs(x) - over(y)) * 0.9, NAPE - y + 1.1 * max(0, hypot(x, z + 0.0225) - 0.0545), m) - lerp(LAP, 0.032, m) + 0.006) - 0.0017; } const e = (x - over(y)) * 0.92; return abs((e > -0.001 ? e : (under(y) - x) * 0.9) - LAP + 0.006) - 0.0017; };
  body('lapel', PUR, lapel, 0.0038, 'jacket', { bury: 0.01, err: 0.0005, trims: [[piping, GOLD]] });

  // ---- skirt of the jacket: tapered panels that overlap and hang along the hips
  const hips = lofted([[0.7, 0.23, 0.184, -0.011, 2.15], [0.78, 0.226, 0.177, -0.012, 2.15], [0.86, 0.212, 0.166, -0.013, 2.15], [0.93, 0.191, 0.152, -0.014, 2.1], [1.01, 0.153, 0.127, -0.01, 2.1], [1.05, 0.128, 0.107, -0.004, 2.1], [1.09, 0.108, 0.092, 0, 2.1], [1.15, 0.1, 0.085, 0.001, 2.1]], { open: true, slope: 1 });
  const hang = around([
    fold([0.02, 1.07], [0.13, 0.78], 0.07, 0.0125, { from: 0.2, to: 1.1, fall: 1.7 }), fold([-0.15, 1.07], [-0.19, 0.78], 0.055, 0.012, { from: 0.2, to: 1, fall: 1.7 }),
    fold([0.2, 1.06], [0.25, 0.78], 0.07, 0.0125, { from: 0.2, to: 1.1, fall: 1.7 }), fold([-0.25, 1.06], [-0.29, 0.78], -0.07, 0.0125, { from: 0.2, to: 1.1, fall: 1.7 }), fold([0.45, 1.06], [0.4, 0.75], 0.08, 0.014, { from: 0.2, to: 1.1, fall: 1.7 }), fold([-0.48, 1.06], [-0.42, 0.75], -0.08, 0.014, { from: 0.2, to: 1.1, fall: 1.7 }),
  ], 0.185);
  const sheet = even(boxed((x, y, z) => { const d = hips(x, y, z); return abs(d) > 0.07 ? d * 0.8 : d - hang(atan2(x, z), y); }, hips.box));
  // each panel: distance in metres outside its outline, and how far out it lies. The two front ones cross at the sash and swing apart to show the legs.
  const panels = [ // [left, right, hem], lift
    [(a, dn) => [-0.5 + 5.2 * dn ** 1.5 - a, a - 1.05 - 0.6 * dn, 0.785 + 0.09 * (a - 0.95) ** 2], 0.0125], // her left, on top
    [(a, dn) => [-1.35 - 0.2 * dn - a, a - 0.06 + 8.5 * dn ** 1.5, 0.785 + 0.09 * (a + 1.05) ** 2], 0.007], // her right
    [(a, dn) => { const f = turn(a - PI); return [-1.2 + 0.4 * dn - f, f - 1.2 + 0.4 * dn, 0.765 + 0.05 * f * f]; }, 0.007], // back
    [(a, dn) => { const f = abs(abs(a) - 1.6); return [f - 0.8 + 0.6 * dn, -9, 0.825 + 0.09 * f * f]; }, 0.002], // over the hips, underneath
  ];
  const TRIM = 0.007, SK = [-0.26, 0.74, -0.21, 0.26, 1.13, 0.2], cloths = (x, y, z, ask) => {
    const q = sheet(x, y, z); if (!ask && abs(q) > 0.05) return abs(q) - 0.02; const a = atan2(x, z + 0.01), dn = max(0, 1.08 - y), flat = lerp(1, 0.45, sm(1.035, 1.08, y)); let d = 1, g = 1, on = 0;
    for (const [f, out] of panels) { const [l, r, h] = f(a, dn), e = smax(smax(l * 0.18, r * 0.18, 0.004), h - y, 0.05), lift = out * flat, k = abs(q - lift) - 0.0055; if (ask) { if (!on) { on = e < 0.0085; g = min(g, on ? max(-e - TRIM, e - 0.0085) : e - 0.0085); } } else d = smin(d, smax(k, e, 0.003), 0.006); }
    return ask ? g : smax(d, y - 1.12, 0.004); };
  const pleatL = [
    // a few long ones that lean away from the knot, and short ones that rise from the hem
    stroke([-0.045, 1.085], [0.075, 0.945], 0.01, 0.014), stroke([0.06, 1.085], [0.175, 0.89], 0.01, 0.018), stroke([0.17, 1.085], [0.24, 0.96], 0.008, 0.008), stroke([0.205, 0.775], [0.175, 0.885], 0.008, 0.007),
    stroke([-0.205, 1.085], [-0.262, 0.915], 0.01, -0.012), stroke([-0.17, 0.775], [-0.19, 0.87], 0.007, -0.005), stroke([0.33, 1.085], [0.4, 0.9], 0.01, 0.012), stroke([-0.35, 1.085], [-0.42, 0.93], 0.009, -0.01),
    stroke([0.5, 1.085], [0.575, 0.885], 0.011, 0.014), stroke([-0.5, 1.085], [-0.535, 0.985], 0.008, -0.006), stroke([-0.46, 0.76], [-0.485, 0.885], 0.009, -0.008), stroke([0.44, 0.76], [0.455, 0.85], 0.007, 0.005),
  ], pleat = drawnOn(pleatL, 0.185), pleatLit = drawnOn(litBy(pleatL, 0.0095), 0.185);
  // the skirt lifts as much as the trousers under it, so a raised thigh does not come through
  const loose = F.weigh('skirt'), below = F.weigh('legs'), sway = (x, y, z) => { const w = loose(x, y, z), u = below(x, y, z), leg = u[11] + u[12] + u[14] + u[15], was = w[11] + w[14], b = sm(0.03, -0.05, z) * sm(0.17, 0.09, abs(x)); if (was > 0.001) { const now = lerp(max(was, 0.96 * sm(0.955, 0.79, y), 0.97 * leg), 0.68 * sm(0.965, 0.795, y), b), c = (1 - now) / (1 - was); const own = sm(-0.13, 0.13, x); w[11] = now * own; w[14] = now * (1 - own); w[0] *= c; w[1] *= c; } return w; };
  body('skirt', YEL, boxed((x, y, z) => cloths(x, y, z), SK), 0.0044, sway, { keep: 1, err: 0.0006, clear: 0.45, paint: (x, y, z) => max(pleat(atan2(x, z), y), 0.0005 - cloths(x, y, z, 1)), trims: [[(x, y, z) => cloths(x, y, z, 1), PUR], [(x, y, z) => max(pleatLit(atan2(x, z), y), 0.0012 - pleat(atan2(x, z), y), 0.003 - cloths(x, y, z, 1)), SUN]] });

  // ---- sash: broad cloth wound round twice and crossed, creases running into a big knot over her right hip
  const core = lofted([[1.04, 0.132, 0.113, -0.005], [1.08, 0.113, 0.097, -0.002], [1.12, 0.1015, 0.088, 0.001], [1.16, 0.1, 0.087, 0.003], [1.21, 0.107, 0.092, 0.005]], { slope: 1 }), AK = -0.78, KY = 1.132;
  const wraps = [[1.135, 0.0, 0, 0.057, 0.0035], [1.137, 0.027, 0.95, 0.034, 0.0095], [1.133, -0.027, 0.95, 0.032, 0.0155]];
  const waist = around([
    fold([-0.06, 1.15], [0.12, 1.168], 0.022, 0.0065, { bow: -0.006 }), fold([-0.06, 1.12], [0.15, 1.125], -0.02, 0.0065, { bow: 0.006 }), fold([-0.17, 1.15], [-0.33, 1.166], -0.022, 0.0065), fold([-0.17, 1.12], [-0.34, 1.112], 0.02, 0.0065), fold([0.33, 1.155], [0.2, 1.13], 0.02, 0.005),
  ], 0.12);
  body('sash', RED, boxed((x, y, z) => {
    const a = atan2(x, z), q = core(x, y, z), near = bell(turn(a - AK), 0, 0.6); let d = 1; if (q > 0.045) return q - 0.025; const w = waist(a, y);
    for (const [c, tilt, ph, hh, lift] of wraps) { const m = lerp(c + tilt * S(a + ph), KY + (c - KY) * 0.5, near), h = hh * (1 - 0.3 * near), v = (y - m) / h; d = min(d, smax((q - lift - 0.0075 * (1 - v * v) - w) * 0.85, abs(y - m) - h, 0.009)); } return d;
  }, [-0.17, 1.06, -0.15, 0.17, 1.21, 0.16]), 0.004, 'torso', { bury: 0.02, clear: 0.35, paint: (x, y, z) => {
    const a = atan2(x, z), near = bell(turn(a - AK), 0, 0.6), [c, tilt, ph, hh] = wraps[2], e = y - lerp(c + tilt * S(a + ph), KY + (c - KY) * 0.5, near), h = hh * (1 - 0.3 * near);
    return min(pull(a, y), max(abs(abs(e) - h - 0.0015) - 0.0021, 0.012 * near - 0.0021, abs(y - 1.135) - 0.042)); }, trims: [[(x, y, z) => { const a = atan2(x, z), near = bell(turn(a - AK), 0, 0.6); return KY + 0.0425 - 0.017 * near + 0.004 * S(a + 0.9) - y; }, PUR]] });
  const pull = drawnOn([
    stroke([-0.065, 1.154], [0.085, 1.176], 0.007, -0.007), stroke([-0.06, 1.126], [0.135, 1.14], 0.008, 0.009), stroke([-0.065, 1.108], [0.05, 1.09], 0.006, 0.006),
    stroke([-0.165, 1.152], [-0.3, 1.172], 0.007, 0.007), stroke([-0.165, 1.126], [-0.345, 1.128], 0.008, -0.009), stroke([-0.165, 1.108], [-0.255, 1.088], 0.006, -0.005), stroke([0.34, 1.17], [0.225, 1.135], 0.007, 0.007, 0.2), stroke([0.35, 1.1], [0.255, 1.118], 0.006, -0.005, 0.2),
  ], 0.12);
  // the knot has its own space: u runs round the waist (minus is towards her back), v up, w out from the body
  const K = [S(AK) * 0.122, KY, C(AK) * 0.107], n = [S(AK), 0.03, C(AK)], t = [C(AK), 0, -S(AK)], at3 = (u, v, w) => K.map((k, i) => k + t[i] * u + (i === 1 ? v : 0) + n[i] * w), knotted = (f) => boxed((x, y, z) => { x -= K[0]; y -= K[1]; z -= K[2]; return f(x * t[0] + z * t[2], y, x * n[0] + z * n[2]); }, [K[0] - 0.19, KY - 0.13, K[2] - 0.18, K[0] + 0.15, KY + 0.11, K[2] + 0.14]);
  // two flat loops of folded cloth and one narrow band that cinches them. A loop is a strip that runs out, folds over and comes back, open along both edges.
  const loopOf = (th, L, W, R, bow) => { const c = C(th), s = S(th), side = cone([0, 0, 0], [L - R, 0, 0], 0.006, R); return (u, v, w) => {
    const l = u * c + v * s, q = clamp(l / L), a = -u * s + v * c + bow * S(PI * 0.5 * q), half = lerp(0.012, W, sm(0, 0.8, q)), k = a / half, Z = w - 0.021 + u * u / 0.27 + 0.0045 * S(k * 3.6 + 0.5) * (1 - 0.75 * q) + 0.004 * k * k;
    return smax(abs(side(l, Z, 0)) - 0.0034, abs(a) - half - 0.004 * S(Z * 60), 0.003) * 0.8; }; };
  const loops = [loopOf(PI + 0.3, 0.162, 0.046, 0.017, -0.012), loopOf(0.42, 0.112, 0.034, 0.0135, -0.008)], bow = knotted((u, v, w) => min(loops[0](u, v, w), loops[1](u, v, w)));
  const cinch = ribbon([[0.004, 0.036, -0.002], [-0.002, 0.028, 0.032], [-0.003, 0.004, 0.047], [0.002, -0.022, 0.038], [0.006, -0.036, 0.002]].map((p) => at3(...p)), 16, (q) => 0.0165 + 0.004 * abs(q - 0.5), () => [t[0], 0.1, t[2]], { roof: 0.35, crest: () => 0.2 }), core2 = knotted(ell([0, 0, 0.018], [0.02, 0.026, 0.02]));
  const crease = [stroke([-0.018, 0.008], [-0.098, 0.004], 0.007, -0.006), stroke([-0.018, -0.008], [-0.118, -0.034], 0.0095, 0.007), stroke([0.018, 0.008], [0.07, 0.048], 0.006, 0.005), stroke([0.018, -0.002], [0.078, 0.022], 0.0075, -0.005), stroke([-0.006, 0.032], [0.004, -0.028], 0.0042, 0.006, 0.2)];
  body('knot', RED, boxed((x, y, z) => min(bow(x, y, z), smin(cinch(x, y, z), core2(x, y, z), 0.004)), [K[0] - 0.19, KY - 0.13, K[2] - 0.18, K[0] + 0.15, KY + 0.11, K[2] + 0.12]), 0.0034, 'torso', { bury: 0.008, err: 0.0004, clear: 0.3, paint: knotted((u, v, w) => { let d = 0.05; for (const f of crease) d = min(d, f(u, v)); return d + max(0, 0.004 - w - u * u / 0.25); }) });
  // tails: wide, waving, torn at the end
  const torn = (...L) => (u) => min(...L.map(([c, cut, steep]) => cut + steep * abs(u - c))); // long thin wisps: where each points, how much shorter it is, how fast it widens
  // both leave the knot over her right hip and blow out to the side, clear of the legs
  const tail = (name, bone, P, W, w, rag, cr, L) => {
    const dir = curve(W, 30), f = ribbon(P, 34, (q) => lerp(0.02, w, sm(0, 0.32, q)) * (1 + 0.13 * S(q * 9 + 0.5)), (q) => { const v = dir[min(29, floor(q * 30))], u = q * 30 - min(29, floor(q * 30)), e = dir[min(30, floor(q * 30) + 1)]; return v.map((a, k) => lerp(a, e[k], clamp(u))); }, { roof: 0.27, crest: cr, rag, round: 0.0028, thin: 0.0008 });
    body(name, RED, f, 0.0034, F.on(bone), { keep: 1, err: 0.0006, clear: 0.3, paint: (x, y, z) => { const [u, v] = f.along(x, y, z); let d = 0.05; for (const s of L) d = min(d, s(u, v)); return d; } });
  };
  tail('tail 1', 17, [[-0.1, 1.12, 0.085], [-0.172, 1.1, 0.122], [-0.252, 1.052, 0.12], [-0.325, 0.99, 0.09], [-0.385, 0.912, 0.052], [-0.432, 0.822, 0.014], [-0.49, 0.742, -0.004], [-0.57, 0.697, 0.008], [-0.665, 0.69, 0.03]], [[0.75, -0.1, 0.6], [0.85, -0.35, 0.35], [0.85, -0.5, 0.0], [0.7, -0.65, 0.2], [0.45, -0.85, 0.3], [0.2, -0.95, 0.25]], 0.064, torn([-0.78, 0.0, 0.17], [-0.2, 0.07, 0.26], [0.22, 0.03, 0.2], [0.86, 0.075, 0.2]), (q) => -0.35 + 0.7 * S(q * 3.4),
    [stroke([0.004, 0.03], [-0.016, 0.27], 0.009, 0.01), stroke([0.018, 0.1], [0.036, 0.34], 0.007, -0.008, 0.1), stroke([-0.01, 0.74], [-0.02, 0.4], 0.011, 0.014, 0.4), stroke([0.03, 0.72], [0.016, 0.5], 0.007, 0.006, 0.3)]);
  tail('tail 2', 18, [[-0.105, 1.128, 0.08], [-0.175, 1.132, 0.09], [-0.248, 1.115, 0.066], [-0.315, 1.078, 0.026], [-0.385, 1.045, -0.012], [-0.46, 1.034, -0.034], [-0.542, 1.046, -0.028]], [[0.2, 0.8, 0.5], [-0.3, 0.85, 0.3], [-0.6, 0.75, -0.1], [-0.35, 0.9, 0.3], [-0.2, 0.95, 0.3]], 0.056, torn([-0.8, 0.06, 0.17], [-0.12, 0.0, 0.16], [0.42, 0.055, 0.22], [0.9, 0.03, 0.18]), (q) => 0.35 - 0.7 * S(q * 3.4),
    [stroke([0.0, 0.03], [0.016, 0.22], 0.008, -0.009), stroke([0.006, 0.46], [-0.012, 0.22], 0.009, -0.01, 0.4)]);

  // ---- trousers: a full fall from hip to ankle, gathered into the leg wraps
  const legForm = lofted([[-0.62, 0.044, 0.051, -0.014], [-0.583, 0.046, 0.053, -0.014], [-0.571, 0.06, 0.067, -0.013, 2, 0.001], [-0.55, 0.0755, 0.0815, -0.011, 2, 0.003], [-0.515, 0.078, 0.084, -0.008, 2, 0.005], [-0.46, 0.0775, 0.085, -0.004, 2, 0.008], [-0.39, 0.085, 0.093, 0, 2, 0.011], [-0.3, 0.096, 0.104, 0.004, 2, 0.013], [-0.21, 0.1, 0.113, 0.005, 2, 0.015], [-0.15, 0.094, 0.112, 0.004, 2, 0.012], [-0.09, 0.08, 0.102, 0.001, 2, 0.004], [-0.04, 0.069, 0.09, -0.002, 2, -0.01], [0.02, 0.066, 0.09, -0.005, 2, -0.006], [0.09, 0.052, 0.077, -0.01]]);
  const legFolds = around([
    // loose cloth hanging from the hip, and pulls out of the crotch and the outer knee
    fold([0.13, -0.06], [0.04, -0.4], 0.085, 0.011, { from: 0.3, bow: 0.02 }), fold([0.24, -0.08], [0.25, -0.42], -0.08, 0.01, { from: 0.3 }), fold([-0.15, -0.13], [0.01, -0.24], 0.05, 0.012), fold([-0.16, -0.17], [-0.06, -0.38], 0.05, 0.011), fold([-0.27, -0.14], [-0.24, -0.4], -0.06, 0.009, { from: 0.4 }),
    fold([0.15, -0.4], [0.0, -0.33], 0.04, 0.009), fold([0.15, -0.43], [-0.02, -0.46], 0.04, 0.009),
    // up out of the gather, over the top of the leg wraps
    ...[[-0.24, 0.02], [-0.13, -0.015], [-0.03, 0.02], [0.07, 0.015], [0.18, -0.015], [0.28, 0.02]].map(([u, d], i) => fold([u * 0.92, -0.568], [u + d, -0.475 + 0.025 * (i % 3)], (i % 2 ? 1 : -1) * 0.045, 0.011)),
  ], 0.1);
  const legL = [
    // out of the crotch, fanning across the thigh
    stroke([-0.135, -0.125], [0.03, -0.205], 0.012, 0.014), stroke([-0.15, -0.165], [-0.005, -0.335], 0.014, 0.018), stroke([-0.17, -0.22], [-0.115, -0.4], 0.011, 0.01),
    // hanging from the hip
    stroke([0.12, -0.05], [0.055, -0.3], 0.012, -0.022, 0), stroke([0.2, -0.05], [0.25, -0.34], 0.013, 0.022, 0), stroke([-0.25, -0.12], [-0.262, -0.36], 0.013, -0.014, 0.1),
    // out of the outer knee, and behind it
    stroke([0.165, -0.395], [0.01, -0.35], 0.011, 0.012, 0.3), stroke([0.17, -0.42], [-0.01, -0.445], 0.012, -0.01, 0.3), stroke([0.165, -0.445], [0.05, -0.51], 0.009, -0.006, 0.3), stroke([-0.13, -0.42], [-0.02, -0.4], 0.008, 0.006, 0.2), stroke([0.32, -0.41], [0.2, -0.35], 0.011, 0.014, 0.1), stroke([-0.3, -0.425], [-0.19, -0.48], 0.01, 0.012, 0.1),
    // up out of the gather
    ...[[-0.265, 0.018, 0.08, 0.009], [-0.18, -0.016, 0.055, 0.0075], [-0.1, 0.024, 0.1, 0.0105], [-0.025, -0.01, 0.05, 0.0075], [0.05, 0.028, 0.09, 0.01], [0.125, -0.008, 0.055, 0.0075], [0.205, 0.022, 0.095, 0.0105]].map(([u, d, l, w], i) => stroke([u, -0.578], [u + d, -0.565 + l], w, i % 2 ? 0.005 : -0.004)),
  ], legInk = drawnOn(legL, 0.1), legLit = drawnOn(litBy(legL, 0.0115), 0.1);
  const leg = folded(legForm, (x, y, z) => legFolds(atan2(x, z), y)), legs = F.legs(leg), gusset = ell([0, 0.832, -0.008], [0.05, 0.06, 0.078]), seat = boxed((x, y, z) => T(x, y, z) - 0.007, [-0.19, 0.79, -0.15, 0.19, 1.06, 0.14]);
  // the part the skirt always covers is drawn in, so it cannot push through
  body('trousers', TRO, only(boxed((x, y, z) => smin(smin(seat(x, y, z), legs(x, y, z), lerp(0.035, 0.006, sm(0.86, 0.78, y))), gusset(x, y, z), 0.02) + 0.017 * sm(0.835, 0.9, y), [-0.29, 0.22, -0.17, 0.29, 1.06, 0.16]), (x, y, z) => max(y - 1.05, y < 0.5 ? -0.588 - F.legLocal(x, y, z)[1] : -1)), 0.0048, 'legs', { err: 0.0006, clear: 0.5, tone: 0.24, paint: (x, y, z) => { const l = F.legLocal(x, y, z); return min(legInk(atan2(l[0], l[2]), l[1]), z > 0 ? max(abs(x) - 0.0045 * sm(0.93, 0.76, y), abs(y - 0.84) - 0.09) : 0.05); }, trims: [[(x, y, z) => { const l = F.legLocal(x, y, z), a = atan2(l[0], l[2]); return max(legLit(a, l[1]), 0.0012 - legInk(a, l[1]), 0.008 - abs(x)); }, SHEEN]] });

  // ---- boots: slender ankle, a toe that lifts a little, a pale sole, a dark cuff and one strap with a gold stud
  const A = -0.76, shaft = lofted([[A - 0.045, 0.029, 0.041, -0.003], [A - 0.005, 0.0285, 0.0385, -0.003], [A + 0.03, 0.028, 0.0365, -0.005], [A + 0.07, 0.031, 0.0395, -0.009], [A + 0.12, 0.0375, 0.0455, -0.013], [A + 0.19, 0.043, 0.051, -0.015], [A + 0.26, 0.046, 0.054, -0.014]], { slope: 0.95 });
  const upper = union([shaft, ell([0, A - 0.048, -0.018], [0.0305, 0.048, 0.038]), cone([0, A - 0.018, 0.006], [0, A - 0.068, 0.088], 0.0295, 0.0175), ell([0.001, A - 0.068, 0.076], [0.037, 0.0285, 0.058]), ell([-0.004, A - 0.066, 0.127], [0.029, 0.0225, 0.049], 0.16)], 0.026);
  const plan = union([ell([0, 0, -0.019], [0.032, 0.2, 0.038]), ell([0.001, 0, 0.045], [0.031, 0.2, 0.08]), ell([0.001, 0, 0.08], [0.0395, 0.2, 0.063]), ell([-0.004, 0, 0.128], [0.0295, 0.2, 0.0475])], 0.026), lifted = (z) => 0.09 * max(0, z - 0.1) ** 1.2 + 0.7 * max(0, z - 0.1) ** 2;
  // the strap is raised a little and coloured in place; a seam marks the toe cap
  const strapAt = (x, y, z) => abs((z - 0.034) * 0.82 + (y - A + 0.045) * 0.57) - 0.0095;
  const seams = (x, y, z) => { const l = F.legLocal(x, y, z), v = l[1] - A, k = l[2]; return min(max(abs(k - 0.112 + 0.9 * (v + 0.07) + 7 * l[0] ** 2) * 0.8 - 0.0012, v + 0.02), abs(strapAt(...l) - 0.0008) - 0.0009); };
  body('boots', BOOT, F.legs(boxed((x, y, z) => smax(upper(x, y, z) - 0.002 * sm(0.005, -0.005, strapAt(x, y, z)), max(A - 0.092 + lifted(z) - y, y - A - 0.052), 0.003), [-0.08, A - 0.1, -0.1, 0.08, A + 0.057, 0.2])), 0.0042, '', { bury: 0.012, err: 0.0004, paint: seams, clear: 0.75, trims: [[(x, y, z) => strapAt(...F.legLocal(x, y, z)), DARK], [(x, y, z) => { const l = F.legLocal(x, y, z), v = l[1] - A, k = l[2]; return min(max((0.112 - k - 0.9 * (v + 0.07) - 7 * l[0] ** 2) * 0.7, v + 0.02), (k + 0.022 + 0.55 * (v + 0.07)) * 0.85); }, CAP]] });
  const cuffLine = (x, z) => A + 0.045 - 0.16 * (z + 0.005);
  body('boot cuff', DARK, F.legs(boxed((x, y, z) => smax(abs(shaft(x, y, z) - 0.0035) - 0.0046, abs(y - cuffLine(x, z)) - 0.017, 0.004), [-0.055, A + 0.005, -0.07, 0.055, A + 0.085, 0.055])), 0.0036, '', { bury: 0.008, err: 0.0004, trims: [[(x, y, z) => { const l = F.legLocal(x, y, z); return abs(l[1] - cuffLine(l[0], l[2]) - 0.0105) - 0.0018; }, GOLD]] });
  body('boot stud', GOLD, F.legs(ell([0.0335, A - 0.055, 0.04], [0.0065, 0.0095, 0.0095], 0, 0, 0.35)), 0.0026, F.side('foot'), { err: 0.0004 });
  body('soles', SOLE, F.legs(boxed((x, y, z) => smax(plan(x, 0, z) + 0.0028, max(y - (A - 0.088 + lifted(z)), A - 0.1 + lifted(z) * 0.8 - y), 0.004), [-0.06, A - 0.105, -0.09, 0.06, A - 0.06, 0.2])), 0.004, F.side('foot'), { clear: 0.4, trims: [[(x, y, z, nx, ny) => ny + 0.62, DARK]] });
  // one long bandage wound up the shin. Every turn lies on the one below and ends in a raised edge; a second strip crosses over it.
  const turnAt = (y, a) => { const k = (y - A) / 0.041 + a / (2 * PI) + 0.16 * S(a + 0.6); return k - floor(k); }, crossed = (y, a) => abs(y - A - 0.112 - 0.05 * S(a + 0.5)) * 0.85 - 0.014;
  const BAND = (y, a) => { const k = turnAt(y, a); return max(lerp(0.0008, 0.0056, k) * sm(1, 0.86, k), 0.0072 * sm(0.0035, -0.0035, crossed(y, a))); };
  body('straps', SOLE, F.legs(boxed((x, y, z) => { const q = shaft(x, y, z); if (q > 0.03) return q; return smax((q - 0.0012 - BAND(y, atan2(x, z + 0.01))) * 0.75, max(A + 0.03 - y, y - A - 0.235), 0.003); }, [-0.07, A + 0.025, -0.085, 0.07, A + 0.24, 0.07])), 0.0034, '', { bury: 0.012, err: 0.0006, line: 0.0008, clear: 0.7, paint: (x, y, z) => { const l = F.legLocal(x, y, z), a = atan2(l[0], l[2] + 0.01), c = crossed(l[1], a), k = turnAt(l[1], a); return min(abs(c - 0.0018) - 0.0016, max((min(k, 1 - k) - 0.045) * 0.041, 0.003 - c)); } });

  const wound = (y, a, pitch) => { const k = y / pitch + a / (2 * PI) + 0.35 * S(a * 2 + y * 60) * 0.3; return k - floor(k); };
  // ---- wrists: slim dark wraps with two solid gold bangles lying on them
  const strips = (y, a) => { const k = (y + 0.51) / 0.0205 + 0.5 * a / PI + 0.12 * S(a * 2); return k - floor(k); };
  body('wraps', PUR, F.arms(boxed((x, y, z) => { const k = strips(y, atan2(x, z)); return smax((arm(x, y, z) - 0.0012 - 0.0044 * k * sm(1, 0.88, k)) * 0.75, abs(y + 0.557) - 0.044 - 0.003 * S(atan2(x, z) + 1), 0.0025); }, [-0.05, -0.61, -0.05, 0.05, -0.5, 0.05])), 0.0034, 'arm', { err: 0.0007, fine: 1, clear: 0.5, tone: 0.1, paint: (x, y, z) => { const l = F.armLocal(x, y, z), k = strips(l[1], atan2(l[0], l[2])); return (min(k, 1 - k) - 0.075) * 0.0205; } });
  const bangle = (y0, tx, tz, r) => boxed((x, y, z) => hypot(arm(x, y, z) / 0.95 - 0.0068, y - y0 - tx * x - tz * z) - r, [-0.05, y0 - 0.02, -0.05, 0.05, y0 + 0.02, 0.05]);
  body('bangles', GOLD, F.arms(union([bangle(-0.59, 0.12, 0.1, 0.0044), bangle(-0.567, -0.14, 0.06, 0.004)])), 0.003, F.side('fore'), { err: 0.0005 });

  // ================= head
  const D = head({ cheek: 1.02, neck: 0.8 }), hp = [], R = rng(5), hd = (name, mat, f, h, o = {}) => hp.push({ name, mat, f, h, ...o });
  hd('face', SKIN, D.f, 0.0023, { keep: 1, face: 1, paint: D.earShade, tone: 0 });
  const at = [0, HEAD + 0.154, 0.0], eye = [0, HEAD + 0.138, 0.024]; hair({ D, F, hd, body, at, R, HAIR, RED, GOLD, PUR });
  const lift = (f) => boxed((x, y, z) => f(x - eye[0], y - eye[1], z - eye[2]), [f.box[0], f.box[1] + eye[1], f.box[2] + eye[2], f.box[3], f.box[4] + eye[1], f.box[5] + eye[2]]);
  return { id: 'suri', F, mats, body: parts, head: hp, at, bodyScene: [...parts.filter((p) => !p.name.startsWith('ribbon')).map((p) => p.f), F.arms(F.upperArm), lift(D.solid)], headScene: [D.solid, ...hp.slice(1).map((p) => p.f)],
    look: { shoulder: F.sx, hip: F.hx, neck: 0.7, skull: [0, 0.138, 0.014], head: 1.25, puffs: [[0.102, 0.087, -0.047, 0.091], [-0.102, 0.087, -0.047, 0.091]] },
    bones: [['sash1', 'torso', [-0.095, 0.212, 0.079], 0.9], ['sash2', 'torso', [-0.095, 0.212, 0.079], 0.7], ['rib1', 'head', [0.008, 0.209, -0.147], 0.3], ['rib2', 'head', [0.008, 0.209, -0.147], 0.2]] };
}
