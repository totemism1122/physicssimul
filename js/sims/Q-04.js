// Q-04 The Lorentz force (3D), in four scenes. One unit of the scene is 10 cm; vectors are the scene's x (right), y (up), z (front).
//
// A wire swing over a magnet: a U of copper wire (6 cm across, legs of 8 cm) hangs over a disc magnet. The magnet is taken as
// the currents round its side (rings, by the exact field of a ring); the force on the wire is Σ I Δl × B over all three sides,
// and the swing turns about its hooks under that and its weight, slightly damped.
// A circle in an even field: between the round poles of an electromagnet, in a level plane. Drawn from the formulas r = mv/qB
// and T = 2πm/qB, so what is written and what is drawn are the same.
// A cyclotron: the same magnet with two D-shaped cans; followed step by step (Boris), the electric field only in the gap.
// A helix, and the Earth: in a long coil (from the formulas), and round a model Earth, a dipole (step by step).
import { createStage, GOLD, TAU, axes, dot, fix, line, minus, niceUp, readDot, sci } from '../frame/stage.js';
import { createFlow, it } from '../frame/flow.js';

// The force's arrow: 1 cm stands for so many 10⁻¹⁴ N. Its length over the circle's radius is F/r = q²B²/m, the same at every
// speed, so whether its tip would pass the circle's centre is settled by the ion and the field alone.
export const F_UNIT = { k1: 1, k2: 2, k5: 5 };
export const reach = (q, B, k) => force(q, 1, B) / (F_UNIT[k] * 1e-14) / radius(q, 1, B);
export const unitFor = (q, B, k) => Object.keys(F_UNIT).find((one) => F_UNIT[one] >= F_UNIT[k] && reach(q, B, one) <= 1);
const isSwing = (v) => v.scene === 'swing', isOrbit = (v) => v.scene === 'orbit', isCyclo = (v) => v.scene === 'cyclo', isSpiral = (v) => v.scene === 'spiral';
// 심화: in the box also a speed selector (an electric field added) and a mass spectrometer; in the coil also a magnetic bottle
const isRound = (v) => isOrbit(v) && v.setup2 === 'box', isSel = (v) => isOrbit(v) && v.setup2 === 'sel', isMass = (v) => isOrbit(v) && v.setup2 === 'mass';
const isCoil = (v) => isSpiral(v) && v.where === 'coil', isEarth = (v) => isSpiral(v) && v.where === 'earth', isBottle = (v) => isCoil(v) && v.bottle, isHelix = (v) => isCoil(v) && !v.bottle;
// the colours of the textbook's figures: velocity, force, field, current, parts of the velocity, track, lines of the field
const INK = { v: '#1f8a4c', f: '#7b3fc4', fE: '#a884d8', b: '#2563c9', i: '#d1342b', part: '#c96a12', track: '#c2307f', line: '#24345c' };
const SKY = { v: '#56d68c', track: '#ff7fbd', line: '#a9c0ff' };   // the same things out in space, where the dark ones would not be seen
const RAD = Math.PI / 180;
const answers = { pushQ: '', turnQ: '', dirQ: '', perQ: '', halfQ: '', helixQ: '', earthQ: '' };   // the answers of the predictions, once seen: the option is marked (결과)

// ====================================================================================================================
// the physics
// ====================================================================================================================
export const E = 1.6e-19, MP = 1.67e-27;   // the elementary charge (C); the mass of a hydrogen ion (kg)
export const IONS = {
  hp: { z: 1, a: 1, name: 'H⁺', color: 0xd9584a }, hm: { z: -1, a: 1, name: 'H⁻', color: 0x4f7fd0 },
  hep: { z: 1, a: 4, name: 'He⁺', color: 0xd98a2b }, he2: { z: 2, a: 4, name: 'He²⁺', color: 0xb03a5b },
};
// v in 10⁵ m/s, B in T → cm, μs, N
export const radius = (ion, v, B) => MP * ion.a * v * 1e5 / (Math.abs(ion.z) * E * B) * 100;
export const period = (ion, B) => TAU * MP * ion.a / (Math.abs(ion.z) * E * B) * 1e6;
export const force = (ion, v, B) => Math.abs(ion.z) * E * v * 1e5 * B;
export const energy = (ion, v) => 0.5 * MP * ion.a * (v * 1e5) ** 2 / E / 1000;   // keV

// ---------- a circle in the level plane: places [x, z] in cm; angles from +x toward the back (as seen from above, anticlockwise) ----------
// sense: +1 anticlockwise from above: (+) charges with the field pointing down
export const senseOf = (ion, down) => Math.sign(ion.z) * (down ? 1 : -1);
export function circleAt(p0, ang, r, sense, phi) {   // phi: how far round (rad, ≥ 0)
  const a = ang + sense * phi, cx = p0[0] - sense * r * Math.sin(ang), cz = p0[1] - sense * r * Math.cos(ang);
  return { x: cx + sense * r * Math.sin(a), z: cz + sense * r * Math.cos(a), ang: a, cx, cz };
}
// how far round (rad) it goes before it meets the wall of the round box (R cm); Infinity: never
export function wallAt(p0, ang, r, sense, R) {
  const out = (phi) => { const q = circleAt(p0, ang, r, sense, phi); return Math.hypot(q.x, q.z) > R; };
  for (let k = 1; k <= 1440; k++) if (out(k * TAU / 1440)) { let lo = (k - 1) * TAU / 1440, hi = k * TAU / 1440; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (out(m)) hi = m; else lo = m; } return lo; }
  return Infinity;
}

// when (as a part of a turn) the circle passes nearest to a place, and how near (cm)
export function nearest(p0, ang, r, sense, spot) {
  const c = circleAt(p0, ang, r, sense, 0), dx = spot[0] - c.cx, dz = spot[1] - c.cz, a = Math.atan2(sense * dx, sense * dz);
  return { turn: (((sense * (a - ang)) / TAU) % 1 + 1) % 1, off: Math.abs(Math.hypot(dx, dz) - r) };
}
export const HOME = [0, 10];   // where the ion is let go at first (cm): the four ions' circles all close inside the box with the first settings
// the targets, each on the circle of one setting [ion, T, 10⁵ m/s, how far round (°)] from HOME, let go to the right
export const AIMS = [['hp', 0.2, 12, 140], ['hm', 0.3, 14, 120], ['hep', 0.3, 8, 100], ['he2', 0.2, 9, 200], ['hp', 0.15, 14, 250], ['hm', 0.1, 5, 80]].map(([id, B, v, deg]) => { const p = circleAt(HOME, 0, radius(IONS[id], v, B), senseOf(IONS[id], true), deg * RAD); return [Math.round(p.x * 2) / 2, Math.round(p.z * 2) / 2]; });
export const AIM_R = 1;   // the target's radius (cm)

// ---------- the magnet of the swing: rings round the y axis, its top at y = 0 (cm, μT, A) ----------
function KE(m) {   // the complete elliptic integrals (as Q-03)
  let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), sum = c * c / 2, p = 0.5;
  for (let n = 0; n < 30 && Math.abs(c) > 1e-15; n++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; sum += p * c * c; }
  const K = Math.PI / (2 * a); return [K, K * (1 - sum)];
}
export const DISC = { a: 0.75, t: 0.5, Br: 1.2 }, SW = { w: 6, l: 8, lam: 1.55e-3 / 0.22, g: 9.8 };   // the magnet (cm, T); the swing: across, legs (cm), kg/m
const LAYERS = 10, RINGS = Array.from({ length: LAYERS }, (_, k) => -(k + 0.5) * DISC.t / LAYERS), RING_I = DISC.Br / (4e-7 * Math.PI) * DISC.t / 100 / LAYERS;
// the field at height y over its top, ρ from its axis: [up, outward] in T (the N pole up)
export function discField(y, rho) {
  let by = 0, br = 0; const a = DISC.a;
  for (const h of RINGS) {
    const u = y - h, S = (a + rho) ** 2 + u * u, D = (a - rho) ** 2 + u * u, [K, L] = KE(Math.min(4 * a * rho / S, 1 - 1e-15)), q = Math.sqrt(S);
    by += 20 * RING_I / q * (K + (a * a - rho * rho - u * u) / D * L);
    if (rho > 1e-9) br += 20 * RING_I * u / (rho * q) * (-K + (a * a + rho * rho + u * u) / D * L);
  }
  return [by * 1e-6, br * 1e-6];
}
// For 1 A toward the front along the bottom wire and the N pole up, the swing at angle phi (toward +x), the wire d cm over the
// magnet when it hangs straight: the turning effect about the hooks (N·m), the force on the bottom wire (x, y; N)
export function swingPush(phi, d, n = 48) {
  const L = SW.l / 100, W = SW.w / 100, s = Math.sin(phi), c = Math.cos(phi); let turn = 0, fx = 0, fy = 0;
  const at = (h, z) => { const x = h * s, y = d / 100 + L - h * c, rho = Math.hypot(x, z), [by, br] = discField(y * 100, rho * 100); return [rho ? br * x / rho : 0, by, rho ? br * z / rho : 0]; };
  for (let k = 0; k < n; k++) {
    const z = ((k + 0.5) / n - 0.5) * W, b = at(L, z), dz = W / n, Fx = -dz * b[1], Fy = dz * b[0];   // Δl = +z: Δl × B = (−Δz By, Δz Bx, 0)
    fx += Fx; fy += Fy; turn += L * s * Fy + L * c * Fx;
    const h = (k + 0.5) / n * L, dh = L / n;   // the legs: down at the back, up at the front
    for (const [zz, way] of [[-W / 2, 1], [W / 2, -1]]) { const q = at(h, zz), dx = way * s * dh, dy = -way * c * dh, gx = dy * q[2], gy = -dx * q[2]; turn += h * s * gy + h * c * gx; }
  }
  return { turn, fx, fy };
}
const LEG = SW.lam * SW.l / 100, BAR = SW.lam * SW.w / 100;
export const SWING_I = (BAR + 2 * LEG / 3) * (SW.l / 100) ** 2, SWING_W = SW.g * (BAR + LEG) * SW.l / 100;   // its moment of inertia; its weight's turning effect at 90°
export const DAMP = 0.7;   // (1/s) how fast its speed is lost, chosen so that it comes to rest in a few swings
// the turning effect at every degree, kept for the distance in use
const TABLES = new Map();
export function pushTable(d) {
  const key = d.toFixed(2); if (!TABLES.has(key)) { if (TABLES.size > 80) TABLES.clear(); TABLES.set(key, Array.from({ length: 81 }, (_, k) => swingPush((k - 40) * RAD, d, 32).turn)); }
  return TABLES.get(key);
}
export function swingStep(s, dt, d, I) {   // s: { phi, w }; I: the current, its sign with the poles'
  const tab = pushTable(d), at = Math.max(0, Math.min(79.999, s.phi / RAD + 40)), k = Math.floor(at), turn = I * (tab[k] + (tab[k + 1] - tab[k]) * (at - k));
  s.w += ((turn - SWING_W * Math.sin(s.phi)) / SWING_I - 2 * DAMP * s.w) * dt; s.phi += s.w * dt;
}

// how fast the free electrons drift along the copper wire (1 mm across, 8.5 × 10²⁸ of them in 1 m³), mm/s for 1 A
export const DRIFT = 1 / (8.5e28 * Math.PI * 0.0005 ** 2 * E) * 1000;

// ---------- the cyclotron: H⁺ from rest in the middle; the field down; the voltage swings with the ion's own period ----------
export const DEE = { R: 25, gap: 2, out: 20 };   // the cans' radius and the gap (cm); beyond `out` at the front it goes into the way out
// (n places kept for each turn, `fine` steps between them: with 720 steps a turn it came out a turn late at 0.3 T, 10 kV and at 0.45 T, 20 kV)
// ion, f: 심화 — another (+) ion; the voltage's own frequency (MHz; 0: the ion's). Out of step it may never come out: given up after 30 turns or 5 μs ('lost')
export function cyclotron(B, kV, ion = IONS.hp, f = 0, n = 720, fine = 32) {
  const q = ion.z * E / (ion.a * MP), w = q * B, wf = f ? TAU * f * 1e6 : w, dt = TAU / w / n / fine, half = DEE.gap / 200, V = kV * 1000, T = Math.tan(w * dt / 2), S = 2 * T / (1 + T * T);
  let x = 0, z = 0, vx = 0, vz = 0, t = 0, side = 0, end = '', steps = 0; const pts = [[0, 0, 0, 0]], cross = [];   // pts: [x, z (cm), speed (m/s), passes]
  const most = f ? Math.min(30 * n, 5e-6 / (dt * fine)) : 30 * n;
  while (pts.length < most) {
    const F = Math.abs(x) < half ? -V * Math.cos(wf * t) / DEE.gap * 100 : 0;   // (first toward −x)
    let ax = vx + q * F * dt / 2, az = vz; const px = ax + az * T, pz = az - ax * T; ax += pz * S; az -= px * S;
    vx = ax + q * F * dt / 2; vz = az; const x0 = x; x += vx * dt; z += vz * dt; t += dt;
    if (x0 <= half && x > half && side !== 1 || x0 >= -half && x < -half && side !== -1) { side = Math.sign(x); cross.push(t * 1e6); }
    if (++steps % fine === 0) pts.push([x * 100, z * 100, Math.hypot(vx, vz), cross.length]);
    const r = Math.hypot(x, z) * 100;
    if (z > 0 && x0 < half + 0.001 && x >= half + 0.001 && r >= DEE.out) { end = 'out'; break; }
    if (r >= DEE.R) { end = 'wall'; break; }
  }
  // then straight on, along the way out, 33 cm
  const gone = pts.length, step = dt * fine;   // gone: the first place on the way out
  if (end === 'out') { const v = Math.hypot(vx, vz), m = Math.ceil(0.33 / v / step); for (let k = 0; k < m; k++) { x += vx * step; z += vz * step; pts.push([x * 100, z * 100, v, cross.length]); } }
  return { pts, cross, gone, dt: step * 1e6, end: end || 'lost', half: Math.PI / wf * 1e6 };   // (μs)
}

const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
// ---------- the helix in the coil: from [−40, 0, 0], the field along +x ----------
export const COIL = { L: 80, R: 10 };
export function helixAt(ion, v, B, theta, t) {   // t in μs → cm
  const r = radius(ion, v * Math.sin(theta), B), a = TAU * t / period(ion, B), s = Math.sign(ion.z);
  return { x: -COIL.L / 2 + v * Math.cos(theta) * 10 * t, y: r * Math.sin(a), z: -s * r * (1 - Math.cos(a)), r, a, s };   // (10⁵ m/s = 10 cm/μs)
}

// ---------- 심화: an electric field Ez (10⁵ V/m, + to the front) added in the box: the ion goes round while the circle's middle moves on at E/B ----------
// → its place (cm) and velocity (10⁵ m/s) after t μs
export function crossedAt(p0, ang, v, ion, B, down, Ez, t) {
  const by = down ? -B : B, on = -Ez / by, ux = v * Math.cos(ang) - on, uz = -v * Math.sin(ang), u = Math.hypot(ux, uz), sense = senseOf(ion, down);   // on: how fast the middle moves along x
  const q = circleAt(p0, Math.atan2(-uz, ux), radius(ion, u, B), sense, TAU * t / period(ion, B));
  return { x: q.x + on * 10 * t, z: q.z, vx: on + u * Math.cos(q.ang), vz: -u * Math.sin(q.ang) };
}
export function crossedWall(p0, ang, v, ion, B, down, Ez, R) {   // when it meets the wall (μs)
  // (the middle moves on, however slowly: looked for until it has gone 50 cm; with no electric field, once round)
  const T0 = period(ion, B), turns = Ez ? 50 * B / Math.abs(Ez) / 10 / T0 + 2 : 1, h = T0 / 720, out = (t) => { const q = crossedAt(p0, ang, v, ion, B, down, Ez, t); return Math.hypot(q.x, q.z) > R; };
  for (let k = 1; k <= 720 * turns; k++) if (out(k * h)) { let lo = (k - 1) * h, hi = k * h; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (out(m)) hi = m; else lo = m; } return lo; }
  return Infinity;
}

// ---------- 심화: the mass spectrometer: straight through the speed selector, then half a circle back to the plate ----------
export const SPEC = { x: 18, long: 12, R: 25 };   // the slit (x cm, at z = 0); the selector's length before it
const nuclide = (a, el, part) => ({ z: 1, a, el, part });   // part: how much of the element it is (%)
export const SAMPLES = { ne: { name: '네온', list: [nuclide(20, 'Ne', 90.5), nuclide(22, 'Ne', 9.3)] }, cl: { name: '염소', list: [nuclide(35, 'Cl', 75.8), nuclide(37, 'Cl', 24.2)] }, x: { name: '모르는 원소', list: [nuclide(24, '', 79), nuclide(25, '', 10), nuclide(26, '', 11)] } };
const ends = new Map();   // where each circle meets the wall: found once
function endOf(ion, v, B) { const key = `${ion.a}|${v}|${B}`; if (!ends.has(key)) ends.set(key, wallAt([SPEC.x, 0], Math.PI / 2, radius(ion, v, B), 1, SPEC.R)); return ends.get(key); }
export function specAt(ion, v, B, t) {   // → { x, z (cm), ang, state: 'in' | 'round' | 'plate' | 'wall' }
  const s = v * 10 * t; if (s < SPEC.long) return { x: SPEC.x, z: SPEC.long - s, ang: Math.PI / 2, state: 'in' };
  const r = radius(ion, v, B), wall = endOf(ion, v, B), last = Math.min(Math.PI, wall), phi = Math.min(last, (s - SPEC.long) / r), q = circleAt([SPEC.x, 0], Math.PI / 2, r, 1, phi);
  return { x: q.x, z: q.z, ang: q.ang, state: phi < last ? 'round' : wall < Math.PI ? 'wall' : 'plate' };
}

// ---------- 심화: the magnetic bottle: the long coil's even field with a ring's field added at either end ----------
export const BOTTLE = { k: 2, x: 32, a: 14 };   // each ring: its own field in its middle, as a multiple of the coil's; where (cm); its radius (cm)
export function bottleField(x, rho, B) {   // → [along the axis, outward] (T)
  let along = 1, out = 0; const a = BOTTLE.a;
  for (const x0 of [-BOTTLE.x, BOTTLE.x]) {
    const u = x - x0, S = (a + rho) ** 2 + u * u, D = (a - rho) ** 2 + u * u, [K, L] = KE(4 * a * rho / S), q = Math.sqrt(S), c = BOTTLE.k * a / Math.PI;
    along += c / q * (K + (a * a - rho * rho - u * u) / D * L); if (rho > 1e-6) out += c * u / (rho * q) * (-K + (a * a + rho * rho + u * u) / D * L);
  }
  return [along * B, out * B];
}
export const bottleVector = (p, B) => { const rho = Math.hypot(p[1], p[2]), [a, o] = bottleField(p[0], rho, B); return [a, rho ? o * p[1] / rho : 0, rho ? o * p[2] / rho : 0]; };
export function bottleStep(o, ion, B, most = Infinity, n = 160) {   // one step of o: { p (cm), v (cm/μs) }, no longer than `most`; returns how long it was (μs)
  const w1 = ion.z * E / (ion.a * MP) * 1e-6, dt = Math.min(most, TAU / (Math.abs(w1) * Math.hypot(...bottleVector(o.p, B))) / n), p = o.p, v = o.v;
  for (let i = 0; i < 3; i++) p[i] += v[i] * dt / 2;
  const C = bottleVector(p, B), m = Math.hypot(...C), t = Math.tan(w1 * m * dt / 2), h = C.map((c) => c / m * t), s = 2 / (1 + t * t), a = cross(v, h), w = cross(a.map((c, i) => c + v[i]), h);
  for (let i = 0; i < 3; i++) { v[i] += w[i] * s; p[i] += v[i] * dt / 2; }
  return dt;
}
// the angle (°) at the middle over which it is turned back before the rings, from sin²θ / B staying the same
export const bottleAngle = Math.asin(Math.sqrt(bottleField(0, 0, 1)[0] / bottleField(BOTTLE.x, 0, 1)[0])) / RAD;

// ---------- the model Earth: a dipole; lengths in the Earth's radii, the speed 1 ----------
export function dipole(x, y, z, k) { const r2 = x * x + y * y + z * z, r = Math.sqrt(r2), c = k / (r2 * r2 * r); return [-3 * c * y * x, -3 * c * y * y + c * r2, -3 * c * y * z]; }
export function fly(o, k, sign, most = Infinity, fine = 0.12) {   // one step of o: { p, v }, no longer than `most`; returns how long it was
  const m = Math.hypot(...dipole(...o.p, k)), dt = Math.min(most, fine / m, 0.05 * Math.hypot(...o.p)), p = o.p, v = o.v;
  for (let i = 0; i < 3; i++) p[i] += v[i] * dt / 2;
  const C = dipole(...p, k), cm = Math.hypot(...C), T = Math.tan(sign * cm * dt / 2), h = C.map((c) => c / cm * T), s = 2 / (1 + T * T), a = cross(v, h), w = cross(a.map((c, i) => c + v[i]), h);
  for (let i = 0; i < 3; i++) { v[i] += w[i] * s; p[i] += v[i] * dt / 2; }
  return dt;
}
// 심화: where it turns back, from sin²θ / B staying the same: sin²θ = cos⁶λ / √(1 + 3 sin²λ); the angle at the equator under which it comes down to the ground first
export function turnLat(deg) { const want = Math.sin(deg * RAD) ** 2; let lo = 0, hi = 90; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, s = Math.sin(m * RAD), c = Math.cos(m * RAD); if (c ** 6 / Math.sqrt(1 + 3 * s * s) > want) lo = m; else hi = m; } return lo; }
export const lossAngle = (place) => Math.asin(Math.sqrt(1 / (place ** 3 * Math.sqrt(4 - 3 / place)))) / RAD;
export const TIGHT = 0.08;   // the circle it goes round, as a part of its distance from the Earth's middle: the same wherever it starts
export const strengthFor = (place) => place * place / TIGHT;
export const WIND = { k: 16, n: 600, wide: 3.5, from: 9, far: 11 };   // (from the right: what comes down is then on the side seen first)
export const windStart = (i) => { const r = WIND.wide * Math.sqrt((i + 0.5) / WIND.n), a = i * 2.39996323; return { p: [WIND.from, r * Math.sin(a), -r * Math.cos(a)], v: [-1, 0, 0] }; };
export const WIND_BARE = Array.from({ length: WIND.n }, (_, i) => windStart(i).p).filter((p) => Math.hypot(p[1], p[2]) < 1).length;   // how many would come down if there were no field

// ====================================================================================================================
const NEAR = 15 * RAD;   // "almost along the line": the tilt that lets it follow its line down (it must drift sideways a little as it goes)
export default {
  premise: (v, advanced) => (isSwing(v) ? '도선에 이어진 전선과 지구 자기장의 영향은 무시합니다. 힘은 도선을 짧은 조각으로 나누어, 조각마다 받는 힘을 더한 값입니다' + (v.elec ? '<br>자유 전자는 크게, 실제보다 훨씬 빠르게 그렸습니다. 전자마다 제멋대로 빠르게 움직이는 것은 빼고 평균만 그렸습니다' : '')
    : isSel(v) ? '전기장과 자기장은 상자 안에 고르게 있다고 봅니다. 중력과 상대론 효과는 무시합니다<br>속도 화살표 1 cm는 2×10⁵ m/s입니다'
    : isMass(v) ? '동위 원소의 질량은 1.67×10⁻²⁷ kg의 정수배로 봅니다. 선택기에는 전기장과 자기장이 함께 있고, 그 뒤에는 자기장만 있습니다<br>선택기를 지나지 못한 이온은 그리지 않았습니다. 이온들을 함께 보내지만 서로 미치는 힘은 무시합니다<br>속도 화살표 1 cm는 1×10⁵ m/s, 힘 화살표 1 cm는 1×10⁻¹⁴ N입니다'
    : isOrbit(v) ? '자기장은 두 극 사이에서만 균일하다고 보고, 중력과 상대론 효과는 무시합니다<br>속도 화살표 1 cm는 2×10⁵ m/s입니다'
    : isCyclo(v) ? '전기장은 두 통 사이의 틈에만, 자기장은 통 안에 고르게 있다고 봅니다. 중력과 상대론 효과는 무시합니다<br>통의 색은 전위를 나타냅니다(붉을수록 높음). 화살표 1 cm는 속도 10×10⁵ m/s, 힘 1×10⁻¹³ N으로, 원운동 장면과 다릅니다' + (advanced ? '<br>(<i>qBR</i>)² / 2<i>m</i>의 <i>R</i>는 한가운데에서 나가는 곳까지의 20 cm입니다. 원의 중심이 한가운데라고 본 어림값입니다' : '')
    : isBottle(v) ? '긴 코일의 고른 자기장에 양 끝의 둥근 코일이 만드는 자기장을 더했습니다(매우 큰 전류가 필요합니다). 중력은 무시합니다<br>속도 화살표 1 cm는 1×10⁵ m/s입니다. 힘 화살표는 그리지 않았습니다'
    : isCoil(v) ? '코일 속의 자기장은 균일하다고 봅니다(이만한 자기장에는 매우 큰 전류가 필요합니다). 중력은 무시합니다<br>속도 화살표 1 cm는 1×10⁵ m/s입니다'
    : '크기와 빠르기를 바꾼 모형입니다. 지구 자기장은 자전축을 따라 놓인 막대자석의 자기장으로 봅니다<br>입자의 빠르기는 놓은 자리마다 원의 크기가 잘 보이도록 정했습니다. 태양풍은 (+)입자만, 실제보다 빠르게 보냅니다. 닿는 위도는 입자의 빠르기에 따라 달라집니다. 실제 태양풍은 지구 자기장의 모양도 바꿉니다' + (advanced ? '<br>어림한 위도와 각은 입자가 도는 원이 매우 작을 때의 값입니다' : '')),
  clock: (t, v) => (isOrbit(v) || isCyclo(v) || isCoil(v) ? `${(t * 0.2).toFixed(2)} μs` : `${t.toFixed(1)} s`),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1.2, 0], r: 4, theta: 0.55, phi: 1.2, rMax: 24 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'swing', options: [{ id: 'swing', label: '도선 그네' }, { id: 'orbit', label: '균일한 자기장 속의 원운동' }, { id: 'cyclo', label: '사이클로트론' }, { id: 'spiral', label: '나선 운동과 지구 자기장' }] },
      { id: 'dist', label: '도선과 자석 사이의 거리', kind: 'slider', min: 0.5, max: 4, step: 0.1, value: 1, digits: 1, unit: ' cm', when: isSwing },
      { id: 'amps', label: '전류의 세기', kind: 'slider', min: 0.5, max: 3, step: 0.5, value: 2, digits: 1, unit: ' A', when: isSwing },
      { id: 'ampsDir', label: '아래쪽 도선의 전류의 방향', kind: 'choice', value: 'front', options: [{ id: 'front', label: '앞으로' }, { id: 'back', label: '뒤로' }], when: isSwing },
      { id: 'pole', label: '자석의 위쪽 극', kind: 'choice', value: 'N', options: [{ id: 'N', label: 'N극' }, { id: 'S', label: 'S극' }], when: isSwing },
      { id: 'where', label: '자기장', kind: 'choice', value: 'coil', options: [{ id: 'coil', label: '긴 코일 속' }, { id: 'earth', label: '지구 자기장(모형)' }], when: isSpiral },
      { id: 'setup2', label: '장치', kind: 'choice', value: 'box', advanced: true, options: [{ id: 'box', label: '자기장만' }, { id: 'sel', label: '속도 선택기 (전기장 더하기)' }, { id: 'mass', label: '질량 분석기' }], when: isOrbit },
      { id: 'sample', label: '시료', kind: 'choice', value: 'ne', advanced: true, options: Object.entries(SAMPLES).map(([id, o]) => ({ id, label: o.name })), when: isMass },
      { id: 'ion', label: '입자', kind: 'choice', value: 'hp', options: Object.entries(IONS).map(([id, o]) => ({ id, label: o.name })), when: (v) => isRound(v) || isSel(v) || isCoil(v) },
      { id: 'field', label: '자기장의 세기', kind: 'slider', min: 0.1, max: 0.5, step: 0.05, value: 0.2, digits: 2, unit: ' T', when: isOrbit },
      { id: 'fieldDir', label: '자기장의 방향', kind: 'choice', value: 'down', options: [{ id: 'down', label: '아래로' }, { id: 'up', label: '위로' }], when: (v) => isRound(v) || isSel(v) },
      { id: 'efield', label: '전기장의 세기', kind: 'slider', min: 0, max: (v) => (isMass(v) ? 2 : 4), step: 0.1, value: 1, digits: 1, unit: '×10⁵ V/m', advanced: true, when: (v) => isSel(v) || isMass(v) },
      { id: 'efDir', label: '전기장의 방향', kind: 'choice', value: 'front', advanced: true, options: [{ id: 'front', label: '앞으로' }, { id: 'back', label: '뒤로' }], when: isSel },
      { id: 'speed', label: '속력', kind: 'slider', min: 0, max: 20, step: 0.5, value: 8, digits: 1, unit: '×10⁵ m/s', when: (v) => isRound(v) || isSel(v) },
      { id: 'fieldC', label: '자기장의 세기', kind: 'slider', min: 0.3, max: 0.5, step: 0.05, value: 0.5, digits: 2, unit: ' T', when: isCyclo },
      { id: 'ionC', label: '입자', kind: 'choice', value: 'hp', advanced: true, options: ['hp', 'hep', 'he2'].map((id) => ({ id, label: IONS[id].name })), when: isCyclo },
      { id: 'tune', label: '교류 진동수 직접 맞추기', kind: 'toggle', advanced: true, when: isCyclo },
      { id: 'freq', label: '교류 전원의 진동수', kind: 'slider', min: 1, max: 9, step: 0.05, value: 5, digits: 2, unit: ' MHz', advanced: true, when: (v) => isCyclo(v) && v.tune },
      { id: 'volt', label: '전압의 최댓값', kind: 'slider', min: 10, max: 50, step: 10, value: 30, unit: ' kV', when: isCyclo },
      { id: 'fieldS', label: '자기장의 세기', kind: 'slider', min: 0.2, max: 0.5, step: 0.05, value: 0.4, digits: 2, unit: ' T', when: isCoil },
      { id: 'speedS', label: '속력', kind: 'slider', min: 0, max: 20, step: 0.5, value: 10, digits: 1, unit: '×10⁵ m/s', when: isCoil },
      { id: 'theta', label: '자기장과 속도 사이의 각', kind: 'slider', min: 0, max: 90, step: 1, value: 60, unit: '°', when: isCoil },
      { id: 'bottle', label: '양 끝에 코일 더하기 (자기 병)', kind: 'toggle', advanced: true, when: isCoil },
      { id: 'charge', label: '입자의 전하', kind: 'choice', value: 'plus', options: [{ id: 'plus', label: '(+)' }, { id: 'minus', label: '(−)' }], when: isEarth },
      { id: 'place', label: '놓는 자리 (지구 중심에서)', kind: 'slider', min: 2, max: 5, step: 0.5, value: 3, digits: 1, unit: ' 배', when: isEarth },
      { id: 'pitch', label: '자기장과 속도 사이의 각', kind: 'slider', min: 20, max: 90, step: 5, value: 50, unit: '°', when: isEarth },
      { id: 'along', label: '자기력선과 거의 나란히 쏘기', kind: 'action', when: isEarth },
      { id: 'wind', label: '태양풍 보내기', kind: 'action', when: isEarth },
    ],
    graph: [
      { id: 'forceD', label: '힘–거리', kind: 'graph', picture: 'forceD', tall: true, when: isSwing },
      { id: 'forceI', label: '힘–전류', kind: 'graph', picture: 'forceI', tall: true, when: isSwing },
      { id: 'fieldZ', label: '자기장–도선 위의 자리', kind: 'graph', picture: 'fieldZ', tall: true, advanced: true, when: isSwing },
      { id: 'radiusV', label: '반지름–속력', kind: 'graph', picture: 'radiusV', tall: true, when: isRound },
      { id: 'periodV', label: '주기–속력', kind: 'graph', picture: 'periodV', tall: true, when: isRound },
      { id: 'speedT', label: '속력–시간', kind: 'graph', picture: 'speedT', tall: true, when: (v) => isRound(v) || isSel(v) },
      { id: 'spectrum', label: '질량 스펙트럼', kind: 'graph', picture: 'spectrum', tall: true, advanced: true, when: isMass },
      { id: 'cycV', label: '속력–시간', kind: 'graph', picture: 'cycV', tall: true, when: isCyclo },
      { id: 'cycR', label: '반지름–시간', kind: 'graph', picture: 'cycR', tall: true, when: isCyclo },
      { id: 'helixR', label: '반지름–각', kind: 'graph', picture: 'helixR', tall: true, when: isHelix },
      { id: 'helixD', label: '간격–각', kind: 'graph', picture: 'helixD', tall: true, when: isHelix },
      { id: 'fieldX', label: '자기장–자리', kind: 'graph', picture: 'fieldX', tall: true, advanced: true, when: isBottle },
      { id: 'latT', label: '위도–시간', kind: 'graph', picture: 'latT', tall: true, when: isEarth },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }],
    layers: [
      { id: 'lines', label: '자기력선', kind: 'toggle', value: true },
      { id: 'round', label: '원의 중심과 반지름', kind: 'toggle', when: isRound },
      { id: 'square', label: '직각 표시', kind: 'toggle', when: isRound },
      { id: 'elec', label: '도선 속 자유 전자(모형)', kind: 'toggle', when: isSwing },
      ...[['scaleF', 'k1', (v) => isRound(v) || isSel(v)], ['scaleC', 'k5', isHelix]].map(([id, value, when]) => ({ id, label: '힘 화살표의 길이', kind: 'choice', value, options: Object.entries(F_UNIT).map(([k, n]) => ({ id: k, label: `1 cm에 ${n}×10⁻¹⁴ N` })), when })),
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'pushQ', label: '예측: 스위치를 닫으면 그네는', kind: 'choice', value: '', when: isSwing,
        options: [['pull', '자석 쪽으로 끌려간다'], ['side', '옆으로 밀린다'], ['none', '움직이지 않는다']].map(([id, text]) => ({ id, get label() { return text + (answers.pushQ === id ? ' (결과)' : ''); } })) },
      { id: 'turnQ', label: '예측: 전류의 방향을 반대로 하면 그네는', kind: 'choice', value: '', when: isSwing,
        options: [['same', '같은 쪽으로 밀린다'], ['opp', '반대쪽으로 밀린다'], ['none', '움직이지 않는다']].map(([id, text]) => ({ id, get label() { return text + (answers.turnQ === id ? ' (결과)' : ''); } })) },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isSwing },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSwing,
        text: '스위치를 닫고 그네가 처음 흔들린 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 힘은 그네가 똑바로 매달린 자리에서 아래쪽 도선이 받는 힘, 밀린 쪽은 정면에서 본 쪽입니다.',
        columns: [{ label: '거리', unit: 'cm' }, { label: '전류', unit: 'A' }, { label: '전류의 방향' }, { label: '자석의 위쪽 극' }, { label: '힘', unit: 'mN', result: true }, { label: '처음 흔들린 가장 큰 각', unit: '°', result: true }, { label: '밀린 쪽', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isSwing,
        text: '① 스위치를 닫으면 도선이 받는 힘 <i>F</i>는 어느 쪽인가요? 전류 <i>I</i>의 방향, 자기장 <i>B</i>의 방향과 각각 어떤 각을 이루나요?<br>② 자석과의 거리를 0.5 cm, 1 cm, 2 cm, 4 cm로 바꾸며 기록해 보세요. 힘이 달라지는 까닭을 자기력선의 간격으로 설명해 보세요.<br>③ 전류의 방향만 바꾸면, 자석의 극만 바꾸면, 둘 다 바꾸면 그네는 각각 어느 쪽으로 밀리나요?<br>④ 거리를 그대로 두고 전류를 1 A, 2 A, 3 A로 바꾸어 보세요. "힘–전류" 그래프의 점은 어떤 모양으로 놓이나요?<br>⑤ "도선 속 자유 전자"를 켜 보세요. 전자는 전류와 반대 방향으로 움직이는데, 전자가 받는 힘은 왜 도선이 밀리는 쪽과 같을까요?<br>⑥ 전류가 흐르지 않으면 도선 속의 전자는 왜 도선을 밀지 못할까요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isSwing,
        text: '① 가운데의 자기장으로 어림한 <i>BIl</i>은 실제로 받는 힘보다 몇 배 큰가요?<br>② "자기장–도선 위의 자리" 그래프를 켜 보세요. 어림이 어긋나는 까닭을 자기장이 센 부분의 길이로 설명해 보세요.<br>③ 자석에서 도선을 멀리하면 어림값과 실제 힘의 비는 어떻게 되나요?<br>④ <i>F</i> = <i>BIl</i>을 그대로 쓸 수 있으려면 자석이 어떤 모양이어야 할까요?' },
      { id: 'dirQ', label: '예측: 움직이는 입자가 자기장에서 받는 힘의 방향은', kind: 'choice', value: '', when: isRound,
        options: [['line', '자기장과 나란하다'], ['way', '속도와 나란하다'], ['both', '자기장과 속도에 모두 수직이다']].map(([id, text]) => ({ id, get label() { return text + (answers.dirQ === id ? ' (결과)' : ''); } })) },
      { id: 'perQ', label: '예측: 속력을 2배로 하면 한 바퀴 도는 데 걸리는 시간은', kind: 'choice', value: '', when: isRound,
        options: [['half', '절반이 된다'], ['same', '그대로이다'], ['twice', '2배가 된다']].map(([id, text]) => ({ id, get label() { return text + (answers.perQ === id ? ' (결과)' : ''); } })) },
      { id: 'aim', label: '도전: 과녁 맞히기', kind: 'toggle', when: isRound },
      { id: 'aimNext', label: '다른 과녁', kind: 'action', when: (v) => isRound(v) && v.aim },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isRound },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isRound,
        text: '입자가 한 바퀴 돈 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 도는 방향은 위에서 본 것입니다.',
        columns: [{ label: '입자' }, { label: '속력', unit: '10⁵ m/s' }, { label: '자기장', unit: 'T' }, { label: '방향' }, { label: '힘', unit: '10⁻¹⁴ N', result: true }, { label: '반지름', unit: 'cm', result: true }, { label: '주기', unit: 'μs', result: true }, { label: '도는 방향', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isRound,
        text: '① "직각 표시"를 켜고 입자를 발사해 보세요. 힘 <i>F</i>는 속도 <i>v</i>, 자기장 <i>B</i>와 각각 어떤 각을 이루나요? 힘은 원의 어느 곳을 향하나요?<br>② 힘을 계속 받는데도 속력과 운동 에너지가 그대로인 까닭은 무엇일까요? 힘의 방향과 움직이는 방향으로 설명해 보세요.<br>③ 속력을 4, 8, 16 (×10⁵ m/s)로 바꾸며 기록해 보세요. 반지름과 주기는 어떻게 되나요?<br>④ 자기장의 세기를 2배로 하면 힘, 반지름, 주기는 각각 몇 배가 되나요?<br>⑤ H⁺를 H⁻로 바꾸면 무엇이 달라지고 무엇이 그대로인가요? 자기장의 방향을 뒤집었을 때와 비교해 보세요.<br>⑥ H⁺, He⁺, He²⁺를 같은 속력으로 쏘아 보세요. 반지름의 비를 전하량과 질량으로 설명해 보세요.<br>⑦ 속력을 0으로 하면 입자는 힘을 받나요? 전기장 속에 놓은 입자와 무엇이 다른가요?' },
      { id: 'rec6', label: '지금 값 기록', kind: 'action', advanced: true, when: isSel },
      { id: 'log6', label: '기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isSel,
        text: '입자가 상자 벽에 닿은 뒤(전기장이 0이면 한 바퀴 돈 뒤) "지금 값 기록"을 누르면 한 줄씩 적습니다. 자취는 출발할 때 어느 쪽으로 휘는지입니다.',
        columns: [{ label: '입자' }, { label: '자기장', unit: 'T' }, { label: '전기장', unit: '10⁵ V/m' }, { label: '처음 속력', unit: '10⁵ m/s' }, { label: '나중 속력', unit: '10⁵ m/s', result: true }, { label: '자취', result: true }] },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isSel,
        text: '① 전기장을 더하면 입자의 속력이 달라집니다. 자기장만 있을 때와 다른 까닭을 힘이 하는 일로 설명해 보세요.<br>② 전기장의 세기를 바꾸어 입자가 곧게 지나가게 해 보세요. 그때 전기력과 자기력은 어떤 관계인가요?<br>③ 곧게 지나가는 속력을 전기장 <i>E</i>와 자기장 <i>B</i>로 나타내 보세요.<br>④ 같은 조건에서 입자를 H⁻, He²⁺로 바꾸어도 곧게 지나갈까요? 까닭은 무엇일까요?<br>⑤ 속력이 더 빠른 입자와 더 느린 입자는 각각 어느 쪽으로 휘나요?' },
      { id: 'rec7', label: '지금 값 기록', kind: 'action', advanced: true, when: isMass },
      { id: 'log7', label: '기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isMass,
        text: '이온이 모두 닿은 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 닿은 자리는 슬릿에서 잰 거리입니다.',
        columns: [{ label: '시료' }, { label: '전기장', unit: '10⁵ V/m' }, { label: '자기장', unit: 'T' }, { label: '속력', unit: '10⁵ m/s', result: true }, { label: '닿은 자리', unit: 'cm', result: true }] },
      { id: 'think2b', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isMass,
        text: '① 속도 선택기를 지난 이온의 속력이 모두 같은 까닭은 무엇인가요?<br>② 슬릿에서 닿은 자리까지의 거리는 원의 반지름의 몇 배인가요?<br>③ 네온의 두 동위 원소가 닿은 자리의 비는 질량의 비와 어떤 관계인가요?<br>④ 시료를 "모르는 원소"로 바꾸어 보세요. 닿은 자리에서 반지름을 구하고 <i>m</i> = <i>qBr</i> / <i>v</i>로 질량을 계산해 보세요. 1.67×10⁻²⁷ kg의 몇 배인가요? 주기율표에서 어떤 원소일지 찾아보세요.<br>⑤ "질량 스펙트럼"에서 막대의 높이는 무엇을 뜻할까요?' },
      { id: 'halfQ', label: '예측: 입자가 빨라지면 반 바퀴 도는 데 걸리는 시간은', kind: 'choice', value: '', when: (v) => isCyclo(v) && !v.tune,
        options: [['less', '짧아진다'], ['same', '거의 그대로이다'], ['more', '길어진다']].map(([id, text]) => ({ id, get label() { return text + (answers.halfQ === id ? ' (결과)' : ''); } })) },
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isCyclo },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isCyclo,
        text: '입자가 나간 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 시간은 출발해서 통을 나갈 때까지입니다.',
        columns: [{ label: '자기장', unit: 'T' }, { label: '전압의 최댓값', unit: 'kV' }, { label: '교류 진동수', unit: 'MHz', result: true }, { label: '틈을 지난 횟수', unit: '회', result: true }, { label: '나온 속력', unit: '10⁵ m/s', result: true }, { label: '나온 운동 에너지', unit: 'keV', result: true }, { label: '시간', unit: 'μs', result: true }, { label: '입자', advanced: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isCyclo,
        text: '① "속력–시간" 그래프를 켜고 재생해 보세요. 속력이 커지는 때는 입자가 어디에 있을 때인가요? 통 속에서는 속력이 왜 그대로일까요?<br>② 입자를 빠르게 하는 것은 전기장인가요, 자기장인가요? 자기장은 어떤 역할을 하나요?<br>③ 원이 커지는데도 반 바퀴에 걸리는 시간이 거의 같은 까닭을 <i>T</i> = 2π<i>m</i> / <i>qB</i>로 설명해 보세요.<br>④ 틈의 전기장 방향이 바뀌지 않는다면 입자는 어떻게 될까요? 교류 주기의 절반과 반 바퀴에 걸린 시간을 비교해 보세요.<br>⑤ 자취의 간격은 바깥으로 갈수록 왜 좁아질까요?<br>⑥ 자기장 0.5 T에서 전압을 10, 30, 50 kV로 바꾸며 기록해 보세요. 틈을 지난 횟수와 나온 운동 에너지는 어떻게 다른가요?<br>⑦ 전압 30 kV에서 자기장을 0.3, 0.4, 0.5 T로 바꾸어 보세요. 더 큰 에너지를 얻으려면 무엇을 바꾸어야 할까요?' },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isCyclo,
        text: '① 자기장 0.5 T, 전압 10 kV로 하고 "교류 진동수 직접 맞추기"를 켜서 H⁺가 통 밖으로 나오게 해 보세요. 어떤 진동수에서 나오나요?<br>② 진동수가 맞지 않으면 입자가 빨라지다가 다시 느려지는 까닭은 무엇일까요?<br>③ 입자를 He²⁺, He⁺로 바꾸면 맞는 진동수는 어떻게 달라지나요? <i>f</i> = <i>qB</i> / 2π<i>m</i>으로 설명해 보세요.<br>④ 나온 운동 에너지를 (<i>qBR</i>)² / 2<i>m</i>과 비교해 보세요. 이 식에 전압이 없는 까닭은 무엇일까요?<br>⑤ 자기장 0.5 T, 전압 30 kV에서 H⁺와 He²⁺의 나온 운동 에너지가 거의 같은 까닭을 식으로 설명해 보세요.' },
      { id: 'helixQ', label: '예측: 속력은 그대로 두고 각을 줄이면 나선은', kind: 'choice', value: '', when: isHelix,
        options: [['long', '원은 작아지고 간격은 넓어진다'], ['small', '원도 간격도 작아진다'], ['big', '원은 커지고 간격은 좁아진다']].map(([id, text]) => ({ id, get label() { return text + (answers.helixQ === id ? ' (결과)' : ''); } })) },
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isHelix },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isHelix,
        text: '입자가 한 바퀴 돌거나 코일을 지난 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 각은 자기장과 속도 사이의 각, 거리는 한 바퀴 도는 동안 자기장 방향으로 나아가는 거리입니다.',
        columns: [{ label: '입자' }, { label: '속력', unit: '10⁵ m/s' }, { label: '자기장', unit: 'T' }, { label: '각', unit: '°' }, { label: '반지름', unit: 'cm', result: true }, { label: '주기', unit: 'μs', result: true }, { label: '거리', unit: 'cm', result: true }] },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isHelix,
        text: '① 자기장과 속도 사이의 각을 0°, 60°, 90°로 바꾸어 발사해 보세요. 자취는 각각 어떤 모양인가요?<br>② 속도를 자기장과 나란한 성분 <i>v</i> cos <i>θ</i>와 수직인 성분 <i>v</i> sin <i>θ</i>로 나누어 봅시다. 원운동을 하게 하는 것은 어느 성분인가요? 앞으로 나아가게 하는 것은 어느 성분인가요?<br>③ 각을 80°, 60°, 40°, 20°로 바꾸며 기록해 보세요. 반지름, 주기, 한 바퀴에 나아가는 거리는 각각 어떻게 되나요?<br>④ 자기장 방향으로 나아가는 빠르기가 변하지 않는 까닭을 힘의 방향으로 설명해 보세요.<br>⑤ 자기장을 0.2 T에서 0.4 T로 바꾸면 나선의 반지름과 간격은 어떻게 될까요?' },
      { id: 'rec8', label: '지금 값 기록', kind: 'action', advanced: true, when: isBottle },
      { id: 'log8', label: '기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isBottle,
        text: '입자가 되돌아오거나 빠져나간 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 자리는 코일 가운데에서 잰 거리입니다.',
        columns: [{ label: '입자' }, { label: '속력', unit: '10⁵ m/s' }, { label: '처음 각', unit: '°' }, { label: '되돌아온 자리', unit: 'cm', result: true }, { label: '그곳의 자기장', unit: 'T', result: true }, { label: '결과', result: true }] },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isBottle,
        text: '① 양 끝에서 입자가 도는 원의 크기와 나선의 간격은 어떻게 달라지나요?<br>② 되돌아오는 곳에서 자기장과 속도 사이의 각은 몇 도인가요?<br>③ 각을 80°, 60°, 45°, 30°로 바꾸며 기록해 보세요. 어떤 입자가 빠져나가나요?<br>④ 자기력선이 모이는 곳에서 힘의 방향이 코일의 축과 정확히 수직인지 생각해 보세요. 입자를 되돌리는 것은 힘의 어느 성분일까요?<br>⑤ sin² <i>θ</i> / <i>B</i>가 거의 그대로임을 이용해 되돌아오는 곳의 자기장을 구해 보세요.<br>⑥ 지구 자기장은 자기 병과 어떤 점이 비슷한가요?' },
      { id: 'earthQ', label: '예측: 지구 자기장 속에서 비스듬히 쏜 입자는', kind: 'choice', value: '', when: isEarth,
        options: [['fall', '곧바로 지구에 떨어진다'], ['trap', '자기력선을 감으며 남북을 오간다'], ['away', '자기력선을 가로질러 멀리 나간다']].map(([id, text]) => ({ id, get label() { return text + (answers.earthQ === id ? ' (결과)' : ''); } })) },
      { id: 'rec5', label: '지금 값 기록', kind: 'action', when: isEarth },
      { id: 'log5', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isEarth,
        text: '입자가 남북을 한 번 오가거나 대기에 닿은 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 자리는 지구 중심에서 지구 반지름의 몇 배인지, 각은 자기장과 속도 사이의 각입니다.',
        columns: [{ label: '전하' }, { label: '놓은 자리', unit: '배' }, { label: '각', unit: '°' }, { label: '처음 되돌아온 위도', unit: '°', result: true }, { label: '대기에 닿은 위도', unit: '°', result: true }, { label: '옮겨 간 쪽', result: true }, { label: '어림한 위도', unit: '°', result: true, advanced: true }] },
      { id: 'think5', label: '생각해 볼 것', kind: 'note', when: isEarth,
        text: '① 입자는 자기력선을 어떤 모양으로 따라가나요? 긴 코일 속의 운동과 비교해 보세요.<br>② 남북을 오가는 동안 속력은 어떻게 되나요? 그 까닭을 자기장이 작용하는 힘의 방향으로 설명해 보세요.<br>③ 지구에 가까워질수록 자기력선의 간격과 입자가 도는 원의 크기는 어떻게 달라지나요?<br>④ (+)입자와 (−)입자는 각각 동쪽과 서쪽 가운데 어느 쪽으로 옮겨 가나요?<br>⑤ 자기장과 속도 사이의 각을 70°, 50°, 30°로 바꾸며 기록해 보세요. 되돌아오는 위도는 어떻게 달라지나요?<br>⑥ "자기력선과 거의 나란히 쏘기"를 누르면 입자는 어디에 닿나요? 놓는 자리를 2배, 3배, 5배로 바꾸어 보세요.<br>⑦ "태양풍 보내기"를 눌러 보세요. 지구에 닿은 입자의 수를 자기장이 없을 때와 비교해 보세요. 지구 자기장은 어떤 역할을 하나요?<br>⑧ 지구 둘레에 이렇게 갇힌 입자가 모인 영역을 밴앨런대라고 합니다. 밴앨런대가 지구를 둘러싼 도넛 모양인 까닭을 입자의 운동으로 설명해 보세요.' },
      { id: 'think5a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isEarth,
        text: '① 되돌아온 위도를 어림한 위도와 비교해 보세요. 각이 작을수록 차이가 커지는 까닭은 무엇일까요?<br>② 어림한 위도의 식에는 놓은 자리, 전하, 속력이 없습니다. 바꾸어 가며 확인해 보세요.<br>③ 놓는 자리가 멀수록 대기에 닿는 각이 작아지는 까닭을 자기장의 세기로 설명해 보세요.' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('로런츠 힘', 60, 96);
    g.font = 'italic 52px Georgia, serif'; g.fillText('F = qvB', 640, 190); g.fillText('r = mv / qB', 640, 290);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
    g.beginPath(); g.arc(330, 250, 92, 0, TAU); g.stroke();
    for (const x of [230, 330, 430]) for (const y of [160, 250, 340]) { g.beginPath(); g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.moveTo(x + 9, y - 9); g.lineTo(x - 9, y + 9); g.stroke(); }
    g.beginPath(); g.arc(422, 250, 12, 0, TAU); g.fill();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    // (the Earth is seen out in space: the room and the bench, as the frame built them, are put away then — taken here, before
    // anything of this simulation is added; as M-06)
    const roomParts = view.scene.children.filter((o) => o !== world && !o.isLight), benchParts = world.children.filter((o) => o !== world.userData.things);
    let moved = true; for (const id of Object.keys(answers)) answers[id] = '';
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, cameraMoved } = S;
    const vals = () => ctx.values, X = (cm) => cm / 10, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0);
    const M = { steel: mat(0x8f96a8), dark: mat(0x3a4057), pale: mat(0xf2efe9), copper: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), box: mat(0x5b6b8c), red: mat(0xc8392f, { roughness: 0.7 }), black: mat(0x2b2b2b, { roughness: 0.7 }), rubber: mat(0xe9e4da), cord: mat(0x4f6b57), N: mat(0xd9584a), S: mat(0x4f7fd0), iron: mat(0x7d8496) };
    const L = { fe: labelOf(false, 0.03), v: labelOf(false, 0.03), f: labelOf(false, 0.03), b: labelOf(false, 0.03), i: labelOf(false, 0.03), va: labelOf(false, 0.03), vb: labelOf(false, 0.03), one: labelOf(false, 0.1), n: labelOf(false, 0.05), s: labelOf(false, 0.05), sw: labelOf(false, 0.08), src: labelOf(false, 0.08), out: labelOf(false, 0.08), list: labelOf(true, 0), aim: labelOf(false, 0.08), mid: labelOf(false, 0.03), th: labelOf(false, 0.03), fE: labelOf(false, 0.03), pa: labelOf(false, 0.05), pb: labelOf(false, 0.05), m0: labelOf(false, 0.06), m1: labelOf(false, 0.06), m2: labelOf(false, 0.06), tip: labelOf(false, 0.1) };
    L.list.keep = true;
    const bold = (t) => `<b style="font-family: Georgia, serif; font-style: italic">${t}</b>`;

    // ====================================== lines drawn as bands that face the camera ======================================
    function bands(color, half, order = 4, most = 4000) {
      let pos, way, side, alpha, idx; const geo = new T.BufferGeometry();
      // (the room grows when a drawing needs it: none is cut short)
      const room = (need) => { if (pos && need <= most) return; if (pos) { most = Math.ceil(need * 1.25); geo.dispose(); }
        pos = new Float32Array(most * 3); way = new Float32Array(most * 3); side = new Float32Array(most); alpha = new Float32Array(most); idx = new Uint32Array(most * 3);
        for (const [key, a, n] of [['position', pos, 3], ['way', way, 3], ['side', side, 1], ['alpha', alpha, 1]]) geo.setAttribute(key, new T.BufferAttribute(a, n)); geo.setIndex(new T.BufferAttribute(idx, 1)); };
      room(most);
      const mesh = new T.Mesh(geo, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { uC: { value: new T.Color(color) }, uHalf: { value: half } },
        vertexShader: 'attribute vec3 way; attribute float side, alpha; uniform float uHalf; varying float vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 o = cross(normalMatrix * way, normalize(p.xyz)); float m = length(o); p.xyz += (m > 1e-4 ? o / m : vec3(1.0, 0.0, 0.0)) * side * uHalf; vA = alpha; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'uniform vec3 uC; varying float vA; void main() { gl_FragColor = vec4(uC, vA);\n#include <colorspace_fragment>\n}' }));
      mesh.frustumCulled = false; mesh.renderOrder = order;
      mesh.draw = (paths) => {   // paths: [{ pts: [[x, y, z], …], a }] in scene units; a: how strong
        room(paths.reduce((sum, p) => sum + p.pts.length * 2, 0)); let n = 0, k = 0;
        for (const { pts, a = 1 } of paths) pts.forEach((p, i) => {
          const s = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)], dx = e[0] - s[0], dy = e[1] - s[1], dz = e[2] - s[2], d = Math.hypot(dx, dy, dz) || 1;
          for (const q of [-1, 1]) { pos.set(p, n * 3); way[n * 3] = dx / d; way[n * 3 + 1] = dy / d; way[n * 3 + 2] = dz / d; side[n] = q; alpha[n++] = a; }
          if (i) { idx.set([n - 4, n - 3, n - 2, n - 2, n - 3, n - 1], k); k += 6; }
        });
        geo.setDrawRange(0, k); for (const key of ['position', 'way', 'side', 'alpha']) geo.attributes[key].needsUpdate = true; geo.index.needsUpdate = true;
      };
      return mesh;
    }
    // small cones telling which way the lines of the field run
    function heads(parent, most, size) {
      const mesh = new T.InstancedMesh(new T.ConeGeometry(size * 0.3, size, 10), new T.MeshBasicMaterial({ color: INK.line }), most), m = new T.Matrix4(), q = new T.Quaternion(), one = V3(1, 1, 1); mesh.frustumCulled = false; parent.add(mesh);
      mesh.draw = (list) => { list.forEach(([p, d], k) => mesh.setMatrixAt(k, m.compose(p, q.setFromUnitVectors(UP, d), one))); mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; };
      return mesh;
    }
    const arrowTo = (arrow, from, dir, length) => { arrow.visible = length > 1e-4; if (arrow.visible) { arrow.position.copy(from); arrow.setLength(length); arrow.aim(dir); } return from.clone().addScaledVector(dir, length); };
    const arrows = { v: kit.arrow(INK.v, 0.02), f: kit.arrow(INK.f, 0.02), b: kit.arrow(INK.b, 0.02), i: kit.arrow(INK.i, 0.02), va: kit.arrow(INK.part, 0.013), vb: kit.arrow(INK.part, 0.013), fE: kit.arrow(INK.fE, 0.02) };
    const small = { v: kit.arrow(INK.v, 0.009), fe: kit.arrow(INK.f, 0.006), f: kit.arrow(INK.f, 0.009), b: kit.arrow(INK.b, 0.009), i: kit.arrow(INK.i, 0.009) };   // (the swing is looked at from near)
    for (const a of [...Object.values(arrows), ...Object.values(small)]) world.add(a);
    const handle = add(world, new T.SphereGeometry(0.07, 18, 12), new T.MeshBasicMaterial({ color: INK.v, transparent: true, opacity: 0.35, depthTest: false }), 0, 0, 0, false, false); handle.renderOrder = 9;   // round the head of the arrow that may be dragged

    // ====================================== 1. the wire swing ======================================
    const SG = new T.Group(); world.add(SG);
    const HOOK = 1.35, WIRE = HOOK - X(SW.l);   // how high the hooks are; the bottom wire when it hangs straight
    const POST = -0.32;   // (the posts stand to the left: from the front the wire and the magnet are in sight between them)
    for (const z of [-1, 1]) {
      const zz = z * 0.55; add(SG, cyl(0.02, 0.02, HOOK - 0.08, 12), M.steel, POST, (HOOK - 0.08) / 2, zz); add(SG, box(0.34, 0.04, 0.2), M.dark, POST, 0.02, zz);
      add(SG, box(0.2, 0.1, 0.17), M.rubber, POST, HOOK - 0.02, zz);
      add(SG, cyl(0.008, 0.008, -POST, 6), M.steel, POST / 2, HOOK + 0.035, z * 0.48).rotation.z = Math.PI / 2;
      const clip = add(SG, new T.TorusGeometry(0.035, 0.008, 8, 20), M.steel, 0, HOOK, z * 0.3); clip.rotation.y = Math.PI / 2; add(SG, cyl(0.008, 0.008, 0.2, 6), M.steel, 0, HOOK + 0.035, z * 0.38).rotation.x = Math.PI / 2;
    }
    const swing = new T.Group(); swing.position.y = HOOK; SG.add(swing);
    const wire = mat(0xb8722f, { roughness: 0.4, metalness: 0.35 }), thin = 0.012;   // (drawn 2.4 mm thick: it is 1 mm)
    for (const z of [-0.3, 0.3]) add(swing, cyl(thin, thin, X(SW.l), 10), wire, 0, -X(SW.l) / 2, z);
    const barWire = add(swing, cyl(thin, thin, X(SW.w), 10), wire, 0, -X(SW.l), 0); barWire.rotation.x = Math.PI / 2;
    // the free electrons in the bottom wire, drawn as a wider clear one
    const elecG = new T.Group(); elecG.position.y = -X(SW.l); swing.add(elecG); const ELECTRONS = 14, SEEN = 0.8 / 6; let drift = 0;   // SEEN: about where the marked one is (0.8 cm in front of the middle: beside the arrow of the whole force)
    const spotE = (k) => ((((k + 0.5) / ELECTRONS + drift) % 1) + 1) % 1 - 0.5;   // where the k-th is along the wire (−½ at the back, ½ in front)
    const markedE = () => { let one = 0; for (let k = 1; k < ELECTRONS; k++) if (Math.abs(spotE(k) - SEEN) < Math.abs(spotE(one) - SEEN)) one = k; return one; }, placeE = () => spotE(markedE());
    add(elecG, cyl(0.036, 0.036, X(SW.w), 20), new T.MeshStandardMaterial({ color: 0xd08a4a, roughness: 0.5, transparent: true, opacity: 0.32, depthWrite: false }), 0, 0, 0, false, false).rotation.x = Math.PI / 2;
    const electrons = new T.InstancedMesh(new T.SphereGeometry(0.014, 12, 8), new T.MeshBasicMaterial({ color: 0x2c59b8 }), ELECTRONS); electrons.frustumCulled = false; elecG.add(electrons);
    const oneE = add(elecG, new T.SphereGeometry(0.022, 16, 12), new T.MeshBasicMaterial({ color: 0x1b3f9a }), 0, 0, 0, false, false);
    function layElectrons() { oneE.position.z = placeE() * X(SW.w); const m = new T.Matrix4(), w = X(SW.w), marked = markedE(); for (let k = 0; k < ELECTRONS; k++) electrons.setMatrixAt(k, k === marked ? m.makeScale(0, 0, 0) : m.makeTranslation(0, 0.014 * Math.sin(k * 2.4), spotE(k) * w)); electrons.instanceMatrix.needsUpdate = true; }
    const magnetG = new T.Group(); SG.add(magnetG);
    const discTop = add(magnetG, cyl(X(DISC.a), X(DISC.a), X(DISC.t) / 2, 36), M.N, 0, -X(DISC.t) / 4, 0), discLow = add(magnetG, cyl(X(DISC.a), X(DISC.a), X(DISC.t) / 2, 36), M.S, 0, -X(DISC.t) * 0.75, 0);
    add(magnetG, box(0.42, 0.025, 0.36), M.pale, 0, -X(DISC.t) - 0.0125, 0);
    add(SG, box(0.46, 0.04, 0.4), M.dark, 0, 0.02, 0);
    const jackArms = [0, 1, 2, 3].map(() => add(SG, box(1, 0.018, 0.03), M.steel, 0, 0, 0));
    function layJack(top) {   // two crossed arms on each side, between the base and the plate
      const h = top - 0.04, w = Math.sqrt(Math.max(0.01, 0.62 * 0.62 - h * h)) * 0.6, long = Math.hypot(w, h);
      jackArms.forEach((one, k) => { one.scale.x = long; one.position.set(0, 0.04 + h / 2, k < 2 ? -0.13 : 0.13); one.rotation.z = (k % 2 ? 1 : -1) * Math.atan2(h, w); });
    }
    const supply = new T.Group(); supply.position.set(1.3, 0, -0.4); supply.scale.setScalar(0.75); SG.add(supply); add(supply, box(0.9, 0.5, 0.6), M.box, 0, 0.25, 0);
    const face = S.screenBox(supply, 0.5, 0.24, -0.12, 0.31, 0.31);
    const posts = [add(supply, cyl(0.045, 0.045, 0.1, 14), M.red, -0.2, 0.1, 0.33), add(supply, cyl(0.045, 0.045, 0.1, 14), M.black, 0.02, 0.1, 0.33)]; for (const one of posts) one.rotation.x = Math.PI / 2;
    const knife = new T.Group(); knife.position.set(0.77, 0, 0.14); knife.scale.setScalar(0.8); SG.add(knife); add(knife, box(0.42, 0.05, 0.2), M.pale, 0, 0.025, 0); for (const x of [-0.14, 0.14]) add(knife, box(0.04, 0.08, 0.08), M.copper, x, 0.09, 0);
    const blade = new T.Group(); blade.position.set(-0.14, 0.11, 0); knife.add(blade); add(blade, box(0.32, 0.02, 0.05), M.copper, 0.15, 0, 0); add(blade, cyl(0.025, 0.025, 0.1, 10), M.dark, 0.34, 0, 0).rotation.z = Math.PI / 2;
    function lead(parent, paint, points) { for (let k = 1; k < points.length; k++) { const a = V3(...points[k - 1]), b = V3(...points[k]), one = add(parent, cyl(0.011, 0.011, a.distanceTo(b), 6), paint, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, false); one.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); } }
    lead(SG, M.cord, [[1.15, 0.075, -0.12], [1.15, 0.012, 0.06], [0.93, 0.012, 0.14]]); lead(SG, M.cord, [[0.6, 0.012, 0.14], [0.25, 0.012, 0.7], [-0.3, 0.012, 0.7], [-0.3, HOOK + 0.05, 0.66], [-0.06, HOOK + 0.045, 0.48]]);
    lead(SG, M.cord, [[1.315, 0.075, -0.12], [1.315, 0.012, -0.04], [0.8, 0.012, -0.04], [0.4, 0.012, -0.7], [-0.3, 0.012, -0.7], [-0.3, HOOK + 0.05, -0.66], [-0.06, HOOK + 0.045, -0.48]]);
    const sLines = bands(INK.line, 0.003, 4), sHeads = heads(SG, 60, 0.035); SG.add(sLines);
    // the lines of the magnet in the upright plane through its axis that faces the front, from its top round to its foot
    const sPaths = [0.12, 0.27, 0.4, 0.51, 0.6, 0.68].flatMap((r0) => [-1, 1].map((side) => {
      const pts = [[side * r0, 0.001]]; let x = r0, y = 0.001;
      for (let k = 0; k < 4000; k++) { const h = 0.05, [a, b] = discField(y, x), m = Math.hypot(a, b), [c, d] = discField(y + a / m * h / 2, Math.abs(x + b / m * h / 2)), n = Math.hypot(c, d); y += c / n * h; x += d / n * h; pts.push([side * x, y]); if (x > 4.5 || y > 5 || y < -4 || (y < -DISC.t && x < DISC.a)) break; }
      return pts;
    }));
    let sLinesFor = '';
    function laySwingLines(top) {
      const key = `${top.toFixed(3)}${vals().pole}`; if (key === sLinesFor) return; sLinesFor = key;
      sLines.draw(sPaths.map((pts) => ({ pts: pts.map(([x, y]) => [X(x), top + X(y), 0]).filter((p) => p[1] > 0.05), a: 0.6 })));
      const up = vals().pole === 'N' ? 1 : -1;
      sHeads.draw(sPaths.filter((p) => p.length > 24).map((pts) => { const k = Math.min(pts.length - 2, 16 + Math.floor(pts.length * 0.12)), p = pts[k], q = pts[k + 1]; return [V3(X(p[0]), top + X(p[1]), 0), V3(q[0] - p[0], q[1] - p[1], 0).normalize().multiplyScalar(up)]; }));
    }
    const sw = { phi: 0, w: 0, closed: false, peak: 0, done: false, still: 0 };
    const ampsNow = () => (vals().ampsDir === 'front' ? 1 : -1) * vals().amps, poleSign = () => (vals().pole === 'N' ? 1 : -1);

    // ====================================== 2, 3. the electromagnet ======================================
    const MG = new T.Group(); world.add(MG);
    const MID = 2.5, POLE = 2.5, ghost = (color) => new T.MeshStandardMaterial({ color, roughness: 1, transparent: true });   // MID: how high the ion's plane is
    const upper = { iron: ghost(0x7d8496), copper: ghost(0xc58a4f), pole: ghost(0xd9584a) }, lowPole = new T.MeshStandardMaterial({ color: 0x4f7fd0, roughness: 1 });
    add(MG, box(5.4, 0.5, 4), M.iron, 0, 0.25, -0.9); add(MG, box(2.4, 5.0, 0.8), M.iron, 0, 2.5, -3.35); add(MG, cyl(1.7, 1.7, 0.5, 48), M.iron, 0, 0.75, 0); add(MG, cyl(2.25, 2.25, 0.42, 48), M.copper, 0, 0.74, 0);
    const lowDisc = add(MG, cyl(POLE, POLE, 0.5, 64), lowPole, 0, 1.24, 0);
    const upDisc = add(MG, cyl(POLE, POLE, 0.4, 64), upper.pole, 0, 3.71, 0, false); const over = [upDisc, add(MG, cyl(2.25, 2.25, 0.42, 48), upper.copper, 0, 4.14, 0, false), add(MG, box(2.4, 0.5, 4.4), upper.iron, 0, 4.6, -1.5, false)];
    const mLines = bands(INK.line, 0.008, 4), mHeads = heads(MG, 400, 0.13); MG.add(mLines);
    // seen from above: a line of the field end on, × going away, • coming
    const marks = [[0.13, 0.02, Math.PI / 4], [0.13, 0.02, -Math.PI / 4]].map(([a, b, turn]) => { const one = new T.InstancedMesh(box(a, 0.004, b).rotateY(turn), new T.MeshBasicMaterial({ color: INK.line }), 400); one.frustumCulled = false; MG.add(one); return one; });
    const dots = new T.InstancedMesh(cyl(0.04, 0.04, 0.004, 16), new T.MeshBasicMaterial({ color: INK.line }), 400); dots.frustumCulled = false; MG.add(dots);
    let mLinesFor = '';
    function layLines(B, down, looking) {   // the stronger the field, the closer the lines: as many as B, through the same area
      const v = vals(), on = v.lines, key = `${B}${down}${looking}${on}${v.scene}`; if (key === mLinesFor) return; mLinesFor = key;
      const step = 12 / Math.sqrt(B / 0.1), at = []; if (on) for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const x = (a + 0.5) * step, z = (b + 0.5) * step; if (Math.hypot(x, z) < 24.3) at.push([X(x), X(z)]); }
      mLines.visible = mHeads.visible = !looking; mLines.draw(looking ? [] : at.map(([x, z]) => ({ pts: [[x, 1.5, z], [x, 2.5, z], [x, 3.5, z]], a: isCyclo(v) ? 0.2 : 0.42 }))); mHeads.draw(looking ? [] : at.map(([x, z]) => [V3(x, down ? 1.9 : 2.0, z), V3(0, down ? -1 : 1, 0)]));
      const m = new T.Matrix4(); at.forEach(([x, z], k) => { m.makeTranslation(x, MID - 0.03, z); for (const one of [...marks, dots]) one.setMatrixAt(k, m); });
      for (const one of marks) { one.visible = looking && down; one.count = at.length; one.instanceMatrix.needsUpdate = true; } dots.visible = looking && !down; dots.count = at.length; dots.instanceMatrix.needsUpdate = true;
    }
    // the box the ion flies in
    const boxG = new T.Group(); MG.add(boxG);
    const glass = new T.MeshStandardMaterial({ color: 0xcfe3ee, roughness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide });
    add(boxG, new T.CylinderGeometry(POLE, POLE, 2, 64, 1, true), glass, 0, MID, 0, false, false);
    const hoop = (y) => add(boxG, new T.TorusGeometry(POLE, 0.012, 6, 96).rotateX(Math.PI / 2), M.steel, 0, y, 0, false, false); hoop(1.52); hoop(3.48);
    const plane = add(boxG, new T.CircleGeometry(POLE, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfaf6ee, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide }), 0, MID - 0.04, 0, false, false); plane.renderOrder = 2;
    // the circle's centre and radius; the right angles between the three arrows; the target
    const roundLine = bands(INK.track, 0.009, 5), squares = bands(INK.line, 0.007, 6), centre = add(boxG, cyl(0.045, 0.045, 0.006, 20), new T.MeshBasicMaterial({ color: INK.track }), 0, MID, 0, false, false); boxG.add(roundLine, squares);
    const aimG = new T.Group(); boxG.add(aimG); const aimMat = new T.MeshBasicMaterial({ color: 0xd98a2b });
    for (const k of [1, 0.5]) add(aimG, new T.TorusGeometry(X(AIM_R) * k, 0.012, 8, 40).rotateX(Math.PI / 2), aimMat, 0, 0, 0, false, false); add(aimG, cyl(0.02, 0.02, 0.01, 12), aimMat, 0, 0, 0, false, false);
    let aimNow = 0; const target = () => (vals().aim ? AIMS[aimNow] : null);
    // 심화: the plates of the speed selector (outside the glass, in front and behind), the field between them; the spectrometer
    const plateMat = [0xd9584a, 0x4f7fd0].map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: true, opacity: 0.5, depthWrite: false }));   // (+), (−)
    const selG = new T.Group(); boxG.add(selG); const plates = [-1, 1].map((s) => add(selG, box(3.4, 0.6, 0.06), plateMat[0], 0, MID, s * 2.62, false, false));
    const eArr = [-1.4, 0, 1.4].flatMap((x) => [-1.35, 1.35].map((z) => { const one = kit.arrow('#b8860b', 0.014); one.userData.spot = [x, z]; selG.add(one); return one; }));
    const specG = new T.Group(); boxG.add(specG); const SX = X(SPEC.x);
    add(specG, box(0.04, 0.44, X(SPEC.long) - 0.12), plateMat[0], SX - 0.15, MID, X(SPEC.long) / 2 + 0.03, false, false); add(specG, box(0.04, 0.44, X(SPEC.long) - 0.12), plateMat[1], SX + 0.15, MID, X(SPEC.long) / 2 + 0.03, false, false);
    const film = new T.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.9, transparent: true, opacity: 0.75 }), LEFT = -2.4;
    add(specG, box(SX - 0.04 - LEFT, 0.3, 0.03), film, (SX - 0.04 + LEFT) / 2, MID - 0.12, 0.02, false, false); add(specG, box(0.36, 0.3, 0.03), M.dark, SX + 0.22, MID - 0.12, 0.02, false, false);
    for (let d = 5; X(d) < SX - LEFT; d += 5) add(specG, box(0.012, 0.012, d % 10 ? 0.1 : 0.18), M.dark, SX - X(d), MID + 0.035, 0.05, false, false);   // every 5 cm from the slit
    const ions3 = [0xd9584a, 0xd98a2b, 0xb03a5b].map((c) => add(specG, new T.SphereGeometry(0.055, 20, 14), new T.MeshStandardMaterial({ color: c, roughness: 0.5 }), 0, 0, 0, false, false));
    // the cans of the cyclotron, their gap along z
    const deeG = new T.Group(); MG.add(deeG);
    const deeMat = [0, 1].map(() => new T.MeshStandardMaterial({ color: 0xc58a4f, roughness: 0.6, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide }));
    const DH = 0.26;   // half their height
    [-1, 1].forEach((s, k) => {
      const g = X(DEE.gap) / 2, a0 = Math.acos(g / POLE), shape = new T.Shape(); shape.moveTo(g, -Math.sin(a0) * POLE); shape.absarc(0, 0, POLE, -a0, a0, false); shape.closePath();
      for (const y of [-DH, DH]) { const one = add(deeG, new T.ShapeGeometry(shape, 48).rotateX(-Math.PI / 2), deeMat[k], 0, MID + y, 0, false, false); one.scale.x = s; one.renderOrder = 3; }
      const rim = add(deeG, new T.CylinderGeometry(POLE, POLE, DH * 2, 64, 1, true, Math.PI / 2 - a0, a0 * 2), deeMat[k], 0, MID, 0, false, false); if (s < 0) rim.rotation.y = Math.PI; rim.renderOrder = 3;
      const edge = new T.LineSegments(new T.EdgesGeometry(new T.ExtrudeGeometry(shape, { depth: DH * 2, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), 40), new T.LineBasicMaterial({ color: 0x8a5a2c })); edge.position.y = MID - DH; if (s < 0) edge.rotation.y = Math.PI; deeG.add(edge);
      add(deeG, cyl(0.03, 0.03, 0.9, 10), M.copper, s * 0.55, MID, -POLE - 0.35).rotation.x = Math.PI / 2;
    });
    const wayOut = add(deeG, box(3.2, 0.3, 0.55), new T.MeshStandardMaterial({ color: 0x8f96a8, roughness: 0.8, transparent: true, opacity: 0.35, depthWrite: false }), 1.75, MID, 2.25, false, false); wayOut.renderOrder = 3;
    const ac = new T.Group(); ac.position.set(3.3, 0, -1.5); deeG.add(ac); add(ac, box(1.4, 0.9, 0.9), M.box, 0, 0.45, 0); const faceAC = S.screenBox(ac, 0.95, 0.46, 0, 0.5, 0.47);
    lead(deeG, M.red, [[3.1, 0.9, -1.7], [3.1, 1.3, -2.9], [0.55, MID, -3.2]]); lead(deeG, M.black, [[3.5, 0.9, -1.7], [3.5, 1.5, -3.2], [-0.55, MID + 0.02, -3.3], [-0.55, MID, -3.2]]);
    const push = Array.from({ length: 5 }, (_, k) => { const one = kit.arrow('#b8860b', 0.02); one.position.set(0, MID, -1.8 + k * 0.9); deeG.add(one); return one; });

    // the ion, the marks of a launch, the tracks
    const ionMat = new T.MeshStandardMaterial({ color: 0xd9584a, roughness: 0.5 }), ball = add(world, new T.SphereGeometry(0.075, 24, 16), ionMat, 0, 0, 0, false, false);
    const startRing = add(world, new T.TorusGeometry(0.11, 0.012, 8, 36).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: INK.v }), 0, 0, 0, false, false);
    const track = bands(INK.track, 0.016, 6, 9000), old = bands(INK.track, 0.01, 5); world.add(track, old);

    // ====================================== 4. the coil and the Earth ======================================
    const CG = new T.Group(); world.add(CG); const AXIS = 1.75;
    const turns = 54, backMat = mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), frontMat = new T.MeshStandardMaterial({ color: 0xc58a4f, roughness: 0.6, transparent: true, opacity: 0.22, depthWrite: false });
    for (const [paint, from] of [[backMat, Math.PI / 2], [frontMat, -Math.PI / 2]]) {   // each turn in two halves: the front one seen through
      const half = new T.InstancedMesh(new T.TorusGeometry(X(COIL.R) + 0.04, 0.022, 8, 40, Math.PI).rotateZ(from).rotateY(-Math.PI / 2), paint, turns), m = new T.Matrix4(); half.frustumCulled = false; CG.add(half);
      for (let k = 0; k < turns; k++) half.setMatrixAt(k, m.makeTranslation(X(COIL.L) * ((k + 0.5) / turns - 0.5), AXIS, 0));
    }
    for (const x of [-3.2, 3.2]) { add(CG, box(0.3, AXIS - 1.06, 1.3), M.dark, x, (AXIS - 1.06) / 2, 0); }
    const cLines = bands(INK.line, 0.008, 3), cHeads = heads(CG, 60, 0.13), cArc = bands(INK.part, 0.007, 6); CG.add(cLines, cArc);
    const ringsG = new T.Group(); CG.add(ringsG); for (const s of [-1, 1]) add(ringsG, new T.TorusGeometry(X(BOTTLE.a), 0.09, 14, 72).rotateY(Math.PI / 2), backMat, s * X(BOTTLE.x), AXIS, 0, false, false);
    // a line of the bottle's field, from the middle out both ways: how far from the axis it is at each x, as a part of what it is in the middle
    const narrow = (() => { const far = [[], []]; return (rho0) => { const pts = []; for (const s of [1, -1]) { let rho = rho0; for (let x = 0; x <= 42; x += 1) { if (s > 0 || x) far[s > 0 ? 0 : 1].push([s * x, rho]); const [a, o] = bottleField(s * x, rho, 1), [c, d] = bottleField(s * (x + 0.5), Math.max(0, rho + s * o / a * 0.5), 1); rho = Math.max(0, rho + s * d / c); } } pts.push(...far[1].reverse(), ...far[0]); far[0] = []; far[1] = []; return pts; }; })();
    let cLinesFor = '';
    function layCoilLines(B) {
      const key = `${B}${vals().lines}${vals().bottle}`; if (key === cLinesFor) return; cLinesFor = key;
      const step = 9 / Math.sqrt(B / 0.1), at = []; if (vals().lines) for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const y = a * step, z = (b + 0.5) * step; if (Math.hypot(y, z) < 9.6) at.push([AXIS + X(y), X(z)]); }
      if (vals().bottle) {   // (they crowd together at the rings)
        const runs = at.map(([y, z]) => { const rho = Math.hypot(y - AXIS, z) * 10; return narrow(rho).map(([x, q]) => [X(x), rho ? AXIS + (y - AXIS) * q / rho : AXIS, rho ? z * q / rho : 0]); });
        cLines.draw(runs.map((pts) => ({ pts, a: 0.4 }))); cHeads.draw(runs.map((pts) => { const e = V3(...pts.at(-1)), f = V3(...pts.at(-2)); return [e, e.clone().sub(f).normalize()]; })); return;
      }
      cLines.draw(at.map(([y, z]) => ({ pts: [[-4.2, y, z], [0, y, z], [4.2, y, z]], a: 0.4 }))); cHeads.draw(at.map(([y, z]) => [V3(4.2, y, z), V3(1, 0, 0)]));
    }
    const EG = new T.Group(); world.add(EG); const GLOBE = V3(0, 2.55, 0), RE = 0.7, eS = (p) => [p[0] * RE, GLOBE.y + p[1] * RE, p[2] * RE];
    const sea = kit.canvasTexture(512, 256, (g, w, h) => {   // (no continents: the sea, every 30°, the equator — as M-04)
      const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#7fa9d6'); c.addColorStop(0.5, '#2f6fae'); c.addColorStop(1, '#7fa9d6'); g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.stroke(); }
      for (const lat of [-60, -30, 30, 60]) { const y = h / 2 - lat / 180 * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    });
    add(EG, new T.SphereGeometry(RE, 64, 40), new T.MeshStandardMaterial({ map: sea, roughness: 0.8 }), 0, GLOBE.y, 0, false, false);
    add(EG, cyl(0.02, 0.02, RE * 2 + 0.36, 10), M.steel, 0, GLOBE.y, 0);
    const eLines = bands(SKY.line, 0.008, 3), eHeads = heads(EG, 80, 0.1); EG.add(eLines);
    const around = new T.Group(); EG.add(around);   // the equator's plane, a circle at every radius of the Earth
    for (const k of [2, 3, 4, 5]) add(around, new T.TorusGeometry(k * RE, 0.005, 6, 120).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x8c93a8, transparent: true, opacity: 0.6 }), 0, GLOBE.y, 0, false, false);
    eHeads.material.color.set(SKY.line);
    // a dark sky and stars all round (points: sharp at any size), as M-06. The lamps of the room stay: the Earth is lit evenly,
    // with no day and night side — where the solar wind comes down in this model would else seem to say where auroras are seen.
    const roomBack = view.scene.background, spaceBack = new T.Color(0x05070f);
    const sky = (() => {
      const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < N; k++) {
        const u = rnd() * 2 - 1, a = rnd() * TAU, w = Math.sqrt(1 - u * u), lum = 0.35 + 0.65 * rnd() ** 3, warm = rnd() > 0.7;
        pos.set([90 * w * Math.cos(a), 90 * u, 90 * w * Math.sin(a)], k * 3); col.set([lum * (warm ? 1 : 0.85), lum * 0.92, lum * (warm ? 0.8 : 1)], k * 3);
      }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
      const p = new T.Points(geo, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false })); p.visible = false; p.frustumCulled = false; view.scene.add(p); return p;
    })();
    let spaceWas = false;
    function inSpace(on) {
      if (on === spaceWas) return false; spaceWas = on;
      for (const o of [...roomParts, ...benchParts]) o.visible = !on;
      view.scene.background = on ? spaceBack : roomBack; sky.visible = on;
      const ink = on ? SKY : INK; arrows.v.material.color.set(ink.v); handle.material.color.set(ink.v); track.material.uniforms.uC.value.set(ink.track);
      return true;
    }
    let eLinesFor = '';
    function layEarthLines(place) {
      const key = `${place}${vals().lines}`; if (key === eLinesFor) return; eLinesFor = key; const paths = [], tips = [];
      if (vals().lines) for (const l of [...new Set([2, 3.5, 5, place])]) for (let m = 0; m < 8; m++) {
        const phi = m * TAU / 8, end = Math.acos(Math.sqrt(1 / l)), pts = [], own = l === place && m === 0; if (l !== place && l === 3.5 && m % 2) continue;
        for (let k = 0; k <= 60; k++) { const a = -end + 2 * end * k / 60, r = l * Math.cos(a) ** 2; pts.push(eS([r * Math.cos(a) * Math.cos(phi), r * Math.sin(a), r * Math.cos(a) * Math.sin(phi)])); }
        paths.push({ pts, a: own ? 1 : 0.42 }); if (own || m % 2 === 0) tips.push([V3(...pts[38]), V3(...pts[39]).sub(V3(...pts[38])).normalize()]);
      }
      eLines.draw(paths); eHeads.draw(tips);
    }
    const glows = new T.InstancedMesh(new T.SphereGeometry(0.045, 14, 10), new T.MeshBasicMaterial({ color: 0xffc24a }), 200); glows.frustumCulled = false; EG.add(glows);
    // (those behind the globe are seen through it, faintly; amber, not green: these are not auroras)
    const glowsBack = new T.InstancedMesh(glows.geometry, new T.MeshBasicMaterial({ color: 0xffc24a, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false }), 200); glowsBack.instanceMatrix = glows.instanceMatrix; glowsBack.frustumCulled = false; glowsBack.renderOrder = 7; EG.add(glowsBack);
    const dust = new T.InstancedMesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: SKY.track }), WIND.n); dust.frustumCulled = false; EG.add(dust);

    // ====================================== a flight ======================================
    // t: μs (the model's own time for the Earth). on: launched. end: why it stopped ('' while it goes)
    const start = { orbit: [...HOME], ang: 0 };   // where the ion is let go in the box (cm), and which way
    const go = { on: false, t: 0, end: '', wall: Infinity, last: null, run: null, o: null, pts: [], lat: 0, along: false, track: null, aim: null, lats: [], back: 0, top: 0, firstTop: null, east: 0, trimmed: false, turned: null };   // track: the circle as last drawn; last: the one before; aim: when it meets the target
    // round the Earth: lats: [t, latitude]; back: how often it has crossed the equator; top, firstTop: the highest latitude since, and before the first crossing; east: how far it has moved round (rad, + to the east)
    const helices = [];   // the helices tried in the coil: { ion, v, B, th, r, T, d: how far on in a turn, round }
    const shots = [];   // the circles tried: { ion, v, B, r, T, round: it has gone right round }
    const wind = { on: false, list: [], hits: [], gone: 0 };
    const B2 = () => (isCyclo(vals()) ? vals().fieldC : vals().field), down = () => isCyclo(vals()) || isMass(vals()) || vals().fieldDir === 'down', ion = () => IONS[isCyclo(vals()) ? vals().ionC : vals().ion];
    const Ez = () => vals().efield * (vals().efDir === 'front' ? 1 : -1), freqNow = () => { const v = vals(); return v.tune ? v.freq : 1 / period(ion(), v.fieldC); };   // (10⁵ V/m, + to the front; MHz)
    const parts = () => SAMPLES[vals().sample].list, picked = () => vals().efield / vals().field, nameOf = (q, k) => (q.el ? `${[...String(q.a)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}${q.el}⁺` : `이온 ${'가나다'[k]}`);   // the spectrometer's ions; the speed that goes straight through (10⁵ m/s)
    const straight = () => { const v = vals(), q = crossedAt([0, 0], start.ang, v.speed, ion(), v.field, down(), Ez(), 0.001), a = [Math.cos(start.ang), -Math.sin(start.ang)]; return v.speed ? Math.sign(Math.round((a[0] * q.vz - a[1] * q.vx) * 1e4)) : 0; };   // which way it bends as it sets off (0: not at all)
    const sense = () => senseOf(ion(), down());
    function wipe(keepLast) { if (keepLast && go.track) go.last = go.track; go.track = null; due = null; go.on = false; go.t = 0; go.end = ''; go.pts = []; go.o = null; go.lats = []; go.back = go.top = go.east = 0; go.firstTop = null; go.trimmed = false; go.turned = null; if (!keepLast) go.last = null; wind.on = false; wind.list = []; wind.hits = []; ctx.setPlaying(false); ctx.seek(0); moved = true; }
    function launch() {
      const v = vals(); wipe(true); go.on = true;
      if (isSel(v)) go.wall = crossedWall(start.orbit, start.ang, v.speed, ion(), v.field, down(), Ez(), 25);
      if (isMass(v)) go.wall = Math.max(...parts().map((q) => (SPEC.long + radius(q, picked(), v.field) * Math.min(Math.PI, endOf(q, picked(), v.field))) / (10 * picked())));
      if (isBottle(v)) { const a = v.theta * RAD; go.o = { p: [0, 0, 0], v: [v.speedS * 10 * Math.cos(a), v.speedS * 10 * Math.sin(a), 0] }; go.pts = [[0, AXIS, 0]]; }
      if (isRound(v)) { const r = radius(ion(), v.speed, B2()); go.wall = v.speed ? wallAt(start.orbit, start.ang, r, sense(), 25) / TAU * period(ion(), B2()) : Infinity;
        const near = target() && nearest(start.orbit, start.ang, r, sense(), target()), T0 = period(ion(), B2()); go.aim = near && near.off <= AIM_R && near.turn * T0 <= go.wall ? near.turn * T0 : null;
        if (!shotNow()) shots.push({ ion: v.ion, v: v.speed, B: B2(), r, T: T0, round: false });
        if (v.dirQ && !answers.dirQ) due = { id: 'dirQ', answer: 'both', t: 0.5 }; }
      if (isCyclo(v)) { const key = `${v.fieldC}|${v.volt}|${v.ionC}|${v.tune ? v.freq : 0}`; if (!go.run || go.run.key !== key) go.run = { key, ...cyclotron(v.fieldC, v.volt, ion(), v.tune ? v.freq : 0) }; }
      if (isHelix(v) && !helixNow()) { const th = v.theta * RAD, T0 = period(ion(), v.fieldS); helices.push({ ion: v.ion, v: v.speedS, B: v.fieldS, th: v.theta, r: radius(ion(), v.speedS * Math.sin(th), v.fieldS), T: T0, d: v.speedS * Math.cos(th) * 10 * T0, round: false }); }
      if (isEarth(v)) { const s = v.charge === 'plus' ? 1 : -1, a = go.along ? NEAR : v.pitch * RAD; go.o = { p: [v.place, 0, 0], v: go.along ? [0, Math.cos(a), s * Math.sin(a)] : [Math.sin(a), Math.cos(a), 0] }; go.pts = [eS(go.o.p)]; }
    }
    const shotNow = () => shots.find((q) => q.ion === vals().ion && q.v === vals().speed && q.B === B2());
    const helixNow = () => helices.find((q) => q.ion === vals().ion && q.v === vals().speedS && q.B === vals().fieldS && q.th === vals().theta);
    const orbitTrack = () => { const v = vals(), r = radius(ion(), v.speed, B2()), round = Math.min(TAU, go.t / period(ion(), B2()) * TAU), n = Math.max(2, Math.ceil(round / TAU * 160)); return v.speed ? Array.from({ length: n + 1 }, (_, k) => { const p = circleAt(start.orbit, start.ang, r, sense(), round * k / n); return [X(p.x), MID, X(p.z)]; }) : null; };
    const stop = (why, text, at) => { go.end = why; if (!isEarth(vals())) ctx.seek(go.t / 0.2); if (text) flow.say(text, at, 2.4); ctx.setPlaying(false); };
    function trim() { if (go.pts.length > 40000) { go.pts.splice(0, 5000); if (!go.trimmed) flow.say('자취가 길어져 오래된 것부터 지웁니다', sayAt(), 3); go.trimmed = true; } }
    function tick(dt) {
      const v = vals(); if (!dt) return; moved = true;
      if (isSwing(v)) {
        const I = sw.closed ? ampsNow() * poleSign() : 0; let left = dt; if (due && (due.t -= dt) <= 0) tellDue();
        while (left > 1e-9) { const h = Math.min(0.001, left); left -= h; swingStep(sw, h, v.dist, I); if (sw.closed && !sw.done) { sw.peak = Math.max(sw.peak, Math.abs(sw.phi)); if (sw.peak > 0.002 && Math.abs(sw.phi) < sw.peak - 0.002) sw.done = true; } }
        sw.still = Math.abs(sw.w) < 0.004 ? sw.still + dt : 0; if (v.elec && sw.closed) drift -= Math.sign(ampsNow()) * v.amps * 0.1 * dt; else if (sw.still > 0.6) ctx.setPlaying(false);   // (the electrons go on while the current runs)
        return;
      }
      if (wind.on) { blow(dt); return; }
      if (!go.on || go.end) return;
      if (isEarth(v)) {
        let left = dt * 1.5 * v.place; const s = v.charge === 'plus' ? 1 : -1, k = strengthFor(v.place);
        while (left > 1e-9) {
          const [x, y, z] = go.o.p; left -= fly(go.o, k, s, left); const p = go.o.p, r = Math.hypot(...p); go.pts.push(eS(p));
          go.east += Math.atan2(z * p[0] - x * p[2], x * p[0] + z * p[2]); go.top = Math.max(go.top, Math.abs(Math.asin(p[1] / r)) / RAD);
          if (y * p[1] < 0) { if (!go.back) go.firstTop = go.top; go.back++; go.top = 0; } if (r < 1) { go.lat = Math.asin(go.o.p[1] / r) / RAD; stop('air'); break; } }
        go.t += dt; const [x, y, z] = go.o.p; go.lats.push([go.t, Math.asin(y / Math.hypot(x, y, z)) / RAD]); while (go.lats[0][0] < go.t - 25) go.lats.shift();
        trim();
        if (v.earthQ && !answers.earthQ && !due && !go.along && v.pitch < 90 && go.back >= 2) due = { id: 'earthQ', answer: 'trap', t: 0 };
        if (due && (due.t -= dt) <= 0) tellDue();
        return;
      }
      go.t += dt * 0.2;
      if ((isSel(v) || isMass(v)) && go.t >= go.wall) { go.t = go.wall; if (isSel(v) && v.speed && Ez() && !straight()) stop('wall', '전기력과 자기력이 비겨 곧게 지나갔습니다', V3(0, MID - 0.5, 2.2)); else stop(isMass(v) ? 'plate' : 'wall'); }
      if (isRound(v)) {
        const T0 = period(ion(), B2()), shot = shotNow();
        if (target() && go.aim !== null && go.t >= go.aim) { go.t = go.aim; stop('hit', '과녁에 맞았습니다', V3(0, MID - 0.5, 2.2)); }
        else if (go.t >= go.wall) { go.t = go.wall; stop('wall'); }
        else if (go.t >= T0 && target()) { go.t = T0; stop('miss', '과녁을 지나지 않았습니다', V3(0, MID - 0.5, 2.2)); }
        if (go.t >= T0 && shot && !shot.round) shot.round = true;
        if (go.t >= T0 && go.t - dt * 0.2 < T0 && v.perQ && !answers.perQ && shots.some((q) => q.round && q.ion === v.ion && q.B === B2() && (q.v === v.speed * 2 || q.v * 2 === v.speed))) due = { id: 'perQ', answer: 'same', t: 0 };
        if (due && ((due.t -= dt) <= 0 || go.end)) tellDue();
      }
      if (isCyclo(v)) {   // (the prediction: told once it has gone half round three times)
        if (v.halfQ && !v.tune && !answers.halfQ && !due && go.run.cross.length > 3 && go.t >= go.run.cross[3]) due = { id: 'halfQ', answer: 'same', t: 0 };
        if (due && (due.t -= dt) <= 0) tellDue();
      }
      if (isCyclo(v) && go.t >= (go.run.pts.length - 1) * go.run.dt) { go.t = (go.run.pts.length - 1) * go.run.dt; stop(go.run.end, { lost: '박자가 어긋나 더 빨라지지 못했습니다', wall: `나가는 곳을 지나지 못하고 통 벽에 닿았습니다${v.tune ? '' : '<br>전압을 바꾸어 보세요'}` }[go.run.end], V3(0, MID - 0.5, 2.2)); }
      if (isBottle(v)) {
        let left = dt * 0.2, n = 0;
        while (left > 1e-12) {
          const was = go.o.v[0]; left -= bottleStep(go.o, ion(), v.fieldS, left); const [x, y, z] = go.o.p; if (++n % 2) go.pts.push([X(x), AXIS + X(y), X(z)]);
          if (!go.turned && was * go.o.v[0] <= 0 && v.theta < 90) go.turned = { x: Math.abs(x), B: Math.hypot(...bottleVector(go.o.p, v.fieldS)) };
          if (Math.abs(x) >= COIL.L / 2) { stop('through', '빠져나갔습니다', V3(0, AXIS - 1.2, 0)); break; } if (Math.hypot(y, z) >= COIL.R) { stop('wall'); break; }
        }
        trim();
      }
      if (isHelix(v)) {
        const one = helixNow(); if (one && go.t >= one.T && !one.round) one.round = true;   // (the prediction: told once two that differ only in the angle have been seen)
        if (v.helixQ && !answers.helixQ && !due && (go.t >= one.T || go.end) && helices.some((q) => q !== one && q.ion === one.ion && q.v === one.v && q.B === one.B && q.th !== one.th)) due = { id: 'helixQ', answer: 'long', t: 0 };
        if (due && (due.t -= dt) <= 0) tellDue();
      }
      if (isHelix(v)) { const p = helixAt(IONS[v.ion], v.speedS, v.fieldS, v.theta * RAD, go.t); if (p.x >= COIL.L / 2) stop('through'); else if (Math.hypot(p.y, p.z) >= COIL.R) stop('wall'); }
    }
    function blow(dt) {
      for (const one of wind.list) { if (one.out) continue; let left = dt * 4; while (left > 1e-9) { left -= fly(one, WIND.k, 1, left); const r = Math.hypot(...one.p); if (r < 1) { one.out = true; wind.hits.push(one.p.map((c) => c / r)); break; } if (r > WIND.far) { one.out = true; break; } } if (one.out) wind.gone++; }
      if (wind.gone === wind.list.length) ctx.setPlaying(false);
    }

    // ====================================== drawing ======================================
    const lit = () => { const c = view.camera; return Math.max(0.16, Math.min(1, 1 - (c.position.y - 3.5) / 2.2)); };   // the upper pole and its iron are seen through from above
    const V_CM = 2, V_COIL = 1;   // 1 cm of the velocity's arrow: 2×10⁵ m/s; in the coil 1×10⁵ (seen from farther off)
    const unitNow = () => F_UNIT[vals()[isCoil(vals()) ? 'scaleC' : 'scaleF']];
    const forceArrow = (from, dir, F) => arrowTo(arrows.f, from, dir, X(F / (unitNow() * 1e-14)));
    const unitLine = () => `힘 화살표 1 cm: ${unitNow()}×10⁻¹⁴ N`;
    const wanted = { scaleF: vals().scaleF, scaleC: vals().scaleC };   // as chosen in the menu: taken again as soon as it fits
    function fitForce(id0) {   // never past the centre: a shorter arrow is taken by itself, and said so
      if (id0 in wanted) wanted[id0] = vals()[id0];
      const v = vals(), q = IONS[v.ion];
      for (const [id, B, shown] of [['scaleF', v.field, isRound(v) || isSel(v)], ['scaleC', v.fieldS, isHelix(v)]]) {
        const k = unitFor(q, B, wanted[id]), was = F_UNIT[v[id]]; if (k === v[id]) continue;
        flow.set(id, k); if (shown && F_UNIT[k] > was) flow.say(`힘 화살표가 원의 중심을 넘지 않게<br>1 cm에 ${F_UNIT[k]}×10⁻¹⁴ N으로 바꿨습니다`, isCoil(v) ? V3(0, AXIS - 1.2, 0) : V3(0, MID - 0.5, 1.2), 3);
      }
    }
    const letter = (label, arrow, tip, text) => name(label, arrow.visible, tip, text);
    const N14 = (F) => `${sci(F, 2).replace(' × ', '×')} N`;
    const KEY = { v: { color: INK.v, name: '속도 v', edge: '#f3eedf' }, f: { color: INK.f, name: '로런츠 힘 F', edge: '#f3eedf' }, w: { color: INK.f, name: '힘 F', edge: '#f3eedf' }, b: { color: INK.b, name: '자기장 B', edge: '#f3eedf' }, i: { color: INK.i, name: '전류 I', edge: '#f3eedf' }, part: { color: INK.part, name: '속도의 성분', edge: '#f3eedf' }, e: { color: '#b8860b', name: '전기장', edge: '#f3eedf' }, fE: { color: INK.fE, name: '전기력 qE', edge: '#f3eedf' } };
    function draw() {
      const v = vals(), out = [];
      SG.visible = isSwing(v); MG.visible = isOrbit(v) || isCyclo(v); boxG.visible = isOrbit(v); deeG.visible = isCyclo(v); CG.visible = isCoil(v); EG.visible = isEarth(v);
      for (const a of [...Object.values(arrows), ...Object.values(small)]) a.visible = false; handle.visible = startRing.visible = ball.visible = false; track.visible = old.visible = false;
      for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      ringsG.visible = isBottle(v); selG.visible = isSel(v); specG.visible = isMass(v); if (!isRound(v)) roundLine.visible = centre.visible = squares.visible = aimG.visible = false;
      ball.scale.setScalar(isOrbit(v) || isCoil(v) ? 0.65 : 1);   // (smaller where the force's arrow may be short)
      if (isSwing(v)) drawSwing(out); else if (isEarth(v)) drawEarth(out); else if (isBottle(v)) drawBottle(out); else if (isCoil(v)) drawCoil(out); else drawMagnet(out);
      if (isEarth(v) && !v.numbers) out.length = 1;
      if (out.length && (v.numbers || isEarth(v))) {
        const lift = V3(0, 2, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect();
        L.list.l.show(true); L.list.l.write(out.join('<br>'));
        const place = () => { if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, r.top - rect.top - 8 - el.offsetHeight, lift); else if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift); };
        place(); if (out.length > 1 && openCard() && (tall() || listMeets(rect))) { L.list.l.write(isEarth(v) && v.numbers ? out[1] : out[0]); place(); }   // (one line only, where it would meet an open panel)
      }
      flow.underPanel();
    }
    const openCard = () => { const e = view.renderer.domElement.parentElement.querySelector('.panel-host .panel'); return Boolean(e && e.getBoundingClientRect().height > 1); };
    // whether the list, where it was just put, meets the open panel or the frame's buttons and bars (as Q-03)
    function listMeets(rect) {
      const el = L.list.l.el, p = L.list.at.clone().project(view.camera), cx = rect.left + (p.x + 1) / 2 * rect.width, t = rect.top + (1 - p.y) / 2 * rect.height, l = cx - el.offsetWidth / 2, e = cx + el.offsetWidth / 2, b = t + el.offsetHeight;
      return ['.panel-host .panel', '.fan-toggle', '.key', '.play-pill', '.premise', '.viewbar'].some((sel) => [...view.renderer.domElement.parentElement.querySelectorAll(sel)].some((one) => { const q = one.getBoundingClientRect(); return q.width > 1 && l < q.right && q.left < e && t < q.bottom && q.top < b; }));
    }

    const FE_UNIT = 2e-24; let forceE = 0;   // the arrow of the force on one electron: 1 cm for 2 × 10⁻²⁴ N
    function drawSwing(out) {
      const v = vals(), top = WIRE - X(v.dist), I = ampsNow(), p = poleSign(); magnetG.position.y = top; layJack(top - X(DISC.t) - 0.025);
      discTop.material = p > 0 ? M.N : M.S; discLow.material = p > 0 ? M.S : M.N; swing.rotation.z = sw.phi; blade.rotation.z = sw.closed ? 0 : 0.7;
      face.userData.write('전류', sw.closed ? `${fix(v.amps, 1)} A` : '0.0 A'); posts[0].material = I > 0 ? M.black : M.red; posts[1].material = I > 0 ? M.red : M.black;
      sLines.visible = sHeads.visible = v.lines; if (v.lines) laySwingLines(top);
      const at = V3(X(SW.l) * Math.sin(sw.phi), HOOK - X(SW.l) * Math.cos(sw.phi), 0), [by, br] = discField((at.y - top) * 10, Math.abs(at.x) * 10), dir = V3(Math.sign(at.x) * br, by, 0).multiplyScalar(p), B = dir.length();
      const f0 = swingPush(0, v.dist), now = swingPush(sw.phi, v.dist), k = I * p;
      L.b.wantShift = 0.03; letter(L.b, small.b, arrowTo(small.b, at, dir.normalize(), X(B / 0.05)), bold('B'));   // 1 cm: 50 mT
      elecG.visible = v.elec; barWire.visible = !v.elec; if (v.elec) layElectrons();
      if (sw.closed) {
        const F = V3(now.fx * k, now.fy * k, 0), size = F.length(), off = at.clone().add(V3(-Math.sign(F.x) * 0.075, 0.02, 0));   // off: beside the wire, clear of the electrons
        letter(L.f, small.f, arrowTo(small.f, at, F.normalize(), X(size * 1000)), bold('F'));   // 1 cm: 1 mN
        letter(L.i, small.i, arrowTo(small.i, v.elec ? off : at, V3(0, 0, Math.sign(I)), X(v.amps)), bold('I'));   // 1 cm: 1 A
        if (v.elec) letter(L.v, small.v, arrowTo(small.v, off, V3(0, 0, -Math.sign(I)), X(v.amps * DRIFT * 10)), bold('v'));   // 1 cm: 0.1 mm/s
        if (v.elec) {   // the force on the marked electron, −e v × B: the same way as on the wire
          const z = placeE() * SW.w, rho = Math.hypot(at.x * 10, z), [ey, er] = discField((at.y - top) * 10, rho), own = E * v.amps * DRIFT / 1000, Fe = V3(-ey, rho ? er * at.x * 10 / rho : 0, 0).multiplyScalar(own * Math.sign(I) * p); forceE = Fe.length();
          letter(L.fe, small.fe, arrowTo(small.fe, at.clone().setZ(X(z)), Fe.normalize(), X(forceE / FE_UNIT)), '전자가 받는 힘');
        }
      }
      name(L.one, true, V3(0.34, top - 0.16, 0.2), `자석 (위쪽 ${v.pole}극)${flow.hint('위아래로 끌어 옮기기, 누르면 뒤집기')}`);
      name(L.sw, true, V3(0.8, 0.13, 0.14), `스위치${sw.closed ? ' 닫힘' : flow.hint('누르면 닫기')}`); name(L.src, true, V3(1.3, 0.42, -0.4), `직류 전원 장치${flow.hint('누르면 전류의 방향 바꾸기')}`);
      ctx.key(sw.closed ? [KEY.i, KEY.b, KEY.w, ...(v.elec ? [{ ...KEY.v, name: '전자의 속도 v' }] : [])] : [KEY.b]);
      const few = v.elec && sw.closed && tall();   // (on a phone the electrons' lines take the place of two others: five would hide the switch from the front)
      if (sw.closed) {
        out.push(`똑바로 매달린 자리에서 아래쪽 도선이 받는 힘 ${it('F')} ${fix(Math.abs(f0.fx * k) * 1000, 2)} mN`);
        if (ctx.advanced && !few) { const b0 = fix(discField(v.dist, 0)[0] * 1000, 1); out.push(`그 자리의 자기장이 고르다고 보면 ${it('BIl')} = ${b0} mT × ${fix(v.amps, 1)} A × 6 cm = ${fix(b0 * v.amps * 0.06, 2)} mN`); }
        if (!few) out.push(!sw.done ? '처음 흔들린 가장 큰 각: 재는 중' : sw.peak ? `처음 흔들린 가장 큰 각 ${fix(sw.peak / RAD, 1)}°` : '각은 멈춘 그네에서 스위치를 닫을 때 잽니다');
        if (v.elec) out.push(`진한 전자 하나가 받는 힘 ${sci(forceE, 1)} N (화살표 1 cm: 2 × 10⁻²⁴ N)`);
        if (v.elec) out.push(`자유 전자의 평균 빠르기 약 ${fix(v.amps * DRIFT, 2)} mm/s (전류와 반대 방향)`);
      }
      if (!few) out.push(`아래쪽 도선 가운데의 자기장 ${it('B')} ${fix(B * 1000, 1)} mT`);
    }

    function drawMagnet(out) {
      const v = vals(), cyclo = isCyclo(v), B = B2(), dn = down(), q = ion(), o = lit(), looking = view.camera.position.y - MID > 3.6 * Math.hypot(view.camera.position.x, view.camera.position.z);
      for (const m of Object.values(upper)) { m.opacity = o; m.depthWrite = o > 0.95; } for (const one of over) one.visible = !looking;
      upper.pole.color.set(dn ? 0xd9584a : 0x4f7fd0); lowPole.color.set(dn ? 0x4f7fd0 : 0xd9584a); layLines(B, dn, looking);
      name(L.n, true, V3(-POLE * 0.7, 3.95, POLE * 0.7), dn ? 'N극' : 'S극'); name(L.s, true, V3(-POLE * 0.7, 1.15, POLE * 0.7), `${dn ? 'S극' : 'N극'}${cyclo || isMass(v) ? '' : flow.hint('극을 누르면 자기장 뒤집기')}`);
      ball.visible = true; ionMat.color.set(q.color); let at, dir, speed;
      if (cyclo) {
        const run = go.on ? go.run : null, k = run ? Math.min(run.pts.length - 1, Math.floor(go.t / run.dt)) : 0, p = run ? run.pts[k] : [0, 0, 0, 0], a = run ? run.pts[Math.max(0, k - 1)] : p; at = V3(X(p[0]), MID, X(p[1])); ball.position.copy(at); speed = p[2] / 1e5;
        dir = V3(p[0] - a[0], 0, p[1] - a[1]); if (dir.length() > 0) dir.normalize();
        const w = TAU * freqNow(), kick = -Math.cos(w * (run ? go.t : 0)); deeMat[0].color.setRGB(0.77 + 0.1 * kick, 0.54 - 0.25 * kick, 0.31 - 0.15 * kick); deeMat[1].color.setRGB(0.77 - 0.1 * kick, 0.54 + 0.25 * kick, 0.31 + 0.15 * kick);
        for (const one of push) { one.setLength(Math.max(0.001, Math.abs(kick) * v.volt / 100)); one.aim(V3(Math.sign(kick) || 1, 0, 0)); one.position.x = -Math.sign(kick) * Math.abs(kick) * v.volt / 200; }
        if (run) { track.visible = true; const pts = []; for (let i = 0; i <= k; i += 8) pts.push([X(run.pts[i][0]), MID, X(run.pts[i][1])]); pts.push([at.x, MID, at.z]); track.draw([{ pts, a: 0.85 }]); }
        const gone = run && go.t > run.dt * (run.pts.length - 1) - 1e-9 && run.end === 'out', inside = !run || Math.hypot(p[0], p[1]) < DEE.out + 0.5 || p[1] < 0;
        const F = force(q, speed, B), side = V3(dir.z, 0, -dir.x);
        letter(L.v, arrows.v, arrowTo(arrows.v, at, dir, X(speed / 10)), bold('v')); if (inside && speed) letter(L.f, arrows.f, arrowTo(arrows.f, at, side, X(F / 1e-13)), bold('F'));   // 1 cm: 10⁶ m/s, 10⁻¹³ N
        name(L.src, true, V3(3.3, 1.0, -1.5), `교류 전원 ${fix(freqNow(), 2)} MHz${flow.hint('누르면 전압 바꾸기')}`); faceAC.userData.write('지금 전압', `${fix(kick * v.volt, 0)} kV`); name(L.out, true, V3(3.1, MID + 0.2, 2.25), '나가는 곳');
        ctx.key([KEY.v, KEY.f, KEY.e]);
        const c = run ? run.cross.filter((t) => t <= go.t) : [];
        out.push(`${gone ? '나온 ' : ''}${q.name}의 속력 ${it('v')} ${fix(speed, 1)}×10⁵ m/s`, `운동 에너지 ${fix(energy(q, speed), 0)} keV${ctx.advanced ? ` (어림 (${it('qBR')})² / 2${it('m')} = ${fix(energy(q, X(DEE.out) / 10 * q.z * E * B / (MP * q.a) / 1e5), 0)} keV)` : ''}`, `틈을 지난 횟수 ${c.length}회`); if (!gone) out.push(`도는 원의 반지름 ${it('r')} ${fix(radius(q, speed, B), 1)} cm`);
        if (c.length > 1) out.push(`방금 반 바퀴에 걸린 시간 ${fix((c.at(-1) - c.at(-2)) * 1000, 1)} ns`); out.push(`교류 주기의 절반 ${fix(500 / freqNow(), 1)} ns`);
        return;
      }
      if (isSel(v)) { drawSelector(out, q, B, dn, looking); return; }
      if (isMass(v)) { drawSpectrometer(out, B); return; }
      const r = radius(q, v.speed, B), Tq = period(q, B), sn = sense(), p = circleAt(start.orbit, start.ang, r, sn, go.on && v.speed ? go.t / Tq * TAU : 0); speed = v.speed;
      at = V3(X(p.x), MID, X(p.z)); ball.position.copy(at); dir = V3(Math.cos(p.ang), 0, -Math.sin(p.ang)); const side = V3(-Math.sin(p.ang) * sn, 0, -Math.cos(p.ang) * sn), F = force(q, speed, B), tipV = arrowTo(arrows.v, at, dir, X(speed / V_CM));
      letter(L.v, arrows.v, tipV, bold('v')); letter(L.f, arrows.f, speed ? forceArrow(at, side, F) : at, bold('F')); letter(L.b, arrows.b, looking ? at : arrowTo(arrows.b, at, V3(0, dn ? -1 : 1, 0), X(B * 10)), bold('B'));   // 1 cm: 0.1 T
      if (!go.on) { handle.visible = true; handle.position.copy(speed ? tipV : at.clone().addScaledVector(dir, 0.16)); } else { startRing.visible = true; startRing.position.set(X(start.orbit[0]), MID, X(start.orbit[1])); }
      L.b.wantShift = dn ? -0.05 : 0.03;   // (the name past the arrow's head, off the ion)
      const tr = go.on && orbitTrack(); if (tr) { go.track = tr; track.visible = true; track.draw([{ pts: tr, a: 0.9 }]); } if (go.last) { old.visible = true; old.draw([{ pts: go.last, a: 0.35 }]); }
      roundLine.visible = centre.visible = Boolean(v.round && speed); squares.visible = Boolean(v.square && speed);
      if (roundLine.visible) { const c = [X(p.cx), MID, X(p.cz)]; centre.position.set(...c); roundLine.draw([{ pts: [c, [at.x, MID, at.z]], a: 0.9 }]); name(L.mid, true, V3((c[0] * 1.4 + at.x * 0.6) / 2, MID, (c[2] * 1.4 + at.z * 0.6) / 2).addScaledVector(dir, -0.16), bold('r')); }
      if (squares.visible) { const up = V3(0, dn ? -1 : 1, 0), k = 0.15, box3 = ([a, b]) => ({ pts: [at.clone().addScaledVector(a, k), at.clone().addScaledVector(a, k).addScaledVector(b, k), at.clone().addScaledVector(b, k)].map((one) => one.toArray()), a: 1 }); squares.draw([[dir, side], [dir, up], [side, up]].map(box3)); }
      const spot = target(); aimG.visible = Boolean(spot); if (spot) { aimG.position.set(X(spot[0]), MID, X(spot[1])); name(L.aim, true, V3(X(spot[0]), MID, X(spot[1])), '과녁'); }
      L.one.wantShift = 0.03; name(L.one, true, at.clone().addScaledVector(side, go.on ? -0.28 : -0.05).add(V3(0, 0.05, 0)), `${q.name}${go.end === 'wall' ? ' 상자 벽에 닿음' : go.on ? '' : flow.hint(spot ? '화살표 끝을 끌면 속력' : '끌어 옮기기, 화살표 끝을 끌면 속도')}`);
      ctx.key([KEY.v, KEY.b, KEY.f]);
      const c = Math.abs(q.z) === 2 ? '2×1.6' : '1.6';
      out.push(`${it('F')} = ${it('qvB')} = ${c}×10⁻¹⁹ × ${fix(speed, 1)}×10⁵ × ${fix(B, 2)} = ${speed ? N14(F) : '0'}`);
      const far = (n, a, b) => `${n < 0 ? b : a} ${fix(Math.abs(n), 1)} cm`; if (spot) out.push(`과녁: 발사 자리에서 ${far(spot[0] - HOME[0], '오른쪽', '왼쪽')}, ${far(HOME[1] - spot[1], '뒤쪽', '앞쪽')}`);
      if (speed) out.push(`${it('r')} = ${it('mv')} / ${it('qB')} = ${fix(r, 1)} cm`, `${it('T')} = 2π${it('m')} / ${it('qB')} = ${fix(Tq, 3)} μs`, ...(spot && tall() ? [] : [`운동 에너지 ${fix(energy(q, speed), 2)} keV${go.on ? ' (도는 동안 그대로)' : ''}`, unitLine()]));
      else out.push('멈춰 있는 입자는 자기장에서 힘을 받지 않습니다');
    }

    function drawSelector(out, q, B, dn, looking) {
      const v = vals(), ez = Ez(), p = crossedAt(start.orbit, start.ang, v.speed, q, B, dn, ez, go.on ? go.t : 0), at = V3(X(p.x), MID, X(p.z)), speed = Math.hypot(p.vx, p.vz), dir = speed > 1e-6 ? V3(p.vx / speed, 0, p.vz / speed) : V3(Math.cos(start.ang), 0, -Math.sin(start.ang));
      ball.position.copy(at); const tip = arrowTo(arrows.v, at, dir, X(speed / V_CM)); letter(L.v, arrows.v, tip, bold('v')); letter(L.b, arrows.b, looking ? at : arrowTo(arrows.b, at, V3(0, dn ? -1 : 1, 0), X(B * 10)), bold('B')); L.b.wantShift = dn ? -0.05 : 0.03;
      const sn = senseOf(q, dn), side = V3(dir.z, 0, -dir.x).multiplyScalar(sn), F = force(q, speed, B), FE = Math.abs(q.z) * E * v.efield * 1e5;
      if (F > 1e-20) letter(L.f, arrows.f, forceArrow(at, side, F), bold('F')); if (FE) letter(L.fE, arrows.fE, arrowTo(arrows.fE, at, V3(0, 0, Math.sign(ez * q.z)), X(FE / (unitNow() * 1e-14))), it('qE'));
      if (!go.on) { handle.visible = true; handle.position.copy(speed ? tip : at.clone().addScaledVector(dir, 0.16)); } else { startRing.visible = true; startRing.position.set(X(start.orbit[0]), MID, X(start.orbit[1])); }
      if (go.on) {   // (kept as it goes, 160 places a turn; with no electric field once round is all)
        const h = period(q, B) / 160, far = ez ? go.t : Math.min(go.t, period(q, B)); while (go.pts.length * h <= far) { const one = crossedAt(start.orbit, start.ang, v.speed, q, B, dn, ez, go.pts.length * h); go.pts.push([X(one.x), MID, X(one.z)]); }
        go.track = far < go.t ? go.pts : [...go.pts, [at.x, MID, at.z]]; track.visible = true; track.draw([{ pts: go.track, a: 0.9 }]);
      }
      if (go.last) { old.visible = true; old.draw([{ pts: go.last, a: 0.35 }]); }
      const back = ez >= 0; plates[0].material = plateMat[back ? 0 : 1]; plates[1].material = plateMat[back ? 1 : 0]; name(L.pa, true, V3(1.5, MID + 0.3, -2.62), back ? '(+)판' : '(−)판'); name(L.pb, true, V3(1.5, MID + 0.3, 2.62), back ? '(−)판' : '(+)판');
      for (const one of eArr) { const [x, z] = one.userData.spot, len = v.efield * 0.25; one.visible = len > 0; if (len) { one.setLength(len); one.aim(V3(0, 0, Math.sign(ez))); one.position.set(x, MID, z - Math.sign(ez) * len / 2); } }
      name(L.one, true, at.clone().addScaledVector(dir, -0.12).add(V3(0, 0.05, 0)), `${q.name}${go.end === 'wall' ? ' 상자 벽에 닿음' : go.on ? '' : flow.hint('끌어 옮기기, 화살표 끝을 끌면 속도')}`);
      ctx.key([KEY.v, KEY.b, { ...KEY.f, name: '자기력 F' }, KEY.fE, KEY.e]);
      out.push(`전기력 ${it('qE')} ${FE ? N14(FE) : '0'}`, `자기력 ${it('qvB')} ${F > 1e-20 ? N14(F) : '0'}`, `${it('E')} / ${it('B')} = ${fix(v.efield, 1)}×10⁵ ÷ ${fix(B, 2)} = ${fix(v.efield / B, 1)}×10⁵ m/s`, `속력 ${it('v')} ${fix(speed, 1)}×10⁵ m/s (처음 ${fix(v.speed, 1)})`, `운동 에너지 ${fix(energy(q, speed), 2)} keV (처음 ${fix(energy(q, v.speed), 2)})`, unitLine());
    }

    function drawSpectrometer(out, B) {
      const v = vals(), list = parts(), u = picked(), t = go.on ? go.t : 0, now = list.map((q) => specAt(q, u, B, t)); ball.visible = false;
      ions3.forEach((one, k) => { one.visible = k < list.length; if (one.visible) one.position.set(X(now[k].x), MID, X(now[k].z)); });
      const p = now[0], at = V3(X(p.x), MID, X(p.z)), dir = V3(Math.cos(p.ang), 0, -Math.sin(p.ang)); if (u && (p.state === 'in' || p.state === 'round')) letter(L.v, arrows.v, arrowTo(arrows.v, at, dir, X(u)), bold('v'));   // 1 cm: 10⁵ m/s, 10⁻¹⁴ N
      if (p.state === 'round') letter(L.f, arrows.f, arrowTo(arrows.f, at, V3(dir.z, 0, -dir.x), X(force(list[0], u, B) / 1e-14)), bold('F'));
      if (go.on) { track.visible = true; track.draw(list.map((q) => { const n = 90, pts = []; for (let k = 0; k <= n; k++) { const s = specAt(q, u, B, t * k / n); pts.push([X(s.x), MID, X(s.z)]); } return { pts, a: 0.85 }; })); }
      list.forEach((q, k) => { if (go.on && now[k].state !== 'in') name(L[`m${k}`], true, V3(X(now[k].x), MID + (now[k].state === 'plate' ? 0.05 + (k % 2) * 0.22 : 0.05), X(now[k].z)), nameOf(q, k)); });
      name(L.src, true, V3(SX, MID + 0.22, X(SPEC.long)), '속도 선택기'); name(L.out, true, V3(LEFT + 0.35, MID, 0.05), '이온이 닿는 판 (눈금 5 cm)');
      ctx.key([KEY.v, KEY.f]);
      out.push(`선택기를 지난 속력 ${it('v')} = ${it('E')} / ${it('B')} = ${fix(v.efield, 1)}×10⁵ ÷ ${fix(B, 2)} = ${fix(u, 2)}×10⁵ m/s`);
      list.forEach((q, k) => { if (now[k].state === 'plate') out.push(`${nameOf(q, k)}: 슬릿에서 ${fix(SPEC.x - now[k].x, 2)} cm에 닿음`); if (now[k].state === 'wall') out.push(`${nameOf(q, k)}: 판에 닿기 전에 상자 벽에 닿음`); });
      if (!go.on) out.push('재생하면 이온을 보냅니다');
    }

    function drawBottle(out) {
      const v = vals(), q = ion(), B0 = v.fieldS, a = v.theta * RAD, o = go.o || { p: [0, 0, 0], v: [v.speedS * 10 * Math.cos(a), v.speedS * 10 * Math.sin(a), 0] }, at = V3(X(o.p[0]), AXIS + X(o.p[1]), X(o.p[2])); layCoilLines(B0); cArc.visible = false;
      const b = V3(...bottleVector(o.p, B0)), B = b.length(); b.normalize(); const vel = V3(...o.v).multiplyScalar(0.1), speed = vel.length(), on = vel.dot(b), side = vel.clone().addScaledVector(b, -on), across = side.length(), mid = bottleField(0, 0, B0)[0];
      ball.visible = true; ball.position.copy(at); ionMat.color.set(q.color);
      if (speed) {
        const tip = arrowTo(arrows.v, at, vel.clone().normalize(), X(speed / V_COIL)); letter(L.v, arrows.v, tip, bold('v')); if (!go.on) { handle.visible = true; handle.position.copy(tip); }
        if (Math.abs(on) > 0.05) letter(L.va, arrows.va, arrowTo(arrows.va, at, b.clone().multiplyScalar(Math.sign(on)), X(Math.abs(on) / V_COIL)), `${it('v')} cos ${it('θ')}`); if (across > 0.05) letter(L.vb, arrows.vb, arrowTo(arrows.vb, at, side.clone().normalize(), X(across / V_COIL)), `${it('v')} sin ${it('θ')}`);
      } else if (!go.on) { handle.visible = true; handle.position.copy(at).add(V3(0.16 * Math.cos(a), 0.16 * Math.sin(a), 0)); }
      if (go.pts.length > 1) { go.track = go.pts; track.visible = true; track.draw([{ pts: go.pts, a: 0.85 }]); } if (go.last) { old.visible = true; old.draw([{ pts: go.last, a: 0.3 }]); }
      name(L.one, true, at.clone().add(V3(0, -0.6, 0)), `${q.name}${go.end === 'wall' ? ' 코일 벽에 닿음' : go.on ? '' : flow.hint('화살표 끝을 끌면 속도')}`); name(L.out, true, V3(X(BOTTLE.x), AXIS + X(BOTTLE.a) + 0.1, 0), '더한 코일');
      ctx.key([KEY.v, KEY.part]);
      const deg = speed ? Math.acos(Math.max(-1, Math.min(1, on / speed))) / RAD : v.theta, first = speed ? Math.sin(a) ** 2 / mid : 0;
      out.push(`축 위의 자기장: 긴 코일만 ${fix(B0, 2)}, 가운데 ${fix(mid, 2)}, 양 끝 ${fix(bottleField(BOTTLE.x, 0, B0)[0], 2)} T`, `입자가 있는 곳: ${it('B')} ${fix(B, 2)} T, ${it('θ')} ${fix(deg, 0)}°`);
      if (speed && v.theta > 0) out.push(`sin² ${it('θ')} / ${it('B')}: 처음의 ${fix((across / speed) ** 2 / B / first, 2)}배`); out.push(`속력 ${fix(speed, 1)}×10⁵ m/s`, `되돌아오는 각 (어림): ${fix(bottleAngle, 0)}°보다 클 때`);
    }

    function drawCoil(out) {
      const v = vals(), q = IONS[v.ion], B = v.fieldS, th = v.theta * RAD, p = helixAt(q, v.speedS, B, th, go.on ? go.t : 0), at = V3(X(p.x), AXIS + X(p.y), X(p.z)); layCoilLines(B);
      const across = V3(0, Math.cos(p.a), -p.s * Math.sin(p.a)), dir = V3(Math.cos(th), 0, 0).addScaledVector(across, Math.sin(th)), inward = V3(0, -Math.sin(p.a), -p.s * Math.cos(p.a)), F = force(q, v.speedS * Math.sin(th), B), len = X(v.speedS / V_COIL);
      ball.visible = true; ball.position.copy(at); ionMat.color.set(q.color);
      const tip = arrowTo(arrows.v, at, dir, len); letter(L.v, arrows.v, tip, bold('v'));
      if (v.theta > 0 && v.theta < 90 && len) { letter(L.va, arrows.va, arrowTo(arrows.va, at, V3(1, 0, 0), len * Math.cos(th)), `${it('v')} cos ${it('θ')}`); letter(L.vb, arrows.vb, arrowTo(arrows.vb, at, across, len * Math.sin(th)), `${it('v')} sin ${it('θ')}`); }
      if (F > 1e-20) letter(L.f, arrows.f, forceArrow(at, inward, F).clone().addScaledVector(across, -0.3 - 0.12 * Math.cos(p.a)), bold('F'));   // (its letter on the side away from v sin θ: the arrow is short)
      if (!go.on) { handle.visible = true; handle.position.copy(len ? tip : at.clone().addScaledVector(dir, 0.16)); }
      if (v.theta > 0 && len) { const pts = Array.from({ length: 17 }, (_, k) => at.clone().add(V3(Math.cos(th * k / 16), 0, 0).addScaledVector(across, Math.sin(th * k / 16)).multiplyScalar(0.2)).toArray()); cArc.visible = true; cArc.draw([{ pts, a: 1 }]);
        if (!go.on) name(L.th, true, at.clone().add(V3(Math.cos(th / 2), 0, 0).addScaledVector(across, Math.sin(th / 2)).multiplyScalar(0.34)), bold('θ')); } else cArc.visible = false;
      if (go.last) { old.visible = true; old.draw([{ pts: go.last, a: 0.35 }]); }
      if (go.on && v.speedS) { track.visible = true; const time = v.theta === 90 ? Math.min(go.t, period(q, B)) : go.t, round = time / period(q, B), n = Math.max(2, Math.ceil(round * Math.max(12, Math.min(60, 12000 / round)))), pts = Array.from({ length: n + 1 }, (_, k) => { const s = helixAt(q, v.speedS, B, th, time * k / n); return [X(s.x), AXIS + X(s.y), X(s.z)]; }); go.track = pts; track.draw([{ pts, a: 0.9 }]); }
      name(L.one, true, at.clone().addScaledVector(across, -0.6 - 0.12 * Math.cos(p.a)), `${q.name}${go.end === 'wall' ? ' 코일 벽에 닿음' : go.on ? '' : flow.hint('화살표 끝을 끌면 속도')}`); L.b.wantShift = 0.03; name(L.b, true, V3(tall() ? 4.3 : 3.8, AXIS + 1.0, 0), `자기장 ${bold('B')} ${fix(B, 2)} T`);
      ctx.key([KEY.v, KEY.part, KEY.f]);
      out.push(`${it('θ')} = ${v.theta}°, ${it('v')} cos ${it('θ')} = ${fix(v.speedS * Math.cos(th), 1)}, ${it('v')} sin ${it('θ')} = ${fix(v.speedS * Math.sin(th), 1)} (×10⁵ m/s)`, F > 1e-20 ? ctx.advanced ? `${it('F')} = ${it('qvB')} sin ${it('θ')} = ${Math.abs(q.z) === 2 ? '2×1.6' : '1.6'}×10⁻¹⁹ × ${fix(v.speedS, 1)}×10⁵ × ${fix(B, 2)} × sin ${v.theta}° = ${N14(F)}` : `힘 ${it('F')} ${N14(F)}` : v.speedS ? '자기장과 나란히 움직이는 입자는 힘을 받지 않습니다' : '멈춰 있는 입자는 힘을 받지 않습니다');
      if (F > 1e-20) out.push(`원의 반지름 ${it('r')} ${fix(p.r, 2)} cm`, `한 바퀴 도는 데 걸리는 시간 ${it('T')} ${fix(period(q, B), 3)} μs`, `한 바퀴에 나아가는 거리 ${fix(v.speedS * Math.cos(th) * 10 * period(q, B), 2)} cm`, unitLine());
    }

    function drawEarth(out) {
      const v = vals(), s = v.charge === 'plus' ? 1 : -1; layEarthLines(v.place); dust.visible = wind.on || wind.list.length > 0; glows.visible = true;
      out.push('크기와 빠르기를 바꾼 모형입니다');   // (first, and written whether the values are on or not: out in space it could pass for the real size)
      const m = new T.Matrix4(); if (dust.visible) { let n = 0; const eye = view.camera.position; for (const one of wind.list) if (!one.out) { const e = eS(one.p); if (Math.hypot(e[0] - eye.x, e[1] - eye.y, e[2] - eye.z) < 3.5) continue;   // (one close to the eye would look like a planet)
        dust.setMatrixAt(n++, m.makeTranslation(...e)); } dust.count = n; dust.instanceMatrix.needsUpdate = true; }
      const spots = wind.hits.length ? wind.hits : go.end === 'air' ? [go.o.p] : []; spots.slice(0, 200).forEach((p, k) => glows.setMatrixAt(k, m.makeTranslation(...eS(p)))); glows.count = glowsBack.count = Math.min(200, spots.length); glows.instanceMatrix.needsUpdate = true;
      name(L.n, true, V3(0, GLOBE.y + RE + 0.2, 0), '지리 북극 · 자석의 S극'); name(L.s, true, V3(0, GLOBE.y - RE - 0.5, 0), '지리 남극 · 자석의 N극');
      if (wind.list.length) {
        const lats = wind.hits.map((p) => Math.abs(Math.asin(p[1])) / RAD); ctx.key([]); name(L.src, true, V3(2.7, GLOBE.y, 0), '태양 쪽');
        out.push(`태양 쪽에서 보낸 입자 ${WIND.n}개`, `자기장이 없다면 닿았을 입자 ${WIND_BARE}개`, `지구에 닿은 입자 ${wind.hits.length}개${lats.length ? ` (위도 ${fix(Math.min(...lats), 0)}°~${fix(Math.max(...lats), 0)}°)` : ''}`); return;
      }
      ball.visible = true; ionMat.color.set(s > 0 ? 0xd9584a : 0x4f7fd0); const a = go.along ? NEAR : v.pitch * RAD, at = go.o ? V3(...eS(go.o.p)) : V3(v.place * RE, GLOBE.y, 0), dir = go.o ? V3(...go.o.v).normalize() : go.along ? V3(0, Math.cos(a), s * Math.sin(a)) : V3(Math.sin(a), Math.cos(a), 0); ball.position.copy(at);
      const tip = arrowTo(arrows.v, at, dir, 0.5); letter(L.v, arrows.v, tip, bold('v')); if (!go.on) { handle.visible = true; handle.position.copy(tip); }
      if (go.pts.length > 1) { track.visible = true; track.draw([{ pts: go.pts, a: 0.8 }]); }
      name(L.one, true, at.clone().add(V3(0, 0.05, 0)), `(${s > 0 ? '+' : '−'}) 입자${go.end === 'air' ? ' 대기에 닿음' : go.on ? '' : flow.hint('끌어 옮기기, 화살표 끝을 끌면 방향')}`); ctx.key([{ ...KEY.v, color: SKY.v }]);
      if (go.end === 'air') out.push(`닿은 곳의 위도 ${fix(Math.abs(go.lat), 0)}° (${go.lat > 0 ? '북반구' : '남반구'})`); out.push(`지구 중심에서 지구 반지름의 ${fix(go.o ? Math.hypot(...go.o.p) : v.place, 1)}배`);
      if (go.along) out.push('자기력선과 거의 나란히 쏨');
      if (go.o && Math.abs(go.east) > 0.2 && go.end !== 'air') out.push(`옮겨 간 각: ${go.east > 0 ? '동쪽' : '서쪽'}으로 ${fix(Math.abs(go.east) / RAD, 0)}°`);
      if (ctx.advanced && !go.along) out.push(`어림: 위도 ${fix(turnLat(v.pitch), 0)}°에서 되돌아옴`, `어림: 각이 ${fix(lossAngle(v.place), 0)}°보다 작으면 대기에 닿음`);
      if (go.o) out.push(`속력: 처음의 ${fix(Math.hypot(...go.o.v), 3)}배`);
    }

    // ====================================== framing, events ======================================
    function frame() {
      const v = vals(), up = tall();
      const [target, r, wide, theta, phi] = isSwing(v) ? [[up ? 0.38 : 0.42, up ? 0.6 : 0.72, 0], 2.75, up ? 0.92 : 1.3, 0.42, 1.22] : isCoil(v) ? up ? [[-1.5, AXIS + 0.1, 0], 7.6, 2.9, -1.1, 1.08] : [[-0.75, AXIS + 0.45, 0], 8.8, 5.9, 0.25, 1.15] : isEarth(v) ? [[0, GLOBE.y, 0], 8.2, 3.9, 0, 1.15] : isCyclo(v) ? [[up ? 0.3 : 0.6, 2.3, 0], 10.5, up ? 3.3 : 5.4, 0.2, 0.78] : !isRound(v) ? [[0, 2.3, up ? 0 : 0.25], up ? 8.6 : 7.9, 2.9, isMass(v) ? 0 : 0.2, up ? 0.6 : 0.66] : [[0, 2.3, up ? 0 : 0.15], up ? 8 : 6.7, 2.75, 0.3, up ? 0.6 : 0.62];
      const far = Math.max(r, wide / S.across() / (up ? 1.3 : 1)), changed = inSpace(isEarth(v)); view.look({ target, r: far, theta, phi });
      if (changed) view.look({ target, r: far, now: true });   // (between the room and space there is no way to glide along)
    }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { go.run = null; go.along = false; wipe(); restSwing(); forget(); frame(); },
      change(id) {
        if (['ion', 'field', 'fieldS', 'scaleF', 'scaleC'].includes(id)) fitForce(id);
        if (['numbers', 'slow', 'lines', 'scaleF', 'scaleC', 'round', 'square'].includes(id)) return;
        if (id === 'elec') { if (sw.closed) ctx.setPlaying(true); return; }
        if (id in answers) { if (telling) return; if (due && due.id === id) due = null; answers[id] = ''; return; }
        if (isSwing(vals())) { sw.peak = 0; sw.done = true; if (sw.closed) { pushed(); ctx.setPlaying(true); } return; }   // (changed while the current runs: the swing moves on from where it is)
        go.along = false; if (id === 'setup2') arrange(); wipe(['efield', 'efDir', 'speed', 'field', 'ion', 'fieldDir', 'speedS', 'fieldS', 'theta'].includes(id)); if (id === 'aim' && vals().aim) toHome(); if (id === 'where' || id === 'setup2') frame();
      },
      mode() { const apart = vals().setup2 !== 'box'; for (const [id, one] of [['setup2', 'box'], ['ionC', 'hp'], ['bottle', false], ['tune', false]]) flow.set(id, one); flow.restore(); if (apart) { arrange(); if (isOrbit(vals())) frame(); } if (!ctx.advanced && ctx.tables.log3.rows.some((q) => q[7] !== IONS.hp.name)) ctx.tables.log3.clear(); go.run = null; wipe(); restSwing(); forget(); flow.set('aim', false); },
      reset() { toHome(); go.along = false; wipe(); restSwing(); forget(); tried.length = shots.length = helices.length = 0; },
    }, forget: ['aim'] });
    // 심화: what each arrangement in the box begins with (a locked value stays)
    function arrange() {
      flow.hush();
      const v = vals(), put = (id, x) => { if (!ctx.locked.has(id)) flow.set(id, x); }; toHome(); if (v.setup2 !== 'box') { flow.set('aim', false); put('efield', 1); put('field', isMass(v) ? 0.5 : 0.2); } else put('field', 0.2);
      fitForce('field');
    }
    function toHome() { start.orbit = isSel(vals()) ? [-16, 0] : [...HOME]; start.ang = 0; }
    function restSwing() { Object.assign(sw, { phi: 0, w: 0, closed: false, peak: 0, done: false, still: 0 }); }
    function press() { if (sw.closed) { sw.closed = false; sw.peak = 0; sw.done = false; sw.still = 0; due = null; moved = true; ctx.setPlaying(true); } else { shut(); ctx.setPlaying(true); } }
    function shut() {   // the switch closed: the first swing is measured, if it hung still
      const calm = Math.abs(sw.phi) < 0.004 && Math.abs(sw.w) < 0.02; if (calm) sw.phi = sw.w = 0;
      Object.assign(sw, { closed: true, peak: 0, done: !calm, still: 0 }); moved = true; pushed(calm);
    }
    // the force on the wire hanging straight, as it is now (mN, + to the right)
    const hangs = () => { const v = vals(); return swingPush(0, v.dist).fx * ampsNow() * poleSign() * 1000; };
    const tried = [];   // what was tried with the current on: [distance, current, force], for the graphs
    let before = null;   // the way of the current and the pole at the last push
    let due = null, telling = false;   // a prediction answered, told half a second later, when the swing has been seen to move
    function pushed(fresh) {   // fresh: the switch was closed with the swing hanging still
      const v = vals(), one = [v.dist, v.amps, Math.abs(hangs())]; if (!tried.some((q) => q[0] === one[0] && q[1] === one[1])) tried.push(one);
      if (fresh && v.pushQ && !answers.pushQ) due = { id: 'pushQ', answer: 'side', t: 0.5 };
      if (v.turnQ && !answers.turnQ && before && before.pole === v.pole && before.dir !== v.ampsDir) due = { id: 'turnQ', answer: 'opp', t: 0.5 };
      before = { pole: v.pole, dir: v.ampsDir };
    }
    function tellDue() {
      const { id, answer } = due, mine = vals()[id]; due = null; if (!mine) return; answers[id] = answer;
      telling = true; ctx.set(id, mine); telling = false;   // (set again: an open panel is drawn with the answer marked)
      flow.say(mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다', sayAt(), 2.4);
    }
    const sayAt = () => { const v = vals(); return isSwing(v) ? V3(0.55, 0.9, 0) : isCoil(v) ? V3(0, AXIS - 1.2, 0) : isEarth(v) ? V3(0, GLOBE.y - 1.5, 0) : V3(0, MID - 0.5, 2.2); };
    function forget() { before = due = null; for (const id of Object.keys(answers)) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }
    function record() {
      const v = vals(), at = V3(0.55, 0.9, 0);
      if (!sw.closed) { flow.say('스위치를 닫고 기록해 주세요', at, 2); return; }
      if (!sw.done || !sw.peak) { flow.say(sw.done ? '그네를 멈춘 뒤 스위치를 다시 닫아 주세요' : '처음 흔들린 뒤에 기록해 주세요', at, 2); return; }
      const f = hangs(), row = [fix(v.dist, 1), fix(v.amps, 1), v.ampsDir === 'front' ? '앞으로' : '뒤로', `${v.pole}극`, fix(Math.abs(f), 2), fix(sw.peak / RAD, 1), f > 0 ? '오른쪽' : '왼쪽'], last = ctx.tables.log1.rows.at(-1);
      ctx.tables.log1.add(row, !!last && last.join() === row.join());
    }
    function record2() {
      const v = vals(), q = ion(), T0 = period(q, B2()), at = V3(0, MID - 0.5, 2.2);
      if (!v.speed || !go.on || (go.t < T0 && !go.end)) { flow.say(v.speed ? '입자가 한 바퀴 돈 뒤에 기록해 주세요' : '속력을 정하고 발사해 주세요', at, 2); return; }
      const row = [q.name, fix(v.speed, 1), fix(v.field, 2), down() ? '아래로' : '위로', fix(force(q, v.speed, B2()) / 1e-14, 2), fix(radius(q, v.speed, B2()), 1), go.t >= T0 - 1e-9 ? fix(T0, 3) : '못 잼', sense() > 0 ? '시계 반대' : '시계'], last = ctx.tables.log2.rows.at(-1);
      ctx.tables.log2.add(row, !!last && last.join() === row.join());
    }
    function record3() {
      const v = vals(), run = go.run; if (!go.on || go.end !== 'out') { flow.say('입자가 나간 뒤에 기록해 주세요', V3(0, MID - 0.5, 2.2), 2); return; }
      const speed = run.pts.at(-1)[2] / 1e5, row = [fix(v.fieldC, 2), String(v.volt), fix(freqNow(), 2), String(run.cross.length), fix(speed, 1), fix(energy(ion(), speed), 0), fix(run.gone * run.dt, 2), ion().name], last = ctx.tables.log3.rows.at(-1);
      ctx.tables.log3.add(row, !!last && last.join() === row.join());
    }
    function record4() {
      const v = vals(), q = ion(), one = helixNow(); if (!go.on || !one || (go.t < one.T && !go.end)) { flow.say(v.speedS ? '입자가 한 바퀴 돈 뒤에 기록해 주세요' : '속력을 정하고 발사해 주세요', sayAt(), 2); return; }
      const row = [q.name, fix(v.speedS, 1), fix(v.fieldS, 2), String(v.theta), v.theta ? fix(one.r, 2) : '직선', v.theta ? fix(one.T, 3) : '–', v.theta ? fix(one.d, 2) : '–'], last = ctx.tables.log4.rows.at(-1);
      ctx.tables.log4.add(row, !!last && last.join() === row.join());
    }
    function record6() {
      const v = vals(); if (!go.on || !(go.end || !Ez() && go.t >= period(ion(), v.field))) { flow.say('입자가 벽에 닿은 뒤에 기록해 주세요', sayAt(), 2); return; }
      const q = ion(), p = crossedAt(start.orbit, start.ang, v.speed, q, v.field, down(), Ez(), go.t), way = straight(), FE = Math.sign(q.z * Ez()) * Math.cos(start.ang);   // (bent the way of which force?)
      const row = [q.name, fix(v.field, 2), minus(fix(Ez(), 1)), fix(v.speed, 1), fix(Math.hypot(p.vx, p.vz), 1), !v.speed ? '제자리에서 출발' : !way ? '곧음' : way === Math.sign(FE) ? '전기력 쪽으로 휨' : '자기력 쪽으로 휨'], last = ctx.tables.log6.rows.at(-1);
      ctx.tables.log6.add(row, !!last && last.join() === row.join());
    }
    function record7() {
      const v = vals(); if (!go.on || !go.end) { flow.say('이온이 모두 닿은 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [SAMPLES[v.sample].name, fix(v.efield, 1), fix(v.field, 2), fix(picked(), 2), parts().map((q) => { const p = specAt(q, picked(), v.field, 1e3); return p.state === 'plate' ? fix(SPEC.x - p.x, 2) : '벽'; }).join(', ')], last = ctx.tables.log7.rows.at(-1);
      ctx.tables.log7.add(row, !!last && last.join() === row.join());
    }
    function record8() {
      const v = vals(), still = v.theta === 90 && go.t > 0.3; if (!go.on || !(go.end || go.turned || still)) { flow.say('입자가 되돌아오거나 빠져나간 뒤에 기록해 주세요', sayAt(), 2); return; }
      const one = go.turned, row = [ion().name, fix(v.speedS, 1), String(v.theta), one ? fix(one.x, 1) : still ? '0.0' : '–', one ? fix(one.B, 2) : still ? fix(bottleField(0, 0, v.fieldS)[0], 2) : '–', one ? '되돌아옴' : go.end === 'through' ? '빠져나감' : go.end === 'wall' ? '벽에 닿음' : '가운데에서 돎'], last = ctx.tables.log8.rows.at(-1);
      ctx.tables.log8.add(row, !!last && last.join() === row.join());
    }
    function record5() {
      const v = vals(), air = go.end === 'air'; if (wind.list.length || !go.on || (!air && go.back < 2 && !(v.pitch === 90 && go.t > 3))) { flow.say(wind.list.length ? '입자를 하나 쏘고 기록해 주세요' : '남북을 한 번 오간 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [v.charge === 'plus' ? '(+)' : '(−)', fix(v.place, 1), go.along ? '거의 나란히' : String(v.pitch), air ? '–' : v.pitch === 90 ? '0' : fix(go.firstTop, 0), air ? fix(Math.abs(go.lat), 0) : '–', air ? '–' : go.east > 0 ? '동쪽' : '서쪽', go.along ? '–' : fix(turnLat(v.pitch), 0)], last = ctx.tables.log5.rows.at(-1);
      ctx.tables.log5.add(row, !!last && last.join() === row.join());
    }
    // ---------- the helices tried, against the angle: those of the ion, speed and field as they are now are bright ----------
    const helixPlot = (key, least, yName, color, pale) => ({
      key: () => `${helices.length}:${vals().ion}:${vals().speedS}:${vals().fieldS}:${vals().theta}`,
      paint(gr, w, h, size) {
        const v = vals(), same = (q) => q.ion === v.ion && q.v === v.speedS && q.B === v.fieldS, list = helices.filter((q) => q.v), top = niceUp(Math.max(least, ...list.map((q) => q[key])) * 1.02);
        const on = axes(gr, w, h, size, { x0: 0, x1: 90, y0: 0, y1: top, xTicks: [0, 30, 60, 90], yTicks: [0, top / 2, top], xName: '자기장과 속도 사이의 각 (°)', yName, read: { x: 0, y: 2 } });
        for (const q of [...list].sort((a, b) => same(a) - same(b))) dot(gr, on.px(q.th), on.py(q[key]), size * 0.24, same(q) ? color : pale);
        gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText(list.length ? '진한 점: 지금 입자, 속력, 자기장' : '발사하면 점을 찍습니다', on.right, on.top + size * 0.2);
        const f = list.find((q) => same(q) && q.th === v.theta); if (f) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(on.px(f.th), on.py(f[key]), size * 0.42, 0, TAU); gr.stroke(); }
      },
    });
    ctx.pictures.helixR = helixPlot('r', 4, '원의 반지름 (cm)', '#ef86b8', 'rgba(239,134,184,0.3)');
    ctx.pictures.helixD = helixPlot('d', 10, '한 바퀴에 나아가는 거리 (cm)', '#f0a04b', 'rgba(240,160,75,0.3)');
    // ---------- 심화: the field along the bottom wire as it hangs; the spectrum; the field along the axis of the bottle ----------
    const note = (gr, on, size, text, down = 0.9) => { gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText(text, on.right, on.top + size * down); };
    const curve = (n, of) => Array.from({ length: n + 1 }, (_, k) => of(k / n));
    ctx.pictures.fieldZ = {
      key: () => `${vals().dist}`,
      paint(gr, w, h, size) {
        const v = vals(), pts = curve(120, (k) => { const z = -3 + 6 * k; return [z, discField(v.dist, Math.abs(z))[0] * 1000]; }), top = niceUp(pts[60][1] * 1.02), mean = pts.reduce((sum, q) => sum + q[1], 0) / pts.length, low = Math.min(0, ...pts.map((q) => q[1])) < -top * 0.02 ? -top / 4 : 0;
        const on = axes(gr, w, h, size, { x0: -3, x1: 3, y0: low, y1: top, xTicks: [-3, 0, 3], yTicks: [0, top / 2, top], fx: (x) => minus(String(x)), xName: '도선 가운데에서 잰 거리 (cm)', yName: '위아래 방향의 자기장 (mT)', read: { y: 1 } });
        line(gr, pts, on.px, on.py, '#7fb0ff', 2.2); line(gr, [[-3, mean], [3, mean]], on.px, on.py, GOLD, 1.6, [size * 0.4, size * 0.3]); note(gr, on, size, `점선: 평균 ${fix(mean, 1)} mT`);
      },
    };
    ctx.pictures.spectrum = {
      key: () => `${go.end}:${vals().sample}:${vals().efield}:${vals().field}`,
      paint(gr, w, h, size) {
        const v = vals(), on = axes(gr, w, h, size, { x0: 0, x1: 45, y0: 0, y1: 100, xTicks: [0, 15, 30, 45], yTicks: [0, 50, 100], xName: '슬릿에서 닿은 자리까지 (cm)', yName: '닿은 이온의 비율 (%)', read: { x: 2 } });
        if (!go.end) { note(gr, on, size, '이온이 모두 닿으면 그립니다'); return; }
        parts().forEach((q) => { const p = specAt(q, picked(), v.field, 1e3); if (p.state === 'plate') { line(gr, [[SPEC.x - p.x, 0], [SPEC.x - p.x, q.part]], on.px, on.py, '#ef86b8', Math.max(3, size * 0.22)); readDot(gr, on.px(SPEC.x - p.x), on.py(q.part), undefined, '#ef86b8'); } });   // (a press reads the top of each bar)
      },
    };
    ctx.pictures.fieldX = {
      key: () => `${go.on}:${go.t.toFixed(2)}:${vals().fieldS}:${vals().theta}`,
      paint(gr, w, h, size) {
        const v = vals(), pts = curve(100, (k) => { const x = -40 + 80 * k; return [x, bottleField(x, 0, v.fieldS)[0]]; }), top = niceUp(Math.max(...pts.map((q) => q[1]))), on = axes(gr, w, h, size, { x0: -40, x1: 40, y0: 0, y1: top, xTicks: [-40, 0, 40], yTicks: [0, top / 2, top], fx: (x) => minus(String(x)), xName: '가운데에서 잰 자리 (cm)', yName: '축 위의 자기장 (T)', read: { y: 2 } });
        line(gr, pts, on.px, on.py, '#7fb0ff', 2.2); const back = v.theta ? bottleField(0, 0, v.fieldS)[0] / Math.sin(v.theta * RAD) ** 2 : Infinity; if (back <= top) line(gr, [[-40, back], [40, back]], on.px, on.py, GOLD, 1.6, [size * 0.4, size * 0.3]);
        note(gr, on, size, back <= pts[10][1] ? '점선: 되돌아오는 세기 (어림)' : '되돌아오지 못하는 각', 0.2);
        const x = go.o ? go.o.p[0] : 0; dot(gr, on.px(Math.max(-40, Math.min(40, x))), on.py(bottleField(x, 0, v.fieldS)[0]), size * 0.28, '#ef86b8', Math.abs(x) <= 40);   // (held at the end of the axis: not read)
      },
    };
    ctx.pictures.latT = {   // (the last 20 s or so)
      key: () => `${go.on}:${go.t.toFixed(2)}`,
      paint(gr, w, h, size) {
        const x1 = Math.max(20, Math.ceil(go.t / 10) * 10), x0 = x1 - 20, on = axes(gr, w, h, size, { x0, x1, y0: -90, y1: 90, xTicks: [x0, x0 + 10, x1], yTicks: [-90, 0, 90], fy: (y) => (y ? `${y > 0 ? '북' : '남'} 90` : '0'), xName: '시간 (s)', yName: '입자가 있는 곳의 위도 (°)', read: { y: (y) => (Math.round(y) ? `${y > 0 ? '북' : '남'} ${fix(Math.abs(y), 0)}°` : '0°') } });
        const pts = go.lats.filter((q) => q[0] >= x0); if (pts.length < 2) { gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText('입자를 쏘면 선을 그립니다', on.right, on.top + size * 0.9); return; }
        line(gr, pts, on.px, on.py, '#ef86b8', 2.2); dot(gr, on.px(pts.at(-1)[0]), on.py(pts.at(-1)[1]), size * 0.28, GOLD);
      },
    };
    // ---------- the cyclotron against time: the speed, the radius of its circle (until it leaves) ----------
    const cycPlot = (of, y1, yName, color, inside) => ({
      key: () => `${go.on}:${go.t.toFixed(3)}:${vals().fieldC}:${vals().volt}:${vals().ionC}`,
      paint(gr, w, h, size) {
        const run = go.on ? go.run : null, all = run ? run.gone * run.dt : 1, x1 = niceUp(all), on = axes(gr, w, h, size, { x0: 0, x1, y0: 0, y1, xTicks: [0, x1 / 2, x1], yTicks: [0, y1 / 2, y1], xName: '시간 (μs)', yName });
        if (!run) { gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText('재생하면 선을 그립니다', on.right, on.top + size * 0.9); return; }
        const last = Math.min(Math.floor(go.t / run.dt), (inside ? run.gone : run.pts.length) - 1, Math.floor(x1 / run.dt)), pts = []; for (let k = 0; k < last; k += 6) pts.push([k * run.dt, of(run.pts[k][2] / 1e5)]); pts.push([last * run.dt, of(run.pts[last][2] / 1e5)]);
        line(gr, pts, on.px, on.py, color, 2.2); dot(gr, on.px(pts.at(-1)[0]), on.py(pts.at(-1)[1]), size * 0.28, GOLD);
      },
    });
    ctx.pictures.cycV = cycPlot((u) => u, 100, '속력 (×10⁵ m/s)', '#56d68c', false);
    ctx.pictures.cycR = cycPlot((u) => radius(ion(), u, vals().fieldC), 25, '도는 원의 반지름 (cm)', '#ef86b8', true);
    // ---------- the graphs of the circles tried: those of the ion and the field as they are now are bright ----------
    const shotPlot = (key, least, yName, only) => ({
      key: () => `${shots.map((q) => (q.round ? 1 : 0)).join('')}:${vals().ion}:${vals().field}:${vals().speed}`,
      paint(gr, w, h, size) {
        const v = vals(), list = shots.filter((q) => !only || q.round), same = (q) => q.ion === v.ion && q.B === v.field, top = niceUp(Math.max(least, ...list.map((q) => q[key])) * 1.02);
        const on = axes(gr, w, h, size, { x0: 0, x1: 20, y0: 0, y1: top, xTicks: [0, 5, 10, 15, 20], yTicks: [0, top / 2, top], xName: '속력 (×10⁵ m/s)', yName });
        for (const q of [...list].sort((a, b) => same(a) - same(b))) dot(gr, on.px(q.v), on.py(q[key]), size * 0.24, same(q) ? '#ef86b8' : 'rgba(239,134,184,0.3)');
        gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText(list.length ? `진한 점: ${IONS[v.ion].name}, ${fix(v.field, 2)} T` : only ? '한 바퀴 돌면 점을 찍습니다' : '발사하면 점을 찍습니다', on.right, on.top + size * 0.2);
        const f = list.find((q) => same(q) && q.v === v.speed); if (f) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(on.px(f.v), on.py(f[key]), size * 0.42, 0, TAU); gr.stroke(); }
      },
    });
    ctx.pictures.radiusV = shotPlot('r', 10, '원의 반지름 (cm)', false);
    ctx.pictures.periodV = shotPlot('T', 0.5, '한 바퀴 도는 데 걸린 시간 (μs)', true);
    ctx.pictures.speedT = {
      key: () => `${go.on}:${go.t.toFixed(2)}:${vals().speed}:${vals().efield}`,
      paint(gr, w, h, size) {
        const v = vals(), x1 = niceUp(Math.max(0.5, go.on ? go.t : 0)), y1 = isSel(v) ? niceUp(Math.max(20, v.speed + 2 * v.efield / v.field)) : 20, on = axes(gr, w, h, size, { x0: 0, x1, y0: 0, y1, xTicks: [0, x1 / 2, x1], yTicks: [0, y1 / 2, y1], xName: '시간 (μs)', yName: '속력 (×10⁵ m/s)' });
        if (!go.on) { gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText('발사하면 선을 그립니다', on.right, on.top + size * 0.9); return; }
        const at = (t) => { if (!isSel(v)) return v.speed; const q = crossedAt(start.orbit, start.ang, v.speed, ion(), v.field, down(), Ez(), t); return Math.hypot(q.vx, q.vz); }, n = isSel(v) ? Math.max(2, Math.ceil(go.t / period(ion(), v.field) * 60)) : 1;
        line(gr, Array.from({ length: n + 1 }, (_, k) => [go.t * k / n, at(go.t * k / n)]), on.px, on.py, '#56d68c', 2.4); dot(gr, on.px(go.t), on.py(at(go.t)), size * 0.3, GOLD);
      },
    };
    // ---------- the graphs of what was tried: those with the other quantity as it is now are bright ----------
    const triedPlot = (over, other, x1, xTicks, xName, note) => ({
      key: () => `${tried.length}:${vals().dist}:${vals().amps}:${sw.closed}`,
      paint(gr, w, h, size) {
        const v = vals(), now = [v.dist, v.amps], same = (q) => Math.abs(q[other] - now[other]) < 1e-9, top = niceUp(Math.max(1, ...tried.map((q) => q[2])) * 1.02);
        const on = axes(gr, w, h, size, { x0: 0, x1, y0: 0, y1: top, xTicks, yTicks: [0, top / 2, top], fy: (y) => minus(String(y)), xName, yName: '도선이 받는 힘 (mN)', read: { x: 1, y: 2 } });
        for (const q of [...tried].sort((a, b) => same(a) - same(b))) dot(gr, on.px(q[over]), on.py(q[2]), size * 0.24, same(q) ? '#b18ae8' : 'rgba(177,138,232,0.3)');
        gr.textAlign = 'right'; gr.fillStyle = '#f3eedf'; gr.fillText(tried.length ? note(v) : '스위치를 닫으면 점을 찍습니다', on.right, on.top + size * 0.9);
        const f = tried.find((q) => q[0] === v.dist && q[1] === v.amps); if (sw.closed && f) { gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath(); gr.arc(on.px(f[over]), on.py(f[2]), size * 0.42, 0, TAU); gr.stroke(); }
      },
    });
    ctx.pictures.forceD = triedPlot(0, 1, 4, [0, 1, 2, 3, 4], '도선과 자석 사이의 거리 (cm)', (v) => `진한 점: 전류 ${fix(v.amps, 1)} A`);
    ctx.pictures.forceI = triedPlot(1, 0, 3, [0, 1, 2, 3], '전류 (A)', (v) => `진한 점: 거리 ${fix(v.dist, 1)} cm`);
    ctx.on('tick', (t, dt) => tick(dt));
    ctx.on('play', (on) => {
      if (!on) return;
      if (isSwing(vals())) { sw.still = 0; if (!sw.closed && Math.abs(sw.phi) < 0.002) shut(); return; }
      if (wind.on && wind.gone < wind.list.length) return;
      if (isMass(vals()) && !vals().efield) { flow.say('전기장을 정하고 보내 주세요', sayAt(), 2); ctx.setPlaying(false); return; }
      if ((isRound(vals()) || isSel(vals()) && !vals().efield) && !vals().speed) { flow.say('속력을 정하고 발사해 주세요', V3(0, MID - 0.5, 2.2), 2); ctx.setPlaying(false); return; }
      if (isCoil(vals()) && !vals().speedS) { flow.say('속력을 정하고 발사해 주세요', sayAt(), 2); ctx.setPlaying(false); return; }
      if (!go.on || go.end) { launch(); ctx.setPlaying(true); }
    });
    ctx.on('action', (id) => {
      if (id === 'rec1') record();
      if (id === 'rec2') record2();
      if (id === 'rec3') record3();
      if (id === 'rec4') record4();
      if (id === 'rec5') record5();
      if (id === 'rec6') record6();
      if (id === 'rec7') record7();
      if (id === 'rec8') record8();
      if (id === 'aimNext') { wipe(); aimNow = (aimNow + 1) % AIMS.length; toHome(); }
      if (id === 'along') { wipe(); go.along = true; ctx.setPlaying(true); }
      if (id === 'wind') { wipe(); wind.on = true; wind.gone = 0; wind.list = Array.from({ length: WIND.n }, (_, i) => windStart(i)); ctx.setPlaying(true); }
    });

    // ====================================== handling ======================================
    const hit = V3(), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), level = new T.Plane(V3(0, 1, 0), -MID), upright = new T.Plane(V3(0, 0, 1), 0);
    const onLevel = (r) => (r.intersectPlane(level, hit) ? [hit.x * 10, hit.z * 10] : null), onUpright = (r) => (r.intersectPlane(upright, hit) ? [hit.x, hit.y] : null);
    const locked = (id, at) => { if (!ctx.locked.has(id)) return false; flow.say('잠금', at); return true; };
    let grab = null;
    view.setTool({
      pick(r) {
        const v = vals(), near = (p, d) => r.distanceToPoint(p) < d;
        if (isSwing(v)) { const top = WIRE - X(v.dist); if (near(V3(0, top, 0), 0.13)) return { id: 'magnet' }; if (near(V3(0.79, 0.1, 0.14), 0.2)) return { id: 'switch' }; if (S.hitOf(r, [supply])) return { id: 'supply' }; return null; }
        if (wind.list.length) return null;
        if (isCyclo(v)) return S.hitOf(r, [ac]) ? { id: 'volt' } : null;
        if (handle.visible && near(handle.position, 0.16)) return { id: 'tip' };
        if (isMass(v)) return null;
        if (isOrbit(v)) { if (near(V3(X(start.orbit[0]), MID, X(start.orbit[1])), 0.16)) return target() ? null : { id: 'start' }; if (S.hitOf(r, over[0].visible && lit() > 0.5 ? [lowDisc, upDisc] : [lowDisc])) return { id: 'poles' }; }
        if (isEarth(v) && near(V3(v.place * RE, GLOBE.y, 0), 0.16)) return { id: 'place' };
        return null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const v = vals(); grab = { id: grip.id, moved: false, from: r.origin.clone().addScaledVector(r.direction, 4) };
        if (grip.id === 'magnet') { const y = S.along(r, V3(), UP); if (y === null) return false; grab.off = y - (WIRE - X(v.dist)); }
        if (grip.id === 'start') { const p = onLevel(r); if (!p) return false; grab.off = [p[0] - start.orbit[0], p[1] - start.orbit[1]]; }
        return true;
      },
      move(r) {
        if (!grab.moved && r.origin.clone().addScaledVector(r.direction, 4).distanceTo(grab.from) < 0.025) return;
        grab.moved = true; moved = true; const v = vals();
        if (grab.id === 'magnet') { const y = S.along(r, V3(), UP); if (y === null || locked('dist', V3(0, WIRE, 0))) return; const to = clamp(Math.round((WIRE - (y - grab.off)) * 100) / 10, 0.5, 4); if (Math.abs(to - v.dist) > 0.01) ctx.set('dist', to); }
        if (grab.id === 'start') { const p = onLevel(r); if (!p) return; if (go.on) wipe(); let x = p[0] - grab.off[0], z = p[1] - grab.off[1]; const d = Math.hypot(x, z); if (d > 22) { x *= 22 / d; z *= 22 / d; } start.orbit = [Math.round(x), Math.round(z)]; }
        if (grab.id === 'tip' && isOrbit(v)) { const p = onLevel(r); if (!p) return; const x = p[0] - start.orbit[0], z = p[1] - start.orbit[1], d = Math.hypot(x, z); if (d > 0.5 && !target()) start.ang = Math.round(Math.atan2(-z, x) / RAD / 5) * 5 * RAD; aimSpeed('speed', d); }
        if (grab.id === 'tip' && isCoil(v)) { const p = onUpright(r); if (!p) return; const x = p[0] * 10 + (v.bottle ? 0 : COIL.L / 2), y = (p[1] - AXIS) * 10, d = Math.hypot(x, y); const a = clamp(Math.round(Math.atan2(y, x) / RAD), 0, 90); if (d > 0.5 && a !== v.theta && !locked('theta', V3(v.bottle ? 0 : -4, AXIS + 0.6, 0))) ctx.set('theta', a); aimSpeed('speedS', d, V_COIL); }
        if (grab.id === 'tip' && isEarth(v)) { const p = onUpright(r); if (!p || locked('pitch', V3(v.place * RE, GLOBE.y + 0.6, 0))) return; const a = clamp(Math.round(Math.atan2(p[0] - v.place * RE, p[1] - GLOBE.y) / RAD / 5) * 5, 20, 90); if (a !== v.pitch || go.along) { go.along = false; ctx.set('pitch', a); } }
        if (grab.id === 'place') { const p = onUpright(r); if (!p || locked('place', V3(v.place * RE, GLOBE.y + 0.4, 0))) return; const to = clamp(Math.round(p[0] / RE * 2) / 2, 2, 5); if (to !== v.place) ctx.set('place', to); }
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held || held.moved) return; const v = vals();
        if (held.id === 'magnet' && !locked('pole', V3(0, WIRE, 0))) ctx.set('pole', v.pole === 'N' ? 'S' : 'N');
        if (held.id === 'switch') press();
        if (held.id === 'supply' && !locked('ampsDir', V3(1.3, 0.5, -0.4))) ctx.set('ampsDir', v.ampsDir === 'front' ? 'back' : 'front');
        if (held.id === 'volt' && !locked('volt', V3(3.3, 1.2, -1.5))) ctx.set('volt', v.volt >= 50 ? 10 : v.volt + 10);
        if (held.id === 'poles' && !locked('fieldDir', V3(0, MID, 0))) ctx.set('fieldDir', v.fieldDir === 'down' ? 'up' : 'down');
      },
    });
    function aimSpeed(id, cm, per = V_CM) { const to = clamp(Math.round(cm * per * 2) / 2, 0, 20); if (to === vals()[id]) return; if (ctx.locked.has(id)) flow.say('잠금', handle.position.clone()); else ctx.set(id, to); }

    let tallWas = tall(), framed = false, last = performance.now(), cardWas = '';
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    return {
      state: () => ({ sw: { ...sw }, start: { ...start }, on: go.on, t: go.t, end: go.end, lat: go.lat, n: go.pts.length, o: go.o, wind: [wind.list.length, wind.hits.length, wind.gone], run: go.run && { end: go.run.end, n: go.run.pts.length, passes: go.run.cross.length } }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!framed) { framed = true; frame(); }
        flow.tick(dt); if (cameraMoved()) moved = true;
        // (a panel opened, moved or shut on a wide screen: the names are laid out again, clear of it — as Q-03)
        const card = view.renderer.domElement.parentElement.querySelector('.panel-host .panel'), b = card && card.getBoundingClientRect(), cardNow = b && b.height > 1 ? `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}` : '';
        if (cardNow !== cardWas) { cardWas = cardNow; moved = true; }
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
