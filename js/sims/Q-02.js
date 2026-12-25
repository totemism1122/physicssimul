// Q-02 Electrostatic induction and dielectric polarization (3D). A cylinder 16 cm long and 5 cm thick hangs level from two
// threads 30 cm long; a charged rod lying on the line of its axis is brought near it and may touch it. The cylinder is a
// conductor (aluminium foil) or an insulator (paper). Its front half is cut away, so that the charges inside are seen on the
// upright section through the axis.
//
// The charges on the cylinder are worked out, not drawn by rule: its surface is cut into rings round the axis, and
//  - a conductor: every ring at one potential, the whole charge as it is (0 until it is touched);
//  - an insulator (dielectric constant 3.5): the bound charge each ring takes from the field there, the whole held to the
//    free charge put on it by touching.
// The force on the cylinder is the rod's field on those rings. Places in cm from the middle of the cylinder at rest, along
// the axis toward the rod; charges in nC; forces in mN. k = 9.0 × 10⁹ N·m²/C²: V = 900 q / r, E = 90000 q / r².
//
// 심화: the foil joined to the ground by a hand, a metal can over the cylinder, other dielectric constants, the rod anywhere above
// the axis (the charge then goes as cos mθ round it: sideOf), the field, its lines, and one molecule drawn large.
//
// The third scene (심화): a slab in a capacitor, joined to 100 V or cut off from it (capacity, between).
//
// The second scene: a metal model of a car, joined to the ground, sprayed with charged paint (createSpray, below the rings).
import { createStage, GOLD, INK as PALE, TAU, fix, comma, niceUp, axes, dot, readDot } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

export const KV = 900, KE = 90000;
const LEN = 16, RAD = 2.5, FIL = 0.8;            // the cylinder (cm): its length, its radius, the rounding of its edges
const MASS = 0.5, THREAD = 30, G = 980;          // g; cm; cm/s²
const ROD_R = 0.6, ROD_LONG = 30, CHARGED = 10, ROD_RINGS = 20, CUT = 3;   // the rod (cm): its charge on the front 10 cm; touching takes that of the front 3 cm
const PER = 0.25;                                // nC for one mark
const MOST = 15;                                 // the most charge touching can leave on the cylinder (nC)
const GAP0 = 15, FAR = 30, PUSH = 10;            // the rod's tip from the cylinder's end (cm): at first, at most; how far the rod may push the cylinder
const KAPPA = 3.5;                               // paper
const DAMP = 3;                                  // the air (1/s)
const NEAR = '#0f7f86', FAR_C = '#b8862f', NET = '#7b3fc4';   // the forces on the near charges, on the far ones, on the whole
const RED = '#d9584a', BLUE = '#3f6fd0';

// ====================================================================================================================
// the physics (exported to be tried out in node)
// ====================================================================================================================
// The body's outline round the axis (x along it, r away from it): a cylinder len long and 2·rad thick whose edges are rounded
// with radius fil (sharp edges leave the surface charge of a dielectric badly worked out). Cut by arc length into n rings,
// finer at the rounded edges. A ring: { x, r, nx, nr, w, area, s0, s1, subs } — its middle, outward normal, width along the
// outline, area, where it begins and ends along the outline, and four points along it.
export function ringsOf(len, rad, fil = FIL, n = 72) {
  const a = len / 2 - fil, b = rad - fil, arcs = [b, Math.PI / 2 * fil, a, a, Math.PI / 2 * fil, b], total = arcs.reduce((s, x) => s + x, 0);
  function at(s) {   // [x, r, nx, nr]: from the middle of the far (−x) end, over the top, to the middle of the near end
    let k = 0; for (; k < 5 && s > arcs[k]; k++) s -= arcs[k];
    if (k === 0) return [-len / 2, s, -1, 0];
    if (k === 1) { const t = Math.PI - s / fil; return [-a + fil * Math.cos(t), b + fil * Math.sin(t), Math.cos(t), Math.sin(t)]; }
    if (k === 2) return [-a + s, rad, 0, 1];
    if (k === 3) return [s, rad, 0, 1];
    if (k === 4) { const t = Math.PI / 2 - s / fil; return [a + fil * Math.cos(t), b + fil * Math.sin(t), Math.cos(t), Math.sin(t)]; }
    return [len / 2, Math.max(0, b - s), 1, 0];
  }
  const dens = (s) => { let k = 0, t = s; for (; k < 5 && t > arcs[k]; k++) t -= arcs[k]; return k === 1 || k === 4 ? 3 : k === 0 || k === 5 ? 1.4 : 1; };
  const fine = 2000, cum = [0]; for (let i = 0; i < fine; i++) cum.push(cum[i] + dens((i + 0.5) / fine * total) / fine * total);
  const sOf = (u) => { const want = u * cum[fine]; let i = 0; while (i < fine && cum[i + 1] < want) i++; return (i + (want - cum[i]) / (cum[i + 1] - cum[i])) / fine * total; };
  const out = [];
  for (let k = 0; k < n; k++) {
    const s0 = sOf(k / n), s1 = sOf((k + 1) / n), [x, r, nx, nr] = at((s0 + s1) / 2), w = s1 - s0;
    out.push({ x, r, nx, nr, w, area: TAU * Math.max(r, 1e-6) * w, s0, s1, subs: Array.from({ length: 4 }, (_, j) => at(s0 + (j + 0.5) / 4 * w)) });
  }
  out.at = at; out.total = total;
  return out;
}
// ring j's 1 nC as pieces [x, y, z, share, which], finer near the point (px, pr, 0)
function pieces(rj, az, px, pr) {
  const out = [];
  for (let m = 0; m < az; m++) {
    const a = m / az * TAU, d = Math.hypot(rj.x - px, rj.r * Math.cos(a) - pr, rj.r * Math.sin(a)), size = Math.max(rj.w, TAU * rj.r / az), k = d < 3 * size ? 6 : 1;
    for (let i = 0; i < (k > 1 ? 4 : 1); i++) for (let j = 0; j < k; j++) {
      const p = k > 1 ? rj.subs[i] : [rj.x, rj.r], b = a + ((j + 0.5) / k - 0.5) * TAU / az;
      out.push([p[0], p[1] * Math.cos(b), p[1] * Math.sin(b), (k > 1 ? p[1] / Math.max(rj.r, 1e-6) / 4 : 1) / az / k, m, b]);
    }
  }
  return out;
}
function invert(M) {
  const n = M.length, w = 2 * n, A = M.map((row, i) => { const o = new Float64Array(w); o.set(row); o[n + i] = 1; return o; });
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; const top = A[c], d = top[c];
    for (let q = c; q < w; q++) top[q] /= d;
    for (let r = 0; r < n; r++) if (r !== c && A[r][c]) { const row = A[r], f = row[c]; for (let q = c; q < w; q++) row[q] -= f * top[q]; }
  }
  return A.map((row) => row.slice(n));
}
const mul = (M, v) => M.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));

// charges outside the body: { x, r, q } — a ring of charge q round the axis (r = 0: a point on it)
export function potOf(list, x, r, az = 16) {
  let s = 0;
  for (const c of list) {
    if (!c.r) { s += KV * c.q / Math.max(1e-3, Math.hypot(x - c.x, r)); continue; }
    for (let m = 0; m < az; m++) { const a = (m + 0.5) / az * TAU; s += KV * c.q / az / Math.hypot(x - c.x, r - c.r * Math.cos(a), c.r * Math.sin(a)); }
  }
  return s;
}
// the field (N/C) at (x, r, 0): [along x, away from the axis]
export function fieldOf(list, x, r, az = 16) {
  let ex = 0, er = 0;
  for (const c of list) {
    const parts = c.r ? az : 1;
    for (let m = 0; m < parts; m++) {
      const a = (m + 0.5) / parts * TAU, dx = x - c.x, dy = r - c.r * Math.cos(a), dz = -c.r * Math.sin(a), d = Math.max(0.05, Math.hypot(dx, dy, dz)), k = KE * c.q / parts / (d * d * d);
      ex += k * dx; er += k * dy;
    }
  }
  return [ex, er];
}

// A body made of the rings, worked out once: a conductor (kappa Infinity) or a dielectric. charge(outside, …).q: the charge
// of each ring (nC) for the charges outside.
//  conductor: { total } its whole charge, or { grounded: true } its potential 0 (the piece of a ring under the point where the
//    potential is taken is a flat disc of its own area: 2kq / a at its middle);
//  dielectric: { free } the free charge put on each ring; each ring's whole charge q_i = 2 f_i / (κ + 1) + 2ε₀λ A_i E_n (λ =
//    (κ − 1)/(κ + 1), E_n the outward field there from everything but the ring's own piece), with Σ q = Σ f held by a uniform
//    term μ (the rounding of the pieces would otherwise leave some charge over).
export function bodyOf(rings, kappa, az = 32) {
  const n = rings.length;
  if (kappa === Infinity) {
    const P = rings.map((ri) => rings.map((rj) => {
      let s = 0; for (const [x, y, z, share, m] of pieces(rj, az, ri.x, ri.r)) if (!(rj === ri && m === 0)) s += KV * share / Math.hypot(x - ri.x, y - ri.r, z);
      return rj === ri ? s + 2 * KV / az / Math.sqrt(rj.area / az / Math.PI) : s;
    }));
    const inv = invert(P), w = inv.map((row) => row.reduce((s, x) => s + x, 0)), sw = w.reduce((s, x) => s + x, 0);
    return {
      rings, kappa,
      charge(outside, { total = 0, grounded = false, made = null } = {}) {   // (made: what the charges outside make at each ring, worked out already)
        const y = mul(inv, rings.map((ri, i) => -(made ? made[i] : potOf(outside, ri.x, ri.r))));
        if (grounded) return { q: y, v0: 0 };
        const v0 = (total - y.reduce((s, x) => s + x, 0)) / sw;
        return { q: y.map((x, i) => x + v0 * w[i]), v0 };
      },
    };
  }
  const lam = (kappa - 1) / (kappa + 1), g = (ri) => 2 * lam * ri.area / (2 * TAU * KE);   // (2ε₀λA in nC per N/C, A in cm²)
  const N = rings.map((ri) => rings.map((rj) => {
    let s = 0; for (const [x, y, z, share, m] of pieces(rj, az, ri.x, ri.r)) {
      if (rj === ri && m === 0) continue;
      const dx = ri.x - x, dy = ri.r - y, d = Math.hypot(dx, dy, z); s += KE * share * (dx * ri.nx + dy * ri.nr) / (d * d * d);
    }
    return s;
  }));
  const M = rings.map((ri, i) => [...rings.map((_, j) => (i === j ? 1 : 0) - g(ri) * N[i][j]), -ri.area]);
  M.push([...rings.map(() => 1), 0]);
  const inv = invert(M);
  return {
    rings, kappa,
    charge(outside, { free = null, made = null } = {}) {
      const b = rings.map((ri, i) => { const [ex, er] = made ? [0, 0] : fieldOf(outside, ri.x, ri.r); return g(ri) * (made ? made[i] : ex * ri.nx + er * ri.nr) + (free ? 2 * free[i] / (kappa + 1) : 0); });
      b.push(free ? free.reduce((s, x) => s + x, 0) : 0);
      return { q: mul(inv, b).slice(0, n) };
    },
  };
}

// ---------- charges outside that are off the axis ----------
// Given as points { x, y, z, q } alike on both sides of the plane z = 0, in which the axis lies and y goes up. The charge on
// the body is then even in the angle φ round the axis (0: up): on a stretch dφ of ring i it is (dφ/2π)(q_i + Σ c_mi cos mφ).
// Each m has its own equations between the rings, of the same form as those for the rings' whole charges (m = 0).
const MODES = 10, SIDES = 14, COS = Array.from({ length: MODES + 1 }, (_, m) => Array.from({ length: SIDES }, (_, k) => Math.cos(m * (k + 0.5) / SIDES * Math.PI)));
// what the points make at each ring and each of SIDES angles from 0 to π: [potential, Ex, Ey, Ez]
export function reachOf(rings, points) {
  const out = new Float64Array(rings.length * SIDES * 4); let at = 0;
  for (const ring of rings) for (let k = 0; k < SIDES; k++, at += 4) {
    const a = (k + 0.5) / SIDES * Math.PI, y = ring.r * Math.cos(a), z = ring.r * Math.sin(a); let v = 0, ex = 0, ey = 0, ez = 0;
    for (const p of points) { const dx = ring.x - p.x, dy = y - p.y, dz = z - p.z, d = Math.max(0.05, Math.sqrt(dx * dx + dy * dy + dz * dz)), w = p.q / (d * d * d); v += p.q / d; ex += w * dx; ey += w * dy; ez += w * dz; }
    out[at] = KV * v; out[at + 1] = KE * ex; out[at + 2] = KE * ey; out[at + 3] = KE * ez;
  }
  return out;
}
// a body with the equations for every m. charge(reach, { total, grounded, free, freeC }) → { q, c }: free[i], freeC[m − 1][i] as q, c
export function sideOf(body, az = 32) {
  const { rings, kappa } = body, metal = kappa === Infinity, n = rings.length, lam = metal ? 1 : (kappa - 1) / (kappa + 1), g = rings.map((r) => 2 * lam * r.area / (2 * TAU * KE));
  const A = Array.from({ length: MODES }, () => rings.map(() => new Float64Array(n)));
  rings.forEach((ri, i) => rings.forEach((rj, j) => {
    const sum = new Float64Array(MODES);
    for (const [x, y, z, share, m, b] of pieces(rj, az, ri.x, ri.r)) {
      if (i === j && m === 0) continue;
      const dx = ri.x - x, dy = ri.r - y, d = Math.sqrt(dx * dx + dy * dy + z * z), w = metal ? KV * share / d : KE * share * (dx * ri.nx + dy * ri.nr) / (d * d * d), c1 = 2 * Math.cos(b);
      let a = 1, k = Math.cos(b); for (let t = 0; t < MODES; t++) { sum[t] += w * k; const next = c1 * k - a; a = k; k = next; }
    }
    for (let t = 0; t < MODES; t++) A[t][i][j] = metal ? sum[t] + (i === j ? 2 * KV / az / Math.sqrt(rj.area / az / Math.PI) : 0) : (i === j ? 1 : 0) - g[i] * sum[t];
  }));
  const inv = A.map(invert);
  return {
    rings, kappa,
    charge(reach, { total = 0, grounded = false, free = null, freeC = null } = {}) {
      // what the points make, m by m: the potential (metal), the outward field (dielectric)
      const want = Array.from({ length: MODES + 1 }, () => new Float64Array(n));
      for (let i = 0; i < n; i++) for (let k = 0; k < SIDES; k++) {
        const at = (i * SIDES + k) * 4, a = (k + 0.5) / SIDES * Math.PI;
        const x = metal ? reach[at] : reach[at + 1] * rings[i].nx + (reach[at + 2] * Math.cos(a) + reach[at + 3] * Math.sin(a)) * rings[i].nr;
        for (let m = 0; m <= MODES; m++) want[m][i] += x * COS[m][k] * (m ? 2 : 1) / SIDES;
      }
      const { q } = body.charge(null, { total, grounded, free, made: want[0] });
      const c = inv.map((M, t) => mul(M, metal ? want[t + 1].map((x) => -x) : want[t + 1].map((x, i) => g[i] * x + (freeC ? 2 * freeC[t][i] / (kappa + 1) : 0))));
      return { q, c };
    },
  };
}
// the share of ring i's charge (×SIDES) at angle k: its charge there, both sides of the plane together, is this / SIDES
const chargeAt = (q, c, i, k) => { let x = q[i]; if (c) for (let m = 0; m < MODES; m++) x += c[m][i] * COS[m + 1][k]; return x; };
// the force [x, y] (mN) of the points on the body, and its parts on the (+) and on the (−) charge
export function forcesOn(rings, q, c, reach) {
  const plus = [0, 0], minus = [0, 0], mid = { plus: [0, 0], minus: [0, 0] }; let qp = 0, qm = 0;   // mid: the middle of the (+) and of the (−) charge
  for (let i = 0; i < rings.length; i++) for (let k = 0; k < SIDES; k++) {
    const w = chargeAt(q, c, i, k) / SIDES, at = (i * SIDES + k) * 4, to = w > 0 ? plus : minus;
    to[0] += w * reach[at + 1] * 1e-6; to[1] += w * reach[at + 2] * 1e-6; const m = w > 0 ? mid.plus : mid.minus;
    m[0] += w * rings[i].x; m[1] += w * rings[i].r * COS[1][k]; if (w > 0) qp += w; else qm += w;
  }
  for (const [m, q0] of [[mid.plus, qp], [mid.minus, qm]]) if (q0) { m[0] /= q0; m[1] /= q0; }
  return { all: plus.map((x, i) => x + minus[i]), plus, minus, mid, qp, qm };
}
// the field (N/C) [x, y] at (x, y) of the plane z = 0: of the body's charge (its pieces: spread), of points
export const spread = (rings, q, c) => { const w = new Float64Array(rings.length * SIDES); for (let i = 0, at = 0; i < rings.length; i++) for (let k = 0; k < SIDES; k++) w[at++] = chargeAt(q, c, i, k) / SIDES; return w; };
export function fieldBy(rings, w, x, y, soft = 0) {
  let ex = 0, ey = 0, at = 0;
  for (const r of rings) {
    const dx = x - r.x;
    for (let k = 0; k < SIDES; k++) { const a = r.r * COS[1][k], dy = y - a, d = dx * dx + dy * dy + r.r * r.r - a * a + soft, f = w[at++] / (d * Math.sqrt(d)); ex += f * dx; ey += f * dy; }
  }
  return [KE * ex, KE * ey];
}
export function fieldFrom(points, x, y) {
  let ex = 0, ey = 0;
  for (const p of points) { const dx = x - p.x, dy = y - p.y, d = Math.max(0.05, Math.hypot(dx, dy, p.z)), w = p.q / (d * d * d); ex += w * dx; ey += w * dy; }
  return [KE * ex, KE * ey];
}

// the force along x on the body (mN) from the charges outside, and its parts on the rings that came out (+) and (−)
export function forceOn(rings, q, outside) {
  let all = 0, plus = 0, minus = 0, qp = 0, qm = 0;
  for (let i = 0; i < rings.length; i++) {
    const f = q[i] * fieldOf(outside, rings[i].x, rings[i].r)[0] * 1e-6;
    all += f; if (q[i] > 0) { plus += f; qp += q[i]; } else { minus += f; qm += q[i]; }
  }
  return { all, plus, minus, qp, qm };
}
// the rod's charge as rings round its surface: ring k from k/2 to (k + 1)/2 cm behind the tip, at `tip` cm (body's frame)
export const rodRings = (tip, each) => each.map((q, k) => ({ x: tip + (k + 0.5) * CHARGED / ROD_RINGS, r: ROD_R, q })).filter((c) => c.q);

// ---------- the second scene: a car sprayed with paint ----------
// Places in cm: x along the car (its front at +20), y up from its underside, z across; time in s.
export const CAR = 20, WIDE = 8, SHOTS = 300, RATE = 40, NOZZLE = -60;   // half the car's length and width; drops in one spraying, and in a second; the nozzle's charge (nC)
// The nozzle goes about on a dome round the car's middle, always turned to it: u is its direction on the dome (the lower half is
// left out), p the place of its tip, d the way it sprays.
export const DOME = [35, 24, 27], MIDDLE = [0, 6, 0], GUNS = { front: [1, 0, 0], top: [0, 1, 0], side: [0, 0, -1] };
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
export const gunAt = (u) => { const from = u.map((x, i) => x * DOME[i]); return { u, p: from.map((x, i) => x + MIDDLE[i]), d: unit(from.map((x) => -x)) }; };
const easeIn = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EDGE = 3.2, TOP_W = (y) => 1 - 0.22 * easeIn(6, 11, y);   // the section's roundness (a superellipse's power); the cabin, narrower upward
function section(x) {   // the car cut across at x: the height of its middle, half its height, half its width
  const end = Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(x) / CAR) ** 6)), roof = 6 + 5 * easeIn(-17, -10, x) * (1 - easeIn(3, 11, x));
  const top = 3.2 + (roof - 3.2) * end, low = 3.2 - 2.8 * end;
  return { mid: (top + low) / 2, h: (top - low) / 2, w: WIDE * (0.35 + 0.65 * end) * Math.min(1, end * 6) };
}
// the point i of n along and j of m round
export function carAt(i, n, j, m) {
  const x = CAR * Math.sin((-1 + 2 * i / n) * Math.PI / 2), o = section(x), a = j / m * TAU, c = Math.cos(a), d = Math.sin(a), r = (Math.abs(c) ** EDGE + Math.abs(d) ** EDGE) ** (-1 / EDGE), y = o.mid + o.h * r * d;
  return [x, y, o.w * r * c * TOP_W(y)];
}
export const carSide = (x, y) => { const o = section(x); return o.w * TOP_W(y) * Math.max(0, 1 - Math.abs((y - o.mid) / o.h) ** EDGE) ** (1 / EDGE); };   // half the width at (x, y)
const inCar = (x, y, z, pad) => { if (Math.abs(x) > CAR + pad) return false; const o = section(Math.max(-CAR, Math.min(CAR, x))); return (Math.abs(z) / ((o.w + pad) * TOP_W(y))) ** EDGE + (Math.abs(y - o.mid) / (o.h + pad)) ** EDGE < 1; };
export function carPlates(n = 26, m = 20) {   // { p, n, area }: the middle, the outward normal, the area
  const out = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const j = i % 2 ? m - 1 - k : k, [a, b, c, d] = [carAt(i, n, j, m), carAt(i + 1, n, j, m), carAt(i + 1, n, j + 1, m), carAt(i, n, j + 1, m)], p = [0, 1, 2].map((q) => (a[q] + b[q] + c[q] + d[q]) / 4);   // (to and fro: each next to the one before it)
    const u = [0, 1, 2].map((q) => c[q] - a[q]), v = [0, 1, 2].map((q) => d[q] - b[q]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w); if (l < 1e-6) continue;
    const out1 = p[0] * w[0] + (p[1] - 4) * w[1] + p[2] * w[2] < 0 ? -1 : 1;
    out.push({ p, n: w.map((x) => x / l * out1), area: l / 2 });
  }
  return out;
}
// The car is a conductor at potential 0 (joined to the ground), cut into plates: the charge of each is found from the
// potential the nozzle (−60 nC) and the drops in the air (−1 nC each) make there. A drop moves with the air of the nozzle,
// which slows with distance, and, the air's drag being great, as fast as the electric force on it is strong (MOBILE). Drops that have landed
// keep their charge: the paint is an insulating skin, and its outside is below 0 V by 4πk σ SKIN_T, so that the next drops go
// rather to where there is less paint.
const MOBILE = 0.1, JET = 100, SLOWS = 15, CONE = 0.38, SKIN_T = 0.3, FASTEST = 150;   // cm/s for 1 N/C; the air's speed at the nozzle (cm/s), the way in which it halves (cm), how it widens; the skin (cm); cm/s
export function createSpray(random = Math.random) {
  const plates = carPlates(), n = plates.length, px = new Float64Array(plates.flatMap((a) => a.p));
  const inv = invert(plates.map((a, i) => plates.map((b, j) => (i === j ? 2 * KV * Math.sqrt(Math.PI / a.area) : KV / Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])))));
  // q: each plate's charge less that under the paint's own.  drawn: the part of it that the nozzle and the drops in the air induce
  const spray = { plates, q: new Float64Array(n), drawn: new Float64Array(n), landed: new Float64Array(n), drops: [], spots: [], made: 0, missed: 0, time: 0, gun: gunAt(GUNS.side), from: null, turned: false, charged: true };   // from: the way it sprayed at first; turned: moved while spraying
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(TAU * random());
  spray.clear = (charged) => { Object.assign(spray, { drops: [], spots: [], made: 0, missed: 0, time: 0, from: null, turned: false, charged }); spray.landed.fill(0); spray.solve(); };
  spray.aim = (u) => { spray.gun = gunAt(u); if (spray.from && spray.made < SHOTS && spray.gun.d.reduce((t, x, i) => t + x * spray.from[i], 0) < 0.999) spray.turned = true; };
  spray.solve = () => {
    if (!spray.charged) { spray.q.fill(0); spray.drawn.fill(0); return; }
    const air = new Float64Array(n), paint = new Float64Array(n), g = spray.gun.p;
    for (let i = 0; i < n; i++) {
      const x = px[3 * i], y = px[3 * i + 1], z = px[3 * i + 2]; let v = KV * NOZZLE / Math.hypot(x - g[0], y - g[1], z - g[2]);
      for (const one of spray.drops) v -= KV / Math.max(0.8, Math.hypot(x - one.p[0], y - one.p[1], z - one.p[2]));
      air[i] = -v; paint[i] = -spray.landed[i] / plates[i].area * SKIN_T * 2 * TAU * KV;
    }
    for (let i = 0; i < n; i++) { const row = inv[i]; let a = 0, c = 0; for (let j = 0; j < n; j++) { a += row[j] * air[j]; c += row[j] * paint[j]; } spray.drawn[i] = a; spray.q[i] = a + c; }
  };
  spray.done = () => spray.made >= SHOTS && !spray.drops.length;
  spray.step = (dt) => {
    const { gun, charged, drops, q } = spray; spray.time += dt;
    while (spray.made < SHOTS && spray.made < spray.time * RATE) {
      spray.from ||= gun.d; spray.made++; const d = gun.d.map((x) => x + CONE * normal()), l = Math.hypot(...d);
      drops.push({ p: gun.p.map((x) => x + 0.3 * normal()), d: d.map((x) => x / l), s: 0 });
    }
    spray.solve();
    const E = [0, 0, 0], ways = drops.map((one) => {
      const u = JET / (1 + one.s / SLOWS), v = one.d.map((x) => x * u); one.u = u;
      if (!charged) return v;
      E.fill(0); const [x, y, z] = one.p;
      const from = (c, ax, ay, az, soft) => { const rx = x - ax, ry = y - ay, rz = z - az, d2 = rx * rx + ry * ry + rz * rz + soft, k = KE * c / (d2 * Math.sqrt(d2)); E[0] += k * rx; E[1] += k * ry; E[2] += k * rz; };
      for (let j = 0; j < n; j++) from(q[j], px[3 * j], px[3 * j + 1], px[3 * j + 2], 0.5);
      for (const o of drops) if (o !== one) from(-1, o.p[0], o.p[1], o.p[2], 1);
      from(NOZZLE, ...gun.p, 4);
      const most = Math.min(1, FASTEST / (MOBILE * Math.hypot(...E) + 1e-9));
      return v.map((a, i) => a - MOBILE * most * E[i]);   // (a (−) drop: against the field)
    });
    const parts = 5;
    for (let k = drops.length - 1; k >= 0; k--) {
      const one = drops[k]; one.s += one.u * dt;
      for (let i = 0; i < parts; i++) {
        for (let a = 0; a < 3; a++) one.p[a] += ways[k][a] * dt / parts;
        if (inCar(...one.p, 0.4)) {
          let best = 0, d = Infinity; plates.forEach((o, j) => { const e = Math.hypot(o.p[0] - one.p[0], o.p[1] - one.p[1], o.p[2] - one.p[2]); if (e < d) { d = e; best = j; } });
          const o = plates[best], h = o.n.reduce((t, x, a) => t + x * (one.p[a] - o.p[a]), 0);
          spray.landed[best]++; spray.spots.push({ p: one.p.map((x, a) => x - o.n[a] * h), n: o.n }); drops.splice(k, 1); break;
        }
        if (Math.abs(one.p[0]) > 55 || Math.abs(one.p[2]) > 50 || one.p[1] > 55 || one.p[1] < -11) { spray.missed++; drops.splice(k, 1); break; }
      }
    }
  };
  // drops on 100 cm² of the side that was sprayed at and of the side away from it
  spray.cover = () => { const way = spray.from || spray.gun.d; return [-1, 1].map((s) => { let c = 0, a = 0; plates.forEach((o, i) => { if (s * o.n.reduce((t, x, k) => t + x * way[k], 0) > 0.3) { c += spray.landed[i]; a += o.area; } }); return c / a * 100; }); };
  return spray;
}

// ====================================================================================================================
const isNear = (v) => v.scene === 'near', isPaint = (v) => v.scene === 'paint', isCap = (v) => v.scene === 'cap', hasSlab = (v) => isCap(v) && v.fill !== 'none';

// ---------- the third scene (심화): a slab between the plates of a capacitor ----------
// Square plates 20 cm on a side, 4 cm apart; a slab t cm thick (dielectric constant k; Infinity: metal) in the middle, as wide as
// the plates. The voltage is E(d − t) + (E/k)t, so C = ε₀A / (d − t + t/k). ε₀A = 8.85 × 10⁻¹² × 0.04 F·m. Charges in nC, C in pF.
const GAP_D = 4, SIDE = 20, EPS_A = 35.4, SUPPLY = 100;   // (EPS_A: pF·cm)
export const SLABS = { none: { k: 1, name: '없음' }, paper: { k: 3.5, name: '종이', most: 4, color: 0xf1e3b8 }, glass: { k: 4.7, name: '유리', most: 4, color: 0xbfe3da }, water: { k: 80, name: '물', most: 3.5, color: 0xb5d3f0 }, metal: { k: Infinity, name: '금속판', most: 3.5, color: 0xb9bec8 } };
export const capacity = (kind, t) => EPS_A / (kind === 'none' ? GAP_D : GAP_D - t + t / SLABS[kind].k);
// for the charge q on the plates: the field in the air and in the slab (N/C), the charge at the slab's faces (nC)
export const between = (kind, q) => { const air = q / EPS_A * 1e5, k = kind === 'none' ? 1 : SLABS[kind].k; return { air, slab: air / k, face: q * (1 - 1 / k) }; };
const GUN_AT = { front: '앞', top: '위', side: '옆' };
// the name of the way d the car is sprayed from, seen from the car: 앞, 앞·옆, 옆 …, and 위 above 60°
const placeName = (d) => {
  const up = Math.asin(Math.max(-1, Math.min(1, -d[1]))) * 180 / Math.PI, round = Math.atan2(Math.abs(d[2]), -d[0]) * 180 / Math.PI;
  return up > 60 ? '위' : `${round < 25 ? '앞' : round < 65 ? '앞·옆' : round <= 115 ? '옆' : round <= 155 ? '뒤·옆' : '뒤'}${up > 25 ? ' 위' : ''}`;
};
const KAPPAS = { k35: { k: 3.5, name: '종이', face: 0xfbf7ec, back: 0xf1ece0 }, k47: { k: 4.7, name: '유리', face: 0xe3f0ee, back: 0xcfe3e0 }, k80: { k: 80, name: '물', face: 0xdcebf8, back: 0xbfd8ee } };   // 심화: what the insulator is made of
const CAN = { len: 22, rad: 5, fil: 1 }, HANDY = 30;   // 심화: the metal can put over the cylinder (cm); the most charge the rod may have while a hand touches the cylinder (its marks would not find room)
const VIEWS = ['front'];                         // the fixed views of the scene on show
const isFoil = (v) => v.obj === 'foil', inCan = (v) => v.can === true, hasMol = (v) => isNear(v) && !isFoil(v) && v.mol;
// (water's molecules are polar: there is nothing to choose)
const isPolar = (v) => v.kappa === 'k80' || v.molKind === 'polar';
let answered = false, canLabel = false;                           // the prediction's answer is shown once the paper has been seen drawn to a (+) rod
const CURVE = { foil: '#8fc1ee', paper: '#f0b98a', ground: '#a9d98f' };   // the graphs' points
const GRAIN = 0.1;   // 심화: between the plates of the capacitor one mark stands for this much (nC), as in P-10
const MOLQ = 0.1, LONGEST = 4;   // 심화: the charge of the molecule seen enlarged (nC, its two ends 1 cm apart: a model); the longest field arrow drawn (cm)
const KINDS = [{ id: 'minus', label: '음(−)전하 · 플라스틱 막대' }, { id: 'plus', label: '양(+)전하 · 유리 막대' }];

export default {
  premise: (v, advanced) => (isPaint(v) ? [
    '자동차는 땅과 이어져 있어 전하가 드나들 수 있습니다. 페인트 입자의 수, 크기, 빠르기는 모형이며, 중력과 자동차 둘레의 공기 흐름은 무시합니다',
    v.charged ? `입자는 받는 전기력에 비례한 빠르기로 분무기의 바람과 함께 움직이고, 붙은 뒤에도 전하를 지닌다고 봅니다. 표시 하나는 1 nC이고, 분무기 끝의 전하량은 −${-NOZZLE} nC입니다<br>붙은 입자의 (−)전하와 그 밑에 유도된 (+)전하는 짝을 이루므로 그리지 않았습니다` : '',
  ].filter(Boolean) : isCap(v) ? [
    `극판은 한 변이 ${SIDE} cm, 간격이 ${GAP_D} cm입니다. 전기장은 극판 사이에서 고르다고 보고 가장자리의 휘어짐은 무시합니다. 끼운 것은 극판과 넓이가 같고 가운데에 놓여 있습니다`,
    `표시 하나는 ${GRAIN} nC입니다${v.fill === 'metal' ? '. 금속판은 극판에 닿지 않게 3.5 cm까지만 끼웁니다' : v.fill === 'water' ? '. 물은 얇은 그릇에 담은 순수한 물이며, 3.5 cm까지만 다룹니다' : ''}`,
    v.fill === 'none' ? '' : v.fill === 'metal' ? '금속 속 (+)와 자유 전자는 실제보다 훨씬 적게, 크게 그린 모형입니다' : '분자가 돌아서는 정도는 실제보다 훨씬 크게 그렸습니다',
  ].filter(Boolean) : [
    `대전체의 전하는 막대에 붙어 움직이지 않고, 닿으면 막대 끝 ${CUT} cm의 전하만 ${advanced && isFoil(v) && !inCan(v) && v.hand !== 'off' ? '원통과 손을 거쳐 땅으로' : `${advanced && inCan(v) ? '통' : '원통'}에 ${MOST} nC이 찰 때까지`} 옮겨 간다고 봅니다. 실과 스탠드가 전기장에 주는 영향은 무시합니다`,
    `두 원통은 크기와 질량(${MASS} g)이 같고, 속이 찬 것으로 계산했습니다. 표시 하나는 ${PER} nC입니다`,
    isFoil(v) ? '도체 속 (+)(원자핵과 그에 묶인 전자)와 자유 전자는 실제보다 훨씬 적게, 크게 그린 모형이며, 전자가 옮겨 가는 모습은 눈에 보이도록 느리게 그렸습니다'
      : '분자 안 (+)와 (−)의 중심을 공 두 개로 나타낸 모형이며, 분자가 돌아서는 정도는 실제보다 훨씬 크게 그렸습니다',
    ...(advanced ? [
      `원통은 좌우로만 움직인다고 봅니다${inCan(v) ? '. 금속 통은 움직이지 않으며, 실이 지나는 구멍은 무시합니다' : isFoil(v) && v.hand !== 'off' ? '. 손이 둘레의 전기장에 주는 영향은 무시합니다' : ''}`,
      v.lines ? '전기력선은 단면에서 전기장의 방향만 보여 줍니다. 선 사이의 간격은 전기장의 세기와 맞지 않을 수 있습니다' : '',
      hasMol(v) ? `크게 본 분자는 ${isPolar(v) ? '1 cm 떨어진 ' : ''}두 전하 ±${MOLQ} nC으로 나타낸 모형입니다. ${isPolar(v) ? '' : '벌어진 거리는 전기장에 비례하고, '}두 전하는 대전체의 전기장만 받는다고 보며, 열운동은 무시합니다` : '',
    ].filter(Boolean) : []),
  ]).join('<br>'),
  fixedViews: VIEWS,
  camera: { target: [0.3, 1.45, 0], r: 6, theta: 0, phi: 1.4, rMax: 30 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'near', options: [{ id: 'near', label: '가까이 가져가기' }, { id: 'paint', label: '자동차 도색' }, { id: 'cap', label: '축전기 속 유전체', advanced: true }] },
      { id: 'obj', label: '물체', kind: 'choice', value: 'foil', options: [{ id: 'foil', label: '은박 원통 (도체)' }, { id: 'paper', label: '종이 원통 (부도체)' }], when: isNear },
      { id: 'kappa', label: '부도체의 유전 상수', kind: 'choice', value: 'k35', options: Object.entries(KAPPAS).map(([id, one]) => ({ id, label: `${one.k} (${one.name})` })), advanced: true, when: (v) => isNear(v) && !isFoil(v) },
      { id: 'rodSign', label: '대전체의 전하의 종류', kind: 'choice', value: 'minus', options: KINDS, when: isNear },
      { id: 'rodQ', label: '대전체의 전하량', kind: 'slider', min: 10, max: 50, step: 10, value: 30, unit: ' nC', when: isNear },
      { id: 'hand', label: '손으로 만지기 (접지)', kind: 'choice', value: 'off', options: [{ id: 'off', label: '손을 뗌' }, { id: 'far', label: '먼 쪽 만지기' }, { id: 'near', label: '가까운 쪽 만지기' }], advanced: true, when: (v) => isNear(v) && isFoil(v) && !inCan(v) },
      { id: 'can', label: '금속 통 씌우기', kind: 'toggle', advanced: true, when: isNear },
      { id: 'hold', label: '원통 붙잡아 두기', kind: 'toggle', when: (v) => isNear(v) && !inCan(v) },
      { id: 'rub', label: '막대를 다시 문지르기', kind: 'action', when: isNear },
      { id: 'charged', label: '페인트 입자 대전시키기', kind: 'toggle', value: true, when: isPaint },
      { id: 'gunAt', label: '분무기의 자리', kind: 'choice', value: 'side', options: ['front', 'top', 'side'].map((id) => ({ id, label: `자동차의 ${GUN_AT[id]}` })), when: isPaint },
      { id: 'fill', label: '극판 사이에 끼우는 것', kind: 'choice', value: 'paper', options: Object.entries(SLABS).map(([id, one]) => ({ id, label: id === 'none' ? '없음 (공기)' : id === 'metal' ? '금속판 (도체)' : `${one.name} (유전 상수 ${one.k})` })), advanced: true, when: isCap },
      { id: 'thick', label: '끼운 것의 두께', kind: 'slider', min: 1, max: (v) => SLABS[v.fill]?.most || 4, step: 0.5, digits: 1, value: 2, unit: ' cm', advanced: true, when: hasSlab },
      { id: 'supply', label: `전원 연결 (${SUPPLY} V)`, kind: 'toggle', value: true, advanced: true, when: isCap },
    ],
    graph: [{ id: 'curve', label: '전기력–거리', kind: 'graph', picture: 'curve', tall: true, when: isNear }, { id: 'curveQ', label: '유도 전하량–거리', kind: 'graph', picture: 'curveQ', tall: true, advanced: true, when: isNear }, { id: 'curveC', label: '전기 용량–두께', kind: 'graph', picture: 'curveC', tall: true, advanced: true, when: isCap }],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle', when: (v) => !isCap(v) }],
    layers: [
      { id: 'look', label: '전하 보기', kind: 'choice', value: 'all', options: [{ id: 'all', label: '모든 전하' }, { id: 'net', label: '남는 전하만' }], when: isNear },
      { id: 'follow', label: '전하 하나 따라가기', kind: 'toggle', when: (v) => isNear(v) && v.look === 'all' },
      { id: 'forces', label: '힘 화살표', kind: 'toggle', value: true, when: isNear },
      { id: 'measure', label: '화살표의 길이', kind: 'choice', value: 'f50', options: [[10, '0.01'], [50, '0.05'], [200, '0.2'], [1000, '1']].map(([id, x]) => ({ id: `f${id}`, label: `1 cm에 ${x} mN` })), when: (v) => isNear(v) && v.forces },
      { id: 'field', label: '전기장 화살표', kind: 'toggle', advanced: true, when: isNear },
      { id: 'fieldOf', label: '어떤 전기장', kind: 'choice', value: 'all', options: [{ id: 'all', label: '모두 합한 전기장' }, { id: 'rod', label: '대전체가 만드는 전기장' }, { id: 'made', get label() { return `${canLabel ? '금속 통' : '원통'}의 전하가 만드는 전기장`; } }], advanced: true, when: (v) => isNear(v) && v.field },
      { id: 'fieldScale', label: '전기장 화살표의 길이', kind: 'choice', value: 'e10', options: [[2, '2,000'], [10, '10,000'], [50, '50,000']].map(([id, x]) => ({ id: `e${id}`, label: `1 cm에 ${x} N/C` })), advanced: true, when: (v) => isNear(v) && v.field },
      { id: 'lines', label: '전기력선', kind: 'toggle', advanced: true, when: isNear },
      { id: 'mol', label: '분자 하나 크게 보기', kind: 'toggle', advanced: true, when: (v) => isNear(v) && !isFoil(v) },
      { id: 'molKind', label: '분자의 종류', kind: 'choice', value: 'polar', options: [{ id: 'polar', label: '극성 분자' }, { id: 'non', label: '무극성 분자' }], advanced: true, when: (v) => hasMol(v) && v.kappa !== 'k80' },
      { id: 'molAt', label: '분자의 자리', kind: 'choice', value: 'near', options: [{ id: 'near', label: '가까운 쪽 끝' }, { id: 'far', label: '먼 쪽 끝' }], advanced: true, when: hasMol },
      { id: 'molScale', label: '분자가 받는 힘 화살표의 길이', kind: 'choice', value: 'm10', options: [[2, '0.2'], [10, '1'], [50, '5']].map(([id, x]) => ({ id: `m${id}`, label: `1 cm에 ${x} μN` })), advanced: true, when: hasMol },
      { id: 'molTurn', label: '분자를 옆으로 돌려놓기', kind: 'action', advanced: true, when: (v) => hasMol(v) && isPolar(v) },
      { id: 'marks', label: '전하 보기', kind: 'toggle', value: true, when: (v) => isPaint(v) && v.charged },
      { id: 'fieldC', label: '전기장 화살표', kind: 'toggle', value: true, advanced: true, when: isCap },
      { id: 'scaleC', label: '전기장 화살표의 길이', kind: 'choice', value: 'c5', options: [[5, '5,000'], [20, '20,000'], [100, '100,000']].map(([id, x]) => ({ id: `c${id}`, label: `1 cm에 ${x} N/C` })), advanced: true, when: (v) => isCap(v) && v.fieldC },
      { id: 'gapOn', label: '거리', kind: 'toggle', value: true, when: isNear },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'guess1', label: '예측: (+)막대와 종이 원통', kind: 'choice', value: '', when: isNear,
        options: [{ id: 'pull', get label() { return answered ? '끌려온다 (결과)' : '끌려온다'; } }, { id: 'push', label: '밀려난다' }, { id: 'none', label: '움직이지 않는다' }] },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isNear },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isNear,
        text: '대전체를 옮기며 "지금 값 기록"을 누르면 한 줄씩 적습니다. 가까운 쪽 전하량은 원통 전체의 전하량이 0일 때만 적습니다.',
        columns: [{ label: '원통' }, { label: '대전체', unit: 'nC' }, { label: '거리', unit: 'cm' }, { label: '가까운 쪽 전하량', unit: 'nC', result: true }, { label: '원통 전체의 전하량', unit: 'nC', result: true }, { label: '원통이 받는 전기력', unit: 'mN', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isNear,
        text: '① "원통 붙잡아 두기"를 켜고 대전체를 원통에 천천히 가까이 해 보세요. 가까운 쪽과 먼 쪽에는 어떤 전하가 남나요? 원통 전체의 전하량은 얼마인가요?<br>② 대전체의 전하를 양(+)으로 바꾸어 보세요. 은박 원통 속에서 움직이는 것은 무엇이고 어느 쪽으로 가나요? 먼 쪽의 (+)는 어떻게 생겼나요?<br>③ 가까운 쪽 전하와 먼 쪽 전하는 전하량의 크기가 같은데, 받는 힘의 크기는 왜 다른가요?<br>④ 은박 원통과 종이 원통을 같은 거리에서 비교해 보세요. 어느 쪽이 더 세게 끌려오나요? "전하 하나 따라가기"를 켜면 두 원통 속 전하의 움직임은 어떻게 다른가요?<br>⑤ 붙잡아 두기를 끄고 대전체를 원통에 닿게 해 보세요. 원통은 어떻게 움직이나요? 대전체와 원통 전체의 전하량은 각각 어떻게 바뀌었나요?<br>⑥ 닿은 뒤 은박 원통과 종이 원통에서 옮겨 온 전하는 각각 어디에 있나요?<br>⑦ 비닐 랩이 그릇에 달라붙는 까닭을 이 장면으로 설명해 보세요.' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isNear,
        text: '① 은박 원통에 대전체를 가까이 한 채 손으로 만졌다가 손을 떼고, 그다음 대전체를 치워 보세요. 원통에는 어떤 전하가 남나요? 만지는 쪽을 바꾸면 달라지나요?<br>② 은박 원통에서 "대전체가 만드는 전기장"과 "원통의 전하가 만드는 전기장"을 차례로 보세요. 원통 속에서 둘을 합하면 얼마인가요? 이때 자유 전자는 왜 더 옮겨 가지 않을까요?<br>③ 종이 원통에서도 보세요. 종이 속의 전기장은 왜 0이 되지 않을까요?<br>④ 금속 통을 씌우고 대전체를 통에 닿게까지 해 보세요. 통 안의 원통은 어떻게 되나요? 번개가 칠 때 자동차 안이 안전한 까닭, 고압선을 다루는 사람이 금속 실을 넣은 옷을 입는 까닭을 설명해 보세요.<br>⑤ 부도체의 유전 상수를 3.5, 4.7, 80으로 바꾸어 가까운 쪽 전하량을 비교해 보세요. 유전 상수가 클수록 어떤 물체와 비슷해지나요?<br>⑥ 분자 하나를 크게 보고 옆으로 돌려놓아 보세요. 두 힘은 분자를 어떻게 돌리나요? 다 돌아선 뒤에도 분자가 대전체 쪽으로 힘을 받는 까닭은 무엇인가요? 대전체를 멀리하면 이 힘은 어떻게 되나요?' },
      { id: 'rec2', label: '칠한 결과 기록', kind: 'action', when: isPaint },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isPaint,
        text: `페인트 입자 ${SHOTS}개를 다 뿜은 뒤 "칠한 결과 기록"을 누르면 한 줄씩 적습니다.`,
        columns: [{ label: '입자' }, { label: '분무기' }, { label: '붙은 입자', unit: '%', result: true }, { label: '뿜은 쪽', unit: '개/100 cm²', result: true }, { label: '반대쪽', unit: '개/100 cm²', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isPaint,
        text: '① 뿜기 전에 자동차의 표면을 보세요. 어느 쪽에 어떤 전하가 유도되어 있나요? 분무기를 끌어 옮기면 어떻게 달라지나요?<br>② "페인트 입자 대전시키기"를 끄고 뿜은 결과와 켜고 뿜은 결과를 기록해 비교해 보세요. 빗나가는 입자의 수와 반대쪽 면에 칠해진 양은 어떻게 다른가요?<br>③ 대전된 입자는 왜 분무기의 반대쪽 면까지 가서 붙을까요?<br>④ 페인트 입자들은 모두 같은 종류의 전하를 띱니다. 입자끼리는 서로 어떤 힘을 작용하며, 이 힘은 페인트가 뭉치지 않는 데 어떤 도움이 될까요?<br>⑤ 자동차처럼 평평하지 않은 물체의 표면을 고르게 칠할 수 있는 까닭을 정전기 유도로 설명해 보세요.<br>⑥ 뿜는 동안 분무기를 자동차 둘레로 끌어 옮겨 보세요. 대전시켰을 때와 대전시키지 않았을 때, 빈 곳 없이 칠하려면 분무기를 얼마나 움직여야 하나요?' },
      { id: 'rec3', label: '지금 값 기록', kind: 'action', advanced: true, when: isCap },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isCap,
        text: '끼우는 것이나 두께를 바꾸며 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '끼운 것' }, { label: '두께', unit: 'cm' }, { label: '전압', unit: 'V' }, { label: '극판의 전하량', unit: 'nC', result: true }, { label: '전기 용량', unit: 'pF', result: true }, { label: '끼운 것 속의 전기장', unit: 'N/C', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', advanced: true, when: isCap,
        text: '① 전원을 연결한 채 종이를 넣었다 빼 보세요. 극판의 전하량은 어떻게 달라지나요? 종이의 위아래 면에는 왜 전하가 나타나나요?<br>② 종이 속의 전기장은 공기 틈의 전기장보다 왜 약한가요? 유전 상수가 큰 유리로 바꾸면 어떻게 되나요?<br>③ 전원을 끊고 종이를 넣었다 빼 보세요. 극판의 전하량과 전압 가운데 무엇이 그대로이고 무엇이 달라지나요? 전기 용량은 전원을 연결했을 때와 다른가요?<br>④ 종이를 4 cm로 하여 극판 사이를 가득 채워 보세요. 전기 용량은 빈 축전기의 몇 배인가요?<br>⑤ 금속판 속의 전기장은 얼마인가요? 같은 두께의 물을 넣을 때와 전기 용량이 거의 같은 까닭은 무엇일까요?' },
    ],
  },

  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('정전기 유도와 유전 분극', 60, 96);
    g.font = '44px Georgia, serif'; g.fillText('도체: 자유 전자가 이동', 70, 200); g.fillText('부도체: 분자 속 전하가 재배열', 70, 290);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true; answered = canLabel = false;
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, cameraMoved } = S, near = () => isNear(ctx.values), capacitor = () => isCap(ctx.values);
    const vals = () => ctx.values;
    const X0 = -1.0, Y0 = 1.3;                                  // the middle of the cylinder at rest (scene units: 10 cm)
    const RINGS = ringsOf(LEN, RAD), bodies = {}, sides = {};
    const adv = () => ctx.advanced, kappaNow = () => (isFoil(vals()) ? Infinity : adv() ? KAPPAS[vals().kappa].k : KAPPA), stuff = () => KAPPAS[adv() ? vals().kappa : 'k35'].name;   // (stuff: what the insulator is made of)
    const bodyNow = () => (bodies[kappaNow()] ||= bodyOf(RINGS, kappaNow())), sideNow = () => (sides[kappaNow()] ||= sideOf(bodyNow()));   // (sideNow: only once the rod has left the axis)
    // 심화: what the rod comes up against: the cylinder, or the can over it (which stays where it is)
    const canOn = () => adv() && inCan(vals()), handOn = () => adv() && isFoil(vals()) && !canOn() && vals().hand !== 'off';
    const shells2 = { cyl: { rings: RINGS, half: LEN / 2, a: LEN / 2 - FIL, b: RAD - FIL, fil: FIL } };
    function shell() { if (!canOn()) return shells2.cyl; if (!shells2.can) { const rings = ringsOf(CAN.len, CAN.rad, CAN.fil); shells2.can = { rings, half: CAN.len / 2, a: CAN.len / 2 - CAN.fil, b: CAN.rad - CAN.fil, fil: CAN.fil, body: bodyOf(rings, Infinity) }; } return shells2.can; }
    // from the outline of a rounded cylinder (its own frame, cm): how far outside (x, y) is, and the outward normal there
    function outside(one, x, y) {
      const qx = Math.abs(x) - one.a, qy = Math.abs(y) - one.b, ox = Math.max(0, qx), oy = Math.max(0, qy), d = Math.hypot(ox, oy);
      const n = d > 1e-9 ? [ox / d, oy / d] : qx - one.fil > qy - one.fil ? [1, 0] : [0, 1];
      return { d: d + Math.min(0, Math.max(qx, qy)) - one.fil, n: [n[0] * (x < 0 ? -1 : 1), n[1] * (y < 0 ? -1 : 1)] };
    }
    const M = { stand: mat(0x3a4057), rodDark: mat(0x23262d, { roughness: 0.55 }), glass: mat(0xcfe6ee, { roughness: 0.15, transparent: true, opacity: 0.55 }), grip: mat(0x8a5a35) };

    // ====================================== state ======================================
    const st = {
      tip: LEN / 2 + GAP0, y: 0,      // the rod's tip, from the middle of the cylinder at rest (cm); y: above its axis (심화)
      can: 0,                         // the can's whole charge
      s: 0, v: 0,                     // the cylinder's swing: how far toward the rod (cm), and how fast
      rod: [],                        // the charge of each of the rod's rings (nC)
      total: 0, free: RINGS.map(() => 0),   // what touching has put on the cylinder: its whole charge (foil), on each ring (paper)
      touching: false, fly: null,     // a touch's charges on their way: { t, q, n } (s since the touch, nC, marks)
      demo: false, calm: 0,
    };
    const sign = () => (vals().rodSign === 'minus' ? -1 : 1);
    const rub = () => { st.touching = false; st.fly = null; st.rod = Array.from({ length: ROD_RINGS }, () => sign() * vals().rodQ / ROD_RINGS); };
    const rodLeft = () => st.rod.reduce((s, x) => s + x, 0);
    // Off the axis the rod leans: level before the cylinder's end, up to 45° over its side. way: the direction from its tip
    // along it; ball: the middle of its round tip; n: from the cylinder toward it.
    const middle = () => (canOn() ? 0 : st.s);
    function rodAt() {
      if (!st.y) return { way: [1, 0], n: [1, 0], gap: st.tip - middle() - shell().half };
      const one = shell(), x = st.tip - middle(), up = outside(one, x, st.y).n, lean = Math.min(1, Math.atan2(up[1], up[0]) / (Math.PI / 2)) * Math.PI / 4, way = [Math.cos(lean), Math.sin(lean)];
      const out = outside(one, x + ROD_R * way[0], st.y + ROD_R * way[1]); return { way, n: out.n, gap: out.d - ROD_R };
    }
    const gap = () => rodAt().gap;
    // the rod's charge as points, four round each of its rings (frame: the middle of the cylinder or the can)
    function rodPoints() {
      const { way: [c, s] } = rodAt(), x = st.tip - middle(), out = [];
      st.rod.forEach((q, k) => { if (!q) return; const t = (k + 0.5) * CHARGED / ROD_RINGS; for (let j = 0; j < 4; j++) { const b = (j + 0.5) / 4 * TAU, u = ROD_R * Math.cos(b); out.push({ x: x + c * t - s * u, y: st.y + s * t + c * u, z: ROD_R * Math.sin(b), q: q / 4 }); } });
      return out;
    }
    const newBody = () => { st.total = st.can = 0; st.free = RINGS.map(() => 0); st.freeC = null; st.spots = []; st.s = st.v = 0; st.touching = false; st.fly = null; };
    rub();
    let now = null;   // the last working out: { q, c, f, v, list, reach, can }: each ring's charge (c: its parts round the axis, off the axis only), the forces along the axis (v: as arrows [x, y]); can: the same of the can
    const NONE = { all: 0, plus: 0, minus: 0, qp: 0, qm: 0 };
    function chargeOn(one, side, how) {   // one: a body; side(): its equations for the rod off the axis
      if (!st.y) { const list = rodRings(st.tip - middle(), st.rod), { q } = one.charge(list, how), f = forceOn(one.rings, q, list); return { q, c: null, f, list, v: { all: [f.all, 0], plus: [f.plus, 0], minus: [f.minus, 0] } }; }
      const reach = reachOf(one.rings, rodPoints()), { q, c } = side().charge(reach, how), v = forcesOn(one.rings, q, c, reach);
      return { q, c, v, list: null, f: { all: v.all[0], plus: v.plus[0], minus: v.minus[0], qp: v.qp, qm: v.qm } };
    }
    function solve() {
      if (canOn()) {   // inside a closed metal can the field is 0 whatever is outside: nothing is induced on the cylinder
        const one = shell(); now = { q: RINGS.map(() => 0), c: null, f: { ...NONE }, list: [], v: { all: [0, 0], plus: [0, 0], minus: [0, 0] }, can: chargeOn(one.body, () => (one.side ||= sideOf(one.body)), { total: st.can }) };
        return now;
      }
      const foil = isFoil(vals());
      now = chargeOn(bodyNow(), sideNow, foil ? (handOn() ? { grounded: true } : { total: st.total }) : { free: st.free, freeC: st.freeC });
      if (handOn()) { const q = now.q.reduce((s, x) => s + x, 0); hand.goal += (q - st.total) / PER; st.total = q; }   // (as many electrons out through the hand as the charge has grown)
      return now;
    }
    const hand = { goal: 0, run: 0 };   // the electrons that have gone out through the hand, and as many as have been drawn going

    // ====================================== the stand, the threads, the cylinder, the rod ======================================
    const rig = new T.Group(); world.add(rig);
    // the stand beyond the far end: a post and a bar along the axis that the threads hang from (the post stands behind the axis: a
    // cylinder pushed that way goes past in front of it)
    const TOP = Y0 + (RAD + THREAD) / 10, POST_X = X0 - LEN / 20 - 0.5, POST_Z = -0.55;
    add(rig, box(0.9, 0.08, 1.2), M.stand, POST_X - 0.1, 0.04, POST_Z); add(rig, cyl(0.05, 0.05, TOP + 0.1, 14), M.stand, POST_X, (TOP + 0.1) / 2, POST_Z);
    const BAR = X0 + LEN / 20 + 0.1 - POST_X; add(rig, cyl(0.035, 0.035, BAR, 12), M.stand, POST_X + BAR / 2, TOP, 0).rotation.z = Math.PI / 2;
    add(rig, box(0.12, 0.12, 0.12 - POST_Z), M.stand, POST_X, TOP, POST_Z / 2);
    const threadMat = new T.LineBasicMaterial({ color: 0xf4f1e8 }), threads = [-1, 1].map(() => { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]); const l = new T.Line(g, threadMat); rig.add(l); return l; });
    const hangX = LEN / 2 - 1.5;   // the threads are tied 1.5 cm from the ends

    // the cylinder: its back half, a faint front half, and the face of the cut through the axis (where the charges are drawn)
    const body = new T.Group(); rig.add(body);
    const outline = []; for (let i = 0; i <= 120; i++) { const [x, r] = RINGS.at(i / 120 * RINGS.total); outline.push(new T.Vector2(x / 10, r / 10)); }
    const turned = new T.LatheGeometry(outline.map((p) => new T.Vector2(p.y, p.x)), 48, 0, Math.PI).rotateZ(-Math.PI / 2);   // (round the x axis, the back half)
    const shells = {
      foil: { back: mat(0xc9ced6, { roughness: 0.45, metalness: 0.35, side: T.DoubleSide }), face: 0xe4e7ec },
      paper: { back: mat(0xf1ece0, { roughness: 0.95, side: T.DoubleSide }), face: 0xfbf7ec },
    };
    const back = add(body, turned.clone().rotateX(Math.PI / 2), shells.foil.back, 0, 0, 0);   // (z ≤ 0)
    const front = add(body, turned.clone().rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xb8c0cc, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide }), 0, 0, 0, false, false);
    front.renderOrder = 6;
    const faceShape = new T.Shape(); outline.forEach((p, i) => (i ? faceShape.lineTo(p.x, p.y) : faceShape.moveTo(p.x, p.y))); for (let i = outline.length - 1; i >= 0; i--) faceShape.lineTo(outline[i].x, -outline[i].y);
    const faceMat = new T.MeshStandardMaterial({ color: shells.foil.face, roughness: 1 });
    add(body, new T.ShapeGeometry(faceShape), faceMat, 0, 0, 0, false, true);
    const rim = new T.Line(new T.BufferGeometry().setFromPoints([...outline.map((p) => new T.Vector3(p.x, p.y, 0.002)), ...[...outline].reverse().map((p) => new T.Vector3(p.x, -p.y, 0.002)), new T.Vector3(outline[0].x, outline[0].y, 0.002)]), new T.LineBasicMaterial({ color: 0x5d6475 }));
    body.add(rim);

    // the rod: lying along the axis, its tip toward the cylinder; the charge is on the front 10 cm
    const rodG = new T.Group(); rig.add(rodG);
    const rodBody = add(rodG, cyl(ROD_R / 10, ROD_R / 10, (ROD_LONG - ROD_R) / 10, 24), M.rodDark, (ROD_LONG + ROD_R) / 20, 0, 0); rodBody.rotation.z = Math.PI / 2;
    const rodCap = add(rodG, new T.SphereGeometry(ROD_R / 10, 20, 12, 0, TAU, 0, Math.PI / 2), M.rodDark, ROD_R / 10, 0, 0); rodCap.rotation.z = Math.PI / 2;
    add(rodG, cyl(ROD_R / 10 + 0.012, ROD_R / 10 + 0.012, 0.8, 20), M.grip, ROD_LONG / 10 - 0.4, 0, 0).rotation.z = Math.PI / 2;

    // 심화: a finger, joined to the ground through the hand, on the cylinder's top; the can with its front half faint and its marks
    const HAND = 4.6, handG = new T.Group(); rig.add(handG);
    const fleshy = mat(0xe3ac84, { roughness: 0.85 }), finger = new T.Group(); handG.add(finger); finger.rotation.z = -0.5;
    add(finger, new T.SphereGeometry(0.075, 20, 14), fleshy, 0, 0.07, 0); add(finger, cyl(0.085, 0.075, 0.55, 20), fleshy, 0, 0.345, 0); add(finger, new T.SphereGeometry(0.085, 20, 14), fleshy, 0, 0.62, 0); add(finger, cyl(0.12, 0.085, 0.3, 20), fleshy, 0, 0.77, 0);
    add(finger, box(0.07, 0.09, 0.012), mat(0xf3cdb0), 0, 0.1, 0.072, false);
    const canG = new T.Group(); rig.add(canG); canG.position.set(X0, Y0, 0); let canMade = null;
    function makeCan() {
      const { rings } = shell(), out = Array.from({ length: 121 }, (_, i) => rings.at(i / 120 * rings.total)).map(([x, r]) => [x / 10, r / 10]);
      const half = new T.LatheGeometry(out.map(([x, r]) => new T.Vector2(r, x)), 48, 0, Math.PI).rotateZ(-Math.PI / 2);
      add(canG, half.clone().rotateX(Math.PI / 2), mat(0xaab4c4, { roughness: 0.4, metalness: 0.45, side: T.DoubleSide }), 0, 0, 0, false, true);
      add(canG, half.clone().rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x9fb0c8, transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide }), 0, 0, 0, false, false).renderOrder = 6;
      // the cut edge of its wall
      const edge = new T.Shape(), inner = new T.Path(), ring = (path, k) => { const pts = [...out.map(([x, r]) => [x, r]), ...[...out].reverse().map(([x, r]) => [x, -r])]; pts.forEach(([x, y], i) => { const a = x * k[0], b = y * k[1]; if (i) path.lineTo(a, b); else path.moveTo(a, b); }); };
      ring(edge, [1, 1]); ring(inner, [1 - 0.07 / 1.1, 1 - 0.07 / 0.5]); edge.holes.push(inner);
      add(canG, new T.ShapeGeometry(edge), mat(0x6c778c, { roughness: 0.6 }), 0, 0, 0.002, false, false);
      canMade = { plus: [], minus: [] };
    }

    // ====================================== the marks ======================================
    const signTex = (fill, plus) => kit.canvasTexture(64, 64, (g) => {
      g.fillStyle = fill; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(14, 28, 36, 8); if (plus) g.fillRect(28, 14, 8, 36);
    });
    const TEX = { plus: signTex(RED, true), minus: signTex(BLUE, false) };
    const flat = (tex, size) => { const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.renderOrder = 7; return m; };
    const sprite = (tex, size) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); m.scale.set(size, size, 1); m.renderOrder = 8; return m; };
    const markLayer = new T.Group(); markLayer.position.z = 0.004; body.add(markLayer);
    const ION = 0.056, ELEC = 0.047;   // the marks' sizes (scene units)

    // Points along the outline of the section, a little inside it. u: from 0 (middle of the far end) over the top to 1 (middle
    // of the near end), then on along the bottom back to 2 → [x, y] in cm on the face.
    const inset = (u, depth) => { const top = u <= 1, s = (top ? u : 2 - u) * RINGS.total, [x, r, nx, nr] = RINGS.at(s); return [x - nx * depth, (top ? 1 : -1) * (r - nr * depth)]; };
    const SKIN = 0.42, STEP_SKIN = 0.68;   // the outer row of (+): how far inside, and how far apart (cm)
    const skinN = Math.round(2 * RINGS.total / STEP_SKIN), skinU = Array.from({ length: skinN }, (_, i) => (i + 0.5) * 2 / skinN);
    // the conductor: (+) fixed in a grid and in a row round the outline; one electron beside each when it is neutral
    const ions = [];
    for (const u of skinU) ions.push({ p: inset(u, SKIN), u, skin: true });
    for (let x = -LEN / 2 + 1.3; x <= LEN / 2 - 1.29; x += 1.1) for (const y of [-1.1, 0, 1.1]) ions.push({ p: [x, y], skin: false });
    for (const ion of ions) if (!ion.skin) { let d = Infinity; for (const one of ions) if (one.skin) { const e = Math.hypot(one.p[0] - ion.p[0], one.p[1] - ion.p[1]); if (e < d) { d = e; ion.u = one.u; } } ion.deep = ion.p[1] === 0 ? 20 : 10; }   // (deep: used only when the outer ones have run out)
    // the places an electron over the number takes: between the outer (+), and a second row within for a full cylinder
    const extra = skinU.map((u) => ({ p: inset(u + 1 / skinN, SKIN + 0.05), u: u + 1 / skinN }));
    for (let i = 0; i < 44; i++) { const u = (i + 0.5) / 22; extra.push({ p: inset(u, 0.95), u, deep: 10 }); }
    for (const one of ions) { one.mesh = flat(TEX.plus, ION); one.mesh.position.set(one.p[0] / 10, one.p[1] / 10, 0); markLayer.add(one.mesh); }
    const PAIR = [0.2, -0.2];   // an electron beside its (+)
    // a place for an electron: { p, u, inner, extra } — beside an (+) (inner: one inside, not of the outer row) or between two
    // outer (+) (extra: an electron over the number)
    for (const ion of ions) ion.place = { p: [ion.p[0] + PAIR[0], ion.p[1] + PAIR[1]], u: ion.u, inner: !ion.skin, extra: false };
    for (const one of extra) one.place = { p: one.p, u: one.u, inner: false, extra: true };
    // an electron: where it is drawn (p) and the place it is going to (at)
    const electrons = [];
    const newElectron = (at, p = at.p) => { const e = { p: [...p], at, mesh: flat(TEX.minus, ELEC) }; markLayer.add(e.mesh); electrons.push(e); return e; };
    for (const ion of ions) newElectron(ion.place);
    // bare: the (+) left without an electron.  crowd: the places between them that an electron over the number takes.
    // placedAgo: s since the electrons were last given new places
    let bare = new Set(), crowd = new Set(), placedAgo = 9;

    // the dielectric: molecules, a bubble with (+) and (−) in it, each with its own way at rest
    const molTex = kit.canvasTexture(128, 64, (g) => {
      g.fillStyle = 'rgba(245, 222, 150, 0.85)'; g.strokeStyle = 'rgba(150, 120, 60, 0.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(64, 32, 60, 28, 0, 0, TAU); g.fill(); g.stroke();
      const ball = (x, fill, plus) => { g.fillStyle = fill; g.beginPath(); g.arc(x, 32, 17, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 10, 29, 20, 6); if (plus) g.fillRect(x - 3, 22, 6, 20); };
      ball(36, BLUE, false); ball(92, RED, true);   // (+) on the right: the way the molecule points is the way from (−) to (+)
    });
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const molecules = [];
    for (let x = -LEN / 2 + 1.2; x <= LEN / 2 - 1.19; x += 1.35) for (const y of [-1.3, 0, 1.3]) {
      const m = new T.Mesh(new T.PlaneGeometry(0.11, 0.055), new T.MeshBasicMaterial({ map: molTex, transparent: true, depthWrite: false })); m.renderOrder = 7;
      m.position.set(x / 10, y / 10, 0); markLayer.add(m); molecules.push({ p: [x, y], rest: rnd() * TAU, way: 0, mesh: m, phase: rnd() * TAU });
    }
    for (const one of molecules) one.way = one.rest;
    const boundMarks = { plus: [], minus: [] };   // the dielectric's charge at its surface (남는 전하만), and the free charge put on it
    const poolOf = (list, tex, size, order = 7) => (n) => { while (list.length < n) { const m = flat(tex, size); m.renderOrder = order; markLayer.add(m); list.push(m); } list.forEach((m, i) => { m.visible = i < n; }); return list; };
    const boundPlus = poolOf(boundMarks.plus, TEX.plus, ELEC), boundMinus = poolOf(boundMarks.minus, TEX.minus, ELEC);
    const freePool = { plus: [], minus: [] }, freeOf = (s) => poolOf(freePool[s > 0 ? 'plus' : 'minus'], s > 0 ? TEX.plus : TEX.minus, ELEC, 8);
    // the rod's marks: on its surface, turned to the front
    const rodMarks = [];
    for (let k = 0; k < ROD_RINGS; k++) for (let j = 0; j < 10; j++) {
      const m = sprite(TEX.minus, 0.042); rodG.add(m); rodMarks.push({ m, k, j });
    }
    function placeRodMark(one, n) {   // n marks on its ring, evenly over the front
      const a = (n > 1 ? (one.j / (n - 1) - 0.5) * 2.5 * Math.min(1, n / 5) : 0) + (one.k % 2 ? 0.07 : -0.07);
      one.m.position.set(((one.k + 0.5) * CHARGED / ROD_RINGS) / 10, ROD_R / 10 * Math.sin(a) * 1.05, ROD_R / 10 * Math.cos(a) * 1.05);
    }
    // the electrons of a touch on their way between the rod's front and the cylinder's near end
    const flyers = Array.from({ length: Math.round(MOST / PER) }, () => { const m = sprite(TEX.minus, 0.042); m.visible = false; rig.add(m); return m; });
    const handMarks = Array.from({ length: 7 }, () => { const m = sprite(TEX.minus, 0.05); m.material.depthTest = false; finger.add(m); return m; });   // (electrons on their way through the finger)
    // following one: a gold ring round it and the way it has come
    const ringTex = kit.canvasTexture(64, 64, (g) => { g.strokeStyle = '#f0c34c'; g.lineWidth = 7; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); });
    const goldRing = flat(ringTex, 0.085); goldRing.renderOrder = 9; markLayer.add(goldRing);
    const TRAIL = 400, trail = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x9a6200, transparent: true, opacity: 0.85, depthWrite: false }), TRAIL); trail.renderOrder = 8; trail.frustumCulled = false; markLayer.add(trail);
    const strip = new T.Object3D();
    function drawTrail(pts) {   // a strip from each place to the next
      trail.count = Math.max(0, pts.length - 1);
      for (let i = 0; i < trail.count; i++) {
        const [ax, ay] = pts[i], [cx, cy] = pts[i + 1], long = Math.hypot(cx - ax, cy - ay);
        strip.position.set((ax + cx) / 20, (ay + cy) / 20, 0.0015); strip.rotation.z = Math.atan2(cy - ay, cx - ax); strip.scale.set(long / 10 + 0.004, 0.009, 1); strip.updateMatrix(); trail.setMatrixAt(i, strip.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;
    }
    const followed = { pts: [], since: 0, e: null, mol: null };

    // ---------- 심화: the field on the upright plane through the axis ----------
    // What makes it: the rod (points) and the charge of the cylinder, or of the can; in the middle's frame. Inside a conductor
    // (or the can) the two add up to exactly 0, so there the second is the first turned round.
    const ELINE = 0x24345c, AT_Z = 0.07;
    function sources() {
      const one = shell(), from = canOn() ? now.can : now, pts = rodPoints(), w = spread(one.rings, from.q, from.c), metal = canOn() || isFoil(vals());
      const rod = (x, y) => fieldFrom(pts, x, y), made = (x, y, soft = 0) => { if (metal && outside(one, x, y).d < 0) { const [a, b] = rod(x, y); return [-a, -b]; } return fieldBy(one.rings, w, x, y, soft); };
      return { one, metal, rod, made, all: (x, y, soft) => { if (metal && outside(one, x, y).d < 0) return [0, 0]; const a = rod(x, y), b = made(x, y, soft); return [a[0] + b[0], a[1] + b[1]]; } };
    }
    const strips = (color, count, order, geo = new T.PlaneGeometry(1, 1), map = null) => { const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color, map, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide }), count); m.renderOrder = order; m.frustumCulled = false; m.count = 0; rig.add(m); return m; };
    const headGeo = new T.BufferGeometry(); headGeo.setAttribute('position', new T.Float32BufferAttribute([0, -0.045, 0, 0.11, 0, 0, 0, 0.045, 0], 3));
    const blank = kit.canvasTexture(64, 64, (g) => { g.strokeStyle = 'rgba(36, 52, 92, 0.55)'; g.lineWidth = 4; for (let i = -64; i < 64; i += 16) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 64, 0); g.stroke(); } });
    const darts = { shafts: strips(ELINE, 400, 9), heads: strips(ELINE, 400, 9, headGeo), blanks: strips(0xffffff, 400, 8, new T.PlaneGeometry(1, 1), blank) }, rays = { path: strips(ELINE, 6000, 8), heads: strips(ELINE, 80, 8, headGeo) };
    // a pale edge round them, so that they are seen before the blackboard too
    const RIM = 0xf3eedf; Object.assign(darts, { edges: strips(RIM, 400, 8), tipEdges: strips(RIM, 400, 8, headGeo) }); Object.assign(rays, { edge: strips(RIM, 6000, 7), headEdges: strips(RIM, 80, 7, headGeo) });
    const layHead = (m, edge, n, x, y, turn, k, wide) => { lay(m, n, x, y, turn, k, wide); const back = 0.016; lay(edge, n, x - Math.cos(turn) * back * 10, y - Math.sin(turn) * back * 10, turn, k + 0.4, wide + 0.45); };
    const lay = (m, n, x, y, turn, sx, sy) => { strip.position.set(X0 + x / 10, Y0 + y / 10, AT_Z); strip.rotation.z = turn; strip.scale.set(sx, sy, 1); strip.updateMatrix(); m.setMatrixAt(n, strip.matrix); };
    const perE = () => Number(vals().fieldScale.slice(1)) * 1000, nearRod = (x, y, far) => { const { way } = rodAt(), dx = x - st.tip, dy = y - st.y, t = Math.min(ROD_LONG, Math.max(ROD_R, dx * way[0] + dy * way[1])); return Math.hypot(dx - t * way[0], dy - t * way[1]) < ROD_R + far; };
    // an arrow at every 2 cm, its tail there, as long as the field is strong; where it would be longer than 4 cm: hatched
    let blanked = false;
    function drawField() {
      const from = sources(), what = vals().fieldOf; let n = 0, b = 0; const unit = 0.1 / perE();
      for (let x = -14; x <= 30; x += 2) for (let y = -10; y <= 12; y += 2) {
        const rx = x - middle(), d = outside(from.one, rx, y).d; if (Math.abs(d) < 0.6 || nearRod(x, y, 0.5)) continue;
        const [ex, ey] = from[what](rx, y), long = Math.hypot(ex, ey) * unit; if (long < 1e-4) continue;
        if (long > LONGEST / 10 + 1e-9) { lay(darts.blanks, b++, x, y, 0, 0.2, 0.2); continue; }
        const k = Math.min(1, long / 0.13), body = long - 0.11 * k, turn = Math.atan2(ey, ex), thin = Math.max(0.5, k);
        lay(darts.shafts, n, x + ex * unit / long * body * 5, y + ey * unit / long * body * 5, turn, body, 0.018 * thin); lay(darts.edges, n, x + ex * unit / long * body * 5, y + ey * unit / long * body * 5, turn, body + 0.014, 0.018 * thin + 0.016); layHead(darts.heads, darts.tipEdges, n++, x + ex * unit / long * body * 10, y + ey * unit / long * body * 10, turn, k, Math.max(0.6, k));
      }
      darts.shafts.count = darts.heads.count = darts.edges.count = darts.tipEdges.count = n; darts.blanks.count = b; blanked = b > 0; for (const m of Object.values(darts)) m.instanceMatrix.needsUpdate = true;
    }
    // lines along the field: from places spread over the rod's charge, and from the side of the conductor that has charge of the
    // rod's kind (about as many for as much charge); they end at a conductor's surface and go on through an insulator
    const SEEDS = [[0, 0], ...[0.6, 1.2, 1.9].flatMap((a) => [[a, 0], [-a, 0]]), ...[1.8, 3.4, 5, 6.6, 8.4].flatMap((t) => [[1, t], [-1, t]])];
    function drawLines() {
      const from = sources(), { one, metal, all } = from, { way } = rodAt(), mid = middle(), along = Math.atan2(way[1], way[0]), starts = []; let n = 0, heads = 0;
      const charge = rodLeft(), kind = Math.sign(charge) || sign();
      if (Math.abs(charge) > 0.5) for (const [a, t] of SEEDS) {
        const r = ROD_R + 0.12, p = t ? [t, a * r] : [ROD_R - r * Math.cos(a), r * Math.sin(a)];
        starts.push([st.tip - mid + p[0] * way[0] - p[1] * way[1], st.y + p[0] * way[1] + p[1] * way[0], t ? [-a * Math.sin(along), a * Math.cos(along)] : [-Math.cos(a + along), -Math.sin(a + along)]]);
      }
      if (metal) {
        const body = canOn() ? now.can : now, q = kind > 0 ? body.f.qp : -body.f.qm;
        for (const u of shareAll(body, one.rings, kind, Math.min(14, (st.y ? 1 : 2) * Math.round(SEEDS.length * q / Math.max(10, Math.abs(charge)) / (st.y ? 1 : 2))))) { const [x, r, nx, nr] = one.rings.at((u <= 1 ? u : 2 - u) * one.rings.total), up = u <= 1 ? 1 : -1; starts.push([x + nx * 0.1, up * (r + nr * 0.1), [nx, up * nr]]); }
      }
      const STEP_L = 0.35;
      for (const [x0, y0, out] of starts) {
        let x = x0, y = y0; const [a0, b0] = all(x, y, 0.1), way0 = Math.sign(a0 * out[0] + b0 * out[1]) || 1, path = [[x, y]];
        const dir = (px, py) => {   // (close over a conductor the line stands straight on its surface)
          const [a, b] = all(px, py, 0.1), e = Math.hypot(a, b) || 1; let vx = way0 * a / e, vy = way0 * b / e;
          if (metal) { const o = outside(one, px, py), k = 1 - o.d / 0.7; if (k > 0) { const s = Math.sign(vx * o.n[0] + vy * o.n[1]) || 1; vx += (s * o.n[0] - vx) * k; vy += (s * o.n[1] - vy) * k; const l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l; } }
          return [vx, vy];
        };
        for (let i = 0; i < 150; i++) {
          const a = dir(x, y), b = dir(x + a[0] * STEP_L / 2, y + a[1] * STEP_L / 2); x += b[0] * STEP_L; y += b[1] * STEP_L; path.push([x, y]);
          if (Math.abs(x + mid - 6) > 26 || y > 18 || y < -13) break;
          if ((metal && outside(one, x, y).d < 0.02) || (i > 3 && nearRod(x + mid, y, 0.02))) break;
        }
        for (let i = 1; i < path.length && n < 6000; i++) { const [ax, ay] = path[i - 1], [cx, cy] = path[i], long = Math.hypot(cx - ax, cy - ay), at = [(ax + cx) / 2 + mid, (ay + cy) / 2, Math.atan2(cy - ay, cx - ax), long / 10 + 0.003]; lay(rays.edge, n, ...at, 0.024); lay(rays.path, n++, ...at, 0.012); }
        if (path.length > 5) { const i = Math.min(path.length - 2, Math.max(2, Math.min(12, Math.floor(path.length / 2)))), [ax, ay] = path[i], [cx, cy] = path[i + 1]; layHead(rays.heads, rays.headEdges, heads++, ax + mid, ay, Math.atan2(cy - ay, cx - ax) + (way0 > 0 ? 0 : Math.PI), 0.85, 0.85); }
      }
      rays.path.count = rays.edge.count = n; rays.heads.count = rays.headEdges.count = heads; for (const m of Object.values(rays)) m.instanceMatrix.needsUpdate = true;
    }
    // (worked out again while things move, but not for more than a quarter of the time)
    const drawn = { at: 0, cost: 0, late: false };
    function drawPlane() {
      const v = vals(), on = adv() && (v.field || v.lines);
      for (const m of Object.values(darts)) m.visible = adv() && v.field; for (const m of Object.values(rays)) m.visible = adv() && v.lines;
      if (!on) { drawn.at = 0; return; }
      const t = performance.now(); if (t - drawn.at < drawn.cost * 4) { drawn.late = true; return; }
      if (v.field) drawField(); if (v.lines) drawLines();
      drawn.late = false; drawn.at = performance.now(); drawn.cost = drawn.at - t;
    }

    // ---------- 심화: one molecule of the insulator seen enlarged, below the cylinder ----------
    const molG = new T.Group(); molG.position.set(X0, Y0 - 0.8, 0.06); rig.add(molG); const BUBBLE = 0.44;
    const plain = (color, order, o = {}) => new T.MeshBasicMaterial({ color, depthTest: false, transparent: true, ...o });
    const disc = add(molG, new T.CircleGeometry(BUBBLE, 48), plain(0xfbf7ec), 0, 0, 0, false, false), brim = add(molG, new T.RingGeometry(BUBBLE, BUBBLE + 0.018, 48), plain(0x9a7a2e), 0, 0, 0, false, false); disc.renderOrder = 9; brim.renderOrder = 10;
    const leads = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(12), 3)), new T.LineBasicMaterial({ color: 0x9a7a2e, depthTest: false, transparent: true })); leads.renderOrder = 9; leads.frustumCulled = false; rig.add(leads);
    const molRing = flat(kit.canvasTexture(64, 64, (g) => { g.strokeStyle = '#9a7a2e'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.stroke(); }), 0.15); molRing.renderOrder = 9; rig.add(molRing);
    const oval = add(molG, new T.CircleGeometry(1, 40), plain(0xf5de96, 0, { opacity: 0.9 }), 0, 0, 0.001, false, false); oval.renderOrder = 10;
    const ballsM = [TEX.plus, TEX.minus].map((tex) => { const m = flat(tex, 0.15); m.material.depthTest = false; m.renderOrder = 11; molG.add(m); return m; });
    const molArrows = { plus: kit.arrow(0xb03a2e, 0.02), minus: kit.arrow(0x2b55a8, 0.02), net: kit.arrow(NET, 0.024) }; for (const a of Object.values(molArrows)) { a.traverse((m) => { m.renderOrder = 12; }); molG.add(a); }
    const big = { way: Math.PI / 2, spin: 0 }, WIDER = 0.36;   // the way it points and how fast it turns (rad, rad/s); WIDER: 1 cm between its charges as drawn
    const molPlace = () => (vals().molAt === 'near' ? [LEN / 2 - 1.5, 0] : [-LEN / 2 + 1.5, 0]);
    function molNow() {   // in the rod's field: the field in the middle, the two forces (μN), their sum, the turning force (nN·m)
      const pts = canOn() ? [] : rodPoints(), [x, y] = molPlace(), E = (a, b) => (pts.length ? fieldFrom(pts, a, b) : [0, 0]), mid = E(x, y), e = Math.hypot(...mid), toward = Math.atan2(mid[1], mid[0]), polar = isPolar(vals());
      const way = polar ? big.way : toward, apart = polar ? 1 : e / 2.5e5, hx = Math.cos(way) * apart / 2, hy = Math.sin(way) * apart / 2, k = MOLQ * 1e-3;   // (nC × N/C → μN)
      const plus = E(x + hx, y + hy).map((a) => a * k), minus = E(x - hx, y - hy).map((a) => -a * k);
      return { e, toward, way, apart, plus, minus, net: [plus[0] + minus[0], plus[1] + minus[1]], turn: 10 * (hx * (plus[1] - minus[1]) - hy * (plus[0] - minus[0])) };   // (cm · μN = 10 nN·m)
    }
    const pushOn = (m) => 30 * m.e / (m.e + 8000) * Math.sin(m.toward - big.way) - 3.2 * big.spin;   // (its turning, made slow enough to see)
    function turnBig(dt) { if (!hasMol(vals()) || !isPolar(vals())) return; const m = molNow(); for (let i = 0; i < 4; i++) { big.spin += pushOn(m) * dt / 4; big.way += big.spin * dt / 4; } }
    const bigStill = () => { if (!adv() || !hasMol(vals()) || !isPolar(vals())) return true; const m = molNow(); return Math.abs(big.spin) < 0.03 && Math.abs(pushOn(m)) < 0.15; };
    function drawMol(bx, by) {
      const on = adv() && hasMol(vals()); molG.visible = leads.visible = molRing.visible = on; if (!on) return null; molG.position.x = X0 + (tall() ? 0.6 : 0);   // (clear of the menu button on an upright screen)
      const m = molNow(), per = Number(vals().molScale.slice(1)) / 10, [x, y] = molPlace(), p = leads.geometry.attributes.position, cx = bx + x / 10, cy = by + y / 10, dx = molG.position.x - cx, dy = molG.position.y - cy, l = Math.hypot(dx, dy), t = [-dy / l, dx / l];
      molRing.position.set(cx, cy, 0.05); [1, -1].forEach((s, i) => { p.setXYZ(i * 2, cx + t[0] * 0.075 * s, cy + t[1] * 0.075 * s, 0.05); p.setXYZ(i * 2 + 1, molG.position.x + t[0] * BUBBLE * s, molG.position.y + t[1] * BUBBLE * s, 0.05); }); p.needsUpdate = true;
      const h = m.apart * WIDER / 2; oval.scale.set(h + 0.12, 0.12, 1); oval.rotation.z = m.way;
      const put = (a, at, f) => { const size = Math.hypot(...f); a.visible = size / per > 0.005; if (!a.visible) return; a.position.set(at[0], at[1], 0.004); a.aim(new T.Vector3(f[0] / size, f[1] / size, 0)); a.setLength(size / per / 10); };
      [[ballsM[0], 1, 'plus'], [ballsM[1], -1, 'minus']].forEach(([ball, s, id]) => { const at = [Math.cos(m.way) * h * s, Math.sin(m.way) * h * s]; ball.position.set(at[0], at[1], 0.002); put(molArrows[id], at, m[id]); });
      put(molArrows.net, [0, -0.2], m.net); if (isPolar(vals()) && Math.abs(Math.sin(m.toward - m.way)) > 0.15) molArrows.net.visible = false;   // (while it is turning only the two forces are drawn)
      return m;
    }

    // ====================================== arrows, names ======================================
    const arrows = { near: kit.arrow(NEAR, 0.022), far: kit.arrow(FAR_C, 0.022), net: kit.arrow(NET, 0.026) }; for (const a of Object.values(arrows)) rig.add(a);
    const ruler = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0x3a4057 })); rig.add(ruler);
    const L = { slab: labelOf(false, 0.05), swt: labelOf(false, 0.05), hand: labelOf(false, 0.08), can: labelOf(false, 0.06), list: labelOf(true, 0), tip: labelOf(false, 0.1), rod: labelOf(false, 0.12), obj: labelOf(false, 0.1), gap: labelOf(false, 0.06), gun: labelOf(false, 0.25), ground: labelOf(false, 0.1) }; L.list.keep = true;

    // ====================================== the second scene: the car, the nozzle, the drops ======================================
    // Everything in it is in cm (shop: scale 0.1), the car's underside CAR_Y above the bench.
    const shop = new T.Group(), CAR_Y = 1.35; shop.scale.setScalar(0.1); shop.position.set(0, CAR_Y, 0); world.add(shop);
    let spray = null;   // made when the scene is first opened (the plates take about 0.1 s to work out, longer on a phone)
    const BARE = new T.Color(0xd5dae1), PAINT = new T.Color(0x1f9a63), M2 = { metal: mat(0xffffff, { roughness: 0.42, metalness: 0.12, vertexColors: true }), tyre: mat(0x2a2c33), hub: mat(0x8d94a1), gun: mat(0x4a5164, { roughness: 0.5 }), tip: mat(0x8d94a1, { roughness: 0.4, metalness: 0.4 }), wire: mat(0x2e7d4f) };
    const skin = new T.BufferGeometry(), thick = [];   // the car's body: its colour at each point goes from bare metal to paint with the drops that landed near
    {
      const n = 96, m = 72, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) pos.push(...carAt(i, n, j, m));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
      skin.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); skin.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length), 3)); skin.setIndex(idx); skin.computeVertexNormals(); add(shop, skin, M2.metal, 0, 0, 0);
      for (const x of [-12, 12.5]) for (const z of [-1, 1]) { add(shop, cyl(2.9, 2.9, 1.8, 28), M2.tyre, x, 0.9, z * 7.4).rotation.x = Math.PI / 2; add(shop, cyl(1.4, 1.4, 1.9, 20), M2.hub, x, 0.9, z * 7.45).rotation.x = Math.PI / 2; }
      // the edges of the windows, drawn on the body
      const curve = (pts) => add(shop, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)), true), 120, 0.11, 6), M2.tyre, 0, 0, 0, false, false);
      const along = (a, b) => Array.from({ length: 8 }, (_, k) => [a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8]);
      for (const z of [-1, 1]) for (const w of [[[-12, 7.1], [-9.6, 9.9], [-3.4, 9.9], [-3.4, 7.1]], [[-2.4, 7.1], [-2.4, 9.9], [3.2, 9.9], [6, 7.1]]]) curve(w.flatMap((a, i) => along(a, w[(i + 1) % 4])).map(([x, y]) => [x, y, z * (carSide(x, y) + 0.08)]));
      // the stand, and the wire to the ground
      add(shop, cyl(0.9, 0.9, CAR_Y * 10, 18), M.stand, 0, 0.6 - CAR_Y * 5, 0); add(shop, box(14, 0.8, 10), M.stand, 0, 0.4 - CAR_Y * 10, 0);
      const way = new T.CatmullRomCurve3([[-7, 0.6, 2], [-12, 0.4, 6], [-19, 0.4, 5], [-25, 0.4, 9]].map(([x, y, z]) => new T.Vector3(x, y - CAR_Y * 10, z)));
      add(shop, new T.TubeGeometry(way, 40, 0.3, 8), M2.wire, 0, 0, 0); add(shop, box(5, 0.5, 5), M2.tip, -26, 0.25 - CAR_Y * 10, 10);
    }
    // the spray gun: its tip at the origin, its body along +x, away from the car
    const gunG = new T.Group(); shop.add(gunG);
    const lie = (o) => { o.rotation.z = Math.PI / 2; return o; };
    lie(add(gunG, cyl(1.5, 1.5, 6, 24), M2.tip, 3.2, 0, 0)); lie(add(gunG, cyl(2.1, 2.1, 7, 24), M2.gun, 9.5, 0, 0)); add(gunG, box(2.4, 7, 2.2), M2.gun, 11, -4.5, 0);
    const GUN_LONG = 13, gunUp = new T.Vector3(0, 1, 0), gunX = new T.Vector3(), gunZ = new T.Vector3(), gunTurn = new T.Matrix4();
    function turnGun() {   // its axis away from the car, its handle hanging down; straight above the car the handle stays as it was
      gunX.set(...spray.gun.d).negate(); gunUp.addScaledVector(gunX, -gunUp.dot(gunX)); if (gunX.y < 0.9) gunUp.normalize().lerp(gunZ.set(0, 1, 0).addScaledVector(gunX, -gunX.y).normalize(), 0.35);
      gunUp.addScaledVector(gunX, -gunUp.dot(gunX)).normalize(); gunZ.crossVectors(gunX, gunUp); gunG.quaternion.setFromRotationMatrix(gunTurn.makeBasis(gunX, gunUp, gunZ));
    }
    const dropTex = (charged) => kit.canvasTexture(64, 64, (g) => { g.fillStyle = '#2f9e6e'; g.beginPath(); g.arc(32, 32, 31, 0, TAU); g.fill(); if (charged) { g.fillStyle = BLUE; g.beginPath(); g.arc(32, 32, 23, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(17, 28, 30, 8); } });
    const DROP = { on: dropTex(true), off: dropTex(false) };
    const crowdOf = (tex, size) => { const list = []; return (n) => { while (list.length < n) { const m = sprite(tex, size); m.renderOrder = 5; shop.add(m); list.push(m); } list.forEach((m, i) => { m.visible = i < n; }); return list; }; };
    const dropMarks = crowdOf(DROP.on, 1.25), plusMarks = crowdOf(TEX.plus, 1.35);
    const tipMarks = Array.from({ length: -NOZZLE }, (_, i) => { const a = (i % 10 + (Math.floor(i / 10) % 2) / 2) / 10 * TAU, m = sprite(TEX.minus, 0.8); m.position.set(0.7 + Math.floor(i / 10), 1.6 * Math.cos(a), 1.6 * Math.sin(a)); gunG.add(m); return m; });
    // the paint of the drops that have landed since the last drawing: each colours the body about 1 cm round it
    const SPOT = 1.1, tint = new T.Color(); let spotsDrawn = 0;
    function drawPaint() {
      const at = skin.attributes.position.array, way = skin.attributes.normal.array, to = skin.attributes.color, n = at.length / 3;
      if (spotsDrawn && spotsDrawn === spray.spots.length) return;
      if (!spotsDrawn || spray.spots.length < spotsDrawn) { spotsDrawn = 0; thick.length = 0; for (let i = 0; i < n; i++) { thick.push(0); to.setXYZ(i, BARE.r, BARE.g, BARE.b); } }
      for (; spotsDrawn < spray.spots.length; spotsDrawn++) {
        const { p, n: out } = spray.spots[spotsDrawn];
        for (let i = 0; i < n; i++) {
          const dx = at[3 * i] - p[0], dy = at[3 * i + 1] - p[1], dz = at[3 * i + 2] - p[2], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > 9 * SPOT * SPOT || way[3 * i] * out[0] + way[3 * i + 1] * out[1] + way[3 * i + 2] * out[2] < 0) continue;
          thick[i] += 1.6 * Math.exp(-d2 / (2 * SPOT * SPOT)); tint.copy(PAINT).lerp(BARE, Math.exp(-thick[i])); to.setXYZ(i, tint.r, tint.g, tint.b);
        }
      }
      to.needsUpdate = true;
    }
    const induced = [];   // the (+) marks: where each is, going to where the charge now is
    function placeInduced(dt) {   // one mark for each 1 nC, walking over the plates in order
      const goal = []; let sum = 0;
      if (spray.charged) spray.plates.forEach((o, i) => { const before = Math.floor(sum + 0.5); sum += Math.max(0, spray.drawn[i]); for (let k = before; k < Math.floor(sum + 0.5); k++) goal.push(o.p.map((x, a) => x + o.n[a] * 0.8)); });
      while (induced.length > goal.length) induced.pop();
      goal.forEach((p, i) => { if (!induced[i] || !dt) induced[i] = [...p]; else { const far = Math.hypot(...p.map((x, a) => x - induced[i][a])) > 5, k = far ? 1 : Math.min(1, dt * 8); induced[i] = induced[i].map((x, a) => x + (p[a] - x) * k); } });
    }
    function newCar() { spray ||= createSpray(); spray.clear(vals().charged); placeInduced(0); written = false; moved = true; }
    function drawShop() {
      const v = vals(), g = spray.gun, shown = v.charged && v.marks;
      gunG.position.set(...g.p); turnGun();
      tipMarks.forEach((m) => { m.visible = shown; });
      dropMarks(spray.drops.length).forEach((m, i) => { if (!m.visible) return; m.material.map = shown ? DROP.on : DROP.off; m.position.set(...spray.drops[i].p); });
      plusMarks(shown ? induced.length : 0).forEach((m, i) => { if (m.visible) m.position.set(...induced[i]); });
      drawPaint();
      for (const one of [L.rod, L.obj, L.gap, L.hand, L.can]) one.l.show(false);
      const at = (x, y, z) => new T.Vector3(x / 10, CAR_Y + y / 10, z / 10);
      name(L.gun, true, at(...g.p.map((x, a) => x - g.d[a] * 8)), v.charged ? `분무기 ${NOZZLE < 0 ? '−' : '+'}${Math.abs(NOZZLE)} nC` : '분무기');
      name(L.ground, true, at(-26, 1 - CAR_Y * 10, 10), '땅과 이어짐');
      ctx.key([]);
      L.list.l.show(v.numbers);
      if (v.numbers) {
        const hit = spray.spots.length, [a, b] = spray.cover();
        L.list.l.write([`뿜은 입자 ${spray.made}개 · 나는 중 ${spray.drops.length}개`, `붙은 입자 ${hit}개 · 빗나간 입자 ${spray.missed}개`, ...(spray.turned ? [] : [`뿜은 쪽 면 100 cm²에 ${fix(a, 0)}개`, `반대쪽 면 100 cm²에 ${fix(b, 0)}개`])].join('<br>'));
        const lift = at(0, 4, 0); if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
    }
    let written = false;   // (one row for one spraying)
    function recordPaint() {
      if (!spray.done()) { flow.say('다 뿜은 뒤에 기록합니다', new T.Vector3(0, CAR_Y + 1.6, 0), 1.8); return; }
      if (written) { flow.say('이미 기록했습니다', new T.Vector3(0, CAR_Y + 1.6, 0), 1.8); return; }
      const v = vals(), [a, b] = spray.cover(), row = [v.charged ? '대전됨' : '대전 안 됨', spray.turned ? '옮기며' : placeName(spray.from), fix(spray.spots.length / SHOTS * 100, 0), ...(spray.turned ? ['–', '–'] : [fix(a, 0), fix(b, 0)])];
      ctx.tables.log2.add(row); written = true;
    }

    // ====================================== the third scene (심화): the capacitor ======================================
    // In cm from the middle of the gap (capG: 1.5 times the scale of the others), seen from the front: on the front faces of the
    // plates and of the slab the charges and the molecules are drawn, as on a section.
    const capG = new T.Group(), CAP_S = 0.15, CAP_Y = 1.72, THICK = 1.1; capG.scale.setScalar(CAP_S); capG.position.set(0, CAP_Y, 0); world.add(capG);
    const cell = { q: 0, shown: 0, volts: SUPPLY, kind: 'paper', t: 2, last: 'paper', slide: 0, tried: {}, stamp: 0 };   // q: the charge on the plates; shown: as many as are drawn, on the way to it; slide: 0 the slab is in, 1 it is out
    let capMade = null;
    function makeCap() {
      const half = SIDE / 2, copper = mat(0xd9a06a, { roughness: 0.7, emissive: 0x4a3018 }), glassy = mat(0xdfeaf0, { roughness: 0.2, transparent: true, opacity: 0.6 }), bench = -CAP_Y / CAP_S, side = GAP_D / 2 + THICK / 2;
      for (const s of [1, -1]) add(capG, box(SIDE, THICK, SIDE), copper, 0, s * side, 0);
      for (const x of [-half + 1, half - 1]) for (const z of [-half + 1, half - 1]) add(capG, cyl(0.35, 0.35, -bench - GAP_D / 2 - THICK, 14), glassy, x, (bench - GAP_D / 2 - THICK) / 2, z);
      for (const x of [-half - 0.5, half + 0.5]) { add(capG, box(0.6, GAP_D + 2 * THICK, 1), glassy, x, 0, -half + 1); }
      // the supply on the bench and its wires: + through the switch up to the upper plate, − to the lower one
      const low = bench + 0.5, box1 = add(capG, box(6, 3.4, 4), mat(0x5b6b8c), 0, bench + 1.7, 5);
      add(capG, new T.PlaneGeometry(4.4, 1.9), new T.MeshBasicMaterial({ map: kit.canvasTexture(256, 110, (g) => { g.fillStyle = '#1c2026'; g.fillRect(0, 0, 256, 110); g.fillStyle = '#ffd38a'; g.font = '700 70px Georgia, serif'; g.textAlign = 'center'; g.fillText(`${SUPPLY} V`, 128, 80); }) }), 0, bench + 1.9, 7.03, false, false);
      const wire = (points, color) => { for (let i = 1; i < points.length; i++) { const a = new T.Vector3(...points[i - 1]), b = new T.Vector3(...points[i]), m = add(capG, cyl(0.13, 0.13, a.distanceTo(b) + 0.2, 8), mat(color, { roughness: 0.7 }), ...a.clone().add(b).multiplyScalar(0.5).toArray(), false); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); } };
      const X1 = half + 1.4, red = 0xc8392f, black = 0x2b2b2b;
      wire([[3, low, 5], [4.6, low, 5]], red); wire([[8.4, low, 5], [X1, low, 5], [X1, side, 5], [half, side, 5]], red); wire([[-3, low, 5], [-X1, low, 5], [-X1, -side, 5], [-half, -side, 5]], black);
      const brass = mat(0xc9a24a, { metalness: 0.4, roughness: 0.4 }); for (const x of [4.6, 8.4]) add(capG, box(0.7, 1.2, 0.7), brass, x, bench + 0.6, 5);
      const lever = new T.Group(); lever.position.set(8.4, bench + 1.1, 5); capG.add(lever); add(lever, box(4, 0.25, 0.5), copper, -1.9, 0, 0); add(lever, cyl(0.3, 0.3, 1.2, 12), mat(red), -2.8, 0.7, 0);
      // the slab, and what is drawn on its front face
      const slabG = new T.Group(); capG.add(slabG); const skinOf = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, transparent: true }), slab = add(slabG, box(SIDE, 1, SIDE), skinOf, 0, 0, 0);
      const signs = (parent, tex, size, z) => { const list = []; return (spots) => { while (list.length < spots.length) { const m = flat(tex, size); m.position.z = z; parent.add(m); list.push(m); } list.forEach((m, i) => { m.visible = i < spots.length; if (m.visible) { m.position.x = spots[i][0]; m.position.y = spots[i][1]; } }); return list; }; };
      const front = half + 0.04, mols = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const m = new T.Mesh(new T.PlaneGeometry(1.1, 0.55), new T.MeshBasicMaterial({ map: molTex, transparent: true, depthWrite: false })); m.renderOrder = 7; slabG.add(m); mols.push({ mesh: m, r, c, rest: rnd() * TAU }); }
      capMade = {
        box1, slab, slabG, skinOf, lever, mols, front, bench,
        plus: signs(capG, TEX.plus, 0.5, front), minus: signs(capG, TEX.minus, 0.5, front), up: signs(slabG, TEX.minus, 0.44, front + 0.02), down: signs(slabG, TEX.plus, 0.44, front + 0.02), ions: signs(slabG, TEX.plus, 0.5, front), free: signs(slabG, TEX.minus, 0.42, front + 0.01),
      };
      const flatIn = (color, count, order, geo = new T.PlaneGeometry(1, 1), map = null) => { const m = strips(color, count, order, geo, map); rig.remove(m); capG.add(m); return m; };
      capMade.field = { edges: flatIn(RIM, 24, 8), tipEdges: flatIn(RIM, 24, 8, headGeo), shafts: flatIn(ELINE, 24, 9), heads: flatIn(ELINE, 24, 9, headGeo), blanks: flatIn(0xffffff, 60, 8, undefined, blank) };
    }
    const slabNow = () => ({ kind: vals().fill, t: Math.min(vals().thick, SLABS[vals().fill].most || GAP_D) });
    // where things stand now: what is between the plates counts once the slab is all the way in; nothing between them has no thickness, also in the moment before the slab that was there has begun to leave
    function settleCell() {
      const inGap = cell.slide < 0.02 ? slabNow() : { kind: 'none' }, kind = inGap.kind, t = kind === 'none' ? 0 : inGap.t, C = capacity(kind, t);
      cell.kind = kind; cell.t = t; cell.C = C;
      if (vals().supply) { cell.volts = SUPPLY; cell.q = C * SUPPLY / 1000; } else cell.volts = cell.q / C * 1000;
      const list = (cell.tried[kind] ||= []); if (!list.some((p) => p[0] === t)) { list.push([t, C]); cell.stamp++; }
    }
    function turnCell(dt) {   // the slab on its way in or out, the charge on its way to or from the plates
      const to = vals().fill === 'none' ? 1 : 0;
      if (cell.slide !== to) { cell.slide = to ? Math.min(1, cell.slide + dt * 2) : Math.max(0, cell.slide - dt * 2); settleCell(); moved = true; }
      if (cell.shown !== cell.q) { const d = cell.q - cell.shown; cell.shown = Math.abs(d) < 0.02 ? cell.q : cell.shown + d * Math.min(1, dt * 5); moved = true; }
    }
    // n places in a row 20 cm long, in two rows when one is full: from the face at y inward (in)
    const ROW = 34, rowOf = (n, y, inward) => Array.from({ length: n }, (_, i) => { const two = n > ROW, k = two ? Math.floor(i / 2) : i, m = two ? (i % 2 ? Math.floor(n / 2) : Math.ceil(n / 2)) : n; return [(k + 0.5) / m * SIDE - SIDE / 2, y + (two && i % 2 ? inward * 0.46 : 0)]; });
    const volt = () => fix(cell.volts, 1).replace(/\.0$/, '');
    function drawCap() {
      const v = vals(), one = capMade, shape = v.fill === 'none' ? cell.last : v.fill, t = v.fill === 'none' ? cell.tLast : slabNow().t, kind = SLABS[shape], metal = shape === 'metal', n = Math.round(cell.shown / GRAIN), E = between(cell.kind, cell.shown), face = Math.round(E.face / GRAIN);
      for (const l of Object.values(L)) if (![L.list, L.tip, L.slab, L.swt].includes(l)) l.l.show(false);
      one.plus(rowOf(n, GAP_D / 2 + 0.3, 1)); one.minus(rowOf(n, -GAP_D / 2 - 0.3, -1));
      one.lever.rotation.z = v.supply ? 0 : -0.75;
      // the slab
      const gone = cell.slide; one.slabG.visible = gone < 0.98; one.slabG.position.x = gone * gone * 14;
      if (one.slabG.visible) {
        one.slab.scale.y = t; one.skinOf.color.set(kind.color); one.skinOf.emissive.set(kind.color).multiplyScalar(0.28); one.skinOf.opacity = 1 - gone; 
        one.up(rowOf(face, t / 2 - (metal || t >= GAP_D ? 0.24 : 0), -1)); one.down(rowOf(face, -t / 2 + (metal || t >= GAP_D ? 0.24 : 0), 1));
        const deep = face > ROW ? 0.95 : metal ? 0.75 : 0.5, rows = Math.max(1, Math.min(4, Math.floor((t - 2 * deep + 0.45) / 0.72))), lineY = (r) => (rows > 1 ? (r / (rows - 1) - 0.5) * Math.min(t - 2 * deep - 0.3, (rows - 1) * 0.95) : 0);
        const much = E.face / (E.face + 2);
        for (const m of one.mols) {
          const { mesh, r, c, rest } = m; mesh.visible = !metal && r < rows; if (!mesh.visible) continue;
          mesh.material.opacity = 1 - gone; mesh.position.set((c + 0.5) / 14 * SIDE - SIDE / 2, lineY(r), one.front); let d = -Math.PI / 2 - rest; d = Math.atan2(Math.sin(d), Math.cos(d)); mesh.rotation.z = rest + much * d;
        }
        const grid = metal ? Array.from({ length: rows * 18 }, (_, i) => [(i % 18 + 0.5) / 18 * SIDE - SIDE / 2, lineY(Math.floor(i / 18))]) : [];
        one.ions(grid); one.free(grid.map(([x, y]) => [x + 0.22, y - 0.2]));
      }
      // the field: in each layer arrows about its middle; where one would be longer than the layer is thick: hatched
      const F = one.field, per = Number(v.scaleC.slice(1)) * 1000, gapT = cell.kind === 'none' ? 0 : cell.t, air = (GAP_D - gapT) / 2; let a = 0, b = 0, hatched = false;
      const layers = gapT ? [...(air > 0.01 ? [[(GAP_D - air) / 2, air, E.air], [-(GAP_D - air) / 2, air, E.air]] : []), [0, gapT, E.slab]] : [[0, GAP_D, E.air]];
      const place = (m, i, x, y, turn, sx, sy) => { strip.position.set(x, y, one.front + 0.05); strip.rotation.z = turn; strip.scale.set(sx, sy, 1); strip.updateMatrix(); m.setMatrixAt(i, strip.matrix); };
      if (v.fieldC) for (const [y, thick, e] of layers) {
        const long = e / per; if (long > thick) { hatched = true; for (let i = 0; i < 10; i++) place(F.blanks, b++, (i + 0.5) * 2 - 10, y, 0, 2, thick); continue; }
        if (long < 1e-3) continue;
        const k = Math.min(1, long / 0.6), body = long - 0.5 * k, down = -Math.PI / 2, hk = k * 0.5 / 0.11;
        for (const x of [-8.57, -4.29, 0, 4.29, 8.57]) {
          const top = y + long / 2; place(F.shafts, a, x, top - body / 2, down, body, 0.14 * Math.max(0.5, k)); place(F.edges, a, x, top - body / 2, down, body + 0.1 * k, 0.14 * Math.max(0.5, k) + 0.14 * k);
          place(F.heads, a, x, top - body, down, hk, hk * 0.85); place(F.tipEdges, a++, x, top - body + 0.1 * k, down, hk * 1.35, hk * 0.85 * 1.45);
        }
      }
      for (const m of [F.shafts, F.heads, F.edges, F.tipEdges]) m.count = a; F.blanks.count = b; for (const m of Object.values(F)) m.instanceMatrix.needsUpdate = true;
      // names and values
      const at = (x, y, z) => new T.Vector3(x * CAP_S, CAP_Y + y * CAP_S, z * CAP_S);
      name(L.slab, gone < 0.5, at(0, GAP_D / 2 + THICK + 0.4, 0), shape === 'metal' ? '금속판 (도체)' : `${kind.name} (유전체)`);
      name(L.swt, true, at(6.5, one.bench + 2.6, 5), v.supply ? '전원 연결됨' : '전원 끊김');
      ctx.key(v.fieldC ? [{ color: '#24345c', name: '전기장' }] : []);
      L.list.l.show(v.numbers);
      if (v.numbers) {
        const k = cell.kind, what = SLABS[k], out = [`전기 용량 ${fix(cell.C, 2)} pF (빈 축전기의 ${fix(cell.C / capacity('none'), 2)}배)`, `전압 ${volt()} V · 극판의 전하량 ±${fix(cell.q, 3)} nC`];
        const e = between(k, cell.q); out.push(k !== 'none' && cell.t >= GAP_D ? `${what.name} 속의 전기장 ${comma(e.slab)} N/C` : k === 'none' ? `전기장 ${comma(e.air)} N/C` : `전기장: 공기 틈 ${comma(e.air)} N/C · ${what.name} 속 ${comma(e.slab)} N/C`);
        if (k !== 'none') out.push(k === 'metal' ? `금속판의 위아래 면에 유도된 전하량 ∓${fix(e.face, 3)} nC` : `${what.name}의 위아래 면에 나타난 전하량 ∓${fix(e.face, 3)} nC`);
        if (hatched) out.push('빗금: 화살표가 들어갈 자리보다 길어 그리지 않은 곳');
        L.list.l.write(out.join('<br>')); const lift = at(0, 0, 10); if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
    }
    function fitCap() {
      const up = tall(), H = window.innerHeight || 800, wide = 12.6 * CAP_S, top = CAP_Y + 4.6 * CAP_S, low = -0.05, hi = S.upward() * (1 - 2 * (up ? 190 : 120) / H), lo = S.upward() * (1 - 2 * (up ? 250 : 110) / H);
      const r = Math.max(wide / S.across(), (top - low) / (hi + lo)) + 1.5, span = (r - 1.5), cy = up ? (top + low) / 2 - 0.35 : top - hi * span;   // (1.5: the front faces stand that much nearer)
      view.look({ target: [0, cy, 0], r: r / (up ? 1.3 : 1), theta: 0, phi: 1.46 });
    }
    function openCap() { if (!capMade) makeCap(); cell.slide = vals().fill === 'none' ? 1 : 0; cell.tLast = slabNow().t || 2; if (vals().fill !== 'none') cell.last = vals().fill; settleCell(); cell.shown = cell.q; moved = true; }
    const capTool = {
      pick(r) { const list = [capMade.box1, ...capMade.lever.children], hit = S.hitOf(r, list); if (hit) return { cap: 'supply' }; picking.ray.copy(r); const gapBox = new T.Box3(new T.Vector3(-SIDE / 2, -GAP_D / 2 - THICK, -SIDE / 2).multiplyScalar(CAP_S).add(capG.position), new T.Vector3(SIDE / 2, GAP_D / 2 + THICK, SIDE / 2).multiplyScalar(CAP_S).add(capG.position)); return picking.ray.intersectsBox(gapBox) ? { cap: 'fill' } : null; },
      press(what) { if (what === 'supply') ctx.set('supply', !vals().supply); else if (ctx.locked.has('fill')) flow.say('잠금', new T.Vector3(0, CAP_Y + 1, 0), 2); else ctx.set('fill', vals().fill === 'none' ? cell.last : 'none'); },
    }, picking = new T.Raycaster();
    let capLog = '';
    function recordCap() {
      const k = cell.kind, e = between(k, cell.q), row = [SLABS[k].name, k === 'none' ? '–' : fix(cell.t, 1), volt(), fix(cell.q, 3), fix(cell.C, 2), k === 'none' ? '–' : comma(e.slab)], key = row.join();
      ctx.tables.log3.add(row, key === capLog && ctx.tables.log3.rows.length > 0); capLog = key;
    }
    const CURVE_C = { none: '#f3eedf', paper: '#f0b98a', glass: '#8ed6bd', water: '#8fc1ee', metal: '#c9c3ea' };
    ctx.pictures.curveC = {
      key: () => `${cell.stamp}:${cell.kind}:${cell.t}`,
      paint(gr, w, h, size) {
        const ids = Object.keys(SLABS), top = niceUp(Math.max(20, ...ids.flatMap((id) => (cell.tried[id] || []).map((p) => p[1]))) * 1.02);
        const { px, py, left, top: y0 } = axes(gr, w, h, size, { x0: 0, x1: GAP_D, y0: 0, y1: top, xTicks: [0, 1, 2, 3, 4], yTicks: [0, top / 2, top], xName: '두께 (cm)', yName: '전기 용량 (pF)', read: { y: 2 } });
        for (const id of ids) for (const p of cell.tried[id] || []) dot(gr, px(p[0]), py(p[1]), size * 0.2, CURVE_C[id]);
        gr.textAlign = 'left'; ids.forEach((id, i) => { const y = y0 + size * (0.9 + i * 1.35); dot(gr, left + size * 0.9, y - size * 0.3, size * 0.2, CURVE_C[id], false); gr.fillStyle = CURVE_C[id]; gr.fillText(id === 'none' ? '없음 (공기)' : SLABS[id].name, left + size * 1.4, y); });
        gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(px(cell.t), py(Math.min(top, cell.C)), size * 0.42, 0, TAU); gr.stroke(); readDot(gr, px(cell.t), py(Math.min(top, cell.C)), cell.C);
      },
    };

    // ====================================== working the charges into marks ======================================
    // n marks among the rings whose charge has the sign s, in proportion (the largest remainders): the rings' places on the
    // outline (u from 0 to 1 along its top; the marks of a ring alternate top and bottom)
    function share(q, s, n) {
      const parts = q.map((x) => (x * s > 0 ? x * s : 0)), sum = parts.reduce((a, b) => a + b, 0); if (!n || sum <= 0) return [];
      const want = parts.map((x) => x / sum * n), got = want.map(Math.floor); let left = n - got.reduce((a, b) => a + b, 0);
      want.map((x, i) => [x - got[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => { got[i]++; left--; });
      const out = []; let flip = 0;
      got.forEach((k, i) => { const r = RINGS[i]; for (let j = 0; j < k; j++) { const u = (r.s0 + (r.s1 - r.s0) * (Math.floor(j / 2) + 0.5) / Math.ceil(k / 2)) / RINGS.total; out.push(flip++ % 2 ? 2 - u : u); } });
      return out;
    }
    // The same for the rod off the axis, and for the can: the charge over the upper half of each ring stands along the top, that
    // under it along the bottom; going round, a mark wherever as much more charge has been passed (few marks are then spread
    // as the charge is, not heaped where it is densest).
    function shareAll(one, body, s, n) {
      if (!one.c && body === RINGS) return share(one.q, s, n);
      const top = one.q.map((x, i) => x / 2 + (one.c ? one.c.reduce((t, c, m) => t + (m % 2 ? 0 : (m % 4 ? -1 : 1) * c[i] / ((m + 1) * Math.PI)), 0) : 0)), N = body.length;
      const cells = [...top.map((x, i) => [x, body[i].s0, body[i].s1]), ...top.map((_, k) => { const i = N - 1 - k, r = body[i]; return [one.q[i] - top[i], 2 * body.total - r.s1, 2 * body.total - r.s0]; })], sum = cells.reduce((t, [x]) => t + Math.max(0, x * s), 0); if (!n || sum <= 0) return [];
      const out = []; let passed = 0; for (const [x, a, b] of cells) { const q = Math.max(0, x * s) / sum * n; while (out.length + 0.5 < passed + q - 1e-9 && out.length < n) out.push((a + (b - a) * (out.length + 0.5 - passed) / q) / body.total); passed += q; }
      return out;
    }
    const nearestFree = (list, u, used) => { let best = -1, d = Infinity; list.forEach((one, i) => { if (used.has(i)) return; const e = Math.min(Math.abs(one.u - u), 2 - Math.abs(one.u - u)) + (one.deep || 0); if (e < d) { d = e; best = i; } }); return best; };
    const counts = { plus: 0, minus: 0 };
    // the conductor's marks for the charges now: which outer (+) are bare, which places between them take an electron; then
    // every electron to a place
    function placeElectrons() {
      const np = Math.max(0, Math.round(now.f.qp / PER + 1e-9)), whole = Math.round(st.total / PER), nm = Math.max(0, np - whole);
      const plus = whole > np ? whole : np;   // (charged (+) all over: as many bare (+) as the whole charge)
      counts.plus = plus; counts.minus = nm;
      const nb = new Set(), nc = new Set();
      for (const u of shareAll(now, RINGS, 1, plus)) { const i = nearestFree(ions, u, nb); if (i >= 0) nb.add(i); }
      for (const u of shareAll(now, RINGS, -1, nm)) { const i = nearestFree(extra, u, nc); if (i >= 0) nc.add(i); }
      const same = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
      if (same(nb, bare) && same(nc, crowd) && electrons.length === ions.length - nb.size + nc.size) return;
      bare = nb; crowd = nc; placedAgo = 0;
      const places = new Set([...ions.filter((one, i) => !nb.has(i)), ...[...nc].map((i) => extra[i])].map((one) => one.place));
      const door = handOn() ? handU() : contactU(), fromTip = (e) => (e === followed.e ? 9 : Math.min(Math.abs(e.at.u - door), 2 - Math.abs(e.at.u - door)) + (e.at.inner ? 3 : 0));   // (door: where electrons come and go: at the rod's tip, or the hand)
      while (electrons.length > places.size) { const e = electrons.reduce((a, b) => (fromTip(b) < fromTip(a) ? b : a)); electrons.splice(electrons.indexOf(e), 1); markLayer.remove(e.mesh); }   // (given to the rod or the hand: from there, never the one followed)
      for (let i = 0; electrons.length < places.size; i++) newElectron({ p: [0, 0], u: door + (i % 2 ? 1 : -1) * 1e-4 * i }, inset(door, 0.4));   // (from the rod or the hand)
      // Those inside stay by their (+): the inside is neutral all the while. The others take the places left in their order
      // along the outline, so that each moves a little along the surface, none the whole way or across the middle.
      const rest = []; for (const e of electrons) if (!(e.at.inner && places.delete(e.at))) rest.push(e);
      const free = [...places].sort((a, b) => a.u - b.u); rest.sort((a, b) => a.at.u - b.at.u).forEach((e, i) => { e.at = free[i]; });
      ions.forEach((one, i) => { one.bare = nb.has(i); });
    }
    // where the rod is nearest along the cylinder's outline (u; 1: the middle of the near end), and where the hand touches it
    const uOf = (x, y, body = RINGS) => { let best = 0, d = Infinity; for (let i = 0; i <= 200; i++) { const [a, b] = body.at(i / 200 * body.total), e = Math.hypot(a - x, b - Math.abs(y)); if (e < d) { d = e; best = i / 200; } } return y < 0 ? 2 - best : best; };
    const contactU = () => { if (!st.y) return 1; const { way } = rodAt(); return uOf(st.tip - middle() + ROD_R * way[0], st.y + ROD_R * way[1], shell().rings); };
    const handU = () => uOf(vals().hand === 'near' ? HAND : -HAND, RAD);
    // electrons wander among the places while time goes: two near ones change places now and then
    // (the one followed every 0.4 s, so that its way through the whole cylinder is seen)
    let wanderT = 0, strollT = 0;
    const apart = (a, b) => Math.hypot(a.at.p[0] - b.at.p[0], a.at.p[1] - b.at.p[1]);
    function wander(dt) {
      strollT += dt;
      if (vals().follow && strollT > 0.4) {
        strollT = 0; const a = followed.e, by = electrons.filter((b) => b !== a && apart(a, b) < 1.9), b = by[Math.floor(rnd() * by.length)];
        if (b) [a.at, b.at] = [b.at, a.at];
      }
      wanderT += dt; if (wanderT < 0.2) return; wanderT = 0;
      for (let k = 0; k < electrons.length / 5; k++) {
        const a = electrons[Math.floor(rnd() * electrons.length)], b = electrons[Math.floor(rnd() * electrons.length)];
        if (a === b || a.at.extra !== b.at.extra || apart(a, b) > 1.7 || (vals().follow && (a === followed.e || b === followed.e))) continue;
        [a.at, b.at] = [b.at, a.at];
      }
    }
    // the dielectric's molecules turn toward the field where they are, more where it is stronger (made much larger than it is)
    const HALF = 20000;   // N/C at which a molecule turns half way
    // (as the insulator is polarized: (κ − 1)E, so that with a large dielectric constant they are turned well even by the weak field inside)
    function turnMolecules(t) {
      const list = st.y ? null : [...now.list, ...RINGS.map((r, i) => ({ x: r.x, r: r.r, q: now.q[i] }))], pts = st.y && !canOn() ? rodPoints() : [], w = st.y ? spread(RINGS, now.q, now.c) : null, much = (kappaNow() - 1) / (KAPPA - 1);
      for (const one of molecules) {
        let ex, ey;
        if (list) { const [a, er] = fieldOf(list, one.p[0], Math.abs(one.p[1]), 12); ex = a; ey = er * Math.sign(one.p[1] || 1); } else { const a = fieldFrom(pts, ...one.p), b = fieldBy(RINGS, w, ...one.p); ex = a[0] + b[0]; ey = a[1] + b[1]; }
        const e = Math.hypot(ex, ey) * much, k = e / (e + HALF);
        const to = Math.atan2(ey, ex); let d = to - one.rest; d = Math.atan2(Math.sin(d), Math.cos(d));
        one.want = one.rest + k * d + 0.04 * Math.sin(t * 2.3 + one.phase);
      }
    }

    // ====================================== drawing ======================================
    const perCm = () => Number(vals().measure.slice(1)) / 1000;   // mN for 1 cm of an arrow
    const words = (x, d = 2) => { const t = fix(Math.abs(x), d); return Number(t) === 0 ? fix(0, d) : `${x > 0 ? '+' : '−'}${t}`; };
    const forceWord = (f) => { const a = Math.abs(f); return `${a < 0.0005 ? '0.000' : fix(a, a < 0.1 ? 4 : 3)} mN${a < 0.0005 ? '' : f > 0 ? ' (끌어당김)' : ' (밀어냄)'}`; };
    const WHO = '<br><span style="color: #f39a8d">(+)</span> 움직이지 않음 · <span style="color: #9dbdf5">(−)</span> 자유 전자';   // (which of the conductor's charges move)
    const farthest = () => (tall() ? GAP0 : FAR);   // (the rod must stay on the screen, or it could not be taken hold of again)
    // The second scene's framing: the nearest place from which, looking along the present direction, the car and the nozzle wherever it may be taken are seen
    // between the bars above and below. A point at (x, y) across the view and d toward the camera is in when |x − c| ≤ a (r − d).
    function fitShop() {
      const fixed = ctx.view.kind === 'fixed', [theta, phi] = fixed ? view.FIXED[ctx.view.dir] : [0.5, 1.12], up = tall(), H = window.innerHeight || 800;
      const toward = new T.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)), right = new T.Vector3(Math.cos(theta), 0, -Math.sin(theta)), above = toward.clone().cross(right);
      const points = []; for (const x of [-20, 20]) for (const y of [-2, 11]) for (const z of [-8, 8]) points.push([x, y, z]);
      for (let i = 0; i < 24; i++) for (const e of [0, 0.5, 1, Math.PI / 2]) { const g = gunAt([Math.cos(e) * Math.cos(i * TAU / 24), Math.sin(e), Math.cos(e) * Math.sin(i * TAU / 24)]); points.push(g.p.map((x, k) => x - g.d[k] * (up ? 2 : 5))); }   // (its far end may go out of the picture, not its tip)
      if (!fixed && !up) points.push([-29, -CAR_Y * 10, 10]);   // (the plate joined to the ground)
      const side = S.across() * 0.88, top = S.upward() * (1 - 2 * (up ? 150 : 75) / H), low = S.upward() * (1 - 2 * (up ? 260 : 110) / H);
      let X1 = -Infinity, X2 = -Infinity, Y1 = -Infinity, Y2 = -Infinity;
      for (const q of points) { const o = new T.Vector3(q[0] / 10, CAR_Y + q[1] / 10, q[2] / 10), d = o.dot(toward), x = o.dot(right), y = o.dot(above); X1 = Math.max(X1, x + side * d); X2 = Math.max(X2, side * d - x); Y1 = Math.max(Y1, y + top * d); Y2 = Math.max(Y2, low * d - y); }
      const r = Math.max((X1 + X2) / (2 * side), (Y1 + Y2) / (top + low)), cx = (X1 - X2) / 2, cy = (Y1 - top * r + low * r - Y2) / 2;
      const at = right.clone().multiplyScalar(cx).addScaledVector(above, cy);   // (its place along the view is 0: r is measured from there)
      view.look({ target: at.toArray(), r: r / (up ? 1.3 : 1), ...(fixed ? {} : { theta, phi }) });
    }
    function frame() {
      // the cylinder and the rod's tip at the start (15 cm away) across the screen; the stand's top above it
      // (an upright screen: from the far end to 4.5 cm of the rod, so that it can be taken hold of; above the middle, clear of the
      // menu button on the left. The frame itself stands 1.3 times farther back there)
      if (capacitor()) { fitCap(); return; }
      if (!near()) {
        fitShop();
        return;
      }
      if (tall()) view.look({ target: [X0 + 0.935, Y0 - 0.85, 0], r: 1.815 / 1.3 / S.across(), theta: 0, phi: 1.4 });
      else view.look({ target: [X0 + 1.35, Y0 + 0.15, 0], r: Math.max(2.6 / S.across(), 1.3 / S.upward()), theta: 0, phi: 1.4 });
    }
    function draw() {
      rig.visible = near(); shop.visible = isPaint(vals()); capG.visible = capacitor();
      if (capacitor()) { drawCap(); flow.underPanel(); return; }
      for (const one of [L.slab, L.swt]) one.l.show(false);
      if (!near()) { drawShop(); flow.underPanel(); return; }
      for (const one of [L.gun, L.ground]) one.l.show(false);
      const v = vals(), foil = isFoil(v), all = v.look === 'all', canned = canOn(), made = KAPPAS[adv() ? v.kappa : 'k35'], { way, n: toRod, gap: g } = rodAt();
      const bx = X0 + st.s / 10, rise = (THREAD - Math.sqrt(THREAD * THREAD - st.s * st.s)) / 10;
      body.position.set(bx, Y0 + rise, 0);
      threads.forEach((l, i) => { const x = (i ? 1 : -1) * hangX / 10, p = l.geometry.attributes.position; p.setXYZ(0, X0 + x, TOP, 0); p.setXYZ(1, bx + x, Y0 + rise + RAD / 10, 0); p.needsUpdate = true; });
      back.material = shells[v.obj].back; if (!foil) back.material.color.set(made.back); faceMat.color.set(foil ? shells.foil.face : made.face);
      rodG.position.set(X0 + st.tip / 10, Y0 + st.y / 10, 0); rodG.rotation.z = Math.atan2(way[1], way[0]);
      // the can and the charge on its outside
      canG.visible = canned;
      if (canned) {
        if (!canMade) makeCan();
        const { rings } = shell();
        for (const s of [1, -1]) {
          const id = s > 0 ? 'plus' : 'minus', at = shareAll(now.can, rings, s, Math.round(Math.abs(s > 0 ? now.can.f.qp : now.can.f.qm) / PER)), list = canMade[id];
          while (list.length < at.length) { const m = flat(TEX[id], 0.052); canG.add(m); list.push(m); }
          list.forEach((m, i) => { m.visible = i < at.length; if (!m.visible) return; const u = at[i], [x, r, nx, nr] = rings.at((u <= 1 ? u : 2 - u) * rings.total), up = u <= 1 ? 1 : -1; m.position.set((x - nx * 0.22) / 10, up * (r - nr * 0.22) / 10, 0.006); });
        }
      }
      // the hand, and the electrons through it
      handG.visible = handOn();
      if (handG.visible) {
        handG.position.set(bx + (v.hand === 'near' ? HAND : -HAND) / 10, Y0 + rise + RAD / 10, 0);
        const going = Math.abs(hand.goal - hand.run) > 0.4, part = ((hand.run % 1) + 1) % 1;
        handMarks.forEach((m, i) => { m.visible = going; m.position.set(0, (i + part) * 0.125, 0.12); });
      }
      const glass = sign() > 0; rodBody.material = rodCap.material = glass ? M.glass : M.rodDark;
      // the rod's marks: as many as its charge, ring by ring
      // (a (−) rod: the electrons on their way have left it)
      const shown = st.rod.map((q, k) => Math.round(Math.abs(q - (st.fly && st.fly.q < 0 && k < FRONT ? st.fly.q / FRONT : 0)) / PER));
      for (const one of rodMarks) { one.m.visible = one.j < shown[one.k]; if (!one.m.visible) continue; one.m.material.map = st.rod[one.k] > 0 ? TEX.plus : TEX.minus; placeRodMark(one, shown[one.k]); }
      // a touch: the electrons go from a (−) rod to the cylinder, or from the cylinder to a (+) rod
      flyers.forEach((m, i) => {
        m.visible = !!st.fly && i < st.fly.n; if (!m.visible) return;
        const a = (i * 0.618 % 1 - 0.5) * 2.4, far = (i + 0.5) / st.fly.n * CUT, up = ROD_R * Math.sin(a), on = [X0 + (st.tip + far * way[0] - up * way[1]) / 10, Y0 + (st.y + far * way[1] + up * way[0]) / 10];
        const deep = 0.4 + (canned ? 0 : (i % 3) * 0.45), aside = (i * 0.382 % 1 - 0.5) * 3.6, from = st.y ? [st.tip - middle() + ROD_R * way[0] - toRod[0] * ROD_R, st.y + ROD_R * way[1] - toRod[1] * ROD_R] : [shell().half, 0], at = [X0 + (middle() + from[0] - toRod[0] * deep - toRod[1] * aside) / 10, Y0 + (canned ? 0 : rise) + (from[1] - toRod[1] * deep + toRod[0] * aside) / 10];
        const late = i / st.fly.n * 0.35, u = Math.min(1, Math.max(0, (st.fly.t / FLY - late) / 0.65)), k = (st.fly.q < 0 ? u : 1 - u), e = k * k * (3 - 2 * k);
        m.position.set(on[0] + (at[0] - on[0]) * e, on[1] + (at[1] - on[1]) * e, ROD_R / 10 + 0.02);
      });
      // the cylinder's charges
      for (const one of ions) one.mesh.visible = foil && (all || one.bare);
      for (const e of electrons) { e.mesh.visible = foil && (all || e.at.extra); e.mesh.position.set(e.p[0] / 10, e.p[1] / 10, 0.001); }
      for (const one of molecules) { one.mesh.visible = !foil; one.mesh.material.opacity = all ? 1 : 0.22; one.mesh.rotation.z = one.way; }
      // the dielectric's surface charge (남는 전하만): the charge of the rings less what was put on them
      const bound = now.q.map((x, i) => x - st.free[i]), bc = now.c && now.c.map((c, m) => (st.freeC ? c.map((x, i) => x - st.freeC[m][i]) : c)), sumB = (s) => (bc ? spread(RINGS, bound, bc) : bound).reduce((t, x) => t + Math.max(0, s * x), 0);
      const bp = foil || all ? [] : shareAll({ q: bound, c: bc }, RINGS, 1, Math.round(sumB(1) / PER)), bm = foil || all ? [] : shareAll({ q: bound, c: bc }, RINGS, -1, Math.round(sumB(-1) / PER));
      boundPlus(bp.length).forEach((m, i) => { if (i < bp.length) { const p = inset(bp[i], 0.3); m.position.set(p[0] / 10, p[1] / 10, 0.002); } });
      boundMinus(bm.length).forEach((m, i) => { if (i < bm.length) { const p = inset(bm[i], 0.3); m.position.set(p[0] / 10, p[1] / 10, 0.002); } });
      // the free charge put on the insulator: where it was touched, at first the middle of the near end
      // (in rows along the face there, as close together as the marks allow, the first row at the face)
      const spots = foil ? [] : st.spots.flatMap(({ u, q }) => Array.from({ length: Math.round(Math.abs(q) / PER) }, (_, i) => ({ s: Math.sign(q), u, row: Math.floor(i / 9), col: i % 9 })));
      for (const s of [1, -1]) { const mine = spots.filter((one) => one.s === s); freeOf(s)(mine.length).forEach((m, i) => { if (i >= mine.length) return; const { u, row, col } = mine[i], p = u === 1 ? [LEN / 2 - 0.3 - row * 0.48, (col - 4) * 0.48] : inset(u + (col - 4) * 0.48 / RINGS.total, 0.3 + row * 0.48); m.position.set(p[0] / 10, p[1] / 10, 0.003); }); }
      // following one
      const fol = v.follow;
      goldRing.visible = trail.visible = fol;
      if (fol) {
        const p = foil ? followed.e.p : minusEnd(followed.mol);
        goldRing.position.set(p[0] / 10, p[1] / 10, 0.002); drawTrail(followed.pts);
      }
      // the forces: below the cylinder, where they act (the near end, the far end) and on the whole at the middle
      const neutral = Math.abs(held()) < 1e-9, even = neutral && !st.y;   // (even: the near half is all of one sign, the far half of the other)
      const f = now.f, show = v.forces, lowY = Y0 + rise - RAD / 10 - 0.07;
      const put = (a, on, x, y, force) => { const size = Math.hypot(...force); a.visible = on && size > 1e-7; if (!a.visible) return; a.position.set(x, y, 0.05); a.aim(new T.Vector3(force[0] / size, force[1] / size, 0)); a.setLength(size / perCm() / 10); };
      // (the near charges are those of the other sign than the rod's: with a (−) rod the (+) ones)
      // (off the axis: from the middle of the charge each of them is the force on)
      const ids = sign() < 0 ? ['plus', 'minus'] : ['minus', 'plus'], place = (id, x, y) => (now.v.mid ? [bx + now.v.mid[id][0] / 10, Y0 + rise + now.v.mid[id][1] / 10] : [x, y]);
      put(arrows.near, show, ...place(ids[0], bx + (LEN / 2 - 1.5) / 10, lowY), now.v[ids[0]]);
      put(arrows.far, show, ...place(ids[1], bx - (LEN / 2 - 1.5) / 10, lowY), now.v[ids[1]]);
      put(arrows.net, show, bx, st.y ? Y0 + rise : lowY - 0.13, now.v.all);
      const key3 = adv() && hasMol(v) ? [{ color: 0xb03a2e, name: '분자의 (+)가 받는 힘' }, { color: 0x2b55a8, name: '분자의 (−)가 받는 힘' }, { color: NET, name: '두 힘의 합' }].map((one) => ({ ...one, color: typeof one.color === 'number' ? `#${one.color.toString(16).padStart(6, '0')}` : one.color })) : null;
      ctx.key(key3 || (show && !canned) ? key3 || [{ color: NEAR, name: even ? '가까운 쪽 전하가 받는 힘' : `(${sign() < 0 ? '+' : '−'}) 전하가 받는 힘` }, { color: FAR_C, name: even ? '먼 쪽 전하가 받는 힘' : `(${sign() < 0 ? '−' : '+'}) 전하가 받는 힘` }, { color: NET, name: '원통이 받는 전기력' }] : []);
      drawPlane();
      const mol = drawMol(bx, Y0 + rise);
      // the gap
      const gp = ruler.geometry.attributes.position;
      const tipAt = st.y ? [X0 + (st.tip + ROD_R * (way[0] - toRod[0])) / 10, Y0 + (st.y + ROD_R * (way[1] - toRod[1])) / 10] : [X0 + st.tip / 10, Y0], faceAt = [tipAt[0] - toRod[0] * g / 10, tipAt[1] - toRod[1] * g / 10];
      ruler.visible = v.gapOn && g > 0.3;
      if (ruler.visible) { gp.setXYZ(0, faceAt[0], faceAt[1] - 0.02, 0.02); gp.setXYZ(1, tipAt[0], tipAt[1] - 0.02, 0.02); gp.needsUpdate = true; }
      name(L.gap, v.gapOn, new T.Vector3((faceAt[0] + tipAt[0]) / 2, (faceAt[1] + tipAt[1]) / 2 + 0.05, 0), g > 0.05 ? `${fix(g, 1)} cm` : '닿음');
      name(L.hand, handG.visible, handG.visible ? new T.Vector3(handG.position.x + 0.42, handG.position.y + 0.85, 0) : null, '손 (땅과 이어짐)');
      name(L.can, canned, new T.Vector3(X0 + 0.75, Y0 + CAN.rad / 10, 0), '금속 통');
      name(L.rod, true, new T.Vector3(X0 + (st.tip + (CHARGED + 4) * way[0]) / 10, Y0 + (st.y + (CHARGED + 4) * way[1] + ROD_R) / 10, 0), `대전체 ${rodLeft() > 0 ? '+' : rodLeft() < 0 ? '−' : ''}${fix(Math.abs(rodLeft()), 1)} nC`);
      name(L.obj, true, new T.Vector3(bx - LEN / 40, Y0 + rise + RAD / 10 + 0.05, 0), foil ? `은박 원통 (도체)${all ? WHO : ''}` : `${made.name} 원통 (부도체)`);
      // the values
      L.list.l.show(v.numbers);
      if (v.numbers) {
        const qp = f.qp, qm = f.qm, near = sign() < 0 ? qp : qm, farQ = sign() < 0 ? qm : qp;
        const out = canned ? [`통 바깥면 (+) ${words(now.can.f.qp)} nC · (−) ${words(now.can.f.qm)} nC`, `통 전체 ${words(st.can)} nC`, '통 안의 전기장 0 · 원통에 유도된 전하 0']
          : neutral && !st.y
          ? [`가까운 쪽 ${words(near)} nC · 먼 쪽 ${words(farQ)} nC`, ...(foil ? [`${sign() < 0 ? '먼' : '가까운'} 쪽으로 옮겨 간 전자의 전하량 ${fix(Math.abs(qm), 2)} nC`] : []), '원통 전체 0.00 nC']
          : [`(+) 부분 ${words(qp)} nC · (−) 부분 ${words(qm)} nC`, `원통 전체 ${words(held())} nC${handOn() ? ' · 전위 0 V' : ''}`];
        if (mol) out.splice(0, 9, `대전체가 분자에 만드는 전기장 ${comma(mol.e)} N/C`, `(+)가 받는 힘 ${fix(Math.hypot(...mol.plus), 2)} μN · (−)가 받는 힘 ${fix(Math.hypot(...mol.minus), 2)} μN`, `두 힘의 합 ${fix(Math.hypot(...mol.net), 2)} μN · 돌림힘 ${fix(Math.abs(mol.turn), 1)} nN·m`);
        out.push(`원통이 받는 전기력 ${forceWord(pull())}`);
        if (adv() && v.field && blanked) out.push(`빗금: ${comma(LONGEST * perE())} N/C보다 세어 화살표를 그리지 않은 곳`);
        L.list.l.write(out.join('<br>'));
        const lift = new T.Vector3(X0, Y0, 0);
        if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
      }
      flow.underPanel();
    }
    const pull = () => { const { n } = rodAt(), a = now.v.all; return st.y ? Math.hypot(...a) * Math.sign(a[0] * n[0] + a[1] * n[1]) : a[0]; };   // the force on the cylinder, + toward the rod
    const minusEnd = (one) => [one.p[0] - 0.27 * Math.cos(one.way), one.p[1] - 0.27 * Math.sin(one.way)];

    // ====================================== time: the swing, the touch, the demonstration ======================================
    const FRONT = Math.round(CUT / CHARGED * ROD_RINGS), FLY = 0.6;   // the rod's rings that a touch empties; how long the electrons take (s)
    const held = () => st.total + st.free.reduce((a, b) => a + b, 0);   // the cylinder's whole charge
    function touch() {   // the charge of the rod's front 3 cm goes to the cylinder (a (+) rod takes electrons from it), up to 15 nC there
      const all = st.rod.slice(0, FRONT).reduce((a, b) => a + b, 0), s = Math.sign(all), q = s * Math.max(0, Math.min(Math.abs(all), MOST - s * (canOn() ? st.can : handOn() ? 0 : held())));
      if (Math.abs(q) > 1e-9) st.fly = { t: 0, q, n: Math.round(Math.abs(q) / PER) };
    }
    function landed() {   // both charges change together: what the rod has lost the cylinder has gained
      const q = st.fly.q; st.fly = null;
      for (let k = 0; k < FRONT; k++) { st.rod[k] -= q / FRONT; if (Math.abs(st.rod[k]) < 1e-9) st.rod[k] = 0; }
      if (canOn()) st.can += q;
      else if (isFoil(vals())) { if (handOn()) hand.goal -= q / PER; else st.total += q; }   // (with the hand on it, it goes on to the ground)
      else putOn(q, contactU());
    }
    // charge put on the insulator about the place u of its outline: on its end round the middle (a disc of radius 1 cm), or on a
    // patch 2 cm across on its side, which has parts for every m
    function putOn(q, u) {
      const s0 = (u <= 1 ? u : 2 - u) * RINGS.total, at = RINGS.at(s0), onEnd = at[1] < 1, spot = RINGS.map((r) => (onEnd ? r.x * at[0] > 0 && r.r < 1 && Math.abs(r.x) > LEN / 2 - 0.3 : Math.abs((r.s0 + r.s1) / 2 - s0) < 1)), n = spot.filter(Boolean).length;
      st.free = st.free.map((x, i) => x + (spot[i] ? q / n : 0));
      if (!onEnd) { st.freeC ||= Array.from({ length: MODES }, () => RINGS.map(() => 0)); spot.forEach((on, i) => { if (on) for (let m = 1; m <= MODES; m++) { const a = m * Math.min(Math.PI, 1 / RINGS[i].r); st.freeC[m - 1][i] += q / n * 2 * Math.sin(a) / a; } }); }
      const was = st.spots.find((one) => Math.abs(one.u - u) < 0.02 || (onEnd && one.u === 1)); if (was) was.q += q; else st.spots.push({ u: onEnd ? 1 : u, q });
    }
    // the graph's points: the force at each distance tried, the cylinder neutral and the rod's charge whole (one list for each
    // cylinder, cleared with another charge of the rod; its sign makes no difference)
    // (심화: the charge at the near side the same way, and with the hand on the foil)
    const tried = { foil: [], paper: [], stamp: 0 }, triedQ = { foil: [], paper: [], ground: [] };
    const whole = () => !st.y && !canOn() && !handOn() && Math.abs(held()) < 1e-9 && Math.abs(Math.abs(rodLeft()) - vals().rodQ) < 1e-6;
    const grounded = () => handOn() && !st.y && Math.abs(Math.abs(rodLeft()) - vals().rodQ) < 1e-6;
    const nearQ = () => Math.abs(sign() < 0 ? now.f.qp : now.f.qm);
    function note(still) {
      const g = gap(), near = still ? 0.15 : 0.5, put = (list, y) => { if (list.some((p) => Math.abs(p[0] - g) < near)) return; list.push([g, y]); tried.stamp++; };
      if (g < 0.2 || g > GAP0 + 1e-6) return;
      if (whole()) { put(tried[vals().obj], Math.abs(now.f.all)); put(triedQ[vals().obj], nearQ()); } else if (grounded()) put(triedQ.ground, nearQ());
    }
    const forget = (ids) => { for (const id of ids) { if (tried[id]) tried[id] = []; triedQ[id] = []; } tried.stamp++; };
    function step(dt) {
      // the rod's demonstration: toward the cylinder, 2 cm a second, until it touches
      // (off the axis straight toward the nearest place on it)
      if (st.demo && !st.y) { const { half } = shell(), last = Math.max(middle() + half, half - PUSH); st.tip = Math.max(last, st.tip - 2 * dt); if (st.tip <= last) st.demo = false; }   // (no farther than it can be drawn: a cylinder that keeps away is not chased)
      else if (st.demo) { const { n, gap: g } = rodAt(), d = Math.min(2 * dt, Math.max(0, g)), to = st.tip - n[0] * d; if (to < Math.min(st.tip, 1 - LEN / 2)) st.demo = false; else { st.tip = to; st.y = Math.max(0.01, st.y - n[1] * d); if (gap() <= TOUCH) st.demo = false; } }
      const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
      for (let i = 0; i < n; i++) {
        if (vals().hold || canOn()) { st.s = 0; st.v = 0; break; }
        solve();
        const a = 100 * now.f.all / MASS - G / THREAD * st.s - DAMP * st.v;
        const s0 = st.s; st.v += a * h; st.s += st.v * h;
        if (!st.y) { if (st.s > st.tip - LEN / 2) { st.s = st.tip - LEN / 2; st.v = Math.min(0, st.v); } }   // (against the rod)
        else if (gap() < 0) { let lo = 0, hi = 1; const ds = st.s - s0; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; st.s = s0 + ds * t; if (gap() < 0) hi = t; else lo = t; } st.s = s0 + ds * lo; st.v = 0; }
      }
      if (Math.abs(hand.goal - hand.run) > 0.05) hand.run += (hand.goal - hand.run) * Math.min(1, dt * 2.5); else hand.run = hand.goal;
      const was = st.touching; st.touching = gap() <= TOUCH; if (st.touching && !was && !st.fly) touch();
      if (st.fly) { st.fly.t += dt; if (st.fly.t > FLY) landed(); }
      solve(); note(false);
    }
    // (the electrons have come to their places about 1.5 s after they were given them; their wandering does not count)
    const TOUCH = 1e-3;   // (cm) as near as this is touching
    function settled() {
      const a = 100 * now.f.all / MASS - G / THREAD * st.s, r = rodAt(), leaning = r.gap <= TOUCH && a * (r.n[0] || 1) > 0;   // (leaning: held back by the rod it rests against)
      return !st.demo && !st.fly && hand.run === hand.goal && bigStill() && (vals().hold || canOn() || (Math.abs(st.v) < 0.01 && (leaning || Math.abs(a) < 0.05))) && placedAgo > 1.5;
    }
    // the prediction's answer: shown once a guess is made and the paper, neutral, has been seen near a (+) rod
    let seen = false;
    const reveal = () => { if (seen && !answered && vals().guess1) { answered = true; ctx.set('guess1', vals().guess1); } };
    let selfPlay = false;
    const stir = () => { st.calm = 0; moved = true; if (!flow.isPlaying()) { selfPlay = true; ctx.setPlaying(true); selfPlay = false; } };
    ctx.on('play', (on) => {
      moved = true;
      if (capacitor()) return;
      if (!near()) { if (on && spray.done()) { newCar(); ctx.seek(0); } return; }
      if (on && !selfPlay && !st.demo) { if (gap() > 0.05) st.demo = true; }
      if (!on) st.demo = false;
    });
    ctx.on('wipe', (id) => { if (id === 'log2') written = false; });
    ctx.on('view', () => { if (isPaint(vals())) frame(); });
    ctx.on('tick', (t, dt) => {
      if (!dt || capacitor()) return;
      if (!near()) { for (let left = dt; left > 1e-6; left -= 0.025) spray.step(Math.min(left, 0.025)); placeInduced(dt); moved = true; if (spray.done()) ctx.setPlaying(false); return; }
      step(dt); turnBig(dt); moved = true;
      placedAgo += dt; if (isFoil(vals())) { placeElectrons(); wander(dt); }
      for (const e of electrons) { const k = Math.min(1, dt * 4); e.p[0] += (e.at.p[0] - e.p[0]) * k; e.p[1] += (e.at.p[1] - e.p[1]) * k; }
      turnMolecules(t); for (const one of molecules) { let d = one.want - one.way; d = Math.atan2(Math.sin(d), Math.cos(d)); one.way += d * Math.min(1, dt * 5); }
      if (vals().follow) { const p = isFoil(vals()) ? followed.e.p : minusEnd(followed.mol); followed.since += dt; if (followed.since > 0.05) { followed.since = 0; followed.pts.push([...p]); if (followed.pts.length > TRAIL) followed.pts.shift(); } }
      if (!isFoil(vals()) && sign() > 0 && whole() && gap() < 4) { seen = true; reveal(); }
      if (settled()) {
        note(true);
        if (!vals().follow) { st.calm += dt; if (st.calm > 0.4) ctx.setPlaying(false); }
      } else st.calm = 0;
    });

    // ====================================== the frame's events ======================================
    function snapAll() { solve(); if (isFoil(vals())) { placeElectrons(); for (const e of electrons) e.p = [...e.at.p]; } turnMolecules(0); for (const one of molecules) one.way = one.want; hand.run = hand.goal; }
    function toStart(all) {
      ctx.setPlaying(false); ctx.seek(0); st.demo = false;
      if (capacitor()) { openCap(); return; }
      if (!near()) { newCar(); return; }
      if (all) { st.y = 0; st.tip = LEN / 2 + GAP0; rub(); newBody(); }
      hand.run = hand.goal = 0;
      snapAll(); pickFollowed(); moved = true;
    }
    function views(list) {   // the fixed views on offer (the viewpoint bar is written anew when the direction changes, so it is turned away and back)
      const dir = list.includes(ctx.view.dir) ? ctx.view.dir : list[0], all = ['front', 'left', 'right', 'top'];
      VIEWS.splice(0, VIEWS.length, ...all); ctx.setView(all.find((one) => one !== ctx.view.dir && one !== dir)); VIEWS.splice(0, VIEWS.length, ...list); ctx.setView(dir);
    }
    let told = false;
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() {
        flow.restore();   // (전하 보기 is on offer only once 대전시키기 has come back)
        toStart(false);   // (first: it makes the second scene's car)
        ctx.setPlayable(!capacitor());
        views(isPaint(vals()) ? ['front', 'left', 'right', 'top'] : ['front']); frame(); goal = null;
        if (isPaint(vals()) && !told) { told = true; flow.say('분무기를 누르면 뿜고, 끌어 옮기면 자리가 바뀝니다', new T.Vector3(0, 0, 1.9), 5); }
      },
      change,
      mode() {
        if (vals().kappa !== 'k35') forget(['paper']);   // (기본 has paper only)
        if (!ctx.advanced && !near()) { st.y = 0; st.tip = LEN / 2 + GAP0; rub(); newBody(); hand.run = hand.goal = 0; }
        heed(); if (near()) { if (!ctx.advanced) toStart(true); else if (canOn()) putCan(); else toStart(false); canLabel = canOn(); seeForces(); } moved = true;
      },   // (the rod off the axis, the hand and the can are of 심화 only)
      reset() { if (capacitor()) flow.set('supply', true); toStart(true); },
    } });
    function change(id, before) {
      if (id === 'fill') {
        const thin = SLABS[vals().fill].most; if (thin && vals().thick > thin && ctx.locked.has('thick')) { flow.set('fill', before); flow.say('"끼운 것의 두께"의 잠금을 풀어 주세요', new T.Vector3(0, CAP_Y + 1, 0), 2.5); return; }
        if (vals().fill === 'none') cell.tLast = slabNow().t; else cell.last = vals().fill;   // (the slab that leaves keeps its thickness, also one taken out again on its way in: the slider's value stays while nothing is between the plates)
        const most = SLABS[vals().fill].most; if (most && vals().thick > most) { flow.set('thick', most); flow.say(`${SLABS[vals().fill].name}은 ${fix(most, 1)} cm까지 끼웁니다`, new T.Vector3(0, CAP_Y + 1, 0), 2.5); }
        settleCell();
      }
      if (id === 'thick' || id === 'supply') settleCell();
      if (id === 'gunAt' && GUNS[vals().gunAt]) { goal = null; spray.aim(GUNS[vals().gunAt]); }
      if (id === 'charged' || id === 'gunAt') toStart(true);
      if (id === 'can') { canLabel = vals().can; if (vals().can) putCan(); else { st.can = 0; heed(); solve(); stir(); } }
      if (id === 'hand') {
        heed(); stir();
      }
      if (id === 'kappa') forget(['paper']);
      if (id === 'field' || id === 'lines' || id === 'mol') seeForces();
      if ((id === 'field' || id === 'lines' || id === 'mol') && vals()[id]) { if (id === 'mol') { flow.set('field', false); flow.set('lines', false); } else flow.set('mol', false); }   // (one kind of arrow at a time)
      if (id === 'forces') { hid = false; if (vals().forces) flow.set('mol', false); }
      if (id === 'mol' || id === 'molKind' || id === 'molAt') stir();
      if (id === 'obj') seeForces();
      if (id === 'obj' || id === 'kappa') { ctx.setPlaying(false); ctx.seek(0); st.demo = false; newBody(); heed(); snapAll(); pickFollowed(); }
      if (id === 'rodQ') heed();
      if (id === 'rodQ') forget(['foil', 'paper', 'ground']);
      if (id === 'rodSign' || id === 'rodQ') { rub(); stir(); }
      if (id === 'hold') { if (vals().hold) { st.s = st.v = 0; st.tip = Math.max(LEN / 2, st.tip); } stir(); }
      if (id === 'guess1') reveal();
      if (id === 'follow') { pickFollowed(); stir(); }
      moved = true;
    }
    // with the hand on the foil the rod has 30 nC at most, by whatever way that comes about
    function heed() {
      if (!handOn() || vals().rodQ <= HANDY) return;
      const over = new T.Vector3(X0 + 0.3, Y0 + 0.75, 0);
      if (ctx.locked.has('rodQ')) { flow.set('hand', 'off'); flow.say(`"대전체의 전하량"의 잠금을 풀어 주세요`, over, 3); return; }
      flow.set('rodQ', HANDY); forget(['foil', 'paper', 'ground']); rub(); flow.say(`만지는 동안 대전체는 ${HANDY} nC까지로 합니다`, over, 3);
    }
    // the forces' arrows make way for the field's and the molecule's, and come back when those are put away
    let hid = false;
    function seeForces() {
      const v = vals(), other = adv() && (v.field || v.lines || hasMol(v));
      if (other && v.forces) { hid = true; flow.set('forces', false); } else if (!other && hid) { hid = false; flow.set('forces', true); }
    }
    // the can over the cylinder: neutral, and so is the cylinder in it (a charged one would have a field round it inside)
    function putCan() {
      const had = Math.abs(held()) > 1e-9; newBody(); hand.run = hand.goal = 0; ctx.setPlaying(false); st.demo = false;
      if (gap() < 0.5) { if (st.y) clear(0.5); else st.tip = shell().half + 0.5; }
      snapAll(); pickFollowed(); stir();
      if (had) flow.say('원통을 중성으로 되돌리고 씌웠습니다', new T.Vector3(X0, Y0 + 0.75, 0), 3);
    }
    function clear(least) { for (let i = 0; i < 40; i++) { const { n, gap: g } = rodAt(); if (g >= least - 1e-6) return; st.tip += n[0] * (least - g); st.y += n[1] * (least - g); } }   // (the rod out along the normal, until it is `least` cm away)
    function pickFollowed() {   // the one nearest the middle
      const mid = (list) => list.reduce((a, b) => (Math.hypot(...b.p) < Math.hypot(...a.p) ? b : a));
      followed.e = mid(electrons); followed.mol = mid(molecules); followed.pts = []; followed.since = 0;
    }
    let logKey = '';
    function record() {   // the same state again only renews its row
      const v = vals(), q = held(), neutral = Math.abs(q) < 1e-9 && !st.y, near = sign() < 0 ? now.f.qp : now.f.qm, f = pull(), g = gap();
      const row = [`${canOn() ? '통 속 ' : ''}${isFoil(v) ? '은박' : stuff()}${handOn() ? ' (접지)' : ''}`, words(rodLeft(), 1), g > 0.05 ? fix(g, 1) : '0 (닿음)', neutral ? words(near) : '–', words(q), forceWord(f).replace(' mN', '')], key = row.join();
      ctx.tables.log1.add(row, key === logKey && ctx.tables.log1.rows.length > 0); logKey = key;
    }
    ctx.pictures.curve = {
      key: () => `${tried.stamp}:${vals().obj}:${whole()}:${fix(gap(), 1)}:${vals().rodQ}:${stuff()}`,
      paint(gr, w, h, size) {
        const all = [...tried.foil, ...tried.paper], top = niceUp(Math.max(0.05, ...all.map((p) => p[1])) * 1.02);
        const { px, py, right, top: y0 } = axes(gr, w, h, size, { x0: 0, x1: GAP0, y0: 0, y1: top, xTicks: [0, 5, 10, 15], yTicks: [0, top / 2, top], xName: '거리 (cm)', yName: '끌어당기는 전기력 (mN)', read: { x: 1, y: (f) => forceWord(f).replace(/ \(.*$/, '') } });
        for (const id of ['foil', 'paper']) { const pts = [...tried[id]].sort((a, b) => a[0] - b[0]); for (const p of pts) dot(gr, px(p[0]), py(p[1]), size * 0.2, CURVE[id]); }
        gr.textAlign = 'right'; ['foil', 'paper'].forEach((id, i) => { const y = y0 + size * (0.9 + i * 1.35); gr.fillStyle = CURVE[id]; const name = `${id === 'foil' ? '은박' : stuff()} 원통`; gr.fillText(name, right, y); dot(gr, right - gr.measureText(name).width - size * 0.6, y, size * 0.22, CURVE[id], false); });
        gr.fillStyle = PALE; gr.fillText(`대전체 ${vals().rodQ} nC`, right, y0 + size * 3.6);
        const g = gap(), f = Math.abs(now.f.all);   // where it is now
        if (whole() && g <= GAP0 + 1e-6 && f <= top) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(px(Math.max(0, g)), py(f), size * 0.42, 0, TAU); gr.stroke(); readDot(gr, px(Math.max(0, g)), py(f)); }
      },
    };
    ctx.pictures.curveQ = {
      key: () => `${tried.stamp}:${vals().obj}:${handOn()}:${fix(gap(), 1)}:${vals().rodQ}:${vals().kappa}:${whole()}`,
      paint(gr, w, h, size) {
        const ids = ['foil', 'paper', 'ground'], names = { foil: '은박 원통', paper: `${stuff()} 원통`, ground: '은박 원통 (접지)' }, top = niceUp(Math.max(5, ...ids.flatMap((id) => triedQ[id].map((p) => p[1]))) * 1.02);
        const { px, py, right, top: y0 } = axes(gr, w, h, size, { x0: 0, x1: GAP0, y0: 0, y1: top, xTicks: [0, 5, 10, 15], yTicks: [0, top / 2, top], xName: '거리 (cm)', yName: '가까운 쪽에 유도된 전하량 (nC)', read: { x: 1, y: 2 } });
        for (const id of ids) for (const p of triedQ[id]) dot(gr, px(p[0]), py(p[1]), size * 0.2, CURVE[id]);
        gr.textAlign = 'right'; ids.forEach((id, i) => { const y = y0 + size * (0.9 + i * 1.35); gr.fillStyle = CURVE[id]; gr.fillText(names[id], right, y); dot(gr, right - gr.measureText(names[id]).width - size * 0.6, y, size * 0.22, CURVE[id], false); });
        gr.fillStyle = PALE; gr.fillText(`대전체 ${vals().rodQ} nC`, right, y0 + size * 4.95);
        const g = gap(), q = nearQ(); if ((whole() || grounded()) && g <= GAP0 + 1e-6 && q <= top) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(px(Math.max(0, g)), py(q), size * 0.42, 0, TAU); gr.stroke(); readDot(gr, px(Math.max(0, g)), py(q)); }
      },
    };
    ctx.on('action', (id) => { if (id === 'molTurn') { const m = molNow(); big.way = (m.e ? m.toward : 0) + Math.PI / 2; big.spin = 0; stir(); } if (id === 'rub') { rub(); stir(); } if (id === 'rec1') record(); if (id === 'rec2') recordPaint(); if (id === 'rec3') recordCap(); moved = true; });

    // ====================================== handling: the rod along its line; the nozzle over its dome ======================================
    let grab = null, goal = null;   // goal: the direction (u) the nozzle is turning to
    const SNAP = Math.cos(7 * Math.PI / 180), TAP = 0.009;   // within 7° of 앞, 위, 옆 it goes there; a press that moves less than this angle (about 8 px) is a tap
    // The direction on the dome under the pointer. A line of sight can meet the dome twice, and its rim (the lowest round) is taken
    // when it passes outside: of these, the one nearest the pointer and the nozzle's present place, so that it does not jump across.
    const domeO = new T.Vector3(), domeD = new T.Vector3();
    function underPointer(r, along) {
      const size = DOME.map((x) => x + along), put = (v) => [v.x / size[0], v.y / size[1], v.z / size[2]];
      domeO.copy(r.origin).sub(shop.position).multiplyScalar(10).sub(new T.Vector3(...MIDDLE)); domeD.copy(r.direction);
      const at = (t) => domeO.clone().addScaledVector(domeD, t), o = put(domeO), d = put(domeD), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const a = dot3(d, d), b = dot3(o, d) / a, disc = b * b - (dot3(o, o) - 1) / a, list = [];
      if (disc > 0) for (const t of [-b - Math.sqrt(disc), -b + Math.sqrt(disc)]) { const u = put(at(t)); if (u[1] >= 0) list.push(u); }
      else { const u = put(at(-b)); u[1] = Math.max(0, u[1]); list.push(unit(u)); }
      if (domeD.y < -1e-3) { const u = put(at(-domeO.y / domeD.y)); u[1] = 0; if (Math.hypot(...u) > 1e-3) list.push(unit(u)); }
      const where = new T.Vector3(), now = spray.gun.u, stay = domeD.y < -0.95 ? 0.2 : 0.35;   // (from straight above the dome's side is seen edge on: a little across is far along it)
      const cost = (u) => { where.set(...u.map((x, i) => x * size[i])).sub(domeO); const off = where.lengthSq() - where.dot(domeD) ** 2; return Math.sqrt(Math.max(0, off)) + stay * Math.hypot(...u.map((x, i) => (x - now[i]) * size[i])); };
      return list.sort((x, y) => cost(x) - cost(y))[0] || now;
    }
    function turnNozzle(dt) {   // toward the goal, over the dome
      const now = spray.gun.u, dot = now.reduce((t, x, i) => t + x * goal[i], 0), angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      const k = Math.min(1, dt * 28, dt * 7 / Math.max(1e-6, angle));   // (at most 7 rad/s: across the car it swings round, not leaps)
      const u = unit(now.map((x, i) => x + (goal[i] - x) * k + (dot < -0.5 && i === 1 ? 0.3 * k : 0))); u[1] = Math.max(0, u[1]);
      const there = Math.hypot(...u.map((x, i) => x - goal[i])) < 0.004;
      spray.aim(there ? goal : unit(u)); if (there && !grab) goal = null;
      spray.solve(); if (!flow.isPlaying()) placeInduced(dt); moved = true;
    }
    const nozzle = {
      pick(r) {
        const g = spray.gun, at = (k) => new T.Vector3(...g.p.map((x, i) => (x - g.d[i] * k) / 10)).add(shop.position), a = at(0), on = new T.Vector3();
        return Math.sqrt(Math.max(0, r.distanceSqToSegment(a, at(GUN_LONG), null, on))) < (tall() ? 0.45 : 0.3) ? { along: on.distanceTo(a) * 10 } : null;   // (the square comes out just below 0 for a press on its very middle)
      },
      start(grip, r) { grab = { along: grip.along, from: r.direction.clone(), tap: true }; return true; },
      move(r) {
        if (grab.tap && r.direction.angleTo(grab.from) < TAP) return;
        if (ctx.locked.has('gunAt')) { if (!grab.told) flow.say('잠금', new T.Vector3(...spray.gun.p).multiplyScalar(0.1).add(shop.position).add(new T.Vector3(0, 0.4, 0)), 2); grab.told = true; return; }
        grab.tap = false; const u = underPointer(r, grab.along);
        goal = Object.values(GUNS).find((one) => one.reduce((t, x, i) => t + x * u[i], 0) > SNAP) || u;
      },
      end() {
        if (grab.told) return; if (grab.tap) { ctx.setPlaying(!flow.isPlaying()); return; }   // (a tap: sprays, or stops)
        if (goal) flow.set('gunAt', Object.keys(GUNS).find((id) => GUNS[id] === goal) || '');
      },
    };
    const axisPoint = new T.Vector3(), axisDir = new T.Vector3(1, 0, 0);
    function slideTo(x) {   // along the axis
      const { half } = shell(), still = vals().hold || canOn();
      st.tip = Math.min(LEN / 2 + farthest(), Math.max(still ? half : half - PUSH, x)); if (!still && st.tip - half < st.s) { st.s = st.tip - half; st.v = 0; }   // (pushing the cylinder)
      stir();
    }
    // 심화: anywhere in the upright plane through the axis, at its height or above; near the axis it goes onto it
    const onPlane = (r) => { if (Math.abs(r.direction.z) < 0.22) return null; const t = -r.origin.z / r.direction.z; return t > 0 ? [(r.origin.x + r.direction.x * t - X0) * 10, (r.origin.y + r.direction.y * t - Y0) * 10] : null; };
    const HIGH = 14;
    function takeTo(x, y) {
      if (y < 0.8 && (x > middle() || !st.y)) { st.y = 0; slideTo(x); return; }
      st.y = Math.min(HIGH, Math.max(0.8, y)); st.tip = Math.min(LEN / 2 + farthest(), Math.max(-LEN / 2 + 1, x)); if (gap() < 0) clear(0); stir();
    }
    view.setTool({
      pick(r) {
        if (capacitor()) return capTool.pick(r);
        if (!near()) return nozzle.pick(r);
        const { way } = rodAt(), a = new T.Vector3(X0 + st.tip / 10, Y0 + st.y / 10, 0), b = a.clone().add(new T.Vector3(way[0], way[1], 0).multiplyScalar(ROD_LONG / 10));
        return r.distanceSqToSegment(a, b) < 0.3 * 0.3 ? { rod: true } : null;
      },
      cursor: (grip) => (grip ? (grip.cap ? 'pointer' : 'grab') : ''),
      start(grip, r) {
        if (grip.cap) { grab = { cap: grip.cap, from: r.direction.clone() }; return true; }
        if (!near()) return nozzle.start(grip, r);
        if (adv()) { const p = onPlane(r); if (!p) return false; st.demo = false; grab = { off: [p[0] - st.tip, p[1] - st.y] }; return true; }
        axisPoint.set(X0, Y0, 0); const t = S.along(r, axisPoint, axisDir); if (t === null) return false;
        st.demo = false; grab = { off: t * 10 - st.tip }; return true;
      },
      move(r) {
        if (grab.cap) { if (r.direction.angleTo(grab.from) > TAP * 2) grab.off = true; return; }
        if (!near()) { nozzle.move(r); return; }
        if (adv()) { const p = onPlane(r); if (p) takeTo(p[0] - grab.off[0], p[1] - grab.off[1]); return; }
        const t = S.along(r, axisPoint, axisDir); if (t === null) return;
        slideTo(t * 10 - grab.off);
      },
      end() { if (grab?.cap) { if (!grab.off) capTool.press(grab.cap); } else if (!near()) nozzle.end(); grab = null; moved = true; },
    });

    let tallWas = tall(), wideWas = S.across(), framed = false, last = performance.now();
    view.onUpdate(() => { const wide = S.across(), same = tall() === tallWas; if (same && (near() || Math.abs(wide / wideWas - 1) < 0.08)) return false; tallWas = tall(); wideWas = wide; if (near() && st.tip - LEN / 2 > farthest()) { st.tip = LEN / 2 + farthest(); if (st.y && gap() < 0) clear(0); stir(); } frame(); moved = true; return true; });
    snapAll(); pickFollowed();
    return {
      leave() { VIEWS.splice(0, VIEWS.length, 'front'); },
      state: () => ({ cell: { ...cell }, y: st.y, can: now.can && { total: st.can, ...now.can.f }, hand: { ...hand }, spots: st.spots, v: now.v, nozzle: spray && [...spray.gun.u], tip: st.tip, s: st.s, gap: gap(), rod: rodLeft(), total: st.total, free: st.free.reduce((a, b) => a + b, 0), f: { ...now.f }, counts: { ...counts }, electrons: electrons.length, ions: ions.length }),
      update() {
        const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t;
        if (!framed) { framed = true; frame(); }
        if (goal && isPaint(vals())) turnNozzle(dt);
        if (capacitor()) turnCell(dt);
        flow.tick(dt); if (cameraMoved()) moved = true;
        if (drawn.late && t - drawn.at >= drawn.cost * 4) moved = true;   // (the field's last drawing was put off)
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
