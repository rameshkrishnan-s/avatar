'use strict';
// Everything drawn in HTML: HUD, dialogue, menus, emote wheel, touch controls.
const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const UI = {
  root: null, faces: {}, nums: [], keys: { a: 'J', q: 'Q', e: 'E', r: 'R' },
  init() {
    this.root = $('#game'); $('#skills').innerHTML = ['a', 'q', 'e', 'r'].map(k => `<button class="sk ${k}" data-k="${k}"><i class="cool"></i><span class="ic"></span><b>${this.keys[k]}</b></button>`).join('') + `<button class="sk d" data-k="d" aria-label="Dash">${`<i class="cool"></i><span class="ic">${svg('dash')}</span><b>Space</b>`}</button>`;
    $('#emoBtn').innerHTML = svg('smile') + '<b>T</b>'; $('#menuBtn').innerHTML = svg('menu');
    for (let i = 0; i < 26; i++) { const n = el('div', 'num'); $('#fxl').append(n); this.nums.push({ n, t: 0 }); }
    document.querySelectorAll('.sk').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); const k = b.dataset.k; if (k === 'a') { G.key.touchA = true; G.tap=true; } else G.press(k); }); for (const v of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(v, () => { if (b.dataset.k === 'a') G.key.touchA = false; }); });
    $('#emoBtn').addEventListener('click', () => this.wheel()); $('#menuBtn').addEventListener('click', () => G.pause());
    $('#talk').addEventListener('click', () => this.next()); this.stick(); $('#leave').onclick=()=>G.title();
  },
  stick() { const s = $('#stick'), k = s.firstElementChild; let id = null; const mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } G.stick = l > .18 ? [x, y] : [0, 0]; k.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); for (const v of ['pointerup', 'pointercancel']) s.addEventListener(v, () => { id = null; G.stick = [0, 0]; k.style.transform = ''; }); },
  name: id => HEROES[id]?.name || FOLK[id] || VOICES[id] || id,
  hud(on) { this.root.classList.toggle('hud', on); this.root.classList.toggle('practice',on && G.practice); },
  party() { $('#party').innerHTML = G.party.map((h, i) => `<button class="pc" data-h="${h}" style="--c:${HEROES[h].color}"><img src="${this.faces[h]}" alt=""><span><b>${G.practice ? HEROES[h].element : HEROES[h].name}</b><i class="hp"><u></u></i><i class="en"><u></u></i></span><kbd>${i + 1}</kbd></button>`).join(''); document.querySelectorAll('.pc').forEach(b => b.addEventListener('click', () => G.swap(b.dataset.h))); this.skills(); },
  skills() { const H = HEROES[G.P.id]; for (const k of ['a', 'q', 'e', 'r']) { const b = $('.sk.' + k); b.querySelector('.ic').innerHTML = svg(H.skills[k].icon); b.title = H.skills[k].name + ': ' + H.skills[k].desc; b.setAttribute('aria-label', H.skills[k].name); } $('#skills').style.setProperty('--c', H.color);
    if(G.practice) $('#moves').innerHTML = ['a','q','e','r'].map(k=>`<span><kbd>${this.keys[k]}</kbd> ${H.skills[k].name}</span>`).join(''); },
  tick(dt) {
    const P = G.P; if (this.root.classList.contains('hud')) {
      for (const b of $('#party').children) { const h = b.dataset.h; b.classList.toggle('on', h === P.id); b.classList.toggle('ko', P.hp[h] <= 0); b.classList.toggle('mute', P.mute[h] > 0); b.querySelector('.hp u').style.width = P.hp[h] / HEROES[h].hp * 100 + '%'; b.querySelector('.en u').style.width = P.en[h] + '%'; b.classList.toggle('full', P.en[h] >= 100); }
      for (const k of ['q', 'e']) { const m = G.practice ? 1 : HEROES[P.id].skills[k].cd, c = P.cds[P.id][k]; $(`.sk.${k} .cool`).style.height = clamp(c / m, 0, 1) * 100 + '%'; } $('.sk.r .cool').style.height = 100 - P.en[P.id] + '%'; $('.sk.r').classList.toggle('ready', P.en[P.id] >= 100); $('.sk.d .cool').style.height = clamp(P.cd.d / .75, 0, 1) * 100 + '%';
      const b = G.bossRef; $('#boss').hidden = !b; if (b) { $('#boss b').textContent = b.name; $('#boss u').style.width = Math.max(0, b.hp / b.max * 100) + '%'; }
      const g = G.goalAt, a = $('#arrow'); if (g && G.mode === 'play') { const p = this.proj(g.x, 1.5, g.z), w = innerWidth, h = innerHeight, off = p.x < 40 || p.x > w - 40 || p.y < 90 || p.y > h - 90; a.hidden = !off; if (off) { const t = Math.atan2(p.y - h / 2, p.x - w / 2); const x = clamp(w / 2 + Math.cos(t) * w * .42, 46, w - 46), y = clamp(h / 2 + Math.sin(t) * h * .36, 110, h - 130); a.style.transform = `translate(${x}px,${y}px) rotate(${t}rad)`; } } else a.hidden = true;
    }
    for (const n of this.nums) if (n.t > 0) { n.t -= dt; const p = this.proj(n.x, n.y + (.8 - n.t) * 1.8, n.z); n.n.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; n.n.style.opacity = Math.min(1, n.t * 3); if (n.t <= 0) n.n.style.opacity = 0; }
    for (const n of G.npcs) { if (!n.tag) continue; const d = Math.hypot(n.x - P.x, n.z - P.z), show = G.mode === 'play' && d < 13 && (n.hushed || n.sayT > 0); n.tag.hidden = !show; if (show) { const p = this.proj(n.x, 2.7, n.z); n.tag.style.transform = `translate(${clamp(p.x, 110, innerWidth - 110)}px,${p.y}px) translate(-50%,-100%)`; n.tag.classList.toggle('near', d < 5.5 || n.sayT > 0); n.tag.innerHTML !== n.html && (n.tag.innerHTML = n.html); } }
  },
  proj(x, y, z) { const v = (this.v ??= new V3()).set(x, y, z).project(G.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  num(o, t, c = '') { const n = this.nums[this.ni = ((this.ni || 0) + 1) % this.nums.length]; n.n.textContent = t; n.n.className = 'num ' + c; n.t = .8; n.x = o.x + rnd(-.4, .4); n.y = (o.boss ? 3.4 : 1.9); n.z = o.z; },
  goal(t) { $('#goal span').textContent = t; $('#goal').hidden = !t; $('#goal').classList.remove('pop'); void $('#goal').offsetWidth; $('#goal').classList.add('pop'); },
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  flash() { const e = $('#hurt'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  card(big, small) { const e = $('#card'); e.innerHTML = `<h2>${big}</h2><p>${small}</p>`; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  say(lines) { return new Promise(res => { this.q = { lines, i: 0, res }; $('#talk').hidden = false; this.line(); }); },
  line() { const q = this.q, [who, t] = q.lines[q.i]; $('#talk img').src = this.faces[who] || ''; $('#talk img').hidden = !this.faces[who]; $('#talk b').textContent = this.name(who); $('#talk').style.setProperty('--c', HEROES[who]?.color || (who === 'oressa' ? '#c79cf2' : who === 'vael' ? '#ff8fb5' : '#ffc23d')); q.t = 0; q.full = t; $('#talk p').textContent = ''; G.speaker = who; },
  type(dt) { const q = this.q; if (!q || q.t >= q.full.length) return; const a = Math.floor(q.t); q.t = Math.min(q.full.length, q.t + dt * 52); if (Math.floor(q.t) > a) { $('#talk p').textContent = q.full.slice(0, Math.floor(q.t)); if (Math.floor(q.t) % 3 === 0) Snd.play('talk'); } },
  next() { const q = this.q; if (!q) return; if (q.t < q.full.length) { q.t = q.full.length; $('#talk p').textContent = q.full; return; } Snd.play('ui'); if (++q.i < q.lines.length) this.line(); else this.endTalk(); },
  endTalk() { const q = this.q; this.q = null; $('#talk').hidden = true; q?.res(); },
  wheel(v = !this.wheelOpen) { if (v && !['play', 'title'].includes(G.mode)) return; this.wheelOpen = v; const w = $('#wheel'); w.hidden = !v; if (!v) return; const H = HEROES[G.P.id], K = 'ZXCVBN'; w.innerHTML = `<div class="hub"><b>${H.name}</b><span>Pick a gesture</span></div>` + H.emotes.map((e, i) => { const a = i / 6 * TAU - Math.PI / 2; return `<button data-e="${e}" class="${i > 3 ? 'sig' : ''}" style="--x:${Math.cos(a)};--y:${Math.sin(a)};--c:${H.color}">${svg(EMOTES[e].icon)}<span>${emoteName(G.P.id, e)}</span><kbd>${K[i]}</kbd></button>`; }).join(''); w.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.wheel(false); G.emote(b.dataset.e); })); },
  panel(html, cls = '') { const p = $('#panel'); p.className = cls; p.innerHTML = html; p.hidden = false; p.querySelector('button')?.focus({ preventScroll: true }); return p; },
  close() { $('#panel').hidden = true; $('#panel').innerHTML = ''; },
  choice(title, opts) { return new Promise(res => { const p = this.panel(`<div class="sheet choice"><h2>${title}</h2>${opts.map(([k, a, b]) => `<button class="opt" data-k="${k}">${svg(EMOTES[k].icon)}<span><b>${a}</b>${b}</span></button>`).join('')}</div>`, 'low'); p.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { this.close(); res(b.dataset.k); })); }); },
  title() {
    this.hud(false);
    const sv = G.save, resume = sv.last > 0 && !sv.done;
    const p = this.panel(`<div class="coverMenu">
      <h1><span>The</span> Unrung<br> Bell</h1>
      <div class="seals">${ORDER.map((h,i)=>`<button data-hero="${h}" aria-label="Practice ${HEROES[h].element.toLowerCase()}bending with ${HEROES[h].name}" title="${HEROES[h].name} · ${HEROES[h].element}">${svg(['air','earth','water','flame'][i])}</button>`).join('')}</div>
      <nav><button data-a="practice">Practice bending</button>
        <button data-a="go">${resume ? 'Continue chapter ' + (sv.last + 1) : 'Begin the story'}</button>
        <button data-a="he">Heroes &amp; moves</button>
        <button data-a="ch">Chapters</button>
        <button data-a="how">How to play</button></nav>
    </div>`, 'cover');
    const actions = {
      practice: () => G.start(-1), go: () => G.start(resume ? sv.last : 0),
      ch: () => this.chapters(), he: () => this.heroes(0), how: () => this.how(() => this.title())
    };
    p.querySelector('[data-a=practice]').focus({preventScroll:true});
    p.querySelectorAll('button').forEach(b => b.onclick = () => {
      Snd.init(); Snd.play('ui');
      if (b.dataset.hero) G.start(-1,b.dataset.hero);
      else actions[b.dataset.a]();
    });
  },
  chapters() { const p = this.panel(`<div class="sheet"><h2>Chapters</h2><p>Jump to any chapter. Your progress is saved in this browser only.</p>${CHAPTERS.map((c, i) => `<button class="opt" data-i="${i}" ><em>${i + 1}</em><span><b>${c.title}</b>${c.place}</span></button>`).join('')}<button class="back">Back</button></div>`); p.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => G.start(+b.dataset.i))); p.querySelector('.back').addEventListener('click', () => this.title()); },
  how(back) { const K = [['Move', 'W A S D or arrows'], ['Strike', 'J or left click'], ['Skills', 'Q and E'], ['Ultimate', 'R when the ring is full'], ['Dash', 'Space, dodges anything'], ['Swap hero', '1 2 3 4'], ['Emotes', 'Z X C V B N, or T for the wheel'], ['Pause', 'Esc or P'], ['Sound', 'M']]; const p = this.panel(`<div class="sheet"><h2>How to play</h2><dl>${K.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h3>Element reactions</h3><ul class="react">${Object.values(REACT).map(q => `<li><b>${q.name}</b> ${q.how}: ${q.does}.</li>`).join('')}</ul><p>In practice, swap between all four heroes and try any ultimate immediately. Hold strike for a three-hit combo. In the story, hushed people cannot hear you. Stand close, read what they are doing, and answer with the right gesture. Finishing an emote near foes also charges your ultimate. On a phone, use the stick and the round buttons.</p><button class="back">Got it</button></div>`); p.querySelector('.back').addEventListener('click', back); },
  heroes(i) {
    const id = ORDER[i], H = HEROES[id]; G.focus = i; G.P.id = id; ORDER.forEach(h => G.rigs[h].root.visible = h===id); const p = this.panel(`<div class="hero" style="--c:${H.color}"><div class="tabs">${ORDER.map((h, j) => `<button data-t="${j}" class="${j === i ? 'on' : ''}" style="--c:${HEROES[h].color}"><img src="${this.faces[h]}" alt="">${HEROES[h].name}</button>`).join('')}</div><div class="info"><h2>${H.name}<small>${H.title}</small></h2><p>${H.blurb}</p><ul>${['a', 'q', 'e', 'r'].map(k => `<li><span class="ic">${svg(H.skills[k].icon)}</span><div><b>${H.skills[k].name}</b> <kbd>${this.keys[k]}</kbd><br>${H.skills[k].desc}</div></li>`).join('')}</ul><p class="pas">${H.passive}</p><button class="train">Practice with ${H.name}</button><h3>Emotes</h3><div class="emos">${H.emotes.map(e => `<button data-e="${e}">${svg(EMOTES[e].icon)}${emoteName(id, e)}</button>`).join('')}</div><button class="back">Back</button></div></div>`, 'side');
    p.querySelector('.train').onclick=()=>G.start(-1,id);
    p.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => this.heroes(+b.dataset.t))); p.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { Snd.init(); G.emote(b.dataset.e); })); p.querySelector('.back').addEventListener('click', () => { G.focus = -1; this.title(); });
  },
  pause() { const p = this.panel(`<div class="sheet"><h2>Paused</h2><button data-a="r">Resume</button><button data-a="h">How to play</button><button data-a="g">Difficulty: ${G.gentle ? 'Gentle' : 'Standard'}</button><button data-a="s">Sound: ${Snd.on ? 'on' : 'off'}</button><button data-a="c">${G.practice ? 'Reset practice' : 'Restart chapter'}</button><button data-a="t">Quit to title</button></div>`); const A = { r: () => G.pause(), h: () => this.how(() => this.pause()), g: () => { G.gentle = !G.gentle; G.store(); this.pause(); }, s: () => { Snd.toggle(); this.pause(); }, c: () => G.start(G.ch,G.P.id), t: () => G.title() }; p.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', A[b.dataset.a])); },
  defeat() { return new Promise(res => { const p = this.panel(`<div class="sheet"><h2>The hush closes in</h2><p>Everyone needs a breath. Your heroes will be back at full strength at the start of this fight.</p><button data-r="0">Try again</button><button data-r="1">Try again on Gentle (less damage)</button></div>`); p.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { if (b.dataset.r === '1') { G.gentle = true; G.store(); } this.close(); res(); })); }); },
  done(i) { return new Promise(res => { const C = CHAPTERS[i], N = CHAPTERS[i + 1]; const p = this.panel(`<div class="sheet"><h2>Chapter ${i + 1} complete</h2><p>${C.title} is awake again.</p><button class="big">Next: ${N.title}</button><button>Back to title</button></div>`); const b = p.querySelectorAll('button'); b[0].addEventListener('click', () => { this.close(); res(true); }); b[1].addEventListener('click', () => { this.close(); res(false); }); }); },
  ending(k) { const [t, d] = ENDINGS[k]; const p = this.panel(`<div class="title end"><h1>${t}</h1><p>${d}</p><p>Thank you for playing The Unrung Bell. There is another ending, if you answer Oressa differently.</p><nav><button class="big">Back to title</button></nav></div>`, 'titlep'); p.querySelector('button').addEventListener('click', () => G.title()); }
};
