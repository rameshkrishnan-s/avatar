'use strict';

// What the sculpted heroes carry: things in their hands and the effects around them. Bodies and clothes are in the .data.js files.
const GEAR = {};
// Colours painted on each face.
LOOKS.suri.paint = { iris: ['#5e2606', '#cf6f0a', '#f9a61e', '#260c04', 'rgba(255,190,48,.96)'], ink: '#1d0d16', line: 'rgba(72,24,18,.86)', shadeC: '108,36,22', blushC: '222,76,52', blush: 0.34, lip: '176,66,68', eye: { x: 0.0354, w: 1.0, h: 1.0, tilt: 0.0062, lash: 1.04, wing: 1.10, iris: 0.95, shine: 0.68, up: 0.0032, t1: [-0.44, 0.80], t2: [0.42, 1.12] }, brow: { col: '#35202e', th: 1.10, arch: 1.0, y: -0.0002, wedge: 1 }, far: 1, trueLid: 1, shadow: '138,54,28', shadowA: 0.5, fringeAt: [-0.0036, -0.0066], // painted shade; `fringe` is the lower edge of her curls seen from the front, in millimetres
  fringe: [[87.5, 81.7], [87.5, 23], [80.3, 17.6], [78.4, 13.1], [80, 2], [77.5, -3.3], [76.3, -12.3], [75.1, -16.4], [70.5, -24.4], [69.6, -28.5], [70, -32.6], [72.4, -37.5], [73.2, -41.4], [70.7, -41.8], [66.4, -37.9], [64.7, -34.8], [62.8, -26.2], [63.6, -19.9], [69.1, -13.1], [70.7, -5.9], [67.3, 0.4], [57.7, 10.2], [52, 22.9], [52, 30.9], [50.6, 36.3], [44, 40.5], [36.9, 44.1], [30.2, 46.9], [29, 41], [25.3, 35.7], [18.5, 31.1], [15.8, 30.9], [16.5, 25.8], [14.9, 21.5], [11.3, 19.7], [4.2, 18.4], [2.5, 16.8], [1.2, 14.8], [1.6, 11.5], [2.1, 10.4], [-0.9, 13.1], [-1.4, 17], [1.2, 21.7], [8.3, 25.2], [5.4, 32.2], [7, 39.5], [10, 44.7], [4.6, 45.1], [0, 45], [-8.3, 38.5], [-12.8, 40], [-21.6, 43.9], [-22.5, 40.8], [-25, 35.7], [-30.1, 28.9], [-34.8, 25.4], [-45.9, 21.7], [-51.9, 21.7], [-52.2, 19.1], [-58.2, 7.6], [-65.6, 0.6], [-70.3, -5.9], [-70.1, -12.9], [-69.3, -15.4], [-65.4, -19.5], [-63.5, -23.2], [-63.1, -28.7], [-64.3, -35], [-66.4, -39.1], [-70.3, -43.2], [-72.9, -44.5], [-72.4, -39.1], [-69.8, -32.8], [-70.1, -28.3], [-75.1, -18.9], [-76.6, -13.7], [-77.7, -4.3], [-79.3, 5.1], [-74, 12.3], [-86.5, 14], [-86.5, 81.7]],
  jawShade: [[-72, -16], [-66, -30], [-57.5, -44], [-46, -57], [-33, -69], [-19, -79.5], [-5, -87], [8, -92.5], [-10, -99], [-60, -92], [-92, -60], [-92, -18]],
  planes: [[[[-2.4, -20], [-3.0, -27.5], [-4.2, -31.5], [-3.4, -34.6], [-5.4, -36.6], [-8.4, -35.2], [-7.6, -31.5], [-5.0, -26.5]], 0.28]], // shaded side of the nose
  grins: { fierce: { L: [-22.4, 5.0], Q: [28.2, 13.0], low: [5.0, -9.0], sag: [2.6, 2.4], bite: [7.4, 9.2], lead: 0.03, wide: 0.44 }, happy: { L: [-20.4, 7.6], Q: [23.4, 9.6], low: [1.8, -14.6], sag: [3.4, 3.2], bite: [8.0, 7.6], lead: 0.035 }, side: { L: [-26.0, 7.6], Q: [29.4, 14.4], low: [4.6, -8.4], sag: [4.0, 3.6], bite: [7.2, 8.8], lead: 0.03, wide: 0.44 } },
  moods: { // her own expressions; see MOOD in anime.js
  calm: { lid: 1, brow: [-0.0030, 0.20], cock: 0.0024, bth: 1.34, bx: 0.0098, bow: [[0, 0.0002], [0.34, 0.0040], [0.68, 0.0136], [1.10, 0.0050]], mouth: 'smirk', side: { mouth: 'smirkSide' } },
  blink: { brow: [-0.0030, 0.20], cock: 0.0024, bth: 1.34, bx: 0.0098, bow: [[0, 0.0002], [0.34, 0.0040], [0.68, 0.0136], [1.10, 0.0050]], mouth: 'smirk' },
  half: { brow: [-0.0030, 0.20], cock: 0.0024, bth: 1.34, bx: 0.0098, bow: [[0, 0.0002], [0.34, 0.0040], [0.68, 0.0136], [1.10, 0.0050]], mouth: 'smirk' },
  soft: { lid: 0.96, lash: 0.84, sq: 0.10, bth: 1.26, brow: [-0.0016, 0.12], cock: 0.0012, bx: 0.0098, bow: [[0, 0.0010], [0.34, 0.0036], [0.68, 0.0108], [1.06, 0.0060]], mouth: 'smirk0' },
  shut: { bth: 1.26, bow: [[0, 0.0012], [0.34, 0.0040], [0.68, 0.0106], [1.06, 0.0062]], mouth: 'smirk0' },
  happy: { cheeks: 1, bth: 1.22, bow: [[0, 0.0020], [0.34, 0.0056], [0.68, 0.0116], [1.06, 0.0070]], mouth: 'laugh3' },
  fierce: { lid: 0.96, inn: 0.24, sq: 0.36, brow: [-0.0074, 0.46], bth: 1.66, bx: 0.0112, bow: [[0, -0.0030], [0.34, 0.0010], [0.70, 0.0122], [1.10, 0.0030]], side: { mouth: 'beamSide', brow: [-0.0058, 0.34], bth: 1.26, bx: 0.0146 }, mouth: 'beam' },
  shout: { lid: 1.04, inn: 0.08, sq: 0.06, brow: [-0.0042, 0.40], bth: 1.66, bx: 0.0094, bow: [[0, -0.0034], [0.34, 0], [0.72, 0.0108], [1.06, 0.0044]] },
  sad: { gloss: 0, lid: 0.88, inn: -0.12, out: 0.20, sq: 0.34, brow: [0.0022, -0.50], bth: 1.20, bx: 0.0086, bow: [[0, 0.0022], [0.32, 0.0056], [0.66, 0.0060], [1.04, 0]], mouth: 'pout' },
} };
LOOKS.nerin.paint = { iris: ['#1f4a63', '#4f93ad', '#a9dbe2', '#173346', 'rgba(222,250,255,.95)'], ink: '#2a2230', line: 'rgba(120,62,56,.7)', shadeC: '150,86,84', blushC: '224,104,92', blush: 0.24, eye: { h: 0.9, tilt: 0.004, lash: 1.05 }, brow: { col: '#6c6976', th: 0.8, arch: 0.8 }, mouth: 0.86, lip: '214,104,100' };
LOOKS.ozan.paint = { iris: ['#3d1a0a', '#8f4a1c', '#d08a3e'], ink: '#23120f', eye: { h: 0.84, w: 0.96, lash: 0.72, wing: 0.3, tilt: 0.0025 }, brow: { col: '#2c1712', th: 1.5, arch: 0.75, y: -0.0025 }, blush: 0.16, mouth: 1.15, lip: '160,82,58', nose: 1.3 };
LOOKS.bram.paint = { iris: ['#2c3a14', '#5d7a2c', '#a4bf58', '#1d2610'], ink: '#2a1c14', eye: { h: 0.7, w: 0.86, lash: 0.66, wing: 0, tilt: -0.001, iris: 0.92 }, brow: { col: '#42661f', th: 2.5, arch: 0.7, y: -0.0035 }, blush: 0.4, mouth: 1.1, lip: '170,96,72', nose: 1.5 };
GEAR.suri = (r, J, L, plain) => {
  const CREAM = '#e4d3ae', RED = '#a92c40', PUR = '#4a2a63', GOLD = '#d9a13a';
  // ---- the drum, sticks and wind used by her emotes
  r.both((i, n) => { const stick = r.props['stick' + n] = grp(r['hand' + n]); plain(stick, cyl(0.009, 0.015, 0.46, 10), CREAM, 0, -0.06, 0.16, { r: [Math.PI / 2, 0, 0] }); plain(stick, sph(0.026, 14, 10), RED, 0, -0.06, 0.4); });
  const gu = r.props.gust = grp(r.root); gu.coils = [0, 1, 2].map((i) => flow(r, gu, flowGeo(coil(1.15, (u) => [0.42 + u * 0.5 + i * 0.05, 0.08 + u * 1.15 + i * 0.12], 18, i * TAU / 3), 0.11, 0.35, 44), i % 2 ? '#ffffff' : '#b9f5f2', i % 2 ? '#8fdde2' : '#5fc4cf'));
  const gr = r.props.gustRing = grp(r.root); gr.rings = [0, 1].map((i) => flow(r, gr, flowGeo(coil(0.86, (u) => [0.62 + u * 0.12, 0.09], 18, i * Math.PI), 0.085, 0.5, 40), i ? '#ffffff' : '#c9fbf7', '#6fced6'));
  const q = r.props.soloDrum = grp(r.root, 0, 0, 0.66); plain(q, lathe([[0.3, 0.1], [0.4, 0.3], [0.43, 0.55], [0.41, 0.78]], 30), PUR); plain(q, cyl(0.42, 0.42, 0.05, 30), CREAM, 0, 0.8, 0); plain(q, tor(0.42, 0.03), GOLD, 0, 0.77, 0, { r: [Math.PI / 2, 0, 0] }); plain(q, tor(0.33, 0.025), GOLD, 0, 0.16, 0, { r: [Math.PI / 2, 0, 0] });
};

GEAR.bram = (r, J, L, p) => {
  const LE = '#8a5230', hat = grp(r.skull, .02, .2, -.03); hat.scale.setScalar(.42);
  const s = r.props.sprout = grp(hat); s.userData.always = 1; p(s, strand([[0, 0, 0], [.012, .11, 0], [0, .21, .01]], .02, .013), '#4d8f2f'); r.both(i => p(s, strand([[0, .2, 0], [i * .08, .275, .01], [i * .19, .255, .02]], .06, .008, .3), i > 0 ? '#8ed852' : '#73bd3f'));
  r.both((i, n) => {
      const fist = r.props['rock'+n] = grp(r['hand'+n]);
      p(fist, geo('Dodecahedron',.2), '#986442', 0,-.035,0);
      p(fist, geo('Dodecahedron',.14), '#d29354', 0,-.01,.1);
  });
    const sp = r.props.spade = grp(r.handR, 0, -.04, .02); sp.scale.setScalar(.74); sp.rotation.set(2.05, 0, -.28); sp.position.y = -.03; p(sp, cyl(.036, .036, 1.5, 12), '#a06a3c', 0, .12, 0); p(sp, cyl(.05, .05, .26, 12), LE, 0, -.42, 0); p(sp, cyl(.045, .06, .18, 12), '#7e8f99', 0, .82, 0); const bl = new THREE.Shape(); bl.moveTo(-.21, 0); bl.quadraticCurveTo(-.24, .3, -.17, .42); bl.quadraticCurveTo(0, .66, .17, .42); bl.quadraticCurveTo(.24, .3, .21, 0); bl.closePath(); p(sp, cacheG('blade', () => new THREE.ExtrudeGeometry(bl, { depth: .035, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 14 })), '#b9c8cf', 0, .88, -.02);
    const st = r.props.stones = grp(r.root); [.2, .155, .185, .145, .17].forEach((q, i) => put(grp(st) /* own group, or bake() fuses them into one rock */, geo('Dodecahedron', q), ['#a86c3b', '#79452f', '#e9ae63'][i % 3]));
    const c = r.props.can = grp(r.handL, 0, .02, 0); c.scale.setScalar(.75); p(c, lathe([[0, .02], [.17, .03], [.18, .18], [.15, .32], [.12, .34]], 24), '#e07a3f'); p(c, strand([[-.12, .12, 0], [-.28, .22, 0], [-.4, .4, 0]], .05, .03), '#e07a3f'); p(c, cone(.09, .09, 16), '#e07a3f', -.42, .42, 0, { r: [0, 0, 2.5] }); p(c, tor(.13, .022, 3.4), '#b85a2a', .1, .22, 0, { r: [0, 0, -1.7] });
    const po = r.props.pour = grp(J.torso); po.jet = flow(r, po, flowGeo([[.43, 1.23, .55], [.55, 1.64, .48], [.42, 2.08, .22], [.12, 2.18, -.06], [-.06, 1.76, -.18]], .05, 1, 34, 0), '#7fd6ff', '#2f8fd0'); const wd = T('#7fd6ff', { emissive: '#1a78b0' }); po.drops = [0, 1, 2, 3, 4, 5].map(() => put(po, sph(.035, 8, 6), wd, 0, 0, 0, { line: false, shadow: false }));
    const f = r.props.napFlower = grp(J.torso, 0, .2, .33); f.rotation.x = Math.PI / 2; p(f, strand([[0, 0, 0], [.03, .22, 0], [0, .48, 0]], .024, .02), '#4d8f2f'); for (let i = 0; i < 8; i++) p(f, sph(.1, 12, 8), i % 2 ? '#ffd6e4' : '#ffb9d2', C(i * .785) * .14, .5, S(i * .785) * .14, { s: [1, .4, 1] }); p(f, sph(.085, 12, 8), '#ffb81f', 0, .53, 0);
};

GEAR.nerin = (r, J, L, p) => {
  const W = '#fbfaf5', INK = '#173d60', TE = '#209ab6', RE = '#e0463a';
    const b = r.props.brush = grp(r.handR, 0, -.05, 0); b.rotation.x = Math.PI / 2; p(b, cyl(.026, .03, 1.1, 14), RE, 0, -.1, 0); [-.6, .36].forEach(y => p(b, cyl(.036, .036, .05, 14), '#e3b34f', 0, y, 0)); p(b, lathe([[.05, .42], [.078, .5], [.066, .6], [.03, .72], [0, .8]], 20), '#f0e6d2'); p(b, lathe([[.071, .58], [.06, .64], [.031, .725], [0, .81]], 20), INK, 0, .002, 0, { s: 1.03 });
    const wt = T('#7fd6ff', { transparent: true, opacity: .82, emissive: '#1a78b0' }), ko = r.props.koi = grp(r.root), k = ko.fish = grp(ko); put(k, sph(.17, 18, 12), wt, 0, 0, 0, { s: [.8, .85, 1.9] }); const tl = ko.tail = grp(k, 0, 0, -.28); [-1, 1].forEach(i => put(tl, strand([[0, 0, 0], [i * .05, .06, -.16], [i * .13, .1, -.34]], .08, .012, .4), wt)); [-1, 1].forEach(i => { put(k, strand([[i * .1, -.03, .08], [i * .24, -.08, 0], [i * .3, -.12, -.1]], .06, .01, .4), wt); put(k, sph(.028, 8, 6), glow('#10303f'), i * .105, .045, .22, { line: false }); }); put(k, sph(.09, 12, 8), T('#ff9a62'), 0, .09, .04, { s: [.8, .5, 1.3], line: false });
    ko.wake = flow(r, ko, flowGeo(coil(-.55, u => [.74, -.02], 14), .075, .8, 30), '#8fe0ff', '#2a93cf', { o: .75, amp: .05, hi: .5 });
    // The sign: four brush strokes in writing order. Each curve also guides the brush tip.
    const g = r.props.glyph = grp(r.root); g.strokes = [
      Array.from({ length: 14 }, (_, i) => { const a = 1.9 + i / 13 * 5; return [+(C(a) * .44).toFixed(3), +(S(a) * .44).toFixed(3), 0]; }),
      [[0, .33, 0], [.012, .12, 0], [0, -.12, 0], [-.03, -.3, 0]], [[.06, .2, 0], [.22, .2, 0], [.28, .06, 0], [.2, -.08, 0], [.05, -.1, 0]], [[-.26, -.2, 0], [-.05, -.17, 0], [.16, -.2, 0], [.32, -.27, 0]]
    ].map(q => flow(r, g, flowGeo(q, .062, .85, 34, 0), TE, INK, { o: .96, hi: .16 }));
    // Water ribbon: the wide end follows her hand, the rest coils down around her.
    const rb = r.props.ribbon = grp(r.root); rb.bands = [flow(r, rb, flowGeo(coil(-1.35, u => [.72 + S(u * Math.PI) * .42, -u * 1.42 + S(u * 11) * .11 * Math.min(1, u * 4)], 30), .17, .22, 80), '#5fd0f2', '#1a78b0', { amp: .15, hi: .6 }), flow(r, rb, flowGeo(coil(-1.1, u => [.76 + S(u * Math.PI) * .52, .1 - u * 1.2 + S(u * 9 + 1) * .1 * Math.min(1, u * 4)], 26, -.25), .06, .3, 66), '#d9f8ff', TE, { amp: .2 })];
    const sm = r.props.steam = grp(r.root); sm.wisps = [0, 1, 2].map(i => flow(r, sm, flowGeo([[0, 0, 0], [.05, .13, 0], [-.05, .28, .02], [.04, .44, 0], [0, .6, 0]].map(([x, y, z]) => [(x + (i - 1) * .045) * (i === 1 ? -1 : 1), y * (1 - Math.abs(i - 1) * .2), z]), .034, 1, 26), '#ffffff', '#cfe6ea', { o: .8 }));
    const c = r.props.cup = grp(r.handR, 0, -.04, .1); c.rotation.x = 1.9; p(c, lathe([[0, -.07], [.06, -.065], [.1, 0], [.115, .08]], 22), W); p(c, cyl(.1, .1, .014, 20), '#8fc46a', 0, .06, 0, { line: false });
};

GEAR.ozan = (r, J, L, p) => {
  const LE = '#6b4030', CU = '#d9984a';
    const b0 = r.props.pipe = grp(J.torso); b0.scale.setScalar(.82); p(b0, cyl(.024, .028, 1.25, 14), CU, 0, .22, 0); p(b0, cyl(.034, .034, .22, 14), LE, 0, -.18, 0); p(b0, cyl(.038, .03, .05, 14), '#f1bd73', 0, .78, 0); b0.bulb = grp(b0, 0, .84, 0); put(b0.bulb, lathe([[0, -.04], [.075, 0], [.112, .09], [.075, .18], [0, .22]], 22), T('#ff9a3d', { emissive: '#d4480f' }), 0, 0, 0); b0.tip = grp(b0, 0, 1.0, 0);
    const fire = T('#ff8a2b', { emissive: '#d8420c' }), hotc = glow('#ffe27a'), tongues = fl => [[0, 0, 0, 1.15], [.075, -.01, .03, .8], [-.075, -.01, .03, .85], [.03, -.01, -.07, .75], [-.03, 0, .08, .7]].map(([x, y, z, q]) => { const f = grp(fl, x, y, z); f.big = q; put(f, flameGeo(), fire, 0, 0, 0); put(f, flameGeo(), hotc, 0, -.004, 0, { s: [1.05, .55, 1.05], line: false, shadow: false }); return f; }), fl = r.props.flames = grp(r.handR, 0, -.06, 0), pa = r.props.palm = grp(r.root); fl.tongues = tongues(fl); pa.tongues = tongues(pa); fl.halo = put(fl, sph(.15, 16, 12), glow('#ff9a3d', .4), 0, 0, 0, { line: false, shadow: false });
    const pf = r.props.puff = grp(r.root), ash = T('#efe9e2'); pf.balls = [.13, .1, .11, .085, .075, .06].map(q => { const c = grp(pf); put(c, sph(q, 14, 10), ash); return c; });
    const em = T('#ffa63d', { emissive: '#e0480f' }); const b = r.props.bird = grp(r.root); put(b, sph(.17, 18, 12), em, 0, 0, 0, { s: [.75, .75, 1.35] }); b.wings = [1, -1].map(i => { const w = grp(b, i * .09, .05, 0); put(w, strand([[0, 0, .06], [i * .2, .05, .02], [i * .42, .02, -.1]], .14, .02, 1), em, 0, 0, 0, { s: [1, .22, 1] }); return w; }); put(b, sph(.095, 14, 10), em, 0, .09, .2); put(b, cone(.035, .11, 10), T('#ffb81f'), 0, .08, .32, { r: [1.57, 0, 0], line: false }); put(b, strand([[0, 0, -.18], [0, .05, -.32], [0, .1, -.42]], .09, .03), em, 0, 0, 0, { s: [1.3, .5, 1] });
};
