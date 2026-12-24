'use strict';

// Suri swings her whole body: weight drops, the hips go first, the open palm comes last and drags her through.
(() => {
const { SLOT, EASE, pose, flip, mix, glide, curve, show, SLOTS } = MOTION, S = Math.sin, C = Math.cos;

// ---- hands placed by where they point, seen from the way she faces: [left, up, forward, distance from the shoulder].
// eR and eL say where the elbow points, in the same directions. This keeps an arm on its line however far she twists.
const turnQ = new THREE.Quaternion(), turnE = new THREE.Euler(), hipQ = new THREE.Quaternion(), dir = new THREE.Vector3();
const SHOULDER = [0.15, 0.62], FAR = 0.67;
function aim(o, base) {
  const a = pose(Object.fromEntries(Object.entries(o).filter(([k]) => k in SLOT)), base);
  hipQ.setFromEuler(turnE.set(a[3], a[4], a[5])).multiply(turnQ.setFromEuler(turnE.set(a[6], a[7], a[8]))).invert();
  for (const [i, n] of [[1, 'L'], [-1, 'R']]) {
    const to = o['a' + n], at = SLOT['h' + n]; if (!to) continue;
    dir.set(to[0], to[1], to[2]).normalize().applyQuaternion(hipQ).multiplyScalar(to[3] || FAR);
    a[at] = SHOULDER[0] + i * dir.x; a[at + 1] = SHOULDER[1] + dir.y; a[at + 2] = dir.z;
    const e = o['e' + n] || [i * 0.5, -1, -0.15]; dir.set(e[0], e[1], e[2]).normalize().applyQuaternion(hipQ);
    a[at + 3] = i * dir.x; a[at + 4] = dir.y; a[at + 5] = dir.z;
  }
  return a;
}
// Wrists. push: palm to the front, fingers up. flat: palm down. trail: the hand drags behind the swing.
const push = { R: [-1.05, 1.15, 0], L: [-1.05, -1.15, 0] }, flat = { R: [-0.25, 1.1, 0], L: [-0.25, -1.1, 0] }, trail = { R: [0.45, 0.9, 0], L: [0.45, -0.9, 0] };

// ---- standing. Three-quarter on, right foot first and light on the balls of the feet. Her weight rolls between two ends:
// over the front knee with the front arm long, and back over the rear leg with the chest open. The hips stay level; hips and shoulders turn against each other.
const feet = { R: [0.16, 0.33, 0, 0, 0.2], L: [0.2, -0.31, 0, 0, 0.9] };
const fore = aim({ hip: [0.05, -0.2, 0.13], root: [0.08, 0.28, 0.04], torso: [0.16, -0.12, 0.02], head: [-0.05, 0, 0], aR: [-0.12, -0.06, 1, 0.62], eR: [-0.7, -1, 0], aL: [0.55, -0.7, 0.35, 0.44], eL: [0.8, -0.1, -0.9], ...feet, wR: push.R, wL: [-0.9, -1.1, 0] });
const aft = aim({ hip: [-0.05, -0.13, -0.13], root: [-0.03, -0.06, -0.05], torso: [0.11, 0.6, -0.04], head: [-0.02, 0, 0], aR: [-0.1, 0.27, 1, 0.43], eR: [-0.9, -0.8, 0], aL: [0.45, -0.25, 0.7, 0.42], eL: [0.9, -0.2, -0.8], ...feet, wR: [-0.5, 0.7, 0], wL: [-0.7, -0.9, 0] });
const easy = pose({}, MOTION.mix(aft, fore, 0.5));

// Ready: side on, low, front palm on the foe, back palm open by the hip.
const ready = aim({ hip: [0, -0.17, 0], root: [0.08, 0.05, 0], torso: [0.2, -0.36, 0.03], aL: [-0.05, -0.02, 1, 0.56], eL: [0.7, -1, 0], aR: [-0.35, -0.5, 0.6, 0.42], eR: [-0.8, -0.2, -0.9], L: [0.14, 0.36, 0, 0, 0.2], R: [0.2, -0.33, 0, 0, 0.9], wL: push.L, wR: [-0.9, 1.1, 0] });
const readyR = flip(ready); // fights right foot first, like her calm stance, so her feet need not trade places

// Braking out of a run: hips over the feet, front palm still leading.
const brake = aim({ hip: [0, -0.3, 0.02], root: [0.14, -0.15, 0], torso: [0.3, -0.55, 0], head: [-0.06, 0, 0], aL: [0.15, -0.05, 1, 0.58], eL: [0.6, -1, 0], aR: [-0.7, -0.6, -0.2, 0.52], eR: [-0.4, -0.3, -1], L: [0.15, 0.42, 0, 0, 0.1], R: [0.2, -0.4, 0, 0.5, 0.6], wL: push.L, wR: flat.R });
// The dash strike, right foot first. She flies flat along the ground, right hand leading and the left wound back past her hip; the chest whips
// round, the left palm spears out, and one line runs from the back heel to the finger tips. Then she brakes over a bent front knee, rear leg straight behind her.
const fist = [0, 0, 0];
const line = [-0.78, -0.1, -0.62], spear = { R: [0, -0.6, -1], L: [0, 0.6, 1] }; // elbow turned out so the arm runs straight, palm up and open
const ribs = { aL: [0.3, -0.75, -0.7, 0.36], eL: [0.3, 0.4, -1], wL: fist }; // the other fist, pulled in hard at the ribs
const coil = aim({ hip: [0, -0.34, 0.02], root: [0.8, 0.4, 0], torso: [0.12, 0.9, 0], head: [-0.62, 0, 0], aL: [0.25, -0.15, -1, 0.62], eL: [0.4, 0.2, -1], aR: [-0.05, 0.1, 1, 0.62], eR: [-0.6, -1, 0], wL: [-0.3, -0.6, 0], wR: push.R });
const reachR = { R: [0.17, 0.56, 0, 0, 0.05], L: [0.2, -0.68, 0, 0.8, 0.5] };
const hauled = { aR: [-0.25, -0.05, -1, 0.64], eR: [-0.4, 0, -0.8], wR: trail.R }; // the other arm flung straight back
const snap = aim({ hip: [0, -0.48, 0.08], root: [0.86, -0.15, 0], torso: [0.14, -0.45, 0], head: [-0.95, 0.15, 0.12], aL: [0, 0.14, 1, 0.675], eL: [1, -0.3, 0], ...hauled, ...reachR, wL: [0, 0.7, 1.5] });
const past = aim({ hip: [0, -0.51, 0.21], root: [0.88, -0.25, 0], torso: [0.14, -0.6, 0.02], head: [-0.97, 0.25, 0.15], aL: [-0.03, 0.14, 1, 0.675], eL: [1, -0.3, 0], ...hauled, ...reachR, wL: [0, 0.7, 1.5] });
const dig = aim({ hip: [0.02, -0.34, 0.13], root: [0.18, -0.35, 0], torso: [0.2, -0.45, 0.04], head: [-0.12, 0, 0], aL: [0.02, 0.05, 1, 0.58], eL: [0.8, -0.8, 0], aR: [-0.35, -0.3, -0.9, 0.44], eR: [-0.4, 0.5, -0.8], R: [0.17, 0.52, 0, 0, 0.05], L: [0.24, -0.58, 0, 0.15, 0.8], wL: push.L, wR: flat.R });
const heave = aim({ hip: [0, -0.2, 0.03], root: [0.08, -0.1, 0], torso: [0.22, 0, 0], head: [-0.08, 0, 0], aL: [0.3, -0.35, 0.8, 0.46], eL: [0.8, -0.2, -0.6], aR: [-0.4, -0.2, 0.7, 0.48], eR: [-0.9, -0.2, -0.4], R: [0.15, 0.42, 0, 0, 0.1], L: [0.22, -0.4, 0, 0.1, 0.9], wL: flat.L, wR: push.R });
// The dodge, right foot first: shove off a straight back leg, one long low leap along the line of travel with an arm thrown back,
// then the front foot takes it deep, brakes, and she comes up into guard.
const shove = aim({ hip: [0, -0.3, 0.06], root: [0.72, 0, 0.1], torso: [0.3, 0.2, 0.06], head: [-0.36, 0, 0], aR: [-0.15, -0.3, 1, 0.5], eR: [-0.8, -0.6, 0], aL: [0.4, -0.45, -0.85, 0.62], eL: [0.4, 0, -0.8], wR: flat.R, wL: trail.L });
const skim = aim({ hip: [0, -0.32, 0.12], root: [1, 0.05, 0.24], torso: [0.32, 0.35, 0.1], head: [-0.5, 0, 0], aR: [-0.15, -0.28, 1, 0.56], eR: [-0.8, -0.6, 0], aL: [0.35, 0.3, -1, 0.675], eL: [0.4, 0, -0.8], wR: flat.R, wL: trail.L });
const plant = aim({ hip: [0, -0.4, 0.2], root: [0.6, 0.1, 0.1], torso: [0.42, 0.35, 0.05], head: [-0.3, 0, 0], aR: [-0.3, -0.5, 0.9, 0.5], eR: [-0.8, -0.4, 0], aL: [0.4, 0.35, -0.9, 0.67], eL: [0.4, 0, -0.8], R: [0.15, 0.62, 0, -0.1, 0.1], L: [0.2, -0.55, 0, 0.9, 0.3], wR: flat.R, wL: trail.L });
const deep = aim({ hip: [0.02, -0.52, 0.24], root: [0.3, 0.15, 0], torso: [0.6, 0.5, 0], head: [-0.2, 0, 0], aR: [-0.45, -1, 0.3, 0.64], eR: [-0.8, 0, -0.5], aL: [0.6, 0, -0.9, 0.62], eL: [0.4, 0, -0.8], R: [0.15, 0.6, 0, 0, 0.1], L: [0.2, -0.5, 0, 0.8, 0.4], wR: [-0.9, 1.1, 0], wL: trail.L });
const rear = aim({ hip: [0, -0.36, -0.12], root: [0.02, 0.1, 0], torso: [0.3, 0.3, 0], aR: [-0.15, -0.3, 1, 0.5], eR: [-0.7, -1, 0], aL: [0.6, -0.6, -0.2, 0.5], eL: [0.6, -0.2, -0.9], R: [0.13, 0.52, 0, -0.15, 0.1], L: [0.16, -0.42, 0, 0, 0.8], wR: push.R, wL: flat.L });
// Two ways out of a strike. After the lunge she rises into a long front stance, rear leg straight, the fist still at her ribs.
// After the rising palm she stands tall behind it, rear foot drawn in under her, and the palm sinks to guard.
const spring1 = aim({ hip: [0.02, -0.22, 0.09], root: [0.1, 0.22, 0.02], torso: [0.16, 0.36, 0.02], head: [-0.06, 0, 0], aR: [-0.12, 0.06, 1, 0.55], eR: [-0.8, -0.8, 0], ...ribs, R: [0.16, 0.43, 0, 0, 0.1], L: [0.22, -0.48, 0, 0.1, 0.8], wR: push.R });
const stamp = aim({ hip: [0, -0.17, 0.02], root: [0.08, 0.08, 0], torso: [0.18, 0.2, 0], head: [-0.06, 0, 0], aR: [-0.15, -0.05, 1, 0.6], eR: [-0.8, -0.9, 0], aL: [0.5, -0.55, 0.5, 0.42], eL: [0.8, 0, -0.9], R: [0.15, 0.38, 0, 0, 0.1], L: [0.2, -0.36, 0, 0, 0.9], wR: push.R, wL: push.L });
const sink2 = aim({ hip: [0.02, -0.08, 0.1], root: [0.04, 0.4, 0], torso: [0, 0.7, 0.05], head: [-0.04, 0, 0], aR: [-0.15, 0.5, 1, 0.56], eR: [-0.8, -0.7, 0], ...ribs, R: [0.15, 0.27, 0, 0, 0.1], L: [0.18, -0.29, 0, 0.5, 0.6], wR: push.R });
const swing2 = aim({ hip: [0, -0.14, 0.03], root: [0.06, 0.15, 0], torso: [0.15, 0.25, 0.03], head: [-0.06, 0, 0], aR: [-0.25, -0.05, 1, 0.58], eR: [-0.9, -0.6, 0], aL: [0.45, -0.45, 0.55, 0.42], eL: [0.8, 0, -0.9], R: [0.15, 0.33, 0, 0, 0.1], L: [0.2, -0.32, 0, 0.1, 0.8], wR: push.R, wL: push.L });
// What her body does once the feet are down: [seconds, pose], then how long it takes to melt into the stance.
const both = (list) => [list, list.map(([t, a]) => [t, flip(a)])];
const LANDED = { 1: [both([[0, spring1], [0.06, spring1], [0.17, stamp]]), 0.16, 0.18], 2: [both([[0, flip(brake)]]), 0.16, 0.36], 3: [both([[0, snap], [0.05, past], [0.09, past], [0.18, dig], [0.24, dig], [0.36, heave]]), 0.35, 0.18], 5: [both([[0, plant], [0.09, deep], [0.2, rear]]), 0.18, 0.18], 8: [both([[0, sink2], [0.06, sink2], [0.18, swing2]]), 0.17, 0.2] };
// Caught by a blow: folded back over the rear leg with the hands knocked low and wide of her face.
const flinch = aim({ hip: [0, -0.24, -0.2], root: [-0.1, 0.1, 0], torso: [-0.24, 0.3, 0.12], head: [0.36, 0, 0], aL: [0.75, -0.55, 0.4, 0.52], eL: [0.6, -0.6, -0.7], aR: [-0.75, -0.7, 0.2, 0.52], eR: [-0.6, -0.5, -0.8], L: [0.16, 0.36, 0, -0.2, 0.1], R: [0.22, -0.4, 0, 0.1, 0.7], wL: [0.4, -0.6, 0], wR: [0.4, 0.6, 0] }), flinchR = flip(flinch);

// ---- strikes, right foot first, in shares of the beat. The hit is at 0.48.
// She coils with the shoulders turned right away, the hips lead the chest through the blow, and nothing stops at the hit:
// chest, hips and free arm travel on past it and only then spring back.
const keys = (list) => list.map(([t, o]) => [t, aim(o, readyR)]);
// One: arms drawn out like a bow over the rear leg, then the right shoulder drives clean through and the whole body falls in behind the palm:
// she is long and low, the palm goes out level, and the left fist is pulled hard to the ribs.
const loaded = { R: [0.17, 0.42, 0, 0, 0.05], L: [0.21, -0.43, 0, 0, 0.9] };
const lunge = { R: [0.18, 0.56, 0, 0, 0.05], L: [0.2, -0.68, 0, 0.7, 0.5] };
const folded = { aL: [0.45, -0.75, -0.5, 0.42], eL: [0.5, 0.2, -1], wL: flat.L }; // and pulled in again, elbow back
const heelOut = [0, -0.7, -1.5]; // wrist bent right back: fingers up, heel of the hand at the foe
const draw1 = { aR: [-0.1, -0.02, -1, 0.38], eR: [-0.1, 0.35, -1], aL: [-0.05, 0.12, 1, 0.62], eL: [0.6, -0.9, 0], ...loaded, wR: fist, wL: push.L };
const sweep = keys([
  [0, { hip: [-0.04, -0.18, -0.15], root: [-0.1, -0.55, 0], torso: [0.22, -0.95, 0.06], ...draw1 }],
  [0.31, { hip: [-0.04, -0.22, -0.2], root: [-0.14, -0.65, 0], torso: [0.24, -1.1, 0.06], ...draw1 }],
  [0.385, { hip: [0, -0.38, -0.08], root: [0.2, 0, 0], torso: [0.2, -0.6, 0.04], head: [-0.2, 0, 0], aR: [-0.35, 0, 0.1, 0.36], eR: [-0.5, 0.1, -1], aL: [0.4, 0, 0.5, 0.5], eL: [1, -0.2, -0.3], ...lunge, wR: fist, wL: flat.L }],
  [0.47, { hip: [0.02, -0.39, 0.12], root: [0.5, 0.45, 0], torso: [0.1, 1.1, 0], head: [-0.4, 0, 0], aR: [0.02, 0.12, 1, 0.675], eR: line, ...ribs, ...lunge, wR: heelOut }],
  [0.86, { hip: [0.02, -0.42, 0.21], root: [0.54, 0.55, 0], torso: [0.1, 1.38, 0], head: [-0.42, 0, 0.04], aR: [0.03, 0.1, 1, 0.675], eR: line, ...ribs, ...lunge, wR: heelOut }],
  [1, { hip: [0.02, -0.29, 0.1], root: [0.2, 0.3, 0.02], torso: [0.16, 0.6, 0.02], head: [-0.12, 0, 0], aR: [-0.08, 0.08, 1, 0.6], eR: [-0.9, -0.6, 0], ...ribs, R: [0.17, 0.48, 0, 0, 0.1], L: [0.21, -0.58, 0, 0.3, 0.7], wR: push.R }],
]);
// Two: sunk and turned away with the palm dragging behind her, then everything goes up. She climbs right onto the ball of the front foot, back leg
// trailing off the ground, hips thrown forward and spine bent back like a bow under the rising palm.
const under = { R: [0.2, 0.36, 0, 0, 0.15], L: [0.21, -0.44, 0, 0.5, 0.8] };
const rise = { R: [0.14, 0.36, 0, 0.2, 0.05], L: [0.18, -0.6, 0, 1, 0.4] };
const drag = { aR: [0.35, -0.45, -1, 0.66], eR: [-0.6, 0.2, -0.6], aL: [0.15, -0.1, 1, 0.6], eL: [1, -0.4, 0], ...under, wR: trail.R, wL: push.L };
const soar = { ...ribs, ...rise, wR: [0, -0.7, -1.25] };
const scoop = keys([
  [0, { hip: [-0.08, -0.3, -0.08], root: [0.26, -0.5, 0.08], torso: [0.55, -0.7, 0.3], head: [-0.36, 0, 0], ...drag }],
  [0.31, { hip: [-0.1, -0.33, -0.13], root: [0.3, -0.65, 0.1], torso: [0.62, -0.85, 0.35], head: [-0.4, 0, 0], ...drag }],
  [0.4, { hip: [-0.05, -0.4, 0.04], root: [0.3, 0, 0.05], torso: [0.4, -0.4, 0.25], head: [-0.24, 0, 0], ...drag, aR: [-0.5, -1, 0.3, 0.675], aL: [0.6, -0.2, 0.4, 0.55], wL: flat.L }],
  [0.51, { hip: [0.02, -0.32, 0.16], root: [0.42, 0.6, 0.03], torso: [0.06, 0.85, 0.14], head: [-0.26, 0, 0], ...soar, aR: [-0.14, 0.3, 1, 0.675], eR: line }],
  [0.6, { hip: [0.03, -0.24, 0.27], root: [0.36, 0.75, 0.05], torso: [-0.32, 1.2, 0.2], head: [-0.2, 0, 0], ...soar, aR: [-0.1, 0.85, 1, 0.675], eR: line }],
  [0.86, { hip: [0.04, -0.2, 0.32], root: [0.36, 0.85, 0.05], torso: [-0.46, 1.36, 0.22], head: [-0.2, 0, 0], ...soar, aR: [-0.08, 1, 1, 0.675], eR: line }],
  [1, { hip: [0.03, -0.12, 0.2], root: [0.14, 0.55, 0.02], torso: [-0.1, 0.95, 0.08], head: [-0.08, 0, 0], ...ribs, aR: [-0.12, 0.8, 1, 0.62], eR: [-0.8, -0.6, 0], R: [0.15, 0.3, 0, 0, 0.1], L: [0.18, -0.42, 0, 0.8, 0.5], wR: push.R }],
]);
// Three: a deep coil, one quick turn on the way up with the knee folded at the foe, then the hips are thrown into the kick: leg out in front, spine bent back
// over it, the other heel tucked up behind and the arms framing the line. From full stretch she drops straight into one low landing and rises smoothly out of it.
const tight = { R: [0.17, 0.3, 0, 0, 0.2], L: [0.2, -0.28, 0, 0.35, 0.6] };
// Fists up in front of the chest for as long as she is in the air: one leading over the kicking leg, one by the chin.
const guard = { hR: [0.13, 0.47, 0.48, 0.7, -0.8, 0], hL: [0.07, 0.33, 0.35, 0.6, -0.9, 0], wL: fist, wR: fist };
const back = { aL: [0.5, -0.6, -0.8, 0.64], eL: [0.4, 0, -0.8], aR: [-0.5, -0.6, -0.8, 0.64], eR: [-0.4, 0, -0.8], wL: trail.L, wR: trail.R };
// The coil: elbow back, fist at the ribs, the other arm folded across her.
const wound = { aR: [0.3, -0.05, -1, 0.64], eR: [-0.3, 0.2, -1], aL: [-0.05, 0.05, 1, 0.65], eL: [0.6, -0.9, 0], wL: push.L, wR: trail.R };
const framed = { aL: [0.6, -0.05, -1, 0.62], eL: [0.4, 0.4, -0.8], aR: [-0.25, 0.35, 1, 0.5], eR: [-0.8, -0.8, 0], wL: flat.L, wR: push.R }; // one hand over the kicking leg, one low behind: a level frame
const wide = { aL: [0.6, 0.5, -0.8, 0.67], eL: [0.4, 0, -0.8], aR: [-0.7, -0.6, -0.4, 0.66], eR: [-0.4, 0, -0.8], wL: trail.L, wR: trail.R };
const crouched = { aR: [-0.15, -0.35, 1, 0.5], eR: [-0.9, -0.6, 0], aL: [0.8, -0.4, -0.5, 0.58], eL: [0.5, 0.2, -0.8], R: [0.2, 0.4, 0, 0, 0.2], L: [0.28, -0.42, 0, 0.8, 0.6], wL: flat.L, wR: push.R };
const kick = keys([
  [0, { hip: [0, -0.4, -0.06], root: [0.2, 0, 0], torso: [0.46, -0.6, 0], ...wound, ...tight }],
  [0.215, { hip: [0, -0.43, -0.12], root: [0.28, 0, 0], torso: [0.62, -0.9, 0.1], head: [-0.24, 0, 0], ...wound, ...tight }],
  [0.275, { hip: [0, -0.1, 0], root: [0.1, 0, 0], torso: [0.2, 0.2, 0], ...guard, ...tight }],
  [0.35, { hip: [0, 0.16, 0.1], root: [-0.2, 0.5, 0], torso: [0, 0.2, 0], ...guard, ...tight }],
  [0.46, { hip: [0, 0.3, 0.26], root: [-0.5, 0.9, 0], torso: [-0.32, -0.15, -0.16], head: [0.42, 0, 0], ...framed, ...tight }],
  [0.75, { hip: [0, 0.27, 0.34], root: [-0.56, 1, 0], torso: [-0.36, -0.1, -0.18], head: [0.2, 0, 0], ...framed, ...tight }],
  [0.8, { hip: [0, -0.02, 0.24], root: [0, 0.75, 0], torso: [0.1, 0.1, -0.05], head: [-0.4, 0, 0], ...crouched, aL: [0.7, 0, -0.8, 0.6] }],
  [0.835, { hip: [0, -0.32, 0.14], root: [0.26, 0.4, 0], torso: [0.36, 0.15, 0], head: [-0.62, 0, 0], ...crouched, aL: [0.75, -0.2, -0.65, 0.6] }],
  [0.87, { hip: [0, -0.5, 0.05], root: [0.32, 0.25, 0], torso: [0.44, 0.1, 0], head: [-0.7, 0, 0], ...crouched }],
  [0.92, { hip: [0, -0.48, 0.04], root: [0.28, 0.2, 0], torso: [0.42, 0.08, 0], head: [-0.62, 0, 0], ...crouched, aL: [0.8, -0.5, -0.2, 0.54] }],
  [1, { hip: [0, -0.24, 0.02], root: [0.12, 0.12, 0], torso: [0.24, 0.1, 0], head: [-0.16, 0, 0], ...crouched, aR: [-0.2, 0, 1, 0.52], aL: [0.55, -0.45, 0.5, 0.44], R: [0.18, 0.36, 0, 0, 0.2], L: [0.24, -0.38, 0, 0.3, 0.7] }],
]);
// One quick turn on the way up, over before the knee points at the foe. The hip opens as the leg goes out.
const turn = [[0, 0], [0.15, -0.35], [0.31, TAU + 0.25], [0.46, TAU + 0.9], [0.67, TAU + 1], [0.73, TAU + 0.75], [0.78, TAU + 0.4], [0.84, TAU + 0.22], [1, TAU + 0.12]];

// ---- raising the dust devil: one deep crouch with the arms swept back, up off a straight leg, and at the top she is a drawn bow over tucked
// knees: the right hand aims at the ground ahead, the left is cocked high behind her. She plunges down that line, drives the palm in, and folds over it.
const planted = { R: [0.23, 0.2, 0, 0, 0.35], L: [0.25, -0.2, 0, 0, 0.6] };
const settled = { L: [0.22, -0.26, 0, 0.7, 0.6], R: [0.24, 0.38, 0, 0, 0.3] };
const swept = (up) => ({ aL: [0.55, up, -1, 0.66], eL: [0.5, 0.2, -0.8], aR: [-0.55, up, -1, 0.66], eR: [-0.5, 0.2, -0.8], wL: trail.L, wR: trail.R });
const smash = { eL: [1, 0, 0], eR: [-0.4, 0.6, -0.6], wL: [-1.2, -1.1, 0], wR: fist, ...settled, L: [0.24, -0.3, 0, 0.7, 0.6] };
const over = { aL: [0.42, 0.9, -0.62, 0.45], eL: [0.8, 0.8, -0.1], aR: [-0.15, 0.1, 1, 0.42], eR: [-0.8, -0.6, 0], wL: fist, wR: push.R, ...settled };
const raise = keys([
  [0, { hip: [0, -0.3, 0], root: [0.12, 0, 0], torso: [0.3, 0.05, 0], ...swept(0), aL: [0.3, -0.5, 0.8, 0.52], aR: [-0.3, -0.5, 0.8, 0.52], ...settled }],
  [0.16, { hip: [0, -0.29, -0.03], root: [0.2, -0.05, 0], torso: [0.5, -0.15, 0], head: [-0.3, 0, 0], ...swept(0), aL: [0.5, -1, -0.2, 0.64], aR: [-0.5, -1, -0.2, 0.64], ...settled }],
  [0.31, { hip: [0, -0.34, 0], root: [0.36, -0.1, 0], torso: [0.66, -0.3, 0], head: [-0.46, 0, 0], ...swept(0.15), ...settled }],
  [0.37, { hip: [0, -0.18, 0.1], root: [0.3, 0, 0], torso: [0.15, 0.05, 0.05], head: [-0.24, 0, 0], ...over, aL: [0.6, 0.1, -0.7, 0.46], aR: [-0.3, -0.1, 1, 0.5] }],
  [0.44, { hip: [0, 0.16, 0.18], root: [0.04, -0.1, 0], torso: [-0.3, 0.3, 0.15], head: [-0.06, 0, 0.1], ...over, aL: [0.65, 0.7, -0.6, 0.46], aR: [-0.15, 0.2, 1, 0.45] }],
  [0.53, { hip: [0, 0.28, 0.14], root: [-0.12, -0.2, 0], torso: [-0.62, 0.5, 0.25], head: [0.2, 0.1, 0.2], ...over }],
  [0.61, { hip: [0, 0.29, 0.18], root: [0, -0.2, 0], torso: [-0.62, 0.55, 0.25], head: [-0.1, 0.1, 0.2], ...over, aR: [-0.12, -0.1, 1, 0.5] }],
  [0.665, { hip: [0, 0.22, 0.12], root: [0.5, -0.1, 0], torso: [0.12, 0, 0.05], head: [-0.4, 0.2, 0.2], ...over, aL: [0.55, 1, -0.1, 0.56], aR: [-0.45, -0.7, 0.4, 0.46], eR: [-0.6, 0, -0.8], wR: fist }],
  [0.715, { hip: [0, 0.1, 0.08], root: [0.68, 0, 0], torso: [0.34, -0.45, 0], head: [-0.62, 0.3, 0.2], ...smash, wL: fist, eL: [1, 0.5, 0], aL: [0.52, 1, 0.4, 0.58], aR: [-0.5, -0.5, -0.6, 0.46] }],
  [0.785, { hip: [0, -0.26, 0.06], root: [0.48, -0.08, 0], torso: [0.56, -0.42, 0], head: [-0.6, 0.1, 0.15], ...smash, aL: [0.08, -1, 0.6, 0.62], aR: [-0.6, 0.5, -0.8, 0.6] }],
  [0.83, { hip: [0, -0.43, 0.12], root: [0.5, -0.1, 0], torso: [0.84, -0.55, -0.05], head: [-0.68, 0.1, 0.16], ...smash, eL: [1, 0.3, -0.4], aL: [0.1, -1, 0.3, 0.6], aR: [-0.5, 0.8, -0.6, 0.62] }],
  [0.93, { hip: [0, -0.44, 0.12], root: [0.52, -0.12, 0], torso: [0.92, -0.55, -0.05], head: [-0.72, 0.1, 0.18], ...smash, eL: [1, 0.3, -0.4], aL: [0.1, -1, 0.25, 0.56], aR: [-0.55, 0.6, -0.7, 0.6] }],
  [1, { hip: [0, -0.26, 0.04], root: [0.14, 0, 0], torso: [0.34, -0.1, 0], head: [-0.26, 0, 0], ...smash, aL: [0.4, -0.75, 0.7, 0.54], aR: [-0.5, -0.3, 0.6, 0.46], L: [0.22, -0.34, 0, 0.3, 0.7], R: [0.2, 0.36, 0, 0, 0.3] }],
]);
// Then she springs up out of it into guard.
const bounce = aim({ hip: [0, -0.13, -0.02], root: [0.03, 0, 0], torso: [0.14, 0, 0], head: [-0.06, 0, 0], aL: [0.45, -0.4, 0.6, 0.46], eL: [0.8, -0.1, -0.7], aR: [-0.25, 0, 1, 0.52], eR: [-0.8, -0.8, 0], R: [0.17, 0.34, 0, 0, 0.2], L: [0.21, -0.33, 0, 0, 0.8], wL: flat.L, wR: push.R }, readyR);
LANDED[7] = [[[[0, bounce], [0.12, bounce]], [[0, bounce], [0.12, bounce]]], 0.12, 0.26];
// The great storm: crouch, spin up with the arms wrapped in, burst open at the top, land low.
const storm = keys([
  [0, { hip: [0, -0.24, 0], torso: [0.3, -0.7, 0], hL: [0.06, 0.4, 0.36], hR: [0.3, 0.3, 0.12], ...planted }],
  [0.12, { hip: [0, -0.4, 0], torso: [0.5, -0.95, 0], hL: [0, 0.38, 0.34, 0.6, -0.8, 0], hR: [0.14, 0.2, 0.26, 0.8, -0.3, -0.5], ...planted }],
  [0.3, { hip: [0, 0.5, 0], torso: [0.05, 0.2, 0], hL: [0.06, 0.5, 0.36, 0.8, -0.6, 0], hR: [0.08, 0.42, 0.36, 0.8, -0.6, 0], ...planted }],
  [0.46, { hip: [0, 0.92, 0], torso: [-0.34, 0, 0], head: [-0.15, 0, 0], hL: [0.62, 1.05, 0.05, 0.3, -1, 0], hR: [0.62, 1.05, 0.05, 0.3, -1, 0], ...planted, wL: push.L, wR: push.R }],
  [0.62, { hip: [0, 0.78, 0], torso: [-0.38, 0, 0], head: [-0.16, 0, 0], hL: [0.74, 0.9, 0, 0.3, -1, 0], hR: [0.74, 0.9, 0, 0.3, -1, 0], ...planted, wL: push.L, wR: push.R }],
  [0.83, { hip: [0, -0.36, 0], torso: [0.44, 0, 0], head: [-0.1, 0, 0], hL: [0.72, 0.42, -0.08, 0.3, -0.6, -0.4], hR: [0.72, 0.42, -0.08, 0.3, -0.6, -0.4], ...planted, wL: flat.L, wR: flat.R }],
  [0.9, { hip: [0, -0.4, 0], torso: [0.5, 0, 0], head: [-0.12, 0, 0], hL: [0.7, 0.34, -0.1, 0.3, -0.6, -0.4], hR: [0.7, 0.34, -0.1, 0.3, -0.6, -0.4], ...planted, wL: flat.L, wR: flat.R }],
  [1, { hip: [0, -0.28, 0], torso: [0.3, -0.2, 0], hL: [0.56, 0.4, 0.2], hR: [0.56, 0.36, 0.1], ...planted }],
]);
const gale = [[0, 0], [0.12, -0.9], [0.5, Math.PI * 3], [0.83, Math.PI * 4]];

// How quickly each part answers during a strike and a run: speed, then damping.
const HEFT = { torso: [40, 0.92], head: [20, 0.9], arm: [58, 0.88], fore: [50, 0.8], hand: [34, 0.75], leg: [34, 0.95], hip: [33, 0.9] };
const QUICK = { ...HEFT, torso: [54, 0.95], arm: [85, 0.95], fore: [80, 0.92], hip: [44, 0.95] }; // into the coil
const LEAP = { ...HEFT, torso: [36, 0.92], leg: [44, 0.92], hip: [40, 0.88] };
const LANCE = { ...LEAP, head: [42, 0.92] }; // the dash strike: her eyes stay on the target while the chest whips round
const WHIP = { ...LEAP, head: [42, 0.92], leg: [60, 0.95], hip: [54, 0.92] };
const RUN = { torso: [30, 0.9], head: [22, 0.9], arm: [34, 0.85], fore: [30, 0.8], hand: [16, 0.5], leg: [40, 0.9], hip: [26, 0.9] };
// Coming out of a strike or a stop: quick at first, with a little give at the end.
const BACK = { ...HEFT, torso: [30, 0.86], arm: [36, 0.82], fore: [32, 0.78], hip: [28, 0.85] };
const SETTLE = { torso: [17, 0.8], head: [14, 0.8], arm: [17, 0.72], fore: [16, 0.66], hand: [12, 0.5], leg: [20, 0.9], hip: [18, 0.74] };

// Hips and feet run ahead, then the chest, then the arms, then head and wrists, so a blow travels up through the body.
const now = new Float32Array(SLOTS), parts = [[0.07, 0, 6], [0.07, 24, 34], [0.055, 6, 9], [0.04, 12, 24], [0.02, 9, 12], [0.02, 34, 40]], tmp = new Float32Array(SLOTS), sent = new Float32Array(SLOTS);
const skirt = (a, t, w = 0.3) => { const k = w * clamp(1 - t / 0.1, 0, 1); a[12] += k; a[18] += k; };
function chain(u, list, beat, p, r) {
  let was = 0; for (const [s, a, b] of parts) { if (s !== was) glide(u + (was = s) / beat, list, tmp); for (let i = a; i < b; i++) sent[i] = tmp[i]; }
  if (r.t < 0.1) skirt(sent, r.t, beat === KICK ? 0.55 : 0.3);
  show(sent, p, r);
  r.heft = r.t < 0.13 ? QUICK : HEFT; r.palm = 0.4; r.from = 1; r.grip = 0.2; // a planted foot stays put through the blow
}
// Aim a free leg by its angle in the world, whatever the hips are doing: 0 hangs down, below 0 is forward, above 0 behind. out is sideways.
function free(p, n, angle, out, bend, yaw = p.root[1]) {
  const q = p.root; dir.set(out, -C(angle), -S(angle)).normalize().applyQuaternion(hipQ.setFromEuler(turnE.set(q[0], yaw, q[2])).invert());
  const z = Math.asin(clamp(dir.x, -0.95, 0.95)); let x = Math.atan2(-dir.z, -dir.y); if (x > 2.2) x -= TAU; p['leg' + n][0] = x; p['leg' + n][1] = 0; p['leg' + n][2] = z; p['shin' + n][0] = bend;
}
// Where a foot goes while it is off the ground, from behind her to in front: it trails long and straight after the push,
// folds up as it passes, drives the knee to hip height with the shin hanging from it, and drops under her as it lands. [share of the swing, metres].
const PASS = [0.17, 0.33, 0.5, 0.66, 0.84], ALONG = [-0.68, -0.48, 0.08, 0.38, 0.44], HIGH = [0.26, 0.5, 0.59, 0.58, 0.42];
const swing = (q, from, to, k) => [curve(q, [[0, from], ...PASS.map((t, i) => [t, ALONG[i] * k]), [1, to]]), curve(q, [[0, 0], ...PASS.map((t, i) => [t, HIGH[i] * k]), [1, 0]])];
const footFirst = (r) => { const e = (n) => { r.j['foot' + n].updateWorldMatrix(true, false); const m = r.j['foot' + n].matrixWorld.elements; return [m[12], m[14]]; }; return ahead(r, e('R'), e('L')); };
const ahead = (r, a, b) => { const y = r.root.rotation.y; return (a[0] - b[0]) * S(y) + (a[1] - b[1]) * C(y) > 0; }, rightFirst = (r) => ahead(r, [r.ground.R.x, r.ground.R.z], [r.ground.L.x, r.ground.L.z]);
const DOWN = 0.115, UP = 0.11, KICK = 0.74, STORM = 0.96;

MOTION.hero('suri', {
  rest: easy, ready,
  kickTime: KICK, landAt: 0.76,
  // ahead: a step lands this many seconds further on. apart: past this both feet may move at once.
  // len: ground covered by two steps. stance: ground covered while a foot is down. reach: shifts that behind her.
  // lunge: below this speed a strike takes single steps rather than running strides. step: how long such a step takes.
  gait: { len: 3.9, stance: 0.86, reach: -0.16, kick: 0.46, path: swing, lunge: 12, start: 0.07, soft: 0.735, step: 0.085, near: 0.13, ahead: 0.05, apart: 0.8, clear: 1, flat: 1 },
  alert(a, t) {
    // Rolling from foot to foot, a small bounce on each, palms turning slow circles.
    const f = 4.4, s = S(t * f), o = S(t * f - 0.7), b = 0.5 - 0.5 * C(t * f * 2 + 0.6);
    a[2] += s * 0.05; a[0] += s * 0.02; a[1] -= b * 0.03; a[6] += s * 0.03; a[7] += s * 0.07; a[8] += o * 0.02;
    a[13] += o * 0.035; a[14] += C(t * f - 0.7) * 0.03; a[19] -= o * 0.04; a[18] += C(t * f - 0.7) * 0.03; a[34] += o * 0.2; a[37] -= o * 0.25;
  },
  // Once the front foot is down she drives forward over both feet, and neither leaves the ground.
  strike(t, p, r, side) { const beat = HEROES.suri.beat; chain(t / beat, side > 0 ? scoop : sweep, beat, p, r); if (side > 0) r.from = 8; if (t > 0.13 && t < 0.34) r.slide = 1; r.shut = { L: t > 0.15, R: side < 0 && t < 0.185 }; },
  kick(t, p, r) {
    const u = clamp(t / KICK, 0, 1);
    chain(u, kick, KICK, p, r); r.heft = WHIP; if (u > 0.24 && u < 0.4) r.shut = { L: 1, R: 1 };
    if (!(t > r.kickT)) r.carry = wrap(r.cur.root[1]); // a new kick carries on from the last strike's twist
    r.kickT = t;
    p.root[1] = wrap(curve(u, turn) + r.carry * Math.exp(-t * 22)); r.snap = true;
    if (u > 0.76) r.from = 4;
    r.low = u > 0.76; // she lands deep, and rises straight from there
    if (u < 0.2 || u > 0.8) return; // both feet on the ground
    r.step = 0; r.toes = u < 0.7 ? 0.35 : -0.35;
    const y = u < 0.31 ? 0.25 : p.root[1], v = u + 0.045 / KICK; // the folded legs turn with her; legs start early so they arrive on the hit
    // The back leg shoves straight, folds under her in the air, then comes down first and gives under her weight.
    free(p, 'R', curve(v, [[0.2, -0.7], [0.3, -1.7], [0.41, -2], [0.48, -1.72], [0.72, -1.8], [0.765, -1.45], [0.81, -1.1], [0.86, -1]]), -0.05, curve(v, [[0.2, 1], [0.3, 2.1], [0.41, 2.2], [0.48, 0.04], [0.72, 0], [0.765, 0.8], [0.81, 1.2], [0.86, 1.5]]), y);
    free(p, 'L', curve(u, [[0.2, 0.3], [0.29, 0.55], [0.4, 0.3], [0.48, 0.3], [0.67, 0.3], [0.73, 0.35], [0.8, 0.75]]), 0.1, curve(u, [[0.2, 0.3], [0.29, 0.05], [0.4, 1.8], [0.48, 1.75], [0.67, 1.8], [0.73, 1.2], [0.8, 0.7]]), y);
    p.legL[1] = -0.75 * curve(u, [[0.36, 0], [0.46, 1], [0.68, 1], [0.77, 0]]); // knee turned to the foe, so the heel tucks up behind her
    r.from = 4;
  },
  // Her own versions of moves that are otherwise shared.
  acts: {
    idle(t, p, r) {
      if (r.talk && !r.alert) { r.palm = 0.15; r.from = 0; ANIM.idle(t, p, r); return; }
      const a = now;
      r.wary ??= r.alert; if (r.alert !== r.wary) { r.wary = r.alert; if (!r.from && t > 0.05) { if (r.alert) r.right = rightFirst(r); else r.left = !rightFirst(r); } } // the feet stay where they are when a fight starts or ends
      if (r.alert) { a.set(ready); MOTION.heroes.suri.alert(a, t); if (r.right ?? true) a.set(flip(a)); r.palm = 0.3; }
      else {
        // A slow roll of the weight from foot to foot with a small bounce on each. The hips lead; chest, shoulders and then the arms come after.
        r.palm = 0.3; const f = 2.2, w = 0.5 + 0.5 * S(t * f), e = 0.5 + 0.5 * S(t * f - 0.55), c = 0.5 + 0.5 * S(t * f - 0.9), h = 0.5 - 0.5 * C(t * f * 2 + 0.4);
        for (let i = 0; i < SLOTS; i++) a[i] = lerp(aft[i], fore[i], i < 6 || (i > 23 && i < 34) ? w : i < 12 ? e : c);
        a[1] -= h * 0.025; a[6] += h * 0.05; a[10] += (EASE.soft(clamp(S(t * 0.6 + 0.4) * 2 + 0.5, 0, 1)) - 0.5) * 0.3; if (r.left) a.set(flip(a));
      }
      // Out of a run or a dash she skids; out of anything quick she settles rather than drifts.
      // from: 1 a strike or landing on the right foot, 2 a run, 3 the dash strike, 5 the dodge, 6 left foot first, 7 the slam, 8 the rising palm.
      if (r.from) {
        const f = r.from; r.skid = f === 3 || f === 5 || f === 7 || ((f === 1 || f === 8) && r.alert && !r.low) ? 1 : f === 2 ? clamp(r.pace * 1.2, 0, 1) : 0; r.flew = f;
        if (f === 1 || f === 7 || f === 8) r.right = true; else if (f === 2) r.right = rightFirst(r); else if (f === 6) r.right = false; // after 3 and 5 it is already known
        r.left = !r.right;
        r.from = r.low = 0; r.soft = 1; if (t > 0.3) r.skid = r.soft = 0;
      }
      if (r.soft && t < 0.7) r.heft = (r.flew === 3 || r.flew === 5) && t < 0.32 ? (r.flew === 3 ? LANCE : LEAP) : (r.flew === 1 || r.flew === 8) && r.alert && t < 0.12 ? BACK : SETTLE; else r.soft = 0;
      r.hurry = r.soft && t < 0.6 ? (r.flew === 3 || r.flew === 5 ? 2 : 1) : 0;
      if ((r.flew === 1 || r.flew === 8) && r.soft && !r.low && t < 0.13) r.shut = r.right ? { L: 1, R: 0 } : { L: 0, R: 1 }; // the fist at her ribs opens as she settles
      if (r.skid) {
        const [list, hold, fade] = LANDED[r.flew], k = r.skid * (1 - EASE.soft(clamp((t - hold) / fade, 0, 1)));
        if (k > 0) mix(a, glide(t, list[r.right ? 0 : 1], tmp), k, a); else r.skid = 0;
      }
      show(a, p, r);
    },
    // Each landing sinks through the hips, then pushes off. bob goes straight to the body so it stays in time with the feet.
    run(t, p, r) {
      const k = r.pace, a = r.phase * TAU, half = (r.phase * 2) % 1, D = clamp(r.duty * 2, 0.05, 0.95), arm = Math.tanh(3 * C(a + 1.9)), load = C(a - r.duty * Math.PI), go = Math.exp(-t * 7), bend = Math.max(k, Math.exp(-t * 3));
      r.bob[0] = (half < D ? -DOWN * S(Math.PI * half / D) : UP * S(Math.PI * (half - D) / (1 - D))) * k;
      r.bob[1] = load * 0.05 * k;
      r.bob[2] = 0;
      r.bob[3] = -C(a) * 0.2 * k;
      r.bob[4] = load * 0.022 * k;
      r.toff[1] = -0.035 - 0.015 * k - 0.07 * go;
      p.root[0] = 0.44 * Math.max(k, go); // one lean from the first step on
      p.torso[0] = 0.3 * Math.max(k, go) + 0.03;
      p.torso[1] = arm * 0.8 * k;
      p.head[0] = -0.38 * k; // eyes on where she is going
      p.torso[2] = -C(a - r.duty * Math.PI + 0.3) * 0.08 * k;
      for (const [i, n] of [[1, 'L'], [-1, 'R']]) {
        const s = i * arm, fwd = Math.max(0, -s), bk = Math.max(0, s);
        p['arm' + n][0] = (s * (s > 0 ? 1.85 * (1 - 0.5 * go) : 1.35) - 0.15) * k;
        p['arm' + n][2] = i * (0.36 - bk * (n === 'L' ? -0.28 : 0.32));
        p['arm' + n][1] = -i * fwd * 0.15 * k;
        p['fore' + n][0] = -0.4 - (1.25 + fwd * 0.2 + (1 - s * s) * 0.6) * bend; // elbows stay bent all the way through
        r.wrist[n][0] = s * 0.25 * k;
      }
      r.step = 1; r.want.L[0] = r.want.R[0] = 0.1;
      r.heft = RUN; r.palm = 0.25; r.from = 2;
    },
    // Two moves share this name: the dash strike and the dodge. The foot that is in front leads both.
    dash(t, p, r) {
      const hit = r === G.rig() && G.P.act; if (!(t > r.dashT)) r.right = hit ? true : footFirst(r); // the leap always ends right foot first
      r.dashT = t; r.heft = hit ? LANCE : LEAP; r.palm = 0.4;
      const a = r.right ? 'L' : 'R', b = r.right ? 'R' : 'L', i = r.right ? 1 : -1;
      if (hit) mix(coil, snap, EASE.soft(clamp((t - 0.17) / 0.06, 0, 1)), now); else mix(shove, skim, EASE.soft(clamp((t - 0.05) / 0.06, 0, 1)), now);
      if (hit) now[1] -= 0.08 * (1 - clamp(t / 0.07, 0, 1));
      skirt(now, t, 0.45); show(r.right ? now : flip(now), p, r); r.from = hit ? 3 : 5;
      if (hit && t > 0.24) { r.slide = 1; return; } // both feet down, still flying forward
      r.step = 0; r.toes = t > 0.15 ? -0.4 : 0.9;
      if (hit) {
        free(p, a, curve(t, [[0, 0.75], [0.09, 0.98], [0.17, 1.2], [0.25, 0.95]]), i * 0.06, 0.04);
        free(p, b, curve(t, [[0, -0.9], [0.07, -1.45], [0.16, -1.4], [0.25, -1.1]]), -i * 0.06, curve(t, [[0, 1.6], [0.07, 2.3], [0.16, 2.25], [0.25, 1.2]]));
      } else {
        free(p, a, curve(t, [[0, 0.75], [0.07, 0.85], [0.13, 1.3], [0.2, 1.25]]), i * 0.08, curve(t, [[0, 0.02], [0.08, 0.02], [0.14, 0.3], [0.2, 0.25]]));
        free(p, b, curve(t, [[0, -0.7], [0.06, -1.5], [0.11, -1.6], [0.18, -1.15], [0.2, -1.05]]), -i * 0.06, curve(t, [[0, 1.2], [0.06, 1.8], [0.11, 1.7], [0.18, 0.4], [0.2, 0.35]]));
      }
    },
    hurt(t, p, r) {
      if (!(t > r.hurtT)) r.right = rightFirst(r);
      r.hurtT = t; const k = EASE.out(clamp(t / 0.05, 0, 1)) * (1 - 0.45 * clamp((t - 0.12) / 0.12, 0, 1));
      now.set(ready); if (r.right) now.set(flip(now)); mix(now, r.right ? flinchR : flinch, k, now); show(now, p, r); r.from = r.right ? 1 : 6;
    },
    bendVortex(t, p, r) {
      // The dust devil and the great storm share a name. The dust devil has only just started its rest.
      if (t < 0.03 || r.gale === undefined) { const e = r === G.rig() ? G.P.cds.suri.e : 0, full = G.practice ? 1 : HEROES.suri.skills.e.cd; r.gale = !(e > full - 0.06); }
      const u = clamp(t / STORM, 0, 1);
      chain(u, r.gale ? storm : raise, STORM, p, r); r.heft = LEAP;
      if (!r.gale) {
        if (u > 0.4 && u < 0.75) r.shut = { L: 1, R: 0 }; // a fist held cocked over her head, opened as it comes down
        if (u > 0.8) r.from = 7;
        if (u < 0.36 || u > 0.79) return;
        r.step = 0; r.toes = u < 0.68 ? 0.9 : -0.2;
        free(p, 'R', curve(u, [[0.36, -0.7], [0.41, -1.6], [0.47, -1.85], [0.6, -1.7], [0.7, -1.25], [0.79, -1]]), -0.1, curve(u, [[0.36, 1.1], [0.41, 2], [0.47, 2.2], [0.6, 2.2], [0.7, 1.9], [0.79, 1.5]]));
        free(p, 'L', curve(u, [[0.36, 0.5], [0.4, 0.4], [0.46, 0], [0.6, 0.25], [0.7, 0.55], [0.79, 0.45]]), 0.12, curve(u, [[0.36, 0.3], [0.385, 0.6], [0.415, 1.7], [0.46, 2.25], [0.6, 2.2], [0.7, 1.1], [0.79, 1.1]]));
        return;
      }
      p.root[1] = wrap(curve(u, gale)); r.snap = true;
      if (u < 0.12 || u > 0.83) return;
      r.step = 0;
      const open = curve(u, [[0.3, 0], [0.46, 1], [0.66, 1], [0.8, 0]]);
      p.legL[0] = lerp(-1.25, -1.0, open); p.shinL[0] = lerp(1.7, 1.55, open); p.legL[2] = 0.1 + 0.1 * open;
      p.legR[0] = curve(u, [[0.12, -0.35], [0.3, -0.35], [0.46, 0.42], [0.66, 0.42], [0.83, -0.8]]); p.shinR[0] = curve(u, [[0.12, 0.9], [0.3, 0.9], [0.46, 0.55], [0.66, 0.55], [0.83, 1.75]]); p.legR[2] = -0.1 - 0.06 * open;
    },
  },
});
// Called as each foot lands.
MOTION.heroes.suri.gait.land = (x, z, pace) => {
    if (pace > 0.55 && G.fx) for (let i = 0; i < 2; i++) G.fx.puff(x + rnd(-0.1, 0.1), 0.1, z + rnd(-0.1, 0.1), i ? '#f4e4c4' : '#ead0a6', { vx: rnd(-0.7, 0.7), vz: rnd(-0.7, 0.7), vy: rnd(0.25, 0.6), s: rnd(0.14, 0.24), l: rnd(0.28, 0.42) });
};
})();
