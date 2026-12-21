// Q-03 The magnetic field of a current (3D): a clear board held 25 cm over the bench, with wires through it.
// Places on the board are in cm (x −30~30 from left to right, z −20~20 from the back to the front); one unit of the scene is
// 10 cm. Fields are in μT, currents in A: μ0/2π is 20 μT·cm/A, so a long straight wire gives 20 I / r.
//
// Two straight wires: A stands at x = −8, B on the same line (z = 0), 6~16 cm to its right (심화: 2~36 cm), both upright through the board and
// as long as need be. The field lies in the board, and its lines are the level lines of ψ = Σ I ln r, drawn at equal steps of
// ψ: two lines stand as far apart as the field between them is weak, exactly.
// From a ring to a solenoid: 1~50 rings of radius 4 cm, 1 cm apart along x, joined one after another; the board cuts them
// through their axis. The field of a ring is worked out exactly (complete elliptic integrals). Its lines are the level lines
// of Ψ = ρ A_φ in a plane through the axis. On the board the lines are chosen to stand evenly where the field is even (the
// middle of the solenoid); elsewhere their spacing only tells which place is stronger. In space they are turned round the
// axis at equal steps of Ψ and of the angle, so each one carries as much flux.
// A compass on the board, set going by 재생, steps on the way its needle points and leaves its track: a line of the field.
// 심화: the horizontal part of the Earth's field may be added to the wires' (north = the back of the board); one ring may be cut
// into 4~64 straight pieces whose fields at the sensor (Biot–Savart, each as if its current ran along the ring's tangent at
// its middle) are drawn joined head to tail.
import { createStage, GOLD, TAU, fix, minus, axes, line, dot, niceUp, fifths } from '../frame/stage.js';
import { createFlow, it } from '../frame/flow.js';

const MU = '<span style="font-family: Georgia, serif">μ</span>';
const isWires = (v) => v.scene === 'wires', isRings = (v) => v.scene === 'rings';
const WIDE = 60, DEEP = 40, AX = -8, A_R = 4, PITCH = 1;   // the board (cm); where wire A stands; the rings' radius and how far apart they are
const MOST_RINGS = 50, GAP_ADV = [2, 36];   // (심화: B as far as near the right edge of the board)
const CASE = 2, PIN = 0.8;   // the compass' radius; the sensor's (cm)
const INK = { line: '#24345c', a: '#b0661c', b: '#2f8a5f', total: '#7b3fc4', track: '#a8326e', flow: 0xe3a93b };
const SPEED = 5;   // how fast the compass steps along (cm/s)
const PLOT = { a: '#e39a52', b: '#5fc492', total: '#c29cf0' };   // the same on the dark paper of a graph
const SPOTS = [{ id: 'between', label: '두 도선 사이' }, { id: 'outA', label: 'A의 바깥쪽' }, { id: 'outB', label: 'B의 바깥쪽' }, { id: 'none', label: '없다' }];
let zeroAnswer = '', ptsAnswer = '';   // the answer of the prediction, once shown: its option is marked (결과)
const MU0 = '<i style="font-family: Georgia, serif">μ</i><sub>0</sub>';
const strength = (b) => `${Math.abs(b) < 99.95 ? fix(b, 1) : fix(b, 0)} ${MU}T`;
const fine = (b) => `${fix(b, 3)} ${MU}T`; // 비오-사바르 조각 값은 소수점 아래 셋째 자리까지

// ====================================================================================================================
// the physics (lengths in cm, fields in μT)
// ====================================================================================================================
// ---------- straight wires upright through the board: [{ x, z, I }] (I > 0: upward) ----------
export function wireField(ws, x, z, out = [0, 0]) {
  let a = 0, b = 0;
  for (const w of ws) { const dx = x - w.x, dz = z - w.z, r2 = dx * dx + dz * dz || 1e-12; a += 20 * w.I * dz / r2; b -= 20 * w.I * dx / r2; }
  out[0] = a; out[1] = b; return out;
}
// [∂ψ/∂x, ∂ψ/∂z, ψ] with ψ = Σ I ln r: the field is 20 (∂ψ/∂z, −∂ψ/∂x)
function wireGrad(ws, x, z, o, lin = null) {   // lin: [∂ψ/∂x, ∂ψ/∂z] of an even field added (the Earth's)
  let a = 0, b = 0, s = 0;
  for (const w of ws) { const dx = x - w.x, dz = z - w.z, r2 = dx * dx + dz * dz || 1e-12; a += w.I * dx / r2; b += w.I * dz / r2; s += w.I * Math.log(r2) / 2; }
  if (lin) { a += lin[0]; b += lin[1]; s += lin[0] * x + lin[1] * z; }
  o[0] = a; o[1] = b; o[2] = s; return o;
}

// ---------- rings on the x axis: [{ x, a, I }] (I > 0: the field inside points to +x; over the top the current runs to the front) ----------
// the complete elliptic integrals K(m), E(m), by the arithmetic-geometric mean
export function KE(m) {
  let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), sum = c * c / 2, p = 0.5;
  for (let n = 0; n < 30 && Math.abs(c) > 1e-15; n++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; sum += p * c * c; }
  const K = Math.PI / (2 * a); return [K, K * (1 - sum)];
}
// the field at (x, ρ): [along the axis, away from it]
export function ringField(rs, x, rho, out = [0, 0]) {
  let bx = 0, br = 0;
  for (const r of rs) {
    const a = r.a, u = x - r.x, S = (a + rho) * (a + rho) + u * u, D = (a - rho) * (a - rho) + u * u, [K, E] = KE(Math.min(4 * a * rho / S, 1 - 1e-15)), q = Math.sqrt(S);
    bx += 20 * r.I / q * (K + (a * a - rho * rho - u * u) / D * E);
    if (rho > 1e-9) br += 20 * r.I * u / (rho * q) * (-K + (a * a + rho * rho + u * u) / D * E);
  }
  out[0] = bx; out[1] = br; return out;
}
// [∂Ψ/∂x, ∂Ψ/∂ρ, Ψ] = [−ρ Bρ, ρ Bx, Ψ] (Ψ in μT·cm²; 2πΨ is the flux through the circle of radius ρ round the axis at x)
export function ringGrad(rs, x, rho, o) {
  let bx = 0, br = 0, s = 0;
  for (const r of rs) {
    const a = r.a, u = x - r.x, S = (a + rho) * (a + rho) + u * u, D = (a - rho) * (a - rho) + u * u, m = Math.min(4 * a * rho / S, 1 - 1e-15), [K, E] = KE(m), q = Math.sqrt(S);
    bx += 20 * r.I / q * (K + (a * a - rho * rho - u * u) / D * E);
    if (rho > 1e-9) { br += 20 * r.I * u / (rho * q) * (-K + (a * a + rho * rho + u * u) / D * E); s += 40 * r.I * Math.sqrt(a * rho / m) * ((1 - m / 2) * K - E); }
  }
  o[0] = -rho * br; o[1] = rho * bx; o[2] = s; return o;
}
export const ringsOf = (n, I) => Array.from({ length: n }, (_, k) => ({ x: (k - (n - 1) / 2) * PITCH, a: A_R, I }));

// ---------- a line of the field: a level line, stepped along the field and put back on its level after each step ----------
// grad(x, y, out) gives [∂f/∂x, ∂f/∂y, f], the field running along (∂f/∂y, −∂f/∂x). stepAt(x, y): how long a step may be there.
// { pts: [[x, y], …], closed }: a closed line comes back to where it set out; an open one is followed both ways until it is
// farther than `far` from the middle. forward: only the way of the field (the compass), until stop(x, y) says so.
export function contour(grad, x0, y0, stepAt, { far = 400, most = 20000, forward = false, stop = null } = {}) {
  const g = [0, 0, 0], level = grad(x0, y0, g)[2];
  const go = (dir) => {
    let x = x0, y = y0, gone = 0; const pts = [[x, y]];
    for (let n = 0; n < most; n++) {
      const h = stepAt(x, y);
      grad(x, y, g); let tx = g[1], ty = -g[0], m = Math.hypot(tx, ty); if (m < 1e-12) return { pts, end: 'null' };
      const mx = x + dir * tx / m * h / 2, my = y + dir * ty / m * h / 2;
      grad(mx, my, g); tx = g[1]; ty = -g[0]; m = Math.hypot(tx, ty); if (m < 1e-12) return { pts, end: 'null' };
      x += dir * tx / m * h; y += dir * ty / m * h;
      for (let k = 0; k < 2; k++) { grad(x, y, g); const q = g[0] * g[0] + g[1] * g[1]; if (q < 1e-20) break; const d = (g[2] - level) / q; x -= d * g[0]; y -= d * g[1]; }
      gone += h;
      if (dir > 0 && gone > 3 * h && Math.hypot(x - x0, y - y0) < h * 0.75) { pts.push([x0, y0]); return { pts, end: 'closed' }; }
      pts.push([x, y]);
      if (stop && stop(x, y)) return { pts, end: 'stop' };
      if (Math.hypot(x, y) > far) return { pts, end: 'far' };
    }
    return { pts, end: 'long' };
  };
  const a = go(1); if (a.end === 'closed' || forward) return { pts: a.pts, closed: a.end === 'closed', end: a.end };
  const b = go(-1); return { pts: [...b.pts.reverse(), ...a.pts.slice(1)], closed: false };
}

// The lines of the wires (on z = 0) at equal steps of ψ, each drawn once: found where the levels cross the line through the
// wires (every closed line crosses it, as the whole is the same seen from either side of it), and followed from there.
// No level is let lie on the place where the field is 0, if there is one: its line would cross itself there.
export function wireLines(ws, step, reach = 60, near = 0.8, lin = null) {   // (with the Earth's field every line still crosses z = 0)
  const live = ws.filter((w) => w.I !== 0); if (!live.length && !lin) return [];
  const g = [0, 0, 0], grad = (x, z, o) => wireGrad(live, x, z, o, lin);
  const stepAt = (x, z) => { let d = Infinity; for (const w of live) d = Math.min(d, Math.hypot(x - w.x, z - w.z)); return Math.min(6, Math.max(0.05, 0.08 * d)); };
  const samples = [];
  for (let x = -reach; x <= reach;) {
    const d = Math.min(...live.map((w) => Math.abs(x - w.x)));
    if (d >= near) samples.push([x, grad(x, 0, g)[2], g[0]]);
    x += Math.min(1, Math.max(0.02, 0.04 * d));
  }
  let shift = step / 2;
  for (let i = 1; i < samples.length; i++) if (samples[i - 1][2] * samples[i][2] < 0 && samples[i][0] - samples[i - 1][0] < 1.01) {
    let lo = samples[i - 1][0], hi = samples[i][0]; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (grad(m, 0, g)[0] * samples[i - 1][2] > 0) lo = m; else hi = m; }
    const p0 = grad((lo + hi) / 2, 0, g)[2], off = (p0 - shift) / step - Math.round((p0 - shift) / step); if (Math.abs(off) < 0.15) shift += (off > 0 ? 0.15 - off : -0.15 - off) * step;
  }
  const seeds = [];
  for (let i = 1; i < samples.length; i++) {
    const [x1, p1] = samples[i - 1], [x2, p2] = samples[i]; if (x2 - x1 > 1.01) continue;   // (across a wire)
    const k1 = Math.floor((p1 - shift) / step), k2 = Math.floor((p2 - shift) / step); if (k1 === k2) continue;
    for (let k = Math.min(k1, k2) + 1; k <= Math.max(k1, k2); k++) { const L = shift + k * step; let x = x1 + (x2 - x1) * (L - p1) / (p2 - p1); for (let n = 0; n < 6; n++) { grad(x, 0, g); x -= (g[2] - L) / g[0]; } seeds.push({ x, k }); }
  }
  const lines = [], done = [];
  for (const s of seeds) {
    if (done.some((d) => d.k === s.k && Math.abs(d.x - s.x) < 0.3)) continue;
    const { pts, closed } = contour(grad, s.x, 0, stepAt);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a[1] * b[1] <= 0 && a[1] !== b[1]) done.push({ k: s.k, x: a[0] + (b[0] - a[0]) * a[1] / (a[1] - b[1]) }); }
    lines.push({ pts, closed });
  }
  return lines;
}
// the rings' lines in a plane through the axis (ρ ≥ 0), points [x, ρ], through the given ρ on the plane x = x0
const ringStep = (rs) => (x, y) => { let d = Infinity; for (const r of rs) d = Math.min(d, Math.hypot(x - r.x, y - r.a)); return Math.min(8, Math.max(0.03, 0.08 * d)); };
export function ringLines(rs, x0, seeds) {
  const grad = (x, y, o) => ringGrad(rs, x, y, o), stepAt = ringStep(rs);
  return seeds.map((rho) => contour(grad, x0, rho, stepAt));
}
// where they cross x = x0, from the axis out to `to`: at equal steps of ∫Bx dρ (on the board) or of Ψ (in space)
export function ringSeeds(rs, x0, to, step, by) {
  const g = [0, 0, 0], seeds = [], dr = 0.005; let sum = 0, next = step / 2;
  for (let r = dr / 2; r < to; r += dr) {
    ringGrad(rs, x0, r, g); const now = by === 'psi' ? Math.abs(g[2]) : (sum += Math.abs(g[1] / r) * dr);
    while (now >= next) { seeds.push(r); next += step; }
  }
  return seeds;
}

// Where the field of two long straight wires is 0: B ∝ conj(Σ I / (w − w_k)) in the plane, so at the one place
// w = (I_A x_B + I_B x_A) / (I_A + I_B), on the line through them, or nowhere (I_A + I_B = 0, or one of them carries none).
export function zeroOf(ws) {
  const [a, b] = ws; if (!a.I || !b.I || a.I + b.I === 0) return null;
  return (a.I * b.x + b.I * a.x) / (a.I + b.I);
}
// 심화: the horizontal part of the Earth's field, toward the north = the back of the board (−z)
export const EARTH = 30, EARTH_B = [0, -EARTH], EARTH_LIN = [EARTH / 20, 0];   // (ψ += 1.5 x: 20 (∂ψ/∂z, −∂ψ/∂x) = (0, −30))
// Where the wires' field and the Earth's together are 0. With S = Σ I / (w − w_k) the wires give Bx = −20 Im S, Bz = −20 Re S,
// so the sum is 0 where S = c = (Ez + i Ex) / 20: with one wire at w_1 + I_1 / c, with two at the roots of a quadratic.
export function zerosWithEarth(ws, [ex, ez] = EARTH_B) {
  const live = ws.filter((w) => w.I), c = [ez / 20, ex / 20]; if (!live.length) return [];
  const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], sum = (p, q) => [p[0] + q[0], p[1] + q[1]], sc = (p, k) => [p[0] * k, p[1] * k];
  const div = (p, q) => { const d = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
  const root = (p) => { const m = Math.hypot(p[0], p[1]); return [Math.sqrt(Math.max(0, (m + p[0]) / 2)), (p[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (m - p[0]) / 2))]; };
  const w1 = [live[0].x, live[0].z], I1 = live[0].I;
  if (live.length === 1) return [sum(w1, div([I1, 0], c))];
  const w2 = [live[1].x, live[1].z], I2 = live[1].I;
  // c w² − (c (w1 + w2) + I1 + I2) w + c w1 w2 + I1 w2 + I2 w1 = 0
  const B = sc(sum(mul(c, sum(w1, w2)), [I1 + I2, 0]), -1), C = sum(mul(c, mul(w1, w2)), sum(sc(w2, I1), sc(w1, I2)));
  const d = root(sum(mul(B, B), sc(mul(c, C), -4))), two = sc(c, 2);
  return [div(sum(sc(B, -1), d), two), div(sum(sc(B, -1), sc(d, -1)), two)];
}

// ====================================================================================================================
export default {
  premise: (v, advanced) => [
    isWires(v) ? '두 도선은 매우 길다고 보고, 전원에 이어진 도선이 만드는 자기장은 무시합니다' : `전원에 이어진 도선이 만드는 자기장은 무시합니다${v.rings !== 1 ? '. 솔레노이드는 원형 도선을 1 cm 간격으로 이어 놓은 것으로 봅니다' : ''}`,
    advanced && isWires(v) && v.earth ? `지구 자기장은 수평 성분(${EARTH} ${MU}T, 북쪽 = 판의 뒤쪽)만 더했습니다` : '지구 자기장은 없다고 봅니다',
    advanced && isRings(v) && v.pieces && v.rings === 1 ? '조각 하나는 그 가운데에서 원에 접하는 곧은 도선으로, 길이는 호의 길이와 같다고 봅니다' : '',
    v.lines ? (isWires(v) ? (v.form === 'space' ? '자기력선은 모형이며, 판 위의 선을 위아래 7 cm, 14 cm에도 함께 그렸습니다' : '자기력선은 모형이며, 선의 간격이 좁은 곳일수록 자기장이 셉니다')
      : `자기력선은 모형이며, 흐려지는 끝은 그린 곳 밖으로 이어져 닫힙니다${v.form === 'space' ? '' : '<br>판 위의 선은 간격으로 어느 쪽이 센지만 알려 줍니다'}`) : '',
  ].filter(Boolean).join('<br>'),
  fixedViews: ['front', 'top'],
  camera: { target: [0, 2.5, 0], r: 10, theta: 0.3, phi: 0.95, rMax: 30 },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'wires', options: [{ id: 'wires', label: '나란한 두 직선 도선' }, { id: 'rings', label: '원형 도선에서 솔레노이드로' }] },
      { id: 'aAmps', label: 'A의 전류', kind: 'slider', min: 1, max: (v, adv) => (adv ? 10 : 4), step: 0.5, value: 2, digits: 1, unit: ' A', when: isWires },
      { id: 'aDir', label: 'A의 전류의 방향', kind: 'choice', value: 'up', options: [{ id: 'up', label: '위로' }, { id: 'down', label: '아래로' }], when: isWires },
      { id: 'bAmps', label: 'B의 전류', kind: 'slider', min: 0, max: (v, adv) => (adv ? 10 : 4), step: 0.5, value: 2, digits: 1, unit: ' A', when: isWires },
      { id: 'bDir', label: 'B의 전류의 방향', kind: 'choice', value: 'down', options: [{ id: 'up', label: '위로' }, { id: 'down', label: '아래로' }], when: isWires },
      { id: 'gap', label: '두 도선 사이의 거리', kind: 'slider', min: (v, adv) => (adv ? GAP_ADV[0] : 6), max: (v, adv) => (adv ? GAP_ADV[1] : 16), step: (v, adv) => (adv ? 0.5 : 1), digits: (v, adv) => (adv ? 1 : 0), value: 12, unit: ' cm', when: isWires },
      { id: 'earth', label: `지구 자기장 더하기 (수평 성분 ${EARTH} ${MU}T)`, kind: 'toggle', advanced: true, when: isWires },
      { id: 'rings', label: '고리의 수', kind: 'slider', min: 1, max: MOST_RINGS, step: 1, value: 1, unit: ' 개', when: isRings },
      { id: 'amps', label: '전류의 세기', kind: 'slider', min: 0, max: 5, step: 0.5, value: 2, digits: 1, unit: ' A', when: isRings },
      { id: 'reversed', label: '전류의 방향 바꾸기', kind: 'toggle', when: isRings },
    ],
    time: [{ id: 'reset', label: '처음으로', kind: 'action' }, { id: 'wipe', label: '나침반 자취 지우기', kind: 'action' }, { id: 'slow', label: '느리게', kind: 'toggle' }],
    layers: [
      { id: 'lines', label: '자기력선', kind: 'toggle', value: true },
      { id: 'show', label: '자기력선 보기', kind: 'choice', value: 'sum', options: [{ id: 'a', label: 'A의 자기장만' }, { id: 'b', label: 'B의 자기장만' }, { id: 'both', label: 'A, B를 따로 그려 겹침' }, { id: 'sum', label: '합 (실제 자기력선)' }], when: (v) => isWires(v) && v.lines },
      { id: 'form', label: '자기력선을 그리는 곳', kind: 'choice', value: 'flat', options: [{ id: 'flat', label: '판 위' }, { id: 'space', label: '공간' }], when: (v) => v.lines },
      { id: 'dense', label: '자기력선의 간격 (모형)', kind: 'choice', value: 'mid', options: [{ id: 'wide', label: '넓게' }, { id: 'mid', label: '보통' }, { id: 'close', label: '좁게' }], when: (v) => v.lines },
      { id: 'arrows', label: '자기장 화살표', kind: 'toggle' },
      { id: 'measure', label: '화살표의 길이', kind: 'choice', value: 'm5', options: [1, 2, 5, 10, 20].map((x) => ({ id: `m${x}`, label: `1 cm에 ${x} ${MU}T`, advanced: x === 20 })), when: (v) => isWires(v) && v.arrows },
      { id: 'measureR', label: '화살표의 길이', kind: 'choice', value: 'm10', options: [5, 10, 20, 50, 100].map((x) => ({ id: `m${x}`, label: `1 cm에 ${x} ${MU}T` })), when: (v) => isRings(v) && v.arrows },
      { id: 'parts', label: '도선별 자기장', kind: 'toggle', when: isWires },
      { id: 'compare', label: '같은 자리의 두 직선 도선과 견주기', kind: 'toggle', when: (v) => isRings(v) && v.rings === 1 && v.form !== 'space' },
      { id: 'pieces', label: (v, adv) => (adv ? '조각마다의 자기장 (비오-사바르 법칙)' : '조각마다의 자기장 (방향)'), kind: 'toggle', when: (v) => isRings(v) && v.rings === 1 },
      { id: 'cuts', label: '조각의 수', kind: 'choice', value: 'c8', options: [4, 8, 16, 32, 64].map((n) => ({ id: `c${n}`, label: `${n}` })), advanced: true, when: (v) => isRings(v) && v.rings === 1 && v.pieces },
      { id: 'cutScale', label: '조각 화살표의 길이', kind: 'choice', value: 'k5', options: [2, 5, 10, 20].map((x) => ({ id: `k${x}`, label: `1 cm에 ${x} ${MU}T` })), advanced: true, when: (v) => isRings(v) && v.rings === 1 && v.pieces },
      { id: 'flow', label: '전류의 방향', kind: 'toggle', value: true },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    graph: [{ id: 'along', label: '자기장–위치 그래프', kind: 'graph', picture: 'along', tall: true, when: isWires }, { id: 'axisR', label: '자기장–위치 그래프', kind: 'graph', picture: 'axisR', tall: true, when: isRings }],
    inquiry: [
      { id: 'exSame', label: '예제 배치: 같은 방향 2.0 A, 4.0 A', kind: 'action', when: isWires },
      { id: 'exOpp', label: '예제 배치: 반대 방향 2.0 A, 4.0 A', kind: 'action', when: isWires },
      { id: 'zeroQ', label: '예측: 지금 배치에서 자기장이 0인 곳은', kind: 'choice', value: '', when: (v) => isWires(v) && !v.earth,
        options: SPOTS.map((o) => ({ id: o.id, get label() { return o.label + (zeroAnswer === o.id ? ' (결과)' : ''); } })) },
      { id: 'zeroShow', label: '자기장이 0인 곳 보기', kind: 'action', when: isWires },
      { id: 'rec1', label: '지금 값 기록', kind: 'action', when: isWires },
      { id: 'log1', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isWires,
        text: '센서를 옮기며 "지금 값 기록"을 누르면 한 줄씩 적습니다. 거리는 도선에서 센서의 가운데까지 잰 값입니다.',
        columns: [{ label: 'A의 전류', unit: 'A' }, { label: 'B의 전류', unit: 'A' }, { label: 'A까지', unit: 'cm' }, { label: 'B까지', unit: 'cm' }, { label: 'A가 만드는 자기장', unit: 'μT', result: true }, { label: 'B가 만드는 자기장', unit: 'μT', result: true }, { label: '지구 자기장', unit: 'μT', advanced: true }, { label: '합', unit: 'μT', result: true }] },
      { id: 'think1', label: '생각해 볼 것', kind: 'note', when: isWires,
        text: '① "자기력선 보기"에서 "A, B를 따로 그려 겹침"을 고르고 두 도선 사이를 보세요. 두 선의 방향이 같은 곳과 반대인 곳은 어디인가요? "합"으로 바꾸면 그곳의 선 간격은 어떻게 되나요?<br>② 두 전류를 같은 방향으로 바꾸어 ①을 다시 해 보세요. 자기장이 세지는 곳과 약해지는 곳은 어디인가요?<br>③ 예제 배치를 놓고 자기장이 0인 곳을 예측한 뒤, 센서를 옮겨 찾아보세요. 같은 방향일 때와 반대 방향일 때 그곳은 어느 도선에 더 가까운가요?<br>④ "도선별 자기장"을 켜고 센서를 A에서 2 cm, 4 cm, 8 cm 떨어진 곳에 놓으며 기록해 보세요. A가 만드는 자기장은 거리와 어떤 관계인가요?<br>⑤ 나침반을 자기력선과 자기력선 사이에 놓고 재생해 보세요. 그 자리에도 자기장이 있나요? 새로 생긴 자취는 다른 선과 만나나요?<br>⑥ "자기력선의 간격"을 바꾸어 보세요. 센서의 값은 바뀌나요? 그린 선의 수는 무엇을 뜻하나요?' },
      { id: 'think1a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isWires,
        text: '① "지구 자기장 더하기"를 켜고 B의 전류를 0으로 하세요. 나침반을 A에서 멀리 놓으면 자침은 어디를 가리키나요? "자기장이 0인 곳 보기"를 누르면 그곳은 A의 어느 쪽에 있나요?<br>② A의 전류를 2 A, 5 A, 10 A로 바꾸며 ①의 곳을 찾아보세요. A에서 얼마나 떨어지나요? 값 목록의 식으로 그 거리를 계산해 맞춰 보세요.<br>③ A의 전류의 방향을 바꾸면 그곳은 어느 쪽으로 옮겨 가나요? 왜 그런가요?<br>④ 두 도선 사이의 거리를 2 cm로 좁히고 같은 방향으로 흐르게 하세요. 멀리 떨어진 곳의 자기력선은 도선 하나일 때와 어떻게 비슷한가요? 반대 방향일 때는 어떤가요?' },
      { id: 'pts', label: '세 점 P, Q, R 놓기 (고리 20개)', kind: 'toggle', when: isRings },
      { id: 'ptsQ', label: '예측: 세 점 가운데 자기장이 가장 센 곳은', kind: 'choice', value: '', when: (v) => isRings(v) && v.pts,
        options: ['P', 'Q', 'R'].map((id) => ({ id, get label() { return id + (ptsAnswer === id ? ' (결과)' : ''); } })) },
      { id: 'ptsShow', label: '세 점의 자기장 보기', kind: 'action', when: (v) => isRings(v) && v.pts },
      { id: 'rec2', label: '지금 값 기록', kind: 'action', when: isRings },
      { id: 'log2', label: '기록 표', kind: 'table', wide: true, rows: 8, when: isRings,
        text: '고리의 수, 전류, 센서의 자리를 바꾸며 "지금 값 기록"을 누르면 한 줄씩 적습니다. 자리는 고리들의 가운데에서 축을 따라, 축에서 옆으로 잰 값입니다.',
        columns: [{ label: '고리의 수', unit: '개' }, { label: '전류', unit: 'A' }, { label: '축을 따라', unit: 'cm' }, { label: '축에서', unit: 'cm' }, { label: '자기장', unit: 'μT', result: true }] },
      { id: 'think2', label: '생각해 볼 것', kind: 'note', when: isRings,
        text: '① 고리 1개에서 "같은 자리의 두 직선 도선과 견주기"를 켜 보세요. 도선 가까이와 원의 가운데에서 두 자기력선은 어떻게 다른가요? 센서로 가운데의 세기를 비교해 보세요.<br>② "조각마다의 자기장"을 켜 보세요. 원의 안쪽에서 조각들이 만드는 자기장은 서로 같은 방향인가요? 원의 바깥쪽에서는 어떤가요?<br>③ 고리를 1, 2, 5, 10, 20개로 늘리며 가운데의 자기장을 기록해 보세요. "자기장–위치 그래프"의 모양은 어떻게 바뀌나요?<br>④ 고리 20개에서 센서를 솔레노이드 속 여러 곳에 놓아 보세요. 속의 자기장은 어떤가요? 끝에서는 가운데의 몇 배쯤인가요?<br>⑤ 솔레노이드 바깥에 센서를 놓아 보세요. 자기장은 정확히 0인가요? 자기력선을 "공간"으로 그리면 바깥의 선은 어떻게 이어지나요?<br>⑥ 전류를 2배로 하면 가운데의 자기장과 자기력선의 수는 어떻게 되나요? "자기력선의 간격"을 바꾸었을 때와 무엇이 다른가요?' },
      { id: 'think2a', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isRings,
        text: '① 고리 1개에서 "조각마다의 자기장"을 켜고 센서를 원의 중심에 놓으세요. 조각을 4, 8, 16, 32, 64개로 나누며 조각들의 합을 정확한 값과 견주어 보세요.<br>② 센서를 원의 중심에서 축을 따라, 또 옆으로 옮겨 보세요. 조각들의 화살표를 이은 모양은 어떻게 바뀌나요? 판에 수직인 성분은 어떻게 되나요?<br>③ 조각 하나를 눌러 Δ<i>l</i>, <i>r</i>, <i>θ</i>를 보세요. 센서에 가까운 조각과 먼 조각의 자기장은 몇 배 다른가요? 식으로 그 까닭을 설명해 보세요.<br>④ 고리를 늘려 가며 가운데의 자기장을 값 목록의 <i>μ</i><sub>0</sub><i>nI</i>와 견주어 보세요. 고리 50개에서도 조금 작은 까닭은 무엇일까요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('전류에 의한 자기장', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
    for (const [cx, s] of [[300, 1], [520, -1]]) for (const r of [24, 50, 84]) { g.beginPath(); g.ellipse(cx + s * (r > 60 ? 8 : 0), 270, r, r * 0.8, 0, 0, TAU); g.stroke(); }
    g.lineWidth = 6; for (const x of [300, 520]) { g.beginPath(); g.moveTo(x, 170); g.lineTo(x, 370); g.stroke(); }
    g.font = 'italic 44px Georgia, serif'; g.fillText('B ∝ I / r', 700, 290);
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, glow, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;
    let moved = true, stale = true;   // stale: the lines and the arrows must be laid anew
    const S = createStage({ T, kit, view, world, again: () => { moved = true; } });
    const { tall, labelOf, name, pin, overPremise, layOut, cameraMoved } = S;
    const vals = () => ctx.values;
    const H = 2.5;   // the height of the board
    const X = (cm) => cm / 10, UP = new T.Vector3(0, 1, 0);
    const M = { leg: mat(0xd5dbe3, { roughness: 0.35 }), foot: mat(0x3a4057), steel: mat(0x8f96a8), copper: mat(0xc58a4f, { roughness: 0.45, metalness: 0.3 }), pale: mat(0xf2efe9), dark: mat(0x3a4057), red: mat(0xc8392f, { roughness: 0.7 }), black: mat(0x2b2b2b, { roughness: 0.7 }), probe: mat(0x5a3d7a), box: mat(0x5b6b8c) };
    const L = { north: labelOf(false, 0.06), a: labelOf(false, 0.1), b: labelOf(false, 0.1), coil: labelOf(false, 0.1), comp: labelOf(false, 0.12), sensor: labelOf(false, 0.12), axis: labelOf(false, 0.08), plus: labelOf(false, 0.08), list: labelOf(true, 0), tip: labelOf(false, 0.1), P: labelOf(false, 0.06), Q: labelOf(false, 0.06), R: labelOf(false, 0.06) };
    L.list.keep = true;

    // ---------- state ----------
    const HOME = { wires: { comp: [-18, 7], sensor: [-2, 0] }, rings: { comp: [-12, 8], sensor: [0, 0] } };
    const spot = { wires: { comp: [...HOME.wires.comp], sensor: [...HOME.wires.sensor] }, rings: { comp: [...HOME.rings.comp], sensor: [...HOME.rings.sensor] } };
    const here = () => spot[vals().scene];
    const bx = () => AX + vals().gap;   // where wire B stands
    const amp = (who) => (vals()[`${who}Dir`] === 'down' ? -1 : 1) * vals()[`${who}Amps`];
    const wires = () => [{ x: AX, z: 0, I: amp('a') }, { x: bx(), z: 0, I: amp('b') }];
    const count = () => Math.round(vals().rings);
    const ringAmps = () => (vals().reversed ? -1 : 1) * vals().amps;
    const rings = () => ringsOf(count(), ringAmps());
    // (over the top the current runs to the front; through the board at the front it runs down, at the back up)
    const twins = () => [{ x: 0, z: A_R, I: -ringAmps() }, { x: 0, z: -A_R, I: ringAmps() }];
    const earthOn = () => ctx.advanced && isWires(vals()) && vals().earth;
    const gapRange = () => (ctx.advanced ? GAP_ADV : [6, 16]), gapStep = () => (ctx.advanced ? 0.5 : 1);
    const f2 = [0, 0];
    // the field on the board at (x, z): [toward +x, toward +z]
    function fieldAt(x, z, out = [0, 0]) {
      if (isWires(vals())) { wireField(wires(), x, z, out); if (earthOn()) { out[0] += EARTH_B[0]; out[1] += EARTH_B[1]; } return out; }
      ringField(rings(), x, Math.abs(z), f2); out[0] = f2[0]; out[1] = Math.sign(z || 1) * f2[1]; return out;
    }
    const traces = [];   // the compass' tracks: [{ pts: [[x, z], …], s }] (s: how far drawn, cm)
    const walk = { path: null, s: 0, long: 0 };   // the track being drawn now

    // ====================================== the board, the wires, the supplies ======================================
    const rig = new T.Group(); world.add(rig);
    for (const x of [-3.1, 3.1]) for (const z of [-2.1, 2.1]) { add(rig, cyl(0.05, 0.05, H, 12), M.leg, x, H / 2, z); add(rig, cyl(0.18, 0.2, 0.06, 18), M.foot, x, 0.03, z); }
    const boardMat = new T.MeshStandardMaterial({ color: 0xdfeaf2, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide });
    const board = add(rig, new T.PlaneGeometry(WIDE / 10, DEEP / 10).rotateX(-Math.PI / 2), boardMat, 0, H, 0, false, false); board.renderOrder = 1;
    const rim = new T.LineSegments(new T.EdgesGeometry(box(WIDE / 10, 0.02, DEEP / 10)), new T.LineBasicMaterial({ color: 0x5d6680 })); rim.position.y = H; rig.add(rim);

    // the two wires: copper, from the bench up through the board to a bar over it on two posts; B slides along a slot
    const wireG = new T.Group(); rig.add(wireG);
    const TOP = H + 1.7, BACK = -2.4;
    // (the bar stands behind the board: over the line through the wires it would hide it from above)
    for (const x of [-3.3, 3.3]) { add(wireG, cyl(0.045, 0.045, TOP, 10), M.steel, x, TOP / 2, BACK); add(wireG, box(0.4, 0.06, 0.4), M.dark, x, 0.03, BACK); }
    add(wireG, box(6.7, 0.08, 0.08), M.steel, 0, TOP, BACK);
    const slot = add(wireG, box(1, 0.004, 0.09), mat(0x4a5068, { transparent: true, opacity: 0.55 }), 0, H + 0.003, 0, false, false);
    const pole = (paint) => { const g = new T.Group(); wireG.add(g); add(g, cyl(0.025, 0.025, TOP - 0.06, 12), M.copper, 0, (TOP - 0.06) / 2, 0); add(g, cyl(0.025, 0.025, -BACK, 12), M.copper, 0, TOP - 0.06, BACK / 2).rotation.x = Math.PI / 2; add(g, box(0.14, 0.12, 0.14), M.dark, 0, TOP - 0.06, 0); add(g, box(0.14, 0.14, 0.14), M.dark, 0, TOP, BACK); add(g, box(0.16, 0.05, 0.16), paint, 0, 0.025, 0); return g; };
    const poleA = pole(M.red), poleB = pole(M.black); poleA.position.x = X(AX);
    const supplyOf = (x, title) => { const g = new T.Group(); g.position.set(x, 0, 2.75); wireG.add(g); add(g, box(1.0, 0.5, 0.7), M.box, 0, 0.25, 0); const face = S.screenBox(g, 0.7, 0.34, 0, 0.26, 0.36); face.userData.title = title; return face; };
    const faceA = supplyOf(X(AX), '전원 A'), faceB = supplyOf(1.2, '전원 B');
    const leadsW = new T.Group(); wireG.add(leadsW);
    function lead(parent, paint, points) {
      const a = new T.Vector3(), b = new T.Vector3();
      for (let k = 1; k < points.length; k++) { a.set(...points[k - 1]); b.set(...points[k]); const one = add(parent, cyl(0.018, 0.018, a.distanceTo(b), 6), paint, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, false); one.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
    }
    let leadsFor = '';
    function layLeadsW() {
      const key = `${vals().gap}`; if (key === leadsFor) return; leadsFor = key;
      for (const one of [...leadsW.children]) { one.geometry.dispose(); leadsW.remove(one); }
      lead(leadsW, M.red, [[X(AX), 0.03, 0], [X(AX), 0.03, 2.4]]);
      lead(leadsW, M.black, [[X(bx()), 0.03, 0], [X(bx()), 0.03, 2.2], [1.2, 0.03, 2.4]]);
    }

    // the rings, one after another 1 cm apart, joined at their foot; leads from the first and the last down to the supply
    const ringG = new T.Group(); rig.add(ringG);
    const hoops = new T.InstancedMesh(new T.TorusGeometry(X(A_R), 0.022, 10, 64).rotateY(Math.PI / 2), M.copper, MOST_RINGS); hoops.frustumCulled = false; ringG.add(hoops);
    const leadsR = new T.Group(); ringG.add(leadsR);
    const faceR = (() => { const g = new T.Group(); g.position.set(2.2, 0, 2.75); ringG.add(g); add(g, box(1.0, 0.5, 0.7), M.box, 0, 0.25, 0); const face = S.screenBox(g, 0.7, 0.34, 0, 0.26, 0.36); face.userData.title = '전원'; return face; })();
    // 기본: the ring as 8 short pieces, each with a small loop of the field round it (its way by the right hand: which way only)
    const pieceG = new T.Group(); pieceG.position.y = H; ringG.add(pieceG);
    const pieceMat = mat(0xe3a93b, { roughness: 0.5 }), loopMat = new T.MeshBasicMaterial({ color: 0x2f7d5c }), PIECES = 8;
    const pieceParts = Array.from({ length: PIECES }, () => {
      const g = new T.Group(); pieceG.add(g);
      const bit = add(g, cyl(0.03, 0.03, X(A_R) * TAU / PIECES * 0.55, 10), pieceMat, 0, 0, 0, false, false);
      const loop = add(g, new T.TorusGeometry(0.1, 0.007, 6, 40).rotateX(Math.PI / 2), loopMat, 0, 0, 0, false, false);
      const heads = [0, 1].map(() => add(g, new T.ConeGeometry(0.018, 0.05, 10), loopMat, 0, 0, 0, false, false));
      return { g, bit, loop, heads };
    });
    let piecesFor = 0;
    function layPieces() {   // the pieces' loops turn the other way when the current does
      const sign = Math.sign(ringAmps()) || 1; if (sign === piecesFor) return; piecesFor = sign;
      const t = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion();
      pieceParts.forEach(({ g, heads }, k) => {
        const phi = (k + 0.5) * TAU / PIECES;
        g.position.set(0, X(A_R) * Math.sin(phi), X(A_R) * Math.cos(phi));
        t.set(0, -Math.cos(phi), Math.sin(phi)).multiplyScalar(sign);   // the current's way there
        g.quaternion.copy(q.setFromUnitVectors(UP, t));                  // (the piece and the plane of its loop: across t)
        // the loop's way: t × (out from the wire), going round with the angle in the loop's own plane (local x, z; t is local y)
        heads.forEach((one, i) => { const a = i * Math.PI; u.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.1); w.set(-Math.sin(a), 0, Math.cos(a)); one.position.copy(u); one.quaternion.setFromUnitVectors(UP, w.multiplyScalar(-1)); });
      });
    }
    // 심화: the ring cut into N straight pieces (each along the ring's tangent at its middle, as long as its arc), and the field
    // of each at the sensor: drawn one after another head to tail from the sensor, so that the last head is at their sum
    const CUT_MOST = 64, SHADES = [new T.Color('#2f7d5c'), new T.Color('#7fb069')], CHOSEN = new T.Color('#e3a93b');
    const cutRods = new T.InstancedMesh(cyl(0.03, 0.03, 1, 10), mat(0xffffff, { roughness: 0.5 }), CUT_MOST); cutRods.frustumCulled = false; ringG.add(cutRods);
    const chainMat = new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
    const chainRods = new T.InstancedMesh(cyl(0.01, 0.01, 1, 8), chainMat, CUT_MOST), chainTips = new T.InstancedMesh(new T.ConeGeometry(0.026, 0.07, 10), chainMat, CUT_MOST);
    for (const one of [chainRods, chainTips]) { one.frustumCulled = false; one.renderOrder = 10; rig.add(one); }
    const sumArrow = kit.arrow(INK.total, 0.014); rig.add(sumArrow);
    const reach = add(rig, cyl(0.006, 0.006, 1, 6), new T.MeshBasicMaterial({ color: 0x5a3d7a, depthTest: false, transparent: true, opacity: 0.75 }), 0, 0, 0, false, false); reach.renderOrder = 10;   // (from the piece looked at to the sensor)
    let chosen = -1;   // the piece pressed, to be looked at (-1: none)
    const cutCount = () => Number(vals().cuts.slice(1));
    const bsOn = () => { const v = vals(); return ctx.advanced && isRings(v) && v.pieces && count() === 1 && v.amps > 0; };
    // piece k: its middle [x, y, z] (cm, y up from the board), its way t (the current's), its length
    function cutOf(k, n) {
      const phi = (k + 0.5) * TAU / n, sign = Math.sign(ringAmps()) || 1;
      return { mid: [0, A_R * Math.sin(phi), A_R * Math.cos(phi)], t: [0, -sign * Math.cos(phi), sign * Math.sin(phi)], dl: A_R * TAU / n };
    }
    // ΔB = (μ0/4π) I Δl × r / r³ (μ0/4π = 10 μT·cm/A), at the sensor (on the board)
    function cutField(k, n) {
      const { mid, t, dl } = cutOf(k, n), [sx, sz] = here().sensor, r = [sx - mid[0], -mid[1], sz - mid[2]], d = Math.hypot(...r), I = Math.abs(ringAmps()), f = 10 * I * dl / (d * d * d);
      return { b: [f * (t[1] * r[2] - t[2] * r[1]), f * (t[2] * r[0] - t[0] * r[2]), f * (t[0] * r[1] - t[1] * r[0])], d, dl, theta: Math.acos(Math.max(-1, Math.min(1, (t[0] * r[0] + t[1] * r[1] + t[2] * r[2]) / d))) };
    }
    let bsTooLong = false;
    function drawCuts() {
      const on = bsOn(); cutRods.visible = chainRods.visible = chainTips.visible = sumArrow.visible = reach.visible = on; bsTooLong = false;
      if (!on) return null;
      const n = cutCount(), m = new T.Matrix4(), q = new T.Quaternion(), v3 = new T.Vector3(), p3 = new T.Vector3(), sz3 = new T.Vector3(), k3 = 0.1 / Number(vals().cutScale.slice(1));   // (scene units for 1 μT)
      const [sx, sz] = here().sensor, start = new T.Vector3(X(sx), H + 0.05, X(sz)), at = start.clone();
      const all = [], sum = [0, 0, 0];
      for (let k = 0; k < n; k++) { const one = cutField(k, n); all.push(one); for (let i = 0; i < 3; i++) sum[i] += one.b[i]; }
      const long = all.reduce((t, one) => t + Math.hypot(...one.b), 0) * k3;
      for (let k = 0; k < n; k++) {
        const { mid, t, dl } = cutOf(k, n), shade = k === chosen ? CHOSEN : SHADES[k % 2];
        m.compose(p3.set(X(mid[0]), H + X(mid[1]), X(mid[2])), q.setFromUnitVectors(UP, v3.set(...t)), sz3.set(1, X(dl) * 0.9, 1)); cutRods.setMatrixAt(k, m); cutRods.setColorAt(k, shade);
      }
      cutRods.count = n; cutRods.instanceMatrix.needsUpdate = true; cutRods.instanceColor.needsUpdate = true;
      if (long > 2.5) { bsTooLong = true; chainRods.visible = chainTips.visible = sumArrow.visible = false; chainRods.count = chainTips.count = 0; }
      else {
        let tips = 0;
        all.forEach((one, k) => {
          const shade = k === chosen ? CHOSEN : SHADES[k % 2], d = v3.set(one.b[0], one.b[1], one.b[2]).multiplyScalar(k3), len = d.length();
          if (len < 1e-6) { chainRods.setMatrixAt(k, m.makeScale(0, 0, 0)); chainRods.setColorAt(k, shade); return; }
          q.setFromUnitVectors(UP, d.clone().normalize());
          chainRods.setMatrixAt(k, m.compose(p3.copy(at).addScaledVector(d, 0.5), q, sz3.set(1, len, 1))); chainRods.setColorAt(k, shade);
          at.add(d);
          if (n <= 16) { const g = Math.min(1, len / 0.12); chainTips.setMatrixAt(tips, m.compose(p3.copy(at).addScaledVector(d, -0.035 * g / len), q, sz3.setScalar(g))); chainTips.setColorAt(tips++, shade); }
        });
        chainRods.count = n; chainTips.count = tips; chainRods.instanceMatrix.needsUpdate = chainTips.instanceMatrix.needsUpdate = true;
        if (chainRods.instanceColor) chainRods.instanceColor.needsUpdate = true; if (chainTips.instanceColor) chainTips.instanceColor.needsUpdate = true;
        const e = Math.hypot(...sum) * k3; sumArrow.visible = e > 1e-4;
        if (sumArrow.visible) { sumArrow.position.copy(start); sumArrow.setLength(e); sumArrow.aim(v3.set(...sum).normalize()); }
      }
      reach.visible = chosen >= 0 && chosen < n;
      if (reach.visible) { const { mid } = cutOf(chosen, n); p3.set(X(mid[0]), H + X(mid[1]), X(mid[2])); v3.subVectors(start, p3); reach.position.copy(p3).addScaledVector(v3, 0.5); reach.scale.set(1, v3.length(), 1); reach.quaternion.setFromUnitVectors(UP, v3.normalize()); }
      return { n, sum, exact: fieldAt(sx, sz), one: reach.visible ? all[chosen] : null };
    }
    // P, Q, R: where the textbook asks which is the strongest (20 rings): outside by the middle, on the axis inside near an end, outside beside the end
    const PTS = { P: [0, 8], Q: [8, 0], R: [12.5, 7] };
    const ptsMarks = Object.values(PTS).map(([x, z]) => { const one = add(ringG, cyl(0.035, 0.035, 0.006, 20), new T.MeshBasicMaterial({ color: 0xe3c26b, depthTest: false }), X(x), H + 0.01, X(z), false, false); one.renderOrder = 9; return one; });
    let ptsShown = false;
    let ringsFor = '';
    function layRings() {
      const n = count(); if (`${n}` === ringsFor) return; ringsFor = `${n}`;
      const m4 = new T.Matrix4(); ringsOf(n, 1).forEach((r, k) => hoops.setMatrixAt(k, m4.makeTranslation(X(r.x), H, 0))); hoops.count = n; hoops.instanceMatrix.needsUpdate = true;
      for (const one of [...leadsR.children]) { one.geometry.dispose(); leadsR.remove(one); }
      const first = X(ringsOf(n, 1)[0].x), last = X(ringsOf(n, 1)[n - 1].x), foot = H - X(A_R);
      lead(leadsR, M.red, [[first, foot, 0], [first - 0.15, foot - 0.5, 0], [first - 0.15, 0.03, 0.3], [first - 0.15, 0.03, 2.2], [2.0, 0.03, 2.4]]);
      lead(leadsR, M.black, [[last, foot, 0], [last + 0.15, foot - 0.5, 0], [last + 0.15, 0.03, 0.3], [last + 0.15, 0.03, 2.0], [2.4, 0.03, 2.4]]);
      for (let k = 1; k < n; k++) lead(leadsR, M.copper, [[X(ringsOf(n, 1)[k - 1].x), foot, 0.02], [X(ringsOf(n, 1)[k].x), foot, -0.02]]);
    }

    // which way the currents run: gold arrows beside the wires, over the rings
    const flows = [0, 1].map(() => { const one = kit.arrow(INK.flow, 0.032); one.setLength(0.6); rig.add(one); return one; });
    const flowsR = [0, 1].map(() => { const one = kit.arrow(INK.flow, 0.014); one.setLength(0.24); rig.add(one); return one; });

    // ====================================== the compass and the sensor ======================================
    const compG = new T.Group(); rig.add(compG);
    add(compG, cyl(X(CASE), X(CASE), 0.05, 28), M.pale, 0, 0.025, 0); add(compG, cyl(X(CASE) + 0.012, X(CASE) + 0.012, 0.035, 28), M.dark, 0, 0.0175, 0);
    const needle = new T.Group(); needle.position.y = 0.06; compG.add(needle);
    add(needle, box(0.16, 0.014, 0.045), mat(0xd8402f), 0.08, 0, 0, false, false); add(needle, box(0.16, 0.014, 0.045), mat(0x2a5fd0), -0.08, 0, 0, false, false); add(needle, cyl(0.014, 0.014, 0.02, 8), M.dark, 0, 0, 0, false, false);
    const aims = { wires: Math.random() * TAU, rings: Math.random() * TAU };   // the way the needle points (rad, from +x toward −z as seen from above)
    const sensorG = new T.Group(); rig.add(sensorG);
    const ring6 = add(sensorG, new T.TorusGeometry(X(PIN), 0.018, 10, 32), M.probe, 0, 0.02, 0); ring6.rotation.x = Math.PI / 2;
    add(sensorG, cyl(0.02, 0.02, 0.04, 10), M.probe, 0, 0.02, 0); for (const a of [0, Math.PI / 2]) add(sensorG, box(X(PIN) * 2, 0.012, 0.012), M.probe, 0, 0.02, 0).rotation.y = a;
    const total = kit.arrow(INK.total, 0.026); rig.add(total);
    const partArrows = [INK.a, INK.b].map((c) => { const one = kit.arrow(c, 0.02); rig.add(one); return one; });
    // the other two sides of the parallelogram whose diagonal is the sum: dashes
    const dashes = new T.InstancedMesh(new T.BoxGeometry(1, 0.01, 0.022), new T.MeshBasicMaterial({ color: INK.total, transparent: true, depthTest: false }), 120); dashes.renderOrder = 9; dashes.frustumCulled = false; rig.add(dashes);
    // the places where the field is 0, once shown: gold rings on the board (two at most: with the Earth's field)
    const zeroMarks = [0, 1].map(() => { const one = add(rig, new T.TorusGeometry(0.1, 0.016, 8, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xe3c26b, depthTest: false }), 0, H + 0.02, 0, false, false); one.renderOrder = 9; return one; });
    // 심화: the Earth's field: an arrow toward the north on the board, and its part at the sensor
    const NORTH = [-26, -9];
    const north = kit.arrow(0x3b4a6b, 0.016, false); north.setLength(X(7)); north.aim(new T.Vector3(0, 0, -1)); north.position.set(X(NORTH[0]), H + 0.01, X(NORTH[1])); rig.add(north);
    const earthArrow = kit.arrow('#55657f', 0.02); rig.add(earthArrow);
    let zeroShown = false; zeroAnswer = ''; ptsAnswer = '';
    // While the graph is open: its axes on the board. The line through the wires, marked every 5 cm from A, with its head
    // toward B (the way the graph's horizontal axis counts), and an arrow across it toward the front (the field counted +).
    const axisG = new T.Group(); axisG.position.y = H + 0.006; rig.add(axisG);
    const axisMat = new T.MeshBasicMaterial({ color: 0x2b2f3a, transparent: true, depthWrite: false });
    const axisLine = add(axisG, new T.BoxGeometry(1, 0.004, 0.014), axisMat, 0, 0, 0, false, false), axisHead = add(axisG, new T.ConeGeometry(0.045, 0.14, 12).rotateZ(-Math.PI / 2), axisMat, 0, 0, 0, false, false);
    const axisTicks = new T.InstancedMesh(new T.BoxGeometry(0.012, 0.004, 1), axisMat, 16); axisTicks.frustumCulled = false; axisG.add(axisTicks);
    const plusArrow = kit.arrow(0x2b2f3a, 0.014, false); plusArrow.setLength(0.35); plusArrow.aim(new T.Vector3(0, 0, 1)); axisG.add(plusArrow);
    for (const one of [axisLine, axisHead, axisTicks]) one.renderOrder = 6;
    // the part of the line drawn, from its 0 (cm): from A, as the graph of the wires; from the middle of the rings, along their axis
    const AXES = { wires: { o: AX, low: -20, high: 36 }, rings: { o: 0, low: -28, high: 28 } };
    let axisFor = '';
    function layAxis() {
      const k = vals().scene; if (k === axisFor) return; axisFor = k;
      const { o, low, high } = AXES[k], m = new T.Matrix4(); let n = 0;
      axisLine.scale.x = X(high - low - 1.4); axisLine.position.x = X(o + (low + high - 1.4) / 2); axisHead.position.x = X(o + high - 0.7);
      for (let t = low; t <= high - 3; t += 5) axisTicks.setMatrixAt(n++, m.makeScale(1, 1, t % 10 ? 0.07 : 0.14).setPosition(X(o + t), 0, 0));
      axisTicks.count = n; axisTicks.instanceMatrix.needsUpdate = true;
      plusArrow.position.set(X(o + low), 0.002, 0.02); plusArrow.visible = k === 'wires';
    }
    const graphOpen = () => Boolean(view.renderer.domElement.parentElement.querySelector('.panel-host .panel-graph'));
    let graphWas = false;
    view.onUpdate(() => { const now = graphOpen(); if (now === graphWas) return false; graphWas = now; moved = true; return true; });

    // ====================================== lines of the field ======================================
    const m4 = new T.Matrix4(), turn = new T.Quaternion(), size = new T.Vector3(), where = new T.Vector3();
    const onBoard = ([x, z]) => Math.abs(x) <= WIDE / 2 && Math.abs(z) <= DEEP / 2;
    const FADE = 3;   // a line cut off at the edge of where it is drawn pales away over its last 3 cm
    // the parts of a line inside `ok`, each [{ p, a }] with a its strength (1, less toward a cut end); cut(p, q): where p→q leaves
    function pieces(path, ok, cut) {
      const out = []; let piece = null, cutStart = false;
      const close = (endCut) => {
        if (!piece || piece.length < 2) { piece = null; return; }
        const far = [0]; for (let i = 1; i < piece.length; i++) far.push(far[i - 1] + Math.hypot(...piece[i].map((x, k) => x - piece[i - 1][k])));
        const long = far.at(-1), cs = cutStart;
        out.push(piece.map((p, i) => ({ p, a: Math.min(1, cs ? far[i] / FADE : 1, endCut ? (long - far[i]) / FADE : 1) })));
        piece = null;
      };
      path.forEach((p, i) => {
        if (ok(p)) { if (!piece) { piece = []; cutStart = i > 0; if (i) piece.push(cut(p, path[i - 1])); } piece.push(p); }
        else if (piece) { piece.push(cut(path[i - 1], p)); close(true); }
      });
      close(false);
      return out;
    }
    const cutter = (ok) => (a, b) => { let lo = 0, hi = 1; const at = (t) => a.map((x, i) => x + (b[i] - x) * t); for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (ok(at(m))) lo = m; else hi = m; } return at(lo); };   // (a: inside, b: outside)
    const HEADS = 2000, CONES = 4000, headGeo = new T.BufferGeometry(); headGeo.setAttribute('position', new T.Float32BufferAttribute([-0.09, 0, -0.075, 0.12, 0, 0, -0.09, 0, 0.075], 3));
    // lines lying on the board, as thin bands that pale toward a cut end, with a head every `every` cm
    function flatLines(color, half, order, most = 80000, every = 12) {
      const geo = new T.BufferGeometry(), group = new T.Group(), c = new T.Color(color); let pos, col, idx;
      // (the room grows when many lines need it — 50 rings at 5 A, lines close — and is never cut short: else the last lines would be left out)
      const room = (need) => { if (pos && need <= most) return; if (pos) { most = Math.ceil(need * 1.25); geo.dispose(); }
        pos = new Float32Array(most * 3); col = new Float32Array(most * 4); idx = new Uint32Array(most * 3);
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 4)); geo.setIndex(new T.BufferAttribute(idx, 1)); };
      room(most);
      const band = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false }));
      const headMat = new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, depthWrite: false }), heads = new T.InstancedMesh(headGeo, headMat, HEADS);
      for (const one of [band, heads]) { one.renderOrder = order; one.frustumCulled = false; group.add(one); } heads.position.y = 0.004;
      group.position.y = H + 0.01 + (order - 5) * 0.003; rig.add(group);
      return {
        group,
        draw(paths, scale = 1) {   // paths: point lists [[x, z], …] in cm, the way of the field; scale: of the width and the heads
          let n = 0, k = 0, tips = 0; const w = half * scale, all = paths.flatMap((path) => pieces(path, onBoard, cutter(onBoard)));
          room(all.reduce((sum, piece) => sum + piece.length * 2, 0));
          for (const piece of all) {
            let long = 0; const far = [0];
            piece.forEach(({ p, a }, i) => {
              const q0 = piece[Math.max(0, i - 1)].p, q1 = piece[Math.min(piece.length - 1, i + 1)].p, dx = q1[0] - q0[0], dz = q1[1] - q0[1], d = Math.hypot(dx, dz) || 1;
              if (i) { long += Math.hypot(p[0] - piece[i - 1].p[0], p[1] - piece[i - 1].p[1]); far.push(long); }
              const ox = -dz / d * w, oz = dx / d * w;
              pos.set([X(p[0]) - ox, 0, X(p[1]) - oz, X(p[0]) + ox, 0, X(p[1]) + oz], n * 3); col.set([c.r, c.g, c.b, a, c.r, c.g, c.b, a], n * 4);
              if (i) { idx.set([n - 2, n - 1, n, n, n - 1, n + 1], k); k += 6; }
              n += 2;
            });
            if (long < 3 * scale) continue;
            const marks = Math.max(1, Math.round(long / (every * scale)));
            for (let j = 0; j < marks && tips < HEADS; j++) {
              const mid = long * (j + 0.5) / marks, i = Math.max(1, far.findIndex((s) => s >= mid)); if (piece[i].a < 0.9) continue;
              const a = piece[i - 1].p, b = piece[i].p; heads.setMatrixAt(tips++, m4.compose(where.set(X(b[0]), 0, X(b[1])), turn.setFromAxisAngle(UP, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), size.setScalar(scale)));
            }
          }
          geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.index.needsUpdate = true;
          heads.count = tips; heads.instanceMatrix.needsUpdate = true;
        },
      };
    }
    const linesC = flatLines('#8c93a8', 0.012, 4), lines = flatLines(INK.line, 0.017, 5), linesA = flatLines(INK.a, 0.017, 5), linesB = flatLines(INK.b, 0.017, 6), tracks = flatLines(INK.track, 0.03, 8, 20000, 6);

    // Lines in space: bands that always face the camera, paler farther away and toward a cut end, with a small cone on each
    let band = 160000, bandPos, bandWay, bandSide, bandA, bandIdx; const bandGeo = new T.BufferGeometry();
    const bandRoom = (need) => { if (bandPos && need <= band) return; if (bandPos) { band = Math.ceil(need * 1.25); bandGeo.dispose(); }   // (grows as the board's lines do)
      bandPos = new Float32Array(band * 3); bandWay = new Float32Array(band * 3); bandSide = new Float32Array(band); bandA = new Float32Array(band); bandIdx = new Uint32Array(band * 3);
    bandGeo.setAttribute('position', new T.BufferAttribute(bandPos, 3)); bandGeo.setAttribute('way', new T.BufferAttribute(bandWay, 3)); bandGeo.setAttribute('side', new T.BufferAttribute(bandSide, 1)); bandGeo.setAttribute('alpha', new T.BufferAttribute(bandA, 1)); bandGeo.setIndex(new T.BufferAttribute(bandIdx, 1)); };
    bandRoom(band);
    const bands = new T.Mesh(bandGeo, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { uMid: { value: 10 }, uHalf: { value: 0.012 } },
      vertexShader: 'attribute vec3 way; attribute float side, alpha; uniform float uMid, uHalf; varying float vFar, vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 t = normalMatrix * way, o = cross(t, normalize(p.xyz)); float m = length(o); p.xyz += (m > 1e-4 ? o / m : vec3(1.0, 0.0, 0.0)) * side * uHalf; vFar = clamp((-p.z - uMid + 3.0) / 6.0, 0.0, 1.0); vA = alpha; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying float vFar, vA; void main() { gl_FragColor = vec4(mix(vec3(0.10, 0.17, 0.36), vec3(0.50, 0.56, 0.70), vFar), vA); }' }));
    const spaceG = new T.Group(); spaceG.position.y = H; rig.add(spaceG); bands.frustumCulled = false; bands.renderOrder = 4; spaceG.add(bands);
    const cones = new T.InstancedMesh(new T.ConeGeometry(0.04, 0.14, 8), mat(INK.line), CONES); cones.frustumCulled = false; spaceG.add(cones);
    const TALL = 20, inBox = (p) => Math.abs(p[0]) <= WIDE / 2 && Math.abs(p[1]) <= TALL && Math.abs(p[2]) <= DEEP / 2;
    function drawSpace(paths, scale = 1) {   // paths: [{ pts: [[x, y, z], …], dim }] in cm, y from the board; scale: of the width and the cones
      let n = 0, k = 0, tips = 0; const u = new T.Vector3(), q = new T.Vector3();
      const all = paths.flatMap(({ pts, dim = 1 }) => pieces(pts, inBox, cutter(inBox)).map((piece) => ({ piece, dim })));
      bandRoom(all.reduce((sum, { piece }) => sum + piece.length * 2, 0));
      for (const { piece, dim } of all) {
        const far = [0];
        piece.forEach(({ p, a }, i) => {
          const s = piece[Math.max(0, i - 1)].p, e = piece[Math.min(piece.length - 1, i + 1)].p; u.set(e[0] - s[0], e[1] - s[1], e[2] - s[2]).normalize();
          if (i) far.push(far[i - 1] + Math.hypot(p[0] - piece[i - 1].p[0], p[1] - piece[i - 1].p[1], p[2] - piece[i - 1].p[2]));
          for (const side of [-1, 1]) { const o = n * 3; bandPos[o] = X(p[0]); bandPos[o + 1] = X(p[1]); bandPos[o + 2] = X(p[2]); bandWay[o] = u.x; bandWay[o + 1] = u.y; bandWay[o + 2] = u.z; bandSide[n] = side; bandA[n++] = a * dim; }
          if (i) { bandIdx.set([n - 4, n - 3, n - 2, n - 2, n - 3, n - 1], k); k += 6; }
        });
        const long = far.at(-1); if (long < 4 || tips >= CONES || dim < 1) continue;
        const i = Math.max(1, far.findIndex((s) => s >= long / 2)); if (piece[i].a < 0.9) continue;
        const a = piece[i - 1].p, b = piece[i].p; u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        cones.setMatrixAt(tips++, m4.compose(q.set(X(b[0]), X(b[1]), X(b[2])), turn.setFromUnitVectors(UP, u), size.setScalar(scale)));
      }
      bands.material.uniforms.uHalf.value = 0.012 * scale;
      bandGeo.setDrawRange(0, k); for (const key of ['position', 'way', 'side', 'alpha']) bandGeo.attributes[key].needsUpdate = true; bandGeo.index.needsUpdate = true;
      cones.count = tips; cones.instanceMatrix.needsUpdate = true;
    }

    // ---------- the arrows of the field: one every 4 cm, as long as the field is strong; none where it would be longer than 3 cm ----------
    const LONG = 3, TIP = 0.11, flatGeo = (p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; };
    const dartMat = new T.MeshBasicMaterial({ color: 0x2f7d5c, side: T.DoubleSide, transparent: true, depthWrite: false }), DARTS = 15 * 11;
    const shafts = new T.InstancedMesh(flatGeo([0, 0, -0.016, 1, 0, -0.016, 1, 0, 0.016, 0, 0, -0.016, 1, 0, 0.016, 0, 0, 0.016]), dartMat, DARTS), tips = new T.InstancedMesh(flatGeo([0, 0, -0.055, TIP, 0, 0, 0, 0, 0.055]), dartMat, DARTS);
    for (const one of [shafts, tips]) { one.renderOrder = 7; one.frustumCulled = false; one.position.y = H + 0.02; rig.add(one); }
    let tooLong = false;
    const perCm = () => Number((isWires(vals()) ? vals().measure : vals().measureR).slice(1));
    function drawDarts() {
      const unit = 0.1 / perCm(); let n = 0; tooLong = false;
      for (let c = -7; c <= 7; c++) for (let r = -5; r <= 5; r++) {
        const x = c * 4, z = r * 4; if (nearWire(x, z) < 1.2) continue;
        const [a, b] = fieldAt(x, z), e = Math.hypot(a, b), long = e * unit;
        if (long < 1e-4) continue; if (long > LONG / 10 + 1e-9) { tooLong = true; continue; }
        const k = Math.min(1, long / (TIP * 1.15)), body = long - TIP * k, wide = Math.max(0.45, k); turn.setFromAxisAngle(UP, Math.atan2(-b, a));
        shafts.setMatrixAt(n, m4.compose(where.set(X(x), 0, X(z)), turn, size.set(body, 1, wide)));
        tips.setMatrixAt(n++, m4.compose(where.set(X(x) + a / e * body, 0, X(z) + b / e * body), turn, size.set(k, 1, wide)));
      }
      shafts.count = tips.count = n; shafts.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
    }

    // ====================================== laying the lines ======================================
    const STEP = { wide: 1, mid: 0.5, close: 0.25 }, FLAT = { wide: 80, mid: 40, close: 20 }, PSI = { wide: 300, mid: 150, close: 75 }, TURNS = 6;
    const keep = { flat: 0, space: 0 };   // how many lines were laid (for the checks)
    function lay() {
      const v = vals(); keep.flat = keep.space = 0;
      lines.draw([]); linesA.draw([]); linesB.draw([]); linesC.draw([]); drawSpace([]);
      if (v.lines && isWires(v)) {
        // (with the Earth's field, 30 μT everywhere, the lines are drawn 8 times as far apart: else they would cover the board)
        const [a, b] = wires(), step = STEP[v.dense] * (earthOn() ? 8 : 1), of = (ws, lin = null) => wireLines(ws, step, lin ? 45 : 60, 0.8, lin).map((l) => l.pts);
        const sets = v.show === 'a' ? [[lines, of([a])]] : v.show === 'b' ? [[lines, of([b])]] : v.show === 'both' ? [[linesA, of([a])], [linesB, of([b])]] : [[lines, of([a, b], earthOn() ? EARTH_LIN : null)]];
        if (v.form === 'space' && v.show !== 'both') { const all = sets.flatMap(([, paths]) => paths); drawSpace([0, -14, -7, 7, 14].flatMap((y) => all.map((pts) => ({ pts: pts.map(([x, z]) => [x, y, z]), dim: y ? 0.4 : 1 })))); keep.space = all.length; }
        else for (const [set, paths] of sets) { set.draw(paths); keep.flat += paths.length; }
      }
      if (v.lines && isRings(v) && v.amps > 0) {
        const rs = rings(), x0 = 0;
        if (v.form === 'space') {
          const found = ringLines(rs, x0, ringSeeds(rs, x0, A_R - 0.4, PSI[v.dense], 'psi')), paths = [];
          found.forEach(({ pts }, j) => { for (let t = 0; t < TURNS; t++) { const phi = (t + (j % 2 ? 0.5 : 0)) * TAU / TURNS + TAU / TURNS / 4; paths.push({ pts: pts.map(([x, r]) => [x, r * Math.sin(phi), r * Math.cos(phi)]) }); } });
          drawSpace(paths, 0.6); keep.space = paths.length;
        } else {
          const found = ringLines(rs, x0, ringSeeds(rs, x0, A_R - 0.4, FLAT[v.dense], 'flat')).map(({ pts }) => pts);
          lines.draw([...found, ...found.map((pts) => pts.map(([x, r]) => [x, -r]))], 0.5); keep.flat = found.length * 2;
          if (v.compare && count() === 1) linesC.draw(wireLines(twins().map((w) => ({ x: w.z, z: 0, I: w.I })), FLAT[v.dense] / 20).map(({ pts }) => pts.map(([u, w]) => [-w, u])), 0.5);
        }
      }
      if (v.arrows) drawDarts();
    }
    // how far a place on the board is from where a wire goes through it
    function nearWire(x, z) {
      if (isWires(vals())) return Math.min(Math.hypot(x - AX, z), Math.hypot(x - bx(), z));
      const n = count(), first = ringsOf(n, 1)[0].x, last = -first, past = Math.max(0, first - x, x - last);
      return Math.hypot(past, Math.abs(Math.abs(z) - A_R));
    }

    // ====================================== drawing ======================================
    const aim = new T.Vector3();
    function setArrow(arrow, on, [a, b], unit, x, z) {   // unit: cm of arrow for 1 μT; none longer than 6 cm
      const e = Math.hypot(a, b), long = e * unit / 10; arrow.visible = on && e > 1e-3 && long <= 0.6;
      if (arrow.visible) { arrow.position.set(X(x), H + 0.04, X(z)); arrow.setLength(long); arrow.aim(aim.set(a / e, 0, b / e)); }
      return e <= 1e-3 || long <= 0.6;
    }
    function drawSides([a, b], unit, x, z) {   // a, b: the two fields; unit: cm of arrow for 1 μT
      let n = 0; const k = unit / 10;
      for (const [p, d] of [[a, b], [b, a]]) {
        const long = Math.hypot(d[0], d[1]) * k, pieces = Math.min(60, Math.max(1, Math.floor(long / 0.05 + 0.5))); turn.setFromAxisAngle(UP, Math.atan2(-d[1], d[0]));
        for (let i = 0; i < pieces; i++) { const t = (i + 0.5) / pieces; dashes.setMatrixAt(n++, m4.compose(where.set(X(x) + (p[0] + d[0] * t) * k, H + 0.04, X(z) + (p[1] + d[1] * t) * k), turn, size.set(long / pieces * 0.6, 1, 1))); }
      }
      dashes.count = n; dashes.instanceMatrix.needsUpdate = true;
    }
    // where the field is 0, in words: from A along the line through the wires
    const zeros = () => (earthOn() ? zerosWithEarth(wires()) : [zeroOf(wires())].filter((x) => x !== null).map((x) => [x, 0]));
    function zeroWords() {
      const all = zeros(); if (!all.length) return '이 배치에는 자기장이 0인 곳이 없습니다';
      return `자기장이 0인 곳: ${all.map(([x, z]) => { const d = x - AX; return `A에서 ${d < 0 ? 'B 반대쪽' : 'B 쪽'}으로 ${fix(Math.abs(d), 1)} cm${Math.abs(z) >= 0.05 ? `, ${z > 0 ? '앞쪽' : '뒤쪽'}으로 ${fix(Math.abs(z), 1)} cm` : ''}${onBoard([x, z]) ? '' : ' (판 밖)'}`; }).join('<br>')}`;
    }
    const ptAt = (k) => Math.hypot(...fieldAt(...PTS[k]));
    // 심화: the laws, with the numbers put in
    function laws(cuts) {
      const v = vals(), [sx, sz] = here().sensor, out = [], sub = (t) => `<sub>${t}</sub>`;
      if (isWires(v)) {
        const ws = wires(), names = [];
        ws.forEach((w, i) => { if (!w.I) return; const n = i ? 'B' : 'A', r = Math.hypot(sx - w.x, sz - w.z); names.push(`${it('B')}${sub(n)}`);
          out.push(`${it('B')}${sub(n)} = ${MU0}${it('I')} / 2π${it('r')} = 2×10<sup>−7</sup> × ${fix(Math.abs(w.I), 1)} ÷ (${fix(r, 2)}×10<sup>−2</sup>) T = ${strength(20 * Math.abs(w.I) / r)}`); });
        if (earthOn()) { names.push(`${it('B')}${sub('지구')}`); out.push(`${it('B')}${sub('지구')} = ${EARTH} ${MU}T (북쪽)`); }
        if (names.length > 1) out.push(`${it('B')} = ${names.join(' + ')} (벡터의 합)`);
        return out;
      }
      if (!v.amps) return out;
      if (count() === 1) out.push(`원의 중심: ${it('B')} = ${MU0}${it('I')} / 2${it('R')} = 4π×10<sup>−7</sup> × ${fix(v.amps, 1)} ÷ (2 × ${fix(A_R / 100, 3)}) T = ${strength(20 * Math.PI * v.amps / A_R)}`);
      else out.push(`아주 긴 솔레노이드라면 ${it('B')} = ${MU0}${it('nI')} = 4π×10<sup>−7</sup> × ${fix(100 / PITCH, 0)} × ${fix(v.amps, 1)} T = ${strength(40 * Math.PI * v.amps / PITCH)} (${it('n')}: 1 m에 ${fix(100 / PITCH, 0)}개)`);
      if (cuts) {
        out.push(`조각 ${cuts.n}개의 자기장의 합 ${fine(Math.hypot(...cuts.sum))}, 정확한 값 ${fine(Math.hypot(...cuts.exact))}`);
        if (cuts.one) { const { d, dl, theta, b } = cuts.one;
          out.push(`<span style="color: ${GOLD}">고른 조각: Δ${it('l')} = ${fix(dl, 3)} cm, ${it('r')} = ${fix(d, 3)} cm, ${it('θ')} = ${fix(theta * 180 / Math.PI, 3)}°</span>`);
          out.push(`<span style="color: ${GOLD}">Δ${it('B')} = (${MU0} / 4π) ${it('I')}Δ${it('l')} sin ${it('θ')} / ${it('r')}<sup>2</sup> = ${fine(Math.hypot(...b))}</span>`); }
        else out.push(`<span style="color: ${GOLD}">고리의 조각 하나를 누르면 그 조각의 Δ${it('l')}, ${it('r')}, ${it('θ')}를 봅니다</span>`);
      }
      return out;
    }
    const openCard = () => { const e = view.renderer.domElement.parentElement.querySelector('.panel-host .panel'), b = e && e.getBoundingClientRect(); return b && b.height > 1 ? b : null; };
    // whether the list, where it was just put (its top in the middle: onScreen), meets the open panel or the frame's buttons and bars
    function listMeets(rect) {
      const el = L.list.l.el, p = L.list.at.clone().project(view.camera), cx = rect.left + (p.x + 1) / 2 * rect.width, top = rect.top + (1 - p.y) / 2 * rect.height;
      const me = { l: cx - el.offsetWidth / 2, t: top, r: cx + el.offsetWidth / 2, b: top + el.offsetHeight };
      return ['.panel-host .panel', '.fan-toggle', '.key', '.title-pill', '.play-pill', '.modes', '.premise', '.viewbar'].some((sel) => [...view.renderer.domElement.parentElement.querySelectorAll(sel)].some((e) => {
        const b = e.getBoundingClientRect(); return b.width > 1 && me.l < b.right && b.left < me.r && me.t < b.bottom && b.top < me.b;
      }));
    }
    const answerOf = () => { const z0 = zeroOf(wires()); return z0 === null ? 'none' : z0 < AX ? 'outA' : z0 > bx() ? 'outB' : 'between'; };
    function draw() {
      const v = vals(), wiresOn = isWires(v), [cx, cz] = here().comp, [sx, sz] = here().sensor;
      if (stale) { stale = false; lay(); }
      wireG.visible = wiresOn; ringG.visible = !wiresOn;
      if (wiresOn) {
        const [lo, hi] = gapRange(); poleB.position.x = X(bx()); slot.scale.x = X(hi - lo) + 0.09; slot.position.x = X(AX + (lo + hi) / 2); layLeadsW();
        faceA.userData.write('전원 A', `${fix(v.aAmps, 1)} A`); faceB.userData.write('전원 B', `${fix(v.bAmps, 1)} A`);
      } else {
        layRings(); faceR.userData.write('전원', `${fix(v.amps, 1)} A`);
        pieceG.visible = !ctx.advanced && v.pieces && count() === 1 && v.amps > 0; if (pieceG.visible) layPieces();
        ptsMarks.forEach((one) => { one.visible = v.pts; });
      }
      // the currents' arrows
      for (const one of [...flows, ...flowsR]) one.visible = false;
      if (v.flow) {
        if (wiresOn) wires().forEach((w, i) => { if (!w.I) return; const one = flows[i]; one.visible = true; one.position.set(X(w.x) + 0.12, H + (w.I > 0 ? 0.9 : 1.5), 0); one.aim(aim.set(0, Math.sign(w.I), 0)); });
        else if (v.amps > 0) {
          const rs = ringsOf(count(), 1), ends = rs.length > 1 ? [rs[0], rs.at(-1)] : [rs[0]];
          ends.forEach((r, i) => { const one = flowsR[i]; one.visible = true; one.position.set(X(r.x), H + X(A_R) + 0.04, -0.12 * Math.sign(ringAmps())); one.aim(aim.set(0, 0, Math.sign(ringAmps()))); });
        }
      }
      // the compass and the sensor
      const fc = fieldAt(cx, cz), fs = fieldAt(sx, sz), es = Math.hypot(...fs);
      if (Math.hypot(...fc) > 1e-6) aims[v.scene] = Math.atan2(-fc[1], fc[0]);
      compG.position.set(X(cx), H, X(cz)); needle.rotation.y = aims[v.scene];
      sensorG.position.set(X(sx), H, X(sz));
      const unit = 1 / perCm(), parts = wiresOn && v.parts;
      const cuts = drawCuts();
      let fits = setArrow(total, !cuts, fs, unit, sx, sz) || Boolean(cuts);
      const owns = wiresOn ? wires().map((w) => wireField([w], sx, sz)) : [];
      partArrows.forEach((one, i) => { if (!setArrow(one, parts, owns[i] || [0, 0], unit, sx, sz) && parts) fits = false; });
      if (!setArrow(earthArrow, parts && earthOn(), EARTH_B, unit, sx, sz) && parts && earthOn()) fits = false;
      dashes.visible = parts && !earthOn() && fits && owns.every((f) => Math.hypot(...f) > 1e-3) && es > 1e-3; if (dashes.visible) drawSides(owns, unit, sx, sz);
      const zs = wiresOn && zeroShown ? zeros() : [];
      zeroMarks.forEach((one, i) => { const p = zs[i]; one.visible = Boolean(p) && onBoard(p); if (one.visible) one.position.set(X(p[0]), H + 0.02, X(p[1])); });
      north.visible = earthOn();
      axisG.visible = graphOpen(); if (axisG.visible) layAxis();
      shafts.visible = tips.visible = v.arrows;
      // the compass' tracks, and the one being drawn
      tracks.draw([...traces.map((t) => t.pts), ...(walk.path ? [part(walk.path, walk.s)] : [])], wiresOn ? 1 : 0.5);
      const showSpace = v.lines && v.form === 'space' && !(isWires(v) && v.show === 'both');   // (A and B apart: on the board only)
      spaceG.visible = showSpace; for (const one of [lines, linesA, linesB, linesC]) one.group.visible = v.lines && !showSpace;
      bands.material.uniforms.uMid.value = view.camera.position.distanceTo(where.set(0, H, 0));

      // ---------- names and values ----------
      for (const one of Object.values(L)) if (one !== L.tip) one.l.show(false);
      if (wiresOn) wires().forEach((w, i) => name(L[i ? 'b' : 'a'], true, new T.Vector3(X(w.x), TOP + 0.15, BACK / 2), `${i ? 'B' : 'A'} ${fix(Math.abs(w.I), 1)} A${w.I ? (w.I > 0 ? ' 위로' : ' 아래로') : ''}`));
      else name(L.coil, true, new T.Vector3(X(ringsOf(count(), 1).at(-1).x), H + X(A_R) + 0.2, 0), `${count() === 1 ? '원형 도선' : `솔레노이드 (고리 ${count()}개)`} ${fix(v.amps, 1)} A`);
      name(L.comp, true, new T.Vector3(X(cx), H + 0.12, X(cz)), `나침반${walk.path ? (flow.isPlaying() ? ' · 자침 방향으로 옮기는 중' : ' (재생: 이어서 옮기기)') : flow.hint('끌어 옮기기, 재생: 자취 남기기')}`);
      name(L.sensor, true, new T.Vector3(X(sx), H + 0.1, X(sz)), `센서 ${strength(es)}`);
      if (!wiresOn && v.pts) for (const k of ['P', 'Q', 'R']) name(L[k], true, new T.Vector3(X(PTS[k][0]), H + 0.02, X(PTS[k][1])), ptsShown ? `${k} ${strength(ptAt(k))}` : k);
      if (earthOn()) name(L.north, true, new T.Vector3(X(NORTH[0]), H, X(NORTH[1] - 7.5)), '북쪽');
      if (axisG.visible && wiresOn) {
        name(L.axis, true, new T.Vector3(X(AX + AXES.wires.high), H, 0), '그래프의 가로축 (A → B 쪽이 +)');
        name(L.plus, true, new T.Vector3(X(AX + AXES.wires.low), H, 0.4), '앞쪽 자기장이 +');
      }
      if (axisG.visible && !wiresOn) name(L.axis, true, new T.Vector3(X(Math.min(AXES.rings.high, ringsOf(count(), 1).at(-1).x + 9)), H, 0), '그래프의 가로축 (화살표 쪽이 +)');
      ctx.key(cuts ? [{ color: INK.total, name: '조각들의 자기장의 합', edge: '#f3eedf' }, { color: '#2f7d5c', name: '조각 하나의 자기장 (이어 붙임)', edge: '#f3eedf' }]
        : [{ color: INK.total, name: '센서 자리의 자기장', edge: '#f3eedf' }, ...(parts ? [{ color: INK.a, name: 'A가 만드는 자기장', edge: '#f3eedf' }, { color: INK.b, name: 'B가 만드는 자기장', edge: '#f3eedf' }, ...(earthOn() ? [{ color: '#55657f', name: '지구 자기장', edge: '#f3eedf' }] : [])] : [])]);
      const out = [];
      if (v.numbers) {
        out.push(`센서 자리의 자기장 ${it('B')} ${strength(es)}`);
        if (parts && !ctx.advanced) wires().forEach((w, i) => out.push(`${i ? 'B' : 'A'}가 만드는 자기장 ${strength(Math.hypot(...wireField([w], sx, sz)))} (${it('r')} = ${fix(Math.hypot(sx - w.x, sz - w.z), 1)} cm)`));
        if (ctx.advanced) out.push(...laws(cuts));
        if (!wiresOn && v.compare && count() === 1) out.push(`<span style="color: #c3c8d6">같은 자리의 두 직선 도선이라면 ${strength(Math.hypot(...wireField(twins(), sx, sz)))}</span>`);
        if (!wiresOn && v.pieces && count() === 1 && !ctx.advanced && v.amps > 0) out.push(`<span style="color: ${GOLD}">초록 고리: 조각마다 그 둘레에 만드는 자기장의 방향</span>`);
        if (!wiresOn && v.pts && ptsShown) out.push(`<span style="color: ${GOLD}">P ${strength(ptAt('P'))}, Q ${strength(ptAt('Q'))}, R ${strength(ptAt('R'))}</span>`);
        if (wiresOn && zeroShown) out.push(`<span style="color: ${GOLD}">${zeroWords()}</span>`);
      }
      // (what the drawing is: also when the values are off)
      if (wiresOn && v.lines && v.show === 'both') out.push(`<span style="color: ${GOLD}">A의 선과 B의 선을 따로 그려 겹친 것입니다${v.form === 'space' ? ' (판 위에만 그림)' : ''}.<br>실제 자기력선은 "합" 하나뿐이며 교차하지 않습니다</span>`);
      if (wiresOn && v.lines && (v.show === 'a' || v.show === 'b')) out.push(`<span style="color: ${GOLD}">${v.show === 'a' ? 'A' : 'B'}가 만드는 자기장만 그렸습니다</span>`);
      if (v.arrows && tooLong) out.push('도선 가까이에는 화살표가 너무 길어 그리지 않은 곳이 있습니다');
      if (!fits) out.push('센서의 화살표가 너무 길어 그리지 않았습니다.<br>"화살표의 길이"를 바꿔 보세요');
      if (cuts && bsTooLong) out.push('조각의 화살표가 너무 길어 그리지 않았습니다.<br>"조각 화살표의 길이"를 바꿔 보세요');
      if (out.length) {
        const lift = new T.Vector3(0, H, 0), r = flow.panelBox(), el = L.list.l.el, rect = view.renderer.domElement.getBoundingClientRect();
        const place = () => {
          if (r && tall()) S.onScreen(L.list, (rect.width - el.offsetWidth) / 2, r.top - rect.top - 8 - el.offsetHeight, lift);
          else if (tall()) overPremise(L.list, 8, lift); else pin(L.list, 16, 10, lift);
        };
        L.list.l.show(true); L.list.l.write(out.join('<br>')); place();
        // (while a panel is open, a long list that would meet it, the menu button or the bars keeps its first line only: the panel is what is looked at)
        if (out.length > 1 && openCard() && listMeets(rect)) { L.list.l.write(out[0]); place(); }
      }
      flow.underPanel();
    }
    // the first s cm of a track
    function part(pts, s) {
      const out = [pts[0]]; let gone = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (gone + d > s) { const t = (s - gone) / d; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]); return out; } gone += d; out.push(pts[i]); }
      return out;
    }

    // ====================================== the compass walks ======================================
    // On 재생 the compass is stepped, again and again, on the way its N pole points: its track is a line of the field. It stops
    // where it set out (the line is closed), at the edge of the board or by a wire.
    function startWalk() {
      const [x0, z0] = here().comp, v = vals();
      const [a, b] = fieldAt(x0, z0); if (Math.hypot(a, b) < 1e-6) { flow.say('자기장이 0이어서 자침이 방향을 가리키지 않습니다', new T.Vector3(X(x0), H + 0.6, X(z0)), 2.4); ctx.setPlaying(false); return; }
      const stop = (x, z) => !onBoard([x, z]) || nearWire(x, z) < CASE + 0.3;   // (it may be put down 2.4 cm away: a little less, so that one put right there still goes round)
      let pts;
      if (isWires(v)) { const ws = wires().filter((w) => w.I), lin = earthOn() ? EARTH_LIN : null, stepAt = (x, z) => Math.min(0.6, Math.max(0.05, 0.08 * nearWire(x, z))); pts = contour((x, z, o) => wireGrad(ws, x, z, o, lin), x0, z0, stepAt, { forward: true, stop, most: 6000 }).pts; }
      else {
        const rs = rings(), side = Math.sign(z0 || 1), step = ringStep(rs);
        if (Math.abs(z0) < 0.05) {   // (on the axis Ψ is 0 and has no slope to follow: the line there is the axis itself)
          const way = Math.sign(a); pts = []; for (let x = x0; Math.abs(x) <= WIDE / 2 + 0.5; x += way * 0.5) pts.push([x, 0]);
        } else pts = contour((x, y, o) => ringGrad(rs, x, y, o), x0, Math.abs(z0), (x, y) => Math.min(0.6, step(x, y)), { forward: true, stop: (x, y) => stop(x, side * y), most: 6000 }).pts.map(([x, y]) => [x, side * y]);
      }
      const last = pts.at(-1); if (!onBoard(last)) pts[pts.length - 1] = cutter(onBoard)(pts.at(-2), last);
      walk.path = pts; walk.s = 0; walk.long = pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      ctx.seek(0);
    }
    function endWalk(keepIt) {
      if (!walk.path) return;
      if (keepIt) { traces.push({ pts: part(walk.path, walk.s) }); if (traces.length > 12) traces.shift(); }
      walk.path = null; moved = true;
    }
    ctx.on('tick', (t) => {
      if (!walk.path) return;
      walk.s = Math.min(walk.long, SPEED * t); const end = part(walk.path, walk.s).at(-1); here().comp[0] = end[0]; here().comp[1] = end[1]; moved = true;
      if (walk.s >= walk.long) { endWalk(true); ctx.setPlaying(false); }
    });

    // ====================================== framing ======================================
    function frame() {   // (the rings stand 8 cm high on a board 60 cm wide: looked at from nearer, the nearer the fewer they are)
      const near = isRings(vals()), long = near ? X((count() - 1) * PITCH) : 0, wide = near ? 1.6 + long : 6.2;
      if (tall()) view.look({ target: [0, H, 0], r: near ? 3.6 + 1.8 * long : 14.5, theta: near ? 0.75 : 0.25, phi: 0.7 });
      else view.look({ target: [0, H - (near ? 0 : 0.2), 0], r: Math.max(near ? 3.2 + 1.2 * long : 12.5, wide / S.across()), theta: near ? 0.75 : 0.25, phi: near ? 1.0 : 0.9 });
    }

    // ====================================== the frame's events ======================================
    function wipe() { endWalk(false); traces.length = 0; ctx.setPlaying(false); ctx.seek(0); moved = true; }
    function toStart() { wipe(); for (const k of ['wires', 'rings']) { spot[k].comp = [...HOME[k].comp]; spot[k].sensor = [...HOME[k].sensor]; } settle(); }
    const flow = createFlow({ ctx, T, stage: S, view, names: L, tip: L.tip, again: () => { moved = true; }, on: {
      scene() { wipe(); hideZero(); hidePts(); chosen = -1; settle(); frame(); stale = true; },
      change(id) {
        if (!['numbers', 'slow', 'flow', 'parts', 'measure', 'measureR', 'arrows', 'lines', 'show', 'form', 'dense', 'zeroQ', 'compare', 'pieces', 'pts', 'ptsQ', 'cuts', 'cutScale'].includes(id)) wipe();
        if (['cuts', 'pieces', 'rings'].includes(id)) chosen = -1;
        if (id === 'gap' || id === 'rings') settle();
        if (id === 'rings') frame();
        if (['aAmps', 'aDir', 'bAmps', 'bDir', 'gap', 'earth'].includes(id)) hideZero();
        if (id === 'rings' || id === 'amps' || id === 'pts') hidePts();
        if (id === 'rings' && vals().pts && vals().rings !== 20) flow.set('pts', false);
        if (id === 'pts' && vals().pts && vals().rings !== 20) {   // (the three places are for 20 rings)
          if (ctx.locked.has('rings')) { flow.set('pts', false); flow.say('잠금을 풀고 놓아 주세요', new T.Vector3(0, H + 0.8, 0), 2); }
          else { flow.set('rings', 20); wipe(); settle(); frame(); }
        }
        stale = true;
      },
      mode() {   // back in 기본: the currents and the gap within its ranges; either way the tracks and the prediction go (the Earth's field may come back with 심화)
        if (!ctx.advanced) {
          const v = vals();
          for (const id of ['aAmps', 'bAmps']) if (v[id] > 4) flow.set(id, 4);
          const g = Math.max(6, Math.min(16, Math.round(v.gap))); if (g !== v.gap) flow.set('gap', g);
          settle();
        }
        wipe(); hideZero(); chosen = -1; stale = true;
      },
      reset() { toStart(); hideZero(); hidePts(); chosen = -1; stale = true; },
    }, forget: ['pts'] });
    // (after the flow's own: when the walk stops at once (no field), the flow hears 'false' last and is not left thinking it plays)
    ctx.on('play', (on) => { if (on && !walk.path) startWalk(); });
    // ---------- the graph: the field on the line through the wires (its part toward the front: it has no other there) ----------
    const B0 = [0, 0];
    ctx.pictures.along = {
      key: () => { const v = vals(); return `${v.aAmps}${v.aDir}${v.bAmps}${v.bDir}${v.gap}${v.parts}${earthOn()}|${here().sensor.map((x) => x.toFixed(1))}`; },
      paint(gr, w, h, size) {
        const ws = wires(), ez = earthOn() ? EARTH_B[1] : 0, up = niceUp(Math.max(10 * Math.max(...ws.map((o) => Math.abs(o.I))), ez ? 1.4 * EARTH : 0)), s0 = -WIDE / 2 - AX, s1 = WIDE / 2 - AX;
        const on = axes(gr, w, h, size, { x0: s0, x1: s1, y0: -up, y1: up, xTicks: [-20, -10, 0, 10, 20, 30], yTicks: [-up, -up / 2, 0, up / 2, up], fy: (y) => minus(String(y)), fx: (x) => minus(String(x)), xName: 'A에서 B 쪽으로 잰 위치 (cm)', yName: '앞쪽 자기장 (μT)' });
        gr.textAlign = 'center';
        for (const [x, n] of [[AX, 'A'], [bx(), 'B']]) { line(gr, [[x - AX, -up], [x - AX, up]], on.px, on.py, 'rgba(243,238,223,0.35)', 1, [3, 4]); gr.fillStyle = '#f3eedf'; gr.fillText(n, on.px(x - AX), on.top - size * 0.75); }
        const curve = (of, color, width, dash) => {
          let run = []; const runs = [run];
          for (let i = 0; i <= 600; i++) { const x = -WIDE / 2 + WIDE * i / 600; if (ws.some((o) => Math.abs(x - o.x) < 0.05)) { if (run.length) runs.push(run = []); continue; } const y = of(x); if (Math.abs(y) <= up) run.push([x - AX, y]); else if (run.length) runs.push(run = []); }
          for (const one of runs) line(gr, one, on.px, on.py, color, width, dash);
        };
        if (vals().parts) ws.forEach((o, i) => { if (o.I) curve((x) => wireField([o], x, 0, B0)[1], i ? PLOT.b : PLOT.a, 1.4, [5, 4]); });
        if (vals().parts && ez) { line(gr, [[s0, ez], [s1, ez]], on.px, on.py, '#9fb0cc', 1.4, [5, 4]); gr.fillStyle = '#9fb0cc'; gr.textAlign = 'left'; gr.fillText('지구', on.px(s0) + size * 0.3, on.py(ez) - size * 0.4); gr.textAlign = 'center'; }
        curve((x) => wireField(ws, x, 0, B0)[1] + ez, PLOT.total, 2.4);
        gr.textAlign = 'right'; gr.fillStyle = PLOT.total; gr.fillText(vals().parts ? '합' : '', on.right, on.top + size * 0.2);
        if (vals().parts) { gr.fillStyle = PLOT.a; gr.fillText('A', on.right - size * 2.4, on.top + size * 0.2); gr.fillStyle = PLOT.b; gr.fillText('B', on.right - size * 1.4, on.top + size * 0.2); }
        const [sx, sz] = here().sensor; if (Math.abs(sz) > 0.6) return;
        const y = wireField(ws, sx, 0, B0)[1] + ez; if (Math.abs(y) <= up) dot(gr, on.px(sx - AX), on.py(y), size * 0.32, GOLD);
      },
    };
    ctx.pictures.axisR = {
      key: () => { const v = vals(); return `${v.rings}${v.amps}${v.reversed}${ctx.advanced}|${here().sensor.map((x) => x.toFixed(1))}`; },
      paint(gr, w, h, size) {
        const rs = rings(), sign = Math.sign(ringAmps()), most = Math.abs(ringField(rs, 0, 0, B0)[0]), long = ctx.advanced && count() > 1 ? 40 * Math.PI * vals().amps / PITCH : 0, up = niceUp(Math.max(most, long) * 1.05 || 1);
        const y0 = sign < 0 ? -up : 0, y1 = sign < 0 ? 0 : up, parts = fifths(up), ys = Array.from({ length: parts + 1 }, (_, k) => (sign < 0 ? -1 : 1) * up * k / parts).sort((a, b) => a - b);
        const on = axes(gr, w, h, size, { x0: -WIDE / 2, x1: WIDE / 2, y0, y1, xTicks: [-30, -20, -10, 0, 10, 20, 30], yTicks: ys, fy: (y) => minus(String(Number(y.toPrecision(6)))), fx: (x) => minus(String(x)), xName: '가운데에서 축을 따라 (cm)', yName: '축 방향 자기장 (μT)' });
        const first = rs[0].x, last = rs.at(-1).x;   // where the rings stand: a pale band
        gr.fillStyle = 'rgba(227,169,59,0.16)'; gr.fillRect(on.px(first - 0.3), on.top, Math.max(2, on.px(last + 0.3) - on.px(first - 0.3)), on.bottom - on.top);
        gr.fillStyle = '#e3a93b'; gr.textAlign = 'center'; gr.fillText(count() === 1 ? '고리' : `고리 ${count()}개`, on.px((first + last) / 2), sign < 0 ? on.top + size * 0.9 : on.bottom - size * 0.4);   // (at the end the curve does not reach)
        const pts = []; for (let i = 0; i <= 600; i++) { const x = -WIDE / 2 + WIDE * i / 600; pts.push([x, ringField(rs, x, 0, B0)[0]]); }
        if (long) { const y = sign * long; line(gr, [[-WIDE / 2, y], [WIDE / 2, y]], on.px, on.py, '#9fb0cc', 1.4, [5, 4]); gr.fillStyle = '#9fb0cc'; gr.textAlign = 'right'; gr.fillText('μ₀nI', on.right - size * 0.2, on.py(y) + (sign < 0 ? 1.1 : -0.4) * size); }
        if (most > 0) line(gr, pts, on.px, on.py, PLOT.total, 2.4);
        const [sx, sz] = here().sensor; if (Math.abs(sz) > 0.6 || !most) return;
        dot(gr, on.px(sx), on.py(ringField(rs, sx, 0, B0)[0]), size * 0.32, GOLD);
      },
    };
    function example(same) {
      const set = { aAmps: 2, aDir: 'up', bAmps: 4, bDir: same ? 'up' : 'down', gap: 12 };
      if (Object.keys(set).some((id) => ctx.locked.has(id))) { flow.say('잠금을 풀고 놓아 주세요', new T.Vector3(0, H + 1, 0), 2); return; }
      wipe(); for (const [id, value] of Object.entries(set)) flow.set(id, value);
      flow.set('show', 'sum'); hideZero(); settle(); stale = true;
    }
    function hideZero() { zeroShown = false; zeroAnswer = ''; if (vals().zeroQ) flow.set('zeroQ', ''); moved = true; }
    function showZero() {
      zeroShown = true; zeroAnswer = earthOn() ? '' : answerOf(); const p = zeros().find(onBoard);
      const right = vals().zeroQ ? (vals().zeroQ === zeroAnswer ? '예측이 맞았습니다' : '예측과 다릅니다') : '';
      flow.say(right || (earthOn() ? (p ? '금색 고리: 자기장이 0인 곳' : '판 위에는 없습니다') : zeroWords()), new T.Vector3(p ? X(p[0]) : 0, H + 0.5, p ? X(p[1]) : 0), 2.4);
      if (vals().zeroQ) ctx.set('zeroQ', vals().zeroQ);   // (the panel drawn again: the answer marked)
      moved = true;
    }
    function record() {
      const [sx, sz] = here().sensor, ws = wires(), owns = ws.map((o) => Math.hypot(...wireField([o], sx, sz))), amps = (o) => (o.I ? `${fix(Math.abs(o.I), 1)} (${o.I > 0 ? '위' : '아래'})` : '0.0');
      const row = [amps(ws[0]), amps(ws[1]), ...ws.map((o) => fix(Math.hypot(sx - o.x, sz - o.z), 1)), ...owns.map((b) => fix(b, 1)), earthOn() ? `${EARTH} (북쪽)` : '0', fix(Math.hypot(...fieldAt(sx, sz)), 1)], last = ctx.tables.log1.rows.at(-1);
      ctx.tables.log1.add(row, !!last && last.join() === row.join());
    }
    function record2() {
      const [sx, sz] = here().sensor, v = vals(), row = [String(count()), `${fix(v.amps, 1)}${v.reversed && v.amps ? ' (반대)' : ''}`, fix(sx, 1), fix(Math.abs(sz), 1), fix(Math.hypot(...fieldAt(sx, sz)), 1)], last = ctx.tables.log2.rows.at(-1);
      ctx.tables.log2.add(row, !!last && last.join() === row.join());
    }
    function hidePts() { ptsShown = false; ptsAnswer = ''; if (vals().ptsQ) flow.set('ptsQ', ''); moved = true; }
    function showPts() {
      if (!vals().amps) { flow.say('전류가 흐르지 않아 세 점 모두 자기장이 0입니다', new T.Vector3(0, H + 0.5, 0), 2.4); return; }
      ptsShown = true; ptsAnswer = ['P', 'Q', 'R'].sort((a, b) => ptAt(b) - ptAt(a))[0];
      const right = vals().ptsQ ? (vals().ptsQ === ptsAnswer ? '예측이 맞았습니다' : '예측과 다릅니다') : '';
      if (right) flow.say(right, new T.Vector3(X(PTS[ptsAnswer][0]), H + 0.4, X(PTS[ptsAnswer][1])), 2.4);
      if (vals().ptsQ) ctx.set('ptsQ', vals().ptsQ);   // (the panel drawn again: the answer marked)
      moved = true;
    }
    ctx.on('action', (id) => {
      if (id === 'wipe') wipe();
      if (id === 'rec2') record2();
      if (id === 'ptsShow') showPts();
      if (id === 'exSame' || id === 'exOpp') example(id === 'exSame');
      if (id === 'zeroShow') showZero();
      if (id === 'rec1') record();
    });

    // ====================================== where things may stand ======================================
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const room = (what, x, z) => {
      const r = what === 'comp' ? CASE : PIN, other = what === 'comp' ? here().sensor : here().comp, ro = what === 'comp' ? PIN : CASE;
      return Math.abs(x) <= WIDE / 2 - r && Math.abs(z) <= DEEP / 2 - r && nearWire(x, z) >= r + 0.4 && Math.hypot(x - other[0], z - other[1]) >= r + ro + 0.2;
    };
    function nearest(what, x, z) {   // the nearest place, 0.1 cm at a time, where it may stand
      const was = here()[what], cx = Math.round(clamp(x, -WIDE / 2, WIDE / 2) * 10) / 10, cz = Math.round(clamp(z, -DEEP / 2, DEEP / 2) * 10) / 10; if (room(what, cx, cz)) return [cx, cz];
      let best = was, least = Infinity;
      for (let a = -40; a <= 40; a++) for (let b = -40; b <= 40; b++) { const px = cx + a * 0.2, pz = cz + b * 0.2, d = Math.hypot(px - x, pz - z); if (d < least && room(what, px, pz)) { least = d; best = [Math.round(px * 10) / 10, Math.round(pz * 10) / 10]; } }
      return best;
    }
    function settle() {   // after the wires were moved: the compass and the sensor kept clear of them
      for (const k of ['comp', 'sensor']) if (!room(k, ...here()[k])) here()[k] = nearest(k, ...here()[k]);
      moved = true;
    }

    // ====================================== handling ======================================
    const level = new T.Plane(new T.Vector3(0, 1, 0), -H), hit = new T.Vector3(), seg = [new T.Vector3(), new T.Vector3()];
    const spotOf = (r) => (r.intersectPlane(level, hit) ? [hit.x * 10, hit.z * 10] : null);
    let grab = null;
    view.setTool({
      pick(r) {
        const v = vals(), list = [{ id: 'comp', d: r.distanceToPoint(compG.position) - 0.06 }, { id: 'sensor', d: r.distanceToPoint(sensorG.position) }];
        if (isWires(v)) for (const [id, x] of [['wireA', AX], ['wireB', bx()]]) { seg[0].set(X(x), 0.1, 0); seg[1].set(X(x), TOP, 0); list.push({ id, d: Math.sqrt(Math.max(0, r.distanceSqToSegment(seg[0], seg[1]))) }); }
        else if (bsOn()) { const n = cutCount(); for (let k = 0; k < n; k++) { const { mid } = cutOf(k, n); list.push({ id: 'piece', k, d: r.distanceToPoint(where.set(X(mid[0]), H + X(mid[1]), X(mid[2]))) }); } }   // (심화: a piece to look at)
        else ringsOf(count(), 1).forEach((ring) => { for (let k = 0; k < 16; k++) { const a = k * TAU / 16; list.push({ id: 'coil', d: r.distanceToPoint(where.set(X(ring.x), H + X(A_R) * Math.sin(a), X(A_R) * Math.cos(a))) }); } });
        const best = list.sort((a, b) => a.d - b.d)[0];
        return best.d < (best.id === 'comp' || best.id === 'sensor' ? 0.3 : 0.18) ? { id: best.id, k: best.k } : null;
      },
      cursor: (grip) => (grip ? 'grab' : ''),
      start(grip, r) {
        const p = spotOf(r); if (!p) return false;
        if (grip.id === 'comp' && walk.path) { endWalk(true); ctx.setPlaying(false); }
        const at = grip.id === 'comp' || grip.id === 'sensor' ? here()[grip.id] : [grip.id === 'wireB' ? bx() : 0, 0];
        grab = { id: grip.id, k: grip.k, from: p, off: [p[0] - at[0], p[1] - at[1]], moved: false }; return true;
      },
      move(r) {
        const p = spotOf(r); if (!p || (!grab.moved && Math.hypot(p[0] - grab.from[0], p[1] - grab.from[1]) < 0.8)) return;
        grab.moved = true; moved = true;
        const x = p[0] - grab.off[0], z = p[1] - grab.off[1];
        if (grab.id === 'comp' || grab.id === 'sensor') { here()[grab.id] = nearest(grab.id, x, z); return; }
        if (grab.id === 'wireB') {
          if (ctx.locked.has('gap')) { flow.say('잠금', new T.Vector3(X(bx()), H + 0.6, 0)); return; }
          const [lo, hi] = gapRange(), to = clamp(Math.round((x - AX) / gapStep()) * gapStep(), lo, hi); if (to !== vals().gap) ctx.set('gap', to);
        }
      },
      end() {
        const held = grab; grab = null; moved = true;
        if (!held || held.moved) return;
        // pressed without being moved: the current in that wire turns round
        if (held.id === 'wireA' || held.id === 'wireB') { const id = held.id === 'wireA' ? 'aDir' : 'bDir'; if (ctx.locked.has(id)) flow.say('잠금', new T.Vector3(X(held.id === 'wireA' ? AX : bx()), H + 0.6, 0)); else ctx.set(id, vals()[id] === 'up' ? 'down' : 'up'); }
        if (held.id === 'piece') chosen = chosen === held.k ? -1 : held.k;
        if (held.id === 'coil') { if (ctx.locked.has('reversed')) flow.say('잠금', new T.Vector3(0, H + 0.6, 0)); else ctx.set('reversed', !vals().reversed); }
      },
    });

    let tallWas = tall(), framed = false, last = performance.now();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); frame(); moved = true; return true; });
    settle();
    let cardWas = '';
    return {
      state: () => ({ comp: [...here().comp], sensor: [...here().sensor], field: Math.hypot(...fieldAt(...here().sensor)), flat: keep.flat, space: keep.space, traces: traces.length, walk: walk.path && [walk.s, walk.long] }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!framed) { framed = true; frame(); }
        flow.tick(dt); if (cameraMoved()) moved = true;
        // (a panel opened, moved or shut on a wide screen too: the names are laid out again, clear of it — the frame asks this on narrow ones only)
        const card = view.renderer.domElement.parentElement.querySelector('.panel-host .panel'), box = card && card.getBoundingClientRect(), cardNow = box && box.height > 1 ? `${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.right)},${Math.round(box.bottom)}` : '';
        if (cardNow !== cardWas) { cardWas = cardNow; moved = true; }
        if (!moved) return false;
        moved = false; draw(); layOut(Object.values(L)); return true;
      },
    };
  },
};
