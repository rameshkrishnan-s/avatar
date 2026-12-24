// Collapse edges while the surface stays within `err` metres of the sculpt. Points are only removed, never moved, so normals stay exact.
// S (optional) is a distance to painted lines at each point: the line where it crosses zero is kept in place to within `keep` metres.
export function simplify(P, N, I, err, bend = 0.12, S = null, keep = 0.0009) {
  const n = P.length / 3, Q = new Float64Array(n * 11), T = Int32Array.from(I), m = T.length / 3, dead = new Uint8Array(m), gone = new Uint8Array(n), lock = new Uint8Array(n), ver = new Uint32Array(n), at = Array.from({ length: n }, () => []);
  for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) at[T[t * 3 + k]].push(t);
  const nrm = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z); return [x / (l || 1), y / (l || 1), z / (l || 1), l / 2]; };
  for (let t = 0; t < m; t++) { const a = T[t * 3], [x, y, z, w] = nrm(a, T[t * 3 + 1], T[t * 3 + 2]), d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d, 1]; for (let k = 0; k < 3; k++) { const o = T[t * 3 + k] * 11; for (let i = 0; i < 11; i++) Q[o + i] += q[i] * w; } }
  const seen = new Map(); for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], e = a < b ? a * n + b : b * n + a; seen.set(e, (seen.get(e) || 0) + 1); } for (const [e, c] of seen) if (c !== 2) { lock[Math.floor(e / n)] = 1; lock[e % n] = 1; }
  const E2 = err * err, heap = [], less = (a, b) => a[0] < b[0], push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!less(e, heap[p])) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const r = heap[0], e = heap.pop(), l = heap.length; if (l) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], e)) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
  const cost = (a, b) => { const o = a * 11, p = b * 11, q = (i) => Q[o + i] + Q[p + i], x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2], c = (q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9)) / q(10), dot = N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2], l2 = (P[a * 3] - x) ** 2 + (P[a * 3 + 1] - y) ** 2 + (P[a * 3 + 2] - z) ** 2; return Math.max(c, 0) + Math.max(0, 1 - dot) * l2 * bend * 0.1 + l2 * 1e-4; };
  const add = (a, b) => { if (!lock[a]) { const c = cost(a, b); if (c < E2) push([c, a, b, ver[a], ver[b]]); } };
  for (const e of seen.keys()) { const a = Math.floor(e / n), b = e % n; add(a, b); add(b, a); } seen.clear();
  // points near a painted line stay on file with the triangle they lie in, and are checked again whenever that triangle changes
  const held = S && Array.from({ length: m }, () => []), NEAR = 0.007, fits = (p, a, b, c) => {
    const o = a * 3, ux = P[b * 3] - P[o], uy = P[b * 3 + 1] - P[o + 1], uz = P[b * 3 + 2] - P[o + 2], vx = P[c * 3] - P[o], vy = P[c * 3 + 1] - P[o + 1], vz = P[c * 3 + 2] - P[o + 2], wx = P[p * 3] - P[o], wy = P[p * 3 + 1] - P[o + 1], wz = P[p * 3 + 2] - P[o + 2];
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv || 1e-20, s = (vv * wu - uv * wv) / D, t = (uu * wv - uv * wu) / D; return [Math.max(-s, -t, s + t - 1), S[a] + (S[b] - S[a]) * s + (S[c] - S[a]) * t];
  };
  while (heap.length) {
    const [, a, b, va, vb] = pop(); if (gone[a] || gone[b] || ver[a] !== va || ver[b] !== vb) continue;
    const ring = (v) => { const s = new Set(); for (const t of at[v]) if (!dead[t]) for (let k = 0; k < 3; k++) s.add(T[t * 3 + k]); s.delete(v); return s; }, ra = ring(a), rb = ring(b); let shared = 0; for (const v of ra) if (rb.has(v)) shared++; if (shared !== 2) continue;
    let ok = true; for (const t of at[a]) { if (dead[t]) continue; const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(b)) continue; const o = nrm(...v), w = nrm(...v.map((q) => (q === a ? b : q))); if (o[0] * w[0] + o[1] * w[1] + o[2] * w[2] < 0.55 || w[3] < 1e-10) { ok = false; break; } } if (!ok) continue;
    if (S) {
      const pts = Math.abs(S[a]) < NEAR ? [a] : [], tri = []; for (const t of at[a]) { if (dead[t]) continue; for (const p of held[t]) pts.push(p); const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (!v.includes(b)) tri.push([t, ...v.map((q) => (q === a ? b : q))]); }
      const home = []; for (const p of pts) { let best = 1e9, val = 0, w = -1; for (const [t, i, j, k] of tri) { const [out, s] = fits(p, i, j, k); if (out < best) { best = out; val = s; w = t; } } if (w < 0 || Math.abs(val - S[p]) > keep + 0.3 * Math.abs(S[p])) { ok = false; break; } home.push(w); }
      if (!ok) continue; for (const [t] of tri) held[t] = []; pts.forEach((p, i) => held[home[i]].push(p));
    }
    for (const t of at[a]) { if (dead[t]) continue; let has = false; for (let k = 0; k < 3; k++) if (T[t * 3 + k] === b) has = true; if (has) { dead[t] = 1; continue; } for (let k = 0; k < 3; k++) if (T[t * 3 + k] === a) T[t * 3 + k] = b; at[b].push(t); }
    gone[a] = 1; at[a] = []; at[b] = at[b].filter((t) => !dead[t]); for (let i = 0; i < 11; i++) Q[b * 11 + i] += Q[a * 11 + i]; ver[b]++; for (const v of ring(b)) { add(b, v); add(v, b); }
  }
  const out = []; for (let t = 0; t < m; t++) if (!dead[t]) out.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); return out;
}
