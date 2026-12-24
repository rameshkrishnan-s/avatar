// node dev/sculpt/far.mjs suri [bram nerin ozan] : adds a second, much lighter triangle list to finished models (build.mjs does this by itself).
// It uses the same points, so nothing changes up close. js/models/cast.js draws it for shadows and for heroes that are small on screen.
import { readFileSync, writeFileSync } from 'node:fs';
import { simplify } from './simplify.mjs';
const ERR = +(process.argv.find((a) => a.startsWith('--err='))?.slice(6) || 0.0018), BEND = +(process.argv.find((a) => a.startsWith('--bend='))?.slice(7) || 0.5);
const raw = (s, T = Uint8Array) => { const b = Buffer.from(s, 'base64'); return new T(new Uint8Array(b).buffer); };
const unzip = (s, t) => { const b = raw(s), I = new Uint32Array(t); for (let i = 0, k = 0, last = 0; k < t; k++) { let v = 0, sh = 0, c; do { c = b[i++]; v |= (c & 127) << sh; sh += 7; } while (c > 127); last += v & 1 ? -((v + 1) >> 1) : v >> 1; I[k] = last; } return I; };
const zip = (I) => { const o = []; let last = 0; for (const v of I) { const d = v - last; last = v; let z = d < 0 ? -d * 2 - 1 : d * 2; while (z > 127) { o.push(z & 127 | 128); z >>>= 7; } o.push(z); } return Buffer.from(o).toString('base64'); };
export function lighten(name) {
  const file = new URL(`../../js/models/${name}.data.js`, import.meta.url), text = readFileSync(file, 'utf8'), at = text.indexOf('=') + 1, D = JSON.parse(text.slice(at).trim().replace(/;$/, '')), say = [];
  for (const k of ['body', 'face', 'hair']) {
    const d = D[k], q = raw(d.pos, Uint16Array), e = raw(d.nr, Int8Array), P = new Float32Array(d.n * 3), N = new Float32Array(d.n * 3);
    for (let i = 0; i < d.n; i++) { for (let c = 0; c < 3; c++) P[i * 3 + c] = d.lo[c] + q[i * 3 + c] / 65535 * (d.hi[c] - d.lo[c]); let x = e[i * 2] / 127, y = e[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = Math.hypot(x, y, z) || 1; N.set([x / l, y / l, z / l], i * 3); }
    // painted lines and cloth edges keep two copies of a point; one is enough from far away
    const mt = raw(d.mt), first = new Map(), T = unzip(d.idx, d.t).map((v) => { const key = `${q[v * 3]},${q[v * 3 + 1]},${q[v * 3 + 2]},${mt[v]}`; if (!first.has(key)) first.set(key, v); return first.get(key); }), whole = []; for (let t = 0; t < T.length; t += 3) if (T[t] !== T[t + 1] && T[t + 1] !== T[t + 2] && T[t] !== T[t + 2]) whole.push(T[t], T[t + 1], T[t + 2]);
    const I = simplify(P, N, whole, ERR, BEND); d.ft = I.length; d.far = zip(I); say.push(`${d.t / 3} > ${I.length / 3}`);
  }
  const out = `${text.slice(0, at)} ${JSON.stringify(D)};\n`; writeFileSync(file, out); console.log(`${name}: ${say.join(', ')}, ${(out.length / 1e6).toFixed(2)} MB`);
}
if (process.argv[1]?.endsWith('far.mjs')) process.argv.slice(2).filter((a) => a[0] !== '-').forEach(lighten);
