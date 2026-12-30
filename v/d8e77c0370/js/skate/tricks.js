// Every trick: which way to flick, what the board does, what it pays. Directions: 0 right, then a turn to the left in eighths (2 is up, 4 left, 6 down).
const P = Math.PI;
export const FLIPS = [{ n: 'Pop shuvit', p: 180, by: P }, { n: 'Kickflip', p: 200, fl: 2 * P }, { n: 'Ollie', p: 100 }, { n: 'Heelflip', p: 200, fl: -2 * P }, { n: 'Front shuvit', p: 190, by: -P }, { n: 'Laser flip', p: 520, fl: -2 * P, by: -2 * P }, { n: '360 shuvit', p: 320, by: 2 * P }, { n: '360 flip', p: 460, fl: 2 * P, by: 2 * P }];
/** with a long, full crouch, once bought */
export const SPECIAL = { 1: { id: 'dkick', n: 'Double kickflip', p: 620, fl: 4 * P, cost: 700 }, 3: { id: 'dheel', n: 'Double heelflip', p: 640, fl: -4 * P, cost: 700 }, 6: { id: 'imp', n: 'Impossible', p: 700, wrap: 2 * P, cost: 900 }, 7: { id: 'f540', n: '540 flip', p: 900, fl: 2 * P, by: 3 * P, cost: 1200 } };
export const GRINDS = { L: ['Tailslide', '50-50', '50-50', '5-0', '5-0', '5-0', 'Boardslide', 'Tailslide'], R: ['Nosegrind', 'Crooked grind', 'Nosegrind', 'Crooked grind', 'Noseslide', 'Noseslide', 'Boardslide', 'Crooked grind'] };
export const GP = { '50-50': 150, '5-0': 220, Nosegrind: 260, 'Crooked grind': 300, Boardslide: 240, Tailslide: 300, Noseslide: 280 };
export const spinName = (half, back) => `${back ? 'Back' : 'Front'}side ${half * 180}`;
