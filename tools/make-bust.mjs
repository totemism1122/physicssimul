// Makes the small bust model M-15 uses (assets/models/agrippa.bin) from a scan in binary STL.
// The scan: "Marcus Vipsanius Agrippa" by OpenScan (Sketchfab), CC BY 4.0 — a 7 cm gypsum figurine, about 105,000 triangles.
// It is not kept in this repository; download it and run:
//   /usr/local/bin/node tools/make-bust.mjs <path to Agrippa.stl> [triangles, default 12000]
//
// The triangles are cut down by vertex clustering: the space is split into cubes, the corners in one cube become one
// (placed where the planes of their faces meet best, else at their mean), and the faces left with three different corners
// are kept. The cube's size is searched for to give about the number of triangles asked for.
//
// The file: "BUST" (4 bytes), the number of corners and of triangles (uint32 each), the box the model fills (6 float32:
// min x y z, max x y z, in the scan's millimetres), the corners (uint16 x y z, 0..65535 across the box), the triangles
// (uint16 corner numbers, three each). Little-endian.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [src, want = '12000'] = process.argv.slice(2);
if (!src) { console.error('usage: node tools/make-bust.mjs <scan.stl> [triangles]'); process.exit(1); }
const buf = readFileSync(src), nTri = buf.readUInt32LE(80);
if (84 + nTri * 50 !== buf.length) { console.error('not a binary STL'); process.exit(1); }

// ---- the corners joined where they are the same point ----
const key = new Map(), P = [], F = new Uint32Array(nTri * 3);
for (let i = 0; i < nTri; i++) for (let v = 0; v < 3; v++) {
  const o = 84 + i * 50 + 12 + v * 12, x = buf.readFloatLE(o), y = buf.readFloatLE(o + 4), z = buf.readFloatLE(o + 8), k = `${x},${y},${z}`;
  let id = key.get(k); if (id === undefined) { id = P.length / 3; key.set(k, id); P.push(x, y, z); }
  F[i * 3 + v] = id;
}
const nV = P.length / 3;
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < nV; i++) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); }

// ---- each corner's quadric: the sum, over its faces, of the squared distance to the face's plane (weighted by area) ----
const Q = new Float64Array(nV * 10);
for (let i = 0; i < nTri; i++) {
  const [a, b, c] = [F[i * 3], F[i * 3 + 1], F[i * 3 + 2]].map((j) => [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]);
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(...n); if (!len) continue;
  const area = len / 2; n = n.map((x) => x / len);
  const d = -(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]);
  const q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d].map((x) => x * area);
  for (let v = 0; v < 3; v++) { const j = F[i * 3 + v]; for (let k = 0; k < 10; k++) Q[j * 10 + k] += q[k]; }
}

function cluster(h) {
  const cell = new Map(), of = new Int32Array(nV);
  for (let i = 0; i < nV; i++) {
    const k = `${Math.floor((P[i * 3] - lo[0]) / h)},${Math.floor((P[i * 3 + 1] - lo[1]) / h)},${Math.floor((P[i * 3 + 2] - lo[2]) / h)}`;
    let c = cell.get(k); if (c === undefined) { c = cell.size; cell.set(k, c); }
    of[i] = c;
  }
  const nC = cell.size, q = new Float64Array(nC * 10), sum = new Float64Array(nC * 3), cnt = new Uint32Array(nC);
  for (let i = 0; i < nV; i++) { const c = of[i]; for (let k = 0; k < 10; k++) q[c * 10 + k] += Q[i * 10 + k]; for (let a = 0; a < 3; a++) sum[c * 3 + a] += P[i * 3 + a]; cnt[c]++; }
  const pos = new Float64Array(nC * 3);
  for (let c = 0; c < nC; c++) {
    const m = [sum[c * 3] / cnt[c], sum[c * 3 + 1] / cnt[c], sum[c * 3 + 2] / cnt[c]];
    const [a, b, cc, d, e, f, g, h3, ii] = q.subarray(c * 10, c * 10 + 9);
    // A = [[a b cc][b e f][cc f h3]], the point solves A x = −[d g ii]; kept only if well settled and within the cube's reach
    const det = a * (e * h3 - f * f) - b * (b * h3 - f * cc) + cc * (b * f - e * cc), scale = (a + e + h3) ** 3;
    let p = m;
    if (scale > 0 && Math.abs(det) > 1e-3 * scale) {
      const r = [-d, -g, -ii];
      const x = (r[0] * (e * h3 - f * f) - b * (r[1] * h3 - f * r[2]) + cc * (r[1] * f - e * r[2])) / det;
      const y = (a * (r[1] * h3 - f * r[2]) - r[0] * (b * h3 - f * cc) + cc * (b * r[2] - r[1] * cc)) / det;
      const z = (a * (e * r[2] - r[1] * f) - b * (b * r[2] - r[1] * cc) + r[0] * (b * f - e * cc)) / det;
      if (Math.hypot(x - m[0], y - m[1], z - m[2]) < h) p = [x, y, z];
    }
    pos.set(p, c * 3);
  }
  const seen = new Set(), tris = [];
  for (let i = 0; i < nTri; i++) {
    const t = [of[F[i * 3]], of[F[i * 3 + 1]], of[F[i * 3 + 2]]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const k = [...t].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k);
    tris.push(...t);
  }
  return { pos, tris, nC };
}

// ---- the cube's size for about the triangles wanted ----
let a = 0.05, b = 10, best = null;
for (let n = 0; n < 30; n++) {
  const h = Math.sqrt(a * b), got = cluster(h);
  best = got; if (got.tris.length / 3 > Number(want)) a = h; else b = h;
  if (Math.abs(got.tris.length / 3 - Number(want)) < Number(want) * 0.02) break;
}
// ---- only the corners in use, renumbered ----
const used = new Int32Array(best.nC).fill(-1), out = [];
for (const c of best.tris) if (used[c] < 0) { used[c] = out.length / 3; out.push(best.pos[c * 3], best.pos[c * 3 + 1], best.pos[c * 3 + 2]); }
const nOut = out.length / 3, tOut = best.tris.length / 3;
if (nOut > 65535) { console.error('too many corners for uint16'); process.exit(1); }
const size = 4 + 8 + 24 + nOut * 6 + tOut * 6, file = Buffer.alloc(size);
file.write('BUST', 0, 'ascii'); file.writeUInt32LE(nOut, 4); file.writeUInt32LE(tOut, 8);
[...lo, ...hi].forEach((x, i) => file.writeFloatLE(x, 12 + i * 4));
let o = 36;
for (let i = 0; i < nOut; i++) for (let k = 0; k < 3; k++) { file.writeUInt16LE(Math.max(0, Math.min(65535, Math.round((out[i * 3 + k] - lo[k]) / (hi[k] - lo[k]) * 65535))), o); o += 2; }
for (const c of best.tris) { file.writeUInt16LE(used[c], o); o += 2; }
const dest = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/models/agrippa.bin');
mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, file);
console.log(`${nTri} → ${tOut} triangles, ${nV} → ${nOut} corners, ${(size / 1024).toFixed(0)} KB → ${path.relative(process.cwd(), dest)}`);
