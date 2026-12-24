// Head space in metres, facing +z.
import { S, C, abs, max, sqrt, PI, atan2, clamp, lerp, sm, bell, smax, smin,
  boxed, grow, mesh, ell, cone, curve, union, mirror } from './lib.mjs';
import { mats } from './suri.mjs';

// Oval locks with tapered shadow strokes, in mm.
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
const offset = (p, u, d) => u.map((v,i) => p[i] + v*d);
const strokes = () => ({ P: [], N: [], I: [], AO: [] });
function sweep(g, path, up, flat, phase = 0, puff = false) {
  const angles = [-1.6,-1.06,-0.7,-0.53,-0.34,0.15,0.32,0.49,1.06,1.7,2.55,3.68];
  const n = angles.length, start = g.AO.length, last = path.length - 1;
  for (let i = 0; i <= last; i++) {
    const p = path[i], a = path[max(0,i-1)], b = path[Math.min(last,i+1)], t = i / last;
    const delta = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], dir = unit(delta);
    const side = unit(cross(up(p,t), dir)), out = cross(dir,side);
    const slope = clamp((a[3]-b[3]) / Math.hypot(...delta), -0.75, 0.75);
    const r = max(p[3],0.08), base = start + i*n;
    angles.forEach((angle,j) => {
      const u = angle + 0.16*S(6*t+phase), w = S(u), h = C(u);
      const v = offset(offset(p, side, w*r), out, h*r*flat);
      g.P.push(...v.map(x => x/1000));
      g.N.push(...unit(offset(offset(out.map(x => x*h), side, w*flat), dir, slope*flat)));
      const fade = j === 3 ? sm(0,0.25,t)*sm(0.87,0.62,t) : sm(0.22,0.48,t)*sm(1,0.74,t);
      const shade = puff && j === 1 ? 0.43-0.36*sm(0.05,0.31,t)*sm(1,0.72,t) : h < 0 ? 0.21 : 0.76;
      g.AO.push(j === 3 || j === 6 ? 0.53-0.5*fade : shade);
      const k = base+j, l = base+(j+1)%n;
      if (i) g.I.push(k-n,k,l, k-n,l,l-n);
      if (j > 0 && j < n-1) {
        if (!i) g.I.push(base,k,k+1);
        if (i === last) g.I.push(base,k+1,k);
      }
    });
  }
}

export default function ({ D, hd, body, at, HAIR, RED, GOLD }) {
  mats[HAIR][1] = '#614866';

  const capHeight = (y,back) => 0.008 - 0.007*sm(0.061,0.107,y) - 0.002*back*sm(0.1,0.07,y);
  // Use a smooth cap for occlusion.
  const cap = boxed((x, y, z) => {
    const a = abs(atan2(x, z + 0.005));
    const X = abs(x), back = sm(1.55, 2.46, a);
    const edge = 0.046 + 0.004 * bell(a,0.3,0.2) - 0.012 * sm(0.33, 0.89, a) - 0.038 * sm(0.76, 1.34, a)
      - 0.034 * sm(1.68, 2.19, a) - 0.021 * sm(2.05, 2.87, a)
      + 0.002 * bell(X, 0.031, 0.02) * back;
    const depth = y - edge;
    const height = capHeight(y,back);
    const thick = 0.001 + (height - 0.00055 * bell(x, 0, 0.003)) * sm(0, 0.022, depth);
    return smax(D.skull(x, y, z) - thick, -depth * 0.72, 0.005);
  }, [-0.1, -0.07, -0.13, 0.1, 0.15, 0.11]);
  // Fan rows from the part and hairline to the ties.
  function comb() {
    const g = strokes(), origin = [0,0.034,-0.016], tie = unit([1,0.53,-0.48]);
    const outline = [
      [0,46,94],[0,81,79],[0,112,47],[0,132,6],[0,129,-41],
      [0,114,-76],[0,89,-99],[0,55,-113],[0,21,-114],[0,-13,-103],[0,-56,-66],
      [24,-51,-61],[39,-49,-52],[53,-40,-46],[65,-30,-37],[76,-12,-22],
      [82,0,6],[76,9,32],[66,26,51],[52,36,69],[24,50,88],[0,46,94]
    ];
    const rows = 15, count = (outline.length-1)*6;
    const hairline = curve(outline,count*4);
    for (const s of [-1,1]) {
      const start = g.AO.length;
      for (let j = 0; j < count; j++) {
        const [x,y,z] = hairline[12*Math.floor(j/3)+[0,2,4][j%3]];
        const d = unit([max(x,0),y-34,z+16]);
        for (let i = 0; i <= rows; i++) {
          const t = (i/rows)**1.25;
          const twist = (0.15-0.44*sm(24,7,j))*S(PI*t);
          const pull = offset(d,cross(tie,d),twist);
          const ray = unit(tie.map((q,k) => lerp(pull[k],q,t)));
          let r = 0.108;
          for (let k = 0; k < 9; k++) r -= D.skull(...offset(origin,ray,r));
          const p = offset(origin,ray,r);
          const height = capHeight(p[1],sm(0,-0.08,p[2]));
          const lift = (height - 0.00055*bell(p[0],0,0.003)) * (max(sm(0,3,j)*sm(60,57,j), sm(0,4,i)));
          const groove = j%3 === 1 ? sm(0.03,0.34,t)*sm(0.92,0.67,t) : 0;
          const taper = sm(76,81,j)*sm(98,92,j)*sm(3,0,i);
          const gather = sm(0.006,0.035,p[0])*sm(0.078,0.05,p[0])*sm(0.076,0.112,p[1]);
          const pinch = bell(t,0.38,0.052)*sm(0.062,0.102,p[1]);
          const ridge = 0.004*bell(j,9,2.6) + 0.005*bell(j,16,3.6) + 0.003*bell(j,24,3.6);
          const q = offset(origin,ray,r+lift+ridge*gather+0.0014*gather*(1-pinch)-0.00092*groove+taper*(0.0006*S(j*0.93)-0.00035));
          // The hairline follows the back of the neck below the skull.
          const neck = sm(52,59,j)*sm(72,65,j)*sm(4,0,i);
          if (neck > 0) {
            q[1] = lerp(q[1],y/1000+0.004*i,neck);
            let z = -0.106;
            for (let k = 0; k < 15; k++) z += D.skull(q[0],q[1],z);
            q[2] = lerp(q[2],z-0.0006-0.006*sm(0,4,i),neck);
          }
          const n = unit([q[0]*1.39,q[1]-0.034,q[2]+0.016]);
          g.P.push(s*q[0],q[1],q[2]);
          g.N.push(s*n[0],n[1],n[2]);
          const inner = sm(0.3,0.61,t);
          const dip = sm(0.12,0.38,t+0.09*C(j))*sm(0.83,0.58,t);
          const line = j%3 === 1 ? 0.45-dip*(0.28+0.065*C(j)) : 0.68;
          const part = sm(0.095,0.12,p[1])*bell(p[0],0,0.004);
          const combed = sm(44,55,j)*sm(82,71,j)*sm(5,1,i);
          const roots = sm(100,110,j)*sm(5,0,i);
          g.AO.push((line-(j%3 === 1 ? 0.29*combed : 0))*(1-0.88*inner)*(1-0.65*part)*(1-0.82*pinch)*(1-0.48*gather*(j%3 === 1))*(1-0.81*roots));
          if (!i) continue;
          const a = start+j*(rows+1)+i, b = start+((j+1)%count)*(rows+1)+i;
          if (i === rows) {
            if (s > 0) g.I.push(a-1,start+rows,b-1);
            else g.I.push(a-1,b-1,start+rows);
          } else if (s > 0) g.I.push(a-1,a,b, a-1,b,b-1);
          else g.I.push(a-1,b,a, a-1,b-1,b);
        }
      }
    }
    return g;
  }
  hd('scalp', HAIR, cap, 0.003, { surface: comb, err: 0.000066 });

  // Run the lower edge above the ears.
  const brim = (x, z) => 0.012 + 0.055 * sm(-0.002, 0.101, z)
    + 0.025 * sm(2.24, 3.07, abs(atan2(x,z))) - 0.022*bell(z,-0.051,0.063) + 0.002 * S(36 * x + 1);
  function puff(s, turn) {
    const cx = 0.102*s, cy = 0.087, cz = -0.037;
    const center = [cx*1000,cy*1000,cz*1000];
    // Work in millimetres around each tie.
    const yaw = turn*1.7, depth = 1.28, size = 1.045;
    function place(x,y,z) {
      const u = x*C(turn)-y*S(turn);
      return [s*(u*C(yaw)-z*S(yaw)), x*S(turn)+y*C(turn), z*C(yaw)+u*S(yaw)];
    }
    // Four broad curls, six smaller ones and scallops along the rim.
    const groups = [
      [-27,29,37,46], [34,-6,46,45], [17,36,-37,48], [-20,-26,-38,50],
      [-8,-49,47,34], [65,-22,-17,34], [-49,41,-33,34],
      [-60,-16,18,34], [48,43,29,34], [24,-39,-50,31],
      [12,71,23,24], [-75,17,-8,20], [74,24,-9,22],
      [53,-58,22,23], [-32,-61,20,21], [54,4,-54,18],
      [22,-65,-12,21], [-29,70,10,22], [67,5,51,19],
      [53,49,-33,19], [-55,-46,33,20], [4,-12,-70,19], [0,2,60,22], [-31,-27,49,22], [77,-35,18,19]
    ].map(([x,y,z,r]) => [...place(x,y,z),r]);
    // Tuck small curls into the rim of the larger ones.
    const small = [];
    const base = boxed((x,y,z) => {
      const u = (x-cx)*1000/size, Y = (y-cy)*1000/size, w = (z-cz)*1000*depth/size;
      const a = 0.032*s*S(Y*0.058+turn*5);
      const X = u*C(a)-w*S(a), Z = w*C(a)+u*S(a);
      let d = sqrt(X*X+Y*Y+Z*Z)-72;
      if (d > 55) return (d-31)*0.00125/depth;
      for (let i = 0; i < groups.length; i++) {
        const p = groups[i], r = p[3], k = i < 4 ? 24 : i < 10 ? 17 : 10;
        const m = (X-p[0])**2 + (Y-p[1])**2 + (Z-p[2])**2;
        if (m < (d+r+k)**2) d = smin(d, sqrt(m)-r, k);
      }
      if (d > -10 && d < 36) for (let i = 0; i < small.length; i++) {
        const p = small[i];
        const m = (u-p[0])**2 + (Y-p[1])**2 + (w-p[2])**2;
        if (m < (d+p[3]+7)**2) d = smin(d,sqrt(m)-p[3],7);
      }
      return d*0.00125/depth; // true distance along the squeezed axis, or the mesher skips pieces
    }, grow([cx,cy,cz,cx,cy,cz],0.119));
    // Two intersecting rings of scallops.
    const buds = [];
    for (let i = 0; i < 56; i++) {
      const a = i*PI/14 + 0.049*S(i*17+s) + turn;
      const b = i < 28 ? 0.1*S(i*4.5) : i < 42 ? 1.36 : -1.14;
      const d = i < 28 ? [s*C(a)*C(b),S(a)*C(b),S(b)] : [s*C(b),S(2*a)*S(b),C(2*a)*S(b)];
      const r = 12.1+3.3*S(i*7.6)+1.1*C(i*2.67+s);
      let h = 96;
      for (let j = 0; j < 9; j++) h -= base(cx+d[0]*h*0.001*size,cy+d[1]*h*0.001*size,cz+d[2]*h*0.001*size/depth)*800*depth/size;
      buds.push([...d.map(q => q*(h-0.31*r-0.8)),r]);
    }
    small.push(...buds);
    // Lift the underside clear of the cloth.
    const gather = z => 0.108 + 0.154*sm(0.01,-0.094,z);
    const cloud = boxed((x,y,z) => base(x, y+Math.min(0,y-cy)*gather(z), z),base.box);
    const side = s > 0 ? ' L' : ' R';
    function shade(p) {
      const x = (p[0]-center[0])*s, y = p[1]-center[1], z = p[2]-center[2];
      const a = atan2(z*depth,x);
      const edge = y + 0.16*x + 10*S(6*a+turn*6+0.009*y) + 7*C(9*a+turn*6);
      return 0.095 + 0.46*sm(-10,11,edge);
    }
    function lobes(h) {
      const g = mesh(cloud,h);
      g.AO = [];
      for (let i = 0; i < g.P.length; i+=3) {
        const p = [g.P[i]*1000,g.P[i+1]*1000,g.P[i+2]*1000];
        const out = unit(offset(p,center,-1));
        g.N.set(unit(offset(g.N.subarray(i,i+3),out,2.4)),i);
        g.AO.push(shade(p));
      }
      return g;
    }
    // Both grids close all the way around the rim.
    hd('puff' + side, HAIR, cloud, s > 0 ? 0.003301 : 0.00308, { surface: lobes, keep: 1, err: 0.000228, clear: 0.23 });
    function looseCurls() {
      const g = strokes();
      // Broad locks draped over the front, side and back.
      const front = s < 0 ? [
        [[-66,7],[-58,43],[-30,63],[-7,59],[5,40],[21,34],[33,44]],
        [[5,63],[36,70],[57,58],[63,39],[53,23],[42,22]],
        [[-72,-9],[-54,17],[-33,25],[-15,16],[-9,-1],[-21,-17],[-39,-14]],
        [[-28,-35],[1,-24],[22,4],[46,6],[61,-12],[56,-33],[40,-36]],
        [[-57,-28],[-38,-56],[-14,-65],[12,-54],[24,-31],[37,-24],[50,-30]]
      ] : [
        [[-68,5],[-54,43],[-34,61],[-13,62],[4,45],[22,30],[39,35]],
        [[1,67],[24,72],[45,62],[57,41],[70,25],[85,24]],
        [[-68,-26],[-58,6],[-41,27],[-17,26],[0,10],[4,-13],[-16,-27]],
        [[-15,-48],[4,-24],[23,5],[46,7],[61,-10],[58,-31],[45,-40]],
        [[-61,-27],[-37,-51],[-15,-62],[11,-53],[23,-35],[40,-27],[51,-34]]
      ];
      front.push([[-5,-82],[12,-72],[40,-68],[56,-54],[57,-41]]);
      const outer = [
        [[-63,8],[-43,14],[-25,46],[-1,57],[18,51],[27,34],[19,22]],
        [[9,69],[33,55],[44,31],[61,25],[68,37]],
        [[-55,-36],[-46,-3],[-22,12],[1,2],[9,-18],[28,-29],[48,-19],[51,2]],
        [[-63,-49],[-41,-61],[-20,-50],[-10,-32],[-19,-18],[-34,-22]],
        [[8,-74],[27,-58],[53,-47],[65,-26],[60,-8]]
      ];
      const rear = [
        [[-69,1],[-51,44],[-21,60],[1,48],[4,27],[-12,19],[-20,24]],
        [[-15,77],[16,63],[25,35],[41,17],[65,18],[75,40]],
        [[-66,-30],[-51,-2],[-28,9],[-10,0],[-8,-22],[-25,-35],[-39,-28]],
        [[-3,-51],[14,-34],[21,-9],[42,2],[63,-6],[65,-24],[55,-32]],
        [[-51,-29],[-36,-56],[-6,-63],[15,-43],[30,-41],[40,-53]],
        [[-35,-77],[-8,-84],[19,-69],[38,-63],[59,-70]]
      ];
      function drapeLock(points, face, index) {
        const steps = 27, widths = [-1,-0.85,-0.71,-0.53,0.07,0.68,1];
        const path = curve(points,steps).map(([x,y]) => [
          x + s*5*C(y*0.047+index), y + s*4*S(x*0.054+index)
        ]);
        function ray(x,y) {
          const a = Math.hypot(x,y)/87, k = a ? S(a)/a : 1;
          const d = face ? place(x*k,y*k,face*87*C(a)) : place(87*C(a),y*k,x*k);
          return unit(d);
        }
        const normals = path.map((_,i) => {
          const a = path[max(0,i-3)], b = path[Math.min(i+3,steps)];
          return unit([a[1]-b[1],b[0]-a[0]]);
        });
        // Keep the inside of each bend from folding over itself.
        const turnRate = path.map(([x,y],i) => {
          const a = path[max(0,i-1)], b = path[Math.min(i+1,steps)];
          const [u,v] = normals[i];
          const dx = b[0]-a[0], dy = b[1]-a[1];
          return 4*((2*x-a[0]-b[0])*u+(2*y-a[1]-b[1])*v)/(dx*dx+dy*dy);
        });
        for (let i = 0; i <= steps; i++) {
          const t = i/steps, [x,y] = path[i];
          const [u,v] = normals[i];
          const taper = S(PI*t)**0.88;
          const w = (index%2 ? 17 : 21)*taper+0.15;
          let bend = 0;
          for (let k = -3; k <= 3; k++) bend += (4-abs(k))*turnRate[clamp(i+k,0,steps)]/16;
          const across = unit(offset(ray(x+u,y+v),ray(x-u,y-v),-1));
          const n = widths.length;
          widths.forEach((q,j) => {
            const span = w/sqrt(1+max(0,-Math.sign(q)*bend*w)**2);
            const d = ray(x+u*q*span,y+v*q*span);
            d[2] /= depth;
            // Project each row onto the cloud before lifting the ridge.
            let h = 110;
            for (let k = 0; k < 14; k++) {
              const dist = base(cx+d[0]*h/1000,cy+d[1]*h/1000,cz+d[2]*h/1000);
              if (abs(dist) < 0.00001) break;
              h -= 800*depth*dist;
            }
            const lift = (6.1*(1-q*q)-0.59)*taper-0.47;
            const p = offset(center,d,h+lift);
            g.P.push(...p.map(v => v/1000));
            g.N.push(...unit(offset(d,across,1.56*q*taper)));
            g.AO.push(j === 2 ? 0.33-0.278*sm(0.05,0.32,t)*sm(0.96,0.64,t) : j === 1 ? 0.26 : 0.57);
            const k = g.AO.length-1;
            if (i && j) {
              if ((face || -1)*s > 0) g.I.push(k-n-1,k-1,k, k-n-1,k,k-n);
              else g.I.push(k-n-1,k,k-1, k-n-1,k-n,k);
            }
          });
        }
      }
      for (const [face,locks] of [[1,front],[0,outer],[-1,rear]]) {
        locks.forEach((p,i) => drapeLock(p,face,i));
      }
      const hooks = [
        [[-5,52,34,12],[-4,71,36,12],[-17,86,26,8],[-29,93,17,6],[-39,97,12,3.4],[-46,95,6,1.6],[-50,89,0,0.1]],
        [[43,40,34,12],[59,56,26,10],[76,58,14,7],[85,48,6,5],[87,37,-3,3],[85,30,-7,1.2],[81,27,-9,0.1]],
        [[51,-41,29,13],[48,-59,27,10],[41,-73,18,7],[31,-82,10,5],[29,-91,6,3.4],[35,-96,5,1.9],[42,-96,8,0.1]],
        [[72,-5,17,10],[89,-15,16,8],[99,-20,12,6],[102,-29,6,3.8],[99,-36,2,1.7],[93,-37,-2,0.1]],
        [[19,-66,4,10],[14,-81,3,7],[4,-91,6,4],[-6,-90,10,2],[-10,-85,12,0.1]],
        [[45,48,26,9],[58,66,20,7],[68,68,15,4],[76,64,13,2.3],[79,57,10,0.9],[77,52,8,0.1]],
        [[68,-31,5,10],[84,-44,6,6],[87,-54,9,3.8],[84,-62,10,2.4],[77,-66,9,1.1],[72,-64,8,0.1]],
        [[33,2,-62,10],[27,13,-82,8],[20,19,-93,5],[10,19,-97,3],[-2,14,-95,1.5],[-5,9,-88,0.1]]
      ];
      hooks.forEach((hook,i) => {
        const tilt = s > 0 ? 0 : [0.14,0.13,0.13,0.2,-0.04,0.16,0.07,0.26][i];
        const path = hook.map(([x,y,z,r],j) => {
          const d = place(x*C(tilt)-y*S(tilt),x*S(tilt)+y*C(tilt),z);
          d[2] /= depth;
          if (i === 3 && s < 0) d[2] += [-29,-17,-3,7,8,2][j];
          return [...offset(center,d,size),r];
        });
        sweep(g,curve(path,15),() => i === 7 ? [0,1,0] : [0,0,1],0.83,i,true);
      });
      for (let i = 0; i < g.AO.length; i++) {
        const p = g.P.slice(i*3,i*3+3).map(q=>q*1000);
        g.P[i*3+1] -= Math.min(0,p[1]-center[1])*0.001*gather(p[2]/1000)/(1+gather(p[2]/1000));
        g.AO[i] = Math.min(g.AO[i],shade(p)+0.146);
      }
      return g;
    }
    hd('curl' + side, HAIR, ell([cx,cy,cz],[0.059,0.059,0.059/depth]), 0.003, { surface: looseCurls, err: 0.000046, clear: 0.59 });
  }
  puff(1, -0.14);
  puff(-1, 0.09);

  // Locks use x, y, z and radius in mm.
  function lock(points, flat = 0.76) {
    const p = curve(points.map(([x, y, z, r]) => [x / 1000, y / 1000, z / (1000 * flat), r / 1000]), (points.length - 1) * 2);
    const shape = union(p.slice(1).map((b, i) => cone(p[i].slice(0, 3), b.slice(0, 3), p[i][3], b[3])));
    if (flat === 1) return shape;
    const bounds = shape.box.slice();
    bounds[2] *= flat;
    bounds[5] *= flat;
    return boxed((x, y, z) => shape(x, y, z / flat) * flat, bounds);
  }

  const fringe = [
    [[-9,38,94,0.2],[-5,53,95,10],[8,58,92,13],[20,57,85,10],[30,55,80,7],[39,52,74,3],[45,49,68,0.1]],
    [[-9,38,96,0.2],[-4,54,99,10.8],[7,60,98,12.8],[18,54,96,11.9],
      [20,44,97,9.6],[14,37,99,7.4],[11,32,100,5.2],[12.5,25,99,3.8],
      [10,22.5,96,2.9],[3,20,95,2.05],[0,15,94,1.3],[1.6,11,93,0.1]],
    [[-9,38,94,0.2],[-18,53,95,11],[-33,51,90,13],[-46,42,81,12],[-54,31,73,8],[-67,24,58,0.1]]
  ];
  function tresses(name, paths, flat, up) {
    const shape = union(paths.map(path => lock(path,flat)));
    hd(name, HAIR, shape, 0.0016, { err: 0.000036, surface() {
      const g = strokes();
      paths.forEach((points, i) => sweep(g, curve(points, (points.length-1)*3), up, flat, i));
      return g;
    } });
  }
  tresses('fringe', fringe, 0.39, ([x]) => [x/90,0,1]);
  const sides = [-1,1].map(s => [
    [23,63,78,6],[34,59,78,10],[47,53,74,11.8],[57,44,69,10.6],[62,33,64,8.5],
    [61,22,60,7.4],[65,13,56,7.9],[73,4,47,7.1],[76,-6,39,6.3],[74,-15,38,5.5],
    [68,-24,44,4.9],[68,-33,42,3.9],[73,-39,35,2.7],[79,-41,27,1.4],[82,-38,22,0.1]
  ].map(([x,y,z,r]) => [s*x,y+(s<0?-2:0),z,r]));
  sides.push([[-9,38,95,0.2],[-19,52,99,10],[-32,50,96,13.5],[-39,38,92,13],
    [-49,32,87,11],[-62,31,79,9.6],[-75,32,72,10.4],[-87,27,64,9.3],
    [-96,17,53,7.4],[-97,5,42,5.5],[-102,-3,34,3.7],[-112,-6,26,1.8],[-118,-2,20,0.1]]);
  tresses('locks', sides, 0.51, ([x,,z]) => [x*0.62,0,z]);

  const nape = [
    [[61,0,-64,8],[68,-10,-55,7],[69,-21,-44,5.4],[65,-28,-42,3.8],
      [62,-34,-45,2.1],[65,-39,-48,1.1],[70,-39,-46,0.1]],
    [[-54,-5,-65,9],[-63,-17,-55,7],[-62,-26,-49,5],[-57,-33,-50,3.7],
      [-56,-39,-54,2.3],[-60,-44,-54,1.1],[-65,-43,-50,0.1]],
    [[-14,-27,-84,7],[-21,-40,-77,5],[-20,-49,-70,3.6],[-14,-54,-66,2.4],
      [-11,-60,-63,1.1],[-14,-65,-60,0.1]]
  ];
  tresses('nape', nape, 0.56, ([x]) => [x/90,0,-1]);

  function drape(x,y,z,shade) {
    const front = sm(-0.012, 0.056, z);
    const width = 0.028 + 0.039 * front - 0.001 * S(34 * x);
    const t = (y - brim(x, z)) / width;
    const crease = 0.48 + 0.42 * S(21 * x + 0.31);
    const gather = 0.27 - 0.18 * S(26 * x + 0.29);
    const tuck = 0.93 - 0.76*sm(-0.012,0.094,x);
    const end = sm(0.004,0.04,x)*sm(0.091,0.071,x);
    if (shade) return 1 - 0.96*sm(-0.105,-0.01,z)*bell(t,crease,0.049)*sm(-0.084,-0.044,x)*sm(0.033,0.009,x)
      - 0.95*sm(-0.105,-0.01,z)*bell(t,gather+0.12,0.048)*sm(-0.032,0.0,x)*sm(0.083,0.048,x)
      - 0.85*bell(t,tuck,0.047)*end*sm(-0.03,0.02,z);
    const fold = -0.0017*bell(t,tuck,0.049)*end + 0.0025 * bell(t, crease - 0.105, 0.115) - 0.002 * bell(t, crease, 0.052)
      + sm(-0.043, 0.006, x) * (0.0025 * bell(t, gather, 0.11) - 0.002 * bell(t, gather + 0.12, 0.05));
    const d = D.skull(x, y, z) - 0.010 - 0.0012*sm(0.01,-0.065,z) - fold * 0.47*sm(-0.102,-0.01,z) + 0.003 * sm(0.075, 0.108, y);
    return smax(d, max(-t, t - 1) * width, 0.0022);
  }
  const band = boxed(drape, [-0.11, -0.022, -0.14, 0.11, 0.12, 0.12]);
  hd('band', RED, band, 0.0022, { bury: 0.006, clear: 0.41, err: 0.00021, surface(h) {
    const g = mesh(band,h);
    g.AO = [];
    for (let i = 0; i < g.P.length; i += 3) {
      g.AO.push(clamp(drape(g.P[i],g.P[i+1],g.P[i+2],true),0.08,1));
    }
    return g;
  } });
  // Pinch the folded ends beneath the diagonal wrap.
  const wrap = ell([0,0,0],[0.018,0.015,0.0098]);
  const knot = union([
    ell([-0.008,0.056,-0.121],[0.023,0.0095,0.008],0,0.1,-0.28),
    ell([0.014,0.05,-0.122],[0.021,0.011,0.009],0,-0.13,-0.34),
    ell([-0.014,0.046,-0.121],[0.018,0.005,0.006],0,0.1,0.32),
    boxed((x,y,z) => {
      y -= 0.051;
      const u = x-0.005-0.45*y-14*y*y;
      const tuck = 0.0032*bell(u+0.36*y,0.004,0.0038);
      return wrap(u*(1+0.089*S(y*194)),y+0.37*u,z+0.129-tuck+0.12*u);
    }, [-0.02,0.027,-0.149,0.032,0.079,-0.11])
  ], 0.003);
  hd('band knot', RED, knot, 0.0018, { err: 0.00018 });
  const hoop = boxed((x, y, z) => {
    const Y = y + 0.0705, X = x - 0.087 + 0.235*Y, Z = z + 0.0095;
    const d = sqrt((0.78 * X + 0.626 * Z) ** 2 + Y * Y) - 0.0146;
    const thickness = 0.00335 - 0.00048 * Y / 0.0146;
    return sqrt(d * d + (0.626 * X - 0.78 * Z) ** 2) - thickness;
  }, [0.056,-0.101,-0.04,0.12,-0.04,0.02]);
  const stud = ell([0.083, -0.051, -0.0095], [0.00345, 0.0041, 0.00335]);
  hd('hoops', GOLD, mirror(union([hoop, stud], 0.001)), 0.00104, { keep: 1, err: 0.00018 });
  // The rig turns the tails further back as she runs.
  const top = at[1] + 0.048;
  function ribbon(side, length, angle) {
    const c = C(angle), s = S(angle);
    function frame(t) {
      const a = t * (side > 0 ? 2.42 : 2.22) * PI;
      const bend = (side > 0 ? 0.057 : 0.047)*S(a-2.06+side*0.54)*sm(0,0.44,t) + side*0.009*bell(t,0.27,0.17) + 0.022*sm(0.78,1.08,t);
      const z = -0.141 - 0.092*sm(0,0.17,t) - (0.157-side*0.032)*t - side*0.021*S(a-1.65)*sm(0.11,0.53,t);
      const twist = side*(0.16+0.29*S(a-1.14)+PI*sm(0.39,0.78,t));
      const w = lerp(0.008,0.0375,sm(0,0.3,t)) - 0.007*sm(0.78,1.05,t);
      return { bend, z, twist, w };
    }
    const shape = boxed((x,y,z) => {
      x -= 0.008; y -= top;
      const l = -x*c-y*s, f = frame(clamp(l/length));
      const dx = -x*s+y*c-f.bend, dz = z-f.z;
      const u = dx*C(f.twist)-dz*S(f.twist), v = dx*S(f.twist)+dz*C(f.twist);
      return max(abs(u)-f.w,abs(v)-0.003,-l,l-length)*0.55;
    }, [-length*c-0.13,top-length*s-0.16,-0.64,0.13,top+0.15,-0.09]);
    // Cut the tips along the grain.
    function surface() {
      const g = strokes(), rows = 48;
      const widths = [0.95,0.84,0.76,0.62,0.49,0.3,0.17,0.04,-0.12,-0.22,-0.35,-0.52,-0.68,-0.77,-0.91,-0.96];
      const cuts = side > 0
        ? [-11,2,-42,-17,-22,-70,-15,12,-34,-24,-59,-13,3,-29,-6,-16]
        : [-5,-28,-11,-56,-19,6,-28,-14,-68,-34,-23,6,-15,-39,-8,-3];
      const rim = [[1,0,0],...widths.map((u,i)=>[u,1,cuts[i]]),[-1,0,-4],
        ...widths.map((u,i)=>[u,-1,cuts[i]]).reverse()];
      const n = rim.length;
      function point(t,[a,b,cut]) {
        const l = t*length + sm(0.77,1,t)*(0.034*a*side+cut*0.0011);
        const f = frame(l/length), u = f.w*a;
        const v = f.w*(0.16*S(a*3+t*5)+0.11*bell(a,0.3-0.25*t,0.25)) + 0.0016*b;
        const dx = f.bend + u*C(f.twist)+v*S(f.twist);
        return [0.008-l*c-dx*s,top-l*s+dx*c,f.z+v*C(f.twist)-u*S(f.twist)];
      }
      for (let i = 0; i <= rows; i++) rim.forEach((p,j) => {
        const k = i*n+j, l = i*n+(j+1)%n, t = i/rows;
        const along = offset(point(t+0.001,p),point(t-0.001,p),-1);
        const across = offset(point(t,rim[(j+1)%n]),point(t,rim[(j+n-1)%n]),-1);
        g.P.push(...point(t,p));
        g.N.push(...unit(cross(along,across)));
        const fold = p[1] > 0 ? -0.52 : 0.3;
        const gather = lerp(0.28,1,sm(0,0.095,t));
        g.AO.push(gather*(1-0.79*bell(p[0],fold,0.105)*sm(0,0.3,t)*sm(1,0.68,t)));
        if (i) g.I.push(k-n,k,l,k-n,l,l-n);
      });
      for (let j = 0; j < n/2; j++) {
        const k = (n-j)%n, m = n-j-1, end = rows*n;
        if (j) g.I.push(j,m,k,end+j,end+k,end+m);
        if (j+1 !== m) g.I.push(j,j+1,m,end+j,end+m,end+j+1);
      }
      return g;
    }
    body(side > 0 ? 'ribbon 1' : 'ribbon 2', RED, shape, 0.00235, swing(side > 0 ? 19 : 20),
      { surface, err: 0.00016 });
  }
  // Hold the cloth inside the knot as the ends swing.
  const swing = bone => (x, y, z) => {
    const t = sm(0.018, 0.105, sqrt((x - 0.008) ** 2 + (y - top) ** 2 + (z + 0.144) ** 2));
    return { 2: 1 - t, [bone]: t };
  };
  ribbon(1, 0.808, 0.764);
  ribbon(-1, 0.668, 1.02);
}
