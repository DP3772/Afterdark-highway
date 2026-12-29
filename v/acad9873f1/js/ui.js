import { S, save, level, needXP, TREE, stats, cfgOf } from './save.js';
import { BIKES, PARTS, PAINTS, GLOWS, partName } from './bikes.js';
import { LIST } from './maps.js';
import { startTilt, level as levelTilt, tilt } from './tilt.js';
import { toggleFull, isFull } from './screen.js';
const $ = i => document.getElementById(i), hex = c => '#' + c.toString(16).padStart(6, '0'), num = n => Math.round(n).toLocaleString('en-US');
let g, tab = 'bikes', view = null, part = 'screen', node = null, toastT, pv = null;
const cur = () => S.bikes[S.cur];
const buy = c => { if (S.coins < c) { ui.toast(`You need ${num(c - S.coins)} more coins`); return false; } S.coins -= c; return true; };
// Stat bars: the bar is the bike now; a green piece is what a part or upgrade adds, a red piece what it takes away.
// Numbers are real-world style: top speed, 0 to 100 km/h, a handling rating, and stopping distance from 100 km/h.
const STATS = [['Top speed', 'top', 420, v => num(v) + ' km/h'], ['Acceleration', 'acc', 21, v => (27.8 / (v * .82)).toFixed(1) + ' s'], ['Handling', 'grip', 13, v => (v / 1.3).toFixed(1)], ['Braking', 'brake', 24, v => Math.round(386 / v) + ' m']];
const bars = (a, b, only) => STATS.filter(x => !only || b[x[1]] > a[x[1]]).map(([n, k, m, f]) => { const lo = Math.min(a[k], b ? b[k] : a[k]), d = b ? b[k] - a[k] : 0, w = x => Math.max(0, Math.min(100, x / m * 100));
  return `<div class="st"><span>${n}</span><i><b style="width:${w(lo)}%"></b>${Math.abs(d) > 1e-6 ? `<em class="${d > 0 ? 'gain' : 'loss'}" style="left:${w(lo)}%;width:${w(Math.abs(d))}%"></em>` : ''}</i><u class="${d > 1e-6 ? 'gain' : d < -1e-6 ? 'loss' : ''}">${f(b ? b[k] : a[k])}</u></div>`; }).join('');
const fxText = fx => { const e = Object.entries(fx || {}).filter(([k]) => k in { top: 1, acc: 1, grip: 1, brake: 1 }); return e.length ? e.map(([k, v]) => k === 'top' ? `${v > 0 ? '+' : '−'}${Math.abs(v)} km/h` : `${v > 0 ? 'More' : 'Less'} ${{ acc: 'acceleration', grip: 'handling', brake: 'braking' }[k]}`).join(', ') : 'Looks only'; };
const endPv = () => { if (pv) { pv = null; g.setBike(); } };
function sheet() {
  const L = level(); $('coins').textContent = num(S.coins); $('lvl').textContent = 'Level ' + L; $('xpb').style.width = Math.min(100, (S.xp - needXP(L)) / (needXP(L + 1) - needXP(L)) * 100) + '%';
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); const p = $('panel'); let h = '';
  if (tab === 'bikes') { const id = view || S.cur, B = BIKES[id], own = S.bikes[id];
    h = `<div class="pick"><button data-step="-1" aria-label="Previous bike">‹</button><div><h2>${B.name}</h2><p>${B.kind}. ${B.blurb}</p></div><button data-step="1" aria-label="Next bike">›</button></div>${bars(stats(id))}` + (own ? '' : `<button class="act" data-buybike="${id}" ${L < B.level ? 'disabled' : ''}>${L < B.level ? `Unlocks at level ${B.level}` : `Buy for ${num(B.price)}`}</button>`); }
  if (tab === 'parts') { const o = cur(), st = stats(), pvSt = pv && PARTS[pv.part] ? stats(S.cur, { [pv.part]: pv.i }) : null;
    h = `<div class="chips">${[...Object.keys(PARTS), 'paint', 'glow'].map(k => `<button data-part="${k}" aria-pressed="${k === part}">${PARTS[k]?.name || (k === 'paint' ? 'Paint' : 'Dash light')}</button>`).join('')}</div>`;
    if (PARTS[part]) { const na = S.cur === 'aether' && part === 'exhaust'; h += na ? '<p class="note">The Aether is electric, so there is no exhaust to swap.</p>' : `${bars(st, pvSt)}<div class="opts">${PARTS[part].opt.map(([, l, c, fx], i) => { const n = partName(part, i, S.cur), say = (S.cur === 'aether' ? PARTS[part].evsay : PARTS[part].say)?.[i], on = (o.parts[part] || 0) === i, own = !c || o.own[part + i], p = pv?.part === part && pv.i === i; return `<button data-opt="${i}" class="${on ? 'on' : ''} ${p ? 'pv' : ''}" ${L < l ? 'disabled' : ''}><b>${n}</b><span>${say && !fx ? say : (say ? say + ' · ' : '') + fxText(fx)}</span><i>${on ? 'Fitted' : L < l ? 'Level ' + l : p ? 'Previewing' : own ? 'Fit' : num(c)}</i></button>`; }).join('')}</div>`;
      h += pvSt ? `<div class="pvrow"><button class="alt" data-seat>Rider's view</button><button class="act" data-buypv>Buy for ${num(PARTS[pv.part].opt[pv.i][2])}</button></div><p class="note">This is a preview. Nothing is fitted or paid until you buy.</p>` : `<div class="pvrow"><button class="alt" data-seat>Rider's view</button></div><p class="note">Tap a part you don't own to preview it on your bike first.</p>`; }
    else { const A = part === 'paint' ? PAINTS : GLOWS; h += `<p class="note">${part === 'paint' ? 'Paint' : 'Dash light'} is free and looks only, so it changes straight away.</p><div class="sw">${A.map(([c, n, l = 1], i) => `<button data-col="${i}" class="${(o[part] || 0) === i ? 'on' : ''}" ${L < l ? 'disabled' : ''}><i style="background:${hex(c ?? BIKES[S.cur].paint)}"></i><span>${L < l ? 'Level ' + l : n}</span></button>`).join('')}</div><div class="pvrow"><button class="alt" data-seat>Rider's view</button></div>`; } }
  if (tab === 'tune') { const o = cur(), X = c => 12.5 + c * 25, Y = r => 16.7 + r * 33.3; const ok = k => (TREE[k].need || []).every(n => o.up[n]);
    h = `<div class="tree"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Object.entries(TREE).flatMap(([k, t]) => (t.need || []).map(n => { const a = TREE[n].at, b = t.at; return `<path d="M${X(a[0])} ${Y(a[1])}C${X(a[0])} ${(Y(a[1]) + Y(b[1])) / 2} ${X(b[0])} ${(Y(a[1]) + Y(b[1])) / 2} ${X(b[0])} ${Y(b[1])}" class="${o.up[n] ? 'lit' : ''}"/>`; })).join('')}</svg>${Object.entries(TREE).map(([k, t]) => `<button data-node="${k}" style="left:${X(t.at[0])}%;top:${Y(t.at[1])}%" class="${o.up[k] ? 'own' : ok(k) ? 'can' : 'no'} ${node === k ? 'sel' : ''}"><b>${S.cur === 'aether' && t.ev || t.n}</b><span>${o.up[k] ? 'Fitted' : num(t.cost)}</span></button>`).join('')}</div>`;
    if (node) { const t = TREE[node], a = stats(), b = { ...a }; for (const k in t.fx) b[k] += t.fx[k]; const miss = (t.need || []).filter(n => !o.up[n]).map(n => S.cur === 'aether' && TREE[n].ev || TREE[n].n); h += `${o.up[node] ? '' : bars(a, b, 1)}<button class="act" data-buynode ${o.up[node] || miss.length ? 'disabled' : ''}>${o.up[node] ? `${t.d}: fitted` : miss.length ? `Needs ${miss.join(' and ')}` : `${t.d}: fit for ${num(t.cost)}`}</button>`; } else h += '<p class="note">Tap an upgrade to see what it changes. Upgrades belong to the bike you have selected.</p>'; }
  if (tab === 'maps') { const lv = [...new Set(LIST.map(m => m.level))].sort((a, b) => a - b);
    h = lv.map(n => `<h3 class="lvh">${L < n ? `Level ${n} <span>unlocks at level ${n}</span>` : `Level ${n}`}</h3><div class="maps">${LIST.filter(m => m.level === n).map(m => { const k = m.id, own = S.maps[k] || (!m.price && L >= m.level); return `<button data-map="${k}" class="${S.map === k ? 'on' : ''}" style="background:linear-gradient(100deg,${m.card?.[0] || '#1b2330'},${m.card?.[1] || '#3b4656'})" ${!own && L < m.level ? 'disabled' : ''}><b>${m.name}</b><span>${m.place}. ${m.line}</span><i>${own ? (S.best[k] ? `Best ${S.best[k].toFixed(1)} km` : S.map === k ? 'Selected' : 'Ride here') : L < m.level ? `Unlocks at level ${m.level}` : `Open for ${num(m.price)}`}</i></button>`; }).join('')}</div>`).join(''); }
  const y = p.scrollTop; p.innerHTML = h; p.classList.toggle('tall', tab === 'tune'); p.scrollTop = y; $('go').disabled = tab === 'bikes' && view && !S.bikes[view];
}
function click(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, o = cur();
  if (d.t) { tab = d.t; if (view) { view = null; g.setBike(); } endPv(); node = null; $('panel').scrollTop = 0; }
  else if (d.step) { const k = Object.keys(BIKES), i = (k.indexOf(view || S.cur) + +d.step + k.length) % k.length; view = k[i]; if (S.bikes[view]) { S.cur = view; view = null; save(); g.setBike(); } else g.preview({ id: view, ...cfgOf(view) }); }
  else if (d.buybike) { if (!buy(BIKES[d.buybike].price)) return; S.bikes[d.buybike] = { up: {}, parts: {}, own: {}, paint: 0, glow: 0 }; S.cur = d.buybike; view = null; save(); g.setBike(); ui.toast(`${BIKES[S.cur].name} is yours`); }
  else if (d.part) { part = d.part; endPv(); }
  else if (d.opt) { const i = +d.opt, c = PARTS[part].opt[i][2];
    if (c && !o.own[part + i]) { if (pv?.part === part && pv.i === i) endPv(); else { pv = { part, i }; g.preview({ id: S.cur, ...cfgOf(S.cur, { [part]: i }) }); } }
    else { pv = null; o.parts[part] = i; save(); g.setBike(); } }
  else if ('buypv' in d) { if (!pv) return; const c = PARTS[pv.part].opt[pv.i][2]; if (!buy(c)) return; o.own[pv.part + pv.i] = 1; o.parts[pv.part] = pv.i; ui.toast(`${partName(pv.part, pv.i, S.cur)} fitted`); pv = null; save(); g.setBike(); seat(false); }
  else if ('seat' in d) { seat(true); return; }
  else if (d.col) { o[part] = +d.col; save(); g.setBike(); }
  else if (d.node) node = d.node;
  else if ('buynode' in d) { if (!buy(TREE[node].cost)) return; o.up[node] = 1; save(); g.setBike(); }
  else if (d.map) { const m = LIST.find(x => x.id === d.map); if (!m || level() < m.level && !S.maps[d.map]) return; if (!S.maps[d.map]) { if (m.price && !buy(m.price)) return; S.maps[d.map] = 1; } if (S.map !== d.map) { S.map = d.map; g.setMap(d.map); } save(); }
  sheet();
}
function seat(on) { g.seat(on); document.body.classList.toggle('seat', on); $('seatbar').hidden = !on; if (on) { const p = pv && PARTS[pv.part]?.opt[pv.i]; $('seatmsg').textContent = p ? `Previewing ${partName(pv.part, pv.i, S.cur)}` : 'From the seat'; $('seatbuy').hidden = !p; if (p) $('seatbuy').textContent = `Buy for ${num(p[2])}`; } else sheet(); }
export const ui = {
  mode(m) { if (m !== 'menu' && document.body.classList.contains('seat')) { g.seat(false); document.body.classList.remove('seat'); $('seatbar').hidden = true; } document.body.dataset.mode = m; $('pausebox').hidden = $('overbox').hidden = $('setbox').hidden = true; if (m === 'menu') { g.setPaused(false); sheet(); } if (m === 'ride') { $('hint').textContent = `${S.tilt === 1 ? 'Tilt' : S.tilt === 2 ? 'Hold a side of the screen' : 'Drag'} to steer. The throttle is automatic. Pass close to cars for coins and boost.`; $('hint').hidden = !!S.xp; setTimeout(() => $('hint').hidden = true, 6000); } },
  refresh: () => { pv = null; sheet(); }, stick(v) { $('knob').style.transform = `translateX(${v * 38}px)`; },
  pause(p) { g.setPaused(p); $('pausebox').hidden = !p; },
  fps(f, pr, det = 2) { const e = $('fps'); e.hidden = false; e.textContent = `${Math.round(f)} fps · ${pr.toFixed(2)}x · detail ${det + 1}/3`; },
  toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms); },
  miss(p, c, close, label) { const e = $('miss'); e.innerHTML = `<b>${label || (close ? 'So close' : 'Near miss')} +${p}</b>${c > 1 ? `<span>${c} in a row</span>` : ''}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; e.hidden = false; },
  tick(G, st) { if (G.mode !== 'ride') return; const a = (G.dist / 1000).toFixed(1); if (this.a !== a) $('km').textContent = this.a = a; const c = num(G.coins + G.dist / 1000 * 95); if (this.c !== c) $('run').textContent = this.c = c; $('nb').style.transform = `scaleX(${G.nitro})`; $('b-boost').classList.toggle('empty', !!G.blk); $('stick').hidden = S.tilt === 2 || !!S.tilt && tilt.state === 'on'; $('life').hidden = !G.life; const w = G.wh > .12, wl = $('whl'); wl.hidden = !w; if (w) { wl.textContent = `Wheelie ${Math.round(G.whDist)} m`; wl.classList.toggle('hot', G.wh > .56); } $('b-wheel').style.setProperty('--w', Math.min(1, G.wh / .74)); },
  over(r) { $('overbox').hidden = false; document.body.dataset.mode = 'over'; $('over').innerHTML = `<h2>${r.rec ? 'New best' : 'Down you go'}: ${r.km.toFixed(1)} km</h2><dl><dt>Distance</dt><dd>${num(r.base)}</dd><dt>${r.miss} near misses</dt><dd>${num(r.bonus)}</dd><dt>Top speed</dt><dd>${num(r.top)} km/h</dd></dl><p class="got">+${num(r.got)} coins</p><p>${r.up ? `You reached level ${r.up}. Check the garage for new parts.` : `+${num(r.xp)} experience`}</p>`; },
};
export function initUI(game) {
  g = game; $('sheet').addEventListener('click', click); $('go').onclick = () => { if (view) { view = null; g.setBike(); } endPv(); g.begin(); };
  $('seatback').onclick = () => seat(false); $('seatbuy').onclick = () => { click({ target: { closest: () => ({ dataset: { buypv: '' } }) } }); }; $('again').onclick = () => g.begin(); $('garage').onclick = $('quit').onclick = () => { g.setPaused(false); g.menu(); };
  $('b-pause').onclick = () => { g.setPaused(true); $('endrun').hidden = false; $('setdone').textContent = 'Keep riding'; $('setbox').hidden = false; $('tiltmsg').textContent = ''; draw(); }; $('resume').onclick = () => ui.pause(false);   const draw = () => { document.querySelectorAll('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(S[k] ?? 0) === v && !(k === 'gfx' && document.documentElement.classList.contains('desk') && !S.gfxSet)); }); $('tiltset').hidden = S.tilt !== 1; };
  const say = t => $('tiltmsg').textContent = t || '';
  $('b-set').onclick = $('p-set').onclick = () => { $('endrun').hidden = true; $('setdone').textContent = 'Done'; $('setbox').hidden = false; say(''); draw(); };
  $('setdone').onclick = () => { $('setbox').hidden = true; if (g.G.mode === 'ride' && $('pausebox').hidden) g.setPaused(false); };
  $('endrun').onclick = () => { $('setbox').hidden = $('pausebox').hidden = true; g.setPaused(false); g.menu(); };
  $('setbox').addEventListener('click', async e => { const b = e.target.closest('[data-set]'); if (!b) return; const [k, v] = b.dataset.set.split(':'); S[k] = +v; if (k === 'gfx') S.gfxSet = 1; save(); draw(); if (k === 'side') dispatchEvent(new Event('resize')); if (k === 'fps' && !+v) $('fps').hidden = true; if (k === 'gfx') { dispatchEvent(new Event('gfx')); say(['Sharpest picture. If the game stutters, try Balanced.', 'A bit softer, smoother on older phones.', 'Softest picture, uses the least battery.'][+v]); }
    if (k === 'tilt') { if (+v === 1) { say('Checking for motion…'); const ok = await startTilt(); if (ok) { levelTilt(); say('Tilt is on. Hold the phone how you like and tap Set level.'); } else { S.tilt = 0; save(); draw(); say('Tilt is blocked. Close the game completely, open it again, pick Tilt and tap Allow when your phone asks.'); } } else say(+v === 2 ? 'Hold the left or right side of the screen to lean that way.' : ''); } });
  $('levelb').onclick = () => { levelTilt(); say('Level set.'); };
  // test panel: opened from Settings with the tester code; changes save like normal progress
  const ac = $('admcode'), am = t => $('admmsg').textContent = t || ui.alt?.adm('coins', 0) || `Now level ${level()} with ${num(S.coins)} coins.`;
  for (const n of ['keydown', 'keyup']) ac.addEventListener(n, e => { e.stopPropagation(); if (n === 'keydown' && e.key === 'Enter') $('admgo').click(); });
  $('admgo').onclick = () => { const ok = ac.value.trim() === '1105'; ac.value = ''; ac.blur(); if (ok) { $('admin').hidden = false; $('admrow').hidden = true; am(); } else say('That code is not right.'); };
  $('admin').addEventListener('click', e => { const b = e.target.closest('[data-adm]'); if (!b) return; const [k, v] = b.dataset.adm.split(':'); if (ui.alt) return am(ui.alt.adm(k, +v)); if (k === 'lvl') S.xp = Math.max(S.xp, needXP(level() + +v)); else S.coins += +v; save(); sheet(); am(); });
  const fsLabel = () => document.querySelectorAll('.b-full').forEach(b => b.setAttribute('aria-label', isFull() ? 'Leave full screen' : 'Full screen'));
  document.querySelectorAll('.b-full').forEach(b => b.onclick = async () => { const r = await toggleFull(); fsLabel(); if (r === 'clean') ui.toast('Full screen is not allowed here, so the extra buttons and numbers are hidden instead. Tap again to bring them back.', 4200); else if (r === 'off') ui.toast('Everything is back', 1400); dispatchEvent(new Event('resize')); });
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { fsLabel(); dispatchEvent(new Event('resize')); });
}
