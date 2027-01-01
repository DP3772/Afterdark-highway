// What the hero can stand on, hang from and bump into: upright blocks with any convex outline, found fast through a grid.
const CELL = 24, sm = Math.sign, EDGE = .35; // lip: how far the edge round a roof stands up over the roof itself; y1 is the top of that edge
export class Solid {
  constructor(half) { this.half = half; this.n = Math.ceil(half * 2 / CELL); this.cells = new Map(); this.list = []; this.water = []; this.stamp = 0; }
  key(i, j) { return i * 4096 + j; }
  /** pts: outline [x, z, x, z, ...]; going round so that the outside is on the left of cross(edge, up); y0 foot, y1 top */
  add(pts, y0, y1, o = {}) {
    const n = pts.length / 2, b = { p: pts, n, y0, y1, nx: new Float32Array(n), nz: new Float32Array(n), d: new Float32Array(n), len: new Float32Array(n), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, t: 0, ...o };
    for (let i = 0; i < n; i++) { const x = pts[i * 2], z = pts[i * 2 + 1], k = (i + 1) % n, ex = pts[k * 2] - x, ez = pts[k * 2 + 1] - z, l = Math.hypot(ex, ez) || 1; b.nx[i] = -ez / l; b.nz[i] = ex / l; b.d[i] = b.nx[i] * x + b.nz[i] * z; b.len[i] = l; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
    b.id = this.list.length; this.list.push(b); const c = v => Math.floor((v + this.half) / CELL); for (let i = c(b.x0 - .6); i <= c(b.x1 + .6); i++) for (let j = c(b.z0 - .6); j <= c(b.z1 + .6); j++) { const k = this.key(i, j); let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(b); } return b;
  }
  box(x0, z0, x1, z1, y0, y1, o) { return this.add([x0, z1, x1, z1, x1, z0, x0, z0], y0, y1, o); }
  at(x, z) { return this.cells.get(this.key(Math.floor((x + this.half) / CELL), Math.floor((z + this.half) / CELL))) || []; }
  inside(b, x, z, r = 0) { if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) return false; for (let i = 0; i < b.n; i++) if (b.nx[i] * x + b.nz[i] * z - b.d[i] > r) return false; return true; }
  /** the highest thing to stand on at a place, no higher than y */
  floor(x, z, y) { let h = this.ground(x, z), b = null; for (const q of this.at(x, z)) { if (q.y1 - (q.lip || 0) > y || q.y1 <= h || !this.inside(q, x, z)) continue; const v = q.lip && this.inside(q, x, z, -EDGE) ? q.y1 - q.lip : q.y1; if (v <= y && v > h) { h = v; b = q; } } return { y: h, b }; }
  top(x, z) { return this.floor(x, z, 1e9).y; }
  ground(x, z) { for (const w of this.water) if (x > w[0] && x < w[2] && z > w[1] && z < w[3]) return w[4]; return 0; }
  wet(x, z) { for (const w of this.water) if (x > w[0] && x < w[2] && z > w[1] && z < w[3]) return true; return false; }
  /** the first thing a straight line meets within `max` metres: { t, x, y, z, nx, ny, nz, b } or null. d must be a unit vector */
  ray(ox, oy, oz, dx, dy, dz, max) {
    const st = ++this.stamp; let best = max, hit = null; const test = b => {
      let t0 = 0, t1 = best, nx = 0, ny = 0, nz = 0; if (Math.abs(dy) < 1e-7) { if (oy < b.y0 || oy > b.y1) return; } else { const a = (b.y0 - oy) / dy, c = (b.y1 - oy) / dy, lo = Math.min(a, c), hi = Math.max(a, c); if (lo > t0) { t0 = lo; ny = -sm(dy); } if (hi < t1) t1 = hi; if (t0 > t1) return; }
      for (let i = 0; i < b.n; i++) { const v = b.nx[i] * dx + b.nz[i] * dz, e = b.nx[i] * ox + b.nz[i] * oz - b.d[i]; if (Math.abs(v) < 1e-7) { if (e > 0) return; continue; } const t = -e / v; if (v < 0) { if (t > t0) { t0 = t; nx = b.nx[i]; nz = b.nz[i]; ny = 0; } } else if (t < t1) t1 = t; if (t0 > t1) return; }
      if (t0 > 0 && t0 < best) { best = t0; hit = { t: t0, nx, ny, nz, b }; } };
    // from cell to cell along the line
    let i = Math.floor((ox + this.half) / CELL), j = Math.floor((oz + this.half) / CELL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = Math.abs(dx) < 1e-9 ? 1e9 : Math.abs(CELL / dx), az = Math.abs(dz) < 1e-9 ? 1e9 : Math.abs(CELL / dz); let tx = Math.abs(dx) < 1e-9 ? 1e9 : ((i + (dx > 0 ? 1 : 0)) * CELL - this.half - ox) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((j + (dz > 0 ? 1 : 0)) * CELL - this.half - oz) / dz, t = 0;
    for (let k = 0; k < 200 && t <= best; k++) { const a = this.cells.get(this.key(i, j)); if (a) for (const b of a) if (b.t !== st) { b.t = st; test(b); } if (tx < tz) { t = tx; tx += ax; i += si; } else { t = tz; tz += az; j += sj; } }
    if (dy < 0) { const g = this.ground(ox + dx * best, oz + dz * best), tg = (g - oy) / dy; if (tg > 0 && tg < best) { best = tg; hit = { t: tg, nx: 0, ny: 1, nz: 0, b: null }; } }
    if (hit) { hit.x = ox + dx * hit.t; hit.y = oy + dy * hit.t; hit.z = oz + dz * hit.t; } return hit;
  }
  /** pushes a round body (foot at y, height h, radius r) out of every wall; what it touched comes back with the way out */
  push(p, y, h, r, free = 0) {
    let hit = null; for (let n = 0; n < 3; n++) { let worst = 1e-4, w = null, wx = 0, wz = 0; for (const b of this.at(p.x, p.z)) { if (y >= b.y1 - .02 || y + h <= b.y0 || p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue; let m = -1e9, k = 0, out = 0; for (let i = 0; i < b.n; i++) { const d = b.nx[i] * p.x + b.nz[i] * p.z - b.d[i]; if (d > m) { m = d; k = i; } if (d > 0) out++; } if (m > r) continue; if (b.lip && m < -EDGE / 2 && y >= b.y1 - b.lip - .03) { /* on the roof: the edge is a low wall from within */ const q = m + EDGE + r; if (free || q <= 0) continue; if (q > worst) { worst = q; w = b; wx = -b.nx[k]; wz = -b.nz[k]; } continue; } if (b.lip && free && m < 0 && y >= b.y1 - b.lip - .03) continue; let nx = b.nx[k], nz = b.nz[k], deep = r - m;
        if (out > 1) { /* past a corner: away from the corner itself */ let bd = 1e9; for (let i = 0; i < b.n; i++) { const d = Math.hypot(p.x - b.p[i * 2], p.z - b.p[i * 2 + 1]); if (d < bd) { bd = d; nx = (p.x - b.p[i * 2]) / (d || 1); nz = (p.z - b.p[i * 2 + 1]) / (d || 1); } } if (bd > r) continue; deep = r - bd; } if (deep > worst) { worst = deep; w = b; wx = nx; wz = nz; } }
      if (!w) break; p.x += wx * worst; p.z += wz * worst; hit = { b: w, nx: wx, nz: wz }; } return hit;
  }
  /** nearest point on the top edge of a block */
  rim(b, x, z) { let bd = 1e9, o = null; for (let i = 0; i < b.n; i++) { const ax = b.p[i * 2], az = b.p[i * 2 + 1], k = (i + 1) % b.n, ex = b.p[k * 2] - ax, ez = b.p[k * 2 + 1] - az, l = b.len[i] ** 2 || 1, u = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l)), px = ax + ex * u, pz = az + ez * u, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; o = { x: px, y: b.y1, z: pz, nx: b.nx[i], nz: b.nz[i], d, b }; } } return o; }
}
