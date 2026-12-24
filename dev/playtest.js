// Dev only. In the console: await import('/dev/playtest.js'); await bot(0)
// Plays a chapter through the real input paths, faster than real time.
window.__err = []; addEventListener('error', e => __err.push(e.message + ' ' + e.filename + ':' + e.lineno)); addEventListener('unhandledrejection', e => __err.push('rej ' + (e.reason?.stack || e.reason)));
window.bot = async (ch, pick = 0, maxSim = 900) => {
  const orig = G.step, real = orig.bind(G); G.step = () => { }; const log = [], used = {}; let sim = 0, defeats = 0, last = '', done = false;
  G.gentle = true; G.start(ch); const dt = 1 / 30;
  while (sim < maxSim) {
    const P = G.P, panel = document.querySelector('#panel'); G.key = {}; G.stick = [0, 0];
    if (!panel.hidden) { const t = panel.textContent; if (t.includes('hush closes')) { defeats++; panel.querySelector('button').click(); } else if (t.includes('How do you answer')) panel.querySelectorAll('.opt')[pick].click(); else { log.push('END ' + t.slice(0, 70)); done = true; break; } }
    else if (G.mode === 'talk') UI.next();
    else if (G.mode === 'play' && !P.down) {
      const goal = document.querySelector('#goal span').textContent; if (goal !== last && !/s left/.test(goal)) { log.push(sim.toFixed(0) + 's ' + goal); last = goal; }
      const foe = nearest(P, 60), at = G.goalAt, go = (t, stop) => { const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz); if (d > stop) G.stick = [dx / d, dz / d]; return d; };
      if (foe) { const R = { suri: 2.2, bram: 2.6, nerin: 8, ozan: 3.4 }[P.id] + foe.r, d = go(foe, R); G.key.j = d < R + 1.5; if (Math.random() < .03) { const k = 'qer'[Math.floor(Math.random() * 3)], cd = P.cds[P.id][k], en = P.en[P.id]; G.press(k); if (k === 'r' ? en >= 100 && P.en[P.id] < 100 : !cd && P.cds[P.id][k] > 0) used[P.id + '.' + k] = 1; } if (Math.random() < .03) G.press('d'); if (Math.random() < .008 || P.mute[P.id] > 0) G.swap(G.party[Math.floor(Math.random() * G.party.length)]); }
      else if (at?.need && at.hushed) { if (go(at, 2.4) < 3) { G.stick = [0, 0]; if (!P.emote) G.emote(at.need); } if (P.emote) G.stick = [0, 0]; }
      else if (at?.h) { if (P.id !== at.h) G.swap(at.h); G.key.j = go(at, 2.2) < 3; }
      else if (at) go(at, .5);
    }
    try { real(dt); } catch (e) { __err.push('step ' + e.stack); break; } sim += dt; for (let i = 0; i < 4; i++) await null; if (Math.random() < .02) await new Promise(r => setTimeout(r, 0));
  }
  G.stick = [0, 0]; G.key = {}; G.step = orig; return { ch, done, sim: +sim.toFixed(0), defeats, used: Object.keys(used).sort().join(' '), log, err: __err.slice(0, 5), pos: [+G.P.x.toFixed(1), +G.P.z.toFixed(1)], foes: alive().map(f => f.type + Math.round(f.hp)) };
};
