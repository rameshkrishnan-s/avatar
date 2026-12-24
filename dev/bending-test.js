// From the title screen in the browser console, run await import('/dev/bending-test.js').then(m => m.checkBending())
export function checkBending() {
  if (G.mode !== 'title') throw new Error('Start the check from the main menu');
  const saved = localStorage.getItem('unrung-bell');
  const tick = (frames) => {
    for (let i = 0; i < frames; i++) G.step(1 / 60);
  };
  const assert = (ok, label) => {
    if (!ok) throw new Error(label);
  };
  const tested = [];
  try {
    G.start(-1);
    for (const id of ORDER) {
      G.swap(id);
      assert(G.P.id === id && !G.shots.length && !G.zones.length && !G.freeze, id + ' switch');
      for (const key of ['a', 'q', 'e', 'r']) {
        const name = HEROES[id].skills[key].name;
        if (key === 'a') {
          G.key.j = true;
          tick(1);
          assert(G.rig().anim === 'bendRight', name + ' opening');
          const hits = new Set();
          for (let i = 0; i < 120 && !hits.has(2); i++) {
            tick(1);
            hits.add(G.P.combo);
          }
          G.key.j = false;
          assert(hits.size === 3, name + ' combo');
        } else {
          G.press(key);
          assert(G.P.act && G.P.act.t > 0, name + ' cast');
        }
        // The ground fissure travels out from Bram after his foot lands.
        tick(id === 'bram' && key === 'a' ? 28 : 18);
        assert(G.fx.tmp.length || G.shots.length || G.zones.length || G.P.mirror > 0, name + ' effect');
        assert(Number.isFinite(G.P.x + G.P.z + G.rig().j.root.position.y), name + ' pose');
        tested.push(name);
        tick(54);
      }
    }
    assert(saved === localStorage.getItem('unrung-bell'), 'Practice changed the chapter save');
    return tested;
  } finally {
    G.key = {};
    G.title();
  }
}
