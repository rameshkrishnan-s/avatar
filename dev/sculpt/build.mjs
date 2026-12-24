// node dev/sculpt/build.mjs suri [bram nerin ozan] [--draft] : sculpts heroes and writes js/models/<name>.data.js
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { finish, pack } from './lib.mjs';
import { lighten } from './far.mjs';
const load = async (name) => (await import(`./${name}.mjs`)).default();
if (!isMainThread) {
  const H = await load(workerData.name);
  parentPort.on('message', ([set, i]) => { const t = Date.now(), r = finish(H[set][i], H[set + 'Scene'], workerData.draft); r.ms = Date.now() - t; parentPort.postMessage([set, i, r]); });
  parentPort.postMessage(null);
} else {
  const draft = process.argv.includes('--draft'), names = process.argv.slice(2).filter((a) => a[0] !== '-'), size = Math.max(1, Math.floor(10 / names.length));
  await Promise.all(names.map(async (name) => {
    const t0 = Date.now(), H = await load(name), done = { body: [], head: [] }, vol = (p) => { const b = p.f.box; return (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]) / p.h ** 2; };
    const jobs = ['body', 'head'].flatMap((s) => H[s].map((p, i) => [s, i, (p.name.includes('puff') || p.name === 'face' ? 50 : 1) * vol(p)])).sort((a, b) => b[2] - a[2]);
    await new Promise((ok, bad) => { let busy = size; for (let i = 0; i < size; i++) { const w = new Worker(new URL(import.meta.url), { workerData: { name, draft } }); w.on('error', bad); w.on('message', (m) => { if (m) done[m[0]][m[1]] = m[2]; const j = jobs.shift(); if (j) w.postMessage(j.slice(0, 2)); else { w.terminate(); if (!--busy) ok(); } }); } });
    if (process.argv.includes('--parts')) for (const s of ['body', 'head']) for (const p of done[s]) console.log(`  ${p.name.padEnd(14)} ${String(p.before).padStart(6)} > ${String(p.I.length / 3).padStart(6)}  ${p.ms} ms`);
    const data = { mats: H.mats, look: H.look, bones: H.bones, body: pack(done.body), face: pack(done.head.filter((p) => p.face)), hair: pack(done.head.filter((p) => !p.face)) };
    const text = `MODELS[${JSON.stringify(name)}] = ${JSON.stringify(data)};\n`; writeFileSync(new URL(`../../js/models/${name}.data.js`, import.meta.url), text);
    console.log(`${name}: ${[data.body, data.face, data.hair].map((p) => p.t / 3).join(' + ')} triangles, ${(text.length / 1e6).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(1)} s`); lighten(name);
  }));
}
