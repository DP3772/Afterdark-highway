// Every trick: which way to flick, how the body turns, what it pays. Directions: 0 right, then to the left in eighths (2 is up, 4 left, 6 down), as in the skateboarding game.
/** ax: the line the body turns about, seen from the skier (left, up, forwards). Turning about +left tips forwards, about +up turns left. deg: how far it already turns you round */
const F = (n, p, ax, o = {}) => ({ n, p, ax, t: 1, deg: 0, ...o });
export const FLIPS = [F('Cork', 420, [-.50, -.80, .33], { deg: 360 }), F('Misty', 460, [.80, -.60, .05], { deg: 360 }), F('Front flip', 340, [1, 0, 0]), F('Misty', 460, [.80, .60, -.05], { deg: 360 }), F('Cork', 420, [-.50, .80, -.33], { deg: 360 }), F('Rodeo', 440, [-.84, .54, 0], { deg: 360 }), F('Backflip', 300, [-1, 0, 0]), F('Rodeo', 440, [-.84, -.54, 0], { deg: 360 })];
for (const f of FLIPS) { const l = Math.hypot(...f.ax); f.ax = f.ax.map(x => x / l); }
/** learnt in the skill tree: hold the crouch until the circle turns gold */
export const SPECIAL = { 2: { id: 'dfront', n: 'Double front flip', p: 900, of: 2 }, 6: { id: 'dback', n: 'Double backflip', p: 840, of: 6 }, 0: { id: 'dcork', n: 'Double cork', p: 1100, of: 0, deg: 720 }, 4: { id: 'dcork', n: 'Double cork', p: 1100, of: 4, deg: 720 } };
/** grabs: hand (L, R), which ski it takes, where along the ski (m from the boot), which side of it, skis crossed or not */
export const GRABS = { safety: { n: 'Safety', p: 110, h: 'R', k: 1, z: .04, o: 1 }, mute: { n: 'Mute', p: 150, h: 'R', k: 0, z: .22, o: 1, x: 1 }, japan: { n: 'Japan', p: 190, h: 'R', k: 0, z: -.16, o: 1, x: 1, tuck: 1 }, tail: { n: 'Tail grab', p: 210, h: 'R', k: 1, z: -.62, o: 1, tuck: 1 }, nose: { n: 'Nose grab', p: 200, h: 'R', k: 1, z: .55, o: 1, pike: 1 }, blunt: { n: 'Blunt', p: 230, h: 'L', k: 0, z: -.55, o: 1, tuck: 1 }, truck: { n: 'Truck driver', p: 260, h: '2', k: 2, z: .42, o: 0, pike: 1 } };
export const GRAB_AT = ['safety', 'truck', 'nose', 'truck', 'mute', 'japan', 'tail', 'blunt'];
/** on a rail or a box, by the way you point while you come down on it */
export const SLIDES = ['Slide', 'Nose slide', 'Nose press', 'Nose slide', 'Slide', 'Tail slide', 'Tail press', 'Tail slide'];
export const SP = { '50-50': 120, Slide: 180, 'Nose press': 240, 'Tail press': 230, 'Nose slide': 260, 'Tail slide': 260 };
/** what skis, skills and gear change; gear.js works these out */
export const BASE = { drag: .0078, mu: .045, grip: 1, pop: 3.5, spin: 1, hard: 14.5, bal: 1, tuck: .34, scrub: 1, start: 5, rise: 2.3, flow: 1, eye: .45, saves: 0, own: {} };
/** metres down the run where the village begins */
export const END = 2508;
