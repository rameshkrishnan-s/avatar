'use strict';

// Townsfolk, and anyone without a style of their own.
MOTION.hero('folk', {
  rest: MOTION.pose({ hip: [0.02, -0.07, 0], root: [0, 0, 0.02], torso: [0.02, 0, -0.03], hL: [0.36, 0, 0.09], hR: [0.36, 0, 0.09], L: [0.13, 0, 0, 0, 0.25], R: [0.15, 0.05, 0, 0, 0.3] }),
  gait: { len: 2.3, up: 0.04, lean: 0.15, twist: 0.25, swing: 0.7, fore: -0.9, out: 0.2, kick: 0.2 },
});
