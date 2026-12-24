'use strict';

// Hand-drawn anime faces for the sculpted heroes. Units are metres on the head: x to the side, y up, 0 at eye height.
const ANIME = (() => {
const PI = Math.PI, N = 1024, SPAN = 0.18, TOP = 0.05;
const MOOD = { // lid: open amount, inn: inner lid drop, sq: lower lid lift, brow: [height, slant], mouth
  calm: { lid: 0.99, brow: [-0.0010, 0.11], mouth: 'smile' },
  soft: { lid: 0.86, sq: 0.22, brow: [0.0002, 0.04], mouth: 'smile2' },
  happy: { lid: 0, up: 1, brow: [0.0086, -0.02], mouth: 'laugh', blush: 1.45 },
  fierce: { lid: 0.96, inn: 0.16, sq: 0.16, brow: [-0.0070, 0.56], bth: 1.54, furrow: 1, mouth: 'grin' },
  shout: { lid: 0.98, inn: 0.30, sq: 0.14, brow: [-0.0052, 0.48], bth: 1.34, furrow: 1, mouth: 'shout' },
  sad: { lid: 0.70, sq: 0.24, brow: [0.0048, -0.58], pinch: 1, mouth: 'sad', gloss: 1 },
  shut: { lid: 0, brow: [0.0008, 0.0], mouth: 'smile0' },
  blink: { lid: 0, brow: [-0.0004, 0.02], mouth: 'smile' },
  half: { lid: 0.45, brow: [0.0, 0.02], mouth: 'smile' },
  ouch: { lid: 0, wince: 1, brow: [-0.0044, 0.42], furrow: 1, mouth: 'ouch' },
};
// F.moods holds one hero's own version of a mood. `far` (0 to 1) draws brows, mouth and nose heavier, for the small copies used at a distance.
function draw(F, mood, far = 0) {
  // 'sad-blink' and 'sad-half' are the sad face with its eyes closing, so a blink keeps the brows and mouth
  const [name, lids] = mood.split('-'), m = { ...(MOOD[name] || MOOD.calm), ...F.moods?.[name] }, c = document.createElement('canvas');
  // 'calm-side' and 'fierce-side' are for a camera well to one side: the same face with a mouth that still reads there
  const side = lids === 'side'; if (side) Object.assign(m, m.side);
  if (lids && !side) Object.assign(m, { lid: lids === 'half' ? 0.45 : 0, inn: 0, out: 0, sq: 0, gloss: 0 });
  c.width = c.height = N;
  const x = c.getContext('2d'), k = N / SPAN;
  x.setTransform(k, 0, 0, -k, N / 2, TOP * k);
  x.lineCap = x.lineJoin = 'round';
  const e = { x: 0.0326, y: -0.0145, w: 1, h: 1, tilt: 0.0045, lash: 1, wing: 1, iris: 1, ...F.eye };
  const ink = F.ink || '#1d0d16', W = 0.0218 * e.w, line = F.line || 'rgba(78,28,20,.82)';
  const warm = F.blushC || '220,74,50', shade = F.shadeC || '112,38,24';

  const soft = (a, b, rx, ry, col, o, rot = 0) => {
    x.save(); x.translate(a, b); x.rotate(rot); x.scale(rx, ry);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${col},${o})`); g.addColorStop(0.55, `rgba(${col},${o * 0.58})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
  };
  const bez = (pts, t) => {
    const [a, b, q, d] = pts, u = 1 - t;
    return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * q[i] + t * t * t * d[i]);
  };
  const cutOf = (pts, a, b) => { // the piece of a curve from a to b, as a curve
    const d = (t) => [0, 1].map((i) => 3 * ((1 - t) ** 2 * (pts[1][i] - pts[0][i]) + 2 * t * (1 - t) * (pts[2][i] - pts[1][i]) + t * t * (pts[3][i] - pts[2][i]))), P = bez(pts, a), Q = bez(pts, b), u = d(a), v = d(b), k = (b - a) / 3;
    return [P, [P[0] + u[0] * k, P[1] + u[1] * k], [Q[0] - v[0] * k, Q[1] - v[1] * k], Q];
  };
  const taper = (pts, w, col) => {
    const L = [], R = [], n = 30;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = bez(pts, t), q = bez(pts, Math.min(1, t + 0.01)), o = bez(pts, Math.max(0, t - 0.01));
      const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, h = w(t) / 2;
      L.push([p[0] - dy / l * h, p[1] + dx / l * h]); R.unshift([p[0] + dy / l * h, p[1] - dx / l * h]);
    }
    x.fillStyle = col; x.beginPath(); for (const p of [...L, ...R]) x.lineTo(...p); x.closePath(); x.fill();
  };

  const flat = (P, col, o) => { x.fillStyle = `rgba(${col},${o})`; x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[0] + q[0]) / 2000, b = (p[1] + q[1]) / 2000; i ? x.quadraticCurveTo(p[0] / 1000, p[1] / 1000, a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); }; // a smooth flat shape, corners in millimetres
  // Crisp painted shadow, as in the title art: under the fringe, following the curls, and a narrow one inside the far jaw.
  if (F.fringe) {
    const smooth = (P) => { x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[0] + q[0]) / 2, b = (p[1] + q[1]) / 2; i ? x.quadraticCurveTo(...p, a, b) : x.moveTo(a, b); }); x.closePath(); };
    x.fillStyle = `rgba(${F.shadow},${F.shadowA})`;
    x.save(); x.translate(...F.fringeAt); smooth(F.fringe.map(([a, b]) => [a / 1000, b / 1000])); x.fill(); x.restore();
    if (!side) x.fillStyle = `rgba(${F.shadow},${F.shadowA * 0.80})`, smooth(F.jawShade.map(([a, b]) => [a / 1000, b / 1000])), x.fill(); // from the side the light draws the jaw shadow by itself
  }

  for (const [P, o] of F.planes || []) flat(P, F.shadow, F.shadowA * o);

  // Soft warm blush spread gently across the nose bridge (at most half the previous nose redness).
  soft(0, -0.0332, 0.025, 0.0076, warm, (F.blush ?? 0.34) * 0.36 * (m.blush || 1));

  for (const s of [-1, 1]) {
    x.save(); x.scale(s, 1);
    // Warm cheek blush softly hugging under the outer eye and cheekbone (lifted on happy).
    soft(0.043, m.up ? -0.0295 : -0.0325, 0.0225, 0.0118, warm, (F.blush ?? 0.34) * (m.blush || 1), 0.14);

    // ---- eye geometry: sleek confident cat-almond arch, soft rounded lower lid, upswept outer corner, luminous amber iris
    const I = [e.x - W * 0.88, e.y - 0.0022 * e.h - e.tilt * 0.28];
    const O = [e.x + W * 1.02, e.y + 0.0032 * e.h + e.tilt * 0.98 - (m.pinch ? 0.0024 * e.h : 0)];
    const topY = 0.0138 * e.h, lowY = 0.0128 * e.h * (1 - (m.sq || 0) * 0.44);
    const lid = clamp(m.lid, 0, 1.1), inn = m.inn || 0;
    const shutY = e.y - lowY * 0.44;
    const ty = (v) => lerp(shutY - 0.001, v, lid);
    const T1 = [e.x + W * (e.t1 ? e.t1[0] : -(e.sharp || 0.58)), ty(e.y + topY * ((e.t1 ? e.t1[1] : 1.06) - inn * 0.88))];
    const T2 = [e.x + W * (e.t2 ? e.t2[0] : 0.34), ty(e.y + topY * ((e.t2 ? e.t2[1] : 1.32) - (m.out || 0)))];
    const push = m.furrow && (m.sq || 0) > 0.15 ? 0.0009 * e.h : 0;
    const B1 = [e.x + W * 0.50, e.y - lowY * 0.96 + push];
    const B2 = [e.x - W * 0.50, e.y - lowY * 1.00 + push * 1.05];
    const Ii = [I[0], lerp(shutY + 0.0022, I[1], lid)];
    const Oo = [O[0], lerp(shutY + 0.0054, O[1], lid)];

    if (lid > 0.2) {
      // Soft warm eyeshadow tint along the upper lid.
      soft(e.x + 0.003, e.y + topY * 0.86, W * 1.1, 0.0072, shade, 0.34, 0.14);
      x.save();
      x.beginPath(); x.moveTo(...Ii); x.bezierCurveTo(...T1, ...T2, ...Oo); x.bezierCurveTo(...B1, ...B2, ...Ii); x.closePath();
      x.fillStyle = '#fcf4ea'; x.fill(); x.clip();

      // Subtle warm shading on sclera corners so white stays crisp and bright.
      soft(Ii[0], Ii[1] + 0.002, 0.0064, 0.0056, '168,94,76', 0.12);
      soft(Oo[0], Oo[1] - 0.002, 0.0068, 0.0060, '156,82,68', 0.12);

      // Luminous layered amber iris: upper ~30% tucked under the upper lid, bottom resting on lower lid, crisp eye white on both sides.
      const ix = e.x + 0.0002 + (F.gaze || 0), iy = e.y + (e.up ?? (m.furrow ? 0.0034 : 0.0042)) * e.h;
      const sc = mood === 'shout' ? 0.86 : 1;
      const rx = 0.0127 * e.iris * sc, ry = 0.0151 * e.h * e.iris * sc, C0 = F.iris;
      x.save(); x.translate(ix, iy); x.scale(rx, ry);
      const disc = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
      // Crisp dark outer limbal rim.
      disc(0, 0, 1, C0[3] || '#260b03');
      // Rich burnt-amber to glowing honey-amber iris base.
      const g = x.createLinearGradient(0, 0.88, 0, -0.92);
      g.addColorStop(0, C0[0]); g.addColorStop(0.48, C0[1]); g.addColorStop(1, C0[2]);
      disc(0, 0, 0.838, g);

      x.save(); x.beginPath(); x.arc(0, 0, 0.842, 0, TAU); x.clip();
      // Rich warm chestnut shadow across upper iris.
      const topSh = x.createLinearGradient(0, 0.92, 0, -0.06);
      topSh.addColorStop(0, 'rgba(48,12,2,.70)'); topSh.addColorStop(0.55, 'rgba(102,28,4,.32)'); topSh.addColorStop(1, 'rgba(136,46,6,0)');
      x.fillStyle = topSh; x.fillRect(-1, -1, 2, 2);
      // Warm luminous molten-amber crescent glow in the lower half.
      const g2 = x.createRadialGradient(0, -0.56, 0.04, 0, -0.56, 0.68);
      g2.addColorStop(0, C0[4] || 'rgba(255,180,26,.96)'); g2.addColorStop(0.56, 'rgba(242,130,12,.68)'); g2.addColorStop(1, 'rgba(212,92,6,0)');
      disc(0, -0.56, 0.70, g2);
      // Warm lower rim bounce arc for jewel-like anime depth.
      x.strokeStyle = 'rgba(255,220,96,.58)'; x.lineWidth = 0.075;
      x.beginPath(); x.arc(0, 0, 0.76, -PI * 0.82, -PI * 0.18); x.stroke();
      // Delicate warm radial iris striations + subtle amber inner halo around pupil.
      x.lineWidth = 0.036;
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * TAU;
        x.strokeStyle = i % 2 ? 'rgba(255,204,68,.16)' : 'rgba(84,24,4,.15)';
        x.beginPath(); x.moveTo(C(a) * 0.34, S(a) * 0.34); x.lineTo(C(a) * 0.82, S(a) * 0.82); x.stroke();
      }
      const ig = x.createRadialGradient(0, 0.03, 0.28, 0, 0.03, 0.56);
      ig.addColorStop(0, 'rgba(255,172,24,.30)'); ig.addColorStop(1, 'rgba(255,150,16,0)');
      disc(0, 0.03, 0.56, ig);
      x.restore();

      // Neat deep warm pupil with soft amber-brown halo.
      const pg = x.createRadialGradient(0, 0.03, 0.18, 0, 0.03, 0.40);
      pg.addColorStop(0, '#180603'); pg.addColorStop(0.68, 'rgba(38,11,4,.88)'); pg.addColorStop(1, 'rgba(72,22,4,0)');
      x.fillStyle = pg; x.beginPath(); x.ellipse(0, 0.03, 0.38, 0.42, 0, 0, TAU); x.fill();
      x.fillStyle = '#160502'; x.beginPath(); x.ellipse(0, 0.03, 0.27, 0.31, 0, 0, TAU); x.fill();
      x.restore();

      // Soft upper-lid cast shadow across sclera and top edge of iris.
      const sh = x.createLinearGradient(0, e.y + topY * 1.15 * lid, 0, e.y + topY * 0.15);
      sh.addColorStop(0, 'rgba(62,20,30,.52)'); sh.addColorStop(0.55, 'rgba(82,30,42,.22)'); sh.addColorStop(1, 'rgba(92,36,46,0)');
      x.fillStyle = sh; x.fillRect(e.x - 0.032, e.y - 0.032, 0.064, 0.064);

      // Crisp specular white catchlights kept on the same viewer-side of both eyes.
      x.fillStyle = '#ffffff';
      x.save(); x.translate(ix - s * rx * 0.34, iy + ry * 0.18); x.rotate(-s * 0.24);
      x.beginPath(); x.ellipse(0, 0, rx * 0.235 * (e.shine || 1), ry * 0.215 * (e.shine || 1), 0, 0, TAU); x.fill(); x.restore();
      x.fillStyle = 'rgba(255,255,255,.94)';
      x.beginPath(); x.ellipse(ix + s * rx * 0.35, iy - ry * 0.34, rx * 0.092 * (e.shine || 1), ry * 0.086 * (e.shine || 1), 0, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)';
      x.beginPath(); x.ellipse(ix + s * rx * 0.30, iy + ry * 0.25, rx * 0.068 * (e.shine || 1), ry * 0.062 * (e.shine || 1), 0, 0, TAU); x.fill();
      if (m.gloss) {
        x.fillStyle = 'rgba(255,255,255,.88)';
        x.beginPath(); x.ellipse(ix - s * rx * 0.14, iy - ry * 0.52, rx * 0.28, ry * 0.11, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(255,255,255,.72)';
        x.beginPath(); x.ellipse(ix + s * rx * 0.24, iy - ry * 0.58, rx * 0.14, ry * 0.075, 0, 0, TAU); x.fill();
      }
      x.restore();

      // Delicate thinner lower lash line + small lower lashes so the upper lash line dominates.
      const lowPts = [Oo, B1, B2, Ii];
      // `trueLid`: the lower line lies exactly on the lid edge.
      const lowLine = F.trueLid ? cutOf(lowPts, 0.70, 0.0) : [bez(lowPts, 0.68), bez(lowPts, 0.42), bez(lowPts, 0.18), [Oo[0] - 0.0001, Oo[1] - 0.0002]];
      taper(lowLine, (t) => 0.00145 * e.lash * S(PI * Math.min(1, t * 0.78 + 0.05)), ink);
      // Soft subtle inner-corner lower edge (no sharp dark triangle).
      const inLo = [bez(lowPts, 0.96), bez(lowPts, 0.86), bez(lowPts, 0.76), bez(lowPts, 0.66)];
      taper(inLo, (t) => 0.00065 * e.lash * S(PI * t), line);
      if (e.lash > 0.75) for (const [u, dx, dy] of [[0.26, 0.0019, -0.0012], [0.14, 0.0022, -0.0005]]) {
        const p = bez(lowPts, u);
        taper([p, [p[0] + dx * 0.45, p[1] + dy * 0.55], [p[0] + dx * 0.8, p[1] + dy * 0.9], [p[0] + dx, p[1] + dy]], (t) => 0.00095 * e.lash * (1 - t), ink);
      }
      // Subtle lower-lid push crease for sad / squinting / fierce cheek-lift moods.
      if (m.pinch || push > 0) {
        const lp0 = bez(lowPts, 0.76), lp1 = bez(lowPts, 0.52), lp2 = bez(lowPts, 0.28), lp3 = bez(lowPts, 0.12);
        if (push > 0) soft(e.x + 0.001, lp1[1] - 0.0044, W * 0.78, 0.0046, '255,216,184', F.fringe ? 0.09 : 0.22, 0.06);
        taper([[lp0[0], lp0[1] - 0.0025], [lp1[0], lp1[1] - 0.0030], [lp2[0], lp2[1] - 0.0026], [lp3[0], lp3[1] - 0.0019]], (t) => (push > 0 ? 0.00090 : 0.00095) * S(PI * t), push > 0 ? 'rgba(92,32,20,.56)' : line);
      }
      // Crisp delicate double-eyelid crease line.
      const f = F.fringe ? 0.0058 : 0.0043;
      taper([[Ii[0] + 0.0032, T1[1] - 0.0005 + f * 0.25], [T1[0] + 0.0050, T1[1] * 0.42 + (e.y + topY) * 0.58 * lid + f + (1 - lid) * T1[1] * 0.58], [T2[0], lerp(T1[1], T2[1], 0.8) + f * 0.74], [Oo[0] - 0.001, Oo[1] + f * 1.05]], F.fringe ? (t) => 0.0022 * S(PI * t ** 1.4) ** 0.8 : (t) => 0.0013 * S(PI * t), line);
    }

    const shutW = (t) => 0.0046 * e.lash * (0.10 + 0.90 * S(PI * t ** 1.45) ** 0.85);
    // ---- upper lash line (open, happy arc, curved anime wince, or peaceful shut)
    if (m.up) {
      // Joyful closed eyes pushed up by smiling cheeks, with soft raised lower-lid cheek curves.
      soft(e.x + 0.001, e.y - 0.0108, W * 0.88, 0.0068, '255,214,180', 0.26, 0.08);
      taper([[e.x - W * 0.90, e.y - 0.0044], [e.x - W * 0.42, e.y + 0.0126], [e.x + W * 0.48, e.y + 0.0134], [e.x + W * 1.02, e.y - 0.0012]], e.t1 ? shutW : (t) => 0.0052 * e.lash * (0.28 + 0.72 * S(PI * t) ** 0.62), ink);
      const w0 = [e.x + W * 0.84, e.y + 0.0014];
      taper([w0, [w0[0] + 0.0032, w0[1] - 0.0002], [w0[0] + 0.0058, w0[1] + 0.0016], [w0[0] + 0.0080, w0[1] + 0.0038]], (t) => 0.0032 * e.lash * (1 - t), ink);
      if (!m.cheeks) taper([[e.x - W * 0.46, e.y - 0.0082], [e.x - W * 0.12, e.y - 0.0036], [e.x + W * 0.26, e.y - 0.0034], [e.x + W * 0.62, e.y - 0.0070]], (t) => 0.00095 * S(PI * t), 'rgba(96,36,24,.56)');
      if (m.cheeks) {
        // Cheeks bunch up under the eyes: one short curved line pressed close under the lashes, warm colour below it.
        soft(e.x + 0.0040, e.y - 0.0142, W * 0.95, 0.0072, warm, 0.30, 0.12);
        taper([[e.x - W * 0.20, e.y - 0.0070], [e.x + W * 0.10, e.y - 0.0036], [e.x + W * 0.48, e.y - 0.0036], [e.x + W * 0.80, e.y - 0.0066]], (t) => 0.00155 * S(PI * t), 'rgba(110,40,24,.78)');
      }
    } else if (m.wince) {
      // Softly curved expressive anime wince: bold upper lash + thinner lower pinch + outer wing flick.
      soft(e.x, e.y - 0.001, W * 0.95, 0.007, shade, 0.24, 0.08);
      const cx = e.x - W * 0.68, cy = e.y - 0.0022;
      taper([[cx, cy], [e.x - W * 0.14, e.y + 0.0028], [e.x + W * 0.36, e.y + 0.0056], [e.x + W * 0.86, e.y + 0.0050]], (t) => 0.0046 * e.lash * (0.42 + 0.58 * S(PI * t) ** 0.7), ink);
      const w0 = [e.x + W * 0.68, e.y + 0.0050];
      taper([w0, [w0[0] + 0.003, w0[1] + 0.0005], [w0[0] + 0.0058, w0[1] + 0.002], [w0[0] + 0.0082, w0[1] + 0.0042]], (t) => 0.0028 * e.lash * (1 - t), ink);
      taper([[cx + 0.0004, cy - 0.0004], [e.x - W * 0.10, e.y - 0.0052], [e.x + W * 0.32, e.y - 0.0074], [e.x + W * 0.72, e.y - 0.0076]], (t) => 0.0026 * e.lash * (0.42 + 0.58 * S(PI * t) ** 0.75), ink);
      taper([[e.x - W * 0.2, e.y - 0.0112], [e.x + W * 0.12, e.y - 0.0108], [e.x + W * 0.42, e.y - 0.0104], [e.x + W * 0.66, e.y - 0.0112]], (t) => 0.00085 * S(PI * t), line);
    } else if (lid <= 0.2) {
      soft(e.x + 0.002, e.y + 0.001, W * 1.0, 0.0068, shade, 0.24, 0.10);
      taper([[e.x - W * 0.88, e.y - 0.0028], [e.x - W * 0.35, e.y - 0.0086], [e.x + W * 0.45, e.y - 0.0078], [e.x + W * 1.02, e.y - 0.0002]], e.t1 ? shutW : (t) => 0.0046 * e.lash * (0.25 + 0.75 * S(PI * t) ** 0.65), ink);
      const w0 = [e.x + W * 0.86, e.y - 0.0018];
      taper([w0, [w0[0] + 0.0032, w0[1] + 0.0002], [w0[0] + 0.0062, w0[1] + 0.002], [w0[0] + 0.0086, w0[1] + 0.004]], (t) => 0.0032 * e.lash * (1 - t), ink);
      taper([[e.x - W * 0.56, e.y + 0.0038], [e.x - W * 0.12, e.y + 0.0076], [e.x + W * 0.38, e.y + 0.0078], [e.x + W * 0.78, e.y + 0.0052]], (t) => 0.00095 * S(PI * t), line);
    } else {
      const wg = 0.0056 * e.wing;
      const lw = e.t1 ? (t) => 0.0070 * e.lash * (m.lash || 1) * (0.10 + 0.90 * Math.min(1, t * 1.25) ** 1.15) * (lid < 0.7 ? Math.min(1, 0.12 + (1 - t) * 3.2) : 1) : (t) => 0.0066 * e.lash * (0.12 + 0.88 * Math.min(1, t * 1.48)) * (1 - 0.28 * Math.max(0, t - 0.78) * 4.5);
      const up = 0.0014;
      taper([[Ii[0] - 0.0001, Ii[1] - 0.0001], [T1[0], T1[1] + up], [T2[0], T2[1] + up], [Oo[0] + 0.0016, Oo[1] + 0.0010]], lw, ink);
      if (e.t1) {
        // sharp inner corner, and a solid wedge where the lid meets the wing
        taper([[Ii[0] + 0.0022, Ii[1] + 0.0020], [Ii[0] + 0.0008, Ii[1] + 0.0004], [Ii[0] - 0.0008, Ii[1] - 0.0008], [Ii[0] - 0.0030, Ii[1] - 0.0016]], (t) => 0.0020 * (1 - t) ** 0.8, ink);
        taper([[Oo[0] - 0.0095, Oo[1] + 0.0050 * lid], [Oo[0] - 0.0040, Oo[1] + 0.0034], [Oo[0] + 0.0016, Oo[1] + 0.0030], [Oo[0] + 0.0066, Oo[1] + 0.0078]], (t) => 0.0056 * e.lash * (m.lash || 1) * clamp((lid - 0.4) / 0.45, 0, 1) * S(PI * (0.25 + 0.75 * t)) ** 0.9, ink);
      }
      // Clean upturned cat-eye wing, slightly finer at outer corner.
      const w0 = [Oo[0] - 0.0044, Oo[1] + 0.0020];
      taper([w0, [w0[0] + 0.0034, w0[1] + 0.0005], [w0[0] + 0.0068, w0[1] + wg * 0.56], [w0[0] + 0.0094 * (0.65 + 0.35 * e.wing), w0[1] + wg]], (t) => 0.0052 * e.lash * (1 - t) ** 0.78, ink);
      // Fine crisp upper lash flicks nestled smoothly above the wing.
      if (e.wing > 0.5) for (const [a, b, l] of [[-0.0040, 0.0044, 0.86], [-0.0080, 0.0066, 0.66]]) {
        const p = [Oo[0] + a, Oo[1] + b * (0.35 + 0.65 * lid)];
        taper([p, [p[0] + 0.0017, p[1] + 0.0006], [p[0] + 0.0033, p[1] + 0.0018 * l], [p[0] + 0.0046 * l, p[1] + 0.0036 * l]], (t) => 0.0019 * e.lash * (1 - t), ink);
      }
    }

    // ---- shapely confident anime brows: warm lifted inner ends at rest, clean tapered ends
    const B = { th: 1, arch: 1, y: 0, col: ink, len: 1, ...F.brow };
    const by = e.y + 0.0246 + B.y + m.brow[0] + (s > 0 ? m.cock || 0 : 0), sl = m.brow[1];
    const bx = m.bx ?? (m.pinch ? 0.0064 : m.furrow ? 0.0074 : 0.0102 + (e.x - 0.0354) * 0.6);
    const bl = 0.0456 * B.len;
    const at = (t, h) => { const px = bx + bl * t; return [px, by + h * B.arch + sl * (px - bx - bl * 0.46) * 0.78]; };
    const bPts = m.bow ? m.bow.map(([t, h]) => at(t, h)) : m.pinch
      ? [[bx - 0.0004, by + 0.0106], [bx + bl * 0.24, by + 0.0054], at(0.68, 0.0022), at(1, -0.0044)]
      : m.furrow
        ? [at(0, -0.0042), at(0.36, 0.0008), at(0.72, 0.0056), at(1, 0.0002)]
        : m.up
          ? [at(0, 0.0024), at(0.32, 0.0068), at(0.68, 0.0094), at(1, 0.0036)]
          : [at(0, 0.0022), at(0.32, 0.0052), at(0.66, 0.0088), at(1, 0.0038)];
    const bTh = 0.0049 * B.th * (m.bth || 1) * (1 + far * 0.30);
    const bPow = m.furrow ? 1.38 : 1.52;
    const bHead = m.furrow ? 0.08 : 0.12;
    // Softly rounded inner brow head (bolder on fierce like ref-face.png, refined at rest), tapering cleanly to a fine outer tip.
    // `wedge`: full from the inner end to the middle, then a long thin tail.
    if (B.wedge) taper(bPts, (t) => bTh * (t < 0.44 ? Math.min(1, t / 0.09) ** 0.7 * lerp(0.76, 1, t / 0.44) : (1 - (t - 0.44) / 0.56) ** 1.1), B.col);
    else taper(bPts, (t) => bTh * (t < bHead ? (m.furrow ? 0.32 : 0.22) + (m.furrow ? 0.68 : 0.78) * S(PI * 0.5 * (t / bHead)) : 1) * (1 - t ** bPow * 0.96), B.col);
    if (B.wedge); // no creases between her brows
    else if (m.furrow) {
      taper([[0.0038, by - 0.0078], [0.0050, by - 0.0060], [0.0058, by - 0.0044], [0.0062, by - 0.0030]], (t) => 0.00105 * S(PI * t), line);
    } else if (m.pinch) {
      taper([[0.0036, by + 0.0084], [0.0052, by + 0.0096], [0.0072, by + 0.0098], [0.0094, by + 0.0084]], (t) => 0.00085 * S(PI * t), line);
    }

    // Soft organic cheek freckles (gentle edge so they don't read as dark specks at distance).
    const dotC = F.dot || '104,40,20', dotA = F.dotA ?? 0.30;
    const freckle = (a, b, r) => {
      if (dotC.startsWith('rgba')) { x.fillStyle = dotC; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); return; }
      x.save(); x.translate(a, b); x.scale(r * 1.58, r * 1.46);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${dotC},${dotA})`); g.addColorStop(0.45, `rgba(${dotC},${dotA * 0.44})`); g.addColorStop(1, `rgba(${dotC},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    };
    (F.dots || []).forEach(([a, b, r], i) => {
      const ox = s > 0 ? (i % 2 ? 0.0009 : -0.0006) : 0, oy = s > 0 ? (i % 3 - 1) * 0.0006 : 0;
      freckle(a + ox, b + oy, r);
    });
    x.restore();
  }

  // Soft asymmetric freckles across the nose bridge.
  const dotC = F.dot || '104,40,20', dotA = F.dotA ?? 0.30;
  (F.noseDots || []).forEach(([a, b, r]) => {
    if (dotC.startsWith('rgba')) { x.fillStyle = dotC; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
    else {
      x.save(); x.translate(a, b); x.scale(r * 1.58, r * 1.46);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${dotC},${dotA})`); g.addColorStop(0.45, `rgba(${dotC},${dotA * 0.44})`); g.addColorStop(1, `rgba(${dotC},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    }
  });

  // ---- nose: one short curved line down one side of the tip, a small flat shadow under it, a faint warm tint above
  const ny = -0.0348;
  soft(0, ny + 0.0050, 0.0074, 0.0062, warm, 0.10);
  if (!F.fringe) { soft(0.0024, ny + 0.0088, 0.0018, 0.0074, shade, 0.13, -0.06); soft(0.0002, ny - 0.0024, 0.0052, 0.0014, shade, 0.44, 0.05); }
  if (F.fringe) {
    // Small angular tip: a reddened top, a shadow wedge below, a bent line down one side and a warm sliver of light outside it.
    const nw = 1 + far * 2.2, mm = (P) => P.map(([a, b]) => [a, b + ny * 1000]);
    flat(mm([[-4.6, 7.4], [-1.0, 9.8], [2.4, 8.6], [3.0, 5.2], [0.4, 3.6], [-3.6, 4.2]]), '196,70,38', 0.13);
    flat(mm([[4.6, 1.6], [2.2, 1.8], [-1.0, 0.8], [-4.4, -0.4], [-2.4, -2.2], [0.8, -3.2], [2.4, -2.2]]), F.shadow, 0.46);
    taper([[0.0036, ny + 0.0094], [0.0054, ny + 0.0060], [0.0066, ny + 0.0034], [0.0056, ny + 0.0006]], (t) => 0.0017 * S(PI * t) ** 0.8, 'rgba(240,164,104,.80)');
    taper([[0.0024, ny + 0.0084], [0.0036, ny + 0.0056], [0.0047, ny + 0.0034], [0.0048, ny + 0.0010]], (t) => 0.00125 * nw * (0.15 + 0.85 * t), '#6b2416');
    taper([[0.0050, ny + 0.0012], [0.0040, ny - 0.0004], [0.0026, ny - 0.0018], [0.0008, ny - 0.0030]], (t) => 0.00145 * nw * (1 - t * 0.85), '#6b2416');
  } else taper([[0.0026, ny + 0.0060], [0.0039, ny + 0.0022], [0.0031, ny - 0.0006], [-0.0002, ny - 0.0019]], (t) => 0.00108 * (F.nose || 1) * (1 + far * 1.8) * S(PI * (0.12 + 0.82 * t)) ** 0.8, 'rgba(112,40,22,.86)');

  // ---- mouth: confident resting half-smile, carried a bit further along the cheek, clear lower-lip shadow
  const M = 0.0200 * (F.mouth || 1), y = -0.0618, lc = F.mouthC || '#401518', lip = F.lip || '184,66,72';
  const lipsTint = (o = 0.48, w = 0.0134, sh = 0.72) => {
    soft(0, y - 0.0028, w, 0.0034, lip, o);
    soft(0, y + 0.0014, w * 0.70, 0.0019, lip, o * 0.40);
    soft(-0.0016, y - 0.0028, w * 0.28, 0.0010, '255,216,196', o * 0.30);
    soft(0, y - 0.0068, w * 0.52, 0.0021, shade, 0.38 * sh);
    taper([[-w * 0.31, y - 0.0069], [-w * 0.09, y - 0.0074], [w * 0.09, y - 0.0074], [w * 0.31, y - 0.0069]], (t) => 0.00110 * sh * S(PI * t), 'rgba(70,22,16,.66)');
  };
  const seam = (a, cur, w = 0.0021, skew = 0) => {
    const aL = a * (skew ? 1.22 : 1.05), aR = a * (skew ? 1.25 : 1.05);
    const yL = y + cur * (skew ? 0.88 : 1.04) - skew * 0.28;
    const yR = y + cur * (skew ? 1.26 : 1.04) + skew * 0.90;
    taper([[-aL, yL], [-aL * 0.46, y - cur * 0.25 - 0.0003], [aR * 0.46, y - cur * 0.23 - 0.0002 + skew * 0.14], [aR, yR]], (t) => w * (0.32 + 0.68 * S(PI * t) ** 0.68) * Math.min(1, S(PI * t) * 7.2), lc);
  };
  const open = (a, hi, lo, teeth, skew = 0, lowTeeth = 0, vCurve = 0, dy = 0) => {
    const ym = y + dy, rc = a * 0.12, yTop = ym + hi;
    const p = () => {
      x.beginPath();
      x.moveTo(-a + rc, yTop - skew);
      x.bezierCurveTo(-a * 0.36, ym + hi * 0.14 - skew * 0.3, a * 0.36, ym + hi * 0.14 + skew * 0.3, a - rc, yTop + skew);
      x.bezierCurveTo(a + rc * 0.15, yTop + skew - rc * 0.05, a + rc * 0.10, yTop + skew - rc * 0.85, a - rc * 0.35, yTop + skew - rc * 1.55);
      x.bezierCurveTo(a * (0.70 - vCurve * 0.12), ym - lo * (0.76 - vCurve * 0.08) + skew * 0.16, a * (0.34 - vCurve * 0.05), ym - lo * 1.04, 0, ym - lo * 1.04);
      x.bezierCurveTo(-a * (0.34 - vCurve * 0.05), ym - lo * 1.04, -a * (0.70 - vCurve * 0.12), ym - lo * (0.76 - vCurve * 0.08) - skew * 0.16, -a + rc * 0.35, yTop - skew - rc * 1.55);
      x.bezierCurveTo(-a - rc * 0.10, yTop - skew - rc * 0.85, -a - rc * 0.15, yTop - skew - rc * 0.05, -a + rc, yTop - skew);
      x.closePath();
    };
    soft(0, ym - lo * 1.04, a * 0.66, 0.0038, lip, 0.34);
    soft(0, ym - lo * 1.24, a * 0.42, 0.0020, shade, 0.30);
    x.save(); p(); x.fillStyle = '#5c1822'; x.fill(); x.clip();
    x.fillStyle = '#e06c72'; x.beginPath(); x.ellipse(0, ym - lo * 1.06, a * 0.64, lo * 0.60, 0, 0, TAU); x.fill();
    const tg = x.createLinearGradient(-a, 0, a, 0);
    tg.addColorStop(0, '#eadbd2'); tg.addColorStop(0.14, '#fffdf9'); tg.addColorStop(0.86, '#fffdf9'); tg.addColorStop(1, '#eadbd2');
    x.fillStyle = tg;
    x.beginPath(); x.moveTo(-a - 0.002, yTop + 0.004); x.lineTo(a + 0.002, yTop + 0.004);
    x.lineTo(a + 0.001, yTop - teeth * 0.65 + skew * 0.5);
    x.bezierCurveTo(a * 0.48, ym - teeth * 1.24 + skew * 0.16, -a * 0.48, ym - teeth * 1.24 - skew * 0.16, -a - 0.001, yTop - teeth * 0.65 - skew * 0.5);
    x.closePath(); x.fill();
    if (lowTeeth) {
      x.fillStyle = '#fff9f0';
      x.beginPath(); x.moveTo(-a * 0.70, ym - lo * 1.15); x.quadraticCurveTo(0, ym - lo * 1.04 + lowTeeth, a * 0.70, ym - lo * 1.15); x.lineTo(a * 0.75, ym - lo * 1.35); x.lineTo(-a * 0.75, ym - lo * 1.35); x.closePath(); x.fill();
    }
    x.restore();
    p(); x.lineWidth = 0.00125; x.strokeStyle = lc; x.stroke();
    taper([[-a + rc * 0.6, yTop - skew], [-a * 0.36, ym + hi * 0.14 - skew * 0.3], [a * 0.36, ym + hi * 0.14 + skew * 0.3], [a - rc * 0.6, yTop + skew]], (t) => 0.0023 * (0.40 + 0.60 * S(PI * t) ** 0.50), lc);
    taper([[-a * 0.30, ym - lo * 1.24], [-a * 0.10, ym - lo * 1.29], [a * 0.10, ym - lo * 1.29], [a * 0.30, ym - lo * 1.24]], (t) => 0.00110 * S(PI * t), 'rgba(72,24,18,.58)');
  };
  const grin = () => {
    // Confident asymmetric battle grin like ref-face.png: compact, crisp, slightly sleeker on the low side, deeper warm curve on the raised side.
    const ym = y + 0.0034;
    const aL = -M * 0.94, yL = ym + 0.0012, aR = M * 1.26, yR = ym + 0.0074, lo = 0.0148, rc = 0.0018;
    const p = () => {
      x.beginPath();
      x.moveTo(aL + rc, yL);
      x.bezierCurveTo(aL * 0.28, ym + 0.0002, aR * 0.44, ym + 0.0022, aR - rc, yR);
      x.bezierCurveTo(aR + rc * 0.14, yR - rc * 0.08, aR + rc * 0.08, yR - rc * 0.78, aR - rc * 0.36, yR - rc * 1.35);
      x.bezierCurveTo(aR * 0.66, ym - lo * 0.30 + 0.0016, aR * 0.26, ym - lo * 1.00, 0.0004, ym - lo * 0.98);
      x.bezierCurveTo(aL * 0.48, ym - lo * 0.86, aL * 0.78, ym - lo * 0.36, aL + rc * 0.24, yL - rc * 1.05);
      x.bezierCurveTo(aL - rc * 0.12, yL - rc * 0.58, aL - rc * 0.14, yL - rc * 0.04, aL + rc, yL);
      x.closePath();
    };
    soft(0.001, ym - lo * 1.02, M * 0.70, 0.0032, lip, 0.30);
    soft(0.001, ym - lo * 1.22, M * 0.42, 0.0020, shade, 0.34);
    x.save(); p(); x.fillStyle = '#52141e'; x.fill(); x.clip();
    x.fillStyle = '#df686f'; x.beginPath(); x.ellipse(0.001, ym - lo * 0.94, M * 0.72, lo * 0.58, 0.12, 0, TAU); x.fill();
    const tg = x.createLinearGradient(aL, 0, aR, 0);
    tg.addColorStop(0, '#eadad0'); tg.addColorStop(0.14, '#fffdf9'); tg.addColorStop(0.86, '#fffdf9'); tg.addColorStop(1, '#eadad0');
    x.fillStyle = tg;
    x.beginPath();
    x.moveTo(aL - 0.002, yL + 0.004); x.lineTo(aR + 0.002, yR + 0.004);
    x.lineTo(aR + 0.001, yR - 0.0052);
    x.bezierCurveTo(aR * 0.44, ym - 0.0052, aL * 0.32, ym - 0.0058, aL - 0.001, yL - 0.0046);
    x.closePath(); x.fill();
    x.restore();
    p(); x.lineWidth = 0.0013; x.strokeStyle = lc; x.stroke();
    taper([[aL + rc * 0.5, yL], [aL * 0.28, ym + 0.0001], [aR * 0.44, ym + 0.0021], [aR - rc * 0.5, yR]], (t) => 0.0024 * (0.38 + 0.62 * S(PI * t) ** 0.48), lc);
    taper([[-M * 0.32, ym - lo * 1.18], [-M * 0.06, ym - lo * 1.24], [M * 0.18, ym - lo * 1.22], [M * 0.38, ym - lo * 1.12]], (t) => 0.00110 * S(PI * t), 'rgba(72,24,18,.56)');
  };
  const part = (pts, a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => bez(pts, lerp(a, b, i / n)));
  const line2 = 1 + far * 0.75;
  // crisp shadow under the lower lip
  const under = (a, b, w, h, rot = 0) => { x.save(); x.translate(a, b); x.rotate(rot); x.fillStyle = `rgba(${F.shadow || shade},.62)`; x.beginPath(); x.moveTo(-w, 0.0006); x.bezierCurveTo(-w * 0.45, -0.0004, w * 0.45, -0.0004, w, 0.0006); x.bezierCurveTo(w * 0.55, -h * 1.3, -w * 0.55, -h * 1.3, -w, 0.0006); x.closePath(); x.fill(); x.restore(); };
  // The lower edge of an open mouth: dark at the two corners, thinning to a warm lip colour in the middle.
  const lower = (L, i, j) => { taper(L, () => 0.0010 * line2, 'rgba(146,58,46,.85)'); taper(cutOf(L, 0, i), (t) => 0.00130 * line2 * (1 - t) ** 0.7, lc); taper(cutOf(L, j, 1), (t) => 0.00130 * line2 * t ** 0.7, lc); };
  // One-sided smirk: a long low side, the other corner carried up the cheek and the lips just parted there over a clean band of teeth.
  const smirk = (gap = 1, reach = 0) => {
    const U = reach ? [[-0.0232, y + 0.0056], [-0.0110, y - 0.0030], [0.0092, y - 0.0040], [0.0270, y + 0.0092]] : [[-0.0204, y + 0.0030], [-0.0106, y - 0.0036], [0.0100, y - 0.0044], [0.0278, y + 0.0094]], dy = gap ? 0.0024 : 0;
    soft(0.0034, y - 0.0062 - dy, 0.0128, 0.0032, lip, 0.46, 0.16); soft(0.0010, y + 0.0006, 0.0100, 0.0018, lip, 0.20, 0.12);
    under(0.0034, y - 0.0098 - dy, 0.0068, 0.0026, 0.12);
    if (gap) {
      // One thin unbroken row of upper teeth from near the middle to the raised corner, dark below it, then a clear lower lip line.
      const t0 = 0.24, t1 = 0.965, a = bez(U, t0), b = bez(U, t1), D = [a, [a[0] + 0.0066, a[1] - 0.0086], [b[0] - 0.0036, b[1] - 0.0156], b];
      const E = [bez(U, 0.27), [a[0] + 0.0086, a[1] - 0.0066], [b[0] - 0.0050, b[1] - 0.0126], bez(U, 0.955)];
      const p = (L) => { x.beginPath(); for (const q of [...part(U, t0, t1), ...part(L, 0, 1).reverse()]) x.lineTo(...q); x.closePath(); };
      p(D); x.fillStyle = '#a34449'; x.fill(); p(E); x.fillStyle = '#fffaf3'; x.fill();
      lower(D, 0.34, 0.60);
    }
    taper(U, (t) => 0.0024 * line2 * (0.34 + 0.66 * S(PI * t) ** 0.6) * Math.min(1, S(PI * t) * 8), lc);
    // the tucked corner
    const [a, b] = U[3]; taper([[a - 0.0016, b - 0.0018], [a - 0.0002, b - 0.0008], [a + 0.0007, b + 0.0002], [a + 0.0012, b + 0.0014]], (t) => 0.0011 * line2 * S(PI * (0.15 + 0.8 * t)), lc);
    soft(a + 0.0020, b - 0.0006, 0.0030, 0.0042, shade, 0.26);
  };
  // The open grin of the title art: a clean band of upper teeth, thicker towards the raised corner, a warm tongue filling the rest, dark only in the corners.
  const grinOf = ({ L, Q, low, sag, bite, tongue = '#c8605f', lead = 0.075, wide = 0.36 }) => {
    const Y = ([a, b]) => [a / 1000, y + b / 1000]; L = Y(L); Q = Y(Q); low = Y(low); const [sa, sb] = sag.map((v) => v / 1000), w = Q[0] - L[0], up = (t) => lerp(L[1], Q[1], t);
    const U = [L, [L[0] + w * 0.30, up(0.30) - sa], [L[0] + w * 0.68, up(0.68) - sb], Q], R1 = [Q, [Q[0] - w * 0.035, Q[1] - (Q[1] - low[1]) * 0.50], [low[0] + w * 0.27, low[1] + 0.0003], low], R2 = [low, [low[0] - w * 0.25, low[1] - 0.0002], [L[0] + w * 0.10, L[1] - (L[1] - low[1]) * 0.55], L];
    const p = () => { x.beginPath(); for (const q of [...part(U, 0, 1), ...part(R1, 0, 1), ...part(R2, 0, 1)]) x.lineTo(...q); x.closePath(); }, tilt = Math.atan2(Q[1] - L[1], w) * 0.5;
    soft(low[0], low[1] - 0.0008, w * 0.32, 0.0034, lip, 0.36, tilt); under(low[0] + 0.0004, low[1] - 0.0034, w * 0.17, 0.0027, tilt);
    x.save(); p(); x.fillStyle = '#4c131c'; x.fill(); x.clip();
    x.fillStyle = tongue; x.beginPath(); x.ellipse(low[0] + w * 0.035, low[1] + 0.0012, w * wide, (up(0.5) - low[1]) * 0.66, tilt, 0, TAU); x.fill();
    const A = bez(U, lead), Z = bez(U, 0.955), b0 = bite[0] / 1000, b1 = bite[1] / 1000, T = [[A[0], A[1]], [L[0] + w * 0.24, bez(U, 0.25)[1] - b0], [L[0] + w * 0.70, bez(U, 0.70)[1] - b1 * 1.25], [Z[0], Z[1] - b1 * 0.42]];
    x.fillStyle = '#fffaf2'; x.beginPath(); for (const q of [...part(U, lead, 0.955), ...part(T, 0, 1).reverse()]) x.lineTo(...q); x.closePath(); x.fill();
    x.restore();
    taper(R1, () => 0.0010 * line2, 'rgba(146,58,46,.85)'); taper(R2, () => 0.0010 * line2, 'rgba(146,58,46,.85)'); taper(cutOf(R1, 0, 0.72), (t) => 0.00135 * line2 * (1 - t) ** 0.6, lc); taper(cutOf(R2, 0.30, 1), (t) => 0.00135 * line2 * t ** 0.6, lc);
    taper(U, (t) => 0.0022 * line2 * (0.50 + 0.50 * S(PI * t) ** 0.5), lc);
    const tick = (C, P, w, c) => taper(P.map(([a, b]) => [C[0] + a, C[1] + b]), w, c), tight = (t) => 0.0017 * line2 * (1 - t * 0.8);
    tick(Q, [[-0.0016, -0.0014], [0, -0.0002], [0.0012, 0.0010], [0.0020, 0.0024]], tight, lc); tick(L, [[0.0016, -0.0010], [0.0002, 0], [-0.0012, 0.0006], [-0.0026, 0.0008]], tight, lc);
  };
  // Small mouth pressed into a soft downward curve, the lower lip pushed up a little with its shadow under it.
  const pout = () => {
    const ys = y - 0.0002, half = [[0.0184, ys - 0.0054], [0.0136, ys - 0.0004], [0.0062, ys + 0.0020], [0, ys + 0.0018]], w = (t) => 0.0021 * line2 * (0.06 + 0.94 * Math.min(1, t * 1.25) ** 0.9);
    soft(0, ys - 0.0026, 0.0124, 0.0034, lip, 0.42); under(0, ys - 0.0074, 0.0082, 0.0034);
    taper(half, w, lc); taper(half.map(([a, b]) => [-a, b]), w, lc);
  };
  const how = {
    smirk, smirk0: () => smirk(0), smirkSide: () => smirk(0, 1), beam: () => grinOf(F.grins.fierce), beamSide: () => grinOf(F.grins.side), laugh3: () => grinOf(F.grins.happy), pout, laugh2: () => open(M * 1.12, 0.0020, 0.0200, 0.0048, 0.0010, 0, -0.62, 0.0054),
    smile0: () => { lipsTint(0.48, 0.0136, 0.72); seam(M, 0.0042); },
    smile: () => { lipsTint(0.48, 0.0140, 0.96); seam(M * 1.09, 0.0043, 0.00215, 0.0020); },
    smile2: () => { lipsTint(0.50, 0.0144, 0.90); seam(M * 1.12, 0.0048, 0.00215, 0.0010); },
    grin,
    laugh: () => open(M * 1.00, 0.0014, 0.0204, 0.0044, 0, 0, -0.18, 0.0056),
    shout: () => open(M * 1.10, -0.0022, 0.0172, 0.0038, 0, 0.0016, -0.08, 0.0024),
    sad: () => {
      // Softly curved downward mouth, gentle and tender.
      const a = M * 0.86, ys = y - 0.0002;
      lipsTint(0.28, 0.0104, 0.44);
      taper([[-a, ys - 0.0028], [-a * 0.42, ys + 0.0020], [a * 0.42, ys + 0.0020], [a, ys - 0.0028]], (t) => 0.00155 * (0.24 + 0.76 * S(PI * t) ** 0.72) * Math.min(1, S(PI * t) * 3.5), '#522020');
    },
    ouch: () => {
      // Stylized curved anime gritted-teeth wince mouth.
      const a = M * 1.02, h = 0.0056;
      const q = () => {
        x.beginPath();
        x.moveTo(-a, y - h * 0.35);
        x.bezierCurveTo(-a * 0.55, y + h * 0.82, a * 0.55, y + h * 0.82, a, y - h * 0.35);
        x.bezierCurveTo(a * 0.86, y - h * 1.05, a * 0.42, y - h * 0.82, 0, y - h * 0.60);
        x.bezierCurveTo(-a * 0.42, y - h * 0.82, -a * 0.86, y - h * 1.05, -a, y - h * 0.35);
        x.closePath();
      };
      soft(0, y - 0.0044, a * 0.72, 0.0036, lip, 0.54);
      x.save(); q();
      const tg = x.createLinearGradient(-a, 0, a, 0);
      tg.addColorStop(0, '#e6d6cc'); tg.addColorStop(0.18, '#fffdf8'); tg.addColorStop(0.82, '#fffdf8'); tg.addColorStop(1, '#e6d6cc');
      x.fillStyle = tg; x.fill(); x.clip();
      x.strokeStyle = 'rgba(78,28,20,.46)'; x.lineWidth = 0.0008;
      x.beginPath(); x.moveTo(-a * 0.92, y - h * 0.24); x.quadraticCurveTo(0, y + h * 0.14, a * 0.92, y - h * 0.24); x.stroke();
      x.restore();
      q(); x.lineWidth = 0.00145; x.strokeStyle = lc; x.stroke();
      taper([[-a * 0.28, y - h * 1.30], [-a * 0.10, y - h * 1.36], [a * 0.10, y - h * 1.36], [a * 0.28, y - h * 1.30]], (t) => 0.0011 * S(PI * t), line);
    },
  };
  how[m.mouth]();
  F.over?.(x, soft, taper, mood);
  return c;
}
const store = {};
// Smaller copies for a face seen from further off, with the lines drawn heavier so brows and mouth still read.
const smaller = (F, mood, top) => {
  const L = [top], half = (a) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = a.width / 2; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, c.width, c.width); return c; };
  const mid = half(half(draw(F, mood, 0.5))); let a = half(half(half(draw(F, mood, 1))));
  for (L.push(half(top), mid); ; a = half(a)) { L.push(a); if (a.width < 2) return L; }
};
const texture = (id, mood) => store[id + mood] ||= (() => { const F = { iris: ['#4a1d08', '#c4700f', '#f0a92a'], ...LOOKS[id].paint }, t = new THREE.CanvasTexture(draw(F, mood)); if (F.far) { t.mipmaps = smaller(F, mood, t.image); t.generateMipmaps = false; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
return { draw, texture, MOOD };
})();
