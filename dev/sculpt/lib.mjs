import { simplify } from './simplify.mjs';
// Sculpting with distance fields. A shape is a function (x, y, z) => distance, with an optional box around it.
export const { sin: S, cos: C, abs, min, max, sqrt, hypot, PI, floor, exp, atan2, sign } = Math;
export const TAU = PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bell = (v, c, w) => { const t = (v - c) / w; return exp(-t * t); };
export const smin = (a, b, k) => { const h = k - abs(a - b); return h > 0 ? min(a, b) - h * h / (4 * k) : min(a, b); };
export const smax = (a, b, k) => -smin(-a, -b, k);
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) { // -1 to 1
  const X = floor(x), Y = floor(y), Z = floor(z), f = (v) => v * v * v * (v * (v * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const p = (k) => lerp(lerp(hash(X, Y, Z + k), hash(X + 1, Y, Z + k), u), lerp(hash(X, Y + 1, Z + k), hash(X + 1, Y + 1, Z + k), u), v);
  return lerp(p(0), p(1), w) * 2 - 1;
}
export const fbm = (x, y, z) => noise(x, y, z) * 0.62 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.12;
export const ridge = (s, p = 1.7) => (0.5 + 0.5 * s) ** p;
export function rng(seed) { let s = seed * 7919 + 13; return (a = 1, b) => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0; let t = Math.imul(s ^ (s >>> 13), 3266489917); t = ((t ^ (t >>> 16)) >>> 0) / 4294967296; return b === undefined ? t * a : a + t * (b - a); }; }

// ---- shapes. `box` is [x0, y0, z0, x1, y1, z1]
export const boxed = (f, b) => { f.box = b; return f; };
export const grow = (b, r) => [b[0] - r, b[1] - r, b[2] - r, b[3] + r, b[4] + r, b[5] + r];
export const join = (L) => L.reduce((a, b) => [min(a[0], b[0]), min(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3]), max(a[4], b[4]), max(a[5], b[5])]);
export const far = (b, x, y, z) => { const dx = max(b[0] - x, 0, x - b[3]), dy = max(b[1] - y, 0, y - b[4]), dz = max(b[2] - z, 0, z - b[5]); return sqrt(dx * dx + dy * dy + dz * dz); };
export const ball = (c, r) => boxed((x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r, grow([...c, ...c], r));
export function ell(c, r, rx = 0, ry = 0, rz = 0) {
  const [a, b, d] = r, turned = rx || ry || rz, m = max(a, b, d);
  const cx = C(rx), sx = S(rx), cy = C(ry), sy = S(ry), cz = C(rz), sz = S(rz);
  return boxed((x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (turned) { let t = x * cz + y * sz; y = -x * sz + y * cz; x = t; t = x * cy - z * sy; z = x * sy + z * cy; x = t; t = y * cx + z * sx; z = -y * sx + z * cx; y = t; }
    const X = x / a, Y = y / b, Z = z / d, k = sqrt(X * X + Y * Y + Z * Z); if (k < 1e-4) return -min(a, b, d);
    const X2 = X / a, Y2 = Y / b, Z2 = Z / d; return k * (k - 1) / sqrt(X2 * X2 + Y2 * Y2 + Z2 * Z2);
  }, grow([...c, ...c], m));
}
// A tapered, rounded bar from a to b.
export function cone(a, b, ra, rb = ra) {
  const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], l2 = X * X + Y * Y + Z * Z || 1e-9, rr = ra - rb, a2 = l2 - rr * rr, il = 1 / l2;
  return boxed((x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2];
    const q = x * X + y * Y + z * Z, w = q - l2, vx = x * l2 - X * q, vy = y * l2 - Y * q, vz = z * l2 - Z * q, x2 = vx * vx + vy * vy + vz * vz, y2 = q * q * l2, z2 = w * w * l2, k = sign(rr) * rr * rr * x2;
    if (sign(w) * a2 * z2 > k) return sqrt(x2 + z2) * il - rb;
    if (sign(q) * a2 * y2 < k) return sqrt(x2 + y2) * il - ra;
    return (sqrt(x2 * a2 * il) + q * rr) * il - ra;
  }, join([grow([...a, ...a], ra), grow([...b, ...b], rb)]));
}
export function slab(c, h, r = 0.004, rx = 0, ry = 0, rz = 0) { // rounded box
  const cx = C(rx), sx = S(rx), cy = C(ry), sy = S(ry), cz = C(rz), sz = S(rz);
  return boxed((x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2]; let t = x * cz + y * sz; y = -x * sz + y * cz; x = t; t = x * cy - z * sy; z = x * sy + z * cy; x = t; t = y * cx + z * sx; z = -y * sx + z * cx; y = t;
    const X = abs(x) - h[0] + r, Y = abs(y) - h[1] + r, Z = abs(z) - h[2] + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r;
  }, grow([...c, ...c], hypot(...h)));
}
export function ring(c, R, r, rx = 0, ry = 0, rz = 0, tall = 1) { // torus around y
  const cx = C(rx), sx = S(rx), cy = C(ry), sy = S(ry), cz = C(rz), sz = S(rz);
  return boxed((x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; let t = x * cz + y * sz; y = -x * sz + y * cz; x = t; t = x * cy - z * sy; z = x * sy + z * cy; x = t; t = y * cx + z * sx; z = -y * sx + z * cx; y = t; return hypot(hypot(x, z) - R, y / tall) - r; }, grow([...c, ...c], R + r * max(1, tall)));
}
// Smooth curve through points, resampled.
export function curve(pts, n) {
  const out = [], m = pts.length - 1, P = (i) => pts[clamp(i, 0, m)];
  for (let i = 0; i <= n; i++) { const t = i / n * m, k = min(floor(t), m - 1), u = t - k, a = P(k - 1), b = P(k), c = P(k + 1), d = P(k + 2); out.push(b.map((_, j) => b[j] + 0.5 * u * (c[j] - a[j] + u * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + u * (3 * (b[j] - c[j]) + d[j] - a[j]))))); }
  return out;
}
// A strand: radius r(t) along a curve. flat < 1 squashes it along `up` into a lock or ribbon.
export function strand(pts, r, n = 10, flat = 1, up = [0, 0, 1]) {
  const P = curve(pts, n), R = P.map((_, i) => typeof r === 'function' ? r(i / n) : lerp(r[0], r[1], (i / n) ** (r[2] || 1)));
  if (flat === 1) { const L = []; for (let i = 0; i < n; i++) L.push(cone(P[i], P[i + 1], R[i], R[i + 1])); return union(L); }
  const seg = []; for (let i = 0; i < n; i++) {
    const a = P[i], b = P[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, l = sqrt(l2), u0 = typeof up === 'function' ? up(i / n, a) : up;
    let k = (u0[0] * d[0] + u0[1] * d[1] + u0[2] * d[2]) / l2, u = [u0[0] - d[0] * k, u0[1] - d[1] * k, u0[2] - d[2] * k]; k = hypot(...u) || 1; u = u.map((v) => v / k); const s = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l];
    seg.push(boxed((x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = clamp((x * d[0] + y * d[1] + z * d[2]) / l2), q = R[i] + (R[i + 1] - R[i]) * t; x -= d[0] * t; y -= d[1] * t; z -= d[2] * t; const e = (x * d[0] + y * d[1] + z * d[2]) / l, U = (x * u[0] + y * u[1] + z * u[2]) / flat, W = x * s[0] + y * s[1] + z * s[2], m = sqrt(U * U + W * W + e * e); if (m < 1e-6) return -q * flat; return (m - q) * max(flat, sqrt((U * flat) ** 2 + W * W + e * e) / m); }, grow(join([[...a, ...a], [...b, ...b]]), max(R[i], R[i + 1]))));
  }
  return union(seg);
}
// Union that skips far shapes. k rounds the joins.
export function union(L, k = 0) {
  if (L.length === 1) return L[0]; const n = L.length, B = L.map((f) => f.box);
  return boxed((x, y, z) => { let d = 1e9; for (let i = 0; i < n; i++) { if (B[i] && far(B[i], x, y, z) > d + k) continue; const e = L[i](x, y, z); d = k ? smin(d, e, k) : min(d, e); } return d; }, B.every(Boolean) ? grow(join(B), k / 4) : undefined);
}
export const mirror = (f) => boxed((x, y, z) => f(abs(x), y, z), f.box && [-f.box[3], f.box[1], f.box[2], f.box[3], f.box[4], f.box[5]]);
// Move a shape written for a hanging limb to where that limb is while sculpting.
export function place(f, o, rz, i = 1) { // i -1 mirrors
  const c = C(rz), s = S(rz), b = f.box;
  const g = (x, y, z) => { x = x * i - o[0]; y -= o[1]; return f(x * c + y * s, -x * s + y * c, z - o[2]); };
  if (b) { const P = []; for (const X of [b[0], b[3]]) for (const Y of [b[1], b[4]]) P.push([(X * c - Y * s + o[0]) * i, X * s + Y * c + o[1]]); g.box = [min(...P.map((p) => p[0])), min(...P.map((p) => p[1])), b[2] + o[2], max(...P.map((p) => p[0])), max(...P.map((p) => p[1])), b[5] + o[2]]; }
  return g;
}
// A body or tube described by cross sections: rows of [y, half width, half depth, z centre, squareness, x centre].
export function lofted(rows, o = {}) {
  const N = rows.length - 1, q = new Float64Array(6), Y0 = rows[0][0], Y1 = rows[N][0], R = rows.map((r) => [r[0], r[1], r[2], r[3] || 0, r[4] || 2, r[5] || 0]);
  const at = (y) => { let i = 0; while (i < N - 1 && y > R[i + 1][0]) i++; const a = R[max(i - 1, 0)], b = R[i], c = R[i + 1], d = R[min(i + 2, N)], h = c[0] - b[0], t = clamp((y - b[0]) / h); for (let k = 1; k < 6; k++) { const m0 = i ? (c[k] - a[k]) / (c[0] - a[0]) * h : c[k] - b[k], m1 = i < N - 1 ? (d[k] - b[k]) / (d[0] - b[0]) * h : c[k] - b[k], t2 = t * t, t3 = t2 * t; q[k] = (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1; } return q; };
  const f = (x, y, z) => {
    const v = at(clamp(y, Y0, Y1)), w = v[1], d = v[2], e = v[4]; x = abs(x - v[5]); z = z - v[3]; const Z = abs(z), k = e === 2 ? sqrt((x / w) ** 2 + (Z / d) ** 2) : ((x / w) ** e + (Z / d) ** e) ** (1 / e), l = hypot(x, z);
    let r = k < 1e-5 ? -min(w, d) : l * (1 - 1 / k); if (o.disp) r -= o.disp(atan2(x * 1, z), y, x, z); r *= o.slope || 0.86;
    const c = max(Y0 - y, y - Y1); return o.open ? max(r, c) : c > 0 ? (r > 0 ? hypot(r, c) : c) : max(r, c);
  };
  const W = max(...R.map((r) => r[1] + abs(r[5]))) + 0.05, D0 = max(...R.map((r) => r[2] + abs(r[3]))) + 0.05; return boxed(f, [-W, Y0 - 0.01, -D0, W, Y1 + 0.01, D0]);
}
// Hollow a shape into cloth of thickness t.
export const shell = (f, t) => boxed((x, y, z) => { const d = f(x, y, z); return abs(d + t / 2) - t / 2; }, f.box);
export const cut = (f, g, k = 0.003) => boxed((x, y, z) => smax(f(x, y, z), -g(x, y, z), k), f.box);
export const only = (f, g, k = 0.003, b) => boxed((x, y, z) => smax(f(x, y, z), g(x, y, z), k), b || f.box);
// Distance to a line drawn on the front (x, y only).
export const drawn = (pts, n = 14) => { const P = curve(pts, n); return (x, y) => { let d = 1e9; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], X = b[0] - a[0], Y = b[1] - a[1], t = clamp(((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y)); d = min(d, (x - a[0] - X * t) ** 2 + (y - a[1] - Y * t) ** 2); } return sqrt(d); }; };

// ---- surface: turns a shape into an even mesh with vertices exactly on it
export function mesh(f, h, box = f.box) {
  const N = 6, o = [box[0] - h * 2, box[1] - h * 2, box[2] - h * 2], n = [0, 1, 2].map((i) => Math.ceil((box[i + 3] - box[i] + h * 4) / h / N)), M = N + 1, blocks = new Map(), key = (a, b, c) => a + n[0] * (b + n[1] * c), reach = h * N * 0.87 * 1.35;
  for (let c = 0; c < n[2]; c++) for (let b = 0; b < n[1]; b++) for (let a = 0; a < n[0]; a++) {
    if (abs(f(o[0] + (a + 0.5) * N * h, o[1] + (b + 0.5) * N * h, o[2] + (c + 0.5) * N * h)) > reach) continue;
    const V = new Float32Array(M ** 3); let lo = 0, hi = 0; for (let k = 0, q = 0; k < M; k++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++, q++) { const d = V[q] = f(o[0] + (a * N + i) * h, o[1] + (b * N + j) * h, o[2] + (c * N + k) * h); if (d < 0) lo = 1; else hi = 1; }
    if (lo && hi) blocks.set(key(a, b, c), { a, b, c, V, id: new Int32Array(N ** 3).fill(-1) });
  }
  const P = [], I = [], e = h * 0.3, G = [0, 0, 0], grad = (x, y, z, e) => { G[0] = f(x + e, y, z) - f(x - e, y, z); G[1] = f(x, y + e, z) - f(x, y - e, z); G[2] = f(x, y, z + e) - f(x, y, z - e); const l = hypot(...G) || 1; G[0] /= l; G[1] /= l; G[2] /= l; return l / (2 * e); };
  const NR = []; const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const B of blocks.values()) for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = i + M * (j + M * k), v = [B.V[q], B.V[q + 1], B.V[q + M], B.V[q + M + 1], B.V[q + M * M], B.V[q + M * M + 1], B.V[q + M * M + M], B.V[q + M * M + M + 1]]; let m = 0; for (let c = 0; c < 8; c++) if (v[c] < 0) m |= 1 << c; if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0; for (const [s, t] of ED) if ((v[s] < 0) !== (v[t] < 0)) { const u = v[s] / (v[s] - v[t]); x += lerp(s & 1, t & 1, u); y += lerp(s >> 1 & 1, t >> 1 & 1, u); z += lerp(s >> 2, t >> 2, u); w++; }
    x = o[0] + (B.a * N + i + x / w) * h; y = o[1] + (B.b * N + j + y / w) * h; z = o[2] + (B.c * N + k + z / w) * h;
    for (let r = 0; r < 2; r++) { const d = f(x, y, z), g = max(grad(x, y, z, e), 0.4), s = clamp(d / g, -h * 0.45, h * 0.45); x -= G[0] * s; y -= G[1] * s; z -= G[2] * s; }
    grad(x, y, z, h * 0.45); B.id[i + N * (j + N * k)] = P.length / 3; P.push(x, y, z); NR.push(G[0], G[1], G[2]);
  }
  const vid = (B, i, j, k) => { let { a, b, c } = B; if (i < 0) { a--; i += N; } if (j < 0) { b--; j += N; } if (k < 0) { c--; k += N; } const Q = a === B.a && b === B.b && c === B.c ? B : blocks.get(key(a, b, c)); return Q ? Q.id[i + N * (j + N * k)] : -1; };
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { const t = b; b = d; d = t; } const L = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2; if (L(a, c) < L(b, d)) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d); };
  for (const B of blocks.values()) for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = i + M * (j + M * k), s = B.V[q] < 0;
    if (s !== B.V[q + 1] < 0) quad(vid(B, i, j - 1, k - 1), vid(B, i, j, k - 1), vid(B, i, j, k), vid(B, i, j - 1, k), !s);
    if (s !== B.V[q + M] < 0) quad(vid(B, i - 1, j, k - 1), vid(B, i - 1, j, k), vid(B, i, j, k), vid(B, i, j, k - 1), !s);
    if (s !== B.V[q + M * M] < 0) quad(vid(B, i - 1, j - 1, k), vid(B, i, j - 1, k), vid(B, i, j, k), vid(B, i - 1, j, k), !s);
  }
  return { P: Float32Array.from(P), N: Float32Array.from(NR), I };
}
// ---- drop what is hidden, bake soft shadow, then pack
const DIRS = Array.from({ length: 14 }, (_, i) => { const z = 1 - (i + 0.5) / 14 * 0.92, a = i * 2.39996, r = sqrt(1 - z * z); return [r * C(a), r * S(a), z]; });
// Halve the triangles that a painted edge runs through, so thin pointed tips survive.
function refine(g, T, S, paint) {
  const P = Array.from(g.P), N = Array.from(g.N), V = Array.from(S), made = new Map(), I = [], mid = (a, b) => {
    if (a > b) return mid(b, a); const k = a * S.length + b; let r = made.get(k); if (r !== undefined) return r; const p = [0, 1, 2].map((i) => (g.P[a * 3 + i] + g.P[b * 3 + i]) / 2), n = [0, 1, 2].map((i) => g.N[a * 3 + i] + g.N[b * 3 + i]), l = hypot(...n) || 1, len = hypot(...[0, 1, 2].map((i) => g.P[a * 3 + i] - g.P[b * 3 + i]));
    r = -1; if (min(abs(S[a]), abs(S[b])) < len * 1.3) { n.forEach((v, i) => (n[i] = v / l)); const d = paint(...p, ...n); if (min(abs(d), abs(S[a]), abs(S[b])) < len * 0.7) { r = P.length / 3; P.push(...p); N.push(...n); V.push(d); } } made.set(k, r); return r; };
  for (let t = 0; t < T.length; t += 3) {
    let v = [T[t], T[t + 1], T[t + 2]], m = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])]; const c = m.filter((q) => q >= 0).length; if (!c) { I.push(...v); continue; }
    if (c === 3) { I.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); continue; }
    while (!(m[0] >= 0 && (c === 1 || m[1] >= 0))) { v = [v[1], v[2], v[0]]; m = [m[1], m[2], m[0]]; }
    if (c === 1) I.push(v[0], m[0], v[2], m[0], v[1], v[2]); else I.push(m[0], v[1], m[1], v[0], m[0], m[1], v[0], m[1], v[2]);
  }
  return { P: Float32Array.from(P), N: Float32Array.from(N), T: I, S: Float32Array.from(V) };
}
// Cut triangles along the line where S is zero. Both sides get their own points there, so painted shade ends in a hard edge.
function split(g, T, S) {
  const P = Array.from(g.P), N = Array.from(g.N), I = [], made = new Map(), dark = Uint8Array.from(S, (s) => (s < 0 ? 1 : 0)), side = Array.from(dark);
  const mid = (a, b) => { if (a > b) return mid(b, a); const k = a * S.length + b; let r = made.get(k); if (r === undefined) { const t = clamp(S[a] / (S[a] - S[b]), 0.02, 0.98); r = P.length / 3; for (let c = 0; c < 2; c++) { for (let i = 0; i < 3; i++) P.push(lerp(g.P[a * 3 + i], g.P[b * 3 + i], t)); const n = [0, 1, 2].map((i) => lerp(g.N[a * 3 + i], g.N[b * 3 + i], t)), l = hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); side.push(c); } made.set(k, r); } return r; };
  for (let t = 0; t < T.length; t += 3) {
    let v = [T[t], T[t + 1], T[t + 2]]; const n = dark[v[0]] + dark[v[1]] + dark[v[2]]; if (n === 0 || n === 3) { I.push(...v); continue; }
    const odd = n === 1 ? 1 : 0; while (dark[v[0]] !== odd) v = [v[1], v[2], v[0]]; const [a, b, c] = v, x = mid(a, b), y = mid(a, c), o = 1 - odd;
    I.push(a, x + odd, y + odd, x + o, b, c, x + o, c, y + o);
  }
  return { P, N, T: I, side };
}
// After a split no triangle crosses a line, so each one lies wholly in one trim and in light or in drawn shade. Points shared between two get a copy for each.
function parted(g, T, S, p) {
  const P = [], N = [], side = [], mt = [], I = [], made = new Map(), at = (x, y, z, nx, ny, nz) => { const k = p.trims.findIndex(([f]) => f(x, y, z, nx, ny, nz) < 0); return (k + 1) * 2 + (p.paint && p.paint(x, y, z, nx, ny, nz) < 0 ? 1 : 0); }, known = new Map(), of = (v) => { let c = known.get(v); if (c === undefined) known.set(v, c = at(g.P[v * 3], g.P[v * 3 + 1], g.P[v * 3 + 2], g.N[v * 3], g.N[v * 3 + 1], g.N[v * 3 + 2])); return c; };
  for (let t = 0; t < T.length; t += 3) {
    const v = [T[t], T[t + 1], T[t + 2]]; let b = -1, s = 0.00005; for (const q of v) if (q < S.length && abs(S[q]) > s) { s = abs(S[q]); b = q; }
    const c = b >= 0 ? of(b) : at(...[0, 1, 2].map((k) => (g.P[v[0] * 3 + k] + g.P[v[1] * 3 + k] + g.P[v[2] * 3 + k]) / 3), ...[0, 1, 2].map((k) => g.N[v[0] * 3 + k]));
    for (const q of v) { const k = q * 16 + c; let r = made.get(k); if (r === undefined) { r = P.length / 3; made.set(k, r); for (let i = 0; i < 3; i++) { P.push(g.P[q * 3 + i]); N.push(g.N[q * 3 + i]); } side.push(c & 1); mt.push(c >> 1 ? p.trims[(c >> 1) - 1][1] : p.mat); } I.push(r); }
  }
  return { P, N, T: I, side, mt };
}
export function finish(p, scene, draft) {
  // p: {name, mat, f, h, weigh}. Optional: paint(x, y, z) is the distance to drawn shadow shapes (negative inside), tone the light left in them,
  // clear (0 to 1) thins the baked shade everywhere else. trims [[f, mat], ...] gives the cloth inside each shape f another material, with a clean edge.
  // soften(x, y, z, nx, ny, nz) may turn the way a point faces, for places that bend a lot.
  // surface(h) is a ready-made mesh whose points and strokes (AO) follow a curve. scene: every solid shape, for hiding and shade.
  const all = scene.map((f) => ({ f, b: f.box })), field = (x, y, z, skip) => { let d = 1; for (const q of all) { if (q.f === skip || (q.b && far(q.b, x, y, z) >= d)) continue; d = min(d, q.f(x, y, z)); } return d; };
  const h = p.h * (draft ? 1.35 : 1); let g = p.surface ? p.surface(h) : mesh(p.f, h, p.box || p.f.box); if (p.soften) for (let i = 0; i < g.N.length; i += 3) { const q = p.soften(g.P[i], g.P[i + 1], g.P[i + 2], g.N[i], g.N[i + 1], g.N[i + 2]), l = hypot(...q) || 1; for (let k = 0; k < 3; k++) g.N[i + k] = q[k] / l; } const drawn = g.AO, n = g.P.length / 3, hide = new Uint8Array(n), bury = p.bury || max(0.004, p.h * 0.9);
  if (!p.keep) for (let i = 0; i < n; i++) if (field(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2], p.f) < -bury) hide[i] = 1;
  let T = []; for (let t = 0; t < g.I.length; t += 3) { const [a, b, c] = [g.I[t], g.I[t + 1], g.I[t + 2]]; if (!(hide[a] && hide[b] && hide[c])) T.push(a, b, c); }
  const before = T.length / 3; const inks = [...(p.paint ? [p.paint] : []), ...(p.trims || []).map((q) => q[0])], lines = inks.length > 1 || p.trims ? (...q) => { let s = 1; for (const f of inks) { const d = f(...q); s = s < 0 !== d < 0 ? -min(abs(s), abs(d)) : min(abs(s), abs(d)); } return s; } : p.paint;
  let S = lines && Float32Array.from({ length: n }, (_, i) => lines(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2], g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2])); if (S) for (let i = 0; i < (p.fine ?? 2); i++) { g = refine(g, T, S, lines); T = g.T; S = g.S; }
  T = simplify(g.P, g.N, T, p.err || (p.face ? 0.00016 : 0.00042) * (draft ? 1.3 : 1), 0.12, S, p.line);
  if (S) { const s = S; g = split(g, T, S); T = g.T; if (p.trims) { const r = parted(g, T, s, p); g = r; T = r.T; } } const shade = [], mt = p.trims && [];
  const map = new Int32Array(g.P.length / 3).fill(-1), P = [], N = [], AO = [], CV = [], I = []; let m = 0;
  for (const v of T) { if (map[v] < 0) { map[v] = m++; P.push(g.P[v * 3], g.P[v * 3 + 1], g.P[v * 3 + 2]); N.push(g.N[v * 3], g.N[v * 3 + 1], g.N[v * 3 + 2]); shade.push(S ? g.side[v] : 0); if (mt) mt.push(g.mt[v]); } I.push(map[v]); }
  if (drawn) for (let i = 0; i < n; i++) if (map[i] >= 0) AO[map[i]] = drawn[i];
  const rays = draft ? DIRS.filter((_, i) => i % 2) : DIRS;
  for (let i = 0; i < m; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let tx = abs(ny) > 0.9 ? 1 : 0, ty = abs(ny) > 0.9 ? 0 : 1, k = tx * nx + ty * ny; tx -= nx * k; ty -= ny * k; let tz = -nz * k; k = hypot(tx, ty, tz); tx /= k; ty /= k; tz /= k; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    let occ = 0, wt = 0; for (const D of rays) { const X = tx * D[0] + bx * D[1] + nx * D[2], Y = ty * D[0] + by * D[1] + ny * D[2], Z = tz * D[0] + bz * D[1] + nz * D[2]; let t = 0.006, r = 1; for (let s = 0; s < 6 && t < 0.2; s++) { const d = field(x + nx * 0.003 + X * t, y + ny * 0.003 + Y * t, z + nz * 0.003 + Z * t); r = min(r, clamp(d / (t * 0.5))); if (r < 0.02) { r = 0; break; } t += clamp(d, 0.01, 0.06); } occ += r * D[2]; wt += D[2]; }
    AO[i] = min(AO[i] ?? 1, shade[i] ? min(occ / wt, p.tone ?? 0.12) : lerp(occ / wt, 1, p.clear || 0)); const e = max(p.h * 1.3, 0.004); CV.push(clamp(0.5 + (p.f(x - nx * e, y - ny * e, z - nz * e) + p.f(x + nx * e, y + ny * e, z + nz * e)) / e * 0.9));
  }
  let bones, bw; if (p.weigh) { bones = new Uint8Array(m * 4); bw = new Uint8Array(m * 4); for (let i = 0; i < m; i++) { const w = Object.entries(p.weigh(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, e) => a + e[1], 0); let left = 255; w.forEach(([b, v], k) => { const q = k === w.length - 1 ? left : min(left, Math.round(v / s * 255)); left -= q; bones[i * 4 + k] = +b; bw[i * 4 + k] = q; }); } }
  return { name: p.name, mat: p.mat, mt, face: p.face, P: Float32Array.from(P), N: Float32Array.from(N), AO, CV, I, bones, bw, before };
}
export function pack(list, extra = {}) {
  let n = 0, t = 0; for (const p of list) { n += p.P.length / 3; t += p.I.length; }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of list) for (let i = 0; i < p.P.length; i++) { lo[i % 3] = min(lo[i % 3], p.P[i]); hi[i % 3] = max(hi[i % 3], p.P[i]); }
  const pos = new Uint16Array(n * 3), nr = new Int8Array(n * 2), mt = new Uint8Array(n), ao = new Uint8Array(n), cv = new Uint8Array(n), skin = list.some((p) => p.bw), bi = new Uint8Array(skin ? n * 4 : 0), bw = new Uint8Array(skin ? n * 4 : 0), idx = []; let o = 0, last = 0;
  for (const p of list) {
    const m = p.P.length / 3; for (let i = 0; i < m; i++) {
      for (let c = 0; c < 3; c++) pos[(o + i) * 3 + c] = Math.round((p.P[i * 3 + c] - lo[c]) / (hi[c] - lo[c]) * 65535);
      let [x, y, z] = [p.N[i * 3], p.N[i * 3 + 1], p.N[i * 3 + 2]], l = abs(x) + abs(y) + abs(z); x /= l; y /= l; if (z < 0) { const a = (1 - abs(y)) * (x < 0 ? -1 : 1); y = (1 - abs(x)) * (y < 0 ? -1 : 1); x = a; } nr[(o + i) * 2] = Math.round(x * 127); nr[(o + i) * 2 + 1] = Math.round(y * 127);
      mt[o + i] = p.mt ? p.mt[i] : p.mat; ao[o + i] = Math.round(p.AO[i] * 255); cv[o + i] = Math.round(p.CV[i] * 255);
      if (skin) for (let c = 0; c < 4; c++) { bi[(o + i) * 4 + c] = p.bones[i * 4 + c]; bw[(o + i) * 4 + c] = p.bw[i * 4 + c]; }
    }
    for (const v of p.I) { const d = v + o - last; last = v + o; let z = d < 0 ? -d * 2 - 1 : d * 2; while (z > 127) { idx.push(z & 127 | 128); z >>>= 7; } idx.push(z); } o += m;
  }
  const b64 = (a) => Buffer.from(a.buffer || a, a.byteOffset || 0, a.byteLength).toString('base64');
  return { n, t, lo, hi, pos: b64(pos), nr: b64(nr), mt: b64(mt), ao: b64(ao), cv: b64(cv), ...(skin ? { bi: b64(bi), bw: b64(bw) } : {}), idx: b64(Uint8Array.from(idx)), ...extra };
}
