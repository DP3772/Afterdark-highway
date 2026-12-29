// The four bikes: numbers, parts, paint, and live instruments. The 3D models are in bikemodel.js.
export const BIKES = {
  sparrow: { name: 'Sparrow 400', kind: 'Street naked', level: 1, price: 0, top: 185, acc: 7.6, grip: 6.6, brake: 9.5, eye: [1.47, .35, -.17], dash: 'dial', gears: 6, paint: 0xd8432a, blurb: 'Light, upright and forgiving.' },
  lowtide: { name: 'Lowtide 750', kind: 'Café racer', level: 3, price: 2400, top: 215, acc: 8.8, grip: 6.9, brake: 10.5, eye: [1.42, .34, -.17], dash: 'twin', gears: 5, paint: 0x1f4a3a, blurb: 'Steel tank, twin clocks, long legs.' },
  kuro: { name: 'Kuro RS', kind: 'Superbike', level: 6, price: 7800, top: 292, acc: 12, grip: 8.4, brake: 13.5, eye: [1.3, .26, -.14], dash: 'tft', gears: 6, paint: 0x1d3fae, blurb: 'Full fairing, clip-ons, no manners.' },
  aether: { name: 'Aether E1', kind: 'Electric hyperbike', level: 10, price: 19500, top: 345, acc: 15.5, grip: 8.9, brake: 15, eye: [1.28, .28, -.13], dash: 'holo', gears: 1, paint: 0x24272d, blurb: 'Silent until the air is not.' },
};
export const PARTS = {
  // whole engine swaps; the Aether takes electric motors with the same trade-offs (ev names). n: cylinders shown on the bike, 0 = the bike's own
  engine: { name: 'Engine', opt: [['Stock', 1, 0], ['Thumper single', 2, 900, { acc: .9, top: -8, grip: .15 }], ['Long-stroke twin', 4, 2000, { acc: .6, top: 5 }], ['Inline triple', 6, 3800, { top: 12, acc: .5, grip: -.1 }], ['Screaming four', 9, 6500, { top: 22, acc: .3, grip: -.25, brake: -.4 }]],
    ev: ['Stock motor', 'Torque motor', 'Cooled motor', 'Twin motors', 'Triple motors'], n: [0, 1, 2, 3, 4], motors: [1, 1, 1, 2, 3],
    say: ['As it left the factory', 'Light and punchy, runs out up top', 'More pull everywhere', 'Fast and smooth, a little heavier', 'Fastest, heavy in bends and braking'],
    evsay: ['As it left the factory', 'Hard launches, runs out up top', 'Holds power for longer', 'Fast and smooth, a little heavier', 'Fastest, heavy in bends and braking'] },
  screen: { name: 'Windscreen', opt: [['Stock', 1, 0], ['Fly screen', 2, 350, { top: 2 }], ['Tall clear', 4, 900, { top: 5, grip: -.05 }], ['Smoked race', 7, 2200, { top: 9 }]] },
  bars: { name: 'Handlebars', opt: [['Stock', 1, 0], ['Wide street', 2, 400, { grip: .25 }], ['Low clip-ons', 5, 1200, { top: 4, grip: .15 }], ['Carbon', 8, 2800, { grip: .5 }]] },
  mirrors: { name: 'Mirrors', opt: [['Stock', 1, 0], ['Round', 2, 250, null], ['Bar-end', 3, 500, { top: 1 }], ['Blade', 6, 1400, { top: 3 }]] },
  exhaust: { name: 'Exhaust', opt: [['Stock', 1, 0], ['Slip-on', 3, 700, { acc: .3 }], ['High twin', 6, 2000, { acc: .6, top: 3 }]] },
  wheels: { name: 'Wheels', opt: [['Stock', 1, 0], ['Ten-spoke', 3, 650, { grip: .2, acc: .2 }], ['Aero disc', 7, 2400, { top: 7, grip: -.15 }]] },
};
export const PAINTS = [[null, 'Factory'], [0xd8432a, 'Vermilion', 1], [0xf0b51e, 'Marigold', 2], [0xeeeeea, 'Bone', 2], [0x0f6d72, 'Deep teal', 3], [0x0d0e10, 'Ink', 4], [0xc9276b, 'Bougainvillea', 5], [0x5fb3e6, 'Sky', 6], [0x6b7f2a, 'Agave', 7]];
export const GLOWS = [[0x24d0f5, 'Ice'], [0xff9a2e, 'Amber', 2], [0xff3355, 'Red', 3], [0x4dffa1, 'Mint', 4], [0xffffff, 'White', 5], [0xff4fc3, 'Pink', 6]];

// ---------- instruments ----------
// Drawn on a canvas twice a frame-and-a-bit; all layouts are written for a 512-wide canvas and scaled to the real size.
const F = (s, w = 600) => `${w} ${s}px "Saira Semi Condensed","Arial Narrow",Arial,sans-serif`;
const arc = (x, cx, cy, r, a, b, w, c) => { x.beginPath(); x.arc(cx, cy, r, a, b); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
const clamp01 = v => Math.max(0, Math.min(1, v));
const NEEDLE = new WeakMap(); // smoothed needle positions per canvas, so needles sweep instead of jumping
function ease(cv, key, v, k = .35) { let o = NEEDLE.get(cv); if (!o) NEEDLE.set(cv, o = {}); o[key] = o[key] === undefined ? v : o[key] + (v - o[key]) * k; return o[key]; }
function bezel(x, cx, cy, R, w = .085) { // polished ring with a bright upper edge
  const g = x.createLinearGradient(cx - R, cy - R, cx + R * .6, cy + R); g.addColorStop(0, '#f4f6f8'); g.addColorStop(.35, '#7d838a'); g.addColorStop(.55, '#d9dde1'); g.addColorStop(1, '#2a2d31');
  x.beginPath(); x.arc(cx, cy, R, 0, 7); x.arc(cx, cy, R * (1 - w), 0, 7, true); x.fillStyle = g; x.fill();
  arc(x, cx, cy, R * (1 - w) - 1, 0, 7, 2, 'rgba(0,0,0,.7)');
}
function glass(x, cx, cy, R) { // curved glass: soft glare band and a rim highlight
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
  const g = x.createLinearGradient(cx - R, cy - R, cx + R * .2, cy + R * .3); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.35, 'rgba(255,255,255,.05)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2);
  x.beginPath(); x.ellipse(cx - R * .25, cy - R * .55, R * .55, R * .16, -.5, 0, 7); x.fillStyle = 'rgba(255,255,255,.07)'; x.fill(); x.restore();
}
function lamp(x, X, Y, r, on, col, sym) { // warning lamp with a glyph
  x.save(); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#07090b'; x.fill();
  if (on) { x.shadowColor = col; x.shadowBlur = r * 1.3; }
  x.fillStyle = on ? col : '#1b2026'; x.strokeStyle = on ? col : '#1b2026'; x.lineWidth = r * .18; x.font = F(r * 1.15, 700); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (sym === '<' || sym === '>') { const d = sym === '<' ? -1 : 1; x.beginPath(); x.moveTo(X + d * r * .55, Y); x.lineTo(X - d * r * .15, Y - r * .5); x.lineTo(X - d * r * .15, Y + r * .5); x.closePath(); x.fill(); }
  else if (sym === 'beam') { x.beginPath(); x.ellipse(X - r * .15, Y, r * .3, r * .42, 0, 0, 7); x.fill(); for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(X + r * .25, Y + i * r * .3); x.lineTo(X + r * .65, Y + i * r * .3); x.stroke(); } }
  else x.fillText(sym, X, Y + r * .05);
  x.restore();
}
function face(x, cx, cy, R, top, bot) { const g = x.createRadialGradient(cx, cy - R * .2, R * .1, cx, cy, R); g.addColorStop(0, top); g.addColorStop(1, bot); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = g; x.fill(); }
/** Analogue gauge: printed scale, red zone, backlit numerals, tapered needle with a shadow. */
function dial(x, cx, cy, R, v, max, step, o) {
  const A0 = o.a0 ?? 2.36, A1 = o.a1 ?? 7.07, at = t => A0 + (A1 - A0) * t;
  face(x, cx, cy, R, o.face, o.face2 ?? o.face);
  if (o.red) arc(x, cx, cy, R * .87, at(o.red), A1, R * .06, '#c8261a');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.glow) { x.shadowColor = o.glow; x.shadowBlur = R * .05; }
  for (let i = 0; i <= max + 1e-6; i += step / 5) { const a = at(i / max), big = Math.abs(i / step - Math.round(i / step)) < .01, mid = !big && Math.abs(i / step * 2 - Math.round(i / step * 2)) < .01, c = Math.cos(a), s = Math.sin(a), red = o.red && i / max >= o.red;
    x.strokeStyle = red ? '#ff5a3c' : o.ink; x.lineWidth = big ? R * .026 : R * (mid ? .016 : .009); x.beginPath(); x.moveTo(cx + c * R * .93, cy + s * R * .93); x.lineTo(cx + c * R * (big ? .79 : mid ? .84 : .87), cy + s * R * (big ? .79 : mid ? .84 : .87)); x.stroke();
    if (big) { x.fillStyle = red ? '#ff5a3c' : o.ink; x.font = F(R * .145, 700); x.fillText(Math.round(i / (o.div || 1)), cx + c * R * .64, cy + s * R * .64); } }
  x.shadowBlur = 0;
  if (o.label) { x.fillStyle = o.sub ?? o.ink; x.font = F(R * .075, 600); x.fillText(o.label, cx, cy - R * .32); }
  const a = at(clamp01(v / max)), c = Math.cos(a), s = Math.sin(a), n = (dx, dy, col) => { x.beginPath(); x.moveTo(cx + dx - c * R * .2 + s * R * .03, cy + dy - s * R * .2 - c * R * .03); x.lineTo(cx + dx + c * R * .86, cy + dy + s * R * .86); x.lineTo(cx + dx - c * R * .2 - s * R * .03, cy + dy - s * R * .2 + c * R * .03); x.closePath(); x.fillStyle = col; x.fill(); };
  n(R * .02, R * .03, 'rgba(0,0,0,.45)'); x.save(); if (o.glowNeedle) { x.shadowColor = o.needle; x.shadowBlur = R * .06; } n(0, 0, o.needle); x.restore();
  const h = x.createRadialGradient(cx - R * .03, cy - R * .03, 0, cx, cy, R * .11); h.addColorStop(0, '#5b5f66'); h.addColorStop(1, o.hub); x.beginPath(); x.arc(cx, cy, R * .1, 0, 7); x.fillStyle = h; x.fill();
}
function lcd(x, X, Y, w, h, r = 10) { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#0c1518'); g.addColorStop(1, '#060a0c'); x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(160,190,200,.18)'; x.lineWidth = 2; x.stroke(); }

/** The name of a part option as this bike shows it (the Aether's engines are motors). */
export const partName = (k, i, id) => (id === 'aether' && PARTS[k].ev ? PARTS[k].ev : PARTS[k].opt.map(o => o[0]))[i] ?? 'Stock';
export function drawDash(b, s) { // s: {kmh, rpm 0..1, gear, nitro 0..1, km, clock, lean, brake, boost, steer, night, t}
  const { cv, tex, kind } = b.dash, x = cv.getContext('2d'), k = cv.width / 512, W = 512, H = cv.height / k, G = b.glow, sp = Math.round(s.kmh), t = s.t ?? performance.now() / 1000;
  const kmh = ease(cv, 'v', s.kmh), rpm = ease(cv, 'r', s.rpm, .45), blink = Math.sin(t * 9) > 0, shift = s.rpm > .9 && Math.sin(t * 28) > 0, lean = Math.round(Math.abs(s.lean ?? 0) * 57.3), back = s.night ? 1 : .55;
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
  if (kind === 'dial') { // naked: one round pod, analogue speedo over a small LCD, lamps round the rim
    bezel(x, 256, 256, 254, .06);
    dial(x, 256, 256, 238, kmh, 240, 40, { face: '#14171b', face2: '#050607', ink: '#f3f1ea', sub: '#9aa3ab', needle: '#ff4a22', hub: '#121315', red: .0, glow: s.night ? 'rgba(255,240,220,.9)' : null, glowNeedle: s.night, label: 'km/h' });
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9aa3ab'; x.font = F(17, 600); x.fillText(s.clock, 256, 214);
    lcd(x, 178, 326, 156, 96); x.textAlign = 'center';
    x.fillStyle = G; x.shadowColor = G; x.shadowBlur = 8 * back; x.font = F(58, 700); x.fillText(s.gear, 210, 376); x.shadowBlur = 0;
    for (let i = 0; i < 12; i++) { const on = i / 12 < rpm; x.fillStyle = on ? (i > 9 ? '#ff3b30' : G) : 'rgba(120,160,170,.13)'; x.fillRect(238 + i * 7.6, 404 - i * 2.2, 5, 10 + i * 2.2); }
    x.fillStyle = '#b8d6dc'; x.font = F(19, 600); x.textAlign = 'left'; x.fillText(s.km.toFixed(1).padStart(6, '0'), 240, 346);
    lamp(x, 132, 430, 15, s.steer < -.35 && blink, '#35e06a', '<'); lamp(x, 380, 430, 15, s.steer > .35 && blink, '#35e06a', '>'); lamp(x, 176, 466, 13, s.night, '#3c8cff', 'beam'); lamp(x, 222, 480, 13, s.brake, '#ffb020', '(!)'); lamp(x, 290, 480, 13, s.boost > .05, '#29d3ff', 'N₂'); lamp(x, 336, 466, 13, sp < 2, '#35e06a', 'N');
    glass(x, 256, 256, 240);
  } else if (kind === 'twin') { // cafe: cream clocks in chrome cups, a lamp strip between
    const o = { face: '#f4ecd6', face2: '#d9cdae', ink: '#1d1a16', sub: '#5a5245', needle: '#c3271a', hub: '#1d1a16', glow: s.night ? 'rgba(255,200,120,.6)' : null };
    for (const cx of [117, 395]) bezel(x, cx, 128, 124, .08);
    dial(x, 117, 128, 113, kmh, 240, 40, { ...o, label: 'km/h' }); dial(x, 395, 128, 113, rpm * 10, 10, 2, { ...o, red: .82, label: 'rpm ×1000' });
    x.fillStyle = '#16130f'; x.fillRect(84, 166, 66, 24); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(19, 700); const od = s.km.toFixed(1).padStart(6, '0'); for (let i = 0; i < 6; i++) { x.fillStyle = i === 5 ? '#c3271a' : '#16130f'; x.fillRect(86 + i * 10.6, 168, 9.6, 20); x.fillStyle = i === 5 ? '#fff' : '#efe5cd'; x.fillText(od.replace('.', '')[i] ?? '0', 91 + i * 10.6, 179); }
    x.beginPath(); x.arc(395, 186, 18, 0, 7); x.fillStyle = '#16130f'; x.fill(); x.fillStyle = G; x.font = F(26, 700); x.fillText(s.gear, 395, 188);
    lamp(x, 256, 40, 13, s.steer < -.35 && blink || s.steer > .35 && blink, '#35e06a', s.steer < 0 ? '<' : '>'); lamp(x, 256, 82, 12, s.night, '#3c8cff', 'beam'); lamp(x, 256, 122, 12, sp < 2, '#35e06a', 'N'); lamp(x, 256, 162, 12, s.brake, '#ff3020', '!'); lamp(x, 256, 202, 12, s.rpm > .9, '#ffb020', '▲');
    for (const cx of [117, 395]) glass(x, cx, 128, 113);
  } else if (kind === 'tft') { // superbike: colour screen with a swept rev bar, shift lights, lean angle
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1016'); g.addColorStop(1, '#030507'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { const on = rpm > .78 + i * .025; x.save(); if (on) { x.shadowColor = i < 5 ? '#ffd02b' : '#ff2b2b'; x.shadowBlur = 10; } x.fillStyle = on ? (shift ? '#ffffff' : i < 5 ? '#ffd02b' : '#ff2b2b') : '#151b22'; x.beginPath(); x.arc(150 + i * 30, 12, 7, 0, 7); x.fill(); x.restore(); }
    x.save(); x.beginPath(); x.moveTo(14, 96); x.quadraticCurveTo(70, 26, 250, 26); x.lineTo(498, 26); x.lineTo(498, 58); x.lineTo(250, 58); x.quadraticCurveTo(96, 58, 46, 96); x.closePath(); x.clip();
    x.fillStyle = '#141b24'; x.fillRect(0, 0, W, 100); const bw = 14 + rpm * 484, rg = x.createLinearGradient(14, 0, 498, 0); rg.addColorStop(0, G); rg.addColorStop(.65, G); rg.addColorStop(.78, '#ffd02b'); rg.addColorStop(.88, '#ff2b2b'); x.fillStyle = rg; x.fillRect(0, 0, bw, 100);
    x.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 64; i++) x.fillRect(14 + i * 7.6, 0, 1.6, 100); x.restore();
    x.fillStyle = '#7f8c99'; x.font = F(14, 600); x.textAlign = 'center'; for (let i = 2; i <= 14; i += 2) x.fillText(i, 14 + i / 14 * 484 - 6, 74);
    x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = F(112, 700); x.fillText(sp, 330, 200); x.font = F(20, 600); x.fillStyle = '#8d98a6'; x.fillText('km/h', 328, 226);
    x.textAlign = 'center'; x.fillStyle = shift ? '#ff2b2b' : '#18212c'; x.beginPath(); x.roundRect(350, 92, 82, 112, 12); x.fill(); x.fillStyle = '#fff'; x.font = F(92, 700); x.fillText(s.gear, 391, 186);
    // lean angle meter
    x.save(); x.translate(470, 160); arc(x, 0, 0, 30, Math.PI * 1.05, Math.PI * 1.95, 5, '#1a222c'); const la = -Math.PI / 2 + (s.lean ?? 0) * 1.2; x.strokeStyle = lean > 40 ? '#ff5a3c' : G; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 30, Math.min(-Math.PI / 2, la), Math.max(-Math.PI / 2, la)); x.stroke(); x.fillStyle = '#fff'; x.font = F(20, 700); x.fillText(lean + '°', 0, 8); x.fillStyle = '#7f8c99'; x.font = F(11, 600); x.fillText('LEAN', 0, 26); x.restore();
    x.textAlign = 'left'; x.font = F(15, 700); [['SPORT', '#ff6a2b'], ['TC 3', s.boost > .05 && blink ? '#ffb020' : '#5d6a77'], ['ABS', s.brake ? '#ffb020' : '#5d6a77'], ['QS', G]].forEach(([l, c], i) => { x.fillStyle = c; x.fillText(l, 22 + i * 62, 246); });
    x.fillStyle = '#141b24'; x.fillRect(22, 108, 12, 96); x.fillStyle = '#4db2ff'; x.fillRect(22, 204 - 96 * s.nitro, 12, 96 * s.nitro); x.fillStyle = '#8d98a6'; x.font = F(14, 600); x.fillText('N₂O', 40, 118); x.fillText(s.km.toFixed(1) + ' km', 40, 200); x.fillText(s.clock, 270, 246);
    const gl = x.createLinearGradient(0, 0, W * .6, H); gl.addColorStop(0, 'rgba(255,255,255,.08)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  } else { // electric: wide glass strip
    x.fillStyle = '#07060c'; x.fillRect(0, 0, W, H); x.strokeStyle = G; x.lineWidth = 4; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, 26); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.globalAlpha = .9; for (let i = 0; i < 48; i++) { const a = -2.6 + i / 48 * 5.2, on = i / 48 < s.nitro; arcTick(x, 128, 128, 74, 92, a - 1.57, on ? G : '#1d2530'); } x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = F(48, 700); x.fillText(Math.round(s.nitro * 100), 128, 122); x.font = F(18); x.fillStyle = '#9fb0c0'; x.fillText('boost', 128, 156);
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = F(40, 700); x.fillText('AETHER', 262, 70); x.fillStyle = '#9fb0c0'; x.font = F(22); x.fillText(s.km.toFixed(1) + ' km', 262, 110); x.fillText(s.clock, 390, 110); x.fillText(lean + '° lean', 262, 146); x.fillText(Math.round(rpm * 180) + ' kW', 390, 146); for (let i = 0; i < 24; i++) { x.fillStyle = i / 24 < rpm ? G : '#1d2530'; x.fillRect(262 + i * 9, 172, 6, 34); }
    const gl = x.createLinearGradient(0, 0, W * .6, H); gl.addColorStop(0, 'rgba(255,255,255,.07)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  }
  x.setTransform(1, 0, 0, 1, 0, 0); tex.needsUpdate = true;
  if (b.holo) { // projected display: speed inside sweeping arcs
    const h = b.holo.cv.getContext('2d'), kk = rpm; h.clearRect(0, 0, 1024, 512); h.textAlign = 'center'; h.textBaseline = 'middle'; h.shadowColor = G; h.shadowBlur = 6;
    h.save(); h.translate(512, 236); h.scale(1, .5); for (let i = 0; i < 46; i++) for (const f of [1, -1]) { const a = 1.5708 - f * (.42 + i * .027), on = i / 46 < kk; h.strokeStyle = on ? (i > 37 ? '#ff4060' : G) : 'rgba(120,170,190,.22)'; h.lineWidth = 6; h.beginPath(); h.moveTo(Math.cos(a) * 372, Math.sin(a) * 372); h.lineTo(Math.cos(a) * (408 + i * .7), Math.sin(a) * (408 + i * .7)); h.stroke(); }
    arc(h, 0, 0, 430, .5, 1.35, 4, G); arc(h, 0, 0, 430, 1.79, 2.64, 4, G); arc(h, 0, 0, 330, 3.6, 4.4, 4, G); arc(h, 0, 0, 330, 5.02, 5.82, 4, G); h.restore();
    h.fillStyle = '#fff'; h.font = F(190, 600); h.fillText(sp, 512, 236); h.font = F(44); h.fillStyle = G; h.fillText('km/h', 512, 350); h.fillText(s.kmh > 2 ? 'D' : 'P', 512, 108); b.holo.tex.needsUpdate = true;
  }
}
function arcTick(x, cx, cy, a, b, t, c) { x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + Math.cos(t) * a, cy + Math.sin(t) * a); x.lineTo(cx + Math.cos(t) * b, cy + Math.sin(t) * b); x.stroke(); }
