// One human figure for the whole cast. Heroes change its measurements, never its construction.
import { S, C, abs, min, max, hypot, sqrt, PI, atan2, clamp, lerp, sm, bell, smin, smax, noise, fbm, ridge, boxed, grow, ball, ell, cone, slab, ring, strand, curve, union, mirror, place, lofted, cut, only, shell } from './lib.mjs';
export const ARM = 0.85, LEG = 0.1, SHOULDER = 1.54, HIP = 0.89, HEAD = 1.62; // how limbs are held while sculpting, and joint heights
export const BONES = ['root', 'torso', 'head', 'armL', 'foreL', 'handL', 'fingL', 'armR', 'foreR', 'handR', 'fingR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

export function figure(o) {
  const F = { sx: 0.17, hx: 0.098, arm: 1, leg: 1, hand: 1, neck: 0.05, ease: [-0.035, 0.085], bend: [0.05, -0.1], fork: [-0.012, 0.04], skull: [0, 0.13, 0.012], ...o };
  F.armAt = (f, i = 1) => place(f, [F.sx, SHOULDER, 0], ARM, i);
  F.legAt = (f, i = 1) => place(f, [F.hx, HIP, 0], LEG, i);
  F.both = (f) => mirror(f);
  F.arms = (f) => mirror(F.armAt(f)); F.legs = (f) => mirror(F.legAt(f));
  F.armLocal = (x, y, z) => { x = abs(x) - F.sx; y -= SHOULDER; const c = C(ARM), s = S(ARM); return [x * c + y * s, -x * s + y * c, z]; };
  F.legLocal = (x, y, z) => { x = abs(x) - F.hx; y -= HIP; const c = C(LEG), s = S(LEG); return [x * c + y * s, -x * s + y * c, z]; };
  // How much each bone moves a point. `part` narrows it down for loose cloth.
  F.weigh = (part = '') => (x, y, z) => {
    const w = new Array(17).fill(0), L = x > 0, [, ay, az] = F.armLocal(x, y, z), [ax] = F.armLocal(x, y, z), t = -ay, r = hypot(ax, az);
    let arm = sm(...(part === 'jacket' ? F.ease : [-0.035, 0.085]), t) * sm(...(part === 'jacket' && F.bell ? [lerp(F.reach, F.bell[0], sm(0.04, 0.2, t)), lerp(F.near, F.bell[1], sm(0.04, 0.2, t))] : [F.reach || 0.19, F.near || 0.1]), r) * sm(SHOULDER - 0.3, SHOULDER - 0.16, y + max(0, abs(x) - F.sx)); if (part === 'arm') arm = max(arm, sm(0.0, 0.1, t)); if (part === 'torso' || part === 'skirt' || part === 'legs') arm = 0;
    const fore = sm(...(F.elbow || [0.25, 0.37]), t), hand = sm(0.595, 0.655, t), fing = part === 'hand' ? sm(0.715, 0.75, t) * sm(0.055, 0.035, az * F.hand ** -1) : 0, k = L ? 0 : 4;
    w[3 + k] = arm * (1 - fore); w[4 + k] = arm * fore * (1 - hand); w[5 + k] = arm * fore * hand * (1 - fing); w[6 + k] = arm * fore * hand * fing;
    const rest = 1 - arm, head = part === 'skirt' || part === 'legs' ? 0 : sm(1.6, 1.68, y); w[2] = rest * head; let body = rest * (1 - head);
    if (part === 'skirt') {
      const top = F.belt || 1.0, len = top - (F.hem || 0.75), u = clamp((top - y) / len), leg = sm(0.05, 0.75, u) * (F.sway || 0.72), side = sm(-0.13, 0.13, x), shin = F.hem < 0.5 ? sm(0.55, 0.2, y) * 0.55 : 0;
      w[11] = body * leg * side * (1 - shin); w[12] = body * leg * side * shin; w[14] = body * leg * (1 - side) * (1 - shin); w[15] = body * leg * (1 - side) * shin; body *= 1 - leg; w[1] = body * 0.6; w[0] = body * 0.4; return w;
    }
    const [, ly] = F.legLocal(x, y, z), leg = part === 'torso' ? 0 : (part === 'legs' && F.lap ? lerp(sm(...F.bend, ly), sm(...F.lap, ly), sm(-0.05, 0.07, z)) : sm(...(part === 'legs' ? F.bend : [0.05, -0.1]), ly)) * sm(...(part === 'legs' ? F.fork : [-0.012, 0.04]), abs(x) + max(0, -ly - 0.06) * 0.6), knee = sm(-0.33, -0.47, ly), foot = part === 'foot' ? 1 : sm(-0.715, -0.765, ly), q = L ? 0 : 3;
    w[11 + q] += body * leg * (1 - knee); w[12 + q] += body * leg * knee * (1 - foot); w[13 + q] += body * leg * knee * foot; body *= 1 - leg;
    const up = sm(0.93, 1.1, y); w[1] += body * up; w[0] += body * (1 - up); return w;
  };
  F.on = (bone) => () => ({ [typeof bone === 'string' ? B[bone] : bone]: 1 });
  F.side = (n) => (x) => ({ [B[n + (x > 0 ? 'L' : 'R')]]: 1 });
  // ---- bare anatomy, used directly for skin and as the form under every garment
  const m = F.arm, g = F.leg;
  F.upperArm = union([cone([0, 0, 0], [0, -0.31, 0], 0.05 * m, 0.036 * m), ell([0.006, -0.035, 0], [0.056 * m, 0.075, 0.058 * m]), ell([-0.004, -0.17, 0.014], [0.034 * m, 0.085, 0.032 * m]), ell([0, -0.16, -0.018], [0.034 * m, 0.09, 0.03 * m])], 0.03);
  F.foreArm = union([cone([0, -0.3, 0], [0, -0.63, 0], 0.036 * m, 0.0225 * m), ell([0.005, -0.38, 0.006], [0.036 * m, 0.082, 0.04 * m]), ell([0, -0.315, -0.02], [0.022 * m, 0.03, 0.022 * m]), ell([0, -0.62, 0], [0.021 * m, 0.03, 0.028 * m])], 0.03);
  F.thigh = union([cone([0, 0.0, 0], [0, -0.4, 0.004], 0.085 * g, 0.052 * g), ell([0, -0.15, 0.022], [0.062 * g, 0.16, 0.06 * g]), ell([0, -0.14, -0.03], [0.055 * g, 0.15, 0.05 * g])], 0.03);
  F.calf = union([cone([0, -0.4, 0.004], [0, -0.78, -0.004], 0.05 * g, 0.03 * g), ell([0, -0.52, -0.024], [0.045 * g, 0.1, 0.042 * g]), ell([0, -0.4, 0.026], [0.035 * g, 0.04, 0.03 * g])], 0.03);
  F.torso = union([lofted(F.rows), mirror(cone(...(F.yoke || [[0.05, 1.575, -0.02], [F.sx - 0.01, SHOULDER - 0.006, -0.004], 0.04 * m, 0.05 * m]))), ...(F.extra || [])], 0.05);
  F.hand_ = hand(F.hand, F.pose);
  return F;
}

// Hanging hand: palm to the body, thumb forward, fingers loosely curled. Origin is the wrist.
// slim narrows palm and fingers, web closes the gaps between their roots, knuckle is the size of the first joint, long stretches the fingers, taper draws the tips to a point, even lists the finger's width at root, joints and tip and keeps the joints from swelling, fingers and thumb replace their measurements, pads adds flesh to the palm.
function hand(s = 1, o = {}) {
  const L = [], P = (x, y, z) => [x * s, y * s, z * s], curl = o.curl ?? 0.2, sl = o.slim || 1, lo = o.long || 1, tp = o.taper || 0.09, jn = o.join || 0.0075;
  L.push(ell(P(0, -0.052, 0.002), [0.0155 * s * sl, 0.05 * s, 0.04 * s * sl]), ell(P(-0.008 * sl, -0.045, 0.024 * sl), [0.014 * s * sl, 0.034 * s, 0.018 * s * sl], 0.25), ell(P(-0.006 * sl, -0.05, -0.022 * sl), [0.013 * s * sl, 0.038 * s, 0.016 * s * sl]), cone(P(0, o.up || 0.02, 0), P(0, -0.03, 0.001), 0.023 * s * (o.wrist || 1), 0.022 * s * (o.wrist || 1)));
  (o.fingers || [[0.0295, 0.079, 0.0098, 0.13], [0.0102, 0.088, 0.0102, 0.03], [-0.0095, 0.082, 0.0098, -0.06], [-0.028, 0.064, 0.0085, -0.17]]).forEach(([z, len, r, fan], k) => {
    let q = [0.001, -0.086 + abs(k - 1) * -0.0015 + (k === 3 ? 0.006 : 0), z * sl], a = curl * 0.5 + k * 0.05; const part = [0.47, 0.31, 0.24]; len *= lo; r *= sl;
    const B = [], w = o.even;
    L.push(ball(P(...q), r * (o.knuckle || 1.12) * s));
    part.forEach((f, j) => { const n = [q[0] - S(a) * len * f, q[1] - C(a) * len * f * C(fan), q[2] + S(fan) * len * f]; if (w) B.push(cone(P(...q), P(...n), r * w[j] * s, r * w[j + 1] * s)); else L.push(cone(P(...q), P(...n), r * (1 - j * tp) * s, r * (1 - 0.7 * tp / 0.09 * 0.1 - j * tp) * s)); q = n; a += curl * (1.5 + k * 0.2); });
    if (w) L.push(union(B, 0.0012 * s));
  });
  if (o.web) L.push(ell(P(0, -0.077, 0.001), [0.009 * s, 0.0125 * s, 0.034 * s * sl])); // fills in between the finger roots
  for (const [c, r, tilt] of o.pads || []) L.push(ell(P(...c), P(...r), tilt || 0));
  if (o.thumb) { L.push(union(o.thumb.slice(1).map((b, i) => { const a = o.thumb[i]; return cone(P(...a), P(...b), a[3] * s, b[3] * s); }), 0.002 * s)); return union(L, jn * s); }
  const t = [[-0.002, -0.022, 0.026 * sl], [-0.012, -0.047, 0.047 * sl], [-0.017, -0.073, 0.0585 * sl], [-0.022, -0.096 - (lo - 1) * 0.05, 0.062 * sl]];
  L.push(cone(P(...t[0]), P(...t[1]), 0.0155 * s * sl, 0.0125 * s * sl), cone(P(...t[1]), P(...t[2]), 0.012 * s * sl, 0.0105 * s * sl), cone(P(...t[2]), P(...t[3]), 0.0107 * s * sl, 0.0085 * s * sl));
  return union(L, jn * s);
}

// ---- cloth. Each returns how far to push the surface out, given the turn around a limb or body and the height.
export const pleats = (y0, reach, n, amp, seed = 0) => (a, y) => { const u = (y0 - y) / reach, k = u < 0 ? 0 : u < 1 ? sm(0, 0.25, u) : 1; return amp * k * (ridge(S(a * n + noise(a * 1.7 + seed, y * 5, seed) * 1.6), 2) - 0.4) * (0.55 + 0.45 * noise(a * 2 + seed, 3, 1)); };
export const gather = (y0, wide, n, amp, seed = 0) => (a, y) => amp * exp1((y - y0) / wide) * (ridge(S(a * n + noise(a * 3, y * 9, seed) * 1.9 + seed), 1.8) - 0.4);
export const stack = (y0, wide, step, amp, seed = 0, tilt = 0.012) => (a, y) => amp * exp1((y - y0) / wide) * (ridge(S((y + tilt * S(a + seed) + 0.011 * noise(a * 1.6 + seed, y * 14, seed)) / step * PI * 2), 2) - 0.35) * (0.6 + 0.4 * noise(a * 1.3, y * 9, seed + 4));
export const drape = (dx, dy, freq, amp, seed = 0) => (a, y, x, z) => { const q = (x * dx + y * dy) * freq + noise(x * 6 + seed, y * 5, z * 6) * 1.7; return amp * (ridge(S(q), 2.4) - 0.3) * (0.5 + 0.5 * noise(x * 7, y * 5 + seed, z * 7)); };
const exp1 = (t) => Math.exp(-t * t);
export const folds = (...L) => (a, y, x, z) => { let d = 0; for (const f of L) d += f(a, y, x, z); return d; };

// Boot in the hanging leg's space: knee at -.4, ankle at -.76, sole at -.86.
export function boot(o = {}) {
  const w = o.w || 1, top = o.top || -0.55, K = -0.76, l = o.long || 1;
  const shaft = lofted([[K - 0.03, 0.041 * w, 0.055 * w, 0.004], [K + 0.03, 0.043 * w, 0.052 * w, -0.002], [K + 0.09, 0.05 * w, 0.056 * w, -0.008], [top - 0.02, 0.063 * w, 0.069 * w, -0.012], [top, 0.066 * w, 0.072 * w, -0.012]], { disp: stack(K + 0.035, 0.05, 0.034, 0.0055, 2) });
  const foot = union([ell([0, K - 0.045, -0.026], [0.04 * w, 0.052, 0.05]), cone([0, K - 0.005, 0.0], [0, K - 0.055, 0.09 * l], 0.043 * w, 0.034 * w), ell([0.004, K - 0.066, 0.105 * l], [0.05 * w, 0.036, 0.075 * l]), ell([0, K - 0.066, 0.15 * l], [0.042 * w, 0.032, 0.052 * l])], 0.035);
  const floor = (x, y) => K - 0.09 - y; // the sole takes over here
  const outline = union([ell([0, K - 0.09, -0.026], [0.047 * w, 0.2, 0.058]), ell([0.003, K - 0.09, 0.055 * l], [0.045 * w, 0.2, 0.1 * l]), ell([0.004, K - 0.09, 0.118 * l], [0.056 * w, 0.2, 0.086 * l])], 0.04);
  const sole = boxed((x, y, z) => smax(outline(x, K - 0.09, z), max(y - (K - 0.076), K - 0.1 + (z > 0.01 && z < 0.055 ? 0.006 : 0) - y), 0.006), [-0.08 * w, K - 0.11, -0.1, 0.08 * w, K - 0.07, 0.22 * l]);
  return { upper: only(union([shaft, foot], 0.035), floor, 0.004, [-0.09 * w, K - 0.1, -0.1, 0.09 * w, top + 0.01, 0.22 * l]), sole, cuff: lofted([[top - 0.035, 0.066 * w, 0.072 * w, -0.012], [top - 0.012, 0.0735 * w, 0.08 * w, -0.012], [top + 0.012, 0.0735 * w, 0.08 * w, -0.012], [top + 0.018, 0.069 * w, 0.075 * w, -0.012]]), K };
}

// ---- head, in its own space: eyes near y 0, chin at -.13, face to +z. Sculpted with eyes and mouth open; expressions close them.
// One smooth head after anime proportions: eyes a little under half height, nose tip a quarter up from the chin, mouth halfway between.
// Eyes, brows and mouth are drawn on it (js/models/anime.js), so the sculpt only carries the planes.
export function head(o = {}) {
  // `own`: a head asked for without a jaw setting is Suri's; the finer profile, jaw and ears below are hers alone.
  const own = o.jaw === undefined, pick = (a, b) => (own ? a : b);
  const j = o.jaw || 1, ch = o.chin || 1, ck = o.cheek || 1, n = { w: 1, out: 1, ...o.nose };
  const jw = (y, v) => v * lerp(1, j, sm(0, -0.05, y)) * lerp(1, ch, sm(-0.06, -0.095, y)) * (1 + (ck - 1) * bell(y, -0.036, 0.024));
  // Cute anime head: smooth receding profile, soft full cheeks with slight cheek-to-jaw angle into a small rounded U-chin.
  const mask = lofted(own ? [
    [-0.0934, 0.0044, 0.0050, 0.0588, 2.02], [-0.0914, 0.0100, 0.0098, 0.0584, 2.02],
    [-0.0876, 0.0184, 0.0162, 0.0557, 2.02], [-0.0804, 0.0332, 0.0262, 0.0462, 2.00],
    [-0.0695, 0.0506, 0.0450, 0.0262, 1.98], [-0.0565, 0.0634, 0.0560, 0.0168, 1.94],
    [-0.0420, 0.0726, 0.0628, 0.0124, 1.88], [-0.0200, 0.0732, 0.0728, 0.0070, 1.78],
    [-0.0020, 0.0738, 0.0784, 0.0043, 1.82], [0.0300, 0.0755, 0.0830, 0.0030, 2.02],
    [0.0600, 0.0700, 0.0820, -0.0010, 2.05],
  ].map(([y, w, d, z, e]) => [y, jw(y, w), d, z, e]) : [
    [-0.0938, 0.0038, 0.0042, 0.0566, 2.02], [-0.0918, 0.0092, 0.0086, 0.0562, 2.02],
    [-0.0880, 0.0174, 0.0150, 0.0534, 2.02], [-0.0804, 0.0316, 0.0246, 0.0448, 2.00],
    [-0.0695, 0.0494, 0.0446, 0.0258, 1.98], [-0.0565, 0.0620, 0.0560, 0.0168, 1.94],
    [-0.0420, 0.0718, 0.0628, 0.0124, 1.88], [-0.0200, 0.0732, 0.0732, 0.0072, 1.78],
    [-0.0020, 0.0738, 0.0790, 0.0045, 1.82], [0.0300, 0.0755, 0.0830, 0.0030, 2.02],
    [0.0600, 0.0700, 0.0820, -0.0010, 2.05],
  ].map(([y, w, d, z, e]) => [y, jw(y, w), d, z, e]), {});
  // Mandible corner tucked inside front jaw width so front silhouette stays tapered while side view shows a soft feminine corner below the ear.
  const jawAngle = mirror(ell([0.040, -0.0615, -0.011], [0.015, 0.0155, 0.018], 0.06, 0.08));
  const neck = cone([0, -0.05, -0.034], [0, -0.2, -0.044], 0.038 * (o.neck || 1), 0.043 * (o.neck || 1));
  const rawHead = union([ell([0, 0.034, -0.016], [0.0775, 0.093, 0.096]), ell([0, 0.03, 0.012], [0.0715, 0.076, 0.0720]), mask, jawAngle], 0.0125);
  // Lifted jawline underside (5-8% higher behind chin) running cleanly back to a soft corner below the ear (z ~ -0.013, y ~ -0.069), then turning smoothly up toward the earlobe.
  const jawCut = (x, y, z) => {
    const k = sm(-0.040, -0.018, z);
    const back = clamp(0.058 - z, 0, 0.095);
    const lift = 0.0072 * sm(0.056, 0.016, z);
    const turn = 0.5 * ((-0.013 - z) + sqrt((-0.013 - z) ** 2 + pick(0.00070, 0.00010)));
    const yj = -0.0938 + lift + pick(0.165, 0.215) * back + 1.55 * turn + pick(0.0085, 0.0040) * (x / 0.045) ** 2;
    return (yj - y) * 0.90 * k - (1 - k) * 0.05;
  };
  const slim = (X, y) => (own ? X * (1 + 0.06 * sm(-0.03, -0.085, y) + 0.074 * bell(y, -0.079, 0.0165)) : X); // tapers the cheeks into a smaller chin
  const headForm = (X, y, z) => smax(rawHead(slim(X, y), y, z), jawCut(abs(X), y, z), pick(0.0095, 0.0062));
  const base = (X, y, z) => smin(headForm(X, y, z), neck(X, y, z), pick(0.0200, 0.0078));
  const surf = (x, y) => { let z = 0.13; for (let i = 0; i < 45; i++) { const d = base(x, y, z); if (d < 1e-5) break; z -= d * 0.8; } return z; };
  // Delicate concave anime nose bridge (hiding the far eye at -1.5), cute rounded tip, and smooth gentle steps nose-lip-chin.
  const nt = surf(0, -0.0346) + pick(0.0102, 0.0084) * n.out;
  const nose = own ? union([
    // A straight clear bridge running down to a small smooth wedge; the tip is the furthest point of the outline.
    cone([0, -0.0135, surf(0, -0.0135) - 0.0092], [0, -0.0225, surf(0, -0.0225) - 0.0058], 0.0078, 0.0068),
    cone([0, -0.0225, surf(0, -0.0225) - 0.0058], [0, -0.0312, nt - 0.0064], 0.0068, 0.0052),
    ell([0, -0.0330, nt - 0.0040], [0.0048, 0.0032, 0.0041], -0.42),
    ell([0, -0.0362, nt - 0.0088], [0.0062, 0.0024, 0.0056], -0.36),
  ], 0.0070) : union([
    cone([0, -0.0115, surf(0, -0.0115) - 0.0032], [0, -0.0238, surf(0, -0.0238) - 0.0028], 0.0040 * n.w, 0.0034 * n.w),
    cone([0, -0.0238, surf(0, -0.0238) - 0.0028], [0, -0.0342, nt - 0.0036], 0.0034 * n.w, 0.0037 * n.w),
    ell([0, -0.0346, nt - 0.0038], [0.0048 * n.w, 0.0031, 0.0044], -0.22),
  ], 0.0048);
  const upLip = ell([0, -0.0574, surf(0, -0.0574) + pick(-0.0004, 0.0010)], [0.0138, pick(0.0032, 0.0034), 0.0036], 0.12);
  const loLip = ell([0, -0.0658, surf(0, -0.0658) + pick(-0.0009, 0.0003)], [0.0120, 0.0034, 0.0034], -0.10);
  const mz = surf(0, -0.0618), under = surf(0, -0.0742), ez = surf(0.036, -0.0145);
  // Suri's ear: a flat shell with one clean rim running all the way round, a hollow inside it and a single fold. Sized about the earring so the hoop still hangs from the lobe.
  let earShade = null;
  const herEar = (() => {
    const K = 0.90, at = [0.0790, -0.0500, -0.0105], c = [0.0786, -0.0262, -0.0140], cx = C(-0.16), sx = S(-0.16), cy = C(-0.30), sy = S(-0.30);
    const ep = (u, v, w) => { const y1 = v * cx - w * sx, z1 = v * sx + w * cx; return [c[0] + u * cy + z1 * sy, c[1] + y1, c[2] - u * sy + z1 * cy]; };
    const plate = ell(ep(-0.0010, 0.0005, 0), [0.0058, 0.0228, 0.0138], -0.16, -0.30);
    const rim = strand([[0.0060, 0.0118], [0.0165, 0.0098], [0.0226, 0.0010], [0.0180, -0.0094], [0.0060, -0.0132], [-0.0080, -0.0110], [-0.0190, -0.0040]].map(([v, w], i) => ep(i ? 0.0052 : 0.0010, v, w)), [0.0036, 0.0030], 28);
    const lobe = ell(ep(0.0006, -0.0208, 0.0018), [0.0050, 0.0068, 0.0068], -0.16, -0.30);
    const tragus = ell(ep(0.0034, -0.0050, 0.0116), [0.0034, 0.0056, 0.0034], -0.16, -0.30);
    const outer = union([plate, rim, lobe, tragus], 0.0030);
    // One smooth flat-floored hollow inside the rim; the fold and the opening are painted on it.
    const d = (x, y, z) => {
      const o = outer(x, y, z); if (o > 0.012) return o;
      const X = x - c[0], Y = y - c[1], Z = z - c[2], u = X * cy - Z * sy, q = X * sy + Z * cy, v = Y * cx + q * sx, w = q * cx - Y * sx;
      const well = smax((hypot((v - 0.0030) / 0.0172, (w - 0.0006) / 0.0098) - 1) * 0.0098, 0.0008 - u, 0.0020);
      return smax(o, -well, 0.0012);
    };
    // Painted shade for the ear (negative inside), in the same local coordinates: a dark fold following the rim, the opening, and the crease behind the ear.
    const poly = (P) => (v, w) => { let b = 1; for (let i = 0; i < P.length - 1; i++) { const [a0, a1, ra] = P[i], [b0, b1, rb] = P[i + 1], X = b0 - a0, Y = b1 - a1, t = clamp(((v - a0) * X + (w - a1) * Y) / (X * X + Y * Y)); b = min(b, hypot(v - a0 - X * t, w - a1 - Y * t) - lerp(ra, rb, t)); } return b; };
    const foldAt = poly([[0.0060, 0.0098, 0.0002], [0.0142, 0.0070, 0.0009], [0.0172, 0.0004, 0.0013], [0.0138, -0.0062, 0.0013], [0.0050, -0.0092, 0.0010], [-0.0040, -0.0090, 0.0002]]);
    const mouthAt = poly([[0.0066, -0.0008, 0.0002], [0.0020, -0.0008, 0.0022], [-0.0040, 0.0020, 0.0036], [-0.0088, 0.0036, 0.0008]]);
    earShade = (x, y, z) => {
      const ax = abs(x); if (ax < 0.052 || y < -0.06 || y > 0.012 || z > 0.02) return 0.02;
      const X = (ax - at[0]) / K + at[0] - c[0], Y = (y - at[1]) / K + at[1] - c[1], Z = (z - at[2]) / K + at[2] - c[2], u = X * cy - Z * sy, q = X * sy + Z * cy, v = Y * cx + q * sx, w = q * cx - Y * sx;
      if (u > -0.0040 && hypot(v / 0.0235, w / 0.0145) < 1) return K * min(foldAt(v, w), mouthAt(v, w));
      return u < 0 && z < c[2] ? max(base(ax, y, z) - 0.0030, whole(ax, y, z) - 0.0042 * sm(-0.050, -0.036, y)) : 0.02;
    };
    const whole = (x, y, z) => K * d(at[0] + (x - at[0]) / K, at[1] + (y - at[1]) / K, at[2] + (z - at[2]) / K);
    return whole;
  })();
  const ear = own ? herEar : ((c) => {
    // Crisp anime ear: bold raised helix rim, antihelix ridge with one deep clean inner fold line, and one deep compact concha shadow bowl.
    const cx = C(-0.16), sx = S(-0.16), cy = C(-0.42), sy = S(-0.42);
    const ep = (u, v, w) => { const y1 = v * cx - w * sx, z1 = v * sx + w * cx; return [c[0] + u * cy + z1 * sy, c[1] + y1, c[2] - u * sy + z1 * cy]; };
    const plate = ell(ep(-0.0028, 0.0, 0.0), [0.0064, 0.0226, 0.0136], -0.16, -0.42);
    // Raised outer helix rim standing proud of the inner ear.
    const rim = strand(
      [[0.0148, 0.0086], [0.0242, 0.0010], [0.0178, -0.0114], [0.0020, -0.0146], [-0.0140, -0.0098], [-0.0222, 0.0006]].map(([v, w]) => ep(0.0076, v, w)),
      [0.0042, 0.0034], 20
    );
    // Inner antihelix ridge separating the scapha fold line from the concha bowl.
    const anti = strand(
      [[0.0118, 0.0026], [0.0092, -0.0044], [-0.0010, -0.0062], [-0.0108, -0.0040]].map(([v, w]) => ep(0.0056, v, w)),
      [0.0032, 0.0028], 14
    );
    const lobe = ell([c[0] + 0.0012, c[1] - 0.0216, c[2] + 0.0034], [0.0056, 0.0076, 0.0070]);
    const tragus = ell(ep(0.0062, -0.0064, 0.0094), [0.0036, 0.0048, 0.0032], -0.16, -0.42);
    const outer = union([plate, rim, anti, lobe, tragus], 0.0018);
    // Deep narrow scapha fold groove tucked cleanly between the raised helix rim and antihelix ridge.
    const foldLine = strand(
      [[0.0174, 0.0024], [0.0160, -0.0064], [0.0050, -0.0098], [-0.0076, -0.0078]].map(([v, w]) => ep(0.0042, v, w)),
      [0.0035, 0.0029], 18
    );
    // Deep compact concha bowl behind the tragus for one clean anime shadow shape.
    const concha = ell(ep(0.0026, -0.0058, 0.0018), [0.0092, 0.0068, 0.0048], -0.16, -0.42);
    return cut(outer, union([concha, foldLine], 0.0004), 0.0004);
  })([0.0775, -0.026, -0.014]);
  const f = (X, y, z) => {
    const x = abs(X); let d = base(X, y, z);
    if (z > 0.020) {
      // Smooth orbital sweep + subtle bridge concavity (keeping the nose bridge proud enough to hide the far eye at -1.5).
      d = smax(d, -ell_([x - 0.036, y + 0.0145, z - ez - pick(0.0068, 0.0052)], [0.027, 0.0180, 0.0124]), 0.013);
      d = smin(d, nose(X, y, z), pick(0.0110, 0.0092));
      d = smin(d, upLip(X, y, z), 0.0068);
      d = smin(d, loLip(X, y, z), 0.0068);
      d = smax(d, -ell_([x, y + 0.0618, z - mz - 0.0034], [0.0126, 0.0015, 0.0024]), 0.0046);
      d = smax(d, -(hypot(x * 0.56, y + 0.0742, z - under - 0.0042) - pick(0.0038, 0.0032)), 0.0076);
    }
    return min(smin(d, ear(x, y, z), 0.0048), 9);
  };
  f.box = [-0.1, -0.2, -0.125, 0.1, 0.135, 0.13];
  return { f, solid: f, earShade, skull: boxed((x, y, z) => min(base(x, y, z), 1), f.box) };
}
const ell_ = (p, r) => (hypot(p[0] / r[0], p[1] / r[1], p[2] / r[2]) - 1) * min(r[0], r[1], r[2]);
// Hair that hugs the skull: grooves run from the hairline towards `to`.
export const scalp = (skull, thick, line, o = {}) => boxed((x, y, z) => {
  const d = skull(x, y, z) - thick * (o.amount ? o.amount(x, y, z) : 1); if (d > 0.03) return d; let g = 0; if (o.to) { const t = o.to(x, y, z), l = hypot(t[0], t[1], t[2]), ax = t[0] / l, ay = t[1] / l, az = t[2] / l, X = x - t[0], Y = y - t[1], Z = z - t[2], h = hypot(ay, ax) || 1, ux = ay / h, uy = -ax / h, a = atan2(X * ux + Y * uy, X * (-uy * az) + Y * (ux * az) + Z * (ax * uy - ay * ux)); g = (o.groove || 0.003) * (ridge(S(a * (o.n || 24) + noise(x * 30, y * 30, z * 30) * 0.8), 0.7) - 0.6); }
  return smax(d - g, line(x, y, z), 0.006);
}, grow(skull.box, 0.03));
