'use strict';

// Brings the sculpted heroes (js/models/*.data.js, made by dev/sculpt) to life on the shared skeleton.
const MODELS = {};
const CAST = (() => {
const ARM = 0.85, LEG = 0.1; // how the limbs were held while sculpting
const NAMES = ['root', 'torso', 'head', 'armL', 'foreL', 'handL', 'fingL', 'armR', 'foreR', 'handR', 'fingR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const KIND = { skin: 0, cloth: 1, leather: 2, hair: 3, metal: 4, teeth: 5, straw: 6, leaf: 7, glass: 8, silk: 9 };
const ROUGH = [0.52, 0.86, 0.58, 0.66, 0.3, 0.35, 0.78, 0.7, 0.12, 0.55];
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bytes = (s, T = Uint8Array) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
function geometry(d) {
  if (d.geo) return d.geo;
  const g = d.geo = new THREE.BufferGeometry(), q = bytes(d.pos, Uint16Array), P = new Float32Array(d.n * 3), e = bytes(d.nr, Int8Array), N = new Float32Array(d.n * 3), mt = bytes(d.mt), ao = bytes(d.ao), cv = bytes(d.cv), X = new Uint8Array(d.n * 4), idx = bytes(d.idx), I = new (d.n > 65535 ? Uint32Array : Uint16Array)(d.t + (d.ft || 0));
  for (let i = 0; i < d.n; i++) {
    for (let c = 0; c < 3; c++) P[i * 3 + c] = d.lo[c] + q[i * 3 + c] / 65535 * (d.hi[c] - d.lo[c]);
    let x = e[i * 2] / 127, y = e[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
    X[i * 4] = mt[i]; X[i * 4 + 1] = ao[i]; X[i * 4 + 2] = cv[i];
  }
  const unzip = (z, at, n) => { for (let i = 0, k = 0, last = 0; k < n; k++) { let v = 0, s = 0, b; do { b = z[i++]; v |= (b & 127) << s; s += 7; } while (b > 127); last += v & 1 ? -((v + 1) >> 1) : v >> 1; I[at + k] = last; } };
  unzip(idx, 0, d.t); if (d.ft) unzip(bytes(d.far), d.t, d.ft); // full detail first, then the light version (dev/sculpt/far.mjs)
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('info', new THREE.BufferAttribute(X, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (d.bi) { g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(d.bi), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(d.bw), 4, true)); }
  for (const k of ['pos', 'nr', 'mt', 'ao', 'cv', 'idx', 'far', 'bi', 'bw']) delete d[k]; g.userData = { mt, near: d.t, far: d.ft || 0 }; g.setDrawRange(0, d.t); return g;
}
// Shadows use the light version, and so does the picture once a millimetre is much smaller than a pixel.
const spot = new THREE.Vector3(), LIGHT = 0.0016;
function lighter(o) {
  const g = o.geometry, { near, far } = g.userData; if (!far) return o; const pick = (small) => g.setDrawRange(small ? near : 0, small ? far : near);
  o.onBeforeShadow = () => pick(true); o.onAfterShadow = () => pick(false);
  o.onBeforeRender = (rend, _, cam) => { rend.getDrawingBufferSize(size); pick(size.y * cam.projectionMatrix.elements[5] / 2 / Math.max(.1, spot.setFromMatrixPosition(o.matrixWorld).distanceTo(cam.position)) * LIGHT < FINE); }; o.onAfterRender = () => pick(false); return o;
}
const size = new THREE.Vector2(), FINE = 0.3; // of a pixel

// ---- one material for everything a hero wears. The sculpt says what each part is made of.
const NOISE = `
float h3(vec3 p){ p=fract(p*.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function material(mats, o = {}) {
  const m = new THREE.MeshStandardMaterial({ side: o.side ?? THREE.DoubleSide, roughness: 0.8, metalness: 0, envMapIntensity: 1 }), U = m.userData.u = {
    uCol: { value: Array.from({ length: 16 }, (_, i) => new THREE.Color(mats[i]?.[1] || '#888')) }, uKind: { value: Array.from({ length: 16 }, (_, i) => KIND[mats[i]?.[0]] ?? 1) }, uRough: { value: Array.from({ length: 16 }, (_, i) => mats[i]?.[2] ?? ROUGH[KIND[mats[i]?.[0]] ?? 1]) },
    uMode: { value: 0 }, uBall: { value: [0, 1].map((i) => new THREE.Vector4(...(o.balls?.[i] || [0, 0, 0, 0]))) }, uFace: { value: o.face || null }, uHeat: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 info; flat varying float vMat; varying vec2 vInfo; varying vec3 vB; varying vec3 vBN; varying vec3 vSoft; varying float vPuff; varying vec3 vBall; uniform vec4 uBall[2];').replace('#include <begin_vertex>', `#include <begin_vertex>\nvMat=info.x; vInfo=info.yz/255.0; vPuff=0.0; vBall=vec3(0.0,1.0,0.0); vB=position; vBN=normal; ${o.face ? 'vSoft=normalMatrix*normalize(vec3(position.x,(position.y+.01)*.62,position.z+.02));' : 'vec3 sn=mix(normal,normalize(position-vec3(0.0,.0,-.02)),uBall[0].w>0.0?.85*smoothstep(.085,.105,position.y):0.0); for(int i=0;i<2;i++){ vec3 d=position-uBall[i].xyz; float l=length(d); if(uBall[i].w>0.0){ float pw=smoothstep(uBall[i].w*1.6,uBall[i].w*1.2,l); if(pw>vPuff){ vPuff=pw; vBall=normalMatrix*(d/max(l,1e-4)); } } if(uBall[i].w>0.0) sn=mix(mix(sn,normal,smoothstep(uBall[i].w*1.6,uBall[i].w*1.2,l)),d/max(l,1e-4),.72*smoothstep(uBall[i].w*1.6,uBall[i].w*1.2,l)); } vSoft=normalMatrix*sn;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying float vMat; varying vec2 vInfo; varying vec3 vB; varying vec3 vBN; uniform vec3 uCol[16]; uniform float uKind[16]; uniform float uRough[16]; uniform float uMode; varying vec3 vSoft; varying float vPuff; varying vec3 vBall; ${o.face ? 'uniform sampler2D uFace;' : ''}
      ${NOISE}
      vec3 bumped(vec3 N, float h, float k){ vec3 px=dFdx(vViewPosition), py=dFdy(vViewPosition); float hx=dFdx(h), hy=dFdy(h); vec3 a=cross(py,N), b=cross(N,px); float d=dot(px,a); return normalize(abs(d)*N-sign(d)*k*(hx*a+hy*b)); }`)
      .replace('#include <color_fragment>', `
      int mi=int(vMat+.5); float kd=uKind[mi], ao=kd==0.0?mix(vInfo.x,1.0,.5*smoothstep(.2,.5,vInfo.x)):vInfo.x, cv=vInfo.y; vec3 base=uCol[mi]; float px=length(fwidth(vB)), near=1.0-smoothstep(.0005,.0016,px), hgt=0.0, big=n3(vB*7.0)*.6+n3(vB*19.0)*.4;
      vec3 wt=abs(vBN); vec2 fuv=wt.x>wt.y&&wt.x>wt.z?vB.zy:(wt.y>wt.z?vB.xz:vB.xy);
      if(kd==0.0) base*=.98+.04*big;
      else if(kd==1.0||kd==9.0){ float w=sin(fuv.x*2100.0)*sin(fuv.y*2100.0); base*=.95+.1*big; base*=1.0+w*.03*near; base=mix(base*.74,base,smoothstep(.14,.46,cv)); base=mix(base,base*1.1+.01,smoothstep(.56,.8,cv)*.8); }
      else if(kd==2.0){ float g=n3(vB*260.0)*.5+n3(vB*95.0)*.5; base*=.72+.44*g*big+.18*big; base=mix(base*.6,base,smoothstep(.15,.5,cv)); base=mix(base,base*1.5+.03,smoothstep(.62,.98,cv)*.7); hgt=g*.0005*mix(.4,1.0,near); }
      else if(kd==3.0){ float st=n3(vec3(vB.x*420.0,vB.y*120.0,vB.z*420.0)); base*=mix(.6,1.14,smoothstep(.2,.72,cv))*(.94+.12*st); }
      else if(kd==4.0) base*=.86+.2*big;
      else if(kd==6.0){ float w=sin(vB.y*900.0+vB.x*500.0)*sin(vB.x*900.0-vB.z*700.0); base*=.72+.4*big+.12*w*near; base=mix(base*.6,base,smoothstep(.2,.55,cv)); hgt=w*.0003*near; }
      else if(kd==7.0){ base*=mix(.55,1.16,smoothstep(.2,.75,cv))*(.9+.2*n3(vB*24.0)); }
      ${o.face ? `if(kd==0.0){ vec2 fu=vec2(vB.x/.18+.5,(vB.y+.13)/.18); float fm=smoothstep(.0,.3,vBN.z)*smoothstep(.015,.04,vB.z); vec4 pt=texture2D(uFace,fu); base=mix(base,pt.rgb,pt.a*fm*step(0.0,fu.y)*step(fu.y,1.0)); }` : ''}
      float lum=dot(base,vec3(.3,.59,.11)); if(uMode==1.0) base=mix(vec3(lum),vec3(.5,.56,.6),.35)*.95; else if(uMode==2.0) base=mix(vec3(.02,.13,.3),vec3(.35,.75,.95),smoothstep(.0,.5,lum));
      diffuseColor.rgb=base*mix(.62,1.0,ao);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(uRough[mi]+(big-.5)*.16+(kd==2.0?(.5-cv)*.25:0.0),.06,1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.0;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nvec3 nTrue=normal; ${o.face?'if(kd==0.0) normal=normalize(mix(normal,normalize(vSoft),.96));':'if(kd==3.0) normal=normalize(vSoft);'} normal=bumped(normal,hgt,1.0);`)
      .replace('#include <aomap_fragment>', `
      reflectedLight.indirectDiffuse*=ao*ao; reflectedLight.indirectSpecular*=ao*ao*(kd==0.0?.6:kd==3.0?.45:1.0); reflectedLight.directDiffuse*=mix(.55,1.0,ao); reflectedLight.directSpecular*=smoothstep(.1,.7,ao)*(kd==0.0?.75:1.0);
      #if NUM_DIR_LIGHTS > 0
        vec3 Ld=directionalLights[0].direction, Lc=directionalLights[0].color, Vd=normalize(vViewPosition); float nl=dot(normal,Ld), fr=pow(1.0-clamp(dot(normal,Vd),0.0,1.0),3.5);
float br=(n3(vB*vec3(75.0,24.0,75.0))*.6+n3(vB*vec3(190.0,70.0,190.0))*.4-.5)*mix(.35,1.0,near); // brush strokes that stick to the cloth
float lit=0.0; if(kd==0.0){ vec3 q=reflectedLight.directDiffuse/max(base*Lc/PI,vec3(1e-4)); lit=dot(q,vec3(.3333))/mix(.55,1.0,ao); }
        if(kd==1.0||kd==9.0) reflectedLight.directDiffuse+=(base*.8+.02)*fr*.22*ao*Lc*smoothstep(-.6,.6,nl);
        if(false){ float bk=pow(clamp(dot(-Vd,Ld)*.5+.5,0.0,1.0),2.0); reflectedLight.directDiffuse+=(base*2.0+.02)*fr*Lc*.25*ao*(.4+bk); }
        if(kd==3.0||kd==7.0){ // drawn hair: shadow, colour and a lighter top, flat like paint, with a warm edge where the sun comes round
          vec3 am=reflectedLight.indirectDiffuse/max(base*ao*ao,vec3(1e-3)), up=(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz; float h=dot(normal,normalize(Ld+up*.8))+br*.22, k=smoothstep(mix(-.2,.1,vPuff),mix(-.13,.15,vPuff),h), top=smoothstep(.55,.62,h), a2=mix(smoothstep(.1,.42,ao),.58+.42*smoothstep(.05,.2,ao),vPuff), e=smoothstep(mix(.66,.8,vPuff),mix(.74,.87,vPuff),1.0-clamp(dot(nTrue,Vd),0.0,1.0))*smoothstep(mix(.55,.42,vPuff),mix(.65,.52,vPuff),1.0-clamp(dot(normal,Vd),0.0,1.0))*smoothstep(.35,.45,h)*mix(1.0,smoothstep(.84,.95,1.0-clamp(dot(normalize(vBall),Vd),0.0,1.0)),vPuff); k*=mix(1.0,smoothstep(.1,.26,ao),smoothstep(.8,1.0,vPuff)); float fd=max(dot(nTrue,Vd),0.0); e*=mix(1.0,1.0-smoothstep(4.5,7.5,fd/max(fwidth(fd),1e-4)),vPuff); float gl=smoothstep(.945,.96,dot(normalize(mix(nTrue,normal,.35)),normalize(Ld+Vd*.8+up*.5)))*vPuff*k; vec3 E=(am*.5+Lc/PI*.85)*mix(1.0,1.14,vPuff*k);
          reflectedLight.indirectDiffuse=base*(1.0+br*.14)*E*mix(mix(vec3(.56,.52,.66),vec3(.4,.38,.5),vPuff),vec3(.94,.88,.9),k)*mix(vec3(.6,.58,.68),vec3(1.0),a2)*mix(vec3(1.0),vec3(1.3,1.22,1.24),max(top,0.0)*a2*mix(.35,1.0,vPuff))*mix(vec3(1.0),vec3(1.3,1.22,1.24),gl*a2)+vec3(1.0,.58,.14)*Lc*e*a2*.62*smoothstep(.34,.55,ao)*smoothstep(.8,1.0,vPuff); reflectedLight.directDiffuse*=0.0; reflectedLight.directSpecular*=0.0; reflectedLight.indirectSpecular*=.0; }
        else if(kd==4.0){ // drawn metal
          float l=clamp(dot(normal,Ld)*.5+.5,0.0,1.0); vec3 E=Lc/PI*.9+.1; reflectedLight.indirectDiffuse=base*E*mix(vec3(.55,.36,.3),vec3(1.12),smoothstep(.42,.52,l))+vec3(1.0,.9,.6)*E*smoothstep(.9,.93,dot(normal,normalize(Ld+Vd)))*1.1; reflectedLight.indirectDiffuse*=mix(vec3(.62,.46,.4),vec3(1.0),smoothstep(.12,.3,dot(normal,Vd))); reflectedLight.directDiffuse*=0.0; reflectedLight.directSpecular*=0.0; reflectedLight.indirectSpecular*=0.0; }
        else if(kd!=0.0&&kd!=4.0&&kd!=8.0){ // drawn cloth and leather: clean light, a cooler shadow, a little life at the edges
          vec3 am=reflectedLight.indirectDiffuse/max(base*ao*ao,vec3(1e-3)); vec3 q=reflectedLight.directDiffuse/max(base*Lc/PI,vec3(1e-4)); float lq=dot(q,vec3(.3333)), k=smoothstep(.1,.17,lq+br*.045), a2=smoothstep(.1,.72,ao), deep=smoothstep(.2,.3,ao+br*.16), sun=smoothstep(.62,.7,lq+br*.05), rim=smoothstep(.6,.68,1.0-clamp(dot(nTrue,Vd),0.0,1.0)+br*.1)*smoothstep(.15,.3,nl); vec3 E=am*.55+Lc/PI*.84;
          reflectedLight.indirectDiffuse=base*(1.0+br*.16)*E*mix(vec3(.55,.42,.5),vec3(1.0),k)*mix(vec3(.62,.5,.56),vec3(1.0),a2)*mix(vec3(.66,.52,.56),vec3(1.0),deep)*mix(vec3(1.0),vec3(1.1,1.09,1.02),sun*k)+(base*.8+vec3(.2,.14,.05))*Lc*rim*k*a2*.2; reflectedLight.directDiffuse*=0.0; reflectedLight.directSpecular*=kd==2.0?.35:.0; reflectedLight.indirectSpecular*=kd==2.0?.35:.0; }
        else if(kd!=0.0) reflectedLight.directDiffuse+=(base*.7+.05)*fr*ao*smoothstep(-.1,.8,normal.y)*.35;
        else if(kd==0.0){ // drawn skin: one clean step from light to a warm shadow
          vec3 amb=reflectedLight.indirectDiffuse/max(base*ao*ao,vec3(1e-3)); ${o.face?`vec3 cb=vec3(abs(vB.x)-.052,vB.y+.03,vB.z-.035); float face=smoothstep(-.115,-.095,vB.y)*smoothstep(-.02,.02,vB.z), cu=(vB.y+.03)/.042, k=smoothstep(-.31,-.27,nl+.42*exp(-cu*cu)-.12*smoothstep(-.072,-.1,vB.y));
            k*=mix(1.0,smoothstep(.1,.16,lit),smoothstep(.012,.02,vB.y)); // the fringe drops its real shadow on the forehead
            k=mix(smoothstep(.0,.004,-.139+5.0*vB.x*vB.x-vB.y),k,face);`:'float k=smoothstep(.08,.2,lit);'} vec3 E=amb*.55+Lc/PI*.86; float cl=mix(1.0,smoothstep(${o.face?'.05,.5':'.12,.4'},ao),${o.face?'.4':'.75'});
          reflectedLight.indirectDiffuse=base*E*mix(vec3(.72,.57,.5),vec3(1.0),k)*mix(vec3(.78,.64,.58),vec3(1.0),cl); reflectedLight.directDiffuse=vec3(1.0,.74,.46)*Lc*smoothstep(.34,.5,fr)*k*${o.face?'mix(.03,.16,face*smoothstep(.045,.065,abs(vB.x))*smoothstep(-.1,-.07,vB.y)*smoothstep(.015,.05,vB.z))':'.13'}; reflectedLight.directSpecular*=0.0; reflectedLight.indirectSpecular*=0.0; }
      #endif`);
  };
  m.customProgramCacheKey = () => 'cast' + (o.face ? 1 : 0); return m;
}
function ink(mats) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide }), U = { uCol: { value: Array.from({ length: 16 }, (_, i) => new THREE.Color(mats[i]?.[1] || '#888').multiplyScalar(0.16).lerp(new THREE.Color('#1c0d12'), 0.55)) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 info; uniform vec3 uCol[16]; varying vec3 vInk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInk=uCol[int(info.x+.5)]; vec3 inkN=normal;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\ninkN=(bindMatrixInverse*(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*bindMatrix*vec4(inkN,0.0)).xyz;\n#endif').replace('#include <project_vertex>', '#include <project_vertex>\nfloat inkD=clamp(-mvPosition.z,.5,14.0); mvPosition.xyz+=normalize(normalMatrix*inkN)*.00085*inkD*clamp(1.25-inkD*.03,.6,1.2); mvPosition.xyz*=1.0+.012/inkD; gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vInk;').replace('#include <color_fragment>', 'diffuseColor.rgb=vInk;'); };
  m.customProgramCacheKey = () => 'castink'; return m;
}
// Light the heroes the way a sky does.
function sky(rend) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 24), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `varying vec3 p; void main(){ vec3 d=normalize(p); vec3 c=mix(vec3(1.0,.82,.62),vec3(.36,.55,.85),smoothstep(.0,.65,d.y)); c=mix(c,vec3(.30,.24,.16),smoothstep(.03,-.12,d.y)); float sun=max(dot(d,normalize(vec3(12.,26.,13.))),0.0); c+=vec3(1.0,.85,.6)*(pow(sun,60.0)*6.0+pow(sun,6.0)*.5); gl_FragColor=vec4(c,1.0); }` });
  s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(rend), t = p.fromScene(s, 0.03).texture; p.dispose(); g.dispose(); m.dispose(); return t;
}

// Dress a rig: skinned body, face, hair and eyes.
function dress(r) {
  const d = MODELS[r.id], J = r.j, id = r.id; 
  const bones = NAMES.map((n) => { if (J[n]) return J[n]; const s = n.at(-1); if (n.startsWith('hand')) return r['hand' + s]; if (n.startsWith('fing')) return (r['fing' + s] = grp(r['hand' + s], 0, -0.086, 0)); return J[n]; });
  // Headband ribbons blow sideways at rest and swing round to trail behind when the hero moves.
  const tails = []; let trail = 0, wind = 0;
  for (const [name, parent, at, k] of d.bones) { const g = Rig.prototype.swing.call(r, grp(J[parent], ...at), k); bones.push(g); if (name.startsWith('rib')) tails.push(g); }
  // where every bone was while sculpting
  for (const [n, i] of [['L', 1], ['R', -1]]) { J['arm' + n].rotation.z = i * ARM; J['leg' + n].rotation.z = i * LEG; }
  const inv = [], m4 = new THREE.Matrix4(), rel = (b) => { const m = new THREE.Matrix4(); for (let o = b; o !== r.body; o = o.parent) { o.updateMatrix(); m.premultiply(o.matrix); } return m; }; for (const b of bones) inv.push(rel(b).invert());
  for (const n of ['L', 'R']) { J['arm' + n].rotation.z = 0; J['leg' + n].rotation.z = 0; }
  const M = material(d.mats, { balls: d.look.puffs }), MF = material(d.mats, { face: ANIME.texture(id, 'calm') }), body = new THREE.SkinnedMesh(geometry(d.body), M);
  body.frustumCulled = false; body.castShadow = body.receiveShadow = true; r.body.add(body); body.bind(new THREE.Skeleton(bones, inv), m4);
  const f = new THREE.Mesh(geometry(d.face), MF), hair = new THREE.Mesh(geometry(d.hair), M); f.castShadow = hair.castShadow = f.receiveShadow = hair.receiveShadow = true; r.skull.add(f, hair); [body, f, hair].forEach(lighter);
  // thin ink line around everything, a hull turned inside out
  const line = (g, skin) => { const o = skin ? new THREE.SkinnedMesh(g, ink(d.mats)) : new THREE.Mesh(g, ink(d.mats)); o.frustumCulled = !skin; r.own.push(o.material); if (skin) o.bind(body.skeleton, m4); return lighter(o); };
  r.body.add(line(body.geometry, 1)); r.skull.add(line(f.geometry), line(hair.geometry));
  if (d.look.head) r.skull.scale.setScalar(d.look.head); r.own.push(M, MF); r.fm = M;
  const face = MF.userData.u.uFace, show = (e) => { const own = (e === 'half' || e === 'blink') && LOOKS[id].paint?.moods && ['soft', 'sad', 'fierce'].includes(open); shown = own ? `${open}-${e}` : e; face.value = ANIME.texture(id, shown); }; let now = 'calm', open = 'calm', shown = 'calm', side = false, next = null, t = 0; const closed = (e) => ANIME.MOOD[e]?.lid < 0.3;
  // Some moods have a second drawing for when the head is turned well away from the camera.
  const from = new THREE.Vector3(), lod = f.onBeforeRender; f.onBeforeRender = (rend, scene, cam, ...a) => {
    lod(rend, scene, cam, ...a); if (!LOOKS[id].paint?.moods?.[shown]?.side) return;
    f.worldToLocal(from.setFromMatrixPosition(cam.matrixWorld)); side = Math.abs(Math.atan2(from.x, from.z)) > (side ? 0.8 : 0.88); face.value = ANIME.texture(id, side ? shown + '-side' : shown);
  };
  // eyes close and open through a half-shut drawing, the way they are animated by hand
  return r.cast = { mode(v) { for (const q of [M, MF]) q.userData.u.uMode.value = v; }, mood(e) { if (!ANIME.MOOD[e]) e = 'calm'; if (e === now) return; if (e !== 'blink') open = e; if (closed(e) !== closed(now) && (e === 'blink' || now === 'blink')) { show('half'); next = e; t = 0.05; } else { show(e); next = null; } now = e; }, tick(dt) { wind += dt * (3 + trail * 9); trail += (clamp((r.vel || 0) / 2.5, 0, 1) - trail) * Math.min(1, dt * 14); tails.forEach((g, i) => { g.rotation.y = -.55 - trail * (.7 - i * .2) + Math.sin(wind + i * 1.7) * (.09 + trail * .1); g.rotation.z = Math.sin(wind * .8 + i * 2.3) * .07 + trail * (i ? -.1 : .1); const o = r.dangles.find((q) => q.g === g); if (o) o.b = trail * (i ? .22 : .42); }); if (next && (t -= dt) <= 0) { show(next); next = null; } } };
}
return { dress, sky, material };
})();
