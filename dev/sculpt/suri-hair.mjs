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
  const angles = puff ? [-1.62,-0.95,-0.5,-0.27,0.47,1.27,2.19,3.38] : [-1.6,-1.06,-0.7,-0.53,-0.34,0.15,0.32,0.49,1.06,1.7,2.55,3.68];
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
      const edge = sm(0.6,0.08,h);
      const ink = j === 3 || (!puff && j === 6) ? 0.53-0.5*fade : shade;
      g.AO.push(puff ? ink : ink*(1-0.79*edge));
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
  mats[HAIR][1] = '#694d65';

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
        const sample = 12*Math.floor(j/3)+[0,2,4][j%3];
        const [x,y,z] = hairline[Math.round(sample+17*sm(33,48,j)*sm(60,48,j))];
        const d = unit([max(x,0),y-34,z+16]);
        for (let i = 0; i <= rows; i++) {
          const t = (i/rows)**1.25;
          const napeFlow = sm(42,55,j)*sm(89,71,j);
          const twist = (0.15-0.44*sm(24,7,j)+napeFlow*(0.17-0.51*sm(0,0.48,t)+0.035*S(j*0.57)))*S(PI*t);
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
          const pinch = bell(t,0.34,0.055)*sm(0.055,0.092,p[1]);
          const ridge = 0.002*bell(j,10,3.1) + 0.003*bell(j,16,3.6) + 0.002*bell(j,24,3.6);
          const q = offset(origin,ray,r+lift+ridge*gather+0.0014*gather*(1-2.4*pinch)-0.00092*groove+taper*(0.0006*S(j*0.93)-0.00035));
          // The hairline follows the back of the neck below the skull.
          const neck = sm(52,59,j)*sm(72,65,j)*sm(4,0,i);
          if (neck > 0) {
            q[1] = lerp(q[1],y/1000+0.004*i,neck);
            let z = -0.106;
            for (let k = 0; k < 15; k++) z += D.skull(q[0],q[1],z);
            q[2] = lerp(q[2],z-0.0006-0.006*sm(0,4,i),neck);
          }
          const back = sm(42,54,j)*sm(95,86,j);
          const fan = back*sm(0.67,0.34,t);
          const ridgeBack = fan*sm(1,4,i)*sm(0.016,-0.003,q[1])*(j%3 === 1 ? 0 : 0.0011+0.00039*S(j));
          q[2] -= ridgeBack;
          q[0] += ridgeBack*sm(0,0.045,q[0]);
          const combTilt = (j%3-1)*fan*0.13;
          const n = unit([q[0]*1.39-0.036*combTilt,q[1]-0.034+0.033*combTilt,q[2]+0.016]);
          g.P.push(s*q[0],q[1],q[2]);
          g.N.push(s*n[0],n[1],n[2]);
          const inner = sm(0.3,0.61,t);
          const dip = sm(0.12,0.38,t+0.09*C(j))*sm(0.83,0.58,t);
          const line = j%3 === 1 ? 0.45-dip*(0.28+0.065*C(j)) : 0.68;
          const part = sm(0.095,0.12,p[1])*bell(p[0],0,0.004);
          const roots = sm(100,110,j)*sm(5,0,i);
          const grain = j%3 === 1 ? 0.23+0.05*C(j)+0.25*sm(0.19,0,t) : 0.73;
          const crown = sm(0.08,0.106,p[1]);
          const combed = j%3 === 1 ? 0.47-0.35*sm(0,0.25,t+0.08*C(j)) : 0.67;
          const shade = lerp(lerp(line,grain,fan),combed,crown);
          g.AO.push(shade*(1-0.74*inner)*(1-0.47*part)*(1-0.84*pinch)*(1-0.81*roots));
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
    // Short lifted strands at the part.
    for (const s of [-1,1]) {
      for (const strand of [
        [[-1,110,38,1],[8,116,34,4],[19,120,26,5],[31,118,21,4.2],[46,109,14,1]],
        [[4,119,22,1],[15,125,16,3.7],[26,126,7,4],[40,120,0,2],[49,112,-5,0.1]],
        [[3,123,6,1],[11,127,2,2],[24,128,-4,2.4],[36,124,-9,1.7],[46,117,-11,0.1]]
      ]) {
        const path = strand.map(([x,y,z,r]) => [s*x,y+s*0.6,z+s*1.8,r]);
        sweep(g,curve(path,11),()=>[0,1,0.42],0.52);
      }
    }
    return g;
  }
  hd('scalp', HAIR, cap, 0.003, { surface: comb, err: 0.000091, clear: 0.36 });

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
    // Broad curls overlap smaller tufts around the rim.
    const groups = [
      [-31,27,41,45], [33,-5,51,40], [13,36,-39,46], [-21,-27,-40,44],
      [-54,-17,35,34], [-19,-34,56,36], [27,-43,44,35], [64,-7,-22,33],
      [-50,39,-34,34], [46,46,26,32], [28,-39,-48,32], [64,24,-21,30],
      [-12,11,61,34], [6,48,43,35], [14,-4,-68,29], [63,-25,15,29],
      [-1,69,16,27], [-74,13,-6,21], [72,22,18,23], [54,-55,11,23],
      [-31,-60,21,22], [52,10,-55,21], [21,-65,-13,24], [-31,68,6,24],
      [62,19,40,23], [51,49,-32,21], [-58,-40,32,21], [-42,13,-60,25],
      [-4,56,-52,22], [-1,-61,-35,21], [35,-52,-10,24], [39,32,51,28], [-38,54,37,24], [-45,0,62,21]
    ].map(([x,y,z,r]) => [...place(x,y,z),r]);
    // Tuck small curls into the rim of the larger ones.
    const small = [];
    const base = boxed((x,y,z) => {
      const u = (x-cx)*1000/size, Y = (y-cy)*1000/size, w = (z-cz)*1000*depth/size;
      const a = 0.032*s*S(Y*0.058+turn*5);
      const X = u*C(a)-w*S(a), Z = w*C(a)+u*S(a);
      let d = sqrt(X*X+Y*Y+Z*Z)-69;
      if (d > 55) return (d-31)*0.00125/depth;
      for (let i = 0; i < groups.length; i++) {
        const p = groups[i], r = p[3], k = i < 4 ? 11 : i < 16 ? 9 : 7;
        const m = (X-p[0])**2 + (Y-p[1])**2 + (Z-p[2])**2;
        if (m < (d+r+k)**2) d = smin(d, sqrt(m)-r, k);
      }
      if (d > -10 && d < 36) for (let i = 0; i < small.length; i++) {
        const p = small[i];
        const m = (u-p[0])**2 + (Y-p[1])**2 + (w-p[2])**2;
        if (m < (d+p[3]+10)**2) d = smin(d,sqrt(m)-p[3],9);
      }
      return d*0.00125/depth; // true distance along the squeezed axis, or the mesher skips pieces
    }, grow([cx,cy,cz,cx,cy,cz],0.119));
    // Small curls gather along the silhouette.
    const buds = [];
    for (let i = 0; i < 56; i++) {
      const a = i*PI/14 + 0.097*S(i*17+s) + turn;
      const b = i < 28 ? 0.17*S(i*4.5) : i < 42 ? 0.76 : -0.94;
      const d = i < 28 ? [s*C(a)*C(b),S(a)*C(b),S(b)] : [s*C(b),S(2*a)*S(b),C(2*a)*S(b)];
      const r = 14.7+5.4*S(i*7.6)+2.3*C(i*2.67+s);
      let h = 96;
      for (let j = 0; j < 9; j++) h -= base(cx+d[0]*h*0.001*size,cy+d[1]*h*0.001*size,cz+d[2]*h*0.001*size/depth)*800*depth/size;
      buds.push([...d.map(q => q*(h-r*(0.4+0.18*C(i*2.7+s))-0.85)),r]);
    }
    small.push(...buds);
    // Lift the underside clear of the cloth.
    const gather = z => 0.108 + 0.154*sm(0.01,-0.094,z);
    const cloud = boxed((x,y,z) => base(x, y+Math.min(0,y-cy)*gather(z), z),base.box);
    const side = s > 0 ? ' L' : ' R';
    // Light the crown of each cluster and shade its lower lip.
    function tuft(p) {
      const d = offset(p,center,-1);
      d[1] += Math.min(0,d[1])*gather(p[2]/1000);
      d[2] *= depth;
      let nx = 0, ny = 0, nz = 0;
      for (const [x,y,z,r] of groups) {
        const u = d[0]/size-x, v = d[1]/size-y, w = d[2]/size-z;
        const l = sqrt(u*u+v*v+w*w);
        if (l > r+26) continue;
        const f = Math.exp((r-l)/2.65)/max(l,0.001);
        nx += u*f; ny += v*f; nz += w*f;
      }
      const normal = unit([nx,ny,nz]);
      const a = atan2(d[2],s*d[0]);
      const wash = 0.035+0.47*sm(-0.5,0.47,normal[1]-0.19*s*normal[0]);
      const edge = d[1]+0.15*s*d[0]+19*S(6*a+turn*6+0.009*d[1])+14*C(9*a+turn*6);
      const reflected = 0.046+0.173*sm(-0.49,0.36,normal[1]);
      return { normal, shade: lerp(reflected,wash+0.09,sm(-9,29,edge+14*normal[1])) };
    }
    function lobes(h) {
      const g = mesh(cloud,h);
      g.AO = [];
      for (let i = 0; i < g.P.length; i+=3) {
        const p = [g.P[i]*1000,g.P[i+1]*1000,g.P[i+2]*1000];
        const { normal, shade } = tuft(p);
        g.N.set(unit(offset(g.N.subarray(i,i+3),normal,0.66)),i);
        g.AO.push(shade);
      }
      return g;
    }
    // Both grid spacings give closed shells.
    hd('puff' + side, HAIR, cloud, s > 0 ? 0.0033079 : 0.0033329, { surface: lobes, keep: 1, err: 0.000289, clear: 0.97 });
    function looseCurls() {
      const g = strokes();
      // Sink each curled edge into the puff.
      function reach(d) {
        let h = 111;
        for (let k = 0; k < 10; k++) h -= base(cx+d[0]*h/1000,cy+d[1]*h/1000,cz+d[2]*h/(1000*depth))*800*depth;
        return h;
      }
      // Bend each dome around the local curl axis.
      function cluster(x,y,z,r,breadth,roll,light) {
        const axis = unit(place(x+3*s*C(y*0.08),y+4*s*S(x*0.11),z));
        const lateral = unit(cross([0,1,0],axis)), vertical = cross(axis,lateral);
        const u = offset(lateral.map(v=>v*C(roll)),vertical,S(roll));
        const v = cross(axis,u);
        const n = r < 18 ? 13 : 17, start = g.AO.length;
        const height = reach(axis);
        const index = (i,j) => i ? start+1+(i-1)*n+j%n : start;
        for (let i = 0; i <= 5; i++) for (let j = 0; j < (i ? n : 1); j++) {
          const a = 2*PI*j/n, b = i*PI/10;
          const wave = 1+S(b)*(0.083*S(a*3+roll*4)+0.04*C(a*5+y));
          const w = S(b)*wave;
          const X = w*C(a), Y = w*S(a);
          const bow = Y-0.63*X*X+0.12*s*X;
          const lift = C(b)*(0.336+0.02*s*X-0.054*Y)-0.087;
          const local = offset(u.map(q=>q*C(a)),v,S(a));
          const d = unit(offset(offset(axis.map(q=>q*86),u,r*X*breadth*1.13),v,r*bow*1.08));
          const h = lerp(height,reach(d),0.72+0.28*sm(2.2,5,i));
          d[2] /= depth;
          g.P.push(...offset(center,d,h+r*lift-2.2*sm(4,5,i)).map(q=>q/1000));
          const normal = unit(offset(offset(axis.map(q=>q*C(b)),local,1.03*S(b)),u,1.16*Y*X));
          g.N.push(...normal);
          const top = normal[1]-axis[1]*0.24+0.17*s*X+0.15*C(a*3+roll)*w+0.44*X*X;
          const tone = lerp(0.067,light,sm(-0.44,0.45,top));
          g.AO.push(tone*lerp(sm(5,3.7,i),1,sm(0,0.52,top)));
          if (i) {
            const k = index(i,j), l = index(i,j+1), m = index(i-1,j);
            g.I.push(m,k,l);
            if (i > 1) g.I.push(m,l,index(i-1,j+1));
          }
        }
      }
      for (const curl of [
        [-27,62,43,13,1.14,0.72*s,0.39],[41,62,28,16,1,-0.53*s,0.43],
        [-22,19,82,16,1.14,-0.64*s,0.35],[23,53,65,16,1.1,-0.52*s,0.55],
        [34,-17,78,17,1.19,0.48*s,0.36],[-62,3,57,15,1.1,-0.39*s,0.33],
        [72,24,29,16,1.16,0.49*s,0.46],[62,6,-56,14,1.2,0.3*s,0.42],
        [-45,29,74,24,1.19,0.46*s,0.48],[-11,48,71,19,1.1,-0.96*s,0.6],
        [12,16,84,24,1.15,0.52*s,0.47],[51,4,75,19,1.18,-0.47*s,0.41],
        [42,40,56,21,1.09,-0.6*s,0.47],[-16,-10,87,21,1.22,0.61*s,0.43],
        [-50,-26,63,22,1.18,-0.5*s,0.21],[18,-43,75,24,1.21,0.5*s,0.23],
        [84,12,4,28,1.12,0.65*s,0.5],[79,-24,-36,23,1.19,-0.63*s,0.31],
        [72,44,-19,21,1.1,-0.8*s,0.52],[69,-21,38,27,1.1,0.55*s,0.25],
        [-29,21,-75,24,1.19,-0.6*s,0.51],[13,2,-85,23,1.1,0.7*s,0.46],
        [44,34,-60,22,1.15,-0.65*s,0.55],[41,-25,-68,21,1.2,0.63*s,0.23],
        [-13,-45,-67,19,1.23,-0.7*s,0.21],[-53,-9,-61,20,1.18,0.3*s,0.28]
      ]) cluster(...curl);
      const firstWisp = g.AO.length;
      const hooks = [
        [[-5,52,34,12],[-9,74,29,11],[-22,89,20,5.9],[-35,100,14,3.7],[-47,102,8,2.15],[-53,95,5,2.1],[-52,88,5,1.2],[-47,86,5,0.1]],
        [[43,40,34,12],[59,56,27,11],[76,60,17,8],[87,53,12,5.7],[90,43,8,3.5],[86,33,6,1.9],[81,34,5,0.1]],
        [[51,-41,29,13],[48,-59,27,10],[41,-73,18,7],[31,-82,10,5],[31,-90,6,2.8],[37,-95,5,1.6],[45,-94,8,0.1]],
        [[19,-66,4,10],[14,-81,3,7],[4,-90,6,3.7],[-6,-88,10,1.8],[-10,-82,12,0.1]],
        [[45,48,26,9],[58,66,20,7],[68,68,15,4],[76,64,13,2.3],[79,57,10,0.9],[77,52,8,0.1]],
        [[33,2,-62,10],[27,13,-82,8],[20,19,-93,5],[10,19,-97,3],[-2,14,-95,1.5],[-5,9,-88,0.1]],
        [[32,53,9,9],[43,73,7,6],[55,83,3,3.4],[65,83,4,2.25],[71,76,7,1.4],[69,69,10,0.55],[66,68,13,0.08]],
        [[53,-47,-12,5],[62,-62,-10,3.5],[74,-75,-4,2],[84,-74,0,1.1],[90,-67,2,0.08]],
        [[-6,-61,-39,6],[-7,-78,-41,3.2],[-15,-86,-39,1.8],[-24,-86,-36,1],[-28,-81,-34,0.08]],
        [[-31,53,-33,5],[-39,74,-31,3.7],[-51,80,-25,2.2],[-62,79,-21,1.3],[-69,74,-18,0.08]]
      ];
      hooks.forEach((hook,i) => {
        const tilt = s > 0 ? [0,0,0,0,0,0,-0.28,-0.22,0,-0.08][i]
          : [0.19,0.22,0.13,-0.04,0.16,0.26,0.08,0.07,0.27,0.21][i];
        const path = hook.map(([x,y,z,r],j) => {
          const d = place(x*C(tilt)-y*S(tilt),x*S(tilt)+y*C(tilt),z);
          d[2] /= depth;
          return [...offset(center,d,size),r*(1.25-0.23*j/(hook.length-1))];
        });
        sweep(g,curve(path,i<6 ? 15 : 11),() => i === 5 ? [0,1,0] : [0,0,1],0.83,i,true);
      });
      for (let i = 0; i < g.AO.length; i++) {
        const p = g.P.slice(i*3,i*3+3).map(q=>q*1000);
        g.P[i*3+1] -= Math.min(0,p[1]-center[1])*0.001*gather(p[2]/1000)/(1+gather(p[2]/1000));
        if (i >= firstWisp) g.AO[i] = Math.min(g.AO[i],tuft(p).shade+0.07);
      }
      return g;
    }
    hd('curl' + side, HAIR, ell([cx,cy,cz],[0.059,0.059,0.059/depth]), 0.003, { surface: looseCurls, err: 0.000072, clear: 0.59 });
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
    [[-9,38,96,0.2],[-4,52,101,9.5],[7,59,100,12.1],[18,54,97,11.3],
      [21,44,97,9.1],[14,37,99,6.8],[11,32,100,5.2],[12.5,25,99,3.8],
      [10,22.5,97,3.15],[3,20,96,2.38],[0,15,94,1.3],[1.6,11,93,0.1]],
    [[-9,38,94,0.2],[-18,53,95,11],[-33,51,90,13],[-46,42,81,12],[-54,31,73,8],[-67,24,58,0.1]]
  ];
  function tresses(name, paths, flat, up) {
    const shape = union(paths.map(path => lock(path,flat)));
    hd(name, HAIR, shape, 0.0016, { err: name === 'nape' ? 0.000126 : 0.000036, surface() {
      const g = strokes();
      paths.forEach((points, i) => sweep(g, curve(points, (points.length-1)*3), up, flat, i));
      return g;
    } });
  }
  tresses('fringe', fringe.map(path => path.map(([x,y,z,r]) => [x,y,z-3.6*sm(12,43,y)-3.4*sm(41,66,y),r])), 0.36, ([x]) => [x/90,0,1]);
  const sides = [-1,1].map(s => [
    [23,63,76,6],[34,58,75,10],[47,52,72,12.8],[57,43,66,12.5],[62,33,60,9.7],
    [62,23,54,8.4],[65,14,50,7.8],[73,4,41,7.3],[77,-6,34,6.8],[74,-15,33,5.9],
    [67,-23,37,4.6],[66,-32,38,3.6],[72,-39,33,2.3],[79,-40,27,1.3],
    [83,-36,23,0.64],[82,-32,22,0.08]
  ].map(([x,y,z,r]) => [s*x,y+(s<0?-2:0),z,r]));
  sides.push([[-9,38,95,0.2],[-19,53,94,8.6],[-30,51,91,11.5],[-37,38,88,10.3],
    [-47,30,82,9],[-61,32,74,8.2],[-75,37,65,9.7],[-88,32,54,8.2],
    [-95,19,45,6.9],[-101,9,40,4.8],[-111,6,34,3],[-123,10,27,1.34],[-128,17,27,0.08]]);
  sides.push([[-49,33,80,3],[-64,27,73,4],[-76,29,63,3.6],[-86,25,56,2.7],
    [-98,25,55,2.7],[-110,32,48,1.55],[-119,30,42,0.08]]);
  sides.push([[-31,48,90,3],[-35,41,92,4.7],[-41,33,90,3.8],[-51,29,84,2.6],
    [-63,31,76,1.8],[-70,27,70,1.3],[-72,21,67,0.1]]);
  tresses('locks', sides, 0.51, ([x,,z]) => [x*0.62,0,z]);

  const nape = [
    [[61,0,-64,8],[68,-10,-55,7],[69,-21,-44,5.4],[65,-28,-42,3.8],
      [62,-34,-45,2.1],[65,-39,-48,1.1],[70,-39,-46,0.1]],
    [[-54,-5,-65,9],[-63,-17,-55,7],[-62,-26,-49,5],[-57,-33,-50,3.7],
      [-56,-39,-54,2.3],[-60,-44,-54,1.1],[-65,-43,-50,0.1]]
  ];
  for (const s of [-1,1]) {
    const back = [
      [[-3,-50,-68,0.1],[8,-42,-83,6],[27,-35,-85,7.4],[46,-24,-84,7.7],[58,-8,-81,6],[65,13,-75,2]],
      [[18,-49,-62,0.1],[27,-43,-68,4],[42,-35,-74,5.8],[56,-22,-71,6],[64,-8,-67,3]],
      [[33,-41,-57,4],[35,-46,-59,3.2],[32,-53,-62,2.5],[35,-57,-67,1.54],[40,-57,-68,0.88],[43,-54,-66,0.08]]
    ];
    for (const strand of back) nape.push(strand.map(([x,y,z,r])=>[s*x,y+s*1.8,z,r]));
  }
  tresses('nape', nape, 0.56, ([x]) => [x/90,0,-1]);

  function drape(x,y,z,shade) {
    const front = sm(-0.012, 0.056, z);
    const width = 0.028 + (0.030+0.01*sm(0.005,0.046,abs(x))) * front - 0.001 * S(34 * x);
    const t = (y - brim(x, z)) / width;
    const crease = 0.48 + 0.35 * S(22 * x + 0.36);
    const gather = 0.29 - 0.16 * S(26 * x + 0.29);
    const tuck = 0.93 - 0.76*sm(-0.012,0.094,x);
    const end = sm(0.004,0.04,x)*sm(0.091,0.071,x);
    if (shade) return 1 - 0.96*sm(-0.015,0.028,z)*bell(t,crease,0.049)*sm(-0.084,-0.044,x)*sm(0.033,0.009,x)
      - 0.95*sm(-0.015,0.028,z)*bell(t,gather+0.12,0.048)*sm(-0.032,0.0,x)*sm(0.083,0.048,x)
      - 0.85*bell(t,tuck,0.047)*end*sm(-0.03,0.02,z);
    const fold = -0.0017*bell(t,tuck,0.049)*end + 0.0025 * bell(t, crease - 0.105, 0.115) - 0.002 * bell(t, crease, 0.052)
      + sm(-0.043, 0.006, x) * (0.0025 * bell(t, gather, 0.11) - 0.002 * bell(t, gather + 0.12, 0.05));
    const d = D.skull(x, y, z) - 0.010 - 0.0012*sm(0.01,-0.065,z) - fold * 0.45*sm(0.012,0.05,z) + 0.003 * sm(0.075, 0.108, y);
    return smax(d, max(-t, t - 1) * width, 0.0022+0.0016*bell(z,0,0.02));
  }
  const band = boxed(drape, [-0.11, -0.022, -0.14, 0.11, 0.12, 0.12]);
  hd('band', RED, band, 0.0022, { bury: 0.006, clear: 0.41, err: 0.000145, surface(h) {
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
    const Y = y + 0.073, X = x - 0.089 + 0.34*Y, Z = z + 0.0104 - 0.06*Y;
    const d = sqrt((0.65 * X - 0.76 * Z) ** 2 + Y * Y) - 0.0146;
    const thickness = 0.00285 - 0.00061 * Y / 0.0146;
    return sqrt(d * d + (0.76 * X + 0.65 * Z) ** 2) - thickness;
  }, [0.056,-0.101,-0.04,0.12,-0.04,0.02]);
  const stud = ell([0.0833, -0.0535, -0.0095], [0.0038, 0.0048, 0.0036],0,0,0.19);
  hd('hoops', GOLD, mirror(union([hoop, stud], 0.00065)), 0.00084, { keep: 1, err: 0.000153,
    soften(x,y,z,nx,ny,nz) {
      const shine = bell(y,-0.066,0.009);
      return [nx,ny+0.24*shine,nz+0.2*shine];
    }
  });
  // The rig turns the tails further back as she runs.
  const top = at[1] + 0.048;
  function ribbon(side, length, angle) {
    const c = C(angle), s = S(angle);
    function frame(t) {
      const a = t * (side > 0 ? 2.64 : 2.37) * PI;
      const bend = (side > 0 ? 0.064 : 0.054)*S(a-2.06+side*0.54)*sm(0,0.44,t) + side*0.012*bell(t,0.23,0.14) + 0.029*sm(0.76,1.02,t);
      const z = -0.141 - 0.103*sm(0,0.19,t) - (0.157-side*0.032)*t - side*0.021*S(a-1.65)*sm(0.11,0.53,t);
      const twist = side*(0.23+0.44*S(a-1.26)+PI*sm(0.37,0.74,t)+0.26*S(t*17)*sm(0.6,0.95,t));
      const w = lerp(0.011,0.031,sm(0,0.24,t)) - 0.008*sm(0.78,1.05,t);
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
      const g = strokes(), rows = 43;
      const widths = [0.96,0.89,0.83,0.68,0.59,0.45,0.30,0.22,0.13,-0.03,-0.16,-0.29,-0.4,-0.52,-0.7,-0.79,-0.88,-0.96];
      const cuts = side > 0
        ? [-10,10,-19,-8,-45,-23,-22,-55,-12,-2,-6,-33,-25,-69,-32,-17,-33,-7]
        : [-19,-5,-24,-36,-17,-39,-29,-71,-21,-12,-26,5,-7,-11,-47,-9,11,-18];
      const rim = [[1,0,0],...widths.map((u,i)=>[u,1,cuts[i]]),[-1,0,-4],
        ...widths.map((u,i)=>[u,-1,cuts[i]]).reverse()];
      const n = rim.length;
      function point(t,[a,b,cut]) {
        const l = t*length + sm(0.77,1,t)*(0.036*a*side+cut*0.00134);
        const f = frame(l/length), u = f.w*a;
        const v = f.w*(0.16*S(a*3+t*5)+0.11*bell(a,0.3-0.25*t,0.25)) + (0.0011-0.00065*sm(0.79,1,t))*b;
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
  ribbon(1, 0.808, 0.72);
  ribbon(-1, 0.668, 1.065);
}
