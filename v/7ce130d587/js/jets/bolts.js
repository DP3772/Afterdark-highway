// Unpacking what was made in Blender: packed numbers, pictures, and the wheels, front wings and tanks. Shared by the jet, its hangar and the garage.
import * as T from 'three';
import { ADDONS } from './addons.js';
let extra;
export const bytes = async d => { const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); };
export const picture = (s, aniso) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; if (i.nodeName === 'CANVAS') { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); t.image = c; } ok(t); }; i.onerror = no; i.src = 'data:image/jpeg;base64,' + s; });
/** wheels, front wings and tanks: small solid meshes with a colour class per point */
export async function addons() {
  if (extra) return extra; const o = {}; for (const [n, h] of Object.entries(ADDONS)) { const b = await bytes(h.d), V = h.v, q = new Int16Array(b, 0, V * 3), m = new Int8Array(b, V * 6, V * 3), c = new Uint8Array(b, V * 9, V), g = new T.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), K = new Float32Array(V); for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[k * V + i] * h.sc; N[i * 3 + k] = m[k * V + i] / 120; } K[i] = c[i]; } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('k', new T.BufferAttribute(K, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(V * 10, V * 10 + h.t * 6)), 1)); o[n] = g; } return extra = o;
}
