// Dev only. Freezes the loop and draws labelled stills of moves or emotes:
//   await import('/dev/contact-sheet.js').then(m => m.sheet('suri', 'moves'))
export function sheet(hero, kind = 'moves', foes = true) {
  document.querySelector('#sheet')?.remove();
  const step = (G._step ||= G.step.bind(G)); G.step = () => {};
  const tick = s => { for (let i = 0; i < Math.round(s * 60); i++) step(1 / 60); };
  const W = 400, H = 300, shots = [];
  const snap = label => { G.rend.render(G.scene, G.cam); const c = document.createElement('canvas'); c.width = W; c.height = H; const s = G.rend.domElement, k = Math.max(W / s.width, H / s.height), w = W / k, h = H / k; c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, W, H); shots.push([c, label]); };
  const fresh = () => { G.title(); G.start(-1, hero); if (G.P.id !== hero) G.swap(hero); Object.assign(G.P, { x: 0, z: 1, face: .9 }); if (foes) for (const [x, z] of [[2.6, 2.8], [3.8, 1.2], [1.2, 4.4]]) { const f = new Foe('hushling', x, z); f.hp = f.max = 9999; f.stun = 99; G.foes.push(f); } tick(1.2); G.P.face = .9; };
  if (kind === 'moves') {
    fresh(); snap('Stance');
    const beat = HEROES[hero].beat; G.key.j = true; const seen = new Set();
    for (let i = 0; i < 200 && seen.size < 3; i++) { step(1 / 60); const c = G.P.combo; if (G.P.act && !seen.has(c) && G.P.act.t < beat * .38) { seen.add(c); snap('Strike ' + (c + 1)); } }
    G.key.j = false;
    for (const [k, times] of [['q', [.16, .7]], ['e', [.35, 1.1]], ['r', [.45, 1.5]]]) { fresh(); G.press(k); let t = 0; for (const at of times) { tick(at - t); t = at; snap(HEROES[hero].skills[k].name + ' ' + at + 's'); } }
  } else if (kind === 'emotes') for (const e of HEROES[hero].emotes) { foes = false; fresh(); G.P.face = .2; G.emote(e); const d = EMOTES[e].dur; tick(d * .3); snap(emoteName(hero, e) + ' a'); tick(d * .35); snap(emoteName(hero, e) + ' b'); }
  if (kind === 'react') { shots.length = 0; for (const [st, h, k] of [['mark', 'ozan', 'a'], ['mark', 'bram', 'a'], ['burn', 'suri', 'a'], ['mark', 'suri', 'a']]) { hero = h; fresh(); G.foes.forEach(f => { f.stun = 9; f[st] = 5; f.burnN = 1; }); let seen = ''; for (let i = 0; i < 90 && !seen; i++) { G.tap = true; step(1 / 60); if (G.foes.some(f => f.react)) seen = 1; } tick(.12); UI.tick(0); snap(h + ' on ' + st + ': ' + [...document.querySelectorAll('.num.react')].map(n => n.textContent).join()); } }
  G.title();
  const d = document.createElement('div'); d.id = 'sheet'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;overflow:auto';
  for (const [c, l] of shots) { const f = document.createElement('div'); f.style.cssText = 'position:relative;min-width:0'; c.style.cssText = 'width:100%;height:auto;display:block;min-width:0'; const b = document.createElement('b'); b.textContent = l; b.style.cssText = 'position:absolute;left:4px;top:2px;color:#fff;background:#000a;padding:1px 6px;font:600 14px sans-serif'; f.append(c, b); d.append(f); }
  document.body.append(d); return shots.length;
}
export function done() { document.querySelector('#sheet')?.remove(); if (G._step) { delete G.step; G.step = G._step; } }
