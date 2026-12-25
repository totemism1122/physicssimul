// Q-05 Electromagnetic induction (3D), in four scenes. One unit of the scene is 10 cm; the physics is in SI units.
//
// Something turned by hand: a small disc magnet on a turntable beside a fixed coil, or a square coil in an even field (a
// generator). Both are turned about an upright axis by the knob on the disc; the flux is a function of the angle alone, so the
// EMF is −N (dΦ/dθ) ω, exactly, whatever the screen's rate. The magnet's flux is worked out by reciprocity: what the coil's
// field (a ring's, by elliptic integrals) would be over the magnet's volume; it is kept as cos θ, cos 3θ, cos 5θ.
// A transformer: ideal on an alternating supply (from the formulas); on a battery, the core's own magnetizing current through
// the supply's resistance (its exact exponential). An inductor: the same exponential, L/R.
// A magnetic brake: a plate swung between two disc magnets. The eddy currents are solved for on the plate's own shape
// (∇·(ρ/d ∇ψ) = v ∂B/∂x, ψ = 0 on the rim), at 31 places; the force on the plate is −K(place) v.
import { createStage, GOLD, TAU, axes, comma, dot, fix, line, minus, niceUp, readLine, tidy } from '../frame/stage.js';
import { createFlow, it } from '../frame/flow.js';

const isSpin = (v) => v.scene === 'spin', isTrans = (v) => v.scene === 'trans' && v.device !== 'apart', isApart = (v) => v.scene === 'trans' && v.device === 'apart', isCoilL = (v) => v.scene === 'induct', isBrake = (v) => v.scene === 'brake';
const isMag = (v) => isSpin(v) && v.body === 'mag', isGen = (v) => isSpin(v) && v.body === 'gen', isDC = (v) => isTrans(v) && v.supply === 'dc';
const isAC = (v) => isTrans(v) && v.supply === 'ac';
const answers = { zeroQ: '', fastQ: '', powQ: '', dcQ: '', sameQ: '', moreQ: '', plateQ: '', turnQ: '', loadQ: '', shapeQ: '', openQ: '', magQ: '' };   // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });
const INK = { b: '#2563c9', ind: '#c2307f', i: '#d1342b', emf: '#7b3fc4', line: '#24345c', eddy: '#d1342b', v: '#2f8f4e', f: '#7b3fc4' };

// ====================================================================================================================
// the physics (SI)
// ====================================================================================================================
const MU0 = 4e-7 * Math.PI, BR = 1.2;   // BR: the magnets' remanence (T)
function KE(m) {   // the complete elliptic integrals K(m), E(m), by the arithmetic-geometric mean
  let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = c * c / 2, p = 0.5;
  for (let n = 0; n < 30 && Math.abs(c) > 1e-15; n++) { const next = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = next; p *= 2; s += p * c * c; }
  const K = Math.PI / (2 * a); return [K, K * (1 - s)];
}
// the field of a ring of radius a, for 1 A, at (x along its axis, r from it): [along, away from the axis]
export function ringField(a, x, r) {
  const S = (a + r) ** 2 + x * x, D = (a - r) ** 2 + x * x, [K, E] = KE(Math.min(4 * a * r / S, 1 - 1e-15)), c = MU0 / (2 * Math.PI * Math.sqrt(S));
  return [c * (K + (a * a - r * r - x * x) / D * E), r > 1e-9 ? c * x / r * (-K + (a * a + r * r + x * x) / D * E) : 0];
}

// ---------- the magnet that turns: 1.5 cm across, 1 cm thick; the coil's radius 2.5 cm ----------
export const MAG = { r: 0.0075, h: 0.01 }, COIL_R = 0.025;
// the flux through one turn (Wb), the magnet's middle D (m) from the coil on its axis, its N side turned by th from pointing at the coil
export function magnetFluxAt(D, th) {
  const c = Math.cos(th), s = Math.sin(th); let sum = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let k = 0; k < 16; k++) {
    const u = ((i + 0.5) / 8 - 0.5) * MAG.h, q = MAG.r * Math.sqrt((j + 0.5) / 8), al = (k + 0.5) / 16 * TAU, y = q * Math.cos(al), w = q * Math.sin(al);
    const x = D + u * c - w * s, z = u * s + w * c, r = Math.hypot(y, z), [bx, br] = ringField(COIL_R, x, r);
    sum += bx * c + (r ? br * z / r : 0) * s;
  }
  return BR / MU0 * Math.PI * MAG.r ** 2 * MAG.h * sum / 1024;
}
// the same as a sum of cos θ, cos 3θ, cos 5θ: [a1, a3, a5]
export function magnetHarmonics(D) {
  const n = 12, f = Array.from({ length: n }, (_, k) => magnetFluxAt(D, (k + 0.5) / n * Math.PI));
  return [1, 3, 5].map((m) => 2 / n * f.reduce((t, x, k) => t + x * Math.cos(m * (k + 0.5) / n * Math.PI), 0));
}
export const GEN_A = 0.06 * 0.06, GEN_R = 0.02;   // the generator's coil: 6 cm × 6 cm; the resistance of one turn (Ω): 24 cm of copper wire 0.5 mm across
export const fluxOf = (h, th) => h[0] * Math.cos(th) + h[1] * Math.cos(3 * th) + h[2] * Math.cos(5 * th);
export const slopeOf = (h, th) => -h[0] * Math.sin(th) - 3 * h[1] * Math.sin(3 * th) - 5 * h[2] * Math.sin(5 * th);   // dΦ/dθ

// ---------- turning: s = { ang, w } moved on by dt; goal: the rate aimed at (rad/s), or hand: the angle the hand holds ----------
export const REV_MOST = 2, RAMP = REV_MOST * TAU / 0.3;   // (from rest to the fastest in 0.3 s)
export function turnOn(s, dt, goal, hand = null) {
  for (let left = dt; left > 1e-12;) {
    const h = Math.min(left, 1 / 480), w0 = s.w; left -= h;
    if (hand !== null) { s.w += (400 * (hand - s.ang) - 40 * s.w) * h; s.w = Math.max(-REV_MOST * TAU, Math.min(REV_MOST * TAU, s.w)); }
    else s.w += Math.max(-RAMP * h, Math.min(RAMP * h, goal - s.w));
    s.ang += (w0 + s.w) / 2 * h;
  }
}

// ---------- the transformer: core 4 cm² across, 40 cm round ----------
export const AC = { V: 6, w: TAU * 60, slow: 180 }, DC = { E: 1.5, r: 10, slow: 20, mu: 5000 };
const CORE = { A: 4e-4, l: 0.4 };
// The voltages are the EMFs of the textbook's formula, V = −N ΔΦ/Δt, for both coils. a1, a2: the currents as they run in the
// windings, + for the way that magnetizes toward +Φ (in the primary) and against it (in the secondary).
export function acAt(t, n1, n2, R) {   // t: seconds of the supply
  const V1 = AC.V * Math.sin(AC.w * t), V2 = V1 * n2 / n1, I2 = V2 / R, I1 = I2 * n2 / n1;
  return { V1, V2, I1, I2, a1: -I1, a2: -I2, flux: AC.V / (n1 * AC.w) * Math.cos(AC.w * t) };
}
export const dcTau = (n1, n2, R) => { const L = MU0 * DC.mu * n1 * n1 * CORE.A / CORE.l, Rp = R * (n1 / n2) ** 2; return L * (DC.r + Rp) / (DC.r * Rp); };
export function dcAt(im, on, n1, n2, R) {   // im: the magnetizing current; on: the battery in the circuit (off: taken out, the circuit still closed)
  const Rp = R * (n1 / n2) ** 2, V2 = -((on ? DC.E : 0) - DC.r * im) * Rp / (DC.r + Rp) * n2 / n1, I2 = V2 / R, I1 = im - I2 * n2 / n1;
  return { V2, I2, I1, a1: I1, a2: -I2, flux: MU0 * DC.mu * n1 * CORE.A / CORE.l * im };
}
// ---------- two coils without a core, on one axis: 200 turns each, 3 cm in radius, 3 cm long; a current that goes up and down evenly in the first ----------
export const PAIR = { N: 200, a: 0.03, l: 0.03, I: 1, slow: 3000 };
const ringsM = (x) => { const m = 4 * PAIR.a ** 2 / (4 * PAIR.a ** 2 + x * x), k = Math.sqrt(m), [K, E] = KE(m); return MU0 * PAIR.a * ((2 / k - k) * K - 2 / k * E); };   // (Neumann's formula, two equal rings)
// the mutual inductance (H), their middles d apart (m), to 0.1 μH, as it is written on the screen
export function mutual(d) {
  const n = 40; let sum = 0; for (let k = 1 - n; k < n; k++) sum += (n - Math.abs(k)) * ringsM(d + k * PAIR.l / n);
  return Math.round(sum / n ** 2 * PAIR.N ** 2 * 1e7) / 1e7;
}
export function pairAt(t, f, M) {   // t: seconds; f: Hz. The first coil's current, how fast it changes, the second's EMF
  const p = ((t * f + 1e-9) % 1), up = p < 0.25 || p >= 0.75, rate = (up ? 4 : -4) * PAIR.I * f;
  return { I: PAIR.I * (p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4), rate, V: -M * rate };
}
// ---------- the inductor: 20 cm long, 20 cm² across, no core ----------
export const IND = { V: 6, R: 20, l: 0.2, A: 2e-3, slow: 2000, run: 4.5e-3 };   // run: how long it is watched after the switch (over 7 time constants, whatever the turns)
export const selfL = (n) => MU0 * n * n * IND.A / IND.l;

// ---------- the brake: a plate 8 cm × 5 cm, 2 mm of aluminium, on an arm of 25 cm between two disc magnets ----------
export const PLATE = { W: 0.08, H: 0.05, d: 0.002, m: 0.06, L: 0.25, sigma: 3.5e7, pitch: 0.008, slot: 0.004, bar: 0.005 };
const GRID = { nx: 80, ny: 50, h: 0.001, dx: 0.004, places: 31 };
const GAP = 0.012, DISC = { r: 0.0125, t: 0.005 };
const discs = (r) => { let b = 0; for (let k = 0; k < 10; k++) b += 2 * ringField(DISC.r, GAP / 2 + (k + 0.5) * DISC.t / 10, r)[0]; return b * BR / MU0 * DISC.t / 10; };   // midway between the two
export const B_MID = discs(0);
const isMetal = (kind, x, y) => {   // x from the plate's middle, y from its lower edge
  if (kind === 'plate' || y > PLATE.H - PLATE.bar || (kind === 'closed' && y < PLATE.bar)) return true;
  const p = PLATE.pitch, u = x - Math.round(x / p) * p; return !(Math.abs(u) < PLATE.slot / 2 && Math.abs(x) < PLATE.W / 2 - 0.004);
};
// The eddy currents for the full magnets and 1 m/s to the right, the magnets' middle at x = −k·4 mm on the plate, for k = 0…30.
// step() works out one place; ready once all are done. K: the force for 1 m/s (N·s/m); psi: the current's stream function (A).
export function createEddy(kind) {
  const { nx, ny, h } = GRID, W1 = nx + 1, N = W1 * (ny + 1), rs = 1 / (PLATE.sigma * PLATE.d);
  const cell = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) cell[i + j * nx] = isMetal(kind, (i + 0.5) * h - PLATE.W / 2, (j + 0.5) * h) ? rs : rs * 1e5;
  const cx = new Float64Array(N), cy = new Float64Array(N), dg = new Float64Array(N);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = i + j * W1; if (i < nx && j > 0 && j < ny) cx[k] = (cell[i + (j - 1) * nx] + cell[i + j * nx]) / 2; if (j < ny && i > 0 && i < nx) cy[k] = (cell[i - 1 + j * nx] + cell[i + j * nx]) / 2; }
  for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const k = i + j * W1; dg[k] = cx[k] + cx[k - 1] + cy[k] + cy[k - W1]; }
  const field = Float64Array.from({ length: 600 }, (_, k) => discs(k * 2.5e-4)), B = (r) => { const q = r / 2.5e-4, i = Math.floor(q); return i > 598 ? 0 : field[i] + (field[i + 1] - field[i]) * (q - i); };
  const one = { kind, K: [], psi: [], get ready() { return one.K.length === GRID.places; }, step };
  function step() {
    if (one.ready) return;
    const xc = -one.K.length * GRID.dx, b = new Float64Array(N), x = new Float64Array(N), R = new Float64Array(N), z = new Float64Array(N), q = new Float64Array(N), p = new Float64Array(N);
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const X = i * h - PLATE.W / 2 - xc, Y = j * h - PLATE.H / 2, k = i + j * W1; b[k] = -(B(Math.hypot(X + h / 2, Y)) - B(Math.hypot(X - h / 2, Y))) * h; }
    let rz = 0; for (let k = 0; k < N; k++) if (dg[k]) { R[k] = b[k]; p[k] = z[k] = R[k] / dg[k]; rz += R[k] * z[k]; }
    const end = 1e-10 * rz;
    for (let n = 0; n < 3000 && rz > end; n++) {   // (conjugate gradients)
      let pq = 0; for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const k = i + j * W1; q[k] = dg[k] * p[k] - cx[k] * p[k + 1] - cx[k - 1] * p[k - 1] - cy[k] * p[k + W1] - cy[k - W1] * p[k - W1]; pq += p[k] * q[k]; }
      const al = rz / pq; let next = 0; for (let k = 0; k < N; k++) if (dg[k]) { x[k] += al * p[k]; R[k] -= al * q[k]; z[k] = R[k] / dg[k]; next += R[k] * z[k]; }
      const be = next / rz; rz = next; for (let k = 0; k < N; k++) p[k] = z[k] + be * p[k];
    }
    let P = 0; for (let k = 0; k < N; k++) P += x[k] * b[k];
    one.K.push(P); one.psi.push(Float32Array.from(x));
  }
  return one;
}
// The swing: s = { th, w, heat, rub, still }, moved on by dt; returns the time left over if it came to rest. eddy: null for a
// plate that does not conduct; k: the root of how much stronger the braking is than worked out (1: the full magnets, 2 mm of aluminium). Friction at the axle: a part ∝ ω and an even part. (1.02: a
// strongly braked plate creeps toward the angle where its weight just balances the even part, and never quite gets there.)
const RUB = { c: 6e-5, dry: 6e-4 }, G = 9.8;
export const dragAt = (eddy, x) => { if (!eddy) return 0; const q = Math.abs(x) / GRID.dx, i = Math.floor(q), K = eddy.K; return i >= K.length - 1 ? 0 : K[i] + (K[i + 1] - K[i]) * (q - i); };
export const swingE = (s) => PLATE.m * G * PLATE.L * (1 - Math.cos(s.th)) + PLATE.m * PLATE.L ** 2 * s.w * s.w / 2;
export function swingOn(s, dt, eddy, k) {
  const { m, L } = PLATE, I = m * L * L;
  for (let left = dt; left > 1e-12 && !s.still;) {
    const h = Math.min(left, 1e-4), g = -m * G * L * Math.sin(s.th), kk = dragAt(eddy, L * s.th) * L * L * k * k, w0 = s.w; left -= h;
    if (Math.abs(w0) < 1e-3 && Math.abs(g) <= RUB.dry * 1.02) { s.w = 0; s.still = true; return left; }
    s.w += (g - (kk + RUB.c) * w0 - RUB.dry * Math.sign(w0 || g)) / I * h; s.th += s.w * h;
    const mid = (w0 + s.w) / 2; s.heat += kk * mid * mid * h; s.rub += (RUB.c * mid * mid + RUB.dry * Math.abs(mid)) * h;
  }
  return 0;
}

// ====================================================================================================================
// the metals the plate may be of: the conductivity (S/m), and how thick (mm) it may be with the plate and its weights 60 g in all
const METALS = { al: { name: '알루미늄', sigma: PLATE.sigma, most: 2 }, cu: { name: '구리', sigma: 5.9e7, most: 1.5 } };
const STRONG = { weak: 0.25, half: 0.5, mid: 0.75, full: 1 };
const RPS = (v) => (v.way === 'cw' ? -1 : 1) * v.speed * TAU;
const sub = (a, b) => `${it(a)}<sub>${b}</sub>`;
export default {
  premise: (v, advanced) => (isMag(v) ? '코일의 도선은 모두 같은 자리에 감겨 있다고 보고, 유도 전류가 자기선속을 바꾸는 효과는 무시합니다<br>자기선속은 코일을 자석 반대쪽으로 지날 때가 (+)입니다. 유도 전류는 코일의 양 끝을 바로 이었을 때의 것을 나타냅니다. 두 화살표의 길이는 서로 다른 비율입니다'
    : isGen(v) ? `두 자석 사이의 자기장은 고르다고 보고, 유도 전류가 자기선속을 바꾸는 효과는 무시합니다${advanced ? '<br>코일의 저항은 지름 0.5 mm 구리선의 값입니다. 실제 발전기는 축의 마찰과 브러시에서도 에너지를 잃지만 여기서는 뺐습니다<br>미는 힘은 일정한 빠르기로 돌릴 때의 값입니다. 손잡이는 축에서 3.6 cm 떨어져 있습니다' : '<br>유도 전류는 코일의 양 끝을 바로 이었을 때의 것을 나타냅니다'}<br>두 자기장 화살표의 길이는 서로 다른 비율입니다`
      : isApart(v) ? '두 코일은 200회씩 감았고, 반지름과 길이가 3 cm입니다. 2차 코일에는 전압계만 이어 전류가 흐르지 않습니다<br>1차 전류는 최댓값 1 A로 고르게 늘고 줄게 했습니다. 실제보다 3,000배 느리게 보여 줍니다'
      : isTrans(v) ? (v.supply === 'ac' ? '에너지 손실이 없는 이상적인 변압기로 보고, 철심을 자기화하는 데 드는 전류는 무시합니다<br>60 Hz의 교류를 180배 느리게 보여 줍니다. 전압과 전류는 최댓값입니다' : '철심에서 새어 나가는 자기선속은 없고, 전지 쪽 회로의 저항은 10 Ω, 철심의 비투자율은 5,000이라고 봅니다<br>실제보다 20배 느리게 보여 줍니다')
        : isCoilL(v) ? '아주 긴 솔레노이드로 보고 인덕턴스를 구했습니다. 회로 전체의 저항은 코일의 저항까지 더한 값입니다' + (v.gapR ? '<br>스위치를 옮기는 데 걸리는 시간과 불꽃은 없다고 봅니다' : '') + '<br>실제보다 2,000배 느리게 보여 줍니다'
          : advanced ? '추를 덧대어 모두 60 g으로 맞춘 판이(구리판은 1.5 mm까지) 자석 사이를 곧게 지난다고 봅니다. 축의 마찰과 공기의 저항은 작게 정한 값입니다' : '판은 모두 60 g이고, 자석 사이를 곧게 지난다고 봅니다. 축의 마찰과 공기의 저항은 작게 정한 값입니다<br>맴돌이 전류는 판의 모양대로 계산했습니다'),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1.1, 0], r: 5, theta: 0.3, phi: 1.1, rMax: 16 },
  stepTime: 0.05,
  clock: (t, v) => (isTrans(v) ? `${fix(t * 1000 / (v.supply === 'ac' ? AC.slow : DC.slow), 1)} ms` : isApart(v) ? `${fix(t * 1000 / PAIR.slow, 2)} ms` : isCoilL(v) ? `${fix(t * 1000 / IND.slow, 2)} ms` : `${t.toFixed(1)} s`),
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'spin', options: [{ id: 'spin', label: '돌리는 자석, 돌리는 코일' }, { id: 'trans', label: '변압기' }, { id: 'induct', label: '인덕터' }, { id: 'brake', label: '자기 브레이크 진자' }] },
      { id: 'body', label: '돌리는 것', kind: 'choice', value: 'mag', options: [{ id: 'mag', label: '자석' }, { id: 'gen', label: '코일 (발전기)' }], when: isSpin },
      { id: 'speed', label: '1초에 도는 횟수', kind: 'slider', min: 0.5, max: 2, step: 0.5, value: 1, digits: 1, unit: ' 바퀴', when: isSpin },
      { id: 'way', label: '도는 방향 (위에서 볼 때)', kind: 'choice', value: 'ccw', options: [{ id: 'ccw', label: '시계 반대 방향' }, { id: 'cw', label: '시계 방향' }], when: isSpin },
      { id: 'dist', label: '자석에서 코일까지의 거리', kind: 'slider', min: 3, max: 10, step: 0.5, value: 4, digits: 1, unit: ' cm', when: isMag },
      { id: 'turnsM', label: '코일의 감은 수', kind: 'slider', min: 20, max: 100, step: 20, value: 20, unit: '회', when: isMag },
      { id: 'field', label: '자기장', kind: 'slider', min: 0.1, max: 0.3, step: 0.05, value: 0.2, digits: 2, unit: ' T', when: isGen },
      { id: 'turnsG', label: '코일의 감은 수', kind: 'slider', min: 20, max: 100, step: 10, value: 50, unit: '회', when: isGen },
      { id: 'circuit', label: '발전기에 저항 잇기', kind: 'choice', value: 'closed', advanced: true, options: [{ id: 'closed', label: '이음' }, { id: 'open', label: '뗌 (전압계만)' }], when: isGen },
      { id: 'loadG', label: '이은 저항의 크기', kind: 'slider', min: 5, max: 20, step: 5, value: 10, unit: ' Ω', advanced: true, when: (v) => isGen(v) && v.circuit === 'closed' },
      { id: 'device', label: '장치', kind: 'choice', value: 'core', advanced: true, options: [{ id: 'core', label: '변압기 (철심)' }, { id: 'apart', label: '철심 없는 두 코일' }], when: (v) => v.scene === 'trans' },
      { id: 'gapM', label: '두 코일 사이의 거리 (가운데끼리)', kind: 'slider', min: 4, max: 15, step: 0.5, value: 4, digits: 1, unit: ' cm', advanced: true, when: isApart },
      { id: 'freqM', label: '1차 전류의 진동수', kind: 'slider', min: 0.5, max: 2, step: 0.5, value: 1, digits: 1, unit: ' kHz', advanced: true, when: isApart },
      { id: 'supply', label: '1차 코일의 전원', kind: 'choice', value: 'ac', options: [{ id: 'ac', label: '교류 (최댓값 6 V)' }, { id: 'dc', label: '전지 (1.5 V)' }], when: isTrans },
      { id: 'n1', label: '1차 코일의 감은 수', kind: 'slider', min: 100, max: 400, step: 50, value: 200, unit: '회', when: isTrans },
      { id: 'n2', label: '2차 코일의 감은 수', kind: 'slider', min: 100, max: 400, step: 50, value: 400, unit: '회', when: isTrans },
      { id: 'load', label: '2차 코일에 이은 저항', kind: 'slider', min: 20, max: 100, step: 10, value: 50, unit: ' Ω', when: isTrans },
      { id: 'turnsL', label: '인덕터의 감은 수', kind: 'slider', min: 400, max: 1000, step: 200, value: 800, unit: '회', when: isCoilL },
      { id: 'resL', label: '회로 전체의 저항', kind: 'slider', min: 20, max: 60, step: 10, value: 20, unit: ' Ω', advanced: true, when: isCoilL },
      { id: 'gapR', label: '전원을 뗄 때 더해지는 저항', kind: 'slider', min: 0, max: 100, step: 20, value: 0, unit: ' Ω', advanced: true, when: isCoilL },
      { id: 'plate', label: '판의 종류', kind: 'choice', value: 'plate', options: [{ id: 'none', label: '비금속판' }, { id: 'plate', label: '금속판' }, { id: 'closed', label: '닫힌 빗살 금속판' }, { id: 'open', label: '열린 빗살 금속판' }], when: isBrake },
      { id: 'metal', label: '금속판의 재질', kind: 'choice', value: 'al', advanced: true, options: Object.entries(METALS).map(([id, o]) => ({ id, label: o.name })), when: (v) => isBrake(v) && v.plate !== 'none' },
      { id: 'thick', label: '금속판의 두께', kind: 'slider', min: 0.5, max: (v) => METALS[v.metal].most, step: 0.5, value: 2, digits: 1, unit: ' mm', advanced: true, when: (v) => isBrake(v) && v.plate !== 'none' },
      { id: 'start', label: '놓는 각', kind: 'slider', min: 20, max: 40, step: 1, value: 30, unit: '°', when: isBrake },
      { id: 'magnets', label: '자석의 세기', kind: 'choice', value: 'half', options: [{ id: 'weak', label: `약한 자석 (가운데 ${fix(B_MID / 4, 3)} T)`, advanced: true }, { id: 'half', label: `보통 (가운데 ${fix(B_MID / 2, 3)} T)` }, { id: 'mid', label: `조금 센 자석 (가운데 ${fix(B_MID * 0.75, 3)} T)`, advanced: true }, { id: 'full', label: `센 자석 (가운데 ${fix(B_MID, 3)} T)` }], when: isBrake },
    ],
    graph: [
      { id: 'spinG', label: '자기선속·유도 기전력–시간', kind: 'graph', picture: 'spinG', tall: true, when: isSpin },
      { id: 'handG', label: '손의 일률·전력–시간', kind: 'graph', picture: 'handG', tall: true, advanced: true, when: isGen },
      { id: 'pairG', label: '1차 전류·2차 전압–시간', kind: 'graph', picture: 'pairG', tall: true, advanced: true, when: isApart },
      { id: 'mutG', label: '상호 인덕턴스–거리', kind: 'graph', picture: 'mutG', advanced: true, when: isApart },
      { id: 'transG', label: '자기선속·전압–시간', kind: 'graph', picture: 'transG', tall: true, when: isTrans },
      { id: 'indG', label: '전류·유도 기전력–시간', kind: 'graph', picture: 'indG', tall: true, when: isCoilL },
      { id: 'swingG', label: '진자의 각–시간', kind: 'graph', picture: 'swingG', tall: true, when: isBrake },
      { id: 'passG', label: '자기력–빠르기', kind: 'graph', picture: 'passG', tall: true, advanced: true, when: isBrake },
      { id: 'heatG', label: '에너지 막대', kind: 'graph', picture: 'heatG', when: isBrake },
      { id: 'powerG', label: '1차와 2차의 전력', kind: 'graph', picture: 'powerG', when: isAC },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }, { id: 'step', label: '한 단계씩', kind: 'action' }],
    layers: [
      { id: 'lines', label: '자기력선', kind: 'toggle', value: true, when: isSpin },
      { id: 'arrows', label: '자기장과 유도 전류의 자기장', kind: 'toggle', value: true, when: isSpin },
      { id: 'tangent', label: (v) => (isCoilL(v) || isApart(v) ? '기울기 보기 (전류 그래프)' : '기울기 보기 (자기선속 그래프)'), kind: 'toggle', value: true, when: (v) => !isBrake(v) },
      { id: 'forceG', label: '미는 힘과 코일이 받는 자기력', kind: 'toggle', value: true, advanced: true, when: isGen },
      { id: 'linesM', label: '1차 코일의 자기력선', kind: 'toggle', value: true, advanced: true, when: isApart },
      { id: 'core', label: '철심 속 자기선속', kind: 'toggle', value: true, when: isTrans },
      { id: 'flow', label: '전류의 방향', kind: 'toggle', value: true, when: (v) => !isBrake(v) },
      { id: 'linesL', label: '자기력선', kind: 'toggle', value: true, when: isCoilL },
      { id: 'noL', label: '인덕터가 없을 때 (전류 그래프)', kind: 'toggle', value: false, when: isCoilL },
      { id: 'tauOn', label: '시간 상수 (전류 그래프)', kind: 'toggle', value: true, advanced: true, when: isCoilL },
      { id: 'emf', label: '유도 기전력의 방향', kind: 'toggle', value: true, when: isCoilL },
      { id: 'eddy', label: '맴돌이 전류', kind: 'toggle', value: true, when: isBrake },
      { id: 'force', label: '판이 받는 자기력과 속도', kind: 'toggle', value: true, when: isBrake },
      { id: 'eddyStep', label: '맴돌이 전류 선의 간격', kind: 'choice', value: 'a4', options: [1, 2, 4, 8].map((x) => ({ id: `a${x}`, label: `선 하나에 ${x} A` })), when: (v) => isBrake(v) && v.eddy },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      asked('zeroQ', '예측: 자기선속이 가장 클 때 기전력은', isSpin, [['most', '가장 크다'], ['mid', '가장 큰 값의 절반쯤이다'], ['zero', '0이다']]),
      asked('fastQ', '예측: 2배 빠르게 돌리면 최댓값은', isSpin, [['both', '자기선속과 기전력 모두 2배'], ['emf', '기전력만 2배'], ['none', '모두 그대로']]),
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isSpin },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isSpin,
        text: '손잡이가 일정한 빠르기로 한 바퀴 돈 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 자기선속은 코일을 한 번 감은 면을 지나는 값입니다.',
        columns: [{ label: '돌린 것' }, { label: '거리·자기장' }, { label: '감은 수', unit: '회' }, { label: '1초에', unit: '바퀴' }, { label: '최대 자기선속', result: true }, { label: '최대 기전력', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isSpin,
        text: `① 자석을 천천히 돌릴 때와 빠르게 돌릴 때 전압계의 값은 어떻게 다른가요? 자석을 멈추면 어떻게 되나요?<br>② "자기선속·유도 기전력–시간" 그래프를 켜고 멈추어 가며 보세요. 자기선속이 가장 클 때와 0일 때, 접선의 기울기와 유도 기전력은 각각 어떤가요?<br>③ 자기선속이 늘어날 때와 줄어들 때, 유도 전류가 만드는 자기장은 원래 자기장과 같은 방향인가요, 반대 방향인가요? 무엇을 방해하나요?<br>④ 감은 수를 2배로 하면 코일 한 번을 지나는 자기선속과 유도 기전력은 각각 몇 배가 되나요?<br>⑤ 유도 기전력을 크게 하는 방법을 모두 찾아 기록해 보세요.<br>⑥ 돌리는 것을 "코일"로 바꾸어 보세요. 자기장은 변하지 않는데 유도 기전력이 생기는 까닭은 무엇일까요? ${it('Φ')} = ${it('BA')} cos ${it('θ')}에서 무엇이 변하나요?<br>⑦ 일정한 빠르기로 돌린 코일의 유도 기전력은 시간에 따라 크기와 방향이 어떻게 변하나요? 발전기에서 나오는 전기와 견주어 보세요.` },
      { ...asked('loadQ', '예측: 저항을 떼고 돌리면 미는 힘은', isGen, [['more', '더 많이 든다'], ['same', '그대로이다'], ['none', '거의 들지 않는다']]), advanced: true },
      { id: 'rec5', label: '지금 값 기록 (저항)', kind: 'action', advanced: true, when: isGen },
      { id: 'log5', label: '저항 기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isGen,
        text: '손잡이가 일정한 빠르기로 한 바퀴 돈 뒤 "지금 값 기록 (저항)"을 누르면 한 줄씩 적습니다. 돌림힘과 일률, 전력은 최댓값이고, 손의 일률은 저항의 전력과 코일의 열을 더한 값입니다.',
        columns: [{ label: '감은 수·자기장' }, { label: '1초에', unit: '바퀴' }, { label: '저항', unit: 'Ω' }, { label: '돌림힘', unit: 'mN·m', result: true }, { label: '손의 일률', unit: 'mW', result: true }, { label: '저항 전력', unit: 'mW', result: true }, { label: '코일 열', unit: 'mW', result: true }] },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isGen,
        text: `① ${it('Φ')} = ${it('BA')} cos ${it('ωt')}일 때 유도 기전력이 ${it('V')} = ${it('NBAω')} sin ${it('ωt')}가 됨을 확인해 보세요. 빠르기를 2배로 하면 최댓값이 2배가 되는 까닭을 식에서 찾아보세요.<br>② 저항을 잇고 고정 시점의 "상단"에서 보세요. 코일이 받는 자기력은 코일이 도는 방향과 어떤 방향인가요? 저항을 떼면 자기력이 사라지는 까닭은 무엇일까요?<br>③ 저항을 작게 하면 전류와 미는 힘은 각각 어떻게 되나요? 전기를 더 많이 쓸 때 발전기를 돌리기가 힘들어지는 까닭을 설명해 보세요.<br>④ "손의 일률·전력–시간" 그래프를 보세요. 손이 한 일은 모두 저항에서 쓰이나요? 나머지는 어디에서 어떤 에너지로 바뀌었나요?<br>⑤ 전류는 코일과 저항에서 같은가요? 저항을 이으면 전압계의 값이 유도 기전력보다 작아지는 까닭은 무엇일까요?<br>⑥ 빠르기를 2배로 하면 최대 돌림힘과 손의 최대 일률은 각각 몇 배가 되나요? 기록해서 확인해 보세요.<br>⑦ 실제 발전기에는 축의 마찰이 있고, 철심에는 맴돌이 전류가 생깁니다. 이때 손이 한 일 가운데 저항에서 쓰이는 몫은 어떻게 달라질까요?` },
      asked('powQ', '예측: 전압을 2배로 높이면 2차 전력은', isTrans, [['twice', '1차 전력의 2배'], ['same', '1차 전력과 같다'], ['half', '1차 전력의 절반']]),
      asked('dcQ', '예측: 전지를 계속 이어 두면 2차 전압은', isTrans, [['steady', '계속 일정하게 생긴다'], ['brief', '이은 직후에만 생긴다'], ['none', '전혀 생기지 않는다']]),
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isAC },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isTrans,
        text: '교류 전원에서 한 주기가 지난 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 모두 "1차 / 2차"의 차례이고, 전압·전류·전력은 최댓값입니다.',
        columns: [{ label: '감은 수', unit: '회' }, { label: '저항', unit: 'Ω' }, { label: '전압', unit: 'V', result: true }, { label: '전류', unit: 'mA', result: true }, { label: '전력', unit: 'W', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isTrans,
        text: `① 1차 코일과 2차 코일은 도선으로 이어져 있지 않습니다. 2차 코일에 전압이 생기는 까닭을 철심 속 자기선속으로 설명해 보세요.<br>② 감은 수를 바꾸어 가며 기록해 보세요. 전압의 비는 감은 수의 비와 어떤 관계인가요? 전류의 비는 어떤가요?<br>③ 2차 전압이 1차 전압보다 높을 때, 1차와 2차의 전력은 어떤가요? 변압기가 에너지를 만들어 낸다고 할 수 있나요?<br>④ 저항은 그대로 두고 2차 코일을 더 감으면 저항에서 쓰는 전력이 커집니다. 늘어난 에너지는 어디에서 온 것일까요? 1차 전류를 살펴보세요.<br>⑤ 전원을 전지로 바꾸고 스위치를 이어 보세요. 1차 코일에 전류가 계속 흐르는데 2차 전압이 0이 되는 까닭은 무엇일까요?<br>⑥ 스위치를 이을 때와 뗄 때 2차 전압의 부호가 반대인 까닭은 무엇일까요? 자기선속 그래프의 기울기와 견주어 보세요.<br>⑦ 220 V의 전압을 낮추어 쓰는 전자 기기 속 변압기는 1차 코일과 2차 코일 가운데 어느 쪽을 더 많이 감아야 할까요?` },
      { ...asked('shapeQ', '예측: 1차 전류가 세모꼴로 변할 때 2차 전압의 그래프는', isApart, [['tri', '세모꼴'], ['square', '네모꼴'], ['flat', '변하지 않는 값']]), advanced: true },
      { id: 'rec6', label: '지금 값 기록', kind: 'action', advanced: true, when: isApart },
      { id: 'log6', label: '기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isApart,
        text: '"지금 값 기록"을 누르면 한 줄씩 적습니다. 전류의 변화율과 2차 전압은 크기입니다.',
        columns: [{ label: '거리', unit: 'cm' }, { label: '진동수', unit: 'kHz' }, { label: '전류의 변화율', unit: 'A/s' }, { label: '상호 인덕턴스', unit: 'μH', result: true }, { label: '2차 전압', unit: 'V', result: true }] },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isApart,
        text: `① 1차 전류가 고르게 늘어나는 동안 2차 전압은 어떤가요? 1차 전류가 줄어들기 시작하면 2차 전압은 어떻게 되나요?<br>② 1차 전류가 0이 되는 순간에도 2차 전압이 0이 아닌 까닭은 무엇일까요? 전류 그래프의 기울기를 살펴보세요.<br>③ 두 코일을 멀리 떨어뜨리면 2차 코일을 지나는 자기력선의 수와 2차 전압은 어떻게 되나요?<br>④ 거리를 그대로 두고 진동수를 2배로 하면 2차 전압은 몇 배가 되나요? 상호 인덕턴스도 변하나요?<br>⑤ 휴대 전화를 무선으로 충전할 때 충전기에 가까이 놓아야 하는 까닭은 무엇일까요? 충전기의 코일에 일정한 직류가 흘러도 충전이 될까요?<br>⑥ 변압기의 두 코일은 철심으로 이어져 있습니다. 철심이 하는 일은 무엇일까요?` },
      asked('sameQ', '예측: 충분히 지난 뒤, 인덕터가 있는 회로의 전류는', isCoilL, [['less', '없을 때보다 작다'], ['same', '없을 때와 같다'], ['more', '없을 때보다 크다']]),
      asked('moreQ', '예측: 인덕터를 더 많이 감으면 전류는', isCoilL, [['slow', '더 천천히 변한다'], ['none', '똑같이 변한다'], ['fast', '더 빨리 변한다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isCoilL },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isCoilL,
        text: '스위치를 누르고 전류가 더 변하지 않을 때 "지금 값 기록"을 누르면 한 줄씩 적습니다. "절반까지"는 전류가 변할 만큼의 절반이 변하는 데 걸린 시간입니다.',
        columns: [{ label: '전원' }, { label: '감은 수', unit: '회' }, { label: '인덕턴스', unit: 'mH' }, { label: '첫 기전력', unit: 'V', result: true }, { label: '절반까지', unit: 'ms', result: true }, { label: '나중 전류', unit: 'mA', result: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isCoilL,
        text: `① 스위치를 전원에 이으면 전류가 곧바로 나중 값이 되나요? 전류가 늘어나는 동안 유도 기전력은 전류와 같은 방향인가요, 반대 방향인가요?<br>② 전원을 떼면 전류가 곧바로 0이 되나요? 이때 유도 기전력의 방향은 어떤가요? 무엇을 방해하나요?<br>③ "전류·유도 기전력–시간" 그래프에서 접선의 기울기와 유도 기전력을 견주어 보세요. 기울기가 0이 되면 유도 기전력은 어떻게 되나요?<br>④ "인덕터는 전류를 막는다"와 "인덕터는 전류의 변화를 방해한다" 가운데 어느 말이 맞을까요? 충분히 지난 뒤의 전류로 설명해 보세요.<br>⑤ 감은 수를 400회에서 800회로 늘리면 인덕턴스는 몇 배가 되나요? 전류가 변하는 데 걸리는 시간은 몇 배가 되나요?<br>⑥ 전류가 변하는 동안 자기력선의 수를 살펴보세요. 다른 자석이 없는데도 인덕터에 유도 기전력이 생기는 까닭은 무엇일까요?<br>⑦ 전류가 흐르던 인덕터의 회로를 갑자기 끊으면 스위치에서 불꽃이 튀기도 합니다. 전류의 변화율과 유도 기전력으로 까닭을 설명해 보세요.` },
      { ...asked('openQ', '예측: 뗄 때 큰 저항이 더해지면 유도 기전력은', isCoilL, [['less', '전원의 6 V보다 작다'], ['same', '6 V와 같다'], ['more', '6 V보다 크다']]), advanced: true },
      { id: 'rec7', label: '지금 값 기록 (시간 상수)', kind: 'action', advanced: true, when: isCoilL },
      { id: 'log7', label: '시간 상수 기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isCoilL,
        text: '스위치를 누르고 전류가 더 변하지 않을 때 "지금 값 기록 (시간 상수)"을 누르면 한 줄씩 적습니다. 저항은 그때 전류가 지난 저항을 모두 더한 값입니다.',
        columns: [{ label: '전원' }, { label: '감은 수', unit: '회' }, { label: '저항', unit: 'Ω' }, { label: '인덕턴스', unit: 'mH' }, { label: '시간 상수', unit: 'ms', result: true }, { label: '첫 기전력', unit: 'V', result: true }] },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isCoilL,
        text: `① ${it('L')} = μ₀${it('N')}²${it('A')}/${it('l')}에서 감은 수를 2배로 하면 인덕턴스가 4배가 되는 까닭은 무엇일까요? 한 번 감은 면을 지나는 자기선속과, 그 자기선속이 지나는 코일의 수를 나누어 생각해 보세요.<br>② 시간 상수 ${it('L')}/${it('R')}만큼 지났을 때 전류는 나중 값의 몇 %인가요? 시간 상수의 2배, 3배가 지나면 어떻게 될까요?<br>③ 저항을 크게 하면 나중 전류와 시간 상수는 각각 어떻게 되나요?<br>④ 전원을 뗄 때 100 Ω이 더해지면 첫 유도 기전력은 몇 V인가요? 떼기 직전의 전류가 떼는 순간에도 거의 그대로 흐른다는 사실로 설명해 보세요.<br>⑤ "느리게"를 켜고 100 Ω이 더해질 때와 0 Ω일 때를 견주어 보세요. 기전력이 커지면 전류가 줄어드는 데 걸리는 시간은 어떻게 되나요? 두 양은 ${sub('ε', 'L')} = −${it('L')} Δ${it('I')}/Δ${it('t')}에서 어떤 관계인가요?<br>⑥ 전동기나 큰 코일이 이어진 회로의 스위치를 갑자기 열면 불꽃이 튀기도 합니다. 스위치 틈의 저항이 매우 크다는 사실로 까닭을 설명해 보세요.` },
      asked('plateQ', '예측: 가장 빨리 멈추는 판은', isBrake, [['none', '비금속판'], ['plate', '금속판'], ['closed', '닫힌 빗살 금속판'], ['open', '열린 빗살 금속판']]),
      asked('turnQ', '예측: 자석에 들어갈 때와 나올 때 맴돌이 전류는', isBrake, [['same', '같은 방향으로 돈다'], ['other', '반대 방향으로 돈다']]),
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isBrake },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isBrake,
        text: '판이 멈춘 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 열은 멈출 때까지 생긴 양입니다.',
        columns: [{ label: '판' }, { label: '놓은 각' }, { label: '자석', unit: 'T' }, { label: '멈출 때까지', unit: 's', result: true }, { label: '맴돌이 열', unit: 'mJ', result: true }, { label: '마찰 열', unit: 'mJ', result: true }] },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isBrake,
        text: `① 네 판을 같은 각에서 놓아 보세요. 멈추는 데 걸리는 시간이 짧은 것부터 늘어놓으면 어떤 차례인가요? 비금속판도 끝내 멈추는 까닭은 무엇일까요?<br>② "느리게"를 켜고 금속판이 자석 사이로 들어갈 때와 나올 때를 견주어 보세요. 맴돌이 전류가 도는 방향은 어떤가요? 판이 받는 자기력은 속도와 어떤 방향인가요?<br>③ 판이 빠를 때와 느릴 때, 맴돌이 전류를 나타내는 선의 수와 자기력은 어떻게 다른가요? 판이 멈추어 있으면 어떻게 되나요?<br>④ 닫힌 빗살과 열린 빗살은 둘 다 금속판인데 멈추는 시간이 크게 다릅니다. 맴돌이 전류가 돌 수 있는 길을 살펴 까닭을 설명해 보세요. 열린 빗살의 약한 전류는 선의 간격을 1 A로 줄이면 보입니다.<br>⑤ "에너지 막대" 그래프를 켜 보세요. 줄어든 역학적 에너지는 어떤 에너지로 바뀌었나요?<br>⑥ 높은 곳에서 떨어지는 자이로드롭은 금속판과 자석으로 속력을 줄입니다. 전기가 끊어져도 이 장치가 작동하는 까닭은 무엇일까요?<br>⑦ 인덕션 레인지는 자석이나 냄비가 움직이지 않는데도 냄비에 맴돌이 전류가 생깁니다. 코일에 어떤 전류를 흘려야 할까요?` },
      { ...asked('magQ', '예측: 자석이 2배로 세지면 같은 빠르기에서 자기력은', isBrake, [['same', '그대로이다'], ['two', '2배가 된다'], ['four', '4배가 된다']]), advanced: true },
      { id: 'rec8', label: '지금 값 기록 (자기력)', kind: 'action', advanced: true, when: isBrake },
      { id: 'log8', label: '자기력 기록 표', kind: 'table', wide: true, rows: 8, advanced: true, when: isBrake,
        text: '판이 멈춘 뒤 "지금 값 기록 (자기력)"을 누르면 한 줄씩 적습니다. 자기력은 판의 가운데가 자석 사이를 1 m/s로 지날 때의 값입니다.',
        columns: [{ label: '판' }, { label: '재질' }, { label: '두께', unit: 'mm' }, { label: '자석', unit: 'T' }, { label: '자기력', unit: 'N', result: true }, { label: '멈출 때까지', unit: 's', result: true }] },
      { id: 'think4a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isBrake,
        text: `① "자기력–빠르기" 그래프를 켜고 판을 놓아 보세요. 판이 자석 사이를 지날 때마다 찍히는 점은 어떤 모양으로 늘어서나요? 판이 느려지면 자기력은 어떻게 되나요?<br>② 두께를 2배로 하면 같은 빠르기에서 자기력은 몇 배가 되나요? 맴돌이 전류가 흐르는 길의 저항으로 설명해 보세요.<br>③ 두께를 1 mm로 같게 하고 알루미늄과 구리를 견주어 보세요. 자기력이 다른 까닭은 무엇일까요?<br>④ 자석의 세기를 2배로 하면 자기력은 몇 배가 되나요? 유도 기전력이 몇 배가 되는지, 그 전류가 자기장에서 받는 힘이 몇 배가 되는지를 나누어 생각해 보세요.<br>⑤ 구리판 1.5 mm에서 자석을 가장 센 것까지 차례로 바꾸어 보세요. 자석이 셀수록 언제나 더 빨리 멈추나요? 자기력이 아주 크면 판이 가장 낮은 곳까지 어떻게 내려오는지 살펴보세요.<br>⑥ 자기 브레이크만으로 차를 완전히 멈춘 채 붙잡아 둘 수 있을까요? 빠르기가 0에 가까울 때의 자기력으로 설명해 보세요.` },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('전자기 유도', 60, 96);
    g.font = 'italic 48px Georgia, serif'; g.fillText('V = − N ΔΦ / Δt', 560, 210);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
    for (const [dy, f] of [[190, Math.cos], [310, Math.sin]]) { g.beginPath(); for (let x = 0; x <= 380; x += 4) g[x ? 'lineTo' : 'moveTo'](80 + x, dy - 42 * f(x / 380 * 2 * TAU)); g.stroke(); }
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true; for (const id of Object.keys(answers)) answers[id] = '';
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), X = (m) => m * 10;   // X: metres to the scene's units
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), locked = (id, at) => { if (!ctx.locked.has(id)) return false; flow.say('잠금', at); return true; };
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), pale: mat(0xf2efe9), dark: mat(0x3a4057), wood: mat(0xc39f72), copper: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), copper2: mat(0xa8623a, { roughness: 0.45, metalness: 0.3 }), red: mat(0xd8402f), blue: mat(0x2a5fd0), box: mat(0x5b6b8c), iron: mat(0x7c818c, { roughness: 0.6 }), gold: mat(0xe3a93b, { roughness: 0.6 }), alu: mat(0xc9ced6, { roughness: 0.45, metalness: 0.35 }), card: mat(0xe9dcc0) };
    const L = { knob: labelOf(false, 0.08), coil: labelOf(false, 0.08), n1: labelOf(false, 0.08), n2: labelOf(false, 0.08), load: labelOf(false, -0.04), sw: labelOf(false, 0.1), plate: labelOf(false, 0.1), magnet: labelOf(false, -0.04), list: labelOf(true, 0), tip: labelOf(false, 0.1) };
    L.list.keep = true;
    const rigs = {}; for (const id of ['spin', 'trans', 'induct', 'brake']) { rigs[id] = new T.Group(); world.add(rigs[id]); }
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), p3 = V3(), s3 = V3();
    // a wire from point to point
    function lead(parent, paint, points, r = 0.014) {
      const a = V3(), b = V3();
      for (let k = 1; k < points.length; k++) { a.set(...points[k - 1]); b.set(...points[k]); const one = add(parent, cyl(r, r, a.distanceTo(b), 6), paint, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, false); one.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
    }
    // a box on the bench with a display
    function meter(parent, x, z, title) { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(0.8); parent.add(g); add(g, box(0.62, 0.34, 0.4), M.box, 0, 0.17, 0); const face = S.screenBox(g, 0.46, 0.22, 0, 0.18, 0.18); return { g, write: (...text) => face.userData.write(...(title ? [title] : []), ...text) }; }
    // a resistor on its stand
    function resist(parent, x, z) { const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); add(g, box(0.5, 0.05, 0.2), M.wood, 0, 0.025, 0); add(g, cyl(0.055, 0.055, 0.32, 20), M.card, 0, 0.12, 0).rotation.z = Math.PI / 2; for (const dx of [-0.09, 0, 0.09]) add(g, cyl(0.057, 0.057, 0.03, 20), M.dark, dx, 0.12, 0).rotation.z = Math.PI / 2; }
    // a switch with two places: the battery's side (left) and round it (right)
    function twoWay(parent, x, z) {
      const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); add(g, box(0.5, 0.06, 0.26), M.wood, 0, 0.03, 0);
      for (const dx of [-0.17, 0.17]) add(g, box(0.05, 0.09, 0.1), M.steel, dx, 0.1, 0); add(g, box(0.06, 0.08, 0.08), M.steel, 0, 0.09, 0);
      const arm = new T.Group(); arm.position.set(0, 0.12, 0); g.add(arm); add(arm, box(0.03, 0.26, 0.04), M.copper, 0, 0.12, 0); add(arm, cyl(0.03, 0.03, 0.12, 12), M.dark, 0, 0.28, 0);
      return { g, at: V3(x, 0.2, z), set(on) { arm.rotation.z = on ? 1.15 : -1.15; } };
    }
    const setArrow = (arrow, at, dir, long) => { arrow.visible = Math.abs(long) > 1e-4; if (!arrow.visible) return; arrow.position.copy(at); arrow.setLength(Math.abs(long)); arrow.aim(s3.copy(dir).multiplyScalar(Math.sign(long))); };

    // ====================================== 1. something turned by hand ======================================
    const YC = 1.3, YD = 0.72, KNOB = 0.36;   // the height of the axis's middle, of the disc; how far out the knob stands
    const spinG = rigs.spin, dial = new T.Group(); dial.position.y = YD; spinG.add(dial);
    add(spinG, cyl(0.26, 0.3, 0.08, 32), M.dark, 0, 0.04, 0); add(spinG, cyl(0.045, 0.045, YD - 0.08, 16), M.steel, 0, (YD + 0.08) / 2 - 0.02, 0);
    add(dial, cyl(0.42, 0.42, 0.04, 48), M.wood, 0, 0, 0); add(dial, cyl(0.02, 0.02, 0.1, 10), M.steel, KNOB, 0.06, 0); add(dial, cyl(0.045, 0.045, 0.09, 20), M.gold, KNOB, 0.13, 0);
    const spin = { ang: 0, w: 0, hand: null, t: 0, log: [], even: 0 };   // even: how far it has turned at an even rate, the settings as they are
    // --- the magnet on the disc, with the lines of its field (they turn with it): local +x is its N side
    const magG = new T.Group(); magG.position.y = YC; const magRig = new T.Group(); spinG.add(magRig); magRig.add(magG);
    add(magG, cyl(X(MAG.r), X(MAG.r), X(MAG.h) / 2, 32), M.red, X(MAG.h) / 4, 0, 0).rotation.z = Math.PI / 2; add(magG, cyl(X(MAG.r), X(MAG.r), X(MAG.h) / 2, 32), M.blue, -X(MAG.h) / 4, 0, 0).rotation.z = Math.PI / 2;
    add(magG, cyl(0.015, 0.015, YC - YD - X(MAG.r), 10), M.steel, 0, -(YC - YD + X(MAG.r)) / 2, 0);
    const magLines = new T.Group(); magG.add(magLines);
    {
      const fieldOf = (x, r) => { let a = 0, b = 0; for (let k = 0; k < 8; k++) { const [p, q] = ringField(MAG.r, x - ((k + 0.5) / 8 - 0.5) * MAG.h, r); a += p; b += q; } const n = Math.hypot(a, b); return [a / n, b / n]; };
      const lineMat = new T.MeshBasicMaterial({ color: INK.line, transparent: true, opacity: 0.75 }), headGeo = new T.ConeGeometry(0.018, 0.06, 10), parts = new T.Group();
      for (const r0 of [0.011, 0.017, 0.026, 0.036, 0.047]) {   // from beside the magnet round to its face
        const half = [[0, r0]]; let x = 0, r = r0;
        for (let n = 0; n < 4000; n++) { const h = 2e-4, [a, b] = fieldOf(x, r), [c, d] = fieldOf(x - a * h / 2, r - b * h / 2); x -= c * h; r -= d * h; if (n % 6 === 0) half.push([x, r]); if (Math.abs(x) <= MAG.h / 2 && r < MAG.r) { half.push([x, r]); break; } }
        const pts = [...half.slice(1).reverse(), ...half.map(([a, b]) => [-a, b])].map(([a, b]) => V3(X(a), X(b), 0)), tube = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.0045, 5);
        for (let k = 0; k < 4; k++) { const g = new T.Group(); g.rotation.x = k * TAU / 4; add(g, tube, lineMat, 0, 0, 0, false, false); add(g, headGeo, lineMat, 0, X(r0), 0, false, false).rotation.z = Math.PI / 2; parts.add(g); }
      }
      magLines.add(kit.mergeStatic(parts));
    }
    // --- its coil, on an arm that slides along the bench
    const coilG = new T.Group(); magRig.add(coilG);
    const WIND = 100, coilWire = new T.InstancedMesh(new T.TorusGeometry(X(COIL_R), 0.0042, 6, 56).rotateY(Math.PI / 2), M.copper, WIND); coilWire.frustumCulled = false; coilWire.castShadow = true; coilG.add(coilWire);
    add(coilG, box(0.5, 0.03, 0.05), M.dark, 0.26, YC - X(COIL_R) - 0.03, 0); add(coilG, cyl(0.03, 0.03, YC - X(COIL_R), 12), M.dark, 0.52, (YC - X(COIL_R)) / 2, 0); add(coilG, box(0.3, 0.05, 0.36), M.dark, 0.52, 0.025, 0);
    const coilLeads = new T.Group(); magRig.add(coilLeads); let leadsFor = 0;
    function layCoilLeads(d) {
      if (d === leadsFor) return; leadsFor = d; for (const one of [...coilLeads.children]) { one.geometry.dispose(); coilLeads.remove(one); }
      const x = X(d / 100) + 0.52; lead(coilLeads, M.red, [[x, 0.05, -0.17], [1.2, 0.02, -0.4]]); lead(coilLeads, M.dark, [[x - 0.06, 0.05, -0.17], [1.1, 0.02, -0.5]]);
    }
    let woundM = 0;
    function windM(n) { if (n === woundM) return; woundM = n; for (let k = 0; k < n; k++) { const layer = Math.floor(k / 10), s = 1 + layer * 0.03; coilWire.setMatrixAt(k, m4.makeScale(1, s, s).setPosition(((k % 10) - 4.5) * 0.0084, 0, 0)); } coilWire.count = n; coilWire.instanceMatrix.needsUpdate = true; }
    coilWire.position.y = YC;
    // --- the generator: a square coil on the same disc, between two poles; slip rings and brushes under it
    const genRig = new T.Group(); spinG.add(genRig);
    const SIDE = 0.6, genG = new T.Group(); genG.position.y = YC; genRig.add(genG);   // local +x: the normal of the coil
    const genWire = new T.InstancedMesh(new T.TorusGeometry(SIDE / Math.SQRT2, 0.006, 6, 4).rotateZ(Math.PI / 4).rotateY(Math.PI / 2), M.copper, WIND); genWire.frustumCulled = false; genWire.castShadow = true; genG.add(genWire);
    add(genG, cyl(0.018, 0.018, YC - YD - SIDE / 2, 10), M.steel, 0, -(YC - YD + SIDE / 2) / 2, 0); for (const y of [-0.45, -0.38]) add(genG, cyl(0.05, 0.05, 0.03, 24), M.copper, 0, y, 0);
    for (const y of [-0.45, -0.38]) add(genRig, box(0.03, 0.025, 0.42), M.steel, 0, YC + y, -0.26);
    add(genRig, box(0.12, 0.2, 0.06), M.dark, 0, YC - 0.42, -0.48); add(genRig, cyl(0.03, 0.03, YC - 0.5, 10), M.dark, 0, (YC - 0.5) / 2, -0.48);
    for (const [x, paint] of [[-1, M.red], [1, M.blue]]) { add(genRig, box(0.26, 0.76, 0.68), paint, x * 0.59, YC, 0); add(genRig, box(0.1, 1.0, 0.68), M.iron, x * 0.77, YC - 0.1, 0); add(genRig, box(0.3, YC - 0.6, 0.4), M.iron, x * 0.77, (YC - 0.6) / 2, 0); }
    let woundG = 0;
    function windG(n) { if (n === woundG) return; woundG = n; for (let k = 0; k < n; k++) genWire.setMatrixAt(k, m4.makeScale(1, 1 - Math.floor(k / 10) * 0.012, 1 - Math.floor(k / 10) * 0.012).setPosition(((k % 10) - 4.5) * 0.01, 0, 0)); genWire.count = n; genWire.instanceMatrix.needsUpdate = true; }
    // the even field's lines, more the stronger it is: those through the coil now are dark, the rest pale
    const LINES = 80, rodGeo = cyl(0.005, 0.005, 0.92, 6).rotateZ(Math.PI / 2), tipGeo = new T.ConeGeometry(0.02, 0.07, 10).rotateZ(-Math.PI / 2);
    const evenOf = (opacity) => { const paint = new T.MeshBasicMaterial({ color: INK.line, transparent: true, opacity, depthWrite: false }); return [rodGeo, tipGeo].map((g) => { const one = new T.InstancedMesh(g, paint, LINES); one.frustumCulled = false; genRig.add(one); return one; }); };
    const through = evenOf(0.9), beside = evenOf(0.22);
    function layEven(B) {
      const nz = Math.round(B * 30 + 1e-9), n = [0, 0], c = Math.abs(Math.cos(spin.ang));
      for (let j = 0; j < 4; j++) for (let i = 0; i < nz; i++) {
        const y = (j - 1.5) * 0.15, z = (i - (nz - 1) / 2) * 0.62 / nz, k = Math.abs(z) < SIDE / 2 * c ? 0 : 1, set = k ? beside : through;
        set[0].setMatrixAt(n[k], m4.makeTranslation(0, YC + y, z)); set[1].setMatrixAt(n[k]++, m4.makeTranslation(-0.2, YC + y, z));
      }
      [through, beside].forEach((set, k) => set.forEach((one) => { one.count = n[k]; one.instanceMatrix.needsUpdate = true; }));
    }
    const volt = meter(spinG, 1.25, -0.45, '전압'), arrowB = kit.arrow(INK.b, 0.014), arrowI = kit.arrow(INK.ind, 0.014), arrowC = kit.arrow(INK.i, 0.012); spinG.add(arrowB, arrowI, arrowC);
    lead(genRig, M.dark, [[0.98, 0.02, -0.55], [0.06, 0.02, -0.75], [0.03, YC - 0.45, -0.5]]); lead(genRig, M.red, [[0.98, 0.02, -0.45], [0.0, 0.02, -0.68], [-0.03, YC - 0.38, -0.5]]);
    const normal = kit.arrow('#6d7487', 0.007); spinG.add(normal);
    // (advanced) a resistor across the meter; the push of the hand on the knob, and the magnetic force on the coil's two upright sides
    const loadRig = new T.Group(), loadLead = new T.Group(); genRig.add(loadRig); loadRig.add(loadLead); resist(loadRig, 1.25, 0.15);
    lead(loadRig, M.dark, [[1.05, 0.05, 0.15], [1.05, 0.05, -0.28]]); lead(loadLead, M.red, [[1.45, 0.05, 0.15], [1.45, 0.05, -0.28]]);
    const push = kit.arrow(INK.v, 0.013), pulls = [1, -1].map(() => kit.arrow(INK.f, 0.013)); spinG.add(push, ...pulls);
    const unitOf = (peak) => { const u = 10 ** Math.floor(Math.log10(peak / 6)); return u * [1, 2, 5, 10].find((k) => peak / (u * k) <= 6.0001); };   // 1 cm for so much: 1, 2 or 5 × 10ⁿ, the longest 6 cm at most
    // the hand's power shared out, in mW as written: [all, the resistor's, the heat in the coil's own wire], the two adding up to the first
    const shares = (all, load) => { const a = Math.round(load * 1e5) / 100, b = Math.round((all - load) * 1e5) / 100; return [a + b, a, b].map((x) => fix(x, 2)); };
    let har = [0, 0, 0], harFor = '';
    function spinNow() {   // the flux through one turn (Wb), how fast it changes, and the EMF; n: the coil's normal
      const v = vals(), key = isMag(v) ? `m${v.dist}` : `g${v.field}`; if (key !== harFor) { harFor = key; har = isMag(v) ? magnetHarmonics(v.dist / 100) : [v.field * GEN_A, 0, 0]; }
      const flux = fluxOf(har, spin.ang), rate = slopeOf(har, spin.ang) * spin.w, N = isMag(v) ? v.turnsM : v.turnsG;
      const emf = -N * rate, load = isGen(v) && ctx.advanced && v.circuit === 'closed' ? v.loadG : 0, amps = load ? emf / (load + N * GEN_R) : 0;   // (torque: what the hand gives to keep it going, + as spin.ang grows)
      return { flux, rate, N, emf, amps, volts: load ? amps * load : emf, torque: -N * amps * slopeOf(har, spin.ang), area: isMag(v) ? Math.PI * COIL_R ** 2 : GEN_A, most: Math.abs(har[0] + har[1] + har[2]) };
    }
    const KEEP = 4;   // seconds of the graphs
    // [seconds, flux, EMF, how fast the flux changes, what the hand puts in (W), what the resistor uses (W)]
    function logSpin() { const { flux, rate, emf, amps, volts, torque } = spinNow(); spin.log.push([spin.t, flux, emf, rate, torque * spin.w, volts * amps]); while (spin.log[0][0] < spin.t - KEEP) spin.log.shift(); }
    function wipeSpin() { spin.log = []; spin.t = 0; spin.even = 0; }
    // the greatest EMF of a round (V) at the rate set: N·ω times the flux curve's steepest slope over the angle
    function peakEmf() { const { N } = spinNow(); let k = 0; for (let n = 0; n < 720; n++) k = Math.max(k, Math.abs(slopeOf(har, n * TAU / 720))); return N * k * vals().speed * TAU; }
    const rounds = [];   // the arrangements that went a full round: [what else is set, the rate]
    function drawSpin(out) {
      const v = vals(), now = spinNow(), mag = isMag(v), deep = !mag && ctx.advanced, open = deep && v.circuit === 'open', n = mag ? V3(1, 0, 0) : V3(Math.cos(spin.ang), 0, -Math.sin(spin.ang)), at = V3(mag ? X(v.dist / 100) : 0, YC, 0);
      magRig.visible = mag; genRig.visible = !mag; dial.rotation.y = spin.ang;
      if (mag) { magG.rotation.y = spin.ang; magLines.visible = v.lines; coilG.position.x = at.x; layCoilLeads(v.dist); windM(v.turnsM); }
      else { genG.rotation.y = spin.ang; windG(v.turnsG); for (const one of [...through, ...beside]) one.visible = v.lines; if (v.lines) layEven(v.field); }
      // the field's part along the normal (its mean over the coil), and the induced current's own field: for a closed coil whose own
      // wire is all its resistance it goes as −dΦ/dt, whatever the number of turns
      const mean = now.flux / now.area, bk = mag ? 0.1 / 2e-3 : 0.1 / 0.1, ik = mag ? 0.1 / 40e-6 : 0.1 / 3e-3, up = V3(0, 0.045, 0);
      // (advanced, a resistor put on: the current itself, on one scale for every rate)
      const load = deep && !open, unitC = load ? unitOf(now.N * v.field * GEN_A * REV_MOST * TAU / (v.loadG + now.N * GEN_R)) : 1, cur = load ? now.amps / unitC * 0.1 : -now.rate * ik;
      setArrow(arrowB, at.clone().add(up), n, v.arrows ? mean * bk : 0); setArrow(arrowI, at.clone().sub(up), n, v.arrows && !open ? cur : 0);
      normal.visible = !mag && v.arrows; if (normal.visible) { normal.position.copy(at); normal.setLength(0.5); normal.aim(n); }
      // the current, along the top of the coil: round the normal by the right hand
      const top = V3(0, mag ? X(COIL_R) + 0.03 : SIDE / 2 + 0.05, 0); setArrow(arrowC, at.clone().add(top), n.clone().cross(UP), v.flow && !open ? cur : 0);
      const flux = mag ? `${fix(now.flux * 1e6, 2)} μWb` : `${fix(now.flux * 1e3, 3)} mWb`, emf = mag ? `${fix(now.emf * 1e3, 2)} mV` : `${fix(now.emf, 3)} V`;
      volt.write(mag ? emf : `${fix(now.volts, 3)} V`);
      loadRig.visible = deep; loadLead.visible = !open;
      const c = Math.cos(spin.ang), q = Math.sin(spin.ang), forces = deep && !open && v.forceG, NB = now.N * v.field, unitF = forces ? unitOf((NB * GEN_A) ** 2 * REV_MOST * TAU / (v.loadG + now.N * GEN_R) / 0.036) : 1;   // (one scale for every rate)
      setArrow(push, V3(KNOB * c, YD + 0.13, -KNOB * q), V3(-q, 0, -c), forces ? now.torque / 0.036 / unitF * 0.1 : 0);
      pulls.forEach((one, k) => { const side = k ? -1 : 1; setArrow(one, V3(side * SIDE / 2 * q, YC, side * SIDE / 2 * c), V3(0, 0, side), forces ? NB * now.amps * 0.06 / unitF * 0.1 : 0); });
      if (deep) name(L.load, true, V3(1.25, 0, 0.27), open ? `저항 뗌${flow.hint('누르기')}` : `저항 ${v.loadG} Ω${flow.hint('누르기')}`);
      const knob = V3(KNOB * Math.cos(spin.ang), YD + 0.2, -KNOB * Math.sin(spin.ang));
      name(L.knob, true, knob, `손잡이${flow.hint('끌어 돌리기')}`);
      if (mag) name(L.coil, true, V3(at.x, YC + X(COIL_R) + 0.1, 0), `코일 ${v.turnsM}회 · ${fix(v.dist, 1)} cm${flow.hint('끌어 옮기기')}`); else name(L.coil, !(deep && tall() && openCard()), V3(0, YC + 0.42, 0), `코일 ${v.turnsG}회${deep ? ` · ${fix(v.turnsG * GEN_R, 1)} Ω` : ''}`);
      ctx.key([...(v.arrows ? [{ color: INK.b, name: mag ? '자석의 자기장 (코일에 수직인 성분)' : '자기장 (코일에 수직인 성분)', edge: '#f3eedf' }, ...(open ? [] : [{ color: INK.ind, name: '유도 전류의 자기장', edge: '#f3eedf' }]), ...(mag ? [] : [{ color: '#6d7487', name: '코일 면의 법선', edge: '#f3eedf' }])] : []), ...(v.flow && !open ? [{ color: INK.i, name: load ? `유도 전류 (1 cm에 ${tidy(unitC * 1e3)} mA)` : '유도 전류', edge: '#f3eedf' }] : []), ...(forces ? [{ color: INK.v, name: `손으로 미는 힘 (1 cm에 ${tidy(unitF * 1e3)} mN)`, edge: '#f3eedf' }, { color: INK.f, name: '코일이 받는 자기력 (같은 비율)', edge: '#f3eedf' }] : [])]);
      if (!mag) { const deg = Math.acos(clamp(Math.cos(spin.ang), -1, 1)) * 360 / TAU; out.push(`법선과 자기장 사이의 각 ${it('θ')} ${fix(deg, 0)}°`); }
      out.push(`자기선속 ${it('Φ')} ${flux} (코일 한 번)`, `<span style="color: ${GOLD}">유도 기전력 ${it('V')} ${emf}</span>`, ...(deep ? [] : [`1초에 ${fix(Math.abs(spin.w) / TAU, 1)} 바퀴`]));
      if (deep) {
        const rps = Math.abs(spin.w) / TAU; out.push(`최댓값 ${it('NBAω')} = ${now.N} × ${fix(v.field, 2)} × 0.0036 × 2π × ${fix(rps, 1)} = ${fix(NB * GEN_A * TAU * Number(fix(rps, 1)), 3)} V`);
        if (open) out.push('회로가 끊겨 전류도 자기력도 0'); else {
          const [all, load, coil] = shares(now.torque * spin.w, now.volts * now.amps);
          out.push(`전류 ${fix(Math.abs(now.amps) * 1e3, 1)} mA (코일과 저항에서 같음)`, `저항의 전압 ${fix(now.volts, 3)} V, 손의 돌림힘 ${fix(Math.abs(now.torque) * 1e3, 2)} mN·m`, `손의 일률 ${all} = 저항 ${load} + 코일의 열 ${coil} mW`);
        }
      }
    }
    // two graphs one above the other on one time axis, the upper with its curve's tangent now. o: { x0, x1, xs, xName, now (null: nothing
    // yet), up: { name, y0, y1, pts, y, k }, low: { name, y1, curves: [{ pts, y, color, width, name }] } } — y: the value now, k: the slope now
    function twoGraphs(gr, w, h, size, o) {
      const half = h / 2, span = o.x1 - o.x0;
      const plot = (dy, y0, y1, yName, places) => {   // (places: the decimal places the list of values writes the quantity with)
        gr.save(); gr.translate(0, dy);
        const on = axes(gr, w, half, size, { x0: o.x0, x1: o.x1, y0, y1, xTicks: o.xs, yTicks: y0 < 0 ? [y0, 0, y1] : [0, y1 / 2, y1], fy: (y) => minus(tidy(y)), xName: dy ? o.xName : '', yName, pad: 1.2, read: places === undefined ? undefined : { y: places } });
        if (o.now !== null) line(gr, [[o.now, y0], [o.now, y1]], on.px, on.py, 'rgba(243,238,223,0.35)', 1, [3, 4]); return on;
      };
      const { up, low } = o, a = plot(0, up.y0, up.y1, up.name, up.places); for (const c of up.beside || []) line(gr, c.pts, a.px, a.py, c.color, 1.8, [5, 4], c.read); line(gr, up.pts, a.px, a.py, '#8fb8f5', 2.2);
      if (o.now !== null) {
        if (vals().tangent) {   // cut where it leaves the plot
          const reach = Math.min(span * 0.11, Math.abs(up.k) > 1e-9 ? 0.9 * up.y1 / Math.abs(up.k) : span);
          gr.save(); gr.beginPath(); gr.rect(a.left, a.top - size * 0.3, a.right - a.left, a.bottom - a.top + size * 0.6); gr.clip();
          line(gr, [[o.now - reach, up.y - up.k * reach], [o.now + reach, up.y + up.k * reach]], a.px, a.py, GOLD, 2.6, null, false); gr.restore();
        }
        dot(gr, a.px(o.now), a.py(up.y), size * 0.3, GOLD);
      }
      gr.restore();
      const b = plot(half, -low.y1, low.y1, low.name, low.places); for (const c of low.curves) line(gr, c.pts, b.px, b.py, c.color, c.width || 2.2);
      if (o.now !== null) for (const c of low.curves) dot(gr, b.px(o.now), b.py(c.y), size * 0.3, low.curves.length > 1 ? c.color : GOLD);
      let x = w - size * 0.2; gr.textAlign = 'right'; for (const c of [...low.curves].reverse()) if (c.name) { gr.fillStyle = c.color; gr.fillText(c.name, x, size * 0.75); x -= gr.measureText(c.name).width + size * 0.6; }
      gr.restore();
    }
    ctx.pictures.spinG = {
      key: () => { const v = vals(); return `${spin.t}|${spin.ang}|${spin.log.length}|${v.body}${v.tangent}${v.dist}${v.field}${v.turnsM}${v.turnsG}${v.speed}`; },
      paint(gr, w, h, size) {
        const v = vals(), mag = isMag(v), now = spinNow(), fu = mag ? 1e6 : 1e3, vu = mag ? 1e3 : 1, x0 = Math.max(0, spin.t - KEEP * 0.75), x1 = x0 + KEEP, xs = []; for (let x = Math.ceil(x0); x <= x1; x++) xs.push(x);
        // (the EMF's axis is for the greatest it has at this rate, or on show: the axis does not creep)
        const top = niceUp(now.most * fu * 1.02), peak = Math.max(now.N * now.most * v.speed * TAU * vu, ...spin.log.map((p) => Math.abs(p[2] * vu))), log = spin.log.filter((p) => p[0] >= x0);
        twoGraphs(gr, w, h, size, { x0, x1, xs, xName: '시간 (s)', now: spin.t ? spin.t : null,
          up: { name: `자기선속 (${mag ? 'μWb' : 'mWb'})`, y0: -top, y1: top, pts: log.map((p) => [p[0], p[1] * fu]), y: now.flux * fu, k: now.rate * fu, places: mag ? 2 : 3 },
          low: { name: `유도 기전력 (${mag ? 'mV' : 'V'})`, y1: niceUp(peak * 1.04), curves: [{ pts: log.map((p) => [p[0], p[2] * vu]), y: now.emf * vu, color: '#c9a4f2' }], places: mag ? 2 : 3 } });
      },
    };

    // (advanced) what the hand puts in: the resistor's share and, on top of it, the heat in the coil's own wire
    ctx.pictures.handG = {
      key: () => { const v = vals(); return `${spin.t}|${spin.log.length}|${v.loadG}${v.circuit}${v.field}${v.turnsG}${v.speed}`; },
      paint(gr, w, h, size) {
        const v = vals(), x0 = Math.max(0, spin.t - KEEP * 0.75), log = spin.log.filter((q) => q[0] >= x0), xs = []; for (let x = Math.ceil(x0); x <= x0 + KEEP; x++) xs.push(x);
        let x = 0; gr.textAlign = 'left'; for (const [text, color] of [['손의 일률 =', '#f3eedf'], ['저항 +', '#8fb8f5'], ['코일의 열', '#ff9a6b']]) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.4; }
        const down = size * 1.15; gr.save(); gr.translate(0, down);
        const top = niceUp(Math.max(peakEmf() ** 2 / (v.loadG + v.turnsG * GEN_R), ...log.map((q) => q[4])) * 1e3 * 1.04), on = axes(gr, w, h - down, size, { x0, x1: x0 + KEEP, y0: 0, y1: top, xTicks: xs, yTicks: [0, top / 2, top], fy: (y) => tidy(y), xName: '시간 (s)', yName: '일률 (mW)', pad: 1.2, read: { y: 2 } });
        const band = (from, to, color) => { if (log.length < 2) return; gr.fillStyle = color; gr.beginPath(); log.forEach((q, k) => gr[k ? 'lineTo' : 'moveTo'](on.px(q[0]), on.py(to(q) * 1e3))); for (const q of [...log].reverse()) gr.lineTo(on.px(q[0]), on.py(from(q) * 1e3)); gr.fill(); };
        band(() => 0, (q) => q[5], '#8fb8f5'); band((q) => q[5], (q) => q[4], '#ff9a6b'); line(gr, log.map((q) => [q[0], q[4] * 1e3]), on.px, on.py, '#f3eedf', 1); readLine(gr, log.map((q) => [q[0], q[5] * 1e3]), on.px, on.py, undefined, '#8fb8f5'); gr.restore();   // (a press reads the resistor's share too: the top of the blue band)
      },
    };

    // The lines of a coil's field (radius a, length l, along x at the height y), through the places r0 of its middle, turned about the axis
    // one after another; cut off at (x, q) = far. way: ±1, toward which end they run inside. Each with a head by both ends, at x = headX.
    const LINE_L = 0.25e-6;   // one line for so much flux (Wb)
    function coilDir(a, l) { const n = 40; return (x, q) => { let u = 0, w = 0; for (let k = 0; k < n; k++) { const [b, c] = ringField(a, x - ((k + 0.5) / n - 0.5) * l, q); u += b; w += c; } const d = Math.hypot(u, w); return [u / d, w / d]; }; }
    function coilLines(parent, { a, l, y, seeds, far, way, headX }) {
      const dirAt = coilDir(a, l), headGeo = new T.ConeGeometry(0.02, 0.07, 10);
      return seeds.map((r0, k) => {
        const half = [[0, r0]]; let x = 0, q = r0;
        for (let n = 0; n < 400 && x < far[0] && q < far[1] && x >= 0; n++) { const h = 2.5e-3, [b, c] = dirAt(x, q), [d, e] = dirAt(x + b * h / 2, Math.abs(q + c * h / 2)); x += d * h; q = Math.abs(q + e * h); half.push([x, q]); }
        if (x < 0) half[half.length - 1] = [0, q];
        const paint = new T.MeshBasicMaterial({ color: INK.line, transparent: true }), g = new T.Group(); g.position.y = y; g.rotation.x = k * 2.39996; parent.add(g);
        const pts = [...half.slice(1).reverse().map(([u, w]) => [-u, w]), ...half].map(([u, w]) => V3(X(u), X(w), 0)); add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 110, 0.005, 5), paint, 0, 0, 0, false, false);
        const heads = [-1, 1].map((side) => {
          const most = Math.min(headX, Math.max(...half.map(([u]) => u))), i = half.findIndex(([u]) => u >= most), [u, w] = half[i], [u0, w0] = half[i - 1], head = add(g, headGeo, paint, side * X(u), X(w), 0, false, false);
          const to = V3(way * (u - u0), way * side * (w - w0), 0).normalize(); head.userData.aim = [new T.Quaternion().setFromUnitVectors(UP, to), new T.Quaternion().setFromUnitVectors(UP, to.clone().negate())]; head.quaternion.copy(head.userData.aim[0]); return head;
        });
        return { g, paint, half, heads };
      });
    }

    // ====================================== 2. the transformer ======================================
    const transG = new T.Group(), pairRig = new T.Group(); rigs.trans.add(transG, pairRig);
    const CY = 0.8, LEG = 0.5;   // the core's middle; the legs stand at x = ±LEG
    for (const x of [-LEG, LEG]) add(transG, box(0.2, 1.2, 0.2), M.iron, x, CY, 0); for (const y of [-LEG, LEG]) add(transG, box(0.8, 0.2, 0.2), M.iron, 0, CY + y, 0);
    for (const x of [-0.45, 0.45]) add(transG, box(0.24, 0.2, 0.5), M.dark, x, 0.1, 0);
    const TURN = 10, FOOT = CY - 0.39, TALL = 0.78, most = 400;   // one ring drawn for 10 turns; a coil of 400 turns fills the leg
    const windings = [-LEG, LEG].map((x, i) => {
      const wire = new T.InstancedMesh(new T.TorusGeometry(0.19, 0.009, 6, 4).rotateZ(Math.PI / 4).rotateX(Math.PI / 2), i ? M.copper2 : M.copper, most / TURN); wire.frustumCulled = false; wire.castShadow = true; transG.add(wire);
      const cap = add(transG, box(0.34, 0.03, 0.34), M.gold, x, 0, 0), foot = add(transG, box(0.34, 0.02, 0.34), M.pale, x, FOOT - 0.012, 0); foot.castShadow = false;
      return { x, wire, cap, n: 0, top: (n) => FOOT + TALL * n / most, wind(n) { if (this.n === n) return; this.n = n; const c = n / TURN; for (let k = 0; k < c; k++) wire.setMatrixAt(k, m4.makeTranslation(x, FOOT + (k + 0.5) * TALL / most * TURN, 0)); wire.count = c; wire.instanceMatrix.needsUpdate = true; cap.position.y = this.top(n) + 0.012; } };
    });
    // the flux in the core: closed lines, one for so much flux; the last one paler by the part left over
    const FLUXES = 20, loops = Array.from({ length: FLUXES }, (_, k) => {
      const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.0088, a = LEG + off, paint = new T.MeshBasicMaterial({ color: '#8fc0ff', transparent: true, depthTest: false }), g = new T.Group(); g.position.set(0, CY, 0.102); transG.add(g);
      for (const s of [-1, 1]) { add(g, box(2 * a, 0.0045, 0.002), paint, 0, s * a, 0, false, false); add(g, box(0.0045, 2 * a, 0.002), paint, s * a, 0, 0, false, false); }
      const heads = k % 3 ? [] : [[0, a, -1], [0, -a, 1]].map(([x, y, s]) => { const one = add(g, new T.ConeGeometry(0.016, 0.05, 8), paint, x, y, 0, false, false); one.userData.s = s; return one; });
      for (const o of g.children) o.renderOrder = 7; return { g, paint, heads };
    });
    const src = meter(transG, -1.25, 0.15), out2 = meter(transG, 1.25, 0.15), swT = twoWay(transG, -1.2, 0.62);
    lead(transG, M.red, [[-LEG - 0.13, FOOT, 0.13], [-0.8, 0.02, 0.2], [-1.05, 0.02, 0.2]]); lead(transG, M.dark, [[-LEG - 0.13, FOOT + 0.03, -0.1], [-0.85, 0.02, 0.05], [-1.05, 0.02, 0.08]]);
    lead(transG, M.red, [[LEG + 0.13, FOOT, 0.13], [0.8, 0.02, 0.2], [1.05, 0.02, 0.2]]); lead(transG, M.dark, [[LEG + 0.13, FOOT + 0.03, -0.1], [0.85, 0.02, 0.05], [1.05, 0.02, 0.08]]);
    resist(transG, 1.25, 0.62);
    lead(transG, M.dark, [[1.05, 0.05, 0.62], [1.05, 0.05, 0.3]]); lead(transG, M.red, [[1.45, 0.05, 0.62], [1.45, 0.05, 0.3]]);
    const cur1 = kit.arrow(INK.i, 0.014), cur2 = kit.arrow(INK.i, 0.014); transG.add(cur1, cur2);
    const dc = { im: 0, on: false, since: Infinity, from: 0 }; let acFrom = 0;   // from: the current as the switch was pressed; acFrom: since when the coils have been as they are
    const mA = (i) => tidy(Math.round(i * 1e5) / 100), upTo3 = (x) => tidy(Math.round(x * 1e3 + 1e-6) / 1e3);
    // the arrows' scale: 1 cm for so many amperes, so that the longest they get in this arrangement is 4 cm at most
    const STEPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2], unitI = (peak) => STEPS.find((u) => peak / u <= 4) || STEPS.at(-1);
    function drawTrans(out, t) {
      const v = vals(), alt = v.supply === 'ac', s = alt ? acAt(t / AC.slow, v.n1, v.n2, v.load) : dcAt(dc.im, dc.on, v.n1, v.n2, v.load), pk = alt ? acAt(1 / 240, v.n1, v.n2, v.load) : null;
      windings[0].wind(v.n1); windings[1].wind(v.n2); swT.set(dc.on); if (alt) src.write('1차 전압', `${fix(s.V1, 2)} V`); else src.write('1차 전류', `${fix(s.I1 * 1e3, 0)} mA`); out2.write('2차 전압', `${fix(s.V2, 2)} V`);
      const one = alt ? 1e-5 : 2e-5, many = Math.abs(s.flux) / one;
      loops.forEach(({ g, paint, heads }, k) => { paint.opacity = clamp(many - k, 0, 1); g.visible = v.core && paint.opacity > 0.01; for (const h of heads) h.rotation.z = Math.sign(s.flux || 1) * h.userData.s * Math.PI / 2; });
      // Both windings run the same way round their legs: a current toward +x in front pushes flux up its own leg. In the ring the two
      // are opposite: the secondary's current works against the primary's.
      const peak = alt ? Math.max(pk.I1, pk.I2) : Math.max(DC.E / DC.r, ...[dcAt(0, true, v.n1, v.n2, v.load)].flatMap((o) => [o.a1, o.a2])), unit = unitI(peak), XX = V3(1, 0, 0);
      [[cur1, s.a1, 0], [cur2, s.a2, 1]].forEach(([arrow, I, i]) => { const long = v.flow ? I / unit / 10 : 0; setArrow(arrow, V3((i ? LEG : -LEG) - long / 2, FOOT + TALL * (i ? v.n2 : v.n1) / most / 2, 0.17), XX, long); });
      name(L.n1, true, V3(-LEG, windings[0].top(v.n1) + 0.04, 0.1), `1차 코일 ${v.n1}회${flow.hint('끝을 끌기')}`); name(L.n2, true, V3(LEG, windings[1].top(v.n2) + 0.04, 0.1), `2차 코일 ${v.n2}회`);
      name(L.load, true, V3(1.25, 0, 0.74), `저항 ${v.load} Ω${flow.hint('누르기')}`);
      name(L.sw, true, V3(-1.25, alt ? 0.32 : 0.42, alt ? 0.15 : 0.62), alt ? '교류 전원' : dc.on ? `스위치: 전지에 이음${flow.hint('누르기')}` : `스위치: 전지를 뗌 (회로는 닫힘)${flow.hint('누르기')}`);
      ctx.key([...(v.flow ? [{ color: INK.i, name: `전류 (1 cm에 ${unit * 1000} mA)`, edge: '#f3eedf' }] : []), ...(v.core ? [{ color: '#8fc0ff', name: `자기선속 (선 하나에 ${alt ? '0.01' : '0.02'} mWb)` }] : [])]);
      if (alt) out.push(`1차: ${upTo3(pk.V1)} V, ${mA(pk.I1)} mA (최댓값)`, `<span style="color: ${GOLD}">2차: ${upTo3(pk.V2)} V, ${mA(pk.I2)} mA (최댓값)</span>`, `지금 전력: 1차 ${fix(s.V1 * s.I1, 2)} W, 2차 ${fix(s.V2 * s.I2, 2)} W`, `자기선속 ${it('Φ')} ${fix(s.flux * 1e3, 3)} mWb`);
      else out.push(`1차 전류 ${fix(s.I1 * 1e3, 0)} mA`, `<span style="color: ${GOLD}">2차 전압 ${fix(s.V2, 2)} V</span>, 전류 ${fix(s.I2 * 1e3, 0)} mA`, `자기선속 ${it('Φ')} ${fix(s.flux * 1e3, 3)} mWb`);
    }
    // its graphs, from the formulas: since the coils were last changed, or since the switch was pressed
    ctx.pictures.transG = {
      key: () => { const v = vals(); return `${clockT}|${acFrom}|${dc.on}${dc.from}|${v.supply}${v.n1}|${v.n2}|${v.load}${v.tangent}`; },
      paint(gr, w, h, size) {
        const v = vals(), alt = isAC(v), slow = alt ? AC.slow : DC.slow, t = clockT / slow, tau = dcTau(v.n1, v.n2, v.load), rest = dc.on ? DC.E / DC.r : 0;
        const at = (q) => (alt ? acAt(q, v.n1, v.n2, v.load) : dcAt(rest + (dc.from - rest) * Math.exp(-q / tau), dc.on, v.n1, v.n2, v.load));
        const wide = alt ? 40 : niceUp(DONE * tau * 1e3), x0 = alt ? Math.max(0, t * 1e3 - 30) : 0, every = alt ? 10 : wide / 5, xs = []; for (let x = Math.ceil(x0 / every - 1e-9) * every; x <= x0 + wide + 1e-9; x += every) xs.push(x);
        const begin = Math.max(x0 / 1e3, alt ? acFrom / slow : 0), pts = clockT ? Array.from({ length: 241 }, (_, k) => { const q = begin + (t - begin) * k / 240; return [q * 1e3, at(q)]; }) : [], now = at(t);
        const most = alt ? AC.V / (v.n1 * AC.w) : dcAt(DC.E / DC.r, true, v.n1, v.n2, v.load).flux, top = niceUp(most * 1e3 * 1.02), peak = alt ? AC.V * Math.max(1, v.n2 / v.n1) : -dcAt(0, true, v.n1, v.n2, v.load).V2;
        const curve = (id, color, width, name) => ({ pts: pts.map(([x, o]) => [x, o[id]]), y: now[id], color, width, name });
        twoGraphs(gr, w, h, size, { x0, x1: x0 + wide, xs, xName: '시간 (ms)', now: clockT ? t * 1e3 : null,
          up: { name: '자기선속 (mWb)', y0: alt ? -top : 0, y1: top, pts: pts.map(([x, o]) => [x, o.flux * 1e3]), y: now.flux * 1e3, k: -now.V2 / v.n2, places: 3 },   // (V = −N ΔΦ/Δt; mWb in a ms)
          low: { name: '전압 (V)', y1: niceUp(peak * 1.04), curves: alt ? [curve('V1', '#f0a58f', 4.4, '1차'), curve('V2', '#c9a4f2', 2.2, '2차')] : [curve('V2', '#c9a4f2', 2.2, '2차')], places: alt ? undefined : 2 } });
      },
    };
    // the power now on both sides, with the greatest it reaches
    ctx.pictures.powerG = {
      key: () => { const v = vals(); return `${clockT}|${v.n1}|${v.n2}|${v.load}`; },
      paint(gr, w, h, size) {
        const v = vals(), s = acAt(clockT / AC.slow, v.n1, v.n2, v.load), pk = acAt(1 / 240, v.n1, v.n2, v.load), P = pk.V2 * pk.I2, top = [0.1, 0.3, 1, 3, 10, 30].find((x) => P <= x * 1.0001);
        const on = axes(gr, w, h, size, { x0: 0, x1: 2, y0: 0, y1: top * 1.2, xTicks: [], yTicks: [0, top / 2, top], xName: '', yName: '전력 (W) · 점선은 최댓값', pad: 1.2 }), wide = Math.min(size * 4, (on.right - on.left) * 0.24);
        [['1차 (받음)', s.V1 * s.I1, '#f0a58f'], ['2차 (내보냄)', s.V2 * s.I2, '#c9a4f2']].forEach(([name, p, color], k) => {
          const x = on.px(k + 0.5); gr.fillStyle = color; gr.fillRect(x - wide / 2, on.py(p), wide, on.bottom - on.py(p));
          gr.strokeStyle = color; gr.lineWidth = 1.4; gr.setLineDash([4, 4]); gr.strokeRect(x - wide / 2, on.py(P), wide, on.bottom - on.py(P)); gr.setLineDash([]);
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'center'; gr.fillText(name, x, on.bottom + size * 1.1); gr.fillText(`지금 ${fix(p, 2)}`, x, on.py(P) - size * 0.75);
        });
      },
    };

    // ---------- (advanced) two coils without a core: the first at x = AT1, the second along its axis ----------
    const YM = 0.62, AT1 = -0.62, pair = { from: 0, lines: null };   // from: since when the second coil has been where it is
    const pairWire = new T.TorusGeometry(X(PAIR.a), 0.008, 6, 48).rotateY(Math.PI / 2), pairCoils = [M.copper, M.copper2].map((paint) => {
      const g = new T.Group(); pairRig.add(g); add(g, cyl(0.285, 0.285, 0.32, 40, 1, true), M.card, 0, YM, 0).rotation.z = Math.PI / 2;
      const wire = new T.InstancedMesh(pairWire, paint, 20); wire.frustumCulled = false; wire.castShadow = true; wire.position.y = YM; for (let k = 0; k < 20; k++) wire.setMatrixAt(k, m4.makeTranslation((k - 9.5) * 0.015, 0, 0)); g.add(wire);
      add(g, box(0.1, YM - 0.3, 0.12), M.wood, 0, (YM - 0.3) / 2, 0); add(g, box(0.26, 0.05, 0.4), M.wood, 0, 0.025, 0); return g;
    });
    pairCoils[0].position.x = AT1; M.card.side = T.DoubleSide;
    const src1 = meter(pairRig, AT1, 0.6, '1차 전류'), out1 = meter(pairRig, 0.55, 0.6, '2차 전압'), curM = kit.arrow(INK.i, 0.014); pairRig.add(curM);
    lead(pairRig, M.red, [[AT1 - 0.1, 0.03, 0.2], [AT1 - 0.1, 0.03, 0.45]]); lead(pairRig, M.dark, [[AT1 + 0.1, 0.03, 0.2], [AT1 + 0.1, 0.03, 0.45]]);
    const pairLeads = new T.Group(); pairRig.add(pairLeads); let pairFor = 0;
    const M_OF = new Map(), mutualOf = (cm) => { if (!M_OF.has(cm)) M_OF.set(cm, mutual(cm / 100)); return M_OF.get(cm); }, pairNow = () => { const v = vals(); return pairAt(clockT / PAIR.slow, v.freqM * 1e3, mutualOf(v.gapM)); };
    function layPairLines() {   // through places of the middle with as much flux between them; worked out when first looked at
      const n = 300, a = PAIR.a; let sum = 0; const upTo = [0];
      for (let k = 0; k < n; k++) { const q = (k + 0.5) / n * a * 0.97; let b = 0; for (let i = 0; i < 40; i++) b += ringField(a, ((i + 0.5) / 40 - 0.5) * PAIR.l, q)[0]; sum += b / 40 * PAIR.N * PAIR.I * TAU * q * a * 0.97 / n; upTo.push(sum); }
      const many = Math.floor(sum / LINE_L), seeds = Array.from({ length: many }, (_, k) => { const want = (((k * 7) % many) + 0.5) * LINE_L, i = upTo.findIndex((x) => x >= want); return (i - 1 + (want - upTo[i - 1]) / (upTo[i] - upTo[i - 1])) / n * a * 0.97; });
      pair.lines = coilLines(pairRig, { a, l: PAIR.l, y: YM, seeds, far: [0.19, 0.11], way: 1, headX: 0.03 }); for (const one of pair.lines) one.g.position.x = AT1;
    }
    // whether a line of the first coil goes through the second, d (m) away
    const linked = (half, d) => { const i = half.findIndex(([x]) => x >= d); if (i < 1) return false; const [x0, q0] = half[i - 1], [x1, q1] = half[i]; return q0 + (q1 - q0) * (d - x0) / (x1 - x0) < PAIR.a; };
    function drawPair(out) {
      const v = vals(), M12 = mutualOf(v.gapM), s = pairNow(), x2 = AT1 + v.gapM / 10, many = Math.abs(s.I) * (pair.lines || (layPairLines(), pair.lines)).length;
      pairCoils[1].position.x = x2; src1.write(`${fix(s.I, 2)} A`); out1.write(`${fix(s.V, 3)} V`);
      if (x2 !== pairFor) { pairFor = x2; for (const one of [...pairLeads.children]) { one.geometry.dispose(); pairLeads.remove(one); } lead(pairLeads, M.red, [[x2 - 0.08, 0.03, 0.2], [0.45, 0.03, 0.45]]); lead(pairLeads, M.dark, [[x2 + 0.08, 0.03, 0.2], [0.65, 0.03, 0.45]]); }
      pair.lines.forEach(({ g, paint, half, heads }, k) => { const part = clamp(many - k, 0, 1); g.visible = v.linesM && part > 0.01; paint.opacity = part * (linked(half, v.gapM / 100) ? 0.95 : 0.25); for (const one of heads) one.quaternion.copy(one.userData.aim[s.I < 0 ? 1 : 0]); });
      setArrow(curM, V3(AT1, YM + (s.I > 0 ? 1 : -1) * Math.abs(s.I) * 0.1, X(PAIR.a) + 0.03), V3(0, -1, 0), v.flow ? s.I * 0.2 : 0);   // (1 cm: 0.5 A; in front, for a field toward the second coil, it runs down)
      name(L.n1, true, V3(AT1, YM + 0.36, 0), '1차 코일'); name(L.n2, true, V3(x2, YM + 0.36, 0), `2차 코일 · ${fix(v.gapM, 1)} cm${flow.hint('끌어 옮기기')}`);
      ctx.key([...(v.flow ? [{ color: INK.i, name: '1차 전류 (1 cm에 0.5 A)', edge: '#f3eedf' }] : []), ...(v.linesM ? [{ color: INK.line, name: '자기력선 (선 하나에 0.25 μWb, 진한 것은 2차 코일을 지남)', edge: '#f3eedf' }] : [])]);
      out.push(`1차 전류 ${sub('I', 1)} ${fix(s.I, 2)} A`, `전류의 변화율 ${minus(comma(s.rate))} A/s`, `상호 인덕턴스 ${it('M')} ${fix(M12 * 1e6, 1)} μH`, `<span style="color: ${GOLD}">2차 전압 −${it('M')} Δ${sub('I', 1)}/Δ${it('t')} = ${fix(s.V, 3)} V</span>`);
    }
    ctx.pictures.pairG = {
      key: () => { const v = vals(); return `${clockT}|${pair.from}|${v.gapM}|${v.freqM}|${v.tangent}`; },
      paint(gr, w, h, size) {
        const v = vals(), f = v.freqM * 1e3, M12 = mutualOf(v.gapM), t = clockT / PAIR.slow, s = pairNow(), wide = 3e-3, x0 = Math.max(0, t - wide * 0.75), a = Math.max(x0, pair.from / PAIR.slow), xs = []; for (let x = Math.ceil(x0 * 1e3 - 1e-9); x <= x0 * 1e3 + 3 + 1e-9; x++) xs.push(x);
        const at = [a, t]; for (let k = Math.ceil((a * f - 0.25) * 2); (k / 2 + 0.25) / f < t; k++) if ((k / 2 + 0.25) / f > a) at.push((k / 2 + 0.25) / f); at.sort((p, q) => p - q);   // (where the current turns)
        const amp = [], volts = []; if (clockT) at.forEach((x, k) => { amp.push([x * 1e3, pairAt(x, f, M12).I]); if (k) { const V = pairAt((at[k - 1] + x) / 2, f, M12).V; volts.push([at[k - 1] * 1e3, V], [x * 1e3, V]); } });
        twoGraphs(gr, w, h, size, { x0: x0 * 1e3, x1: x0 * 1e3 + 3, xs, xName: '시간 (ms)', now: clockT ? t * 1e3 : null,
          up: { name: '1차 전류 (A)', y0: -1, y1: 1, pts: amp, y: s.I, k: s.rate / 1e3 }, low: { name: '2차 전압 (V)', y1: niceUp(4 * f * M12 * 1.04), curves: [{ pts: volts, y: s.V, color: '#c9a4f2' }], places: 3 } });
      },
    };
    ctx.pictures.mutG = {
      key: () => `${vals().gapM}`,
      paint(gr, w, h, size) {
        const v = vals(), on = axes(gr, w, h, size, { x0: 3, x1: 15, y0: 0, y1: 500, xTicks: [3, 6, 9, 12, 15], yTicks: [0, 250, 500], xName: '거리 (cm)', yName: '상호 인덕턴스 (μH)', pad: 1.2, read: { y: 1 } });
        line(gr, Array.from({ length: 23 }, (_, k) => [4 + k / 2, mutualOf(4 + k / 2) * 1e6]), on.px, on.py, '#c9a4f2', 2.2); dot(gr, on.px(v.gapM), on.py(mutualOf(v.gapM) * 1e6), size * 0.3, GOLD);
      },
    };

    // ====================================== 3. the inductor ======================================
    const indG = rigs.induct, YL = 0.62;
    const sol = new T.InstancedMesh(new T.TorusGeometry(0.252, 0.007, 6, 40).rotateY(Math.PI / 2), M.copper, 100); sol.frustumCulled = false; sol.castShadow = true; sol.position.y = YL; indG.add(sol);
    add(indG, cyl(0.236, 0.236, 2.04, 40), M.card, 0, YL, 0).rotation.z = Math.PI / 2; for (const x of [-1.03, 1.03]) { add(indG, cyl(0.3, 0.3, 0.05, 40), M.wood, x, YL, 0).rotation.z = Math.PI / 2; add(indG, box(0.1, YL - 0.26, 0.4), M.wood, x, (YL - 0.26) / 2, 0); }
    let woundL = 0;
    function windL(n) { if (n === woundL) return; woundL = n; const c = n / 10; for (let k = 0; k < c; k++) sol.setMatrixAt(k, m4.makeTranslation((k + 0.5) / c * 1.98 - 0.99, 0, 0)); sol.count = c; sol.instanceMatrix.needsUpdate = true; }
    const cell = new T.Group(); cell.position.set(-0.75, 0, 0.62); indG.add(cell); add(cell, box(0.6, 0.06, 0.3), M.wood, 0, 0.03, 0); add(cell, cyl(0.09, 0.09, 0.4, 24), M.dark, -0.04, 0.15, 0).rotation.z = Math.PI / 2; add(cell, cyl(0.091, 0.091, 0.1, 24), M.gold, 0.18, 0.15, 0).rotation.z = Math.PI / 2; add(cell, cyl(0.03, 0.03, 0.05, 12), M.steel, 0.25, 0.15, 0).rotation.z = Math.PI / 2;
    const swL = twoWay(indG, 0, 0.62), amm = meter(indG, 0.8, 0.62, '전류');
    lead(indG, M.red, [[-0.45, 0.02, 0.62], [-0.25, 0.02, 0.62]]); lead(indG, M.red, [[0.25, 0.02, 0.62], [0.58, 0.02, 0.62]]); lead(indG, M.red, [[1.02, 0.02, 0.62], [1.25, 0.02, 0.62], [1.25, 0.02, 0.2], [1.0, YL - 0.25, 0]]); lead(indG, M.dark, [[-1.05, 0.02, 0.62], [-1.25, 0.02, 0.62], [-1.25, 0.02, 0.2], [-1.0, YL - 0.25, 0]]);
    const curL = kit.arrow(INK.i, 0.012), emfL = kit.arrow(INK.emf, 0.012); indG.add(curL, emfL);
    // the lines of its field: one for every 0.25 μWb through a turn, evenly over the coil's middle; the last one paler by the part left
    // over. They leave by the left end (as in the textbook's figure). Worked out when first looked at.
    const linesL = [], fluxL = (i, n) => MU0 * n * i * IND.A / IND.l;
    function layLinesL() {
      const most = Math.ceil(fluxL(IND.V / IND.R, 1000) / LINE_L), a = Math.sqrt(IND.A / Math.PI);
      linesL.push(...coilLines(indG, { a, l: IND.l, y: YL, seeds: Array.from({ length: most }, (_, k) => a * 0.94 * Math.sqrt((((k * 7) % most) + 0.5) / most)), far: [0.18, 0.09], way: -1, headX: 0.118 }));
    }
    const ind = { i: 0, on: false, since: Infinity, from: 0, ran: false, past: null }, ohms = (on) => vals().resL + (on ? 0 : vals().gapR), tauL = (on = ind.on) => selfL(vals().turnsL) / ohms(on);   // ohms: what the current runs through (taken off the battery, the resistor added as well)
    const goalL = (on) => (on ? IND.V / vals().resL : 0), emfAt = (i, on) => i * ohms(on) - (on ? IND.V : 0);   // (−L Δi/Δt = iR − V)
    // (advanced) the resistor the current has to go through once the battery is taken out
    const addRig = new T.Group(); indG.add(addRig); resist(addRig, 0, 1.02); lead(addRig, M.dark, [[0.17, 0.05, 0.72], [0.4, 0.02, 0.8], [0.4, 0.05, 1.02], [0.2, 0.05, 1.02]]); lead(addRig, M.dark, [[-0.2, 0.05, 1.02], [-1.15, 0.02, 1.02], [-1.15, 0.02, 0.62]]);
    function drawInd(out) {
      const v = vals(), emf = emfAt(ind.i, ind.on), L1 = selfL(v.turnsL), XX = V3(1, 0, 0), unitE = v.gapR ? Math.max(2, unitOf(goalL(true) * ohms(false))) : 2; addRig.visible = v.gapR > 0;
      windL(v.turnsL); swL.set(ind.on); amm.write(`${fix(ind.i * 1e3, 0)} mA`);
      if (v.linesL && !linesL.length) layLinesL(); const many = fluxL(ind.i, v.turnsL) / LINE_L; linesL.forEach(({ g, paint }, k) => { paint.opacity = 0.8 * clamp(many - k, 0, 1); g.visible = v.linesL && paint.opacity > 0.01; });
      // the current runs from the battery's + through the switch and the meter, and through the coil from right to left
      setArrow(curL, V3(0.45, YL + 0.37, 0), XX, v.flow ? -ind.i : 0); setArrow(emfL, V3(0.45, YL + 0.49, 0), XX, v.emf ? -emf * 0.1 / unitE : 0);   // (1 cm: 0.1 A; 2 V, or more with a resistor added)
      name(L.coil, true, V3(-0.55, YL + 0.3, 0), `인덕터 ${v.turnsL}회 · ${fix(L1 * 1e3, 2)} mH${flow.hint('누르기')}`);
      name(L.sw, true, V3(0, 0.44, 0.62), ind.on ? `스위치: 전원에 이음${flow.hint('누르기')}` : `스위치: 전원을 뗌 (${v.gapR ? `${v.gapR} Ω을 거침` : '회로는 닫힘'})${flow.hint('누르기')}`);
      if (v.gapR) name(L.load, true, V3(0, 0, 1.14), `더해지는 저항 ${v.gapR} Ω${flow.hint('누르기')}`);
      ctx.key([...(v.flow ? [{ color: INK.i, name: '전류 (1 cm에 100 mA)', edge: '#f3eedf' }] : []), ...(v.emf ? [{ color: INK.emf, name: `유도 기전력 (1 cm에 ${unitE} V)`, edge: '#f3eedf' }] : []), ...(v.linesL ? [{ color: INK.line, name: '자기력선 (선 하나에 0.25 μWb)', edge: '#f3eedf' }] : [])]);
      out.push(`전류 ${it('I')} ${fix(ind.i * 1e3, 0)} mA`, `<span style="color: ${GOLD}">유도 기전력 ${fix(emf, 2)} V</span>${Math.abs(emf) < 0.005 ? '' : emf < 0 ? ' (전류와 반대 방향)' : ' (전류와 같은 방향)'}`, `전류의 변화율 ${comma(-emf / L1)} A/s`, ...(ctx.advanced ? [`${it('L')} = μ₀${it('N')}²${it('A')}/${it('l')} = 4π×10⁻⁷ × ${v.turnsL}² × 0.002 / 0.2 = ${fix(L1 * 1e3, 2)} mH`, `시간 상수 ${it('L')}/${it('R')} = ${fix(L1 * 1e3, 2)} mH ÷ ${ohms(ind.on || !ind.ran)} Ω = ${tauText(ind.on || !ind.ran)} ms`] : [`인덕턴스 ${it('L')} ${fix(L1 * 1e3, 2)} mH`]));
    }
    const tauText = (on) => fix(Number(fix(selfL(vals().turnsL) * 1e3, 2)) / ohms(on), 3);   // (ms, from the inductance as it is written)
    // its graphs, from the formulas: since the switch was pressed, after what it did before that (put to the battery, then taken off: one picture)
    const beginL = () => (ind.past ? ind.past.len : 0);
    ctx.pictures.indG = {
      key: () => { const v = vals(); return `${clockT}|${ind.on}${ind.from}|${ind.past && ind.past.len}|${v.turnsL}${v.tangent}${v.noL}${v.tauOn}${v.resL}|${v.gapR}|${ctx.advanced}`; },
      paint(gr, w, h, size) {
        const v = vals(), begin = beginL(), t = clockT / IND.slow, parts = ind.ran ? [...(ind.past ? [{ ...ind.past, at: 0 }] : []), { from: ind.from, on: ind.on, at: begin, len: t - begin }] : [];
        const cur = [], emf = [], bare = []; for (const q of parts) {
          const to = goalL(q.on), tau = tauL(q.on); for (let k = 0; k <= 160; k++) { const u = q.len * (k / 160) ** 2, i = to + (q.from - to) * Math.exp(-u / tau), x = (q.at + u) * 1e3; cur.push([x, i * 1e3]); emf.push([x, emfAt(i, q.on)]); }
          bare.push([q.at * 1e3, goalL(!q.on) * 1e3], [q.at * 1e3, to * 1e3], [(q.at + q.len) * 1e3, to * 1e3]);
        }
        const now = emfAt(ind.i, ind.on), beside = v.noL ? [{ pts: bare, color: '#e9dcc0' }] : [];
        if (ctx.advanced && v.tauOn && ind.ran) { const to = goalL(ind.on), i = (to + (ind.from - to) / Math.E) * 1e3, x = (begin + tauL()) * 1e3; beside.push({ pts: [[begin * 1e3, i], [x, i], [x, 0]], color: '#9fd6a8', read: false }); }   // (where it is one time constant after the switch)
        twoGraphs(gr, w, h, size, { x0: 0, x1: 10, xs: [0, 2, 4, 6, 8, 10], xName: '시간 (ms)', now: ind.ran ? t * 1e3 : null,
          up: { name: v.noL ? '전류 (mA) · 점선은 인덕터가 없을 때' : '전류 (mA)', y0: 0, y1: 400, pts: cur, beside, y: ind.i * 1e3, k: -now / selfL(v.turnsL), places: 0 },   // (A/s: mA in a ms)
          low: { name: '유도 기전력 (V)', y1: v.gapR ? niceUp(goalL(true) * ohms(false) * 1.04) : 8, curves: [{ pts: emf, y: now, color: '#c9a4f2' }], places: 2 } });
      },
    };

    // ====================================== 4. the brake ======================================
    const brakeG = rigs.brake, PIVOT = 3.25, YP = PIVOT - X(PLATE.L);
    for (const x of [-0.75, 0.75]) { add(brakeG, cyl(0.045, 0.045, PIVOT + 0.1, 12), M.steel, x, (PIVOT + 0.1) / 2, -0.75); add(brakeG, box(0.3, 0.06, 0.5), M.dark, x, 0.03, -0.75); }
    add(brakeG, box(1.6, 0.07, 0.07), M.steel, 0, PIVOT + 0.08, -0.75); add(brakeG, box(0.07, 0.07, 0.85), M.steel, 0, PIVOT + 0.08, -0.36); add(brakeG, cyl(0.03, 0.03, 0.3, 14), M.dark, 0, PIVOT, 0).rotation.x = Math.PI / 2;
    const discGeo = cyl(X(DISC.r), X(DISC.r), X(DISC.t), 40).rotateX(Math.PI / 2), frontPaint = new T.MeshStandardMaterial({ color: 0x2a5fd0, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false });
    const zMag = X(GAP / 2 + DISC.t / 2); add(brakeG, discGeo, M.red, 0, YP, -zMag); add(brakeG, discGeo, frontPaint, 0, YP, zMag, false);
    add(brakeG, box(0.1, YP - 0.05, 0.05), M.iron, 0, (YP - 0.05) / 2, -zMag - 0.05); add(brakeG, box(0.1, YP - 0.13, 0.04), M.iron, 0, (YP - 0.13) / 2, zMag); add(brakeG, box(0.5, 0.05, 0.5), M.iron, 0, 0.025, 0);
    const swing = new T.Group(); swing.position.y = PIVOT; brakeG.add(swing); const plateAt = -X(PLATE.L);
    add(swing, cyl(0.014, 0.014, X(PLATE.L - PLATE.H / 2), 10), M.steel, 0, plateAt / 2 + X(PLATE.H) / 4, 0);
    const platePaint = M.alu.clone(), PAINTS = { al: M.alu.color.clone(), cu: new T.Color(0xe0a070) };
    const plates = Object.fromEntries(['none', 'plate', 'closed', 'open'].map((kind) => {
      const g = new T.Group(), paint = kind === 'none' ? M.card : platePaint, W = X(PLATE.W), H = X(PLATE.H), d = X(PLATE.d), bar = X(PLATE.bar); g.position.y = plateAt; swing.add(g);
      if (kind === 'none' || kind === 'plate') add(g, box(W, H, d), paint, 0, 0, 0);
      else {   // the solid strips, as isMetal says
        add(g, box(W, bar, d), paint, 0, (H - bar) / 2, 0); if (kind === 'closed') add(g, box(W, bar, d), paint, 0, -(H - bar) / 2, 0);
        const low = kind === 'closed' ? bar : 0, tall1 = H - bar - low, y = (low - bar) / 2, p = X(PLATE.pitch), s = X(PLATE.slot); let from = -W / 2;
        for (let k = -4; k <= 5; k++) { const to = k === 5 ? W / 2 : k * p - s / 2; add(g, box(to - from, tall1, d), paint, (to + from) / 2, y, 0); from = k * p + s / 2; }
      }
      return [kind, g];
    }));
    const pend = { th: 0, w: 0, heat: 0, rub: 0, still: false, going: false, side: -1 }, eddies = {};
    const eddyOf = () => { const kind = vals().plate; return kind === 'none' ? null : (eddies[kind] = eddies[kind] || createEddy(kind)); }, ready = () => { const e = eddyOf(); return !e || e.ready; };
    const strong = () => STRONG[vals().magnets], sheet = () => METALS[vals().metal].sigma * vals().thick * 1e-3 / (PLATE.sigma * PLATE.d);   // sheet: σd over that of the plate worked out (the currents and the force go as it, exactly)
    const gain = () => strong() ** 2 * sheet(), kMid = () => (ready() ? dragAt(eddyOf(), 0) * gain() : 0);   // kMid: the force with the plate's middle between the magnets, for 1 m/s (N·s/m)
    let wantPlay = false;
    function hang() { Object.assign(pend, { th: pend.side * vals().start * TAU / 360, w: 0, heat: 0, rub: 0, still: false, going: false }); wantPlay = false; moved = true; }
    // what each run did, for the graph: the last one of every plate, as long as they are let go alike; [seconds, angle in degrees, + on the side let go from]
    const runs = {}; let runFor = '';
    const runKey = () => `${vals().start}|${vals().magnets}|${vals().metal}|${vals().thick}`, freshRun = () => { if (runKey() !== runFor) { runFor = runKey(); for (const k of Object.keys(runs)) delete runs[k]; } return (runs[vals().plate] = { pts: [[0, vals().start]], still: false }); };
    const degNow = () => pend.th * pend.side * 360 / TAU, forceNow = () => -dragAt(eddyOf(), PLATE.L * pend.th) * gain() * PLATE.L * pend.w;   // (N, along the swing)
    const arrowV = kit.arrow(INK.v, 0.013), arrowF = kit.arrow(INK.f, 0.013); swing.add(arrowV, arrowF);
    // the eddy currents: the lines ψ = ±Δ/2, ±3Δ/2, … — between two of them runs Δ amperes; as thin bands lying on the plate
    let bandRoom = 0, bandPos = null; const bandGeo = new T.BufferGeometry(), eddyPaint = new T.MeshBasicMaterial({ color: INK.eddy, side: T.DoubleSide, depthTest: false, transparent: true });
    const bands = new T.Mesh(bandGeo, eddyPaint); bands.frustumCulled = false; bands.renderOrder = 8; bands.position.set(0, plateAt, 0.012); swing.add(bands);
    const heads = new T.InstancedMesh(new T.ConeGeometry(0.016, 0.05, 8), eddyPaint, 200); heads.frustumCulled = false; heads.renderOrder = 9; bands.add(heads);
    const shape = new Float32Array((GRID.nx + 1) * (GRID.ny + 1)); let count = 0;
    function drawEddy() {
      const e = eddyOf(), x = PLATE.L * pend.th, u = PLATE.L * pend.w, q = Math.abs(x) / GRID.dx, i0 = Math.floor(q); count = 0;
      bands.visible = Boolean(vals().eddy && e && e.ready && i0 < GRID.places - 1 && Math.abs(u) > 1e-4); if (!bands.visible) return;
      const { nx, ny, h } = GRID, W1 = nx + 1, a = e.psi[i0], b = e.psi[i0 + 1], f = q - i0, k = strong() * sheet() * u * (x < 0 ? -1 : 1), step = Number(vals().eddyStep.slice(1));   // (on the other side: the mirror image, turning the other way)
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const n = i + j * W1, m = (x < 0 ? nx - i : i) + j * W1; shape[n] = (a[m] + (b[m] - a[m]) * f) * k; }
      const seg = [], tips = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const n = i + j * W1, c = [shape[n], shape[n + 1], shape[n + 1 + W1], shape[n + W1]], lo = Math.min(...c), hi = Math.max(...c);
        for (let l = Math.ceil(lo / step - 0.5); (l + 0.5) * step < hi; l++) {
          const at = (l + 0.5) * step, cut = []; if (at <= lo) continue;
          [[0, 1, 0, 0, 1, 0], [1, 2, 1, 0, 0, 1], [3, 2, 0, 1, 1, 0], [0, 3, 0, 0, 0, 1]].forEach(([p, r, ox, oy, dx, dy]) => { if ((c[p] < at) !== (c[r] < at)) { const t = (at - c[p]) / (c[r] - c[p]); cut.push([(i + ox + dx * t) * h - PLATE.W / 2, (j + oy + dy * t) * h - PLATE.H / 2]); } });
          for (let s = 0; s + 1 < cut.length; s += 2) { seg.push([cut[s], cut[s + 1]]); if (j === ny / 2) tips.push([cut[s], shape[n + 1] < shape[n] ? 1 : -1]); }
        }
      }
      if (!bandPos || seg.length > bandRoom) { bandRoom = Math.max(4000, Math.ceil(seg.length * 1.25)); bandGeo.dispose(); bandPos = new Float32Array(bandRoom * 18); bandGeo.setAttribute('position', new T.BufferAttribute(bandPos, 3)); }
      const wide = 0.0035;
      for (const [p, r] of seg) {
        const dx = r[0] - p[0], dy = r[1] - p[1], d = Math.hypot(dx, dy) || 1, ox = -dy / d * wide, oy = dx / d * wide, ex = dx / d * wide * 0.6, ey = dy / d * wide * 0.6, x1 = X(p[0]) - ex, y1 = X(p[1]) - ey, x2 = X(r[0]) + ex, y2 = X(r[1]) + ey;
        bandPos.set([x1 - ox, y1 - oy, 0, x1 + ox, y1 + oy, 0, x2 - ox, y2 - oy, 0, x2 - ox, y2 - oy, 0, x1 + ox, y1 + oy, 0, x2 + ox, y2 + oy, 0], count++ * 18);
      }
      bandGeo.setDrawRange(0, count * 6); bandGeo.attributes.position.needsUpdate = true;
      const n = Math.min(200, tips.length); for (let k2 = 0; k2 < n; k2++) { const [[tx, ty], up] = tips[k2]; q4.set(0, 0, up > 0 ? 0 : 1, up > 0 ? 1 : 0); heads.setMatrixAt(k2, m4.compose(p3.set(X(tx), X(ty), 0), q4, s3.setScalar(tips.length > 14 ? 0.6 : 1))); }
      heads.count = n; heads.instanceMatrix.needsUpdate = true;
    }
    const PLATES = { none: '비금속판', plate: '금속판', closed: '닫힌 빗살 금속판', open: '열린 빗살 금속판' };
    function drawBrake(out) {
      const v = vals(); swing.rotation.z = pend.th; for (const [kind, g] of Object.entries(plates)) g.visible = kind === v.plate; plates[v.plate].scale.z = v.plate === 'none' ? 1 : v.thick / 2; platePaint.color.copy(PAINTS[v.metal]); drawEddy();
      const at = V3(X(PLATE.L) * Math.sin(pend.th), PIVOT - X(PLATE.L) * Math.cos(pend.th), 0), force = ready() ? forceNow() : 0, XX = V3(1, 0, 0);
      setArrow(arrowV, V3(0, plateAt + 0.5, 0.05), XX, v.force ? PLATE.L * pend.w * 0.2 : 0); setArrow(arrowF, V3(0, plateAt + 0.36, 0.05), XX, v.force ? force : 0);   // (1 cm: 0.5 m/s, 0.1 N)
      name(L.plate, true, at.clone().multiplyScalar(0.5).add(V3(0, PIVOT / 2, 0)), `${PLATES[v.plate]}${ctx.advanced && v.plate !== 'none' ? ` · ${METALS[v.metal].name} ${fix(v.thick, 1)} mm` : ''}${pend.going && !pend.still ? '' : flow.hint('끌어 올리기')}`);
      name(L.magnet, true, V3(0, 0, 0.3), '자석 (앞의 것은 비쳐 보이게 그림)');
      ctx.key([...(v.eddy ? [{ color: INK.eddy, name: `맴돌이 전류 (선 하나에 ${v.eddyStep.slice(1)} A)`, edge: '#f3eedf' }] : []), ...(v.force ? [{ color: INK.v, name: '속도 (1 cm에 0.5 m/s)', edge: '#f3eedf' }, { color: INK.f, name: '자기력 (1 cm에 0.1 N)', edge: '#f3eedf' }] : [])]);
      if (!ready()) out.push('판에 흐르는 전류를 계산하고 있습니다');
      out.push(`각 ${fix(Math.abs(pend.th) * 360 / TAU, 1)}°, 빠르기 ${fix(Math.abs(pend.w) * PLATE.L, 2)} m/s`, `판이 받는 자기력 ${fix(Math.abs(force), 3)} N`, `역학적 에너지 ${fix(swingE(pend) * 1e3, 1)} mJ`, `<span style="color: ${GOLD}">맴돌이 전류가 낸 열 ${fix(pend.heat * 1e3, 1)} mJ</span>`, `마찰로 생긴 열 ${fix(pend.rub * 1e3, 1)} mJ`, ...(ctx.advanced && ready() ? [`가운데를 1 m/s로 지날 때 자기력 ${fix(kMid(), 3)} N`] : []));
    }

    // (advanced) the force each time the plate's middle passes between the magnets, against its speed: the last three arrangements
    const tries = [], tryName = () => { const v = vals(); return `${{ none: '비금속', plate: '금속', closed: '닫힌 빗살', open: '열린 빗살' }[v.plate]}${v.plate === 'none' ? '' : ` ${METALS[v.metal].name} ${fix(v.thick, 1)} mm`}, ${fix(B_MID * strong(), 3)} T`; };
    function passed(w) {
      if (!ctx.advanced) return; const v = vals(), id = v.plate === 'none' ? 'none' : `${v.plate}|${v.metal}|${v.thick}`, u = Math.abs(w) * PLATE.L; const old = tries.findIndex((q) => q.id === id && q.magnets === v.magnets);
      const one = old < 0 ? { id, magnets: v.magnets, name: tryName(), k: kMid(), pts: [] } : tries.splice(old, 1)[0], near2 = tries.slice(-2).map((q) => q.color);
      if (!one.color || near2.includes(one.color)) one.color = ['#8fb8f5', '#f0a58f', '#9fd6a8'].find((c) => !near2.includes(c)); tries.push(one);   // (the one being swung last, so it is always drawn)
      one.pts.push([u, one.k * u]); if (one.pts.length > 60) one.pts.shift();
      if (v.magQ && !answers.magQ && !due && v.plate !== 'none' && tries.some((q) => q.id === id && [0.5, 2].includes(STRONG[q.magnets] / STRONG[v.magnets]))) due = { id: 'magQ', answer: 'four' };
    }
    ctx.pictures.passG = {
      key: () => `${tries.map((q) => q.id + q.magnets + q.color + q.pts.length + q.pts.at(-1)[0]).join()}|${tryName()}`,
      paint(gr, w, h, size) {
        const list = tries.slice(-3), most = Math.max(0.05, ...list.flatMap((q) => q.pts.map((x) => x[1]))), down = size * 1.15 * Math.max(1, list.length);
        gr.textAlign = 'left'; if (!list.length) { gr.fillStyle = '#f3eedf'; gr.fillText('판을 놓으면 지날 때마다 점을 찍습니다', 0, size * 0.75); } list.forEach((q, k) => { gr.fillStyle = q.color; gr.fillText(q.name, 0, size * (0.75 + 1.15 * k)); });
        gr.save(); gr.translate(0, down); const top = niceUp(most * 1.04), on = axes(gr, w, h - down, size, { x0: 0, x1: 1.2, y0: 0, y1: top, xTicks: [0, 0.4, 0.8, 1.2], yTicks: [0, top / 2, top], xName: '빠르기 (m/s)', yName: '자기력 (N)', pad: 1.2, read: { x: 2, y: 3 } });
        for (const q of list) { const far = Math.max(...q.pts.map((x) => x[0])); line(gr, [[0, 0], [far, q.k * far]], on.px, on.py, q.color, 1.2, [4, 4]); for (const [u, f] of q.pts) dot(gr, on.px(u), on.py(f), size * 0.22, q.color); }
        gr.restore();
      },
    };

    const SHOWN = { none: ['비금속', '#e9dcc0'], plate: ['금속', '#8fb8f5'], closed: ['닫힌 빗살', '#9fd6a8'], open: ['열린 빗살', '#f0a58f'] };
    ctx.pictures.swingG = {
      key: () => `${clockT}|${pend.th}|${vals().plate}|${runFor}|${runKey()}|${Object.keys(runs).join()}`,
      paint(gr, w, h, size) {
        const v = vals(), list = (runFor === runKey() ? Object.entries(runs) : []).filter(([kind, one]) => kind === v.plate || one.pts.length > 1).sort(([a], [b]) => (a === v.plate) - (b === v.plate)), most = Math.max(0, ...list.map(([, one]) => one.pts.at(-1)[0])), x1 = [5, 10, 20, 30].find((x) => most <= x) || Math.ceil(most / 10) * 10, down = size * 1.15;
        let x = 0; gr.textAlign = 'left'; for (const kind of Object.keys(SHOWN)) if (list.some(([k]) => k === kind)) { gr.fillStyle = SHOWN[kind][1]; gr.fillText(SHOWN[kind][0], x, size * 0.75); x += gr.measureText(SHOWN[kind][0]).width + size * 0.6; }
        gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1, y0: -40, y1: 40, xTicks: [0, 1, 2, 3, 4, 5].map((k) => k * x1 / 5), yTicks: [-40, -20, 0, 20, 40], fy: (y) => minus(tidy(y)), xName: '시간 (s)', yName: '각 (°)', pad: 1.2 });
        for (const [kind, one] of list) { gr.globalAlpha = kind === v.plate ? 1 : 0.55; line(gr, one.pts, on.px, on.py, SHOWN[kind][1], kind === v.plate ? 2.2 : 1.5); } gr.globalAlpha = 1;
        dot(gr, on.px(pend.going ? runs[v.plate].pts.at(-1)[0] : 0), on.py(degNow()), size * 0.3, GOLD); gr.restore();
      },
    };
    // where the energy it was let go with is now
    ctx.pictures.heatG = {
      key: () => `${clockT}|${pend.th}|${pend.heat}|${vals().start}`,
      paint(gr, w, h, size) {
        const E0 = PLATE.m * G * PLATE.L * (1 - Math.cos(vals().start * TAU / 360)) * 1e3, top = E0 <= 20 ? 20 : 40, on = axes(gr, w, h, size, { x0: 0, x1: 3, y0: 0, y1: top * 1.2, xTicks: [], yTicks: [0, top / 2, top], xName: '', yName: '에너지 (mJ) · 점선은 처음', pad: 1.2 }), wide = Math.min(size * 3, (on.right - on.left) * 0.2);
        [[['역학적', '에너지'], swingE(pend) * 1e3, '#8fb8f5'], [['맴돌이', '전류의 열'], pend.heat * 1e3, '#f0a58f'], [['마찰', '열'], pend.rub * 1e3, '#e9dcc0']].forEach(([names, e, color], k) => {
          const x = on.px(k + 0.5); gr.fillStyle = color; gr.fillRect(x - wide / 2, on.py(e), wide, on.bottom - on.py(e));
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'center'; names.forEach((name, n) => gr.fillText(name, x, on.bottom + size * (1.05 + n * 1.1))); gr.fillText(fix(e, 1), x, on.py(e) - size * 0.75);
        });
        line(gr, [[0, E0], [3, E0]], on.px, on.py, 'rgba(243,238,223,0.7)', 1.4, [4, 4]);
      },
    };

    // ====================================== time ======================================
    const DONE = 7;   // time constants after which a current has settled
    let clockT = 0;
    // a switch pressed: the clock and the graphs count from there
    // (the inductor's clock goes on from what is still shown of the time before)
    const runL = () => (!ind.on && vals().gapR ? Math.min(IND.run, 10 * tauL()) : IND.run);   // how long the inductor is watched (s); with a resistor added it is over far sooner
    function flip(one) {
      if (one === ind) { ind.past = ind.ran ? { from: ind.from, on: ind.on, len: ind.since < Infinity ? ind.since : ind.len } : null; ind.ran = true; }
      one.from = one === dc ? dc.im : ind.i; one.on = !one.on; one.since = 0; return one === ind ? beginL() * IND.slow : 0;
    }
    function press(one) { clockT = flip(one); ctx.seek(clockT); moved = true; ctx.setPlaying(true); }
    // a single step asked for with nothing under way: the switch first, as the play button does; the time it starts from, else null
    function stepped(one, dt) { if (one.since < Infinity) return null; const from = flip(one); ctx.seek(from + dt); return from; }
    function settleOne(one, dt, tau, slow, to, key) {   // one current moved on toward `to`; stops the clock on the moment it has settled
      const end = one === ind ? runL() : DONE * tau, left = Math.min(dt / slow, end - one.since); if (left <= 0) return;
      one[key] = to + (one[key] - to) * Math.exp(-left / tau); one.since += left;
      if (one.since >= end * (1 - 1e-9)) { one[key] = to; one.len = end; one.since = Infinity; if (one === dc && dc.on && vals().dcQ && !answers.dcQ) due = { id: 'dcQ', answer: 'brief' }; if (one === ind && ind.on) seenL(); if (one === ind && !ind.on && vals().gapR && vals().openQ && !answers.openQ && ctx.advanced && ind.from > goalL(true) * 0.99) due = { id: 'openQ', answer: 'more' }; const at = clockT + left * slow; ctx.setPlaying(false); clockT = at; ctx.seek(at); }
    }
    // the plate of metal has stopped, and every other has gone on for longer; a plate that conducts has gone in between the magnets and out
    const turned0 = () => { const x = degNow() * TAU / 360 * PLATE.L; return x < -0.035 || (x < -0.004 && Math.abs(pend.w) < 0.05); };   // (a strongly braked plate hardly comes out)
    function seenB() {
      const v = vals(), first = runs.plate, long = (kind) => (runs[kind] ? runs[kind].pts.at(-1)[0] : 0);
      if (due) return;
      if (v.turnQ && !answers.turnQ && v.plate !== 'none' && turned0()) due = { id: 'turnQ', answer: 'other' };
      else if (v.plateQ && !answers.plateQ && first && first.still && ['none', 'closed', 'open'].every((kind) => long(kind) > long('plate'))) due = { id: 'plateQ', answer: 'plate' };
    }
    const ranL = new Set();   // the turns with which the current has been seen to grow
    function seenL() {
      const v = vals(); ranL.add(v.turnsL);
      if (v.sameQ && !answers.sameQ) due = { id: 'sameQ', answer: 'same' }; else if (v.moreQ && !answers.moreQ && ranL.size > 1) due = { id: 'moreQ', answer: 'slow' };
    }
    ctx.on('tick', (t, dt) => {
      let before = clockT; clockT = t; moved = true; if (!dt) return; const v = vals(), one = isDC(v) ? dc : isCoilL(v) ? ind : null;
      if (one) { const from = stepped(one, dt); if (from !== null) { before = from; t = from + dt; } }
      if (isSpin(v)) {
        if (!spin.log.length) logSpin();
        for (let left = dt; left > 1e-12;) { const h = Math.min(left, 1 / 120); left -= h; const spare = spinStep(h, v); if (spare !== null) { const at = t - left - spare; ctx.setPlaying(false); clockT = at; ctx.seek(at); break; } }   // (a point of the graphs at least every 1/120 s)
      } else if (isDC(v)) { clockT = before; settleOne(dc, dt, dcTau(v.n1, v.n2, v.load), DC.slow, dc.on ? DC.E / DC.r : 0, 'im'); if (dc.since < Infinity) clockT = t; }
      else if (isApart(v)) { if (v.shapeQ && !answers.shapeQ && !due && clockT - pair.from >= PAIR.slow / (v.freqM * 1e3)) due = { id: 'shapeQ', answer: 'square' }; }
      else if (isAC(v)) { if (vals().powQ && !answers.powQ && !due && v.n2 === 2 * v.n1 && roundAC()) due = { id: 'powQ', answer: 'same' }; }
      else if (isCoilL(v)) { clockT = before; settleOne(ind, dt, tauL(), IND.slow, goalL(ind.on), 'i'); if (ind.since < Infinity) clockT = t; }
      else if (isBrake(v)) {
        if (pend.still) { ctx.setPlaying(false); clockT = before; ctx.seek(before); return; }   // (a single step asked for after it stopped)
        if (!ready()) { while (!ready()) eddyOf().step(); }   // (a single step asked for before it was worked out)
        if (!pend.going) { pend.going = true; freshRun(); } const th0 = pend.th, w0 = pend.w, over = swingOn(pend, dt, eddyOf(), Math.sqrt(gain())), run = runs[v.plate]; if (th0 * pend.th < 0) passed(w0 + (pend.w - w0) * th0 / (th0 - pend.th)); if (pend.still) { ctx.setPlaying(false); clockT = t - over; ctx.seek(clockT); }
        if (pend.still || clockT - run.pts.at(-1)[0] > 0.015) run.pts.push([clockT, degNow()]); run.still = pend.still; seenB();
      }
    });
    // one step of the turning. Stopped short, with the flux just at its greatest (for the prediction about it): the time left over; else null
    function spinStep(step, v) {
      const w = RPS(v), even = spin.hand === null && Math.abs(spin.w - w) < 1e-6, was = spin.ang; let h = step, stop = false;
      if (even && v.zeroQ && !answers.zeroQ && spin.even > 0.6 * TAU) {
        const gone = ((spin.ang % TAU) + TAU) % TAU, need = (w > 0 ? TAU - gone : gone) / Math.abs(w); if (need <= step) { h = need; stop = true; }
      }
      turnOn(spin, h, w, spin.hand); if (stop) { spin.ang = Math.round(spin.ang / TAU) * TAU; due = { id: 'zeroQ', answer: 'zero' }; }
      spin.t += h; spin.even = even ? spin.even + Math.abs(spin.ang - was) : 0; logSpin();
      if (spin.even >= TAU) {
        const key = [v.body, isMag(v) ? v.dist : v.field, isMag(v) ? v.turnsM : v.turnsG].join(); if (!rounds.some((q) => q[0] === key && q[1] === v.speed)) rounds.push([key, v.speed]);
        if (v.fastQ && !answers.fastQ && !due && rounds.some((q) => q[0] === key && (q[1] === v.speed * 2 || q[1] * 2 === v.speed))) due = { id: 'fastQ', answer: 'emf' };
        if (v.loadQ && !answers.loadQ && !due && isGen(v) && ctx.advanced && v.circuit === 'open') due = { id: 'loadQ', answer: 'none' };
      }
      return stop ? step - h : null;
    }

    // ---------- predictions and the table ----------
    let due = null;   // a prediction answered by what was just seen, told in the next picture
    const sayAt = () => (isTrans(vals()) ? V3(0.95, 1.75, 0) : isCoilL(vals()) ? V3(0.7, YL + 0.75, 0) : isBrake(vals()) ? V3(1.1, YP + 1.0, 0) : isApart(vals()) ? V3(0.4, YM + 0.6, 0) : V3(0.6, YC - 0.32, 0));
    const roundAC = () => clockT - acFrom >= AC.slow / 60 - 1e-9;   // a whole period with the coils as they are
    function tellDue() {
      const { id, answer } = due, mine = vals()[id]; due = null; if (!mine) return; answers[id] = answer;
      ctx.set(id, mine);   // (set again: an open panel is drawn with the answer marked)
      flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'}${{ zeroQ: ' (지금 자기선속이 가장 큽니다)', powQ: ' (1차와 2차의 전력이 같습니다)', dcQ: ' (전류는 흐르지만 2차 전압은 0입니다)', sameQ: ` (6 V ÷ ${vals().resL} Ω = ${fix(goalL(true) * 1e3, 0)} mA)`, openQ: ` (${fix(goalL(true) * 1e3, 0)} mA × ${ohms(false)} Ω = ${fix(goalL(true) * ohms(false), 0)} V)`, magQ: ' (자석의 세기의 제곱에 비례합니다)', moreQ: ' (인덕턴스가 클수록 천천히 변합니다)', plateQ: ' (금속판이 가장 먼저 멈춥니다)', turnQ: ' (서로 반대 방향으로 돕니다)', loadQ: ' (전류가 없으면 자기력도 없습니다)', shapeQ: ' (전류의 변화율이 일정하면 전압도 일정합니다)' }[id] || ''}`, sayAt(), 3.5);
    }
    function forget() { due = null; rounds.length = 0; tries.length = 0; ranL.clear(); runFor = ''; for (const k of Object.keys(runs)) delete runs[k]; for (const id of Object.keys(answers)) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }
    function record1() {
      const v = vals(), mag = isMag(v); if (spin.even < TAU) { flow.say('일정한 빠르기로 한 바퀴 돈 뒤에 기록해 주세요', sayAt(), 2); return; }
      const now = spinNow(), row = [mag ? '자석' : '코일', mag ? `${fix(v.dist, 1)} cm` : `${fix(v.field, 2)} T`, String(now.N), fix(v.speed, 1), mag ? `${fix(now.most * 1e6, 2)} μWb` : `${fix(now.most * 1e3, 3)} mWb`, mag ? `${fix(peakEmf() * 1e3, 3)} mV` : `${fix(peakEmf(), 3)} V`], last = ctx.tables.log1.rows.at(-1);
      ctx.tables.log1.add(row, !!last && last.join() === row.join());
    }
    function record2() {
      const v = vals(); if (!roundAC()) { flow.say('한 주기가 지난 뒤에 기록해 주세요', sayAt(), 2); return; }
      const o = acAt(1 / 240, v.n1, v.n2, v.load), row = [`${v.n1} / ${v.n2}`, String(v.load), `${upTo3(o.V1)} / ${upTo3(o.V2)}`, `${mA(o.I1)} / ${mA(o.I2)}`, `${upTo3(o.V1 * o.I1)} / ${upTo3(o.V2 * o.I2)}`], last = ctx.tables.log2.rows.at(-1);
      ctx.tables.log2.add(row, !!last && last.join() === row.join());
    }
    function record3() {
      const v = vals(); if (!ind.ran || ind.since < Infinity) { flow.say(ind.ran ? '전류가 더 변하지 않을 때 기록해 주세요' : '스위치를 누른 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [ind.on ? '이음' : '뗌', String(v.turnsL), fix(selfL(v.turnsL) * 1e3, 2), fix(emfAt(ind.from, ind.on), 2), fix(tauL() * Math.LN2 * 1e3, 3), fix(ind.i * 1e3, 0)], last = ctx.tables.log3.rows.at(-1);
      ctx.tables.log3.add(row, !!last && last.join() === row.join());
    }
    ctx.on('action', (id) => { if (id === 'rec1') record1(); if (id === 'rec2') record2(); if (id === 'rec3') record3(); if (id === 'rec4') record4(); if (id === 'rec5') record5(); if (id === 'rec6') record6(); if (id === 'rec7') record7(); if (id === 'rec8') record8(); });
    function record7() {
      const v = vals(); if (!ind.ran || ind.since < Infinity) { flow.say(ind.ran ? '전류가 더 변하지 않을 때 기록해 주세요' : '스위치를 누른 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [ind.on ? '이음' : '뗌', String(v.turnsL), String(ohms(ind.on)), fix(selfL(v.turnsL) * 1e3, 2), tauText(ind.on), fix(emfAt(ind.from, ind.on), 2)], last = ctx.tables.log7.rows.at(-1);
      ctx.tables.log7.add(row, !!last && last.join() === row.join());
    }
    function record8() {
      const v = vals(); if (!pend.still) { flow.say('판이 멈춘 뒤에 기록해 주세요', sayAt(), 2); return; }
      const bare = v.plate === 'none', row = [{ none: '비금속판', plate: '금속판', closed: '닫힌 빗살', open: '열린 빗살' }[v.plate], bare ? '–' : METALS[v.metal].name, bare ? '–' : fix(v.thick, 1), fix(B_MID * strong(), 3), fix(kMid(), 3), fix(clockT, 1)], last = ctx.tables.log8.rows.at(-1);
      ctx.tables.log8.add(row, !!last && last.join() === row.join());
    }
    function record5() {
      const v = vals(); if (spin.even < TAU) { flow.say('일정한 빠르기로 한 바퀴 돈 뒤에 기록해 주세요', sayAt(), 2); return; }
      const V = peakEmf(), off = v.circuit === 'open', all = off ? 0 : V * V / (v.loadG + v.turnsG * GEN_R), row = [`${v.turnsG}회·${fix(v.field, 2)} T`, fix(v.speed, 1), off ? '뗌' : String(v.loadG), fix(all / (v.speed * TAU) * 1e3, 2), ...shares(all, off ? 0 : all * v.loadG / (v.loadG + v.turnsG * GEN_R))], last = ctx.tables.log5.rows.at(-1);
      ctx.tables.log5.add(row, !!last && last.join() === row.join());
    }
    function record6() {
      const v = vals(), M12 = mutualOf(v.gapM), row = [fix(v.gapM, 1), fix(v.freqM, 1), comma(4e3 * v.freqM), fix(M12 * 1e6, 1), fix(M12 * 4e3 * v.freqM, 3)], last = ctx.tables.log6.rows.at(-1);
      ctx.tables.log6.add(row, !!last && last.join() === row.join());
    }
    function record4() {
      const v = vals(); if (!pend.still) { flow.say('판이 멈춘 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [{ none: '비금속판', plate: '금속판', closed: '닫힌 빗살', open: '열린 빗살' }[v.plate] + (v.plate !== 'none' && (v.metal !== 'al' || v.thick !== 2) ? ` (${METALS[v.metal].name} ${fix(v.thick, 1)} mm)` : ''), `${v.start}°`, fix(B_MID * strong(), 3), fix(clockT, 1), fix(pend.heat * 1e3, 1), fix(pend.rub * 1e3, 1)], last = ctx.tables.log4.rows.at(-1);
      ctx.tables.log4.add(row, !!last && last.join() === row.join());
    }

    function onPlay(on) {
      const v = vals(); if (!on) { wantPlay = false; return; }
      if (isDC(v) && dc.since === Infinity) press(dc); else if (isCoilL(v) && ind.since === Infinity) press(ind);   // (nothing under way: the switch is what sets it going)
      else if (isBrake(v)) {
        if (pend.still) { hang(); clockT = 0; ctx.seek(0); }
        if (!ready()) { ctx.setPlaying(false); wantPlay = true; }
      }
    }

    // ====================================== framing ======================================
    // what must stand between the bars: [middle x, middle y, half width, half height], and where from
    const FRAMES = { mag: [0.45, 0.95, 1.25, 1.05, 0.22, 1.2], gen: [0.2, 0.95, 1.3, 1.05, 0.2, 1.15], apart: [0.05, 0.5, 1.4, 1.08, 0.2, 1.2], trans: [0, 0.75, 1.8, 1.05, 0.12, 1.2], added: [0, 0.38, 1.6, 1.16, 0.12, 1.12], induct: [0, 0.5, 1.6, 0.95, 0.12, 1.15], brake: [0, 1.7, 1.75, 1.85, 0.2, 1.32] };
    function frame() {
      const v = vals(), [x, y, w, h, theta, phi] = FRAMES[isSpin(v) ? v.body : isApart(v) ? 'apart' : isCoilL(v) && v.gapR ? 'added' : v.scene], H = view.renderer.domElement.clientHeight || innerHeight, k = S.upward();
      if (tall()) { view.look({ target: [x, y, 0], r: Math.max(w / S.across(), h * 1.7 / k) / 1.3, theta, phi }); return; }
      const top = 1 - 130 / H, low = -1 + 230 / H, r = Math.max(2 * h / (top - low) / k, w / S.across());   // (the title and the key above, the view bar and the premise below)
      view.look({ target: [x, y - (top + low) / 2 * r * k, 0], r, theta, phi });
    }

    // ====================================== the frame's events ======================================
    function wipe(all) {   // everything under way in the scene put back to its start
      flow.hush(); ctx.setPlaying(false); clockT = 0; ctx.seek(0); acFrom = 0; pair.from = 0; spin.hand = null; spin.w = 0; if (all) spin.ang = 0; wipeSpin();
      Object.assign(dc, { im: 0, on: false, since: Infinity, from: 0 }); Object.assign(ind, { i: 0, on: false, since: Infinity, from: 0, ran: false, past: null }); hang(); moved = true;
    }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { grab = null; wipe(true); forget(); frame(); },
      change(id, before) {
        if (id === 'gapR' && !before !== !vals().gapR) frame();
        if (id in answers) { if (due && due.id === id) due = null; answers[id] = ''; return; }
        if (id === 'metal' && vals().thick > METALS[vals().metal].most) flow.set('thick', METALS[vals().metal].most);
        if (id === 'resL') ranL.clear();
        if (id === 'speed' || id === 'way') spin.even = 0;
        if (id === 'body' || id === 'device') { wipe(true); frame(); }
        if (id === 'circuit' || id === 'loadG') spin.even = 0; if (id === 'gapM') pair.from = clockT; if (id === 'freqM') wipe(false);
        if (['dist', 'turnsM', 'field', 'turnsG'].includes(id)) { wipeSpin(); clockT = 0; ctx.seek(0); }   // (another coil: the curve so far is not this one's)
        if (['supply', 'n1', 'n2', 'load', 'turnsL', 'plate', 'start', 'magnets', 'resL', 'gapR', 'metal', 'thick'].includes(id)) { if (id === 'supply' || !isAC(vals())) wipe(false); else acFrom = clockT; }   // (on the alternating supply the coils may be changed as it runs)
      },
      mode() {   // the basic mode: every arrangement as it was before the advanced one
        if (ctx.advanced) return; const now = () => JSON.stringify(vals()), was = now(), apart = isApart(vals());
        for (const [id, one] of [['device', 'core'], ['circuit', 'closed'], ['resL', 20], ['gapR', 0], ['metal', 'al'], ['thick', 2]]) flow.set(id, one);
        flow.restore(); if (now() !== was) wipe(true); if (apart || isCoilL(vals())) frame();
      },
      reset() { pend.side = -1; wipe(true); forget(); },
    } });
    ctx.on('play', onPlay);

    // ====================================== handling ======================================
    let grab = null; const level = new T.Plane(), hit = V3(), seg = [V3(), V3()];
    const turned = (r) => {   // the angle of the place pointed at on the disc; seen edge-on, how far round its front edge has been pushed
      if (Math.abs(r.direction.y) > 0.3) { level.setComponents(0, 1, 0, -(YD + 0.13)); return r.intersectPlane(level, hit) && Math.hypot(hit.x, hit.z) > 0.03 ? { a: Math.atan2(-hit.z, hit.x) } : null; }
      const side = p3.set(r.direction.z, 0, -r.direction.x).normalize().negate(); level.setFromNormalAndCoplanarPoint(hit.set(r.direction.x, 0, r.direction.z).normalize(), V3(0, YD, 0)); const at = V3(); return r.intersectPlane(level, at) ? { a: at.dot(side) / KNOB, edge: true } : null;
    };
    const near = (r, a, b) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].set(...a), seg[1].set(...b))));
    const swingAt = (r) => { level.setComponents(0, 0, 1, 0); return r.intersectPlane(level, hit) ? Math.atan2(hit.x, PIVOT - hit.y) : null; };
    view.setTool({
      pick(r) {
        const v = vals(), list = [];
        if (isSpin(v)) {
          list.push({ id: 'knob', d: r.distanceToPoint(p3.set(KNOB * Math.cos(spin.ang), YD + 0.1, -KNOB * Math.sin(spin.ang))) - 0.12 });
          for (let k = 0; k < 16; k++) list.push({ id: 'knob', d: r.distanceToPoint(p3.set(KNOB * Math.cos(k * TAU / 16), YD, KNOB * Math.sin(k * TAU / 16))) });   // (the disc's rim as well)
          if (isMag(v) && S.along(r, V3(0, YC, 0), V3(1, 0, 0)) !== null) { const x = X(v.dist / 100); for (let k = 0; k < 16; k++) list.push({ id: 'coil', d: r.distanceToPoint(p3.set(x, YC + X(COIL_R) * Math.sin(k * TAU / 16), X(COIL_R) * Math.cos(k * TAU / 16))) }); list.push({ id: 'coil', d: near(r, [x + 0.52, 0.05, 0], [x + 0.52, YC - 0.25, 0]) }); }
          if (isGen(v) && ctx.advanced) list.push({ id: 'loadG', d: near(r, [1.09, 0.12, 0.15], [1.41, 0.12, 0.15]) - 0.06 });
        } else if (isApart(v)) { const x = AT1 + v.gapM / 10; for (let k = 0; k < 16; k++) list.push({ id: 'far', d: near(r, [x - 0.15, YM + 0.3 * Math.sin(k * TAU / 16), 0.3 * Math.cos(k * TAU / 16)], [x + 0.15, YM + 0.3 * Math.sin(k * TAU / 16), 0.3 * Math.cos(k * TAU / 16)]) }); list.push({ id: 'far', d: near(r, [x, 0.03, 0], [x, 0.3, 0]) }); }
        else if (isTrans(v)) { windings.forEach((one, i) => { const y = one.top(i ? v.n2 : v.n1); list.push({ id: i ? 'n2' : 'n1', d: near(r, [one.x - 0.15, y, 0.12], [one.x + 0.15, y, 0.12]) }); }); list.push({ id: 'load', d: near(r, [1.09, 0.12, 0.62], [1.41, 0.12, 0.62]) - 0.06 }); if (isDC(v)) list.push({ id: 'sw', d: r.distanceToPoint(swT.at) - 0.12 }); }
        else if (isCoilL(v)) list.push({ id: 'sw', d: r.distanceToPoint(swL.at) - 0.12 }, { id: 'sol', d: near(r, [-1, YL, 0], [1, YL, 0]) - 0.14 }, ...(v.gapR ? [{ id: 'gapR', d: near(r, [-0.16, 0.12, 1.02], [0.16, 0.12, 1.02]) - 0.06 }] : []));
        else list.push({ id: 'plate', d: r.distanceToPoint(p3.set(X(PLATE.L) * Math.sin(pend.th), PIVOT - X(PLATE.L) * Math.cos(pend.th), 0)) - 0.25 });
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0.14 ? { id: best.id } : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const v = vals(); grab = { id: grip.id, moved: false };
        if (grip.id === 'knob') { const p = turned(r); if (!p) return false; grab.a = p.a; grab.hand = spin.ang; return true; }
        if (grip.id === 'coil') { const x = S.along(r, V3(0, YC, 0), V3(1, 0, 0)); if (x === null) return false; grab.off = x - X(v.dist / 100); }
        if (grip.id === 'far') { const x = S.along(r, V3(0, YM, 0), V3(1, 0, 0)); if (x === null) return false; grab.off = x - v.gapM / 10; }
        if (grip.id === 'n1' || grip.id === 'n2') { const y = S.along(r, V3(grip.id === 'n1' ? -LEG : LEG, 0, 0.12), UP); if (y === null) return false; grab.off = y - windings[grip.id === 'n1' ? 0 : 1].top(v[grip.id]); }
        if (grip.id === 'plate') { const a = swingAt(r); if (a === null) return false; grab.off = a - pend.th; }
        return true;
      },
      move(r) {
        const v = vals(); moved = true;
        if (grab.id === 'knob') {
          const p = turned(r); if (!p) return; const d = p.edge ? p.a - grab.a : Math.atan2(Math.sin(p.a - grab.a), Math.cos(p.a - grab.a)); grab.a = p.a;
          if (!grab.moved && Math.abs(d) < 1e-3) return; if (!grab.moved) { grab.moved = true; ctx.setPlaying(true); } spin.hand = grab.hand += d;   // (taken in hand: time runs)
        } else if (grab.id === 'coil') { const x = S.along(r, V3(0, YC, 0), V3(1, 0, 0)); if (x === null) return; const to = clamp(Math.round((x - grab.off) * 20) / 2, 3, 10); if (to !== v.dist && !locked('dist', V3(X(v.dist / 100), YC + 0.4, 0))) ctx.set('dist', to); }
        else if (grab.id === 'far') { const x = S.along(r, V3(0, YM, 0), V3(1, 0, 0)); if (x === null) return; const to = clamp(Math.round((x - grab.off) * 20) / 2, 4, 15); if (to !== v.gapM && !locked('gapM', V3(AT1 + v.gapM / 10, YM + 0.5, 0))) ctx.set('gapM', to); }
        else if (grab.id === 'n1' || grab.id === 'n2') { const x = grab.id === 'n1' ? -LEG : LEG, y = S.along(r, V3(x, 0, 0.12), UP); if (y === null) return; const to = clamp(Math.round((y - grab.off - FOOT) / TALL * most / 50) * 50, 100, 400); if (to !== v[grab.id] && !locked(grab.id, V3(x, CY + 0.7, 0))) ctx.set(grab.id, to); }
        else if (grab.id === 'plate') {
          const a = swingAt(r); if (a === null) return; const to = a - grab.off, deg = clamp(Math.round(Math.abs(to) * 360 / TAU), 20, 40), side = Math.sign(to) || pend.side;
          if (deg !== v.start && locked('start', V3(0, YP + 0.9, 0))) return;
          if (deg === v.start && side === pend.side && !pend.going) return;
          pend.side = side; if (deg !== v.start) ctx.set('start', deg); else wipe(false);
        }
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return;
        if (held.id === 'knob' && held.moved) {   // let go: it keeps on at the nearest of the rates; hardly moving, it stands still
          spin.hand = null; const rps = Math.abs(spin.w) / TAU;
          if (rps < 0.25) { spin.w = 0; ctx.setPlaying(false); return; }
          const to = clamp(Math.round(rps * 2) / 2, 0.5, 2), way = spin.w < 0 ? 'cw' : 'ccw', at = V3(0, YD + 0.4, 0);
          if (to !== vals().speed && !locked('speed', at)) ctx.set('speed', to); if (way !== vals().way && !locked('way', at)) ctx.set('way', way);
        }
        if (held.id === 'sw') press(isDC(vals()) ? dc : ind);
        if (held.id === 'loadG' && !locked('circuit', V3(1.25, 0.3, 0.15))) ctx.set('circuit', vals().circuit === 'open' ? 'closed' : 'open');
        if (held.id === 'gapR' && !locked('gapR', V3(0, 0.3, 1.02))) ctx.set('gapR', vals().gapR >= 100 ? 20 : vals().gapR + 20);
        if (held.id === 'load' && !locked('load', V3(1.25, 0.3, 0.62))) ctx.set('load', vals().load >= 100 ? 20 : vals().load + 10);
        if (held.id === 'sol' && !locked('turnsL', V3(0, YL + 0.5, 0))) ctx.set('turnsL', vals().turnsL >= 1000 ? 400 : vals().turnsL + 200);
      },
    });

    // ====================================== drawing ======================================
    const holder = () => view.renderer.domElement.parentElement, openCard = () => { const e = holder().querySelector('.panel-host .panel'), b = e && e.getBoundingClientRect(); return b && b.height > 1 ? b : null; };
    function listMeets(rect) {   // whether the list, where it was just put, meets the open panel or the frame's buttons and bars (Q-03)
      const el = L.list.l.el, p = L.list.at.clone().project(view.camera), cx = rect.left + (p.x + 1) / 2 * rect.width, top = rect.top + (1 - p.y) / 2 * rect.height, me = { l: cx - el.offsetWidth / 2, t: top, r: cx + el.offsetWidth / 2, b: top + el.offsetHeight };
      return ['.panel-host .panel', '.fan-toggle', '.key', '.title-pill', '.play-pill', '.modes', '.premise', '.viewbar'].some((sel) => [...holder().querySelectorAll(sel)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && me.l < b.right && b.left < me.r && me.t < b.bottom && b.top < me.b; }));
    }
    function draw() {
      const v = vals(), out = []; for (const [id, g] of Object.entries(rigs)) g.visible = id === v.scene; swT.g.visible = isDC(v);
      for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      transG.visible = !isApart(v); pairRig.visible = isApart(v);
      if (isSpin(v)) drawSpin(out); else if (isApart(v)) drawPair(out); else if (isTrans(v)) drawTrans(out, clockT); else if (isCoilL(v)) drawInd(out); else drawBrake(out);
      if (v.numbers && out.length) {
        const deep = V3(0, 1, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect();
        const place = () => { if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, r.top - rect.top - 8 - el.offsetHeight, deep); else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); };
        L.list.l.show(true); L.list.l.write(out.join('<br>')); place();
        if (out.length > 1 && openCard() && listMeets(rect)) { L.list.l.write(out.find((q) => isGen(v) && q.includes(GOLD)) || out[0]); place(); }
      }
      flow.underPanel();
    }
    hang();
    let tallWas = tall(), framed = false, last = performance.now(), cardWas = '', sizeWas = '';
    return {
      state: () => ({ clockT, spin: { ang: spin.ang, w: spin.w, ...spinNow() }, dc: { ...dc }, ind: { ...ind }, pend: { ...pend }, ready: ready(), segments: count, log: spin.log.length }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (!framed || tall() !== tallWas || size !== sizeWas) { framed = true; tallWas = tall(); sizeWas = size; frame(); moved = true; }
        // the eddy currents of the plate chosen, a few ms in each frame
        if (isBrake(vals()) && !ready()) { const t0 = performance.now(); do eddyOf().step(); while (!ready() && performance.now() - t0 < 6); moved = true; if (ready() && wantPlay) { wantPlay = false; ctx.setPlaying(true); } }
        if (due) tellDue(); flow.tick(dt); if (cameraMoved()) moved = true;
        const card = openCard(), cardNow = card ? [card.left, card.top, card.right, card.bottom].map(Math.round).join() : ''; if (cardNow !== cardWas) { cardWas = cardNow; moved = true; }
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
