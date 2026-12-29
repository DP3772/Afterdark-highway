// Save code: carries progress from one copy of the game to another by copy and paste.
// Adds its buttons to the Settings box. Put data-save="copy" on <html> to offer copying only.
import { S, save, level, TREE } from './save.js';
import { BIKES, PARTS, PAINTS, GLOWS } from './bikes.js';

const TAG = 'AH1', KEYS = /^[a-z][\w-]{0,39}$/i, H = document.documentElement;
const num = n => Math.round(n).toLocaleString('en-US');
/** Six letters that change when any part of the text does, so a half-copied code is caught. */
function check(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36).padStart(7, '0').slice(-6); }

/** Only plain numbers, short plain names and nested lists of them get through, whatever the code holds. */
function plain(v, deep = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.min(1e13, Math.max(-1e13, v)) : undefined;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string') return KEYS.test(v) ? v : undefined;
  if (!v || typeof v !== 'object' || Array.isArray(v) || deep > 4) return undefined;
  const o = {}; for (const k of Object.keys(v).slice(0, 200)) { if (!KEYS.test(k)) continue; const c = plain(v[k], deep + 1); if (c !== undefined) o[k] = c; } return o;
}
const obj = v => v && typeof v === 'object' ? v : {}, whole = (v, max) => Number.isInteger(v) && v >= 0 && v < max ? v : 0;
const numbers = v => Object.fromEntries(Object.entries(obj(v)).filter(([, n]) => typeof n === 'number' && n >= 0));
/** A save the game can load safely, or null. */
export function tidy(raw) {
  const j = plain(raw); if (!j || typeof j.bikes !== 'object') return null;
  for (const k of ['coins', 'xp', 't']) j[k] = Math.min(k === 't' ? 1e13 : 1e9, Math.max(0, typeof j[k] === 'number' ? j[k] : 0));
  for (const k of ['tilt', 'sens', 'sound', 'side', 'gfx']) if (k in j && !(Number.isInteger(j[k]) && j[k] >= 0 && j[k] <= 2)) delete j[k];
  j.best = numbers(j.best); j.maps = { ...numbers(j.maps), tokyo: 1 }; if (typeof j.map !== 'string') j.map = 'tokyo';
  const bikes = {};
  for (const id in j.bikes) {
    const b = obj(j.bikes[id]), n = { up: {}, parts: {}, own: numbers(b.own), paint: whole(b.paint, PAINTS.length), glow: whole(b.glow, GLOWS.length) };
    for (const k in obj(b.up)) if (b.up[k] && Object.hasOwn(TREE, k)) n.up[k] = 1;
    for (const k in obj(b.parts)) if (Object.hasOwn(PARTS, k)) n.parts[k] = whole(b.parts[k], PARTS[k].opt.length);
    bikes[id] = n;
  }
  const first = Object.keys(BIKES)[0]; bikes[first] ||= { up: {}, parts: {}, own: {}, paint: 0, glow: 0 };
  j.bikes = bikes; if (!Object.hasOwn(BIKES, j.cur) || !bikes[j.cur]) j.cur = first; return j;
}
export function encode(s = S) { const t = btoa(JSON.stringify(tidy(s))).replace(/\+/g, '-').replace(/\//g, '.').replace(/=+$/, ''); return TAG + check(t) + t; }
/** Reads a code out of whatever was pasted, or gives null when it is not whole. */
export function decode(text) {
  const m = String(text).replace(/\s+/g, '').match(/AH1([0-9a-z]{6})([A-Za-z0-9.-]+)/); if (!m || m[2].length > 60000) return null;
  for (const t of [m[2], m[2].replace(/[.-]+$/, '')]) if (check(t) === m[1]) try { return tidy(JSON.parse(atob(t.replace(/-/g, '+').replace(/\./g, '/')))); } catch { }
  return null;
}
export const describe = s => { const b = Object.keys(s.bikes).length; return `level ${level(s.xp)}, ${num(s.coins)} coins, ${b} ${b === 1 ? 'bike' : 'bikes'}`; };

/** Copies text from a tap. Gives false when the browser will not allow it. */
export async function copy(text) {
  const a = document.createElement('textarea'); a.value = text; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; H.append(a);
  let ok = false; try { a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch { } a.remove();
  if (!ok) try { await navigator.clipboard.writeText(text); ok = true; } catch { } return ok;
}

// ---------- boxes that stay upright with the phone, even while the game itself is turned ----------
const CSS = `.up{position:fixed;inset:0;z-index:20;display:grid;place-items:center;overflow:auto;background:rgba(0,0,0,.62);padding:calc(12px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(14px + env(safe-area-inset-left,0px));color:#f6f8f4;font:500 17px/1.35 "Saira Semi Condensed","Arial Narrow",Arial,sans-serif;touch-action:pan-y}
.up>div{width:min(420px,100%);background:#12171a;border-radius:20px;padding:20px;display:grid;gap:11px}.up h2{font-size:26px;line-height:1.1;margin:0}.up p,.up ol{margin:0}.up ol{padding-left:1.35em;display:grid;gap:7px}.up b{font-weight:700}.up .q{color:#a9b3b0;font-size:16px}
.up button{min-height:50px;border-radius:14px;background:#07714a;color:inherit;font:inherit;font-weight:600;font-size:18px;border:0;padding:0 12px}.up button.alt{background:rgba(255,255,255,.1)}.up button:disabled{opacity:.4}
.up textarea{width:100%;height:92px;border:0;border-radius:12px;padding:10px;background:#07090c;color:inherit;font:15px/1.3 ui-monospace,Menlo,monospace;font-size:16px;resize:none;touch-action:auto;-webkit-user-select:text;user-select:text;word-break:break-all}
.sc{display:grid;gap:6px;font-size:17px}.sc>div{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}.box .sc button{height:48px;font-size:17px;background:rgba(255,255,255,.1);box-shadow:none}.sc p{font-size:15px;color:var(--mut,#a9b3b0)}.sc p:empty{display:none}`;
if (!document.getElementById('up-css')) { const st = document.createElement('style'); st.id = 'up-css'; st.textContent = CSS; document.head.append(st); }
/** Opens an upright box. Typing in it never reaches the game's own keys. */
export function box(html) {
  const e = document.createElement('div'); e.className = 'up'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.innerHTML = `<div>${html}</div>`;
  for (const n of ['keydown', 'keyup', 'contextmenu']) e.addEventListener(n, v => { if (n === 'keydown' && v.key === 'Escape') e.remove(); v.stopPropagation(); });
  H.append(e); return e;
}
export async function copyCode() {
  const code = encode(); if (await copy(code)) return true;
  const e = box('<h2>Your save code</h2><p>Select all of it and copy it.</p><textarea readonly></textarea><button data-x>Done</button>'), a = e.querySelector('textarea'); a.value = code; a.onfocus = () => a.select(); e.querySelector('[data-x]').onclick = () => e.remove(); return false;
}
function pasteBox() {
  const e = box('<h2>Use a save code</h2><p>In your other copy of the game, open Settings and tap Copy save code. Then paste it here.</p><textarea aria-label="Save code" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea><button class="alt" data-p>Paste</button><p class="q" role="status"></p><button data-ok disabled>Use this save</button><button class="alt" data-x>Cancel</button>');
  const $ = s => e.querySelector(s), a = $('textarea'), msg = $('.q'), ok = $('[data-ok]'); let got = null;
  const read = () => { got = decode(a.value); ok.disabled = !got; msg.textContent = got ? `This code has ${describe(got)}. It replaces what you have here: ${describe(S)}.` : a.value.trim() ? 'That code is not complete. Copy it again and paste all of it.' : ''; };
  a.oninput = read; $('[data-x]').onclick = () => e.remove();
  if (navigator.clipboard?.readText) $('[data-p]').onclick = async () => { try { a.value = await navigator.clipboard.readText(); read(); } catch { msg.textContent = 'Touch and hold the box above, then tap Paste.'; } }; else $('[data-p]').remove();
  ok.onclick = () => { if (!got) return; for (const k in S) delete S[k]; Object.assign(S, got); save(); e.remove(); location.reload(); };
}
const done = document.getElementById('setdone');
if (done && !document.querySelector('.sc')) {
  const r = document.createElement('div'); r.className = 'sc'; r.innerHTML = `<span>Move your progress</span><div><button data-c>Copy save code</button>${H.dataset.save === 'copy' ? '' : '<button data-u>Use a save code</button>'}</div><p role="status"></p>`; done.before(r);
  const p = r.querySelector('p'); r.querySelector('[data-c]').onclick = async () => { p.textContent = ''; if (await copyCode()) p.textContent = `Copied: ${describe(S)}. Paste it with Use a save code in your other copy of the game.`; }; const u = r.querySelector('[data-u]'); if (u) u.onclick = pasteBox;
  for (const id of ['b-set', 'p-set', 'b-pause']) document.getElementById(id)?.addEventListener('click', () => p.textContent = '');
}
