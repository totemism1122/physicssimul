// Q-06 What resistors, capacitors and inductors are used for (3D), in four scenes. One unit of the scene is 10 cm; the physics is in SI units.
//
// One part at a time on an alternating supply, and the three in series: only the settled state is shown, from the formulas, at a
// phase that is summed up exactly while the settings glide to new ones (Glide), so nothing jumps and nothing depends on the
// screen's rate. A charged capacitor let go through an inductor: its state is a function of the time alone (lcAt).
// An amplifier's two dials: two paths side by side to one speaker, by complex impedances. A small security gate: two coils, the
// receiving one tuned with a capacitor, and a disc of metal as 12 rings of one axis whose currents are solved for together with
// the coil's; the mutual inductances off the axis by Neumann's formula, kept in a table of places.
import { createStage, GOLD, TAU, axes, dot, fix, line, minus, niceUp, readDot, tidy, writer } from '../frame/stage.js';
import { createFlow } from '../frame/flow.js';

// ====================================================================================================================
// the physics (SI)
// ====================================================================================================================
const MU0 = 4e-7 * Math.PI;
export const V0 = 6, SLOW = 200, KAPPA = 2.1;   // the supply's greatest voltage; how much slower than it is; polytetrafluoroethylene
export const f0Of = (L, C) => 1 / (TAU * Math.sqrt(L * C));
// The settled state of R, L, C in series (L = 0 or C = Infinity: that part is not there) at the supply's phase ph.
// I: the greatest current. i, v, vR, vL, vC, q: now. (i is + the way the supply drives it when v is +; q: on the plate i runs to.)
export function acAt(ph, f, R, L, C) {
  const w = TAU * f, xl = w * L, xc = C === Infinity ? 0 : 1 / (w * C), Z = Math.hypot(R, xl - xc), I = V0 / Z, a = ph - Math.atan2(xl - xc, R);
  const i = I * Math.sin(a), vC = -I * xc * Math.cos(a);
  return { xl, xc, Z, I, i, v: V0 * Math.sin(ph), vR: R * i, vL: I * xl * Math.cos(a), vC, q: C === Infinity ? 0 : C * vC };
}
// Settings that glide to new ones in GLIDE seconds of the screen (3x² − 2x³), and the phase they add up to, exactly.
export const GLIDE = 0.4;
export function createGlide(first) {
  const one = { now: { ...first }, from: { ...first }, to: { ...first }, u: GLIDE, ph: 0, jump, aim, run };
  function jump(to) { one.now = { ...to }; one.from = { ...to }; one.to = { ...to }; one.u = GLIDE; }
  function aim(to) { one.from = { ...one.now }; one.to = { ...to }; one.u = 0; }
  function run(dt) {
    const u1 = Math.min(GLIDE, one.u + dt), a = one.u / GLIDE, b = u1 / GLIDE, S = (x) => x ** 3 - x ** 4 / 2, s = b * b * (3 - 2 * b), { from, to } = one;
    one.ph += TAU / SLOW * (from.f * (u1 - one.u) + (to.f - from.f) * GLIDE * (S(b) - S(a)) + to.f * (dt - (u1 - one.u)));
    one.u = u1; if (u1 >= GLIDE) one.now = { ...to }; else for (const k of Object.keys(to)) one.now[k] = from[k] + (to[k] - from[k]) * s;
  }
  return one;
}
// a capacitor charged to V0, let go through L and R at t = 0; i: the discharging current (from the plate that was +)
export function lcAt(t, L, C, R) {
  const al = R / 2 / L, w2 = 1 / (L * C) - al * al, q0 = C * V0;
  let c, s; if (Math.abs(w2) * t * t < 1e-8) { c = 1; s = t; } else { const w = Math.sqrt(Math.abs(w2)); c = w2 > 0 ? Math.cos(w * t) : Math.cosh(w * t); s = (w2 > 0 ? Math.sin(w * t) : Math.sinh(w * t)) / w; }
  const e = Math.exp(-al * t), q = q0 * e * (c + al * s), i = q0 * e * s / (L * C), E0 = q0 * V0 / 2, UE = q * q / 2 / C, UB = R ? L * i * i / 2 : E0 - UE;
  return { q, i, vC: q / C, UE, UB, E0, heat: R ? Math.max(0, E0 - UE - UB) : 0 };
}
// the resistance above which it no longer swings, and when all but 1e-4 of its energy has gone (it only ever falls)
export const criticalR = (L, C) => 2 * Math.sqrt(L / C);
export function lcGone(L, C, R) {
  const left = (t) => { const s = lcAt(t, L, C, R); return (s.UE + s.UB) / s.E0; }; let a = 0, b = Math.sqrt(L * C); while (left(b) > 1e-4) { a = b; b *= 2; }
  for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (left(m) > 1e-4) a = m; else b = m; } return b;
}
// ---------- complex numbers, [re, im] ----------
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, abs = (a) => Math.hypot(a[0], a[1]);
// ---------- the amplifier: 5 μF and 10 mH, a dial's resistance from 200 Ω (0) to 10 Ω (10) by even ratios, a speaker of 8 Ω; two sounds of 1 V each ----------
export const AMP = { C: 5e-6, L: 0.01, load: 8, V: 1, low: 300, high: 3000 };
export const dialR = (d) => 200 * 0.05 ** (d / 10);
export function ampAt(f, treble, bass) {   // the speaker's current for 1 V of this frequency: [re, im] (A)
  const w = TAU * f, a = [dialR(treble), -1 / (w * AMP.C)], b = [dialR(bass), w * AMP.L]; return div([AMP.V, 0], add2(div(mul(a, b), add2(a, b)), [AMP.load, 0]));
}
// ---------- the gate: two coils of 200 turns, 6 cm in radius, 12 cm apart; 100 mA at 10 kHz in the first; the disc 3 cm from the second ----------
export const GATE = { N: 200, a: 0.06, gap: 0.12, off: 0.03, I: 0.1, f: 1e4, Q: 40, wire: 0.004, n: 12, d: 0.002, sigma: 3.5e7, step: 0.005, places: 27 };
export const THINGS = { plastic: { name: '플라스틱판', r: 0.04, metal: false }, coin: { name: '동전 크기의 금속', r: 0.012, metal: true }, small: { name: '지름 5 cm 금속판', r: 0.025, metal: true }, big: { name: '지름 8 cm 금속판', r: 0.04, metal: true } };
const ringL = (a, wire) => MU0 * a * (Math.log(8 * a / wire) - 1.75);
export function ringM(a, b, d, x = 0) {   // two rings in parallel planes d apart, their axes x apart (Neumann)
  const n = 90; let sum = 0;
  for (let i = 0; i < n; i++) { const u = TAU * (i + 0.5) / n, cu = a * Math.cos(u) - x, su = a * Math.sin(u); for (let j = 0; j < n; j++) { const v = TAU * j / n; sum += Math.cos(u - v) / Math.sqrt((cu - b * Math.cos(v)) ** 2 + (su - b * Math.sin(v)) ** 2 + d * d); } }
  return MU0 / 2 * a * b * sum * TAU / n / n;
}
const GL = GATE.N ** 2 * ringL(GATE.a, GATE.wire), GR = TAU * GATE.f * GL / GATE.Q, GM = GATE.N ** 2 * ringM(GATE.a, GATE.a, GATE.gap);
export const GC = 1 / ((TAU * GATE.f) ** 2 * GL);   // the capacitor that tunes it
// The field of a ring of radius a (m) for 1 A, over the distance from its axis and along it: a table of [away from the axis, along it] (T), every CELL.
const CELL = 0.0025, NR = 65, NZ = 77;
export function ringField(a, soft) {   // (elliptic integrals by the arithmetic-geometric mean; soft: the wire's thickness)
  const out = new Float32Array(NR * NZ * 2);
  for (let i = 0; i < NR; i++) for (let j = 0; j < NZ; j++) {
    const r = i * CELL, z = j * CELL, zz = z * z + soft * soft, p = (a - r) ** 2 + zz, q = (a + r) ** 2 + zz, m = 1 - p / q;
    let x = 1, y = Math.sqrt(1 - m), sum = m / 2, two = 0.5; for (let k = 0; k < 6; k++) { const c = (x - y) / 2, g = Math.sqrt(x * y); x = (x + y) / 2; y = g; two *= 2; sum += two * c * c; }
    const K = Math.PI / 2 / x, E = K * (1 - sum), f = MU0 / TAU / Math.sqrt(q);
    out[2 * (i * NZ + j)] = r ? f * z / r * ((a * a + r * r + zz) / p * E - K) : 0; out[2 * (i * NZ + j) + 1] = f * ((a * a - r * r - zz) / p * E + K);
  }
  return out;
}
export function fieldAt(table, r, z, out) {   // adds the field at r (≥ 0) and z to out; nothing beyond the table
  const u = r / CELL, w = Math.abs(z) / CELL, i = Math.floor(u), j = Math.floor(w); if (i >= NR - 1 || j >= NZ - 1) return; const a = u - i, b = w - j, k = 2 * (i * NZ + j), l = k + 2 * NZ, s = z < 0 ? -1 : 1;
  for (let c = 0; c < 2; c++) out[c] += (c ? 1 : s) * ((1 - a) * ((1 - b) * table[k + c] + b * table[k + 2 + c]) + a * ((1 - b) * table[l + c] + b * table[l + 2 + c]));
}
// A thing for the gate: step() works out one more place (0, 5 mm, … 13 cm from the axis); currentAt(x, f): the greatest current in the receiving coil (A).
export function createThing(kind) {
  const { r, metal } = THINGS[kind], n = metal ? GATE.n : 0, da = r / GATE.n, rings = Array.from({ length: n }, (_, i) => (i + 0.5) * da), table = [], fields = [], sum = new Float32Array(n ? NR * NZ * 2 : 0);
  const own = rings.map((b, i) => rings.map((c, j) => (i === j ? ringL(b, 0.2235 * (da + GATE.d)) : ringM(b, c, 0))));
  const one = { get ready() { return !n || fields.length === n; }, step, currentAt, ownField };
  function step() { if (one.ready) return; if (table.length === GATE.places) { fields.push(ringField(rings[fields.length], GATE.d)); return; } const x = table.length * GATE.step; table.push(rings.map((b) => [GATE.N * ringM(GATE.a, b, GATE.off, x), GATE.N * ringM(GATE.a, b, GATE.gap - GATE.off, x)])); }
  // the field of the currents the sending coil alone drives in it, when that coil's current is greatest (a table, as ringField's), or null
  function ownField(x) {
    if (!n || !one.ready) return null;
    const w = TAU * GATE.f, q = Math.min(GATE.places - 1.0001, Math.abs(x) / GATE.step), k = Math.floor(q), A = own.map((row, i) => row.map((m, j) => [i === j ? TAU * rings[i] / (GATE.sigma * GATE.d * da) : 0, w * m])), B = rings.map((_, i) => [0, -w * GATE.I * (table[k][i][1] + (table[k + 1][i][1] - table[k][i][1]) * (q - k))]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (j === i) continue; const c = div(A[j][i], A[i][i]); for (let l = i; l < n; l++) A[j][l] = sub2(A[j][l], mul(c, A[i][l])); B[j] = sub2(B[j], mul(c, B[i])); }
    sum.fill(0); for (let i = 0; i < n; i++) { const now = div(B[i], A[i][i])[0], f = fields[i]; for (let l = 0; l < sum.length; l++) sum[l] += now * f[l]; } return sum;
  }
  function currentAt(x, f = GATE.f) {
    const w = TAU * f, q = Math.min(GATE.places - 1.0001, Math.abs(x) / GATE.step), k = Math.floor(q), at = rings.map((_, i) => [0, 1].map((s) => table[k][i][s] + (table[k + 1][i][s] - table[k][i][s]) * (q - k)));
    // the coil's equation first, then each ring's: their impedances times the currents = what the sending coil drives
    const A = [[[GR, w * GL - 1 / (w * GC)], ...at.map(([m]) => [0, w * m])], ...rings.map((b, i) => [[0, w * at[i][0]], ...own[i].map((m, j) => [i === j ? TAU * b / (GATE.sigma * GATE.d * da) : 0, w * m])])];
    const B = [[0, -w * GM * GATE.I], ...at.map(([, m]) => [0, -w * m * GATE.I])];
    for (let i = n; i > 0; i--) for (let j = 0; j < i; j++) { const c = div(A[j][i], A[i][i]); for (let l = 0; l <= i; l++) A[j][l] = sub2(A[j][l], mul(c, A[i][l])); B[j] = sub2(B[j], mul(c, B[i])); }   // (the rings cleared away, the last first)
    return abs(div(B[0], A[0][0]));
  }
  return one;
}

// The lines of the field in the level plane through the gate's axis: of the sending coil, and of the currents it drives in the thing (not the receiving coil's own).
// In that plane, m: across from the axis, along it from the middle of the gate. Begun in the sending coil at even steps of flux, a quarter of what the receiving coil has when nothing is there.
const LINES = 8, HOP = 0.003, FORTH = 74, BACK_ = 12; let sender = null, starts = null;
export const GATE_LINES = { count: 2 * LINES, points: FORTH + BACK_ + 1 };
export function gateLines(x, thing) {
  if (!sender) {
    sender = ringField(GATE.a, GATE.wire).map((b) => b * GATE.N * GATE.I); const one = ringM(GATE.a, GATE.a, GATE.gap) * GATE.N * GATE.I / 4; starts = [];
    for (let r = 0, flux = 0; starts.length < LINES; r += 1e-5) { const b = [0, 0]; fieldAt(sender, r, 0, b); flux += TAU * r * 1e-5 * b[1]; if (flux >= (starts.length + 0.5) * one) starts.push(r); }
  }
  const own = thing.ownField(x), zs = -GATE.gap / 2, zt = GATE.gap / 2 - GATE.off, b = [0, 0], c = [0, 0];
  const way = (u, w) => { b[0] = b[1] = c[0] = c[1] = 0; fieldAt(sender, Math.abs(u), w - zs, b); if (u < 0) b[0] = -b[0]; if (own) { fieldAt(own, Math.abs(u - x), w - zt, c); b[0] += u < x ? -c[0] : c[0]; b[1] += c[1]; } const m = Math.hypot(b[0], b[1]) || 1; return [b[0] / m, b[1] / m]; };
  const run = (u, w, h, most) => { const out = []; for (let k = 0; k < most; k++) { const p = way(u, w), q = way(u + p[0] * h / 2, w + p[1] * h / 2); u += q[0] * h; w += q[1] * h; if (Math.abs(u) > 0.13 || w > 0.11 || w < -0.09) break; out.push([u, w]); } return out; };
  return [-1, 1].flatMap((side) => starts.map((r) => [...run(side * r, zs, -HOP, BACK_).reverse(), [side * r, zs], ...run(side * r, zs, HOP, FORTH)]));
}

// === THE SPEC =======================================================================================================
const isOne = (v) => v.scene === 'one', isLC = (v) => v.scene === 'lc', isRLC = (v) => v.scene === 'rlc', isUse = (v) => v.scene === 'use', isAmp = (v) => isUse(v) && v.device === 'amp', isGate = (v) => isUse(v) && v.device === 'gate';
const farads = (v) => (isOne(v) ? v.c1 * (v.fill ? KAPPA : 1) : isLC(v) ? v.c2 : v.c3);   // (μF)
const INK = { i: '#d1342b', e: '#2f8f4e', b: '#24345c' }, DOTS = { R: '#e9dcc0', C: '#8fb8f5', L: '#f0a58f' }, NAMES = { R: '저항', C: '축전기', L: '인덕터' }, LOW = '#5b8fe0', HIGH = '#e08a3c';
const RES2 = 5;   // the circuit's resistance in the second scene, when there is one (Ω)
const answers = { capQ: '', indQ: '', heatQ: '', zeroQ: '', peakQ: '', lessQ: '', moreQ: '', trebQ: '', bassQ: '', metalQ: '', plainQ: '', aheadQ: '', dampQ: '', peakCQ: '' };   // the answers of the predictions, once seen: the option is marked (결과)
const asked = (id, label, when, options) => ({ id, label, kind: 'choice', value: '', when, options: options.map(([one, text]) => ({ id: one, get label() { return text + (answers[id] === one ? ' (결과)' : ''); } })) });
let stepOf = () => 0.05;   // how far "한 단계씩" goes, set by the scene: an eighth of a period in the second
const cap = (id, max, when, step = 10) => ({ id, label: id === 'c1' ? '축전기의 전기 용량 (유전체 없이)' : '전기 용량', kind: 'slider', min: 20, max, step, value: 50, unit: ' μF', when });
const ind = (id, when) => ({ id, label: '인덕턴스', kind: 'slider', min: 20, max: 100, step: 10, value: 50, unit: ' mH', when });
const whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
export default {
  premise: (v) => (isOne(v) ? '전원과 도선의 저항은 없고, 축전기와 인덕터는 에너지를 잃지 않는 이상적인 것으로 봅니다. 값을 바꾼 뒤 자리 잡은 모습만 보입니다<br>축전기는 크게 그린 모형이고, 인덕턴스는 심을 넣은 만큼 고르게 커진다고 봅니다. 실제보다 200배 느리게 보여 줍니다'
    : isLC(v) ? `축전기는 스위치가 전지 쪽에 닿는 순간 다 충전된다고 봅니다. ${v.res2 === 'none' ? '회로의 저항을 무시했습니다. 실제 회로에서는 코일의 저항에서 열이 생겨 진동이 점점 약해집니다' : v.res2 === 'some' ? '저항 5 Ω은 코일의 저항까지 더한 회로 전체의 값이고, 이 때문에 진동수가 저항이 없을 때보다 조금 작습니다' : '저항은 코일의 저항까지 더한 회로 전체의 값입니다'}<br>실제보다 200배 느리게 보여 줍니다`
      : isRLC(v) ? '저항은 코일의 저항까지 더한 회로 전체의 값입니다. 값을 바꾼 뒤 자리 잡은 모습만 보입니다<br>실제보다 200배 느리게 보여 줍니다'
        : isAmp(v) ? '원리를 보이는 간단한 회로입니다. 실제 앰프는 축전기와 저항만으로 음색을 바꾸는 것이 많습니다<br>낮은 음과 높은 음은 전압의 최댓값이 1 V로 같고, 스피커는 8 Ω의 저항으로 봅니다'
          : '원리를 보이는 작은 모형입니다. 금속 속의 유도 전류는 동심원으로 흐른다고 어림했습니다<br>보내는 코일의 전류는 전원이 에너지를 대어 늘 최댓값 100 mA, 10 kHz로 유지합니다. 실제 검색대는 짧은 펄스를 쓰는 것도 많습니다<br>자기력선은 보내는 코일의 전류가 가장 큰 순간에 보내는 코일과 금속이 만드는 것만, 코일의 가운데를 지나는 일부를 그렸습니다'),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 0.6, 0], r: 5, theta: 0.1, phi: 1.1, rMax: 16 },
  get stepTime() { return stepOf(); },
  clock: (t, v) => (isUse(v) ? `${t.toFixed(1)} s` : `${fix(t * 1000 / SLOW, 1)} ms`),
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'one', options: [{ id: 'one', label: '교류와 세 소자' }, { id: 'lc', label: '전기 진동' }, { id: 'rlc', label: 'RLC 회로와 공명' }, { id: 'use', label: '앰프와 보안 검색대' }] },
      { id: 'part', label: '끼운 소자', kind: 'choice', value: 'R', options: ['R', 'C', 'L'].map((id) => ({ id, label: NAMES[id] })), when: isOne },
      { id: 'f1', label: '교류 전원의 진동수', kind: 'slider', min: 50, max: 200, step: 10, value: 100, unit: ' Hz', when: isOne },
      { id: 'r1', label: '저항', kind: 'slider', min: 20, max: 100, step: 10, value: 30, unit: ' Ω', when: (v) => isOne(v) && v.part === 'R' },
      cap('c1', 50, (v) => isOne(v) && v.part === 'C', 5),
      { id: 'fill', label: '유전체 끼우기 (테플론)', kind: 'toggle', when: (v) => isOne(v) && v.part === 'C' },
      ind('l1', (v) => isOne(v) && v.part === 'L'),
      cap('c2', 100, isLC), ind('l2', isLC),
      { id: 'res2', label: '회로의 저항', kind: 'choice', value: 'none', options: [{ id: 'none', label: '무시함' }, { id: 'some', label: `있음 (${RES2} Ω)` }, { id: 'set', label: '직접 정함', advanced: true }], when: isLC },
      { id: 'r2', label: '저항', kind: 'slider', min: 0, max: 80, step: 5, value: 20, unit: ' Ω', advanced: true, when: (v) => isLC(v) && v.res2 === 'set' },
      { id: 'f3', label: '교류 전원의 진동수', kind: 'slider', min: 40, max: 260, step: 1, value: 60, unit: ' Hz', digits: (v) => (whole(v.f3) ? 0 : 1), when: isRLC },
      { id: 'tune', label: '공명 진동수에 맞추기', kind: 'action', when: isRLC },
      { id: 'r3', label: '저항', kind: 'slider', min: 10, max: 50, step: 10, value: 10, unit: ' Ω', when: isRLC },
      ind('l3', isRLC), cap('c3', 100, isRLC),
      { id: 'device', label: '장치', kind: 'choice', value: 'amp', options: [{ id: 'amp', label: '앰프의 다이얼' }, { id: 'gate', label: '보안 검색대' }], when: isUse },
      { id: 'treble', label: '트레블 다이얼', kind: 'slider', min: 0, max: 10, step: 1, value: 5, when: isAmp },
      { id: 'bass', label: '베이스 다이얼', kind: 'slider', min: 0, max: 10, step: 1, value: 5, when: isAmp },
      { id: 'thing', label: '지나가는 물체', kind: 'choice', value: 'big', options: Object.entries(THINGS).map(([id, o]) => ({ id, label: o.name })), when: isGate },
    ],
    graph: [
      { id: 'roleG', label: '저항 역할–진동수', kind: 'graph', picture: 'roleG', tall: true, when: isOne },
      { id: 'sizeG', label: (v) => (v.part === 'L' ? '저항 역할–인덕턴스' : '저항 역할–전기 용량'), kind: 'graph', picture: 'sizeG', tall: true, when: (v) => isOne(v) && v.part !== 'R' },
      { id: 'flowG', label: '전류–시간', kind: 'graph', picture: 'flowG', tall: true, when: isOne },
      { id: 'storeG', label: '에너지–시간', kind: 'graph', picture: 'storeG', tall: true, when: isOne },
      { id: 'phaseG', label: '전압·전류–시간', kind: 'graph', picture: 'phaseG', tall: true, advanced: true, when: isOne },
      { id: 'powerG', label: '일률–시간', kind: 'graph', picture: 'powerG', tall: true, advanced: true, when: isOne },
      { id: 'barsG', label: '에너지 막대', kind: 'graph', picture: 'barsG', tall: true, when: isLC },
      { id: 'energyG', label: '에너지–시간', kind: 'graph', picture: 'energyG', tall: true, when: isLC },
      { id: 'swingG', label: '전하량·전류–시간', kind: 'graph', picture: 'swingG', tall: true, when: isLC },
      { id: 'dampG', label: '전하량과 임계 감쇠', kind: 'graph', picture: 'dampG', tall: true, advanced: true, when: (v) => isLC(v) && v.res2 === 'set' },
      { id: 'resG', label: '전류 최댓값–진동수', kind: 'graph', picture: 'resG', tall: true, when: isRLC },
      { id: 'pairG', label: '두 저항 역할 견주기', kind: 'graph', picture: 'pairG', tall: true, when: isRLC },
      { id: 'flow3G', label: '전류–시간', kind: 'graph', picture: 'flow3G', tall: true, when: isRLC },
      { id: 'voltG', label: '세 소자의 전압–시간', kind: 'graph', picture: 'voltG', tall: true, advanced: true, when: isRLC },
      { id: 'turnG', label: '회전 벡터', kind: 'graph', picture: 'turnG', tall: true, advanced: true, when: isRLC },
      { id: 'voltF', label: '전압 최댓값–진동수', kind: 'graph', picture: 'voltF', tall: true, advanced: true, when: isRLC },
      { id: 'toneG', label: '두 음의 전류', kind: 'graph', picture: 'toneG', tall: true, when: isAmp },
      { id: 'waveG', label: '소리의 파형', kind: 'graph', picture: 'waveG', tall: true, when: isAmp },
      { id: 'gateG', label: '받는 코일의 공명', kind: 'graph', picture: 'gateG', tall: true, when: isGate },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle', when: (v) => !isAmp(v) }, { id: 'step', label: '한 단계씩', kind: 'action', when: (v) => !isAmp(v) }],
    layers: [
      { id: 'flow', label: '전류 화살표', kind: 'toggle', value: true, when: (v) => !isUse(v) },
      { id: 'charges', label: '축전기의 전하', kind: 'toggle', value: true, when: (v) => !isUse(v) },
      { id: 'fieldE', label: '전기력선', kind: 'toggle', value: true, when: isLC },
      { id: 'linesB', label: '자기력선', kind: 'toggle', value: true, when: isLC },
      { id: 'fieldG', label: '자기력선', kind: 'toggle', value: true, when: isGate },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
      { id: 'listen', label: '소리 듣기', kind: 'toggle', when: isAmp },
    ],
    inquiry: [
      asked('capQ', '예측: 축전기, 진동수가 2배면', isOne, [['half', '전류의 최댓값이 절반'], ['same', '전류의 최댓값이 그대로'], ['twice', '전류의 최댓값이 2배']]),
      asked('indQ', '예측: 인덕터, 진동수가 2배면', isOne, [['half', '전류의 최댓값이 절반'], ['same', '전류의 최댓값이 그대로'], ['twice', '전류의 최댓값이 2배']]),
      asked('heatQ', '예측: 열이 계속 쌓이는 소자는', isOne, [['R', '저항뿐이다'], ['RL', '저항과 인덕터이다'], ['all', '세 소자 모두이다']]),
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isOne },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isOne,
        text: '재생해 전류가 흐르는 모습을 본 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다. 저항 역할은 전압의 최댓값 6 V를 전류의 최댓값으로 나눈 값입니다.',
        columns: [{ label: '소자' }, { label: '소자의 값' }, { label: '진동수', unit: 'Hz' }, { label: '전류 최댓값', unit: 'mA', result: true }, { label: '저항 역할', unit: 'Ω', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isOne,
        text: '① 세 소자를 차례로 끼우고 진동수를 50, 100, 200 Hz로 바꾸어 보세요. 저항 역할이 커지는 것, 작아지는 것, 그대로인 것은 각각 무엇인가요?<br>② 축전기에서 진동수를 바꾸어도 극판의 전하가 반대로 바뀌는 동안 도선을 지나는 전하량은 같습니다. 그런데 진동수가 클수록 전류가 큰 까닭은 무엇일까요?<br>③ 축전기의 극판 사이로는 전하가 건너가지 않습니다. 그런데도 전류계에 전류가 계속 나타나는 까닭은 무엇일까요?<br>④ 인덕터에서 진동수가 클수록 전류가 작은 까닭을 전류의 변화를 방해하는 유도 기전력으로 설명해 보세요.<br>⑤ "에너지–시간" 그래프에서 축전기와 인덕터의 에너지가 늘었다가 0으로 돌아옵니다. 줄어든 에너지는 어디로 갔을까요? 저항의 그래프와는 무엇이 다른가요?<br>⑥ 진동수를 아주 작게 해서 직류에 가까워지면 축전기와 인덕터의 저항 역할은 각각 어떻게 될까요?<br>⑦ 축전기에 유전체를 끼우면 저항 역할은 어떻게 되나요? 극판 사이의 간격을 넓히면 어떻게 될까요?' },
      { ...asked('aheadQ', '예측: 축전기의 전류는', isOne, [['ahead', '전압보다 먼저 최대가 된다'], ['same', '전압과 함께 최대가 된다'], ['late', '전압보다 늦게 최대가 된다']]), advanced: true },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isOne,
        text: '① "전압·전류–시간" 그래프에서 축전기의 전압이 최대인 순간 전류는 얼마인가요? 전류가 극판의 전하량이 변하는 빠르기임을 이용해 까닭을 설명해 보세요.<br>② 인덕터에서는 전류가 최대인 순간 전압이 0입니다. 유도 기전력이 전류가 변하는 빠르기에 비례함을 이용해 설명해 보세요.<br>③ "일률–시간" 그래프에서 0보다 위의 넓이와 아래의 넓이는 각각 무엇을 뜻하나요? 축전기와 인덕터에서 두 넓이는 왜 같을까요?<br>④ 저항 30 Ω과 리액턴스가 30 Ω쯤인 축전기에는 거의 같은 전류가 흐릅니다. 여러 주기 동안 전원이 준 에너지도 비슷할까요?<br>⑤ 전기 용량 50 μF과 인덕턴스 50 mH의 리액턴스가 서로 같아지는 진동수를 식으로 구해 보세요. 이 진동수는 "RLC 회로와 공명" 장면에서 무엇이었나요?' },
      asked('zeroQ', '예측: 다 방전된 순간 전류는', isLC, [['none', '0이다'], ['half', '최댓값의 절반이다'], ['most', '가장 크다']]),
      asked('peakQ', '예측: 전기 에너지의 최대는', isLC, [['1', '한 주기에 한 번'], ['2', '한 주기에 두 번'], ['4', '한 주기에 네 번']]),
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isLC },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isLC,
        text: '재생해 전기 진동을 한 주기 넘게 본 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '전기 용량', unit: 'μF' }, { label: '인덕턴스', unit: 'mH' }, { label: '회로의 저항' }, { label: '진동수', unit: 'Hz', result: true }, { label: '주기', unit: 'ms', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isLC,
        text: '① "처음으로"를 누른 뒤 "한 단계씩"을 여덟 번 눌러 보세요. 극판의 전하, 전류의 방향, 전기력선, 자기력선은 차례로 어떻게 바뀌나요? 두 번째와 여섯 번째 모습은 무엇이 같고 무엇이 반대인가요?<br>② 축전기가 다 방전된 순간에도 전류가 바로 멈추지 않는 까닭을 인덕터의 유도 기전력으로 설명해 보세요.<br>③ 전류가 0인 순간과 축전기의 전하량이 0인 순간에 에너지는 각각 어디에 저장되어 있나요?<br>④ 극판의 전하는 한 주기 만에 처음 모습으로 돌아옵니다. 그동안 전기 에너지가 두 번 최대가 되는 까닭은 무엇일까요?<br>⑤ 인덕턴스만 20 mH에서 80 mH로 바꾸면 진동수는 몇 배가 되나요? 전기 용량만 20 μF에서 80 μF로 바꾸면 어떤가요?<br>⑥ 회로의 저항을 "있음"으로 바꾸면 전기 에너지와 자기 에너지의 합은 왜 점점 줄어들까요? 줄어든 에너지는 무엇이 되었나요?<br>⑦ 실제 회로에서 전기 진동이 약해지지 않고 계속되게 하려면 무엇을 해 주어야 할까요?' },
      { ...asked('dampQ', '예측: 저항을 계속 키우면', isLC, [['same', '천천히 약해질 뿐 늘 진동한다'], ['none', '어느 값부터 진동하지 않는다'], ['more', '진동이 더 세진다']]), advanced: true },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isLC,
        text: '① 회로의 저항을 "직접 정함"으로 두고 5, 20, 40 Ω으로 키워 보세요. 진동이 약해지는 빠르기와 진동수는 어떻게 달라지나요?<br>② 저항을 임계 감쇠의 저항 2√(L/C)보다 크게 하면 위 극판의 전하는 부호가 바뀌나요? 전류의 방향은 바뀌나요?<br>③ 인덕턴스만 4배로 하면 임계 감쇠의 저항은 몇 배가 되나요? 전기 용량만 4배로 하면 어떤가요? 20과 80으로 확인해 보세요.<br>④ "전하량과 임계 감쇠" 그래프에서 저항이 임계 감쇠보다 클 때 전하는 더 빨리 사라지나요, 더 천천히 사라지나요? 까닭은 무엇일까요?<br>⑤ 저항이 0이 아니면 크든 작든 마지막까지 생긴 열은 모두 같습니다. 그 까닭을 처음에 축전기에 저장된 에너지로 설명해 보세요.' },
      asked('lessQ', '예측: 저항을 줄이면', isRLC, [['down', '공명 진동수가 작아진다'], ['same', '공명 진동수가 그대로'], ['up', '공명 진동수가 커진다']]),
      asked('moreQ', '예측: 전기 용량을 키우면', isRLC, [['down', '공명 진동수가 작아진다'], ['same', '공명 진동수가 그대로'], ['up', '공명 진동수가 커진다']]),
      { id: 'rec3', label: '지금 값 기록', kind: 'action', when: isRLC },
      { id: 'log3', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isRLC,
        text: '재생해 전류가 흐르는 모습을 본 뒤 "지금 값 기록"을 누르면 한 줄씩 적습니다.',
        columns: [{ label: '저항', unit: 'Ω' }, { label: '인덕턴스', unit: 'mH' }, { label: '전기 용량', unit: 'μF' }, { label: '진동수', unit: 'Hz' }, { label: '전류 최댓값', unit: 'mA', result: true }, { label: '축전기 전압 최댓값', unit: 'V', result: true, advanced: true }] },
      { id: 'think3', label: '생각해 볼 것', kind: 'note', when: isRLC,
        text: '① 재생하면서 진동수를 바꾸어 "전류 최댓값–진동수" 그래프에 점을 찍어 보세요. 전류의 최댓값이 가장 클 때 축전기와 인덕터의 저항 역할은 어떤 관계인가요?<br>② 공명일 때 전류의 최댓값은 무엇이 정하나요? 저항을 10 Ω에서 20 Ω으로 바꾸면 몇 배가 될까요?<br>③ 저항을 바꾸며 그래프를 견주어 보세요. 달라지는 것과 달라지지 않는 것은 무엇인가요?<br>④ 진동수가 공명 진동수보다 작을 때와 클 때, 축전기와 인덕터 가운데 어느 쪽의 저항 역할이 더 큰가요?<br>⑤ 인덕턴스를 50 mH, 진동수를 100 Hz에 두고 진동수를 잠가 보세요. 전기 용량만 바꾸어 전류의 최댓값이 가장 큰 때를 찾을 수 있나요?<br>⑥ 공명에서는 전류가 커집니다. 에너지가 새로 생긴 것일까요? 한 주기 동안 전원이 준 에너지와 저항에서 생긴 열을 견주어 보세요.<br>⑦ 라디오는 여러 방송국의 전파 가운데 하나만 골라 듣습니다. 공명 진동수로 설명해 보세요.' },
      { ...asked('peakCQ', '예측: 축전기 전압이 최대일 때', isRLC, [['low', '공명 진동수보다 낮을 때'], ['same', '공명 진동수일 때'], ['high', '공명 진동수보다 높을 때']]), advanced: true },
      { id: 'think3a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isRLC,
        text: '① "한 단계씩"으로 넘기며 값 목록을 보세요. 세 전압의 지금 값을 더하면 늘 전원의 전압과 같은데, 최댓값끼리 더하면 왜 다를까요?<br>② "회전 벡터"에서 인덕터와 축전기의 화살표는 늘 어떤 방향을 이루나요? 공명일 때 두 화살표의 길이는 어떤가요?<br>③ 공명일 때 축전기 전압의 최댓값은 전원의 6 V보다 큽니다. 에너지가 새로 생긴 것일까요? 한 주기 동안 전원이 준 에너지와 저항에서 생긴 열을 견주어 보세요.<br>④ 저항을 20 Ω으로 두고 "전압 최댓값–진동수" 그래프를 보세요. 축전기의 전압이 가장 큰 진동수는 공명 진동수와 같은가요? 인덕터는 어떤가요?<br>⑤ 저항을 키우면 임피던스가 가장 작은 진동수와 그때의 임피던스는 각각 어떻게 되나요?' },
      asked('trebQ', '예측: 트레블을 올리면', isAmp, [['low', '낮은 음만 뚜렷이 커진다'], ['both', '두 음이 똑같이 커진다'], ['high', '높은 음만 뚜렷이 커진다']]),
      asked('bassQ', '예측: 베이스를 올리면', isAmp, [['low', '낮은 음만 뚜렷이 커진다'], ['both', '두 음이 똑같이 커진다'], ['high', '높은 음만 뚜렷이 커진다']]),
      { id: 'rec4', label: '지금 값 기록', kind: 'action', when: isAmp },
      { id: 'log4', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isAmp,
        text: '다이얼을 돌리고 "지금 값 기록"을 누르면 스피커에 흐르는 전류의 최댓값을 한 줄씩 적습니다.',
        columns: [{ label: '트레블' }, { label: '베이스' }, { label: '낮은 음', unit: 'mA', result: true }, { label: '높은 음', unit: 'mA', result: true }] },
      { id: 'think4', label: '생각해 볼 것', kind: 'note', when: isAmp,
        text: '① 트레블을 10, 베이스를 0에 놓아 보세요. 그다음 반대로 놓아 보세요. 스피커에서 어느 음이 더 크게 나나요? "소리 듣기"를 켜고 들어 보세요.<br>② 값 목록에서 낮은 음과 높은 음에 대한 축전기와 인덕터의 저항 역할을 견주어 보세요. 높은 음은 어느 쪽 길로 더 잘 지나가나요?<br>③ 다이얼을 돌리면 무엇이 바뀌나요? 그것이 그 길을 지나는 전류에 어떤 영향을 주나요?<br>④ 트레블을 0에 놓아도 높은 음이 완전히 없어지지는 않습니다. 까닭은 무엇일까요?<br>⑤ 낮은 음을 내는 큰 스피커와 높은 음을 내는 작은 스피커가 따로 있습니다. 축전기와 인덕터를 각각 어느 스피커에 이으면 좋을까요?' },
      asked('metalQ', '예측: 금속판이 지나가면', isGate, [['less', '받는 코일의 전류가 작아진다'], ['same', '그대로이다'], ['more', '받는 코일의 전류가 커진다']]),
      asked('plainQ', '예측: 플라스틱이 지나가면', isGate, [['less', '받는 코일의 전류가 작아진다'], ['same', '그대로이다'], ['more', '받는 코일의 전류가 커진다']]),
      { id: 'rec5', label: '지금 값 기록', kind: 'action', when: isGate },
      { id: 'log5', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isGate,
        text: '물체를 끌어다 놓고 "지금 값 기록"을 누르면 그 자리에서 받는 코일에 흐르는 전류의 최댓값을 한 줄씩 적습니다. 거리는 두 코일의 가운데를 잇는 축에서 물체까지의 거리입니다.',
        columns: [{ label: '물체' }, { label: '거리', unit: 'cm' }, { label: '전류 최댓값', unit: 'mA', result: true }, { label: '변화', unit: '%', result: true }] },
      { id: 'think5', label: '생각해 볼 것', kind: 'note', when: isGate,
        text: '① 네 물체를 차례로 지나가게 해 보세요. 받는 코일의 전류가 변하는 것과 변하지 않는 것은 무엇인가요?<br>② 금속판이 두 코일 사이에 오면 자기력선의 모양은 어떻게 달라지나요? 금속에 흐르는 유도 전류로 설명해 보세요.<br>③ "받는 코일의 공명" 그래프에서 금속판이 들어오면 봉우리의 높이와 자리는 어떻게 달라지나요? 진동수가 10 kHz로 정해져 있을 때 전류가 크게 줄어드는 까닭은 무엇일까요?<br>④ 아무것도 없을 때 받는 코일을 공명에 맞추어 두면 어떤 점이 좋을까요?<br>⑤ 동전 크기의 금속은 전류를 조금만 바꿉니다. 작은 금속도 찾아내려면 검색대를 어떻게 만들면 좋을까요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '52px Georgia, serif'; g.fillText('저항, 축전기, 인덕터', 60, 90);
    g.font = 'italic 46px Georgia, serif'; g.fillText('f', 610, 220); g.font = '46px Georgia, serif'; g.fillText('=', 660, 220); g.fillText('1', 800, 192); g.fillText('2π√', 726, 256); g.font = 'italic 46px Georgia, serif'; g.fillText('LC', 812, 256); g.font = '26px Georgia, serif'; g.fillText('0', 626, 230);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(716, 206); g.lineTo(886, 206); g.moveTo(812, 220); g.lineTo(876, 220);
    g.moveTo(80, 160); g.lineTo(80, 340); g.lineTo(460, 340); for (let x = 0; x <= 350; x += 5) g[x ? 'lineTo' : 'moveTo'](95 + x, 335 - 160 / Math.hypot(1, 5 * ((x + 20) / 140 - 140 / (x + 20)))); g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true; for (const id of Object.keys(answers)) answers[id] = '';
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, layOut, cameraMoved } = S;
    const vals = () => ctx.values, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V3(0, 1, 0), XX = V3(1, 0, 0);
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), locked = (id, at) => { if (!ctx.locked.has(id)) return false; flow.say('잠금', at); return true; };
    const M = { steel: mat(0x8f96a8, { roughness: 0.5 }), pale: mat(0xf2efe9), dark: mat(0x3a4057), wood: mat(0xc39f72), board: mat(0xe4d8c2), copper: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), red: mat(0xd8402f), box: mat(0x5b6b8c), iron: mat(0x5a5f6b, { roughness: 0.7 }), gold: mat(0xe3a93b, { roughness: 0.6 }), card: mat(0xe9dcc0), plate: mat(0xaab4c6, { roughness: 0.5, metalness: 0.2 }), teflon: mat(0xffffff, { transparent: true, opacity: 0.6, depthWrite: false }) };
    const L = { R: labelOf(false, 0.08), C: labelOf(false, 0.08), L: labelOf(false, 0.08), src: labelOf(false, -0.04), sw: labelOf(false, 0.08), slab: labelOf(false, 0.08), a: labelOf(false, 0.08), b: labelOf(false, -0.02), list: labelOf(true, 0), tip: labelOf(false, 0.1) };
    L.list.keep = true;
    const rigs = {}; for (const id of ['one', 'lc', 'rlc', 'amp', 'gate']) { rigs[id] = new T.Group(); world.add(rigs[id]); }
    const m4 = new T.Matrix4(), p3 = V3(), s3 = V3(), ONE = V3(1, 1, 1);
    // a wire from point to point; stretch: the same rod laid between two other points
    const rod = (parent, paint, r = 0.014) => add(parent, cyl(r, r, 1, 6), paint, 0, 0, 0, false);
    function stretch(one, a, b) { const p = V3(...a), q = V3(...b); one.scale.y = p.distanceTo(q); one.position.copy(p).add(q).multiplyScalar(0.5); one.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); }
    const lead = (parent, paint, points, r) => { for (let k = 1; k < points.length; k++) stretch(rod(parent, paint, r), points[k - 1], points[k]); };
    const setArrow = (arrow, at, dir, long) => { arrow.visible = Math.abs(long) > 1e-4; if (!arrow.visible) return; const way = s3.copy(dir).multiplyScalar(Math.sign(long)); arrow.position.copy(at).addScaledVector(way, -Math.abs(long) / 2); arrow.setLength(Math.abs(long)); arrow.aim(way); };   // (at: its middle)
    const arrowsOf = (parent, n) => Array.from({ length: n }, () => { const one = kit.arrow(INK.i, 0.013); parent.add(one); return one; });
    const PER_A = 1;   // an arrow's length for 1 A: 1 cm for 100 mA, in every circuit

    // ====================================== the parts ======================================
    // a box with a display
    function meter(parent, x, z) { const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); add(g, box(0.54, 0.3, 0.34), M.box, 0, 0.15, 0); const face = S.screenBox(g, 0.4, 0.2, 0, 0.16, 0.15); return { g, write: (...text) => face.userData.write(...text) }; }
    // the supply: a display, and a knob on its top for the frequency
    function supply(parent, x, z) {
      const one = meter(parent, x, z), knob = new T.Group(); knob.position.set(0, 0.3, 0); one.g.add(knob); add(knob, cyl(0.1, 0.11, 0.09, 28), M.dark, 0, 0.045, 0); add(knob, box(0.02, 0.012, 0.09), M.gold, 0, 0.095, -0.05);
      return { ...one, at: V3(x, 0.36, z), set(f, lo, hi) { knob.rotation.y = 2.4 - 4.8 * (f - lo) / (hi - lo); one.write('교류 전원', `${whole(f) ? f : fix(f, 1)} Hz`); } };
    }
    const base = (g) => { add(g, box(1.0, 0.05, 0.62), M.wood, 0, 0.025, 0); for (const x of [-0.45, 0.45]) add(g, cyl(0.025, 0.025, 0.08, 12), M.gold, x, 0.09, 0); };
    // a resistor whose contact slides along: the length of wire used goes as its resistance. most: at the far end (Ω)
    function makeR(parent, most) {
      const g = new T.Group(); parent.add(g); base(g); const Y = 0.28, tube = 0.76, x0 = -tube / 2;
      add(g, cyl(0.085, 0.085, tube, 28), M.card, 0, Y, 0).rotation.z = Math.PI / 2; for (const x of [-0.41, 0.41]) add(g, box(0.05, 0.3, 0.2), M.dark, x, 0.2, 0);
      const wind = new T.InstancedMesh(new T.TorusGeometry(0.09, 0.006, 6, 28).rotateY(Math.PI / 2), M.copper, 40); wind.frustumCulled = false; for (let k = 0; k < 40; k++) wind.setMatrixAt(k, m4.makeTranslation(x0 + (k + 0.5) / 40 * tube, Y, 0)); g.add(wind);
      add(g, cyl(0.012, 0.012, 0.82, 8), M.steel, 0, Y + 0.17, 0).rotation.z = Math.PI / 2;
      const slide = new T.Group(); g.add(slide); add(slide, box(0.07, 0.1, 0.08), M.gold, 0, Y + 0.17, 0); add(slide, box(0.03, 0.06, 0.02), M.copper, 0, Y + 0.11, 0);
      lead(g, M.copper, [[-0.45, 0.11, 0], [-0.4, Y, 0]]); lead(g, M.copper, [[0.45, 0.11, 0], [0.44, Y + 0.17, 0]]);
      return { g, Y, high: 0.5, per: tube / most, set(R) { slide.position.x = x0 + tube * R / most; }, grip: () => [slide.position.x, Y + 0.17, 0] };
    }
    // a parallel-plate capacitor: the upper plate slides along and the part that faces the lower goes as the capacitance. most: with the plates face to face (μF)
    const PW = 0.72, PD = 0.46, PY = [0.2, 0.62], SIGN = 25e-6, SIGNS = 80;   // SIGN: the charge one sign stands for (C)
    const halton = (n, b) => { let f = 1, x = 0; for (; n > 0; n = Math.floor(n / b)) { f /= b; x += f * (n % b); } return x; };
    const SPOT = Array.from({ length: SIGNS }, (_, k) => [halton(k + 1, 2), halton(k + 1, 3)]);
    const signPaint = ['+', '−'].map((ch, k) => new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, map: kit.canvasTexture(64, 64, (q) => { q.fillStyle = k ? '#2a5fd0' : '#d8402f'; q.beginPath(); q.arc(32, 32, 30, 0, TAU); q.fill(); q.fillStyle = '#ffffff'; q.fillRect(14, 27, 36, 10); if (!k) q.fillRect(27, 14, 10, 36); }) }));
    function makeC(parent, most) {
      const g = new T.Group(); parent.add(g); base(g);
      add(g, box(PW, 0.025, PD), M.plate, 0, PY[0], 0); for (const x of [-0.28, 0.28]) add(g, cyl(0.03, 0.03, PY[0] - 0.06, 12), M.pale, x, (PY[0] + 0.05) / 2, 0);
      const upper = new T.Group(); g.add(upper); add(upper, box(PW, 0.025, PD), M.plate, 0, PY[1], 0); add(upper, cyl(0.035, 0.035, 0.09, 16), M.gold, 0, PY[1] + 0.055, 0); add(upper, box(0.08, 0.05, 0.08), M.pale, 0, PY[1], -PD / 2 - 0.02);
      add(g, box(1.3, 0.03, 0.04), M.pale, 0.24, PY[1], -PD / 2 - 0.06); for (const x of [-0.38, 0.86]) add(g, box(0.05, PY[1], 0.05), M.pale, x, PY[1] / 2, -PD / 2 - 0.06);
      lead(g, M.copper, [[-0.45, 0.11, 0], [-PW / 2, PY[0], 0]]); const tail = rod(g, M.copper);
      const slab = add(g, box(PW, PY[1] - PY[0] - 0.05, PD), M.teflon, 0, (PY[0] + PY[1]) / 2, 0, false, false); slab.visible = false;
      const signs = signPaint.map((paint) => { const one = new T.InstancedMesh(new T.PlaneGeometry(0.075, 0.075), paint, SIGNS); one.frustumCulled = false; one.renderOrder = 9; g.add(one); return one; });
      const fieldPaint = new T.MeshBasicMaterial({ color: INK.e, transparent: true, opacity: 0.85 }), stems = new T.InstancedMesh(cyl(0.004, 0.004, PY[1] - PY[0] - 0.03, 5), fieldPaint, SIGNS), heads = new T.InstancedMesh(new T.ConeGeometry(0.016, 0.055, 8), fieldPaint, SIGNS); for (const one of [stems, heads]) { one.frustumCulled = false; g.add(one); }
      const flip = new T.Quaternion().setFromAxisAngle(XX, Math.PI), keep = new T.Quaternion();
      return {
        g, high: 0.72, per: -PW / most, slab, set(C) { upper.position.x = PW * (1 - C / most); stretch(tail, [0.45, 0.11, 0], [upper.position.x + PW / 2 - 0.02, PY[1], 0]); }, grip: () => [upper.position.x, PY[1] + 0.04, 0],
        // q: the upper plate's charge (C). The last sign grows with the part left over.
        charge(q, showSigns, showField) {
          const n = Math.min(SIGNS, Math.abs(q) / SIGN), many = n < 0.02 ? 0 : Math.ceil(n - 1e-9), s = upper.position.x, x0 = -PW / 2 + s + 0.04, wide = PW - s - 0.08, facing = view.camera.quaternion;
          for (let k = 0; k < many; k++) {
            const x = x0 + wide * SPOT[k][0], z = (SPOT[k][1] - 0.5) * (PD - 0.08), part = Math.min(1, n - k), size = s3.set(part, part, part), up = q > 0 ? 0 : 1;
            signs[up].setMatrixAt(k, m4.compose(p3.set(x, PY[1] - 0.045, z), facing, size)); signs[1 - up].setMatrixAt(k, m4.compose(p3.set(x, PY[0] + 0.045, z), facing, size));
            s3.set(part, 1, part); stems.setMatrixAt(k, m4.compose(p3.set(x, (PY[0] + PY[1]) / 2, z), keep, s3)); s3.set(part, part, part); heads.setMatrixAt(k, m4.compose(p3.set(x, (PY[0] + PY[1]) / 2, z), q > 0 ? flip : keep, s3));
          }
          for (const one of signs) { one.count = showSigns ? many : 0; one.instanceMatrix.needsUpdate = true; } for (const one of [stems, heads]) { one.count = showField ? many : 0; one.instanceMatrix.needsUpdate = true; }
        },
      };
    }
    // an upright coil with a core that is pushed in: how deep goes as the inductance (20–100 mH)
    const CR = 0.17, CH = 0.54, CY = 0.12, OUT = 0.42;
    function makeL(parent) {
      const g = new T.Group(); parent.add(g); base(g);
      const n = 21, wind = new T.InstancedMesh(new T.TorusGeometry(CR, 0.011, 6, 40).rotateX(Math.PI / 2), M.copper, n); wind.frustumCulled = false; wind.castShadow = true; for (let k = 0; k < n; k++) wind.setMatrixAt(k, m4.makeTranslation(0, CY + (k + 0.5) / n * CH, 0)); g.add(wind);
      for (const y of [CY - 0.03, CY + CH + 0.02]) add(g, kit.ringGeometry(CR - 0.05, CR + 0.05, 0.02), M.pale, 0, y, 0);
      const core = new T.Group(); g.add(core); add(core, cyl(0.1, 0.1, CH, 28), M.iron, 0, CY + CH / 2, 0); add(core, cyl(0.05, 0.05, 0.12, 16), M.gold, 0, CY + CH + 0.06, 0);
      lead(g, M.copper, [[-0.45, 0.11, 0], [-CR, CY + 0.01, 0]]); lead(g, M.copper, [[0.45, 0.11, 0], [0.34, CY + CH, 0], [CR, CY + CH, 0]]);
      return { g, high: CY + CH + 0.1, per: -OUT / 80, set(mH) { core.position.y = OUT * (100 - mH) / 80; }, grip: () => [0, core.position.y + CY + CH + 0.07, 0] };
    }

    // ====================================== 1. one part at a time ======================================
    const BACK = -0.3, FRONT = 0.62, HALF = 1.6;
    const loop = (parent, gaps) => { const y = 0.1; for (const [a, b, z] of gaps) lead(parent, M.copper, [[a, y, z], [b, y, z]]); for (const x of [-HALF, HALF]) lead(parent, M.copper, [[x, y, BACK], [x, y, FRONT]]); };
    const boardOf = (parent, w, d, z) => { const one = add(parent, box(w, 0.04, d), M.board, 0, 0.0, z); one.castShadow = false; };
    const one = { src: supply(rigs.one, -1.0, FRONT), amm: meter(rigs.one, 1.0, FRONT), arrows: arrowsOf(rigs.one, 3), parts: { R: makeR(rigs.one, 100), C: makeC(rigs.one, 50), L: makeL(rigs.one) } };
    boardOf(rigs.one, 3.5, 2.75, -0.45); loop(rigs.one, [[-HALF, -0.5, BACK], [0.5, HALF, BACK], [-HALF, -1.27, FRONT], [-0.73, 0.73, FRONT], [1.27, HALF, FRONT]]);
    for (const x of [-0.5, 0.5]) add(rigs.one, cyl(0.035, 0.035, 0.13, 14), M.gold, x, 0.08, BACK);
    const SLOT = V3(0, 0.02, BACK), SHELF = [V3(-1.05, 0.02, -1.25), V3(1.05, 0.02, -1.25)], SLAB = V3(0.7, 0.17, 0.2);
    const spare = add(rigs.one, box(PW * 0.7, 0.37 * 0.7, PD * 0.7), M.teflon, SLAB.x, SLAB.y, SLAB.z, false, false);
    const homeOf = (kind) => { const part = vals().part; if (kind === part) return SLOT; return SHELF[['R', 'C', 'L'].filter((k) => k !== part).indexOf(kind)]; };
    for (const kind of ['R', 'C', 'L']) one.parts[kind].g.position.copy(homeOf(kind));
    // ====================================== 2. a charged capacitor let go through an inductor ======================================
    const lc = { L: makeL(rigs.lc), C: makeC(rigs.lc, 100), arrows: arrowsOf(rigs.lc, 2), going: false, over: false };
    boardOf(rigs.lc, 3.5, 1.75, 0.15); lc.L.g.position.set(-1.1, 0.02, BACK); lc.C.g.position.set(0.2, 0.02, BACK);
    {
      const y = 0.1, g = rigs.lc; lead(g, M.copper, [[-0.65, y, BACK], [-0.25, y, BACK]]);   // the lower plate to the coil's top end
      lead(g, M.copper, [[-1.55, y, BACK], [-1.55, y, FRONT], [-1.2, y, FRONT]]); lead(g, M.copper, [[-0.3, y, FRONT], [0.12, y, FRONT]]); lc.plain = new T.Group(); g.add(lc.plain); lead(lc.plain, M.copper, [[-1.2, y, FRONT], [-0.3, y, FRONT]]);   // the coil's lower end to the switch's left contact
      lead(g, M.copper, [[0.65, y, BACK], [0.8, y, BACK], [0.8, y, 0.25], [0.4, y, 0.25], [0.4, y, FRONT]]);   // the upper plate to the switch's middle
      lead(g, M.red, [[0.68, y, FRONT], [0.95, y, FRONT]]); lead(g, M.dark, [[1.5, y, FRONT], [1.62, y, FRONT], [1.62, y, -0.72], [-0.45, y, -0.72], [-0.45, y, BACK]]);
      add(g, box(0.6, 0.06, 0.3), M.wood, 1.22, 0.05, FRONT); add(g, cyl(0.1, 0.1, 0.36, 24), M.dark, 1.27, 0.18, FRONT).rotation.z = Math.PI / 2; add(g, cyl(0.101, 0.101, 0.1, 24), M.gold, 1.05, 0.18, FRONT).rotation.z = Math.PI / 2; add(g, cyl(0.03, 0.03, 0.05, 12), M.steel, 0.98, 0.18, FRONT).rotation.z = Math.PI / 2;
      add(g, box(0.66, 0.06, 0.26), M.wood, 0.4, 0.05, FRONT); for (const x of [0.16, 0.64]) add(g, box(0.05, 0.1, 0.1), M.steel, x, 0.12, FRONT); add(g, box(0.06, 0.08, 0.08), M.steel, 0.4, 0.11, FRONT);
    }
    lc.arm = new T.Group(); lc.arm.position.set(0.4, 0.14, FRONT); rigs.lc.add(lc.arm); add(lc.arm, box(0.03, 0.27, 0.04), M.copper, 0, 0.13, 0); add(lc.arm, cyl(0.03, 0.03, 0.12, 12), M.dark, 0, 0.29, 0);
    lc.R = new T.Group(); lc.R.position.set(-0.55, 0, FRONT); rigs.lc.add(lc.R); add(lc.R, cyl(0.055, 0.055, 0.32, 20), M.card, 0, 0.12, 0).rotation.z = Math.PI / 2; for (const x of [-0.09, 0, 0.09]) add(lc.R, cyl(0.057, 0.057, 0.03, 20), M.dark, x, 0.12, 0).rotation.z = Math.PI / 2;
    lc.vary = makeR(rigs.lc, 80); lc.vary.g.position.set(-0.75, 0.02, FRONT);   // (advanced: in the place of a stretch of the wire)
    // the lines of the coil's field: closed curves about its wall, one for so much flux linked (Wb·turns), more the larger L·i
    const LINK = 1.25e-3, lines = [];
    {
      // of an even coil of rings; followed from its middle height out to where they are cut off
      const a = CR, half = CH / 2, field = (r, y) => { let br = 0, by = 0; for (let k = 0; k < 24; k++) for (let j = 0; j < 24; j++) { const u = TAU * (j + 0.5) / 24, dy = y - ((k + 0.5) / 24 * 2 - 1) * half, dx = r - a * Math.cos(u), dz = a * Math.sin(u), d = (dx * dx + dz * dz + dy * dy) ** 1.5; br += dy * Math.cos(u) / d; by += (a - r * Math.cos(u)) / d; } const m = Math.hypot(br, by); return [br / m, by / m]; };
      const most = Math.ceil(V0 * Math.sqrt(0.1 * 1e-4) / LINK), geo = new T.ConeGeometry(0.02, 0.07, 10), head0 = V3();
      for (let k = 0; k < most; k++) {
        const r0 = a * 0.86 * Math.sqrt((((k * 7) % most) + 0.6) / most), pts = [[r0, 0]]; let r = r0, y = 0;
        for (let n = 0; n < 400 && y < 0.78 && r < 0.62 && y >= 0; n++) { const h = 0.016, [b, c] = field(r, y), [d, e] = field(Math.abs(r + b * h / 2), y + c * h / 2); r = Math.abs(r + d * h); y += e * h; pts.push([r, y]); } if (y < 0) pts[pts.length - 1] = [r, 0];
        const paint = new T.MeshBasicMaterial({ color: INK.b, transparent: true }), g = new T.Group(); g.position.set(-1.1, 0.02 + CY + half, BACK); g.rotation.y = k * 2.39996; rigs.lc.add(g);
        const all = [...pts.slice(1).reverse().map(([u, w]) => V3(u, -w, 0)), ...pts.map(([u, w]) => V3(u, w, 0))]; add(g, new T.TubeGeometry(new T.CatmullRomCurve3(all), 90, 0.005, 5), paint, 0, 0, 0, false, false);
        const i = pts.findIndex(([, w]) => w >= half + 0.06), heads = i < 1 ? [] : [-1, 1].map((side) => { const [u, w] = pts[i], [u0, w0] = pts[i - 1], one = add(g, geo, paint, u, side * w, 0, false, false), way = head0.set(side * (u - u0), w - w0, 0).normalize().clone(); one.userData.aim = [1, -1].map((s) => new T.Quaternion().setFromUnitVectors(UP, way.clone().multiplyScalar(s))); return one; });
        lines.push({ g, paint, heads });
      }
    }
    // ====================================== 3. the three in series ======================================
    const rlc = { src: supply(rigs.rlc, -1.0, FRONT), amm: meter(rigs.rlc, 1.0, FRONT), arrows: arrowsOf(rigs.rlc, 3), parts: { R: makeR(rigs.rlc, 50), L: makeL(rigs.rlc), C: makeC(rigs.rlc, 100) } };
    ['R', 'L', 'C'].forEach((kind, k) => rlc.parts[kind].g.position.set((k - 1) * 1.18, 0.02, BACK)); boardOf(rigs.rlc, 4.3, 1.75, 0.1);
    { const y = 0.1; lead(rigs.rlc, M.copper, [[-1.63, y, BACK], [-1.85, y, BACK], [-1.85, y, FRONT], [-1.27, y, FRONT]]); lead(rigs.rlc, M.copper, [[1.63, y, BACK], [1.85, y, BACK], [1.85, y, FRONT], [1.27, y, FRONT]]); lead(rigs.rlc, M.copper, [[-0.73, y, FRONT], [0.73, y, FRONT]]); for (const x of [-0.59, 0.59]) lead(rigs.rlc, M.copper, [[x - 0.14, y, BACK], [x + 0.14, y, BACK]]); }

    // ====================================== 4a. the amplifier's dials ======================================
    const amp = {};
    boardOf(rigs.amp, 3.95, 1.95, 0.02);
    {
      const g = rigs.amp, y = 0.1, A = -0.5, B = 0.5; amp.src = meter(g, -1.5, 0); amp.src.write('소리 신호', '1 V');
      lead(g, M.copper, [[-1.23, y, 0], [-1.05, y, 0]]); for (const z of [A, B]) lead(g, M.copper, [[-1.05, y, 0], [-1.05, y, z], [-0.82, y, z]]);
      // the capacitor and the inductor, small ones
      add(g, box(0.5, 0.04, 0.34), M.wood, -0.6, 0.04, A); for (const x of [-0.05, 0.05]) add(g, box(0.02, 0.26, 0.26), M.plate, -0.6 + x, 0.2, A); lead(g, M.copper, [[-0.82, y, A], [-0.65, 0.16, A]]); lead(g, M.copper, [[-0.55, 0.16, A], [-0.38, y, A]]);
      add(g, box(0.5, 0.04, 0.34), M.wood, -0.6, 0.04, B); const wind = new T.InstancedMesh(new T.TorusGeometry(0.09, 0.011, 6, 28).rotateY(Math.PI / 2), M.copper, 14); for (let k = 0; k < 14; k++) wind.setMatrixAt(k, m4.makeTranslation(-0.6 + (k - 6.5) * 0.026, 0.17, B)); wind.frustumCulled = false; g.add(wind); lead(g, M.copper, [[-0.82, y, B], [-0.77, 0.17, B]]); lead(g, M.copper, [[-0.43, 0.17, B], [-0.38, y, B]]);
      const face = kit.canvasTexture(256, 256, (q) => { q.fillStyle = '#f2efe9'; q.beginPath(); q.arc(128, 128, 126, 0, TAU); q.fill(); q.fillStyle = '#2b3550'; q.font = '600 30px Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let k = 0; k <= 10; k++) { const a = -2.4 + 0.48 * k; q.fillText(String(k), 128 + 104 * Math.sin(a), 128 - 104 * Math.cos(a)); } }), facePaint = new T.MeshStandardMaterial({ map: face, transparent: true, roughness: 1 });
      amp.dials = [A, B].map((z) => { add(g, box(0.62, 0.1, 0.62), M.box, 0.12, 0.06, z); const f = add(g, new T.CircleGeometry(0.3, 40), facePaint, 0.12, 0.113, z, false); f.rotation.x = -Math.PI / 2; const knob = new T.Group(); knob.position.set(0.12, 0.11, z); g.add(knob); add(knob, cyl(0.15, 0.17, 0.16, 32), M.dark, 0, 0.08, 0); add(knob, box(0.025, 0.012, 0.14), M.gold, 0, 0.165, -0.075); lead(g, M.copper, [[-0.38, y, z], [-0.19, y, z]]); lead(g, M.copper, [[0.43, y, z], [0.68, y, z], [0.68, y, 0]]); return { z, knob, set(d) { knob.rotation.y = 2.4 - 0.48 * d; } }; });
      lead(g, M.copper, [[0.68, y, 0], [1.05, y, 0]]);
      add(g, box(0.6, 0.86, 0.4), M.dark, 1.36, 0.45, -0.25); add(g, cyl(0.24, 0.24, 0.03, 40), M.steel, 1.36, 0.42, -0.045).rotation.x = Math.PI / 2; add(g, new T.ConeGeometry(0.21, 0.1, 40, 1, true), mat(0xe9dcc0, { side: T.DoubleSide }), 1.36, 0.42, -0.06).rotation.x = -Math.PI / 2; add(g, new T.SphereGeometry(0.07, 20, 14), M.dark, 1.36, 0.42, -0.06);
      lead(g, M.copper, [[1.05, y, 0], [1.05, 0.3, -0.05], [1.2, 0.35, -0.05]]); lead(g, M.dark, [[1.7, y, -0.2], [1.75, y, -0.2], [1.75, y, 0.85], [-1.86, y, 0.85], [-1.86, y, 0], [-1.77, y, 0]]);
      // the speaker's current for each sound: a bar, 1 cm for 10 mA
      amp.bars = [[1.24, LOW], [1.48, HIGH]].map(([x, color]) => { add(g, box(0.2, 0.02, 0.16), M.pale, x, 0.03, 0.45); return add(g, box(0.13, 1, 0.1), mat(color), x, 0, 0.45); });
    }
    // ====================================== 4b. a small security gate ======================================
    const GY = 0.86, gate = { x: -11, things: {} };   // x: where the thing is (cm from the coils' axis)
    boardOf(rigs.gate, 3.3, 1.95, 0);
    {
      const g = rigs.gate; [-0.6, 0.6].forEach((z, k) => { const paint = k ? M.copper : mat(0xa8623a, { roughness: 0.45, metalness: 0.3 }); for (let j = 0; j < 4; j++) add(g, new T.TorusGeometry(0.585 + (j % 2) * 0.03, 0.017, 8, 72), paint, 0, GY, z + (j < 2 ? -0.017 : 0.017)); add(g, cyl(0.03, 0.03, GY - 0.62, 12), M.pale, 0, (GY - 0.6) / 2, z); add(g, box(0.5, 0.05, 0.14), M.wood, 0, 0.045, z); });
      gate.src = meter(g, -1.25, -0.62); gate.src.write('10 kHz', '100 mA'); gate.amm = meter(g, 1.25, 0.6); lead(g, M.copper, [[-0.98, 0.1, -0.6], [-0.05, 0.1, -0.6], [-0.05, 0.27, -0.6]]); lead(g, M.dark, [[-0.98, 0.1, -0.66], [0.05, 0.1, -0.66], [0.05, 0.27, -0.6]]);
      lead(g, M.copper, [[0.05, 0.27, 0.6], [0.05, 0.1, 0.62], [0.98, 0.1, 0.62]]); lead(g, M.dark, [[-0.05, 0.27, 0.6], [-0.05, 0.1, 0.7], [0.5, 0.1, 0.7]]); lead(g, M.dark, [[0.62, 0.1, 0.7], [0.98, 0.1, 0.7]]);
      add(g, box(0.02, 0.2, 0.18), M.plate, 0.53, 0.13, 0.7); add(g, box(0.02, 0.2, 0.18), M.plate, 0.59, 0.13, 0.7);
      add(g, box(3.0, 0.03, 0.05), M.steel, 0, 0.05, 0.3); gate.cart = new T.Group(); g.add(gate.cart); add(gate.cart, box(0.24, 0.06, 0.14), M.dark, 0, 0.09, 0.3); add(gate.cart, cyl(0.012, 0.012, GY - 0.1, 8), M.pale, 0, GY / 2 + 0.05, 0.29);
      for (const [id, o] of Object.entries(THINGS)) gate.things[id] = add(gate.cart, cyl(o.r * 10, o.r * 10, 0.02, 48), o.metal ? mat(0xe3e7ee, { roughness: 0.6 }) : mat(0xd9b8c8), 0, GY, 0.3); for (const one of Object.values(gate.things)) one.rotation.x = Math.PI / 2;
      gate.lampPaint = [new T.MeshBasicMaterial({ color: '#ff5a3c' }), mat(0x8a5a52)]; add(g, cyl(0.05, 0.06, 0.05, 20), M.dark, 1.25, 0.33, 0.6); gate.lamp = add(g, new T.SphereGeometry(0.06, 20, 14), gate.lampPaint[1], 1.25, 0.39, 0.6);
    }
    // its lines: short rods end to end, as many as there can be, and a head at the end of each
    {
      const paint = new T.MeshBasicMaterial({ color: INK.b }), most = GATE_LINES.count * GATE_LINES.points, up = V3(), q = new T.Quaternion();
      gate.rods = new T.InstancedMesh(cyl(0.006, 0.006, 1, 5), paint, most); gate.heads = new T.InstancedMesh(new T.ConeGeometry(0.022, 0.075, 10), paint, GATE_LINES.count); for (const one of [gate.rods, gate.heads]) { one.frustumCulled = false; rigs.gate.add(one); }
      let drawn = '';
      gate.lines = (on, thing, key) => {
        gate.rods.visible = gate.heads.visible = on; if (!on || key === drawn) return; drawn = key; let n = 0;
        gateLines(gate.x / 100, thing).forEach((pts, k) => {
          for (let j = 1; j < pts.length; j++) {
            const [u, w] = pts[j - 1], [u1, w1] = pts[j], long = Math.hypot(u1 - u, w1 - w);
            q.setFromUnitVectors(UP, up.set((u1 - u) / long, 0, (w1 - w) / long)); gate.rods.setMatrixAt(n++, m4.compose(p3.set((u + u1) * 5, GY, (w + w1) * 5), q, s3.set(1, long * 10.5, 1)));
          }
          const [u, w] = pts.at(-2), [u1, w1] = pts.at(-1), long = Math.hypot(u1 - u, w1 - w); q.setFromUnitVectors(UP, up.set((u1 - u) / long, 0, (w1 - w) / long)); gate.heads.setMatrixAt(k, m4.compose(p3.set(u1 * 10, GY, w1 * 10), q, ONE));
        });
        gate.rods.count = n; gate.rods.instanceMatrix.needsUpdate = gate.heads.instanceMatrix.needsUpdate = true;
      };
    }
    const made = {}, thingNow = () => (made[vals().thing] = made[vals().thing] || createThing(vals().thing)), bareI = createThing('plastic'); bareI.I = abs(div([0, -TAU * GATE.f * GM * GATE.I], [GR, 0]));

    // ====================================== the state ======================================
    let clockT = 0;
    const setOne = () => { const v = vals(); return { f: v.f1, R: v.part === 'R' ? v.r1 : 0, L: v.part === 'L' ? v.l1 * 1e-3 : 0, C: v.part === 'C' ? farads(v) * 1e-6 : 0 }; }, setRLC = () => { const v = vals(); return { f: v.f3, R: v.r3, L: v.l3 * 1e-3, C: v.c3 * 1e-6 }; };   // (C 0: none)
    const runs = { one: createGlide(setOne()), rlc: createGlide(setRLC()) }, stateOf = (g) => acAt(g.ph, g.now.f, g.now.R, g.now.L, g.now.C || Infinity), settled = (g) => g.u >= GLIDE;
    let since = 0;   // the phase at which the settings now had come to rest: a point of the graph is taken half a period later, the current having been at its greatest once
    const tried = { one: [], rlc: [] };   // the points: { key, x, y, kind }
    const keyNow = () => { const v = vals(); return `${v.part}${v.part === 'R' ? v.r1 : v.part === 'C' ? farads(v) : v.l1}`; }, capText = () => tidy(Number(farads(vals()).toFixed(1)));
    const atTop = (f, l, C) => Math.abs(f / f0Of(l, C) - 1) < 0.007;   // (at the resonance)
    function note() {
      const v = vals(), g = isOne(v) ? runs.one : runs.rlc, list = isOne(v) ? tried.one : tried.rlc; if (!settled(g) || g.ph - since < TAU / 2 - 1e-9) return;
      const s = stateOf(g), key = isOne(v) ? keyNow() : `${v.r3}/${v.l3}/${v.c3}`, x = g.now.f; if (list.some((p) => p.key === key && p.x === x)) return;
      list.push({ key, x, y: isOne(v) ? V0 / s.I : s.I * 1e3, kind: isOne(v) ? v.part : '', size: v.part === 'C' ? farads(v) : v.l1, ...(isRLC(v) && { R: v.r3, L: v.l3, C: v.c3, top: atTop(x, v.l3 * 1e-3, v.c3 * 1e-6) }) });
    }
    // ---------- the alternating scenes against time ----------
    const SPAN = 40;   // the time on show in its graphs (ms of the circuit)
    let heat = 0, logs = [[]], whole1 = new Set();   // the heat made in the resistor (J); [ms, mA, mJ, V, W, and the volts across R, L, C] in unbroken runs; the parts watched for a whole period
    const energyOf = (g) => { const st = stateOf(g), { R, L: l, C } = g.now; return R ? heat : C ? C * st.vC * st.vC / 2 : l * st.i * st.i / 2; };
    const mark = (g, t) => { const run = logs.at(-1), ms = t * 1e3 / SLOW, st = stateOf(g); run.push([ms, st.i * 1e3, energyOf(g) * 1e3, st.v, st.v * st.i, st.vR, st.vL, st.vC]); while (logs.length > 1 && logs[0].at(-1)[0] < ms - SPAN) logs.shift(); if (logs[0].length > 2 && logs[0][1][0] < ms - SPAN) logs[0].shift(); };
    const power = (g) => { const i = stateOf(g).i; return g.now.R * i * i; };
    function runAC(g, from, dt) {   // in short steps, each ending where the glide does; the heat by Simpson's rule
      if (!settled(g)) { if (logs.at(-1).length) logs.push([]); } else if (!logs.at(-1).length) mark(g, from);   // (nothing is drawn while the settings glide: that is not how a real current goes over)
      for (let left = dt; left > 1e-12;) {
        const gliding = !settled(g), h = Math.min(left, 1 / 60, gliding ? GLIDE - g.u : 1), a = power(g); g.run(h / 2); const b = power(g); g.run(h / 2); heat += (a + 4 * b + power(g)) * h / 6 / SLOW; left -= h;
        if (gliding && GLIDE - g.u < 1e-12) { g.u = GLIDE; since = g.ph; } if (settled(g)) mark(g, from + dt - left);
      }
    }
    // A prediction is told only by what has been seen since it was made: { from: the phase then, at: the points watched for half a period since, parts: those watched for a whole one }.
    let fresh = {}, told = 0;   // (told: until when the answer before stays on the screen; the next waits)
    function watch(g, point) {
      for (const one of Object.values(fresh)) {
        if (g.ph - one.from >= TAU - 1e-9) one.parts.add(vals().part);
        if (settled(g) && g.ph - Math.max(since, one.from) >= TAU / 2 - 1e-9 && !one.at.some((p) => p.key === point.key && p.x === point.x)) one.at.push(point);
      }
    }
    const waits = () => due || performance.now() < told;
    function askOne() {
      const v = vals(), g = runs.one; if (g.ph >= TAU - 1e-9) whole1.add(v.part); watch(g, { key: keyNow(), x: v.f1 }); if (waits() || !settled(g)) return;
      const pair = (id) => fresh[id]?.at.some((p) => fresh[id].at.some((q) => p.key === keyNow() && q.key === p.key && q.x === p.x * 2)), seen = (id) => fresh[id]?.parts;
      if (v.part === 'C' && v.capQ && !answers.capQ && pair('capQ')) due = { id: 'capQ', answer: 'twice' }; else if (v.part === 'L' && v.indQ && !answers.indQ && pair('indQ')) due = { id: 'indQ', answer: 'half' };
      else if (v.heatQ && !answers.heatQ && seen('heatQ')?.size === 3) due = { id: 'heatQ', answer: 'R' }; else if (ctx.advanced && v.part === 'C' && v.aheadQ && !answers.aheadQ && seen('aheadQ')?.has('C')) due = { id: 'aheadQ', answer: 'ahead' };
    }
    function askRLC() {   // told once the resonance has been seen with two resistances, or with two capacitances
      const v = vals(), g = runs.rlc, l = v.l3 * 1e-3, C = v.c3 * 1e-6; watch(g, { x: v.f3, key: `${v.r3}/${v.l3}/${v.c3}`, R: v.r3, L: v.l3, C: v.c3, y: stateOf(g).I, top: atTop(v.f3, l, C) }); if (waits() || !settled(g)) return;
      const at = (id) => fresh[id]?.at || [], two = (id, same, other) => at(id).some((p) => p.top && at(id).some((q) => q.top && same.every((k) => p[k] === q[k]) && p[other] !== q[other]));
      if (v.lessQ && !answers.lessQ && two('lessQ', ['L', 'C'], 'R')) due = { id: 'lessQ', answer: 'same' }; else if (v.moreQ && !answers.moreQ && two('moreQ', ['L'], 'C')) due = { id: 'moreQ', answer: 'down' };
      else if (ctx.advanced && v.peakCQ && !answers.peakCQ && at('peakCQ').some((p) => p.top && at('peakCQ').some((q) => q.key === p.key && q.x < p.x && q.y / q.x > p.y / p.x * 1.002))) due = { id: 'peakCQ', answer: 'low' };   // (the capacitor's greatest voltage goes as I/f: seen larger a little below the resonance)
    }
    let dialFrom = null;   // where the dials stood when a prediction about them was made: told once that one alone has been turned up by 3 or more (from the lowest it has stood at since)
    function askAmp() {
      const v = vals(); if (due || !dialFrom) return;
      if (v.trebQ && !answers.trebQ && v.bass === dialFrom.trebQ?.bass && v.treble - dialFrom.trebQ.treble >= 3) due = { id: 'trebQ', answer: 'high' };
      else if (v.bassQ && !answers.bassQ && v.treble === dialFrom.bassQ?.treble && v.bass - dialFrom.bassQ.bass >= 3) due = { id: 'bassQ', answer: 'low' };
    }
    function dialMoved(id) { const v = vals(), [own, other] = id === 'treble' ? ['trebQ', 'bassQ'] : ['bassQ', 'trebQ']; if (dialFrom?.[own]) dialFrom[own][id] = Math.min(dialFrom[own][id], v[id]); if (dialFrom?.[other]) dialFrom[other] = { treble: v.treble, bass: v.bass }; askAmp(); }   // (the other dial's turn is counted from here again)
    function askGate() {   // told once the thing is between the middles of the coils
      const v = vals(), metal = THINGS[v.thing].metal; if (due || Math.abs(gate.x) > 1 || !thingNow().ready) return;
      if (metal && v.metalQ && !answers.metalQ) due = { id: 'metalQ', answer: 'less' }; else if (!metal && v.plainQ && !answers.plainQ) due = { id: 'plainQ', answer: 'same' };
    }
    const signedPct = (change) => { const pct = fix(change * 100, 1); return pct === '0.0' || pct === '−0.0' ? '0.0' : change > 0 ? `+${pct}` : pct; };
    function record5() {
      const thing = thingNow(); while (!thing.ready) thing.step();
      const I = thing.currentAt(gate.x / 100), row = [THINGS[vals().thing].name, fix(Math.abs(gate.x), 1), mA(I), signedPct(I / bareI.I - 1)], last = ctx.tables.log5.rows.at(-1); ctx.tables.log5.add(row, !!last && last.join() === row.join());
    }
    // ---------- predictions and the table ----------
    let due = null;   // a prediction answered by what was just seen, told in the next picture
    const sayAt = () => (isGate(vals()) ? V3(0, 1.75, 0) : V3(0, 1.15, BACK));
    let askedAt = 0;   // when the second scene's count began: a whole period must have been seen since
    function askLC(t0, t) {   // the second scene's two, told only where nothing is lost: at the first empty moment after t0, and after a whole period
      const v = vals(), { L: l, C, R } = lcNow(), T0 = SLOW / f0Of(l, C); if (due) return;
      if (ctx.advanced && v.dampQ && !answers.dampQ && v.res2 === 'set' && damping().kind !== 'under' && t >= T0) due = { id: 'dampQ', answer: 'none' };
      if (R) return;
      if (v.zeroQ && !answers.zeroQ && Math.floor(t / T0 * 2 + 0.5 + 1e-9) > Math.floor(t0 / T0 * 2 + 0.5 + 1e-9)) due = { id: 'zeroQ', answer: 'most' };
      else if (v.peakQ && !answers.peakQ && t - askedAt >= T0 * (1 - 1e-9)) due = { id: 'peakQ', answer: '2' };
    }
    function tellDue() {
      const { id, answer } = due, mine = vals()[id]; due = null; if (!mine) return; answers[id] = answer; delete fresh[id]; told = performance.now() + 3500;
      ctx.set(id, mine);   // (set again: an open panel is drawn with the answer marked)
      flow.say(`${mine === answer ? '예측이 맞았습니다' : '예측과 다릅니다'}${{ capQ: ' (저항 역할이 절반이 됩니다)', indQ: ' (저항 역할이 2배가 됩니다)', heatQ: ' (다른 둘은 에너지를 돌려줍니다)', zeroQ: ' (에너지가 모두 자기 에너지입니다)', peakQ: ' (전하의 부호가 반대일 때도 최대입니다)', lessQ: ' (전류의 최댓값만 달라집니다)', moreQ: ' (전기 용량이 4배면 절반이 됩니다)', trebQ: ' (높은 음은 축전기 쪽 길로 잘 지나갑니다)', bassQ: ' (낮은 음은 인덕터 쪽 길로 잘 지나갑니다)', metalQ: ' (금속에 유도 전류가 흐릅니다)', plainQ: ' (플라스틱에는 유도 전류가 흐르지 않습니다)', aheadQ: ' (주기의 1/4만큼 먼저입니다)', dampQ: ' (임계 감쇠의 저항부터는 오가지 않습니다)', peakCQ: ' (진동수가 작으면 용량 리액턴스가 커집니다)' }[id]}`, sayAt(), 3.5);
    }
    function forget() { due = dialFrom = null; fresh = {}; told = 0; tried.one = []; tried.rlc = []; whole1.clear(); for (const id of Object.keys(answers)) { answers[id] = ''; if (vals()[id]) flow.set(id, ''); } }
    function record1() {
      const v = vals(), g = runs.one; if (!settled(g) || g.ph - since < TAU / 2 - 1e-9) { flow.say('재생해 반 주기가 지난 뒤에 기록해 주세요', sayAt(), 2); return; }
      const I = stateOf(g).I, row = [NAMES[v.part], { R: `${v.r1} Ω`, C: `${capText()} μF`, L: `${v.l1} mH` }[v.part], String(v.f1), mA(I), roleOf(I)], last = ctx.tables.log1.rows.at(-1); ctx.tables.log1.add(row, !!last && last.join() === row.join());
    }
    function record2() {
      const v = vals(), f = lcF(), still = damping().kind !== 'under'; if (!lc.going || (!lc.over && clockT < SLOW / f * (1 - 1e-9))) { flow.say('재생해 한 주기가 지난 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [String(v.c2), String(v.l2), v.res2 === 'none' ? '무시함' : `${lcNow().R} Ω`, still ? '진동 없음' : fix(f, 1), still ? '–' : fix(1e3 / f, 1)], last = ctx.tables.log2.rows.at(-1); ctx.tables.log2.add(row, !!last && last.join() === row.join());
    }
    function record3() {
      const v = vals(), g = runs.rlc; if (!settled(g) || g.ph - since < TAU / 2 - 1e-9) { flow.say('재생해 반 주기가 지난 뒤에 기록해 주세요', sayAt(), 2); return; }
      const row = [v.r3, v.l3, v.c3, whole(v.f3) ? v.f3 : fix(v.f3, 1), mA(stateOf(g).I), fix(stateOf(g).I * stateOf(g).xc, 2)].map(String), last = ctx.tables.log3.rows.at(-1); ctx.tables.log3.add(row, !!last && last.join() === row.join());
    }
    function record4() { const v = vals(), row = [String(v.treble), String(v.bass), ...ampNow().map((I) => mA(abs(I)))], last = ctx.tables.log4.rows.at(-1); ctx.tables.log4.add(row, !!last && last.join() === row.join()); }
    ctx.on('action', (id) => ({ rec1: record1, rec2: record2, rec3: record3, rec4: record4, rec5: record5 })[id]?.());
    // ---------- the amplifier heard (off at first): a sine for each sound, its strength as the speaker's greatest current ----------
    // Each is first brought to the loudness of 1,000 Hz for the ear (ISO 226, 60 phon: 300 Hz +5.8 dB, 3,000 Hz −3.4 dB; as in M-14), so equal currents sound about equally loud.
    const EVEN = [1.96, 0.68], LOUD = 2, sound = { ac: null, tones: [] };   // (LOUD: per A; the most of one is 0.15)
    function wake() {   // (from a press only: a browser lets no sound start otherwise)
      if (!sound.ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = sound.ac = new AC();
        sound.tones = [AMP.low, AMP.high].map((f) => { const osc = ac.createOscillator(), gain = ac.createGain(); osc.frequency.value = f; gain.gain.value = 0; osc.connect(gain); gain.connect(ac.destination); osc.start(); return { gain, level: 0 }; });
      }
      if (sound.ac.state !== 'running') sound.ac.resume().catch(() => {});   // (suspended, or iOS's "interrupted" after the phone slept)
    }
    function listen() {
      if (!sound.ac) return; const v = vals(), on = isAmp(v) && v.listen && !document.hidden, I = on ? ampNow().map(abs) : [0, 0];
      sound.tones.forEach((one, k) => { const level = I[k] * LOUD * EVEN[k]; if (Math.abs(level - one.level) < 1e-5) return; one.gain.gain.setTargetAtTime(level, sound.ac.currentTime, 0.03); one.level = level; });
    }
    document.addEventListener('visibilitychange', listen);
    const lcNow = () => { const v = vals(); return { L: v.l2 * 1e-3, C: v.c2 * 1e-6, R: v.res2 === 'some' ? RES2 : v.res2 === 'set' ? v.r2 : 0 }; }, lcState = (t = clockT) => { const { L: l, C, R } = lcNow(); return lcAt(lc.going ? t / SLOW : 0, l, C, R); };
    let gone = { key: '' };   // when a dying oscillation is taken as over (under 0.1 % of its energy left; 0.01 % with a resistance of one's own)
    const lcEnd = () => { const v = vals(), { L: l, C, R } = lcNow(), key = `${l}/${C}/${R}`; if (!R) return Infinity; if (v.res2 === 'some') return 7 * l / R * SLOW; if (gone.key !== key) gone = { key, at: lcGone(l, C, R) * SLOW }; return gone.at; };
    const damping = () => { const { L: l, C, R } = lcNow(), Rc = criticalR(l, C), k = R / Rc; return { Rc, kind: Math.abs(k - 1) < 1e-9 ? 'just' : k < 1 ? 'under' : 'over' }; };
    const lcF = () => { const { L: l, C, R } = lcNow(), w2 = 1 / (l * C) - (R / 2 / l) ** 2; return w2 > 0 && damping().kind === 'under' ? Math.sqrt(w2) / TAU : f0Of(l, C); };   // the frequency it swings at: a resistance makes it a little lower
    const eighth = () => { const { L: l, C } = lcNow(); return SLOW / (vals().res2 === 'set' ? f0Of(l, C) : lcF()) / 8; };   // (with a resistance of one's own, of the period without it: its own grows without end)
    stepOf = () => { const v = vals(); if (!isLC(v)) return 0.05; const e = eighth(), t = lc.going ? clockT : 0; return Math.min((Math.floor(t / e + 1e-6) + 1) * e, Math.max(t, lcEnd())) - t; };   // (to the next eighth)
    ctx.on('tick', (t, dt) => {
      const before = clockT; clockT = t; moved = true; if (!dt) return; const v = vals();
      if (isOne(v)) { runAC(runs.one, before, dt); askOne(); note(); } else if (isRLC(v)) { runAC(runs.rlc, before, dt); note(); askRLC(); }
      else if (isLC(v)) {
        if (lc.over) { ctx.setPlaying(false); clockT = before; ctx.seek(before); return; }
        lc.going = true; askLC(before, t); if (t >= lcEnd() - 1e-9) { lc.over = true; ctx.setPlaying(false); clockT = lcEnd(); ctx.seek(clockT); }
      } else if (isGate(v)) {
        while (!thingNow().ready) thingNow().step();
        const to = gate.x + dt * 6, end = 11; if (gate.x >= end) { ctx.setPlaying(false); clockT = before; ctx.seek(before); return; }
        if (to >= end) { ctx.setPlaying(false); clockT = t - (to - end) / 6; ctx.seek(clockT); gate.x = end; } else gate.x = to; askGate();
      }
    });
    ctx.on('play', (on) => { if (!on) return; const v = vals(); if (isLC(v) && lc.over) recharge(); if (isGate(v) && gate.x >= 11) { gate.x = -11; clockT = 0; ctx.seek(0); } });
    function recharge() { lc.going = false; lc.over = false; clockT = askedAt = 0; ctx.seek(0); moved = true; }
    function settle() {   // a setting of an alternating circuit was changed: glided to while time runs, at once while it stands
      const v = vals(), g = isOne(v) ? runs.one : runs.rlc, to = isOne(v) ? setOne() : setRLC(); if (playingNow()) g.aim(to); else { g.jump(to); if (logs.at(-1).length) logs.push([]); } since = g.ph; moved = true;
    }
    const playingNow = () => flow.isPlaying();
    const spec = Object.fromEntries(Object.values(ctx.spec.menus).flat().map((item) => [item.id, item]));

    // ====================================== framing ======================================
    // what must stand between the bars: [middle x, middle y, half width, half height], and where from
    const FRAMES = { one: [0, 0.5, 1.8, 1.12, 0.1, 1.02], lc: [-0.1, 0.55, 2.05, 1.16, 0.1, 1.05], rlc: [0.02, 0.55, 2.3, 1.1, 0.08, 1.06], amp: [0.05, 0.38, 2.25, 1.15, 0.08, 0.95], gate: [0.05, 0.66, 1.9, 1.42, 0.4, 1.12] };
    const place = () => { const v = vals(); return isUse(v) ? v.device : v.scene; };
    function frame() {
      const [x, y, w, h, theta, phi] = FRAMES[place()], H = view.renderer.domElement.clientHeight || innerHeight, k = S.upward();
      if (tall()) { view.look({ target: [x, y, 0], r: Math.max(w / S.across(), h * 1.7 / k) / 1.3, theta, phi }); return; }
      const top = 1 - 130 / H, low = -1 + 230 / H, r = Math.max(2 * h / (top - low) / k, w / S.across());   // (the title and the key above, the view bar and the premise below)
      view.look({ target: [x, y - (top + low) / 2 * r * k, 0], r, theta, phi });
    }
    // ====================================== the frame's events ======================================
    function wipe() {   // the scene put back to the start of its time
      flow.hush(); ctx.setPlaying(false); clockT = askedAt = 0; ctx.seek(0); lc.going = lc.over = false; gate.x = -11; runs.one.jump(setOne()); runs.rlc.jump(setRLC()); runs.one.ph = runs.rlc.ph = since = heat = 0; for (const one of Object.values(fresh)) one.from = 0; logs = [[]]; moved = true;
    }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, forget: ['listen'], again: () => { moved = true; }, on: {
      scene() { grab = null; wipe(); forget(); listen(); ctx.setPlayable(!isAmp(vals())); frame(); },
      change(id) {
        if (id in answers) { if (due && due.id === id) due = null; answers[id] = ''; delete fresh[id]; if (vals()[id] && (isOne(vals()) || isRLC(vals()))) fresh[id] = { from: (isOne(vals()) ? runs.one : runs.rlc).ph, at: [], parts: new Set() }; if (id === 'peakQ') askedAt = clockT; if (id === 'trebQ' || id === 'bassQ') dialFrom = { ...dialFrom, [id]: { treble: vals().treble, bass: vals().bass } }; if (id === 'trebQ' && vals().trebQ && vals().treble > 7 || id === 'bassQ' && vals().bassQ && vals().bass > 7) flow.say('다이얼을 낮춘 뒤 다시 올려 보세요', sayAt(), 2.5); if (id === 'peakCQ') { if (vals()[id]) flow.say('공명 진동수에 맞추어 재생한 뒤, 진동수를 조금씩 낮추어 보세요', sayAt(), 2.5); } else if (id === 'dampQ') { if (vals()[id] && vals().res2 !== 'set') flow.say('회로의 저항을 "직접 정함"으로 두고 저항을 키우며 재생해 보세요', sayAt(), 2.5); } else if (isLC(vals()) && vals()[id] && vals().res2 !== 'none') flow.say('회로의 저항을 "무시함"으로 두고 재생하면 확인합니다', sayAt(), 2.5); return; }
        if (id === 'listen' && vals().listen) wake(); if (id === 'treble' || id === 'bass') { if (vals().listen) wake(); dialMoved(id); } listen();
        if (id === 'device') { wipe(); forget(); ctx.setPlayable(!isAmp(vals())); frame(); }
        if (id === 'part') wipe(); else if (['f1', 'r1', 'c1', 'fill', 'l1', 'f3', 'r3', 'l3', 'c3'].includes(id)) settle();
        if (isLC(vals()) && ['l2', 'c2', 'res2', 'r2'].includes(id)) { ctx.setPlaying(false); recharge(); } if (id === 'thing') wipe();
      },
      mode(advanced) {   // the run goes on; what belongs to the advanced mode alone is let go
        if (advanced) return; for (const item of Object.values(ctx.spec.menus).flat()) if (item.advanced && item.id in answers) { answers[item.id] = ''; if (due && due.id === item.id) due = null; flow.set(item.id, ''); }
        flow.set('r2', 20); flow.restore(); moved = true;
      },
      reset() { wipe(); forget(); },
    } });
    ctx.on('action', (id) => { if (id === 'tune' && !locked('f3', rlc.src.at)) { const v = vals(); ctx.set('f3', f0Of(v.l3 * 1e-3, v.c3 * 1e-6)); } });

    // ====================================== handling ======================================
    let grab = null; const level = new T.Plane(UP, -0.3), hit = V3(), seg = [V3(), V3()];
    const near = (r, a, b = a) => Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0].set(...a), seg[1].set(...b))));
    const plus = (g, at) => [g.position.x + at[0], g.position.y + at[1], g.position.z + at[2]];
    // what slides or turns here: { id, at: where it is taken hold of, dir, per: units for 1 of its value, pad }
    function sliders() {
      const v = vals(), knob = (id, src, per) => ({ id, at: src.at.toArray(), dir: XX, per, pad: 0.12 }), part = (id, one, dir) => ({ id, at: plus(one.g, one.grip()), dir, per: one.per, pad: 0.06 });
      if (isOne(v)) return [knob('f1', one.src, 0.008), v.part === 'R' ? part('r1', one.parts.R, XX) : v.part === 'C' ? part('c1', one.parts.C, XX) : part('l1', one.parts.L, UP)];
      if (isLC(v)) return [part('l2', lc.L, UP), part('c2', lc.C, XX), ...(v.res2 === 'set' ? [part('r2', lc.vary, XX)] : [])];
      if (isRLC(v)) return [knob('f3', rlc.src, 0.006), part('r3', rlc.parts.R, XX), part('l3', rlc.parts.L, UP), part('c3', rlc.parts.C, XX)];
      if (isAmp(v)) return amp.dials.map((d, k) => ({ id: k ? 'bass' : 'treble', at: [0.12, 0.2, d.z], dir: XX, per: 0.07, pad: 0.2 }));
      return [];
    }
    view.setTool({
      pick(r) {
        const v = vals(), list = sliders().map((one) => ({ ...one, d: near(r, one.at) - one.pad }));
        if (isOne(v)) { for (const kind of ['R', 'C', 'L']) if (kind !== v.part) { const o = one.parts[kind], p = o.g.position; list.push({ id: 'part', kind, d: near(r, [p.x - 0.3, 0.2, p.z], [p.x + 0.3, 0.2, p.z]) - 0.2 }, { id: 'part', kind, d: near(r, [p.x, 0.2, p.z], [p.x, o.high, p.z]) - 0.15 }); } if (v.part === 'C') list.push({ id: 'fill', d: v.fill ? near(r, plus(one.parts.C.g, [-0.15, 0.4, 0.1]), plus(one.parts.C.g, [0.15, 0.4, 0.1])) - 0.05 : near(r, [SLAB.x - 0.15, SLAB.y, SLAB.z], [SLAB.x + 0.15, SLAB.y, SLAB.z]) - 0.1 }); }
        if (isLC(v)) list.push({ id: 'sw', d: near(r, [0.2, 0.2, FRONT], [0.6, 0.2, FRONT]) - 0.12 });
        if (isGate(v)) list.push({ id: 'thing', d: near(r, [gate.x / 10, GY, 0.3]) - Math.max(0.1, THINGS[v.thing].r * 10 - 0.05) }, { id: 'thing', d: near(r, [gate.x / 10, 0.09, 0.3], [gate.x / 10, GY, 0.3]) - 0.02 });
        const best = list.sort((a, b) => a.d - b.d)[0]; return best && best.d < 0.08 ? best : null;
      },
      cursor: (grip) => (grip ? (['fill', 'sw'].includes(grip.id) ? 'pointer' : 'grab') : ''),
      start(grip, r) {
        const v = vals(); grab = { ...grip, moved: false };
        if (grip.id === 'part') { const p = r.intersectPlane(level, hit); if (p) grab.off = one.parts[grip.kind].g.position.clone().sub(p); }
        else if (grip.id === 'thing') { const x = S.along(r, V3(0, GY, 0.3), XX); if (x === null) return false; grab.off = x - gate.x / 10; }
        else if (grip.dir) { const x = S.along(r, V3(...grip.at), grip.dir); if (x === null) return false; grab.x0 = x; grab.v0 = v[grip.id]; }
        return true;
      },
      move(r) {
        const v = vals(); moved = true;
        if (grab.id === 'part') { const p = r.intersectPlane(level, hit); if (!p || !grab.off) return; const to = p.clone().add(grab.off); to.y = 0.02; if (grab.moved || to.distanceTo(homeOf(grab.kind)) > 0.08) { grab.moved = true; to.x = clamp(to.x, -1.6, 1.6); to.z = clamp(to.z, -1.4, 0.4); grab.to = to; } }
        else if (grab.id === 'thing') { const x = S.along(r, V3(0, GY, 0.3), XX); if (x === null) return; if (!grab.moved) { grab.moved = true; ctx.setPlaying(false); } gate.x = clamp((x - grab.off) * 10, -11, 11); clockT = (gate.x + 11) / 6; ctx.seek(clockT); askGate(); }
        else if (grab.dir) {
          const x = S.along(r, V3(...grab.at), grab.dir); if (x === null) return; const { min, max, step } = spec[grab.id], to = clamp(Math.round((grab.v0 + (x - grab.x0) / grab.per) / step) * step, min, max);
          if (Math.abs(x - grab.x0) < 0.012 && !grab.moved) return; grab.moved = true; if (to !== v[grab.id] && !locked(grab.id, V3(...grab.at))) ctx.set(grab.id, to);
        }
      },
      end() {
        const held = grab; grab = null; moved = true; if (!held) return; const v = vals();
        if (held.id === 'part' && (!held.moved || (held.to && Math.hypot(held.to.x - SLOT.x, held.to.z - SLOT.z) < 0.6)) && !locked('part', V3(0, 0.9, BACK))) ctx.set('part', held.kind);
        if (held.id === 'fill') ctx.set('fill', !v.fill);
        if (held.id === 'sw') { if (lc.going) { ctx.setPlaying(false); recharge(); } else ctx.setPlaying(true); }
      },
    });

    // ====================================== drawing ======================================
    const signed = (x, d) => (x > 0 && Number(fix(x, d).replace('−', '-')) !== 0 ? '+' : '') + fix(x, d), mA = (x) => fix(x * 1e3, 1), gold = (text) => `<span style="color: ${GOLD}">${text}</span>`;
    const over = (g, high) => V3(g.position.x, g.position.y + high, g.position.z), hint = (text) => flow.hint(text);
    const roleOf = (I) => fix(V0 * 1e4 / Math.round(I * 1e4), 1);   // (from the current as written)
    function drawOne(out) {
      const v = vals(), s = stateOf(runs.one), peak = acAt(0, v.f1, setOne().R, setOne().L, setOne().C || Infinity), P = one.parts, top = { R: P.R.high, C: P.C.high + 0.05, L: P.L.grip()[1] + 0.1 };
      one.src.set(v.f1, 50, 200); P.R.set(v.r1); P.C.set(v.c1); P.L.set(v.l1); P.C.slab.visible = v.fill; spare.visible = v.part === 'C' && !v.fill; one.amm.write('전류 최댓값', `${mA(peak.I)} mA`);
      P.C.charge(v.part === 'C' ? -s.q : 0, v.charges, false);   // (a current that is + runs along the back to the right: it brings its charge to the lower plate, and takes as much from the upper)
      const long = v.flow ? s.i * PER_A : 0; setArrow(one.arrows[0], V3(-1.05, 0.14, BACK), XX, long); setArrow(one.arrows[1], V3(1.05, 0.14, BACK), XX, long); setArrow(one.arrows[2], V3(0, 0.14, FRONT), XX, -long);
      const text = { R: `저항 ${v.r1} Ω`, C: `축전기 ${capText()} μF`, L: `인덕터 ${v.l1} mH` }; for (const kind of ['R', 'C', 'L']) name(L[kind], true, over(P[kind].g, top[kind]), kind === v.part ? text[kind] : `${NAMES[kind]}${hint('눌러서 끼우기')}`);
      if (v.part === 'C' && !v.fill) name(L.slab, true, V3(SLAB.x - (tall() && ctx.view.kind === 'fixed' ? 0.12 : 0), 0.32, SLAB.z), `유전체${tall() && ctx.view.kind === 'fixed' ? '' : hint('누르기')}`);
      out.push(`${text[v.part]} · 진동수 ${v.f1} Hz`, `전류 최댓값 ${mA(peak.I)} mA (지금 ${signed(s.i * 1e3, 1)} mA)`, gold(`${v.part === 'R' ? '저항' : !ctx.advanced ? '저항 역할' : v.part === 'C' ? '용량 리액턴스 1/(2πfC) =' : '유도 리액턴스 2πfL ='} ${V0} V ÷ ${mA(peak.I)} mA = ${roleOf(peak.I)} Ω`));
      if (v.part === 'C' && !ctx.advanced) { const q = V0 * farads(v); out.push(`극판의 전하가 +${fix(q, 0)} μC에서 −${fix(q, 0)} μC로 바뀌는 데 ${fix(500 / v.f1, 1)} ms`, `그동안 도선을 지나는 전하량 ${fix(2 * q, 0)} μC`); }
      out.push(`${v.part === 'R' ? '지금까지 생긴 열' : v.part === 'C' ? '저장된 전기 에너지' : '저장된 자기 에너지'} ${fix(energyOf(runs.one) * 1e3, 2)} mJ${v.part === 'R' ? '' : ' (순간값)'}`);
      if (ctx.advanced) {   // (the lead or lag is told once a whole cycle has been seen)
        const mean = `평균 일률 ${v.part === 'R' ? fix(V0 * peak.I / 2, 2) : '0'} W`; out[out.length - 1] = `${out.at(-1).replace(' (순간값)', '')}, ${v.part === 'R' ? '지금 ' : ''}일률 ${signed(s.v * s.i, 2)} W${v.part === 'R' ? '' : ' (순간값)'}`;
        out.push(whole1.has(v.part) ? `${{ R: '전압과 전류가 함께 변함', C: '전류가 전압보다 1/4주기(90°) 앞섬', L: '전류가 전압보다 1/4주기(90°) 뒤짐' }[v.part]}, ${mean}` : mean);
      }
    }
    function drawLC(out) {
      const v = vals(), { L: l, C, R } = lcNow(), s = lcState(), f0 = lcF(), i = lc.over ? 0 : s.i, q = lc.over ? 0 : s.q, { Rc, kind } = damping();
      lc.L.set(v.l2); lc.C.set(v.c2); lc.arm.rotation.z = lc.going ? 1.0 : -1.0; const own = v.res2 === 'set'; lc.R.visible = v.res2 === 'some'; lc.vary.g.visible = own; lc.plain.visible = !own; if (own) lc.vary.set(R); lc.C.charge(q, v.charges, v.fieldE);
      const long = v.flow ? i * PER_A : 0; setArrow(lc.arrows[0], V3(-0.45, 0.14, BACK), XX, long); if (own) setArrow(lc.arrows[1], V3(-1.55, 0.14, (BACK + FRONT) / 2 + 0.1), V3(0, 0, 1), -long); else setArrow(lc.arrows[1], V3(-0.95, 0.14, FRONT), XX, -long);   // (from the upper plate through the switch and along the front, into the coil's lower end, and back along the rear)
      const many = Math.abs(l * i) / LINK; lines.forEach(({ g, paint, heads }, k) => { paint.opacity = 0.8 * clamp(many - k, 0, 1); g.visible = v.linesB && paint.opacity > 0.01; if (g.visible) for (const h of heads) h.quaternion.copy(h.userData.aim[i > 0 ? 0 : 1]); });
      name(L.L, true, over(lc.L.g, lc.L.grip()[1] + 0.1), `인덕터 ${v.l2} mH`); name(L.C, true, over(lc.C.g, 0.78), `축전기 ${v.c2} μF`);
      name(L.R, own, over(lc.vary.g, lc.vary.high), `저항 ${R} Ω`);
      name(L.sw, true, V3(0.75, 0.38, FRONT), lc.going ? `인덕터에 이음${hint('누르면 다시 충전')}` : `전지에 이음 · ${V0} V로 충전됨${hint('누르기')}`);
      out.push(`축전기의 전압 ${signed(q / C, 2)} V · 전하량 ${signed(q * 1e6, 0)} μC (순간값)`, `전류 ${signed(i * 1e3, 1)} mA (순간값)`, ...energyText(s).map((x, k) => (k ? x : gold(x))), ...(kind === 'under' ? [`진동수 ${fix(f0, 1)} Hz · 주기 ${fix(1e3 / f0, 1)} ms`] : []));
      if (own && R) out.push(`임계 감쇠의 저항 2√(L/C) = ${fix(Rc, 1)} Ω`); if (own && R && (kind === 'under' || lc.over || clockT >= SLOW / f0)) out.push({ under: R / Rc > 0.82 ? '저항이 이보다 조금 작아 오가는 것이 거의 보이지 않음' : '저항이 이보다 작아 진동하며 약해짐', just: '저항이 이와 같아 진동하지 않음', over: '저항이 이보다 커 진동하지 않음' }[kind]);   // (over 0.82 of it, it swings past by less than 1 %)
    }
    // the energies in mJ as written, adding up as written to what it began with
    function shares(s) { const all = Math.round(s.E0 * 1e5), e = lc.over ? 0 : Math.round(s.UE * 1e5), b = lc.over ? 0 : Math.round(s.UB * 1e5); return lcNow().R ? [e, Math.min(b, all - e), Math.max(0, all - e - b), all] : [e, all - e, 0, all]; }
    function energyText(s) { const [e, b, h, all] = shares(s).map((x) => fix(x / 100, 2)), hot = lcNow().R > 0; return [`전기 에너지 ${e} + 자기 에너지 ${b}${hot ? ` + 열 ${h}` : ''} = ${all} mJ`]; }
    function drawRLC(out) {
      const v = vals(), s = stateOf(runs.rlc), to = setRLC(), peak = acAt(0, to.f, to.R, to.L, to.C), P = rlc.parts, f0 = f0Of(to.L, to.C), hz = whole(v.f3) ? v.f3 : fix(v.f3, 1), at = Math.abs(v.f3 - f0) < 1e-6;
      rlc.src.set(v.f3, 40, 260); P.R.set(v.r3); P.L.set(v.l3); P.C.set(v.c3); rlc.amm.write('전류 최댓값', `${mA(peak.I)} mA`); P.C.charge(-s.q, v.charges, false);
      const long = v.flow ? s.i * PER_A : 0; setArrow(rlc.arrows[0], V3(0, 0.14, FRONT), XX, -long); setArrow(rlc.arrows[1], V3(-0.59, 0.14, BACK), XX, long); setArrow(rlc.arrows[2], V3(0.59, 0.14, BACK), XX, long);
      name(L.R, true, over(P.R.g, P.R.high), `저항 ${v.r3} Ω`); name(L.L, true, over(P.L.g, P.L.grip()[1] + 0.1), `인덕터 ${v.l3} mH`); name(L.C, true, over(P.C.g, 0.78), `축전기 ${v.c3} μF`);
      if (ctx.advanced) {   // (the last of the three as what is left, so that the numbers written add up)
        const two = (x) => Math.round(x * 100), sum = (list) => list.map((x, k) => (k ? (x < 0 ? ' − ' : ' + ') : x < 0 ? '−' : '') + (Math.abs(x) / 100).toFixed(2)).join(''), now = [two(s.vR), two(s.vL)], all = two(s.v), tops = [v.r3, peak.xl, peak.xc].map((x) => two(peak.I * x));
        out.push(gold(`진동수 ${hz} Hz (공명 ${fix(f0, 1)} Hz) · 전류 최댓값 ${mA(peak.I)} mA`), `임피던스 √(${v.r3}² + (인덕터 ${fix(peak.xl, 2)} − 축전기 ${fix(peak.xc, 2)})²) = ${fix(Math.hypot(v.r3, (two(peak.xl) - two(peak.xc)) / 100), 2)} Ω`,
          `지금 전압 (저항, 인덕터, 축전기): ${sum([...now, all - now[0] - now[1]])} = ${sum([all])} V`, `전압의 최댓값: ${sum(tops)} = ${sum([tops[0] + tops[1] + tops[2]])} V (전원은 ${V0} V)`, `한 주기 동안 전원이 준 에너지 = 저항의 열 ${fix(peak.I ** 2 * v.r3 / 2 / v.f3 * 1e3, 2)} mJ`); return;
      }
      out.push(gold(`전류 최댓값 ${mA(peak.I)} mA${at ? ` = ${V0} V ÷ ${v.r3} Ω (공명)` : ''}`), `지금 ${signed(s.i * 1e3, 1)} mA · 어디서나 같음`, `진동수 ${hz} Hz · 공명 진동수 ${fix(f0, 1)} Hz`, `저항 역할: 축전기 ${fix(peak.xc, 1)} Ω, 인덕터 ${fix(peak.xl, 1)} Ω`, '두 전압은 늘 반대 방향이라 저항 역할을 그냥 더할 수 없음', `한 주기 동안 전원이 준 에너지 = 저항의 열 ${fix(peak.I ** 2 * v.r3 / 2 / v.f3 * 1e3, 2)} mJ`);
    }
    const ampNow = () => { const v = vals(); return [AMP.low, AMP.high].map((f) => ampAt(f, v.treble, v.bass)); };
    function drawAmp(out) {
      const v = vals(), I = ampNow().map(abs); amp.dials[0].set(v.treble); amp.dials[1].set(v.bass);
      amp.bars.forEach((bar, k) => { const h = I[k] * 10; bar.scale.y = h; bar.position.y = 0.04 + h / 2; });   // (10 mA: 1 cm)
      name(L.C, true, V3(-0.6, 0.36, -0.5), '축전기 5 μF'); name(L.L, true, V3(-0.6, 0.3, 0.5), '인덕터 10 mH'); const pull = tall() ? '' : hint('옆으로 끌기'); name(L.a, true, V3(0.2, 0.42, -0.6), `트레블 ${v.treble}${pull}`); name(L.b, true, V3(0.12, 0, 0.98), `베이스 ${v.bass}${pull}`);
      name(L.src, true, V3(1.36, 0.02, 0.55), `<span style="color: ${LOW}">낮은 음</span> · <span style="color: ${HIGH}">높은 음</span>`);
      const role = [AMP.low, AMP.high].map((f) => [1 / (TAU * f * AMP.C), TAU * f * AMP.L]); out.push('넣은 소리: 낮은 음 300 Hz, 높은 음 3,000 Hz (모두 1 V)', gold(`스피커 전류 최댓값: 낮은 음 ${mA(I[0])} mA, 높은 음 ${mA(I[1])} mA`), `다이얼은 저항만 바꿈: 트레블 ${fix(dialR(v.treble), 0)} Ω, 베이스 ${fix(dialR(v.bass), 0)} Ω`, ...['축전기', '인덕터'].map((who, k) => `${who}의 저항 역할: 낮은 음 ${fix(role[0][k], 1)} Ω, 높은 음 ${fix(role[1][k], 1)} Ω`));
    }
    const ALARM = 0.01;   // how much the current must have changed for the lamp
    function drawGate(out) {
      const v = vals(), thing = thingNow(), I = thing.ready ? thing.currentAt(gate.x / 100) : null, change = I === null ? 0 : I / bareI.I - 1, alarm = Math.abs(change) > ALARM; gate.cart.position.x = gate.x / 10; gate.lines(v.fieldG, thing, `${gate.x}|${v.thing}|${thing.ready}`);
      for (const [id, one] of Object.entries(gate.things)) one.visible = id === v.thing; gate.lamp.material = gate.lampPaint[alarm ? 0 : 1]; gate.amm.write('전류 최댓값', I === null ? '…' : `${mA(I)} mA`);
      const above = ctx.view.kind === 'fixed' && ctx.view.dir === 'top'; name(L.a, true, V3(gate.x / 10, GY + THINGS[v.thing].r * 10, above ? -0.05 : 0.3), `${THINGS[v.thing].name}${hint('끌어서 지나가게')}`); name(L.slab, true, V3(0.3, GY + 0.55, -0.6), '보내는 코일'); name(L.src, true, V3(0.35, GY - 0.6, 0.6), '받는 코일');
      out.push(I === null ? '계산하는 중' : gold(`받는 코일의 전류 최댓값 ${mA(I)} mA`), `아무것도 없을 때 ${mA(bareI.I)} mA (10 kHz에 공명)`, `변화 ${signedPct(change)} %${alarm ? ' · 경고등 켜짐' : ''}`, ...(alarm ? ['금속에 유도 전류가 흘러 자기장을 막고 공명도 어긋남'] : []));
    }
    // ---------- the graphs ----------
    const SHAPE = { R: (gr, x, y, r) => gr.rect(x - r, y - r, 2 * r, 2 * r), C: (gr, x, y, r) => gr.arc(x, y, r * 1.15, 0, TAU), L: (gr, x, y, r) => { gr.moveTo(x, y - r * 1.4); gr.lineTo(x + r * 1.3, y + r); gr.lineTo(x - r * 1.3, y + r); gr.closePath(); } };
    const markAt = (gr, kind, x, y, r, color) => { gr.fillStyle = color; gr.beginPath(); SHAPE[kind](gr, x, y, r); gr.fill(); };
    const GREEN = '#8fd6a0', HOT = '#ff9a6b', ALL = '#f3eedf', topRLC = (y) => [150, 200, 300, 400, 600].find((q) => y <= q * 1.001) || 600;   // (mA; 600: 6 V on 10 Ω)
    ctx.pictures.roleG = {
      key: () => { const v = vals(); return `${tried.one.length}|${v.part}${v.f1}${v.r1}${v.l1}${farads(v)}`; },
      paint(gr, w, h, size) {
        const v = vals(), keyOf = { R: `R${v.r1}`, C: `C${farads(v)}`, L: `L${v.l1}` }, down = size * 1.15, s = setOne(), nowY = V0 / acAt(0, s.f, s.R, s.L, s.C || Infinity).I, top = niceUp(Math.max(100, nowY, ...tried.one.map((p) => p.y)) * 0.999); let x = 0; gr.textAlign = 'left';
        for (const kind of ['R', 'C', 'L']) { markAt(gr, kind, x + size * 0.4, size * 0.42, size * 0.26, DOTS[kind]); gr.fillStyle = DOTS[kind]; gr.fillText(NAMES[kind], x + size, size * 0.75); x += gr.measureText(NAMES[kind]).width + size * 1.7; }
        gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0: 0, x1: 210, y0: 0, y1: top, xTicks: [0, 50, 100, 150, 200], yTicks: [0, top / 2, top], xName: '진동수 (Hz)', yName: '저항 역할 (Ω)', pad: 1.2, read: { y: 1 } });
        for (const p of tried.one) { gr.globalAlpha = p.key === keyOf[p.kind] ? 1 : 0.35; markAt(gr, p.kind, on.px(p.x), on.py(p.y), size * 0.27, DOTS[p.kind]); readDot(gr, on.px(p.x), on.py(p.y), undefined, DOTS[p.kind]); } gr.globalAlpha = 1;
        gr.strokeStyle = GOLD; gr.lineWidth = 1.8; gr.beginPath(); gr.arc(on.px(v.f1), on.py(nowY), size * 0.55, 0, TAU); gr.stroke(); readDot(gr, on.px(v.f1), on.py(nowY)); gr.restore();
      },
    };
    // at this frequency: the role against the capacitance or the inductance; what was seen at other frequencies is paler
    ctx.pictures.sizeG = {
      key: () => { const v = vals(); return `${tried.one.length}|${v.part}${v.f1}${v.l1}${farads(v)}`; },
      paint(gr, w, h, size) {
        const v = vals(), kind = v.part, s = setOne(), now = kind === 'C' ? farads(v) : v.l1, nowY = V0 / acAt(0, s.f, s.R, s.L, s.C || Infinity).I, mine = tried.one.filter((p) => p.kind === kind), top = niceUp(Math.max(kind === 'C' ? 50 : 100, nowY, ...mine.map((p) => p.y)) * 0.999);
        gr.textAlign = 'left'; gr.fillStyle = DOTS[kind]; gr.fillText(`${NAMES[kind]} · 진한 점은 ${v.f1} Hz`, 0, size * 0.75); gr.save(); gr.translate(0, size * 1.15);
        const on = axes(gr, w, h - size * 1.15, size, { x0: 0, x1: 110, y0: 0, y1: top, xTicks: [0, 25, 50, 75, 100], yTicks: [0, top / 2, top], xName: kind === 'C' ? '전기 용량 (μF)' : '인덕턴스 (mH)', yName: '저항 역할 (Ω)', pad: 1.2, read: { y: 1 } });
        for (const p of mine) { gr.globalAlpha = p.x === v.f1 ? 1 : 0.35; markAt(gr, kind, on.px(p.size), on.py(p.y), size * 0.27, DOTS[kind]); readDot(gr, on.px(p.size), on.py(p.y), undefined, DOTS[kind]); } gr.globalAlpha = 1;
        gr.strokeStyle = GOLD; gr.lineWidth = 1.8; gr.beginPath(); gr.arc(on.px(now), on.py(nowY), size * 0.55, 0, TAU); gr.stroke(); readDot(gr, on.px(now), on.py(nowY)); gr.restore();
      },
    };
    // a quantity of the first scene against time: col, its place in the log
    // (legend: a text, or several with their colours; pad: the room at the right; under: drawn before the curve; read: as axes()'s)
    const hertz = (f) => `${fix(f, 1).replace(/\.0$/, '')} Hz`;   // (a frequency read from a graph, as the list of values writes it: 150 Hz, 100.7 Hz)
    function overTime(gr, w, h, size, { col, now, top, low, yName, legend, color, pad = 1.2, under, read }) {
      const t = clockT * 1e3 / SLOW, x0 = Math.max(0, t - SPAN * 0.75), x1 = x0 + SPAN, down = size * 1.15; gr.textAlign = 'left'; let at = 0; for (const [text, paint] of Array.isArray(legend) ? legend : [[legend, color]]) { gr.fillStyle = paint; gr.fillText(text, at, size * 0.75); at += gr.measureText(text).width + size * 0.8; } gr.save(); gr.translate(0, down);
      const on = axes(gr, w, h - down, size, { x0, x1, y0: low, y1: top, xTicks: Array.from({ length: 5 }, (_, k) => Math.ceil(x0 / 10) * 10 + k * 10).filter((x) => x <= x1), yTicks: low < 0 ? [low, 0, top] : [0, top / 2, top], fy: (y) => minus(tidy(y)), xName: '시간 (ms)', yName, pad, read }); if (under) under(on, logs.map((run) => run.filter((p) => p[0] >= x0)), t);
      for (const run of logs) line(gr, run.filter((p) => p[0] >= x0).map((p) => [p[0], p[col]]), on.px, on.py, color, 2.2); dot(gr, on.px(t), on.py(now), size * 0.3, GOLD); gr.restore();
    }
    const highest = (col) => Math.max(0, ...logs.flat().filter((p) => p[0] >= clockT * 1e3 / SLOW - SPAN * 0.75).map((p) => Math.abs(p[col]))), timeKey = () => { const v = vals(); return `${clockT}|${logs.length}|${v.r3}/${v.l3}/${v.c3}/${v.f3}|${v.part}${v.f1}${v.r1}${v.l1}${farads(v)}`; };
    ctx.pictures.flowG = { key: timeKey, paint(gr, w, h, size) { const s = stateOf(runs.one), top = niceUp(Math.max(s.I * 1e3, highest(1)) * 0.999), kind = vals().part; overTime(gr, w, h, size, { col: 1, now: s.i * 1e3, top, low: -top, yName: '전류 (mA)', legend: NAMES[kind], color: DOTS[kind], read: { y: 1 } }); } };
    // (advanced) the voltage (left) and the current (right) together
    ctx.pictures.phaseG = { key: timeKey, paint(gr, w, h, size) {
      const s = stateOf(runs.one), kind = vals().part, color = kind === 'R' ? HOT : DOTS[kind], top = niceUp(Math.max(s.I * 1e3, highest(1)) * 0.999), k = V0 / top, milli = writer('(mA)', -top, top, 1), amps = (y) => milli(y / k);   // (amps: a press reads the current's line in mA)
      overTime(gr, w, h, size, { col: 3, now: s.v, top: V0, low: -V0, yName: '', read: { y: '(V)' }, legend: [['전압 (V, 왼쪽)', GREEN], ['전류 (mA, 오른쪽)', color]], color: GREEN, pad: 3.4, under(on, seen, t) {
        gr.fillStyle = color; gr.textAlign = 'left'; for (const y of [-top, 0, top]) gr.fillText(minus(tidy(y)), on.right + size * 0.3, on.py(y * k) + size * 0.3);
        for (const run of seen) line(gr, run.map((p) => [p[0], p[1] * k]), on.px, on.py, color, 2.2, null, amps); dot(gr, on.px(t), on.py(s.i * 1e3 * k), size * 0.3, GOLD, amps);
      } });
    } };
    // (advanced) what the part takes from the supply each second: above 0 taken, below 0 given back
    ctx.pictures.powerG = { key: timeKey, paint(gr, w, h, size) {
      const s = stateOf(runs.one), kind = vals().part, top = niceUp(Math.max(V0 * s.I * (kind === 'R' ? 1 : 0.5), highest(4)) * 0.999), low = kind === 'R' ? 0 : -top, mean = kind === 'R' ? V0 * s.I / 2 : 0;
      overTime(gr, w, h, size, { col: 4, now: s.v * s.i, top, low, yName: '일률 (W)', legend: kind === 'R' ? '받은 에너지는 모두 열이 됨 (점선: 평균)' : '0보다 위: 저장, 아래: 돌려줌', color: DOTS[kind], under(on, seen) {
        for (const run of seen) for (const [sign, paint] of [[1, 'rgba(143,214,160,0.35)'], [-1, 'rgba(255,154,107,0.35)']]) { if (run.length < 2) continue; gr.fillStyle = paint; gr.beginPath(); gr.moveTo(on.px(run[0][0]), on.py(0)); for (const p of run) gr.lineTo(on.px(p[0]), on.py(sign * Math.max(0, sign * p[4]))); gr.lineTo(on.px(run.at(-1)[0]), on.py(0)); gr.fill(); }
        if (mean) { gr.strokeStyle = ALL; gr.lineWidth = 1.2; gr.setLineDash([4, 4]); gr.beginPath(); gr.moveTo(on.left, on.py(mean)); gr.lineTo(on.right, on.py(mean)); gr.stroke(); gr.setLineDash([]); }
      } });
    } };
    ctx.pictures.flow3G = { key: timeKey, paint(gr, w, h, size) { const s = stateOf(runs.rlc), top = topRLC(Math.max(s.I * 1e3, highest(1))); overTime(gr, w, h, size, { col: 1, now: s.i * 1e3, top, low: -top, yName: '전류 (mA)', legend: '세 소자에 똑같이 흐르는 전류', color: ALL, read: { y: 1 } }); } };
    ctx.pictures.storeG = { key: timeKey, paint(gr, w, h, size) {
      const kind = vals().part, { L: l, C } = runs.one.now, I = stateOf(runs.one).I, most = kind === 'R' ? Math.max(5, heat * 1e3) : (kind === 'C' ? C * V0 * V0 / 2 : l * I * I / 2) * 1e3;
      overTime(gr, w, h, size, { col: 2, now: energyOf(runs.one) * 1e3, top: niceUp(Math.max(most, highest(2)) * 0.999), low: 0, yName: '에너지 (mJ)', legend: { R: '저항에서 지금까지 생긴 열', C: '축전기에 저장된 전기 에너지', L: '인덕터에 저장된 자기 에너지' }[kind], color: DOTS[kind], read: { y: 2 } });
    } };
    const topOf = (E0) => [0.5, 1, 2].find((q) => E0 <= q), lcKey = () => { const v = vals(); return `${clockT}|${lc.going}${lc.over}|${v.l2}/${v.c2}/${v.res2}/${v.r2}`; };
    // the time on show in the second scene (ms): 20, or 40 to see it die away slowly
    const wideLC = () => (!lcNow().R || (vals().res2 === 'set' && lcEnd() / SLOW <= 0.02) ? 20 : 40);
    function windowLC() { const wide = wideLC(), t = lc.going ? clockT / SLOW * 1e3 : 0, x0 = Math.max(0, t - wide * 0.75), x1 = x0 + wide, gap = wide / 4; return { t, x0, x1, xTicks: Array.from({ length: 5 }, (_, k) => (Math.ceil(x0 / gap - 1e-9) + k) * gap).filter((x) => x <= x1 + 1e-9) }; }
    // the energies now, as bars; the whole is the others put on top of one another
    ctx.pictures.barsG = {
      key: lcKey,
      paint(gr, w, h, size) {
        const s = lcState(), [e, b, q, all] = shares(s).map((x) => x / 100), list = [['전기', [[e, DOTS.C]]], ['자기', [[b, GREEN]]], ...(lcNow().R ? [['열', [[q, HOT]]]] : []), ['전체', [[e, DOTS.C], [b, GREEN], [q, HOT]]]], top = topOf(s.E0 * 1e3), n = list.length;
        const on = axes(gr, w, h, size, { x0: 0, x1: n, y0: 0, y1: top, xTicks: [], yTicks: [0, top / 2, top], xName: '', yName: '에너지 (mJ)', pad: 0.4 }), half = (on.right - on.left) / n * 0.3;
        list.forEach(([text, parts], k) => {
          const x = on.px(k + 0.5); let y = 0; for (const [value, color] of parts) { gr.fillStyle = color; gr.fillRect(x - half, on.py(y + value), 2 * half, on.py(y) - on.py(y + value)); y += value; }
          gr.textAlign = 'center'; gr.fillStyle = ALL; gr.fillText(fix(k === n - 1 ? all : y, 2), x, on.py(y) - size * 0.75); gr.fillText(text, x, on.bottom + size * 1.05);
        });
      },
    };
    // the upper plate's charge and the current, one above the other on one scale of time, with a line through both at the time now
    ctx.pictures.swingG = {
      key: lcKey,
      paint(gr, w, h, size) {
        const { t, x0, x1, xTicks } = windowLC(), { L: l, C, R } = lcNow(), n = 400, pts = lc.going ? Array.from({ length: n + 1 }, (_, k) => x0 + (t - x0) * k / n).map((ms) => [ms, lcAt(ms / 1e3, l, C, R)]) : [], now = lcState(), half = h / 2;
        [[(s) => s.q * 1e6, C * V0 * 1e6, '위 극판의 전하량 (μC)', DOTS.C, ''], [(s) => s.i * 1e3, V0 * Math.sqrt(C / l) * 1e3, '전류 (mA)', DOTS.L, '시간 (ms)']].forEach(([f, most, yName, color, xName], k) => {
          gr.save(); gr.translate(0, k * half); const top = niceUp(most * 0.999), on = axes(gr, w, half, size, { x0, x1, y0: -top, y1: top, xTicks: k ? xTicks : [], yTicks: [-top, 0, top], fy: (y) => minus(tidy(y)), xName, yName, pad: 1.2, read: { y: k ? 1 : 0 } });
          line(gr, [[t, -top], [t, top]], on.px, on.py, 'rgba(227,195,106,0.55)', 1.2, [3, 4]); line(gr, pts.map(([ms, s]) => [ms, f(s)]), on.px, on.py, color, 2.2); dot(gr, on.px(t), on.py(lc.over ? 0 : f(now)), size * 0.28, GOLD); gr.restore();
        });
      },
    };
    // (advanced) the upper plate's charge from the start, with what it would be at the critical resistance
    ctx.pictures.dampG = {
      key: lcKey,
      paint(gr, w, h, size) {
        const wide = wideLC(), t = lc.going ? clockT / SLOW * 1e3 : 0, { L: l, C, R } = lcNow(), Rc = criticalR(l, C), top = Math.round(C * V0 * 1e6), n = 400, down = size * 1.15, curve = (R, to) => Array.from({ length: n + 1 }, (_, k) => to * k / n).map((ms) => [ms, lcAt(ms / 1e3, l, C, R).q * 1e6]);
        gr.textAlign = 'left'; gr.fillStyle = DOTS.C; gr.fillText(`지금 ${R} Ω`, 0, size * 0.75); gr.fillStyle = ALL; gr.fillText(`점선: 임계 감쇠 ${fix(Rc, 1)} Ω`, gr.measureText(`지금 ${R} Ω`).width + size * 0.8, size * 0.75); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: wide, y0: -top, y1: top, xTicks: [0, 1, 2, 3, 4].map((k) => k * wide / 4), yTicks: [-top, 0, top], fy: (y) => minus(tidy(y)), xName: '시간 (ms)', yName: '위 극판의 전하량 (μC)', pad: 1.2, read: { y: 0 } });
        line(gr, curve(Rc, wide), on.px, on.py, ALL, 1.4, [4, 4]); if (lc.going) line(gr, curve(R, Math.min(t, wide)), on.px, on.py, DOTS.C, 2.2); if (t <= wide) dot(gr, on.px(t), on.py(lc.over ? 0 : lcState().q * 1e6), size * 0.3, GOLD); gr.restore();
      },
    };
    ctx.pictures.energyG = {
      key: lcKey,
      paint(gr, w, h, size) {
        const { t, x0, x1, xTicks } = windowLC(), { L: l, C, R } = lcNow(), E0 = lcAt(0, l, C, R).E0 * 1e3, top = topOf(E0), n = 600, pts = lc.going ? Array.from({ length: n + 1 }, (_, k) => x0 + (t - x0) * k / n).map((ms) => [ms, lcAt(ms / 1e3, l, C, R)]) : [], down = size * 1.15;
        let x = 0; gr.textAlign = 'left'; for (const [text, color] of [['전기 에너지', DOTS.C], ['자기 에너지', GREEN], [R ? '열' : '전체', R ? HOT : ALL]]) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.6; }
        gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0, x1, y0: 0, y1: top, xTicks, yTicks: [0, top / 2, top], xName: '시간 (ms)', yName: '에너지 (mJ)', pad: 1.2, read: { y: 2 } }), now = lcState(), curve = (f, color, wide) => { line(gr, pts.map(([ms, s]) => [ms, f(s) * 1e3]), on.px, on.py, color, wide); dot(gr, on.px(t), on.py(f(now) * 1e3), size * 0.28, color); };
        curve((s) => (R ? s.heat : s.E0), R ? HOT : ALL, 1.6); curve((s) => s.UE, DOTS.C, 2.2); curve((s) => s.UB, GREEN, 2.2); gr.restore();
      },
    };
    ctx.pictures.resG = {
      key: () => { const v = vals(); return `${tried.rlc.length}|${v.f3}/${v.r3}/${v.l3}/${v.c3}`; },
      paint(gr, w, h, size) {   // the points of the settings now, and paler those of the three before
        const v = vals(), key = `${v.r3}/${v.l3}/${v.c3}`, before = [...new Set(tried.rlc.map((p) => p.key).reverse())].filter((k) => k !== key).slice(0, 3), list = tried.rlc.filter((p) => p.key === key || before.includes(p.key)).sort((a, b) => (a.key === key) - (b.key === key)), s = setRLC(), nowY = acAt(0, s.f, s.R, s.L, s.C).I * 1e3, top = topRLC(Math.max(nowY, ...list.map((p) => p.y))), down = size * 1.15;
        gr.textAlign = 'left'; gr.fillStyle = ALL; gr.fillText('진한 점: 지금 소자, 흐린 점: 앞의 소자', 0, size * 0.75); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 40, x1: 265, y0: 0, y1: top, xTicks: [50, 100, 150, 200, 250], yTicks: [0, top / 2, top], xName: '진동수 (Hz)', yName: '전류 최댓값 (mA)', pad: 1.2, read: { x: hertz, y: 1 } });
        for (const p of list) dot(gr, on.px(p.x), on.py(p.y), size * 0.25, p.key === key ? ALL : 'rgba(243,238,223,0.35)'); gr.strokeStyle = GOLD; gr.lineWidth = 1.8; gr.beginPath(); gr.arc(on.px(v.f3), on.py(nowY), size * 0.5, 0, TAU); gr.stroke(); readDot(gr, on.px(v.f3), on.py(nowY)); gr.restore();
      },
    };
    // (advanced) the voltages of the three and of the supply, against time
    const PARTS3 = [['저항', 5, ALL, 'vR'], ['인덕터', 6, DOTS.L, 'vL'], ['축전기', 7, DOTS.C, 'vC']], legend3 = [...PARTS3.map(([text, , color]) => [text, color]), ['전원', GREEN]], peaks = (s) => ({ vR: s.I * runs.rlc.now.R, vL: s.I * s.xl, vC: s.I * s.xc });
    ctx.pictures.voltG = { key: timeKey, paint(gr, w, h, size) {
      const s = stateOf(runs.rlc), top = niceUp(Math.max(V0, ...Object.values(peaks(s)), ...PARTS3.map(([, col]) => highest(col))) * 0.999);
      overTime(gr, w, h, size, { col: 3, now: s.v, top, low: -top, yName: '전압 (V)', legend: legend3, color: GREEN, read: { y: 2 }, under(on, seen, t) { for (const [, col, color, id] of PARTS3) { for (const run of seen) line(gr, run.map((p) => [p[0], p[col]]), on.px, on.py, color, 1.8); dot(gr, on.px(t), on.py(s[id]), size * 0.22, color); } } });
    } };
    // (advanced) the same as arrows turning together: as long as the greatest values, their heights the values now
    ctx.pictures.turnG = { key: timeKey, paint(gr, w, h, size) {
      const s = stateOf(runs.rlc), { ph, now } = runs.rlc, lag = Math.atan2(s.xl - s.xc, now.R), a = ph - lag, P = peaks(s), top = niceUp(Math.max(V0, ...Object.values(P)) * 0.999), deg = Math.abs(lag) * 360 / TAU;
      let x = 0; gr.textAlign = 'left'; for (const [text, color] of legend3) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.8; }
      gr.fillStyle = ALL; gr.fillText(deg < 0.5 ? '전류와 전원의 전압이 함께 변함' : `전류가 전원의 전압보다 ${fix(deg, 0)}° ${lag < 0 ? '앞섬' : '뒤짐'}`, 0, size * 2.1); gr.fillText('점선으로 이은 세로 높이: 지금 전압 (V)', 0, h - size * 1.1);
      const y0 = size * 2.9, y1 = h - size * 2.5, cy = (y0 + y1) / 2, k = Math.min((y1 - y0) / 2, w / 2 - size * 1.6) / top, axis = size * 1.8, cx = Math.max(w / 2 + size * 0.8, axis + top * k), at = (len, ang) => [cx + len * k * Math.cos(ang), cy - len * k * Math.sin(ang)];
      const path = (list, color, wide, dash = []) => { gr.strokeStyle = color; gr.lineWidth = wide; gr.setLineDash(dash); gr.beginPath(); list.forEach((p, n) => (n ? gr.lineTo(...p) : gr.moveTo(...p))); gr.stroke(); gr.setLineDash([]); };
      path([[axis, cy - top * k], [axis, cy + top * k]], 'rgba(243,238,223,0.6)', 1); path([[axis, cy], [cx + top * k, cy]], 'rgba(243,238,223,0.35)', 1, [2, 4]); gr.textAlign = 'right'; for (const y of [-top, 0, top]) gr.fillText(minus(tidy(y)), axis - size * 0.3, cy - y * k + size * 0.35);
      const R1 = at(P.vR, a), V1 = at(V0, ph); path([R1, V1], 'rgba(243,238,223,0.45)', 1.2, [4, 4]);
      for (const [len, ang, color, wide] of [[P.vL, a + TAU / 4, DOTS.L, 2.2], [P.vC, a - TAU / 4, DOTS.C, 2.2], [P.vR, a, ALL, 2.2], [V0, ph, GREEN, 3]]) {
        const [ex, ey] = at(len, ang), head = Math.min(size * 0.55, len * k * 0.6); path([[axis, ey], [ex, ey]], color, 0.8, [2, 4]); path([[cx, cy], at(len - head * 0.7 / k, ang)], color, wide);
        gr.fillStyle = color; gr.beginPath(); gr.moveTo(ex, ey); for (const side of [-1, 1]) gr.lineTo(ex - head * Math.cos(ang + side * 0.45), ey + head * Math.sin(ang + side * 0.45)); gr.fill(); dot(gr, axis, ey, size * 0.24, color);
      }
    } };
    // (advanced) their greatest values against the supply's frequency, with these three parts
    ctx.pictures.voltF = {
      key: () => { const v = vals(); return `${v.f3}/${v.r3}/${v.l3}/${v.c3}`; },
      paint(gr, w, h, size) {
        const v = vals(), to = setRLC(), of = (f) => { const s = acAt(0, f, to.R, to.L, to.C); return { vR: s.I * to.R, vL: s.I * s.xl, vC: s.I * s.xc }; }, pts = Array.from({ length: 441 }, (_, k) => [40 + k / 2, of(40 + k / 2)]), top = niceUp(Math.max(V0 * 1.2, ...pts.flatMap(([, p]) => Object.values(p))) * 0.999), f0 = f0Of(to.L, to.C), down = size * 1.15;
        let x = 0; gr.textAlign = 'left'; for (const [text, color] of [...legend3.slice(0, 3), ['가는 선: 공명', GOLD]]) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.7; } gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 40, x1: 265, y0: 0, y1: top, xTicks: [50, 100, 150, 200, 250], yTicks: [0, top / 2, top], xName: '진동수 (Hz)', yName: `전압 최댓값 (V), 점선: 전원 ${V0} V`, pad: 1.2, read: { x: hertz, y: 2 } });
        line(gr, [[40, V0], [260, V0]], on.px, on.py, GREEN, 1.2, [4, 4]); if (f0 < 260) line(gr, [[f0, 0], [f0, top]], on.px, on.py, 'rgba(227,195,106,0.6)', 1);
        const here = of(to.f); for (const [, , color, id] of PARTS3) { line(gr, pts.map(([f, p]) => [f, p[id]]), on.px, on.py, color, 2); dot(gr, on.px(v.f3), on.py(here[id]), size * 0.26, color); } gr.restore();
      },
    };
    ctx.pictures.pairG = {
      key: () => { const v = vals(); return `${v.f3}/${v.l3}/${v.c3}`; },
      paint(gr, w, h, size) {
        const s = setRLC(), { xc, xl } = acAt(0, s.f, s.R, s.L, s.C), top = niceUp(Math.max(xc, xl) * 1.08), down = size * 1.15, same = Math.abs(xc / xl - 1) < 1e-6; gr.textAlign = 'left'; gr.fillStyle = same ? GOLD : ALL; gr.fillText(same ? '두 저항 역할이 같음: 공명' : `${xc > xl ? '축전기' : '인덕터'}의 저항 역할이 더 큼`, 0, size * 0.75);
        gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0: 0, x1: 2, y0: 0, y1: top, xTicks: [], yTicks: [0, top / 2, top], xName: '', yName: '저항 역할 (Ω)', pad: 0.4 }), half = (on.right - on.left) * 0.13;
        [['축전기', xc, DOTS.C], ['인덕터', xl, DOTS.L]].forEach(([text, x, color], k) => { const at = on.px(k + 0.5); gr.fillStyle = color; gr.fillRect(at - half, on.py(x), 2 * half, on.py(0) - on.py(x)); gr.textAlign = 'center'; gr.fillStyle = ALL; gr.fillText(fix(x, 1), at, on.py(x) - size * 0.75); gr.fillText(text, at, on.bottom + size * 1.05); }); gr.restore();
      },
    };
    ctx.pictures.toneG = {   // the two sounds' currents, and as dashes where they are with both dials at 5
      key: () => `${vals().treble}/${vals().bass}`,
      paint(gr, w, h, size) {
        const I = ampNow().map((x) => abs(x) * 1e3), mid = [AMP.low, AMP.high].map((f) => abs(ampAt(f, 5, 5)) * 1e3), down = size * 1.15; gr.textAlign = 'left'; gr.fillStyle = ALL; gr.fillText('점선: 두 다이얼이 모두 5일 때', 0, size * 0.75); gr.save(); gr.translate(0, down);
        const on = axes(gr, w, h - down, size, { x0: 0, x1: 2, y0: 0, y1: 50, xTicks: [], yTicks: [0, 25, 50], xName: '', yName: '스피커 전류 최댓값 (mA)', pad: 0.4 }), half = (on.right - on.left) * 0.13;
        [['낮은 음', LOW], ['높은 음', HIGH]].forEach(([text, color], k) => { const x = on.px(k + 0.5); gr.fillStyle = color; gr.fillRect(x - half, on.py(I[k]), 2 * half, on.py(0) - on.py(I[k])); line(gr, [[k + 0.5 - 0.2, mid[k]], [k + 0.5 + 0.2, mid[k]]], on.px, on.py, ALL, 1.4, [4, 4]); gr.textAlign = 'center'; gr.fillStyle = ALL; gr.fillText(fix(I[k], 1), x, on.py(Math.max(I[k], I[k] < mid[k] && mid[k] - I[k] < 5 ? mid[k] : 0)) - size * 0.75); gr.fillText(text, x, on.bottom + size * 1.05); }); gr.restore();
      },
    };
    ctx.pictures.waveG = {
      key: () => `${vals().treble}/${vals().bass}`,
      paint(gr, w, h, size) {
        const I = ampNow(), wave = (part) => Array.from({ length: 401 }, (_, k) => { const t = k / 400 * 6e-3; return [t * 1e3, part(t)]; }), sum = (a, b) => (t) => a[0] * Math.sin(TAU * AMP.low * t) + a[1] * Math.cos(TAU * AMP.low * t) + b[0] * Math.sin(TAU * AMP.high * t) + b[1] * Math.cos(TAU * AMP.high * t), half = h / 2;
        [[wave(sum([1, 0], [1, 0])), 2, '넣은 전압 (V)', '#e9dcc0', ''], [wave((t) => sum(I[0], I[1])(t) * 1e3), 80, '스피커의 전류 (mA)', '#8fb8f5', '시간 (ms)']].forEach(([pts, top, yName, color, xName], k) => { gr.save(); gr.translate(0, k * half); const on = axes(gr, w, half, size, { x0: 0, x1: 6, y0: -top, y1: top, xTicks: k ? [0, 2, 4, 6] : [], yTicks: [-top, 0, top], fy: (y) => minus(tidy(y)), xName, yName, pad: 1.2, read: k ? { y: 1 } : undefined }); line(gr, pts, on.px, on.py, color, 1.8); gr.restore(); });
      },
    };
    let curveFor = '', curves = [];
    ctx.pictures.gateG = {
      key: () => `${gate.x}|${vals().thing}|${thingNow().ready}`,
      paint(gr, w, h, size) {
        const thing = thingNow(), many = (one, x) => Array.from({ length: 81 }, (_, k) => { const f = 9200 + k * 20; return [f / 1e3, one.currentAt(x, f) * 1e3]; }), key = `${gate.x}|${vals().thing}|${thing.ready}`; if (key !== curveFor) { curveFor = key; curves = [many(bareI, 0), thing.ready ? many(thing, gate.x / 100) : []]; }
        const down = size * 1.15; let x = 0; gr.textAlign = 'left'; for (const [text, color] of [['아무것도 없을 때', '#b9b2a2'], ['지금', '#8fb8f5'], ['전원 10 kHz', GOLD]]) { gr.fillStyle = color; gr.fillText(text, x, size * 0.75); x += gr.measureText(text).width + size * 0.6; }
        gr.save(); gr.translate(0, down); const on = axes(gr, w, h - down, size, { x0: 9.2, x1: 10.8, y0: 0, y1: 160, xTicks: [9.5, 10, 10.5], yTicks: [0, 80, 160], xName: '진동수 (kHz)', yName: '전류 최댓값 (mA)', pad: 1.2, read: { y: 1 } });
        line(gr, [[10, 0], [10, 160]], on.px, on.py, GOLD, 1.2, [4, 4]); line(gr, curves[0], on.px, on.py, '#b9b2a2', 1.6, [5, 4]); line(gr, curves[1], on.px, on.py, '#8fb8f5', 2.2); if (thing.ready) dot(gr, on.px(10), on.py(thing.currentAt(gate.x / 100) * 1e3), size * 0.3, GOLD); gr.restore();
      },
    };

    // ---------- the picture ----------
    const holder = () => view.renderer.domElement.parentElement, openCard = () => { const e = holder().querySelector('.panel-host .panel'), b = e && e.getBoundingClientRect(); return b && b.height > 1 ? b : null; };
    function listMeets(rect) {   // whether the list, where it was just put, meets the open panel or the frame's buttons and bars (Q-03)
      const el = L.list.l.el, p = L.list.at.clone().project(view.camera), cx = rect.left + (p.x + 1) / 2 * rect.width, top = rect.top + (1 - p.y) / 2 * rect.height, me = { l: cx - el.offsetWidth / 2, t: top, r: cx + el.offsetWidth / 2, b: top + el.offsetHeight };
      return ['.panel-host .panel', '.fan-toggle', '.key', '.title-pill', '.play-pill', '.modes', '.premise', '.viewbar'].some((sel) => [...holder().querySelectorAll(sel)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && me.l < b.right && b.left < me.r && me.t < b.bottom && b.top < me.b; }));
    }
    function draw() {
      const v = vals(), out = [], here = place(); for (const [id, g] of Object.entries(rigs)) g.visible = id === here;
      for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      ({ one: drawOne, lc: drawLC, rlc: drawRLC, amp: drawAmp, gate: drawGate })[here](out);
      ctx.key(!isUse(v) && v.flow ? [{ color: INK.i, name: '전류 (1 cm에 100 mA)' }] : []);
      if (v.numbers) {
        const deep = V3(0, 1, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect();
        const put = () => { if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, r.top - rect.top - 8 - el.offsetHeight, deep); else if (tall()) S.overPremise(L.list, 8, deep); else S.pin(L.list, 16, 10, deep); };
        L.list.l.show(true); L.list.l.write(out.join('<br>')); put();
        if (openCard() && listMeets(rect)) { L.list.l.write(out.find((q) => q.includes(GOLD)) || out[0]); put(); }
        if (r && tall()) {   // over an open panel on a phone the list lies on the scene: the names of what is under it go with it (pushed aside they would stand by other things)
          const at = deep.copy(L.list.at).project(view.camera), x0 = (at.x + 1) / 2 * rect.width, y0 = (1 - at.y) / 2 * rect.height;
          for (const one of Object.values(L)) { if (one === L.list || one === L.tip || !one.base || one.l.el.hidden) continue; const p = s3.copy(one.base).project(view.camera), x = (p.x + 1) / 2 * rect.width, y = (1 - p.y) / 2 * rect.height; if (Math.abs(x - x0) < el.offsetWidth / 2 && y > y0 && y < y0 + el.offsetHeight) one.l.show(false); }
        }
      }
      flow.underPanel();
    }
    let tallWas = tall(), framed = false, last = performance.now(), cardWas = '', sizeWas = '';
    return {
      leave() { document.removeEventListener('visibilitychange', listen); if (sound.ac) sound.ac.close(); sound.ac = null; sound.tones = []; },
      state: () => ({ levels: sound.tones.map((one) => one.level), audio: sound.ac?.state, clockT, one: stateOf(runs.one), rlc: stateOf(runs.rlc), lc: { ...lcState(), going: lc.going, over: lc.over }, gate: gate.x, tried, heat, energy: energyOf(runs.one), ph: runs.one.ph }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        const c = view.renderer.domElement, size = `${c.clientWidth}x${c.clientHeight}`; if (!framed || tall() !== tallWas || size !== sizeWas) { framed = true; tallWas = tall(); sizeWas = size; frame(); moved = true; }
        if (isOne(vals())) for (const kind of ['R', 'C', 'L']) {   // the parts go to their places, or follow the hand
          const p = one.parts[kind].g.position, to = grab && grab.id === 'part' && grab.kind === kind && grab.to ? grab.to : homeOf(kind), far = p.distanceTo(to); if (far < 1e-4) continue;
          if (far < 0.004 || grab?.to === to) p.copy(to); else p.lerp(to, 1 - Math.exp(-dt * 12)); moved = true;
        }
        if (isGate(vals()) && !thingNow().ready) { const t0 = performance.now(); do thingNow().step(); while (!thingNow().ready && performance.now() - t0 < 6); moved = true; }
        if (due) tellDue(); flow.tick(dt); if (cameraMoved()) moved = true;
        const card = openCard(), cardNow = card ? [card.left, card.top, card.right, card.bottom].map(Math.round).join() : ''; if (cardNow !== cardWas) { cardWas = cardNow; moved = true; }
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
