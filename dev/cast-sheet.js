// Dev only. Heroes side by side: await import('/dev/cast-sheet.js').then(m => m.sheet([[yaw, height, distance], ...], ['suri'], setup, columns))
export function sheet(views, ids = ORDER, setup, cols = ids.length, W = 480, H = 640) {
  document.querySelector('#sheet')?.remove(); const step = (G._step ||= G.step.bind(G)); G.step = () => {}; const cells = [];
  for (const id of ids) {
    G.title(); G.start(-1, id); if (G.P.id !== id) G.swap(id); Object.assign(G.P, { x: 0, z: 0, face: 0 }); for (let i = 0; i < 90; i++) step(1 / 60);
    const r = G.rig(), P = G.P, hd = new THREE.Vector3(); setup?.(r, step); if (r.cast && !setup) { r.cast.mood('calm'); for (let i = 0; i < 60; i++) r.cast.tick(1 / 30, 0); } const el = G.rend.domElement, k = r.look.h, cam = new THREE.PerspectiveCamera(24, el.width / el.height, 0.05, 200);
    r.root.updateMatrixWorld(true); r.skull.getWorldPosition(hd); for (const [yaw, y, dist] of views) { if (y === 'face') { const a = r.root.rotation.y + yaw; cam.position.set(hd.x + Math.sin(a) * dist, hd.y + .02, hd.z + Math.cos(a) * dist); cam.lookAt(hd.x, hd.y - .005, hd.z); G.rend.render(G.scene, cam); } else {
      const a = r.root.rotation.y + yaw; cam.position.set(P.x + Math.sin(a) * dist * k, y * k + 0.06, P.z + Math.cos(a) * dist * k); cam.lookAt(P.x, y * k, P.z); G.rend.render(G.scene, cam); }
      const c = document.createElement('canvas'); c.width = W; c.height = H; const w = Math.min(el.width, el.height * W / H), h = w * H / W; c.getContext('2d').drawImage(el, (el.width - w) / 2, (el.height - h) / 2, w, h, 0, 0, W, H); c.style.cssText = 'width:100%;height:auto'; cells.push(c);
    }
  }
  const d = document.createElement('div'); d.id = 'sheet'; d.style.cssText = `position:fixed;inset:0;z-index:99;background:#222;overflow:auto;display:grid;align-content:start;gap:3px;grid-template-columns:repeat(${cols},1fr)`;
  if (ids.length > 1) for (let v = 0; v < views.length; v++) ids.forEach((_, i) => d.append(cells[i * views.length + v])); else d.append(...cells); document.body.append(d); G.step = step; G.step = () => {}; return cells.length;
}
