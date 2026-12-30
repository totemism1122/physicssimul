// M-07 Heat transfer (3D). Three scenes (2026-12-06; the user chose three scenes: conduction with the particles
// seen through magnifiers, convection, radiation — the insulation cups and the metal chair left out, thermal expansion in).
//
// Scene 1, conduction (figure II-3, page 59): a rod on two stands between a hot and a cold source (each kept at its own
// temperature), dragged along the bench until they touch the rod's ends. The rod's temperature is worked out along its
// length by the heat equation (40 pieces, the sides insulated, a touching end kept at its source's temperature), so the
// textbook's steady flow Q = kA(T₁ − T₂)t/L is what it settles to. Real time runs much faster on the screen (about τ/4 a
// second, τ = L²/(π²α)); the clock shows the real time. Two magnifiers dragged along the rod show the particles there,
// shaking about their places (amplitude ∝ √T in kelvin: they shake at 0 ℃ too) — they do not travel along the rod.
// Scene 1, the other arrangement, thermal expansion (figure II-6, page 61): a 1 m rod in a water jacket, one end on a
// stop, the other on a dial gauge; ΔL = αLΔT with table II-2.
// Scene 2, convection (page 59): a thin water tank, a heating plate under it or on its top. The flow in the tank's
// section is worked out (Boussinesq, free-slip walls, semi-Lagrangian carrying, a vorticity–stream function grid of
// 48 × 32): heated from below the water turns over; heated from above it does not. A model of the flow's shape: its
// pace and temperatures are not the real ones (the premise says so).
// Scene 3, radiation (page 60): in a bell jar, a heating disk and a black receiving disk (5 cm in radius) face each other
// side by side. The receiver takes in what reaches it from the heater (the view factor of two coaxial disks) and from
// the room-temperature surroundings, and gives out 2σT⁴A; with air, it also loses h·2A(T − T₀) to the air.

import { readAxes, readLine, readDot } from '../frame/stage.js';   // (what a picture graph draws, noted for a press to read)

const TAU = Math.PI * 2, SIGMA = 5.67e-8, ROOM = 20;
const GOLD = '#e3c26b';
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const comma = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// three significant figures (the heat flows span 10⁻⁵ W to 10³ W: below 0.001 as m × 10⁻ⁿ)
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (e) => (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[c]).join('');
function sig(x, n = 3) {
  if (!isFinite(x) || x === 0) return '0';
  const a = Math.abs(x);
  let e = Math.floor(Math.log10(a));
  if (a < 1e-3) {
    let m = x / 10 ** e; if (Math.abs(Number(m.toFixed(n - 1))) >= 10) { e += 1; m = x / 10 ** e; }
    return `${minus(m.toFixed(n - 1))} × 10${sup(e)}`;
  }
  const d = Math.max(0, n - 1 - e);
  if (a >= 1e4) return minus(comma(x));
  return minus(x.toFixed(Math.min(d, 6)));
}
// the 1, 2, 5 steps an arrow's scale is chosen from (W for 10 cm of arrow)
const STEPS = []; for (let e = -7; e <= 4; e++) for (const m of [1, 2, 5]) STEPS.push(m * 10 ** e);
// real time, as the clock writes it
function timeText(s) {
  if (s < 60) return `${s.toFixed(1)} s`;
  if (s < 3600) { const m = Math.floor(s / 60); return `${m}분 ${String(Math.floor(s - 60 * m)).padStart(2, '0')}초`; }
  const h = Math.floor(s / 3600); return `${h}시간 ${String(Math.floor((s - 3600 * h) / 60)).padStart(2, '0')}분`;
}

// One more point [real seconds, value] of a record for a picture graph: [the record, the gap] as they are now. The last point
// is always the value now; the one before it stays only once `gap` s have passed since the one kept before that (so the kept
// ones are `gap` s apart, less at most one step). With more than 600,
// every other one goes and the gap doubles (from 0: a point at every step) — so the points stay evenly spread over the whole
// run. (Halving alone, with a point at every step, left the early part of a long run hardly any: drawn as one straight stretch.)
function noteDown(list, gap, t, y) {
  const n = list.length;
  if (gap && n > 1 && t - list[n - 2][0] < gap) list[n - 1] = [t, y]; else list.push([t, y]);
  if (list.length <= 600) return [list, gap];
  const half = list.filter((_, k) => k % 2 === 0 || k === list.length - 1);
  return [half, gap ? gap * 2 : (half[half.length - 1][0] - half[0][0]) / (half.length - 1)];
}

// ---------- scene 1: conduction ----------
// table II-1 (k), with the density and the specific heat for the pace (not shown in the basic mode)
const RODS = {
  diamond: { name: '다이아몬드', k: 2000, rho: 3510, c: 509, color: 0xdfeaf2 },
  silver: { name: '은', k: 430, rho: 10490, c: 235, color: 0xc9ccd2 },
  copper: { name: '구리', k: 400, rho: 8960, c: 385, color: 0xc77a4a },
  iron: { name: '철', k: 80, rho: 7870, c: 449, color: 0x8a8f96 },
  glass: { name: '유리', k: 0.8, rho: 2500, c: 840, color: 0xcfe6ea },
  foam: { name: '스타이로폼', k: 0.035, rho: 30, c: 1300, color: 0xf4f4f0 },
};
const NODES = 41;                      // points along the rod
const ROD_Y = 0.8;                     // the rod's axis over the bench (the sources' middle)
const BOX = 1.6;                       // the sources: cubes 16 cm across
const SNAP = 0.3;                      // a source let go this near the rod's end touches it
const rodOf = (v) => RODS[v.rod] || RODS.copper;
const alphaOf = (m) => m.k / (m.rho * m.c);
const tauOf = (v) => (Number(v.len) || 0.5) ** 2 / (Math.PI ** 2 * alphaOf(rodOf(v)));
const paceOf = (v) => tauOf(v) / 4;    // real seconds for one second of the screen
// table II-2 (α, 10⁻⁶ /K)
const EXPAND = {
  pyrex: { name: '파이렉스 유리', a: 3.25, color: 0xcfe6ea }, concrete: { name: '콘크리트', a: 12, color: 0xa9a59c },
  iron: { name: '철', a: 12, color: 0x8a8f96 }, copper: { name: '구리', a: 16, color: 0xc77a4a },
  aluminium: { name: '알루미늄', a: 23, color: 0xd3d6da }, lead: { name: '납', a: 29, color: 0x7d8390 },
};
const EXP_L = 1;                       // m: the rod of figure II-6

// ---------- scene 2: convection ----------
const NX = 48, NY = 32, CELL = 0.1;    // the tank's section: 48 × 32 points, 1 cm apart (48 × 32 cm)
const TANK = { x0: -2.4, y0: 0.55, d: 0.6 };
const HEAT = [18, 30];                 // the heating plate covers these columns (12 cm, the middle)
const BUOY = 12, NU = 0.6, KAPPA = 0.35, SOURCE = 3, COOL = 0.05;   // (model units: cells, seconds)
const TRACERS = 160;
const T_OF = (q) => ROOM + 40 * q;     // the model's temperature 0 to 1 is 20 ℃ to 60 ℃ (the plate at its hottest)
const VEL_K = 0.03;                    // (advanced) the flow's arrows: m of arrow for a speed of 1 cell a second of the model
// the density of water (kg/m³) at 20, 30, …, 60 ℃
const RHO_W = [998.2, 995.7, 992.2, 988.0, 983.2];
const rhoWater = (t) => { const f = Math.min(4, Math.max(0, (t - ROOM) / 10)), i = Math.min(3, Math.floor(f)); return RHO_W[i] + (RHO_W[i + 1] - RHO_W[i]) * (f - i); };

// ---------- scene 3: radiation ----------
const DISK_R = 0.05, DISK_A = Math.PI * DISK_R * DISK_R;   // m, m²
const HEAT_CAP = 19;                   // J/K: a black aluminium disk 1 mm thick
const H_AIR = 8;                       // W/m²·K: what still air takes from it
const RAD_PACE = 20;                   // real seconds for one second of the screen
const RAD_Y = 0.95, RX = 0.9;          // the disks' middle over the bench; the receiver's x
// the share of what one disk gives out that reaches the other (two coaxial disks of radius r, d apart)
function viewFactor(d) { const R = DISK_R / d, X = 1 + (1 + R * R) / (R * R); return 0.5 * (X - Math.sqrt(X * X - 4)); }
// (advanced) a mirror face: it takes in 10 % of the radiation reaching it and gives out 10 % of what a black face at its
// temperature would (a surface that takes in well gives out well, Kirchhoff)
const MIRROR = 0.1;
const WIEN = 2898;                     // μm·K: the wavelength a black body gives out most at is WIEN / T
// what a black surface gives out a second for each μm of wavelength (W/m²·μm), at l μm and TK kelvin (Planck's law)
const planck = (l, TK) => 3.7418e-16 / ((l * 1e-6) ** 5 * Math.expm1(1.4388e-2 / (l * 1e-6 * TK))) * 1e-6;
const SUN_K = 5800, EARTH_K = 288;

// ---------- colours ----------
// temperature as a colour (blue cold to red hot), q from 0 to 1
const STOPS = [[0, [0.13, 0.18, 0.55]], [0.25, [0.18, 0.5, 0.85]], [0.5, [0.25, 0.75, 0.45]], [0.75, [0.95, 0.76, 0.2]], [1, [0.86, 0.25, 0.17]]];
function heatRGB(q) {
  q = Math.min(1, Math.max(0, q));
  for (let k = 1; k < STOPS.length; k++) if (q <= STOPS[k][0]) {
    const [a, ca] = STOPS[k - 1], [b, cb] = STOPS[k], f = (q - a) / (b - a);
    return ca.map((x, i) => x + (cb[i] - x) * f);
  }
  return STOPS[STOPS.length - 1][1];
}
// the colour and brightness of a glowing body (Planck's law with the CIE 1931 matching functions, as fitted by Wyman et al. 2013)
const lobe = (l, m, s1, s2) => { const t = (l - m) / (l < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
function glowOf(TK) {
  let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 10) {
    const m = l * 1e-9, B = 1 / (m ** 5 * (Math.exp(1.4388e-2 / (m * TK)) - 1));
    X += B * (1.056 * lobe(l, 599.8, 37.9, 31) + 0.362 * lobe(l, 442, 16, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2));
    Y += B * (0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1));
    Z += B * (1.217 * lobe(l, 437, 11.8, 36) + 0.681 * lobe(l, 459, 26, 13.8));
  }
  let r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, b = 0.0557 * X - 0.204 * Y + 1.057 * Z;
  const top = Math.max(r, g, b, 1e-30); r = Math.max(0, r / top); g = Math.max(0, g / top); b = Math.max(0, b / top);
  return { rgb: [r, g, b], Y };
}
const Y_FULL = glowOf(1800).Y;
// how bright a disk glows (by the logarithm of its light, as the eye takes it): faint from about 525 ℃ (Draper's point), full at 1,500 ℃
const glowLevel = (TK) => Math.min(1, Math.max(0, (Math.log10(glowOf(TK).Y / Y_FULL) + 7.4) / 7.4));

const isCond = (v) => v.scene === 'cond' && v.view1 !== 'expand';
const isExpand = (v) => v.scene === 'cond' && v.view1 === 'expand';
const isConv = (v) => v.scene === 'conv';
const isRad = (v) => v.scene === 'rad';
// The prediction (convection). answered: its answer is marked (결과), once a run of 20 seconds or more with the plate on
// top, begun after a guess, has stopped (a run that is written in the record table) with the lower thermometer still
// within 0.5 ℃ of where it began (left on for minutes the heat does reach it: the answer is then not on the screen).
let answered = false;

export default {
  premise: (v, advanced) => {
    if (isExpand(v)) return '막대 전체가 물과 같은 온도가 된다고 봅니다. 늘어난 길이는 다이얼 게이지로 잽니다(작은 눈금 한 칸 0.01 mm). 화면은 실제보다 빠르게 재생합니다';
    if (isConv(v)) return '수조의 단면에서 흐름의 모양을 계산한 모형입니다. 온도가 오르는 빠르기는 실제와 다르고, 물 입자는 아주 크고 적게 그렸습니다';
    if (isRad(v) && advanced && v.face === 'mirror') return `열판은 검은 면이고, 받는 판의 거울 면은 검은 면에 비해 복사를 ${MIRROR * 100} %만 흡수하고 ${MIRROR * 100} %만 낸다고 봅니다. 유리 종${v.air === 'vacuum' ? '과' : ', 유리 종 안의 공기와'} 그 밖은 ${ROOM} ℃로 일정하며 유리 종은 복사를 흡수하지 않는다고 봅니다. 화면은 실제보다 ${RAD_PACE}배 빠르게 재생합니다`;
    if (isRad(v)) return `두 판은 검은 면이고, 유리 종${v.air === 'vacuum' ? '과' : ', 유리 종 안의 공기와'} 그 밖은 ${ROOM} ℃로 일정하며 유리 종은 복사를 흡수하지 않는다고 봅니다. 화면은 실제보다 ${RAD_PACE}배 빠르게 재생합니다`;
    return '막대 옆면으로는 열이 빠져나가지 않고, 두 열원의 온도는 변하지 않는다고 봅니다. 돋보기 속 입자는 아주 크고 적게 그렸고, 화면은 실제보다 빠르게 재생합니다';
  },
  clock: (t, v) => (isCond(v) ? timeText(t * paceOf(v)) : isRad(v) ? timeText(t * RAD_PACE) : `${t.toFixed(1)} s`),
  fixedViews: ['front', 'left', 'right', 'top'],
  camera: { target: [0, 1, 0], r: 14, theta: 0, phi: 1.25, rMax: 40 },
  traces: {
    top: { window: 120, range: 60, read: (y) => `${fix(y, 1)} ℃` },
    bottom: { window: 120, range: 60, read: (y) => `${fix(y, 1)} ℃` },
  },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'cond', options: [{ id: 'cond', label: '전도' }, { id: 'conv', label: '대류' }, { id: 'rad', label: '복사' }] },
      { id: 'view1', label: '보기', kind: 'choice', value: 'flow', when: (v) => v.scene === 'cond', options: [{ id: 'flow', label: '열전도' }, { id: 'expand', label: '열팽창' }] },
      { id: 'rod', label: '막대의 물질', kind: 'choice', value: 'copper', when: isCond, options: Object.entries(RODS).map(([id, m]) => ({ id, label: m.name })) },
      { id: 'len', label: '막대의 길이 L', kind: 'slider', min: 0.25, max: 1, step: 0.25, value: 0.5, digits: 2, unit: ' m', when: isCond },
      { id: 'area', label: '단면적 A', kind: 'slider', min: 1, max: 10, step: 1, value: 1, unit: ' cm²', when: isCond },
      { id: 't1', label: '고열원의 온도 T₁', kind: 'slider', min: 40, max: 100, step: 10, value: 100, unit: ' ℃', when: isCond },
      { id: 't2', label: '저열원의 온도 T₂', kind: 'slider', min: 0, max: 60, step: 10, value: 0, unit: ' ℃', when: isCond },
      { id: 'metal', label: '막대의 물질', kind: 'choice', value: 'iron', when: isExpand, options: Object.entries(EXPAND).map(([id, m]) => ({ id, label: m.name })) },
      { id: 'water', label: '물의 온도', kind: 'slider', min: 20, max: 100, step: 10, value: 20, unit: ' ℃', when: isExpand },
      { id: 'place', label: '가열판', kind: 'choice', value: 'bottom', when: isConv, options: [{ id: 'bottom', label: '수조 아래' }, { id: 'top', label: '수조 위' }, { id: 'off', label: '치움' }] },
      { id: 'gel', label: '물을 굳힘 (흐르지 못함)', kind: 'toggle', value: false, when: isConv },
      { id: 'pt', label: '가열판의 온도', kind: 'slider', min: 30, max: 60, step: 10, value: 60, unit: ' ℃', advanced: true, when: isConv },
      { id: 'th', label: '열판의 온도', kind: 'slider', min: 20, max: 1000, step: 10, value: 300, unit: ' ℃', when: isRad },
      { id: 'gap', label: '두 판 사이의 거리', kind: 'slider', min: 2, max: 20, step: 1, value: 5, unit: ' cm', when: isRad },
      { id: 'air', label: '유리 종 안', kind: 'choice', value: 'air', when: isRad, options: [{ id: 'air', label: '공기 있음' }, { id: 'vacuum', label: '진공' }] },
      { id: 'face', label: '받는 판의 면', kind: 'choice', value: 'black', advanced: true, when: isRad, options: [{ id: 'black', label: '검은 면' }, { id: 'mirror', label: '거울 면' }] },
    ],
    graph: [
      { id: 'gQ', label: '저열원으로 들어간 열–시간', kind: 'graph', picture: 'heatQ', when: isCond },
      { id: 'gP', label: '막대의 온도–위치', kind: 'graph', picture: 'profile', advanced: true, when: isCond },
      { id: 'gL', label: '늘어난 길이–온도 변화', kind: 'graph', picture: 'growth', when: isExpand },
      { id: 'gT', label: '물의 온도–시간', kind: 'graph', x: '시간', xUnit: 's', when: isConv,
        plots: [{ y: '물의 온도', lines: [{ trace: 'top', color: '#f08a5a', name: '위쪽 온도계' }, { trace: 'bottom', color: '#6fa8e8', name: '아래쪽 온도계' }] }] },
      { id: 'gH', label: '높이에 따른 물의 온도', kind: 'graph', picture: 'column', advanced: true, when: isConv },
      { id: 'gR', label: '받는 판의 온도–시간', kind: 'graph', picture: 'heatR', when: isRad },
      { id: 'gS', label: '두 판의 복사 스펙트럼', kind: 'graph', picture: 'spectrum', advanced: true, when: isRad },
      { id: 'gSun', label: '태양과 지구의 복사 스펙트럼', kind: 'graph', picture: 'sunEarth', advanced: true, when: isRad },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'steady', label: '충분한 시간이 지난 뒤로 (Q는 0부터)', kind: 'action', when: isCond },
      { id: 'minute', label: '실제 시간으로 1분 동안 재생', kind: 'action', when: isCond },
      { id: 'run20', label: '20초 동안 재생', kind: 'action', when: isConv },
    ],
    layers: [
      { id: 'lens', label: '입자 돋보기', kind: 'toggle', value: true, when: isCond },
      { id: 'flow', label: '열의 흐름 화살표', kind: 'toggle', value: true, advanced: true, when: isCond },
      { id: 'hue', label: '온도를 색으로', kind: 'toggle', value: true, when: (v) => isCond(v) || isConv(v) },
      { id: 'vel', label: '물의 흐름 화살표', kind: 'toggle', value: true, advanced: true, when: isConv },
      { id: 'waves', label: '전자기파', kind: 'toggle', value: true, when: isRad },
      { id: 'arrows', label: '복사 에너지 화살표', kind: 'toggle', value: true, when: isRad },
      { id: 'numbers', label: '값', kind: 'toggle', value: true },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 위에서 가열하면 아래쪽 물은', kind: 'choice', value: '', when: isConv,
        options: [{ id: 'with', label: '위쪽과 함께 따뜻해진다' }, { id: 'first', label: '위쪽보다 먼저 따뜻해진다' }, { id: 'still', get label() { return answered ? '거의 그대로이다 (결과)' : '거의 그대로이다'; } }] },
      { id: 'condLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isCond,
        text: '두 열원을 맞댄 채 재생이 멈출 때마다 한 줄씩 적힙니다. 시간 t는 저열원을 맞댄 뒤 흐른 실제 시간입니다.',
        columns: [{ label: '물질' }, { label: 'L', unit: 'm' }, { label: 'A', unit: 'cm²' }, { label: 'T₁ − T₂', unit: '℃' }, { label: '시간 t', unit: 's' },
          { label: '저열원으로<br>들어간 열 Q', unit: 'J', result: true }, { label: 'kA(T₁ − T₂)t/L', unit: 'J', result: true }] },
      { id: 'expLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isExpand,
        text: '막대의 온도가 물의 온도와 같아지면 한 줄씩 적힙니다. 막대의 처음 길이 L은 1 m입니다.',
        columns: [{ label: '물질' }, { label: '온도 변화 ΔT', unit: '℃' }, { label: '늘어난 길이 ΔL<br>(게이지)', unit: 'mm', result: true },
          { label: 'ΔL/(LΔT)', unit: '× 10⁻⁶ /K', result: true }] },
      { id: 'convLog', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isConv,
        text: '재생이 멈출 때마다 한 줄씩 적힙니다. 시간 t는 화면의 시계로 잰 시간입니다. 가열판이나 물을 도중에 바꾼 재생은 적지 않습니다.',
        columns: [{ label: '가열판' }, { label: '물' }, { label: '가열판의 온도', unit: '℃' }, { label: '시간 t', unit: 's' },
          { label: '위쪽 온도계', unit: '℃', result: true }, { label: '아래쪽 온도계', unit: '℃', result: true }] },
      { id: 'condThink', label: '생각해 볼 것', kind: 'note', when: isCond,
        text: '① 두 열원을 막대의 양 끝에 맞대고 "충분한 시간이 지난 뒤로 (Q는 0부터)"와 "실제 시간으로 1분 동안 재생"을 차례로 누르면 기록 표에서 Q와 "kA(T₁ − T₂)t/L"은 서로 어떤가요?<br>② "값"을 켜고 "막대의 길이 L"을 1.00 m로 늘린 뒤 ①처럼 하면 "저열원으로 1초에 들어가는 열"은 어떻게 달라지나요?<br>③ "막대의 물질"을 유리로 바꾸고 ①처럼 하면 "저열원으로 1초에 들어가는 열"은 구리일 때보다 큰가요, 작은가요?' },
      { id: 'condThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isCond,
        text: '① "처음으로"를 누르고 두 열원을 다시 맞대면 "막대의 온도–위치" 그래프에서 "지금"의 선은 시간이 지나면서 점선과 비교해 어떻게 되어 가나요?<br>② "값"을 켜고 그동안 "고열원에서 1초에 나오는 열"과 "저열원으로 1초에 들어가는 열"을 비교하면 두 값은 서로 어떻게 되어 가나요?' },
      { id: 'expandThink', label: '생각해 볼 것', kind: 'note', when: isExpand,
        text: '① "물의 온도"를 60 ℃, 100 ℃로 올려 가면 "늘어난 길이–온도 변화" 그래프에서 늘어난 길이는 온도 변화에 따라 어떻게 달라지나요?<br>② 기록 표에서 같은 물질의 "ΔL/(LΔT)"는 온도 변화가 달라져도 서로 어떤가요?<br>③ "막대의 물질"을 알루미늄과 파이렉스 유리로 바꿔 가며 재생하면 기록 표에서 가장 많이 늘어난 물질은 어느 것인가요?' },
      { id: 'convThink', label: '생각해 볼 것', kind: 'note', when: isConv,
        text: '① "가열판"을 "수조 아래"로 옮기고 "처음으로"와 "20초 동안 재생"을 차례로 누르면 기록 표에서 위쪽 온도계와 아래쪽 온도계 가운데 온도가 더 높은 것은 어느 것인가요?<br>② "처음으로"를 누르고 "물을 굳힘 (흐르지 못함)"을 켠 뒤 "20초 동안 재생"을 누르면 기록 표에서 위쪽 온도계의 온도는 물이 흐를 때와 비교해 어떤가요?' },
      { id: 'convThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isConv,
        text: '"값"을 켜고 "물을 굳힘 (흐르지 못함)"을 끄고 "처음으로"와 "20초 동안 재생"을 차례로 누르면 온도가 더 높은 쪽 물의 밀도는 더 큰가요, 작은가요?' },
      { id: 'radThink', label: '생각해 볼 것', kind: 'note', when: isRad,
        text: '① 받는 판의 온도가 더 변하지 않을 때까지 재생한 뒤 "열판의 온도"를 600 ℃로 올리면 "받는 판의 온도–시간" 그래프에서 받는 판의 온도는 어떻게 달라지나요?<br>② "값"을 켜고 "두 판 사이의 거리"를 20 cm로 늘리면 받는 판이 1초에 흡수하는 복사 에너지는 어떻게 달라지나요?<br>③ 받는 판의 온도가 더 변하지 않을 때까지 재생한 뒤 "유리 종 안"을 "진공"으로 바꾸면 받는 판의 온도는 올라가나요, 내려가나요?' },
      { id: 'radThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isRad,
        text: '① "유리 종 안"을 "공기 있음"으로 되돌려 재생한 뒤 "받는 판의 면"을 "거울 면"으로 바꿔 다시 재생하면 받는 판의 온도는 그래프의 "앞의 실행"보다 높은가요, 낮은가요?<br>② "값"을 켜고 "열판의 온도"를 높이면 열판이 가장 세게 내는 파장은 어떻게 달라지나요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('열전달', 60, 96);
    g.font = 'italic 54px Georgia, serif'; g.fillText('Q = kA', 120, 250);
    g.fillText('T', 330, 215); g.fillText('T', 440, 215);
    g.font = 'italic 30px Georgia, serif'; g.fillText('1', 362, 228); g.fillText('2', 472, 228);
    g.font = 'italic 54px Georgia, serif'; g.fillText('−', 395, 215); g.fillText('L', 405, 300); g.fillText('t', 520, 250);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(325, 240); g.lineTo(500, 240); g.stroke();
  },

  create({ T, kit, world, view, ctx }) {
    const { mat, add, box, cyl } = kit;
    answered = false;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const UP = new T.Vector3(0, 1, 0), way = new T.Vector3();
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    const squat = () => window.matchMedia('(max-height: 500px) and (min-aspect-ratio: 4/5)').matches;
    const short = () => tall() && (view.renderer.domElement.clientHeight || innerHeight) < 740;   // (an upright screen with little height: 375×667)
    let moved = true;

    // ---------- shared: labels kept clear of the bars (as in M-06) ----------
    const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(), one = { at, lines, shift0: shift, l: view.label(at, lines, shift) }; return one; };
    function name(one, on, where, text) { one.l.show(on); if (!on) return; one.at.copy(where); one.base = where.clone(); one.first = false; one.l.write(text); }
    // a name moved sideways on the screen, so that its edge (not its middle) is at its point: dir -1, it stands to the left
    function beside(one, dir) {
      const el = one.l.el, W = el.parentElement?.clientWidth || innerWidth, q = one.at.clone().project(view.camera);
      q.x += dir * (el.offsetWidth / 2 + 3) / W * 2; one.at.copy(q.unproject(view.camera)); one.base = one.at.clone();
    }
    // a name moved down the screen, so that its top (not its bottom) is px below its point
    function under(one, px) {
      const el = one.l.el, H = el.parentElement?.clientHeight || innerHeight, q = one.at.clone().project(view.camera);
      q.y -= (px + el.offsetHeight) / H * 2; one.at.copy(q.unproject(view.camera)); one.base = one.at.clone();
    }
    // a list put at a place on the screen, whatever the view, at the depth of `depth`: its top-left at (left, top) px in the canvas
    function onScreen(one, left, top, depth) {
      const c = view.renderer.domElement, W = c.clientWidth, H = c.clientHeight, z = depth.clone().project(view.camera).z;
      one.at.copy(new T.Vector3((left + one.l.el.offsetWidth / 2) / W * 2 - 1, 1 - top / H * 2, z).unproject(view.camera)); one.base = one.at.clone(); one.wantShift = -1e-6;
      one.first = true;   // (put on the screen: placed before the names, which step aside from it)
    }
    const boxOf = (sel) => { const e = view.renderer.domElement.parentElement.querySelector(sel); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 1 ? r : null; };
    // on the left, under the title (and under the key, where they would meet)
    function pin(one, left, below, depth) {
      const el = one.l.el, bx = view.renderer.domElement.getBoundingClientRect(), title = boxOf('.title-pill'), key = boxOf('.key');
      let top = (title ? title.bottom - bx.top : 0) + below;
      if (key && key.left - bx.left < left + el.offsetWidth + 8) top = Math.max(top, key.bottom - bx.top + 6);
      onScreen(one, left, top, depth);
    }
    // in the middle, just over the premise (or the view bar)
    function overPremise(one, gap, depth) {
      const el = one.l.el, bx = view.renderer.domElement.getBoundingClientRect(), under = boxOf('.premise') || boxOf('.viewbar');
      onScreen(one, (bx.width - el.offsetWidth) / 2, (under ? under.top - bx.top : bx.height) - gap - el.offsetHeight, depth);
    }
    const sprite = new T.Vector3(), upScreen = new T.Vector3();
    // ---------- shared: the names kept clear of each other and of the frame's buttons ----------
    // Every frame each name of the arrangement on screen goes where it was put (its point and its own shift up the screen) if
    // that is clear; else to the nearest clear place, up or down first, then sideways, inside the screen. A list put at a place
    // on the screen (onScreen) goes first, then the names by the things, the other lists of values (keep) last, so a thing's
    // name stays nearest to it. A fixed view that lines things
    // up along the line of sight (the magnifiers seen from the rod's end) would otherwise pile their names on each other.
    const FRAME_UI = '.title-pill, .play-pill, .modes, .key, .fan-toggle, .premise, .viewbar, .panel-host .panel, .dock .panel';
    const clash = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    function layOut(labels) {
      const c = view.renderer.domElement, bx = c.getBoundingClientRect(), W = bx.width, H = bx.height, M = 4;
      const taken = [...c.parentElement.querySelectorAll(FRAME_UI)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1)
        .map((r) => ({ l: r.left - bx.left - M, t: r.top - bx.top - M, r: r.right - bx.left + M, b: r.bottom - bx.top + M }));
      upScreen.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
      let changed = false;
      for (const one of [...labels.filter((o) => o.first), ...labels.filter((o) => !o.first && !o.keep), ...labels.filter((o) => !o.first && o.keep)]) {
        const el = one.l.el; if (el.hidden || !one.base) continue;
        const want = one.wantShift ?? one.shift0, w = el.offsetWidth, h = el.offsetHeight;
        const p = sprite.copy(one.base).addScaledVector(upScreen, want).project(view.camera);
        if (p.z > 1) continue;
        const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, left0 = x - w / 2, top0 = want < 0 ? y : y - h;
        const inside = (l, t) => [Math.min(Math.max(l, M), Math.max(M, W - M - w)), Math.min(Math.max(t, M), Math.max(M, H - M - h))];
        const free = (l, t) => !taken.some((r) => clash({ l, t, r: l + w, b: t + h }, r));
        let best = null;
        for (let d = 0; d <= 360 && !best; d += 6) {
          for (const [dx, dy] of d ? [[0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, d], [d, -d], [-d, -d]] : [[0, 0]]) {
            const [l, t] = inside(left0 + dx, top0 + dy); if (free(l, t)) { best = [l, t]; break; }
          }
        }
        const [left, top] = best || inside(left0, top0);
        taken.push({ l: left - M, t: top - M, r: left + w + M, b: top + h + M });
        let shift = want, at = one.base;
        if (Math.abs(left - left0) > 0.5 || Math.abs(top - top0) > 0.5) { shift = -1e-6; at = new T.Vector3((left + w / 2) / W * 2 - 1, 1 - top / H * 2, p.z).unproject(view.camera); }
        if (shift === one.l.shift && at.distanceTo(one.at) < 1e-4) continue;
        one.l.shift = shift; one.at.copy(at); changed = true;
      }
      return changed;
    }
    const arrowOf = (parent, color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; parent.add(a); return a; };
    function setArrow(a, from, vec, on = true) {
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    // where a pointer's ray comes nearest to a line (P-15's rule for dragging along a rail)
    const w0 = new T.Vector3();
    function along(ray, point, dir) {
      w0.copy(ray.origin).sub(point);
      const b = ray.direction.dot(dir), d = ray.direction.dot(w0), e = dir.dot(w0), den = 1 - b * b;
      if (den < 0.05) return null;   // (the line within about 13° of the line of sight, as from the top: a small move would throw it end to end)
      return (e - b * d) / den;
    }
    const picker = new T.Raycaster();
    const hitOf = (ray, list) => { picker.ray.copy(ray); world.updateMatrixWorld(true); return picker.intersectObjects(list.filter((o) => o.visible && o.parent?.visible !== false), true)[0] || null; };
    // a small picture graph: lines of [real seconds, value], the time in s, 분 or 시간 as it grows
    function plotPicture(series, yName, yUnit, say) {   // (say: a value as the list of values writes it, for reading by a press)
      return {
        key: () => series().map((s) => `${s.pts.length}:${s.pts.length ? s.pts[s.pts.length - 1].join(',') : ''}`).join('/'),
        paint(g, w, h, size) {
          const all = series();
          let tMax = 0, yMax = 0, yMin = 0;
          for (const s of all) for (const [t, y] of s.pts) { tMax = Math.max(tMax, t); yMax = Math.max(yMax, y); yMin = Math.min(yMin, y); }
          const unit = tMax > 7200 ? ['시간', 3600] : tMax > 120 ? ['분', 60] : ['s', 1];
          const nice = (x) => { const e = 10 ** Math.floor(Math.log10(x || 1)), m = x / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e; };
          // the value axis from the lowest to the highest value, through 0; nothing yet (all 0): 0 to 1
          let hi = yMax > 0 ? nice(yMax * 1.05) : 0, lo = yMin < 0 ? -nice(-yMin * 1.05) : 0;
          if (hi === 0 && lo === 0) hi = 1;
          const ticks = lo < 0 && hi > 0 ? [lo, 0, hi] : lo < 0 ? [lo, lo / 2, 0] : [0, hi / 2, hi];
          // (the time ticks at quarters: written to as many places as they need, 12.5 not 13)
          const tSpan = nice(Math.max(tMax / unit[1], unit[1] === 1 ? 10 : 2)), exact = (x) => String(Number(x.toPrecision(6)));
          const left = Math.max(size * 3.2, ...ticks.map((y) => g.measureText(sig(y, 2)).width + size * 0.5)), right = w - size * 0.8, top = size * 2.2, bottom = h - size * 2.6;
          const px = (t) => left + t / unit[1] / tSpan * (right - left), py = (y) => bottom - (y - lo) / (hi - lo) * (bottom - top);
          readAxes(g, { left, right, top, bottom, x0: 0, x1: tSpan * unit[1], y0: lo, y1: hi, px, py, xName: '시간', read: { x: timeText, y: say } });   // (the time read as the clock writes it: 3분 45초)
          g.strokeStyle = 'rgba(243, 238, 223, 0.5)'; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(left, top - size * 0.4); g.lineTo(left, bottom); g.lineTo(right, bottom); g.stroke();
          g.fillStyle = '#f3eedf'; g.textAlign = 'left'; g.fillText(`${yName} (${yUnit})`, 0, size * 0.75);
          g.textAlign = 'right'; g.fillText(`시간 (${unit[0]})`, right, h - size * 0.45);
          for (let k = 0; k <= 4; k++) { g.textAlign = 'center'; g.fillText(exact(tSpan * k / 4), px(tSpan * k / 4 * unit[1]), bottom + size * 0.95); }
          g.textAlign = 'right'; for (const y of ticks) g.fillText(sig(y, 2), left - size * 0.2, py(y) + size * 0.3);
          let nx = left + size * 0.4;
          for (const s of all) {
            g.strokeStyle = s.color; g.lineWidth = 2; g.beginPath();
            s.pts.forEach(([t, y], k) => (k ? g.lineTo(px(t), py(y)) : g.moveTo(px(t), py(y)))); g.stroke(); readLine(g, s.pts, px, py, undefined, s.color, null, false, true);   // (smooth: a long record's points stand closer than a px)
            if (all.length > 1) { g.fillStyle = s.color; g.textAlign = 'left'; g.fillText(s.name, nx, size * 1.85); nx += g.measureText(s.name).width + size; }
          }
        },
      };
    }
    const glass = new T.MeshStandardMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.2, roughness: 0.15, depthWrite: false });

    // ================= scene 1: conduction =================
    const cond = (() => {
      const g = new T.Group(); world.add(g);
      // the rod: length 1 and radius 1, scaled; coloured along its length by temperature
      const rodGeo = new T.CylinderGeometry(1, 1, 1, 24, NODES - 1, false); rodGeo.rotateZ(-Math.PI / 2);
      const nV = rodGeo.attributes.position.count, colours = new Float32Array(nV * 3);
      rodGeo.setAttribute('color', new T.BufferAttribute(colours, 3));
      const hueMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
      const rod = add(g, rodGeo, hueMat, 0, ROD_Y, 0);
      const stands = [0, 1].map(() => { const s = new T.Group(); g.add(s); add(s, cyl(0.12, 0.16, ROD_Y - 0.1, 16), mat(0xe8e2d4), 0, (ROD_Y - 0.1) / 2, 0); add(s, box(0.36, 0.08, 0.3), mat(0xe8e2d4), 0, ROD_Y - 0.08, 0); return s; });
      // the sources: kept at their temperatures, with a display on the front
      function source(color, title) {
        const s = new T.Group(); g.add(s);
        const body = add(s, kit.roundedBox(BOX, BOX, BOX, 0.08), mat(color), 0, BOX / 2, 0);
        let shown = null;
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
        const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
        add(s, new T.PlaneGeometry(1.0, 0.62), new T.MeshBasicMaterial({ map: tex }), 0, BOX * 0.68, BOX / 2 + 0.05, false);
        add(s, cyl(0.2, 0.2, 0.06, 20), mat(0x3a3f47), 0, ROD_Y, 0).rotation.z = Math.PI / 2;   // (the socket the rod's end goes into)
        s.userData.write = (t) => {
          if (shown === t) return; shown = t;
          const c = cv.getContext('2d'); c.fillStyle = '#1c2026'; c.fillRect(0, 0, 256, 160);
          c.fillStyle = '#e8e4d8'; c.font = '600 30px "Noto Serif KR", serif'; c.textAlign = 'center'; c.fillText(title, 128, 48);
          c.fillStyle = '#ffd38a'; c.font = '700 64px Georgia, serif'; c.fillText(`${t} ℃`, 128, 126); tex.needsUpdate = true;
        };
        body.userData.grip = s; return s;
      }
      const hot = source(0xd2604e, '고열원 T₁'), cold = source(0x4f86c8, '저열원 T₂');
      hot.userData.side = -1; cold.userData.side = 1;
      // the magnifiers: a ring on a stick, the particles inside shaking about their places
      const COLS = 6, ROWS = 4, GAP = 0.15, AMP0 = 0.012;   // (the shake at 0 ℃: 8 % of the gap)
      const atomGeo = new T.SphereGeometry(0.045, 12, 8), atomMat = new T.MeshBasicMaterial({ color: 0xffffff });
      const lenses = [0.25, 0.75].map((at) => {
        const l = new T.Group(); g.add(l);
        const face = new T.Group(); l.add(face); face.position.y = 1.25;
        add(face, new T.TorusGeometry(0.62, 0.05, 10, 48), mat(0x2c2a28), 0, 0, 0, false);
        const back = add(face, new T.CircleGeometry(0.6, 48), new T.MeshBasicMaterial({ color: 0x1b2233, transparent: true, opacity: 0.85 }), 0, 0, -0.01, false);
        const atoms = new T.InstancedMesh(atomGeo, atomMat, COLS * ROWS); atoms.frustumCulled = false; face.add(atoms);
        const seeds = Array.from({ length: COLS * ROWS }, () => ({ f: [5 + Math.random() * 4, 5 + Math.random() * 4], p: [Math.random() * TAU, Math.random() * TAU], a: 0.6 + Math.random() * 0.8 }));
        const stick = add(l, cyl(0.015, 0.015, 1, 6), mat(0x2c2a28), 0, 0, 0, false);
        back.userData.lens = l; l.userData = { at, face, atoms, seeds, stick, back, label: labelOf(true, 0.72) };
        return l;
      });
      const L = { list: labelOf(true, 0), hot: labelOf(false, 0.18), cold: labelOf(false, 0.18) }; L.list.keep = true;
      // (advanced) the heat going along the rod at five places: −kA dT/dx, under the rod's front
      const FLOW_AT = [0.1, 0.3, 0.5, 0.7, 0.9], FLOW_CSS = '#d9822b';
      const flowArrows = FLOW_AT.map(() => arrowOf(g, 0xd9822b, 0.05));
      let flowScale = 1;

      // the heat equation along the rod (real seconds), the ends kept at a touching source's temperature
      // (Q and tQ: the heat into the cold source and the real time it has touched the rod, the count the record table uses;
      // qOut: what leaves the hot source a second, which outruns qNow until the rod has warmed)
      let temp = new Float64Array(NODES), next = new Float64Array(NODES), tReal = 0, tQ = 0, Q = 0, qNow = 0, qOut = 0, record = [], recGap = 0, stopAt = null;
      const pos = { hot: 0, cold: 0 };   // how far each source stands from its end of the rod (0: touching)
      const Lu = () => (Number(ctx.values.len) || 0.5) * 10;
      const touching = (which) => pos[which] < 1e-6;
      function toStart() {
        temp.fill(ROOM); tReal = 0; tQ = 0; Q = 0; qNow = 0; qOut = 0; record = [[0, 0]]; recGap = 0; stopAt = null;
        pos.hot = 0.8; pos.cold = 0.8;   // (both apart: the student puts them to the rod)
        ctx.seek(0); moved = true;
      }
      function advance(dt) {
        const v = ctx.values, m = rodOf(v), Lm = Number(v.len) || 0.5, dx = Lm / (NODES - 1), a = alphaOf(m), A = (Number(v.area) || 1) * 1e-4;
        let real = dt * paceOf(v);
        if (stopAt !== null) real = Math.min(real, stopAt - tReal);   // (the minute's play ends on the minute)
        if (real <= 0) { stopAt = null; ctx.setPlaying(false); return; }
        const n = Math.ceil(real / (0.4 * dx * dx / a)), h = real / n, r = a * h / (dx * dx);
        const T1 = Number(v.t1), T2 = Number(v.t2), hotOn = touching('hot'), coldOn = touching('cold');
        let into = 0, out = 0;
        for (let s = 0; s < n; s++) {
          if (hotOn) temp[0] = T1;
          if (coldOn) temp[NODES - 1] = T2;
          for (let i = 1; i < NODES - 1; i++) next[i] = temp[i] + r * (temp[i - 1] - 2 * temp[i] + temp[i + 1]);
          next[0] = hotOn ? T1 : temp[0] + 2 * r * (temp[1] - temp[0]);                       // (an end touching nothing: insulated)
          next[NODES - 1] = coldOn ? T2 : temp[NODES - 1] + 2 * r * (temp[NODES - 2] - temp[NODES - 1]);
          [temp, next] = [next, temp];
          if (coldOn) into += m.k * A * (temp[NODES - 2] - temp[NODES - 1]) / dx * h;   // (what goes into the cold source)
          if (hotOn) out += m.k * A * (temp[0] - temp[1]) / dx * h;                       // (what leaves the hot source)
        }
        Q += into; qNow = into / real; qOut = out / real; tReal += real; if (coldOn) tQ += real;
        [record, recGap] = noteDown(record, recGap, tReal, Q);
        if (stopAt !== null && tReal >= stopAt - 1e-9) { stopAt = null; ctx.seek(tReal / paceOf(v)); ctx.setPlaying(false); }
        moved = true;
      }
      // (both ends touching: the straight line the rod settles to, and the count started from there — the textbook's Q = kA(T₁ − T₂)t/L)
      function settle() {
        if (!touching('hot') || !touching('cold')) return;
        const v = ctx.values, T1 = Number(v.t1), T2 = Number(v.t2), m = rodOf(v);
        for (let i = 0; i < NODES; i++) temp[i] = T1 + (T2 - T1) * i / (NODES - 1);
        qNow = qOut = m.k * (Number(v.area) || 1) * 1e-4 * (T1 - T2) / (Number(v.len) || 0.5);
        Q = 0; tReal = 0; tQ = 0; stopAt = null; record = [[0, 0]]; recGap = 0; ctx.seek(0); moved = true;
      }
      // one minute of real time played, then stopped (the textbook's problem on page 75)
      function minute() { stopAt = tReal + 60; ctx.setPlaying(true); }
      // (a stop with both sources on the rod) a row of the record table, unless the same as the last
      function log() {
        if (!touching('hot') || !touching('cold') || tQ <= 0) return;
        const v = ctx.values, m = rodOf(v), A = Number(v.area) || 1, Lm = Number(v.len) || 0.5, dT = Number(v.t1) - Number(v.t2);
        const row = [m.name, fix(Lm, 2), String(A), String(dT), tQ < 100 ? fix(tQ, 1) : comma(tQ), sig(Q), sig(m.k * A * 1e-4 * dT * tQ / Lm)];
        const rows = ctx.tables.condLog?.rows, last = rows && rows[rows.length - 1];
        if (!last || last.join() !== row.join()) ctx.tables.condLog.add(row);
      }
      ctx.pictures.heatQ = plotPicture(() => [{ name: 'Q', color: GOLD, pts: record }], '저열원으로 들어간 열', 'J', (y) => `${sig(y)} J`);
      // (advanced) the temperature along the rod now, and the straight line it settles to with both sources on
      ctx.pictures.profile = {
        key: () => [Lu(), touching('hot'), touching('cold'), ctx.values.t1, ctx.values.t2, ...[...temp].filter((_, i) => i % 2 === 0).map((x) => x.toFixed(1))].join('/'),
        paint(gr, w, h, size) {
          const both = touching('hot') && touching('cold'), T1 = Number(ctx.values.t1), T2 = Number(ctx.values.t2);
          // the key on the axis name's line, at the right; on a line of its own where the picture is narrow
          const yName = '막대의 온도 (℃)', now = '지금', after = '- - 충분한 시간이 지난 뒤', gapW = size;
          const keyW = gr.measureText(now).width + (both ? gapW + gr.measureText(after).width : 0), own = gr.measureText(yName).width + gapW * 1.5 + keyW > w;
          const keyY = own ? size * 1.9 : size * 0.75;
          const Lm = Number(ctx.values.len) || 0.5, left = size * 3.2, right = w - size * 1.4, top = own ? size * 2.9 : size * 1.8, bottom = h - size * 2.6;
          const px = (x) => left + x / Lm * (right - left), py = (y) => bottom - y / 100 * (bottom - top);
          readAxes(gr, { left, right, top, bottom, x0: 0, x1: Lm, y0: 0, y1: 100, px, py, xName: '(m)', xTicks: [0, Lm], read: { x: 2, y: (y) => `${fix(y, 1)} ℃` } });
          gr.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gr.lineWidth = 1.2;
          gr.beginPath(); gr.moveTo(left, top - size * 0.4); gr.lineTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText(yName, 0, size * 0.75);
          gr.textAlign = 'right'; gr.fillText('고열원 쪽 끝에서 잰 거리 (m)', w - size * 0.2, h - size * 0.45);
          for (let k = 0; k <= 5; k++) { gr.textAlign = 'center'; gr.fillText(fix(Lm * k / 5, 2), px(Lm * k / 5), bottom + size * 0.95); }   // (L/5: 0.05 m to 0.2 m, two decimals)
          gr.textAlign = 'right'; for (const y of [0, 50, 100]) gr.fillText(String(y), left - size * 0.2, py(y) + size * 0.3);
          if (both) {
            gr.strokeStyle = 'rgba(243, 238, 223, 0.75)'; gr.setLineDash([size * 0.4, size * 0.3]); gr.lineWidth = 1.5;
            gr.beginPath(); gr.moveTo(px(0), py(T1)); gr.lineTo(px(Lm), py(T2)); gr.stroke(); gr.setLineDash([]);
            readLine(gr, [[0, T1], [Lm, T2]], px, py, true, 'rgba(243, 238, 223, 0.75)');
          }
          gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath();
          temp.forEach((y, i) => { const x = px(Lm * i / (NODES - 1)); if (i) gr.lineTo(x, py(y)); else gr.moveTo(x, py(y)); }); gr.stroke();
          if (gr.reading) readLine(gr, Array.from(temp, (y, i) => [Lm * i / (NODES - 1), y]), px, py, undefined, GOLD);
          const kx = w - keyW; gr.textAlign = 'left'; gr.fillStyle = GOLD; gr.fillText(now, kx, keyY);
          if (both) { gr.fillStyle = 'rgba(243, 238, 223, 0.85)'; gr.fillText(after, kx + gr.measureText(now).width + gapW, keyY); }
        },
      };
      function place() {
        const L0 = Lu(), r = Math.sqrt((Number(ctx.values.area) || 1) * 1e-4 / Math.PI) * 10;
        rod.scale.set(L0, r, r);
        stands[0].position.x = -0.32 * L0; stands[1].position.x = 0.32 * L0;
        hot.position.x = -L0 / 2 - BOX / 2 - pos.hot; cold.position.x = L0 / 2 + BOX / 2 + pos.cold;
      }
      function draw() {
        const v = ctx.values, m = rodOf(v), L0 = Lu(), hue = !!v.hue;
        place();
        hot.userData.write(Number(v.t1)); cold.userData.write(Number(v.t2));
        // the rod's colour: its temperature (0 ℃ blue to 100 ℃ red), or the material's own
        const p = rodGeo.attributes.position, own = new T.Color(m.color);
        for (let k = 0; k < nV; k++) {
          const f = Math.min(1, Math.max(0, p.getX(k) + 0.5)) * (NODES - 1), i = Math.min(NODES - 2, Math.floor(f)), tt = temp[i] + (temp[i + 1] - temp[i]) * (f - i);
          const c = hue ? heatRGB(tt / 100) : [own.r, own.g, own.b];
          colours[3 * k] = c[0]; colours[3 * k + 1] = c[1]; colours[3 * k + 2] = c[2];
        }
        rodGeo.attributes.color.needsUpdate = true;
                // the names and the values
        // (an upright screen: the sources' names under them, the magnifiers' above being in the way)
        name(L.hot, true, new T.Vector3(hot.position.x, tall() ? 0 : BOX + 0.05, BOX / 2), touching('hot') ? '고열원' : `고열원${tall() ? '<br>' : ' '}(끌어서 맞대기)`);
        name(L.cold, true, new T.Vector3(cold.position.x, tall() ? 0 : BOX + 0.05, BOX / 2), touching('cold') ? '저열원' : `저열원${tall() ? '<br>' : ' '}(끌어서 맞대기)`);
        if (tall()) { under(L.hot, 4); under(L.cold, 4); }
        const A = Number(v.area) || 1, Lm = Number(v.len) || 0.5, T1 = Number(v.t1), T2 = Number(v.t2), both = touching('hot') && touching('cold');
        const steady = m.k * A * 1e-4 * (T1 - T2) / Lm, adv = ctx.advanced;
        // (advanced) the heat going along the rod a second, at five places: in proportion, on one scale of 1, 2, 5 steps
        const dxm = Lm / (NODES - 1);
        const flows = FLOW_AT.map((f) => { const i = Math.round(f * (NODES - 1)); return m.k * A * 1e-4 * (temp[i - 1] - temp[i + 1]) / (2 * dxm); });
        const most = Math.max(...flows.map(Math.abs), 1e-12), flowOn = adv && !!v.flow && most > 1e-9, room = 0.17 * L0;   // (an arrow at most 0.17 L long: the five stay apart)
        flowScale = STEPS.find((s) => most / s <= room) || STEPS[STEPS.length - 1];
        const rr = Math.sqrt(A * 1e-4 / Math.PI) * 10;
        flowArrows.forEach((a, k) => {
          const len = flows[k] / flowScale, x = (FLOW_AT[k] - 0.5) * L0;
          setArrow(a, new T.Vector3(x - len / 2, ROD_Y - 0.34, rr + 0.15), new T.Vector3(len, 0, 0), flowOn && Math.abs(flows[k]) > Math.max(1e-3 * most, 1e-9));
        });
        // (the scale in the key: a line fewer in the list; a phone held sideways, the key shorter, so the list fits beside it)
        ctx.key(flowOn ? [{ color: FLOW_CSS, name: `${squat() && !tall() ? '' : '막대 속 한 곳을 '}1초에 지나는 열 (1 cm = ${sig(flowScale / 10)} W)` }] : []);
        // (a short screen — a phone held sideways, or upright with little height: only the heat, the material and the rod's
        // size being in the menu; held sideways, the colours' line too)
        const sq = squat() && !tall(), brief = sq || short();
        const lines = [brief ? '' : `<b>${m.name}</b> 막대 (열전도도 k = ${m.k} W/m·℃)`, brief ? '' : `길이 L = ${fix(Lm, 2)} m, 단면적 A = ${A} cm²`,
          ...(both ? [adv ? `고열원에서 1초에 나오는 열 <b>${sig(qOut)} W</b>` : '', `저열원으로 1초에 들어가는 열 <b>${sig(qNow)} W</b>`] : ['두 열원을 막대의 양 끝에 맞대 보십시오']),
          `kA(T₁ − T₂)/L = ${sig(steady)} W`,
          `저열원으로 들어간 열 Q = <b>${sig(Q)} J</b>`,
          hue && !sq ? '막대의 색: 온도 (파랑 0 ℃ → 빨강 100 ℃)' : ''];
        name(L.list, !!v.numbers, tall() ? new T.Vector3(0, 0, BOX / 2) : new T.Vector3(0, 3.6, 0), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (tall() && v.numbers) overPremise(L.list, 8, new T.Vector3(0, ROD_Y, 0));   // (an upright screen: just over the premise, below the sources' names, in every view)
        else if (v.numbers) pin(L.list, 16, 10, new T.Vector3(0, ROD_Y, 0));   // (sideways: on the left under the title, the key and the magnifiers' names being over the rod)
        // the magnifiers
        for (const l of lenses) {
          const { face, atoms, seeds, stick, label } = l.userData, on = !!v.lens;
          l.visible = on; if (!on) { label.l.show(false); continue; }
          const x = (l.userData.at - 0.5) * L0, f = l.userData.at * (NODES - 1), i = Math.min(NODES - 2, Math.floor(f)), tt = temp[i] + (temp[i + 1] - temp[i]) * (f - i);
          l.position.set(x, ROD_Y, 0);
          stick.scale.y = 0.62; stick.position.y = 0.32;
          face.quaternion.copy(view.camera.quaternion);
          const amp = AMP0 * Math.sqrt((tt + 273.15) / 273.15), now = performance.now() / 1000, col = new T.Color().setRGB(...heatRGB(tt / 100));
          for (let k = 0; k < COLS * ROWS; k++) {
            const s = seeds[k], cx = (k % COLS - (COLS - 1) / 2) * GAP * 0.95, cy = (Math.floor(k / COLS) - (ROWS - 1) / 2) * GAP;
            sprite.set(cx + amp * s.a * Math.sin(s.f[0] * now + s.p[0]) * 2.2, cy + amp * s.a * Math.sin(s.f[1] * now + s.p[1]) * 2.2, 0.02);
            const mtx = new T.Matrix4().setPosition(sprite); atoms.setMatrixAt(k, mtx); atoms.setColorAt(k, col);
          }
          atoms.instanceMatrix.needsUpdate = true; if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true;
          // an upright screen: the two magnifiers stand close, so each name goes out to its own side of its magnifier;
          // a phone held sideways: beside its magnifier's face, out from the middle, the band over them left to the list
          const other = lenses.find((o) => o !== l), out = l.userData.at <= other.userData.at ? -1 : 1;
          label.wantShift = sq ? -1e-6 : undefined;
          name(label, true, sq ? new T.Vector3(x + out * 0.68, ROD_Y + 1.25 + 0.3, 0) : new T.Vector3(x, ROD_Y + 1.25, 0), `<b>${fix(tt, 1)} ℃</b><br>입자의 평균 운동 에너지<br>0 ℃의 ${fix((tt + 273.15) / 273.15, 2)}배`);
          if (tall() || sq) beside(label, out);
        }
      }
      return {
        g, labels: [...Object.values(L), ...lenses.map((l) => l.userData.label)], toStart, advance, draw, settle, minute, log,
        moving: () => !!ctx.values.lens || !!ctx.values.numbers,   // (the particles shake on, played or not; the list is put on the screen afresh as the view glides)
        // dragging: a source along the bench, a magnifier along the rod
        handles: () => [hot, cold, ...lenses.map((l) => l.userData.back)],
        grip(found) {
          let o = found.object; while (o && !o.userData.lens && o !== hot && o !== cold) o = o.parent;
          return o?.userData.lens ? { kind: 'lens', lens: o.userData.lens } : o === hot ? { kind: 'hot' } : o === cold ? { kind: 'cold' } : null;
        },
        drag(grip, ray) {
          const s = along(ray, new T.Vector3(0, ROD_Y, 0), new T.Vector3(1, 0, 0)); if (s === null) return;
          const L0 = Lu();
          if (grip.kind === 'lens') { grip.lens.userData.at = Math.min(0.98, Math.max(0.02, s / L0 + 0.5)); moved = true; return; }
          const side = grip.kind === 'hot' ? -1 : 1, gap = Math.max(0, side * s - L0 / 2 - BOX / 2);
          pos[grip.kind] = Math.min(gap, 2.2); moved = true;
        },
        drop(grip) {
          if (grip.kind === 'lens') return;
          if (pos[grip.kind] < SNAP) { pos[grip.kind] = 0; if (touching('hot') || touching('cold')) ctx.setPlaying(true); }   // (put to the rod: heat flows at once)
          moved = true;
        },
        // far enough back that both sources, set apart, fit across the screen (the longer the rod, the farther)
        frame() {
          const c = view.camera, across = Math.tan(c.fov * Math.PI / 360) * c.aspect, half = Lu() / 2 + BOX + 0.8 + 0.5;
          view.look(tall() ? { target: [-0.4, short() ? -0.3 : 0.4, 0], r: Math.max(17, half / across), theta: 0, phi: 1.25 } : { target: [0, 1.6, 0], r: Math.max(13, (half + 0.6) / across), theta: 0, phi: 1.25 });
        },
        state: () => ({ temp: [...temp].map((x) => +x.toFixed(2)), Q, qNow, tReal, pos: { ...pos } }),
      };
    })();

    // ================= scene 1, the other arrangement: thermal expansion =================
    const expand = (() => {
      const g = new T.Group(); world.add(g);
      const LU = EXP_L * 10, Y = 0.7;
      // the stop on the left, the rod in a clear water jacket, the dial gauge on the right
      add(g, box(LU + 2.4, 0.12, 0.8), mat(0x5d5248), 0, 0.06, 0);
      add(g, box(0.25, Y + 0.3, 0.6), mat(0x4a4038), -LU / 2 - 0.125, (Y + 0.3) / 2 + 0.12, 0);
      const rodM = mat(0x8a8f96, { roughness: 0.5, metalness: 0.3 });
      const rod = add(g, cyl(0.08, 0.08, 1, 20), rodM, 0, Y, 0); rod.rotation.z = Math.PI / 2;
      const jacket = add(g, cyl(0.24, 0.24, LU - 0.6, 32, 1, true), glass, 0, Y, 0, false, false); jacket.rotation.z = Math.PI / 2;
      const waterM = new T.MeshStandardMaterial({ color: 0x7fb6e0, transparent: true, opacity: 0.25, depthWrite: false });
      const water = add(g, cyl(0.22, 0.22, LU - 0.62, 32), waterM, 0, Y, 0, false, false); water.rotation.z = Math.PI / 2;
      for (const x of [-LU / 2 + 0.3, LU / 2 - 0.3]) add(g, cyl(0.26, 0.26, 0.08, 32), mat(0x6f6a60), x, Y, 0).rotation.z = Math.PI / 2;
      for (const x of [-LU / 2 + 0.7, LU / 2 - 0.7]) add(g, box(0.12, Y - 0.12, 0.3), mat(0x6f6a60), x, (Y - 0.12) / 2 + 0.12, 0);
      // the bath that keeps the water at its temperature, and its hoses
      const bath = new T.Group(); g.add(bath); bath.position.set(-LU / 2 - 1.2, 0, -1.3);
      add(bath, kit.roundedBox(1.8, 1.0, 1.0, 0.06), mat(0xe6e0d4), 0, 0.5, 0);
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
      add(bath, new T.PlaneGeometry(0.9, 0.45), new T.MeshBasicMaterial({ map: tex }), 0, 0.6, 0.52, false);
      add(g, cyl(0.04, 0.04, 1.2, 8), mat(0x3a3f47), -LU / 2 + 0.3, Y + 0.05, -0.7).rotation.x = Math.PI / 2;   // (the hose to the jacket)
      // the dial gauge: a face, a large hand (1 mm a turn, 100 divisions of 0.01 mm) and a small one (turns)
      const gauge = new T.Group(); g.add(gauge); gauge.position.set(LU / 2 + 0.95, Y + 0.45, 0); gauge.scale.setScalar(1.8);   // (drawn large, to be read)
      add(gauge, box(0.1, 1.4, 0.3), mat(0x4a4038), 0.35, -0.2, 0);
      const plunger = add(gauge, cyl(0.03, 0.03, 0.5, 10), M_STEEL(), -0.25, -0.25, 0); plunger.rotation.z = Math.PI / 2;
      add(gauge, cyl(0.45, 0.45, 0.12, 40), mat(0x6f6a60), 0, 0.35, 0).rotation.x = Math.PI / 2;
      const dial = kit.canvasTexture(512, 512, (c, w) => {
        c.fillStyle = '#fbf8f0'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, TAU); c.fill();
        c.strokeStyle = '#2c2a28'; c.fillStyle = '#2c2a28'; c.textAlign = 'center'; c.font = '600 30px Georgia, serif';
        for (let k = 0; k < 100; k++) {
          const a = k / 100 * TAU, r1 = w / 2 - 14, r2 = r1 - (k % 10 === 0 ? 34 : k % 5 === 0 ? 24 : 14);
          c.lineWidth = k % 10 === 0 ? 4 : 2; c.beginPath(); c.moveTo(w / 2 + r1 * Math.sin(a), w / 2 - r1 * Math.cos(a)); c.lineTo(w / 2 + r2 * Math.sin(a), w / 2 - r2 * Math.cos(a)); c.stroke();
          if (k % 10 === 0) c.fillText(String(k), w / 2 + (r2 - 26) * Math.sin(a), w / 2 - (r2 - 26) * Math.cos(a) + 10);
        }
        c.font = '600 24px Georgia, serif'; c.fillText('0.01 mm', w / 2, w / 2 + 70);
      });
      add(gauge, new T.CircleGeometry(0.42, 48), mat(0xffffff, { map: dial }), 0, 0.35, 0.065, false);
      const hand = new T.Group(); gauge.add(hand); hand.position.set(0, 0.35, 0.08);
      add(hand, box(0.018, 0.36, 0.01), mat(0xc0392b), 0, 0.15, 0, false);
      const small = new T.Group(); gauge.add(small); small.position.set(0, 0.2, 0.075);
      add(small, new T.CircleGeometry(0.09, 24), mat(0xeeeae0), 0, 0, -0.002, false);
      add(small, box(0.012, 0.08, 0.008), mat(0x2c2a28), 0, 0.035, 0, false);
      const L = { list: labelOf(true, 0), gauge: labelOf(false, 0.6) }; L.list.keep = true;
      let tRod = ROOM, trace = [[0, 0]], logged = '';
      const metal = () => EXPAND[ctx.values.metal] || EXPAND.iron;
      const grown = (m, dT) => m.a * 1e-6 * EXP_L * dT * 1000;   // mm
      // the growth against the change of temperature as the rod warms; (advanced) the six materials' lines with it
      ctx.pictures.growth = {
        key: () => [ctx.values.metal, ctx.advanced, trace.length, ...(trace[trace.length - 1] || [])].join('/'),
        paint(gr, w, h, size) {
          const left = size * 3.2, right = w - (ctx.advanced ? Math.max(...Object.values(EXPAND).map((m) => gr.measureText(m.name).width), gr.measureText('철·콘크리트').width) + size * 0.6 : size * 1.2), top = size * 1.4, bottom = h - size * 2.6, X = 80, Y = 2.5;
          const px = (x) => left + x / X * (right - left), py = (y) => bottom - y / Y * (bottom - top);
          readAxes(gr, { left, right, top, bottom, x0: 0, x1: X, y0: 0, y1: Y, px, py, xName: '(℃)', xTicks: [0, X], read: { y: (y) => `${fix(y, 3)} mm` } });
          gr.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gr.lineWidth = 1.2;
          gr.beginPath(); gr.moveTo(left, top - size * 0.4); gr.lineTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText('늘어난 길이 ΔL (mm)', 0, size * 0.75);
          gr.textAlign = 'right'; gr.fillText('막대의 온도 변화 ΔT (℃)', w - size * 0.2, h - size * 0.45);
          for (let k = 0; k <= 4; k++) { gr.textAlign = 'center'; gr.fillText(String(k * 20), px(k * 20), bottom + size * 0.95); }
          gr.textAlign = 'right'; for (const y of [0, 1, 2]) gr.fillText(String(y), left - size * 0.2, py(y) + size * 0.3);
          if (ctx.advanced) {
            // the other materials' lines, faint; the names at the right, one for each α (iron and concrete share one), kept apart
            for (const [id, m] of Object.entries(EXPAND)) if (id !== ctx.values.metal) {
              gr.strokeStyle = 'rgba(243, 238, 223, 0.35)'; gr.lineWidth = 1.2; gr.beginPath(); gr.moveTo(px(0), py(0)); gr.lineTo(px(X), py(grown(m, X))); gr.stroke();
              readLine(gr, [[0, 0], [X, grown(m, X)]], px, py, undefined, 'rgba(243, 238, 223, 0.7)', null, true);   // (another material's line: written only when it is the one pressed)
            }
            const groups = [...new Set(Object.values(EXPAND).map((m) => m.a))].map((a) => {
              const ids = Object.keys(EXPAND).filter((id) => EXPAND[id].a === a);
              return { y: py(grown({ a }, X)) + size * 0.3, name: ids.map((id) => EXPAND[id].name).join('·'), mine: ids.includes(ctx.values.metal) };
            }).sort((p, q) => p.y - q.y);
            groups.forEach((o, k) => { if (k) o.y = Math.max(o.y, groups[k - 1].y + size * 1.05); });
            const over = groups[groups.length - 1].y - (bottom + size * 0.3); if (over > 0) groups.forEach((o) => { o.y -= over; });
            gr.textAlign = 'left';
            for (const o of groups) { gr.fillStyle = o.mine ? GOLD : 'rgba(243, 238, 223, 0.7)'; gr.fillText(o.name, right + size * 0.3, o.y); }
          }
          gr.strokeStyle = GOLD; gr.lineWidth = 2.2; gr.beginPath();
          trace.forEach(([x, y], k) => (k ? gr.lineTo(px(x), py(y)) : gr.moveTo(px(x), py(y)))); gr.stroke(); readLine(gr, trace, px, py, undefined, GOLD);
          const [lx, ly] = trace[trace.length - 1]; gr.fillStyle = GOLD; gr.beginPath(); gr.arc(px(lx), py(ly), size * 0.25, 0, TAU); gr.fill(); readDot(gr, px(lx), py(ly));
        },
      };
      // (the rod has come to the water's temperature) a row of the record table, the gauge read to 0.001 mm
      function log() {
        const m = metal(), dT = tRod - ROOM, key = `${ctx.values.metal}/${ctx.values.water}`;
        if (Math.abs(Number(ctx.values.water) - tRod) > 0.05 || Math.abs(dT) < 1 || key === logged) return;
        logged = key;
        const dT0 = Number(ctx.values.water) - ROOM, read = Number(fix(grown(m, dT0), 3));   // (rounded as the list is)
        ctx.tables.expLog.add([m.name, String(dT0), read.toFixed(3), fix(read / (EXP_L * 1000 * dT0) * 1e6, 1)]);
      }
      return {
        g, labels: Object.values(L),
        toStart() { tRod = ROOM; trace = [[0, 0]]; logged = ''; ctx.seek(0); moved = true; },
        advance(dt) {
          const tw = Number(ctx.values.water) || ROOM; tRod += (tw - tRod) * (1 - Math.exp(-dt / 1.2));
          const last = trace[trace.length - 1], dT = tRod - ROOM;
          if (Math.abs(dT - last[0]) > 0.2) { trace.push([dT, grown(metal(), dT)]); if (trace.length > 500) trace.shift(); }
          log(); moved = true;
          // (at the water's temperature: nothing more to come, the clock stops too)
          if (Math.abs(tw - tRod) < 0.05) { tRod = tw; trace.push([tw - ROOM, grown(metal(), tw - ROOM)]); ctx.setPlaying(false); }
        },
        draw() {
          const v = ctx.values, m = metal(), tw = Number(v.water) || ROOM, dL = grown(m, tRod - ROOM);
          rodM.color.setHex(m.color);
          rod.scale.y = LU; rod.position.x = 0;   // (the growth, at most 2.3 mm, cannot be seen at this size: the gauge shows it)
          waterM.color.setRGB(...heatRGB((tw - ROOM) / 80)); waterM.opacity = 0.18 + 0.2 * (tw - ROOM) / 80;
          hand.rotation.z = -(dL % 1) * TAU; small.rotation.z = -Math.floor(dL + 1e-9) / 10 * TAU;
          const c = cv.getContext('2d'); c.fillStyle = '#1c2026'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd38a'; c.font = '700 56px Georgia, serif'; c.textAlign = 'center'; c.fillText(`${tw} ℃`, 128, 86); tex.needsUpdate = true;
          name(L.gauge, true, new T.Vector3(LU / 2 + 0.95, Y + 1.6, 0), '다이얼 게이지');
          const lines = [`<b>${m.name}</b> 막대 (선팽창 계수 α = ${m.a} × 10⁻⁶ /K)`, `처음 길이 L = ${EXP_L} m (${ROOM} ℃)`, `막대의 온도 ${fix(tRod, 1)} ℃ (ΔT = ${fix(tRod - ROOM, 1)} ℃)`,
            `늘어난 길이 ΔL = αLΔT = <b>${fix(dL, 3)} mm</b>`];
          name(L.list, !!v.numbers, new T.Vector3(0, tall() ? 3.4 : 2.6, 0), lines.join('<br>'));
        },
        frame() { view.look(tall() ? (ctx.view.kind === 'fixed' ? { target: [3.2, 1.0, 0], r: 19 } : { target: [2.6, 1.1, 0.4], r: 19, theta: 0.75, phi: 1.15 }) : { target: [-0.3, 1.2, 0], r: 16, theta: 0, phi: 1.2 }); },
        state: () => ({ tRod }),
      };
    })();
    function M_STEEL() { return mat(0x9aa0a8, { roughness: 0.5, metalness: 0.4 }); }

    // ================= scene 2: convection =================
    const conv = (() => {
      const g = new T.Group(); world.add(g);
      const W = NX * CELL, H = NY * CELL, { x0, y0, d } = TANK;
      // the tank on two legs (the plate slides under it), glass walls, the water
      for (const x of [x0 + 0.15, x0 + W - 0.15]) add(g, box(0.3, y0, d + 0.2), mat(0x6f6a60), x, y0 / 2, 0);
      add(g, box(W + 0.1, 0.05, d + 0.1), glass, 0, y0 - 0.025, 0, false, false);
      for (const z of [-d / 2, d / 2]) add(g, box(W + 0.1, H + 0.3, 0.03), glass, 0, y0 + (H + 0.3) / 2, z, false, false);
      for (const x of [x0 - 0.04, x0 + W + 0.04]) add(g, box(0.03, H + 0.3, d), glass, x, y0 + (H + 0.3) / 2, 0, false, false);
      const cv = document.createElement('canvas'); cv.width = NX; cv.height = NY;
      const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.LinearFilter;
      const waterMat = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false });
      add(g, new T.PlaneGeometry(W, H), waterMat, 0, y0 + H / 2, -d / 2 + 0.02, false, false);
      const tint = add(g, box(W, H, d - 0.04), new T.MeshStandardMaterial({ color: 0x8cc2ea, transparent: true, opacity: 0.12, depthWrite: false }), 0, y0 + H / 2, 0, false, false);
      // the heating plate: under the tank or lying on the water
      const plate = new T.Group(); g.add(plate);
      add(plate, box(1.3, 0.08, d + 0.1), mat(0xd2604e), 0, 0, 0);
      add(plate, box(1.4, 0.14, d + 0.2), mat(0x3a3f47), 0, -0.1, 0);
      const SLOTS = { bottom: y0 - 0.12, top: y0 + H + 0.11, off: y0 + H + 1.4 };
      // the water's particles (drawn large and few) and two thermometers
      const dots = new T.InstancedMesh(new T.SphereGeometry(0.045, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), TRACERS); dots.frustumCulled = false; g.add(dots);
      const goldDot = add(g, new T.SphereGeometry(0.07, 14, 10), new T.MeshBasicMaterial({ color: 0xffd25a }), 0, 0, 0, false);
      const trail = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffd25a })); g.add(trail);
      const PROBE = { top: [8, NY - 4], bottom: [8, 3] };
      for (const [, [i, j]] of Object.entries(PROBE)) { add(g, cyl(0.025, 0.025, H - j * CELL + 0.4, 8), mat(0xeeeeee), x0 + i * CELL, y0 + j * CELL + (H - j * CELL + 0.4) / 2, 0.1, false); add(g, new T.SphereGeometry(0.05, 10, 8), mat(0xc0392b), x0 + i * CELL, y0 + j * CELL, 0.1, false); }
      // (advanced) the flow's arrows, on the front glass: 12 × 8 places, the length in proportion to the speed
      const VA = []; for (let b = 0; b < 8; b++) for (let a = 0; a < 12; a++) VA.push([2 + 4 * a, 2 + 4 * b]);
      const shaftGeo = new T.PlaneGeometry(1, 0.035); shaftGeo.translate(0.5, 0, 0);
      const head = new T.Shape(); head.moveTo(0, 0.05); head.lineTo(0.1, 0); head.lineTo(0, -0.05); head.closePath();
      const velMat = new T.MeshBasicMaterial({ color: 0x1b2230, side: T.DoubleSide });
      const shafts = new T.InstancedMesh(shaftGeo, velMat, VA.length), heads = new T.InstancedMesh(new T.ShapeGeometry(head), velMat, VA.length);
      for (const m of [shafts, heads]) { m.frustumCulled = false; g.add(m); }
      const L = { list: labelOf(true, 0), plate: labelOf(false, 0.25), top: labelOf(false, 0), bottom: labelOf(false, 0) }; L.list.keep = true;

      const N = NX * NY, idx = (i, j) => j * NX + i;
      const Tm = new Float32Array(N), Wv = new Float32Array(N), Ps = new Float32Array(N), U = new Float32Array(N), V = new Float32Array(N), tmp = new Float32Array(N);
      const px = new Float32Array(TRACERS), py = new Float32Array(TRACERS);
      let tModel = 0, path = [], plateY = SLOTS.bottom, held = false, gold = 0, stopAt = null, changed = false, guessed = false;   // (guessed: a guess had been made when the run began)
      // the plate's temperature (the advanced mode chooses it; else 60 ℃), and as the model's 0 to 1
      const plateT = () => (ctx.advanced ? Number(ctx.values.pt) || 60 : 60), plateQ = () => (plateT() - ROOM) / 40;
      const zOf = (k) => ((k * 37) % 11 - 5) / 5 * (d / 2 - 0.08);   // (the particles spread through the tank's depth)
      function sample(F, x, y) {
        x = Math.max(0, Math.min(NX - 1.001, x)); y = Math.max(0, Math.min(NY - 1.001, y));
        const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
        return (F[idx(i, j)] * (1 - fx) + F[idx(i + 1, j)] * fx) * (1 - fy) + (F[idx(i, j + 1)] * (1 - fx) + F[idx(i + 1, j + 1)] * fx) * fy;
      }
      function carry(F, dt) { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = idx(i, j); tmp[k] = sample(F, i - U[k] * dt, j - V[k] * dt); } F.set(tmp); }
      function spread(F, c, dt) {
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = idx(i, j), l = i > 0 ? F[k - 1] : F[k], r = i < NX - 1 ? F[k + 1] : F[k], dn = j > 0 ? F[k - NX] : F[k], up = j < NY - 1 ? F[k + NX] : F[k];
          tmp[k] = F[k] + c * dt * (l + r + dn + up - 4 * F[k]);
        }
        F.set(tmp);
      }
      const where = () => (held ? 'off' : ctx.values.place);
      function step(dt) {
        const at = where(), gel = !!ctx.values.gel, q = plateQ();
        // the plate brings the water next to it towards its own temperature (1: 60 ℃); the surface gives a little to the air
        if (at !== 'off') for (let i = HEAT[0]; i < HEAT[1]; i++) for (const j of at === 'bottom' ? [0, 1] : [NY - 1, NY - 2]) { const k = idx(i, j); Tm[k] += SOURCE * dt * (q - Tm[k]); }
        for (let i = 0; i < NX; i++) { const k = idx(i, NY - 1); if (at !== 'top' || i < HEAT[0] || i >= HEAT[1]) Tm[k] -= Tm[k] * COOL * dt; }
        if (!gel) carry(Tm, dt);
        spread(Tm, KAPPA, dt);
        if (gel) { Wv.fill(0); U.fill(0); V.fill(0); return; }
        carry(Wv, dt); spread(Wv, NU, dt);
        for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = idx(i, j); Wv[k] += dt * BUOY * (Tm[k + 1] - Tm[k - 1]) / 2; }
        for (let i = 0; i < NX; i++) { Wv[idx(i, 0)] = 0; Wv[idx(i, NY - 1)] = 0; }
        for (let j = 0; j < NY; j++) { Wv[idx(0, j)] = 0; Wv[idx(NX - 1, j)] = 0; }
        for (let it = 0; it < 30; it++) for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = idx(i, j); Ps[k] += 1.7 * ((Ps[k - 1] + Ps[k + 1] + Ps[k - NX] + Ps[k + NX] + Wv[k]) / 4 - Ps[k]); }
        for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = idx(i, j); U[k] = (Ps[k + NX] - Ps[k - NX]) / 2; V[k] = -(Ps[k + 1] - Ps[k - 1]) / 2; }
      }
      const tempAt = (x, y) => T_OF(sample(Tm, x, y));
      function toStart() {
        Tm.fill(0); Wv.fill(0); Ps.fill(0); U.fill(0); V.fill(0); tModel = 0; stopAt = null; changed = false;
        let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let k = 0; k < TRACERS; k++) { px[k] = 1 + rnd() * (NX - 3); py[k] = 1 + rnd() * (NY - 3); }
        gold = 0; px[0] = HEAT[0] + 2; py[0] = 3; path = [];
        for (const q of ['top', 'bottom']) ctx.traces[q].clear();
        recordT(true); ctx.seek(0); moved = true;
      }
      function recordT(gap = false) { ctx.traces.top.add(tModel, tempAt(...PROBE.top), gap); ctx.traces.bottom.add(tModel, tempAt(...PROBE.bottom), gap); }
      function advance(dt) {
        if (stopAt !== null) dt = Math.min(dt, stopAt - tModel);   // (the 20 seconds' play ends on the 20 seconds)
        if (dt <= 1e-9) { stopAt = null; ctx.setPlaying(false); return; }
        if (tModel <= 0) guessed = Boolean(ctx.values.guess);
        const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
        for (let s = 0; s < n; s++) step(h);
        for (let k = 0; k < TRACERS; k++) {
          px[k] = Math.max(0.3, Math.min(NX - 1.3, px[k] + sample(U, px[k], py[k]) * dt + (Math.random() - 0.5) * 0.15));
          py[k] = Math.max(0.3, Math.min(NY - 1.3, py[k] + sample(V, px[k], py[k]) * dt + (Math.random() - 0.5) * 0.15));
        }
        path.push([px[gold], py[gold]]); if (path.length > 400) path.shift();
        tModel += dt; recordT(); moved = true;
        if (stopAt !== null && tModel >= stopAt - 1e-9) { stopAt = null; ctx.seek(tModel); ctx.setPlaying(false); }
      }
      function run20() { stopAt = tModel + 20; ctx.setPlaying(true); }
      // (a stop) a row of the record table, unless the same as the last; not for a run whose plate or water was changed on the way
      function log() {
        if (tModel <= 0 || changed) return;
        const v = ctx.values, at = where();
        if (at === 'top' && tModel >= 20 - 1e-9 && tempAt(...PROBE.bottom) - ROOM < 0.5 && guessed && v.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
        const row = [at === 'bottom' ? '수조 아래' : at === 'top' ? '수조 위' : '치움', v.gel ? '굳힘' : '흐름', String(plateT()),
          fix(tModel, 1), fix(tempAt(...PROBE.top), 1), fix(tempAt(...PROBE.bottom), 1)];
        const rows = ctx.tables.convLog?.rows, last = rows && rows[rows.length - 1];
        if (!last || last.join() !== row.join()) ctx.tables.convLog.add(row);
      }
      const touched = () => { if (tModel > 0) changed = true; };
      // (advanced) the temperature at each height, the tank's width averaged
      const rowT = () => Array.from({ length: NY }, (_, j) => { let sum = 0; for (let i = 0; i < NX; i++) sum += Tm[idx(i, j)]; return T_OF(sum / NX); });
      ctx.pictures.column = {
        key: () => rowT().map((x) => x.toFixed(1)).join('/'),
        paint(gr, w, h, size) {
          const ts = rowT(), left = size * 3.2, right = w - size * 1.4, top = size * 1.8, bottom = h - size * 2.6;
          const px = (t) => left + (t - ROOM) / 40 * (right - left), py = (j) => bottom - (j + 0.5) / NY * (bottom - top);
          readAxes(gr, { left, right, top, bottom, x0: ROOM, x1: ROOM + 40, y0: 0, y1: NY, px, py, xName: '(℃)', yName: '(cm)', xTicks: [ROOM], yTicks: [10], upright: true });   // (the height in cm: a row is 1 cm; read at a height — the mark stays there as the water warms)
          gr.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gr.lineWidth = 1.2;
          gr.beginPath(); gr.moveTo(left, top - size * 0.4); gr.lineTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText('바닥에서 잰 높이 (cm)', 0, size * 0.75);
          gr.textAlign = 'right'; gr.fillText('그 높이에서 물의 평균 온도 (℃)', w - size * 0.2, h - size * 0.45);
          for (let k = 0; k <= 4; k++) { gr.textAlign = 'center'; gr.fillText(String(ROOM + 10 * k), px(ROOM + 10 * k), bottom + size * 0.95); }
          gr.textAlign = 'right'; for (const y of [10, 20, 30]) gr.fillText(String(y), left - size * 0.2, bottom - y / NY * (bottom - top) + size * 0.3);
          gr.strokeStyle = GOLD; gr.lineWidth = 2; gr.beginPath();
          ts.forEach((t, j) => { if (j) gr.lineTo(px(t), py(j)); else gr.moveTo(px(t), py(j)); }); gr.stroke(); readLine(gr, ts.map((t, j) => [t, j]), px, py, undefined, GOLD);
        },
      };
      const world2 = (x, y, z = 0) => new T.Vector3(x0 + x * CELL, y0 + y * CELL, z);
      function draw() {
        const v = ctx.values, hue = !!v.hue;
        // the water's colour: its temperature
        const c = cv.getContext('2d'), img = c.createImageData(NX, NY);
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const q = Tm[idx(i, j)], rgb = heatRGB(q), o = 4 * ((NY - 1 - j) * NX + i);
          img.data[o] = rgb[0] * 255; img.data[o + 1] = rgb[1] * 255; img.data[o + 2] = rgb[2] * 255; img.data[o + 3] = 255;
        }
        c.putImageData(img, 0, 0); tex.needsUpdate = true; waterMat.visible = hue; tint.visible = !hue;
        const mtx = new T.Matrix4(), col = new T.Color();
        for (let k = 0; k < TRACERS; k++) {
          const ph = performance.now() / 1000 * 9 + k;   // (the particles' own random shake, small)
          mtx.identity().setPosition(world2(px[k] + 0.12 * Math.sin(ph), py[k] + 0.12 * Math.cos(1.3 * ph), zOf(k)));
          dots.setMatrixAt(k, mtx); col.setRGB(...heatRGB(sample(Tm, px[k], py[k]))).lerp(new T.Color(1, 1, 1), 0.35); dots.setColorAt(k, col);
        }
        dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
        goldDot.position.copy(world2(px[gold], py[gold], d / 2 - 0.05));
        // (advanced) the flow's arrows, dark (the particles are light); one shorter than LEAST drawn whole, made smaller
        const velOn = ctx.advanced && !!v.vel && !v.gel, rot = new T.Quaternion(), sc = new T.Vector3(), zA = new T.Vector3(0, 0, 1), LEAST = 0.2;
        let any = false;
        VA.forEach(([i, j], n) => {
          const u = U[idx(i, j)], w = V[idx(i, j)], len = Math.hypot(u, w) * VEL_K, show = velOn && len > 0.03;
          if (show) any = true;
          const f = show ? Math.min(1, len / LEAST) : 0, body = Math.max(len / Math.max(f, 1e-9), LEAST) - 0.1;   // (the drawn arrow, before it is made smaller)
          const a = Math.atan2(w, u), dir = new T.Vector3(Math.cos(a), Math.sin(a), 0), p = world2(i, j, d / 2 + 0.035).addScaledVector(dir, -len / 2);
          rot.setFromAxisAngle(zA, a);
          shafts.setMatrixAt(n, mtx.compose(p, rot, sc.set(body * f, f, 1)));
          heads.setMatrixAt(n, mtx.compose(p.clone().addScaledVector(dir, body * f), rot, sc.set(f, f, 1)));
        });
        shafts.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
        ctx.key(velOn && any ? [{ color: '#1b2230', edge: '#e8e2d0', name: '물이 흐르는 방향과 빠르기' }] : []);
        trail.geometry.setFromPoints(path.map(([x, y]) => world2(x, y, d / 2 - 0.05)));
        if (!held) plateY = SLOTS[v.place] ?? SLOTS.bottom;
        plate.position.set(0, plateY, 0);
        name(L.plate, true, new T.Vector3(0, plateY + (where() === 'bottom' ? -0.45 : 0.15), 0), where() === 'off' ? '가열판 (끌어서 수조에 대기)' : `가열판 (${plateT()} ℃)`);
        L.plate.wantShift = where() === 'bottom' ? -0.05 : 0.25;
        for (const q of ['top', 'bottom']) { const [i, j] = PROBE[q]; name(L[q], !!v.numbers, world2(i - 2.2, j), `${fix(tempAt(i, j), 1)} ℃`); }
        // (a phone held sideways: the plate's place and the colours left to the menu, the list on the left under the title)
        // (an upright phone with little height, in the advanced mode: the same left out, the density line being one more)
        const tTop = tempAt(...PROBE.top), tBottom = tempAt(...PROBE.bottom), sq = squat() && !tall(), tight = sq || (short() && ctx.advanced);
        const lines = [tight ? '' : `가열판: ${where() === 'bottom' ? '수조 아래' : where() === 'top' ? '수조 위' : '치움'}${v.gel ? ' · 물을 굳힘' : ''}`,
          `위쪽 온도계 ${fix(tTop, 1)} ℃, 아래쪽 온도계 ${fix(tBottom, 1)} ℃`,
          ctx.advanced ? `그 자리 물의 밀도: 위쪽 ${fix(rhoWater(tTop), 1)}, 아래쪽 ${fix(rhoWater(tBottom), 1)} kg/m³` : '',
          `금색 입자: 물 입자 하나의 움직임${tight ? '' : ' (다른 입자를 누르면 바뀜)'}`,
          hue && !tight ? '물의 색: 온도 (파랑 20 ℃ → 빨강 60 ℃)' : ''];
        name(L.list, !!v.numbers, new T.Vector3(tall() ? 0 : 4.6, tall() ? y0 + H + 2.2 : y0 + H - 0.3, 0), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (sq && v.numbers) pin(L.list, 16, 10, new T.Vector3(0, y0 + H / 2, 0));
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, moving: () => true, run20, log, touched,
        handles: () => [plate],
        grip: () => ({ kind: 'plate' }),
        // a water particle pressed: it becomes the gold one (the nearest to the pointer's ray, within a few cm)
        pickMore(ray) {
          let best = null, most = 0.15 ** 2;
          for (let k = 0; k < TRACERS; k++) { const e = ray.distanceSqToPoint(world2(px[k], py[k], zOf(k))); if (e < most) { most = e; best = k; } }
          return best === null ? null : { kind: 'dot', k: best };
        },
        drag(grip, ray) { if (grip.kind !== 'plate' || ctx.locked.has('place')) return; const s = along(ray, new T.Vector3(0, 0, 0), UP); if (s === null) return; held = true; plateY = Math.min(SLOTS.off, Math.max(SLOTS.bottom, s)); moved = true; },
        drop(grip) {
          if (grip.kind === 'dot') { gold = grip.k; path = []; moved = true; return; }
          if (!held) return;   // (the place locked: the plate was not moved)
          held = false;
          const near = Object.entries(SLOTS).sort((a, b) => Math.abs(a[1] - plateY) - Math.abs(b[1] - plateY))[0][0];
          if (near !== ctx.values.place) ctx.set('place', near);
          if (near !== 'off') ctx.setPlaying(true);
          moved = true;
        },
        frame() { view.look(tall() ? { target: [-0.3, 2.6, 0], r: 15, theta: 0, phi: 1.35 } : { target: [1.3, 2.1, 0], r: 11.5, theta: 0, phi: 1.35 }); },
        state: () => ({ tModel, gold, top: tempAt(...PROBE.top), bottom: tempAt(...PROBE.bottom), vmax: Math.max(...U.map((u, k) => Math.hypot(u, V[k]))) }),
      };
    })();

    // ================= scene 3: radiation =================
    const rad = (() => {
      const g = new T.Group(); world.add(g);
      // the bell jar on its plate, the pump's hose
      add(g, cyl(2.15, 2.25, 0.12, 64), mat(0x3a3f47), -0.1, 0.06, 0);
      const dome = new T.Mesh(new T.SphereGeometry(2.05, 48, 24, 0, TAU, 0, Math.PI / 2), glass); dome.position.set(-0.1, 0.12, 0); g.add(dome);
      add(g, cyl(0.06, 0.06, 1.6, 10), mat(0x3a3f47), 2.7, 0.1, -0.9).rotation.z = Math.PI / 2;
      add(g, kit.roundedBox(0.9, 0.7, 0.7, 0.06), mat(0x5d6b7a), 3.9, 0.35, -0.9);
      // two disks on stands, facing each other along x: the heater (wires at the back) and the receiver (a thermometer)
      function disk(color) {
        const s = new T.Group(); g.add(s);
        add(s, cyl(0.04, 0.06, RAD_Y - 0.12, 10), mat(0x6f6a60), 0, (RAD_Y - 0.12) / 2 + 0.12, 0);
        const m = new T.MeshStandardMaterial({ color, roughness: 0.9, emissive: 0x000000 });
        const face = add(s, cyl(DISK_R * 10, DISK_R * 10, 0.04, 40), m, 0, RAD_Y, 0); face.rotation.z = Math.PI / 2;
        s.userData.mat = m; s.userData.face = face; return s;
      }
      const heater = disk(0x2a2a2a), receiver = disk(0x222222);
      add(heater, cyl(0.015, 0.015, 0.8, 6), mat(0xb87333), -0.4, RAD_Y - 0.3, 0).rotation.z = 1.1;
      add(receiver, cyl(0.02, 0.02, 0.4, 6), mat(0xeeeeee), 0.25, RAD_Y + 0.25, 0).rotation.z = -0.8;
      receiver.position.x = RX;
      const AR = { out: arrowOf(g, 0xe0702f, 0.03), back: arrowOf(g, 0x8a4fc4, 0.03), air: arrowOf(g, 0x4f86c8, 0.03) };
      const ARCSS = { out: '#e0702f', back: '#8a4fc4', air: '#4f86c8' };
      // the waves: short wiggles that go across, from either disk to the other
      const WAVE_N = 60, wiggle = []; for (let k = 0; k <= 30; k++) wiggle.push(new T.Vector3(k / 30 * 0.3, 0.04 * Math.sin(k / 30 * 2.5 * TAU), 0));
      const waveGeo = new T.TubeGeometry(new T.CatmullRomCurve3(wiggle), 40, 0.01, 5, false);
      const waveMats = { h: new T.MeshBasicMaterial({ color: 0xc0504a }), r: new T.MeshBasicMaterial({ color: 0xc0504a }) };
      const waves = Array.from({ length: WAVE_N }, () => { const w = new T.Mesh(waveGeo, waveMats.h); w.visible = false; g.add(w); return { w, live: false }; });
      const L = { list: labelOf(true, 0), heater: labelOf(false, -1e-6), receiver: labelOf(false, -1e-6) }; L.list.keep = true;
      let Tr = ROOM + 273.15, tReal = 0, record = [], recGap = 0, due = { h: 0, r: 0 };
      const gapM = () => (Number(ctx.values.gap) || 5) / 100;
      const Th = () => (Number(ctx.values.th) || ROOM) + 273.15;
      const T0 = ROOM + 273.15;
      // the receiver's face: black (1), or (advanced) a mirror, which takes in and gives out a tenth as much
      const eps = () => (ctx.advanced && ctx.values.face === 'mirror' ? MIRROR : 1);
      function flows() {   // W, now (fromHeater, fromRoom: what reaches the receiver; it takes in eps of it)
        const F = viewFactor(gapM()), hasAir = ctx.values.air !== 'vacuum', e = eps();
        const fromHeater = F * SIGMA * Th() ** 4 * DISK_A, fromRoom = (2 - F) * SIGMA * T0 ** 4 * DISK_A, absorbed = e * (fromHeater + fromRoom);
        const out = e * 2 * SIGMA * Tr ** 4 * DISK_A, toHeater = e * F * SIGMA * Tr ** 4 * DISK_A, air = hasAir ? H_AIR * 2 * DISK_A * (Tr - T0) : 0;
        return { F, e, fromHeater, fromRoom, absorbed, out, toHeater, air, net: absorbed - out - air };
      }
      // (advanced) the run before stays on the graph, grey, to set the next against (a black face and a mirror)
      let prev = null;
      ctx.pictures.heatR = plotPicture(() => [...(ctx.advanced && prev ? [{ name: '앞의 실행', color: '#9a968c', pts: prev }] : []), { name: '받는 판', color: GOLD, pts: record }], '받는 판의 온도', '℃', (y) => `${fix(y, 1)} ℃`);
      function toStart() {
        if (ctx.advanced && record.length > 2) prev = record;
        Tr = T0; tReal = 0; record = [[0, ROOM]]; recGap = 0; waves.forEach((o) => { o.live = false; o.w.visible = false; }); ctx.seek(0); moved = true;
      }
      // (advanced) the two disks' spectra: what each gives out for each μm of wavelength, 0 to 30 μm, on one scale
      const HEATER_CSS = '#e0702f', RECEIVER_CSS = '#b98be0';
      function axes(gr, left, right, top, bottom, size, yName, xName, w, h) {
        gr.strokeStyle = 'rgba(243, 238, 223, 0.5)'; gr.lineWidth = 1.2;
        gr.beginPath(); gr.moveTo(left, top - size * 0.4); gr.lineTo(left, bottom); gr.lineTo(right, bottom); gr.stroke();
        gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText(yName, 0, size * 0.75);
        gr.textAlign = 'right'; gr.fillText(xName, w - size * 0.2, h - size * 0.45);
      }
      // the visible light's band on the wavelength axis, in its colours
      function rainbow(gr, x1, x2, bottom, size) {
        const grad = gr.createLinearGradient(x1, 0, x2, 0);
        [[0, '#7a3cff'], [0.2, '#2f6bff'], [0.4, '#2fc46b'], [0.6, '#f0e040'], [0.8, '#ff8a2a'], [1, '#e8282a']].forEach(([f, c]) => grad.addColorStop(f, c));
        gr.fillStyle = grad; gr.fillRect(x1, bottom - size * 0.5, Math.max(2, x2 - x1), size * 0.5);
      }
      function curve(gr, f, px, py, color, fill, bottom) {
        gr.beginPath(); let first = true;
        for (const [l, y] of f) { if (first) { gr.moveTo(px(l), py(y)); first = false; } else gr.lineTo(px(l), py(y)); }
        if (fill) { gr.save(); gr.lineTo(px(f[f.length - 1][0]), bottom); gr.lineTo(px(f[0][0]), bottom); gr.closePath(); gr.fillStyle = fill; gr.fill(); gr.restore(); gr.beginPath(); first = true; for (const [l, y] of f) { if (first) { gr.moveTo(px(l), py(y)); first = false; } else gr.lineTo(px(l), py(y)); } }
        gr.strokeStyle = color; gr.lineWidth = 2; gr.stroke();
      }
      function peakMark(gr, x, y, top, bottom, color, text, size) {
        gr.save(); gr.setLineDash([4, 4]); gr.strokeStyle = color; gr.lineWidth = 1.2; gr.beginPath(); gr.moveTo(x, bottom); gr.lineTo(x, y); gr.stroke(); gr.restore();
        gr.fillStyle = color; gr.textAlign = 'left'; gr.fillText(text, x + size * 0.3, Math.max(top + size * 0.8, y - size * 0.3));
      }
      ctx.pictures.spectrum = {
        key: () => `${Th().toFixed(0)}/${Tr.toFixed(1)}/${eps()}`,
        paint(gr, w, h, size) {
          const left = size * 3.4, right = w - size * 0.8, top = size * 3.2, bottom = h - size * 2.6, L_MAX = 30, e = eps();
          const lines = [[Th(), 1, HEATER_CSS, `열판 ${fix(Th() - 273.15, 0)} ℃`], [Tr, e, RECEIVER_CSS, `받는 판 ${fix(Tr - 273.15, 1)} ℃`]];
          const nice = (x) => { const k = 10 ** Math.floor(Math.log10(x || 1)), m = x / k; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * k; };
          const yTop = nice(Math.max(...lines.map(([TK, f]) => f * planck(WIEN / TK, TK))) * 1.05);
          const px = (l) => left + l / L_MAX * (right - left), py = (y) => bottom - y / yTop * (bottom - top);
          axes(gr, left, right, top, bottom, size, '판 1 m²가 1초에 내는 복사 에너지 (W/m²·μm)', '파장 (μm)', w, h);
          readAxes(gr, { left, right, top, bottom, x0: 0, x1: L_MAX, y0: 0, y1: yTop, px, py, xName: '파장', read: { x: (l) => `${fix(l, 2)} μm`, y: (y) => `${sig(y)} W/m²·μm` } });
          for (let k = 0; k <= 6; k++) { gr.textAlign = 'center'; gr.fillText(String(5 * k), px(5 * k), bottom + size * 0.95); }
          gr.textAlign = 'right'; for (let k = 0; k <= 2; k++) gr.fillText(sig(yTop * k / 2, 2), left - size * 0.2, py(yTop * k / 2) + size * 0.3);
          rainbow(gr, px(0.38), px(0.78), bottom, size);
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText('↑ 가시광선', px(0.2), h - size * 0.45);
          let nx = left + size * 0.4;
          for (const [TK, f, color, label] of lines) {
            const pts = []; for (let l = 0.1; l <= L_MAX; l += 0.05) pts.push([l, f * planck(l, TK)]);
            curve(gr, pts, px, py, color, color === HEATER_CSS ? 'rgba(224, 112, 47, 0.16)' : 'rgba(185, 139, 224, 0.16)', bottom);
            // a curve too low to see its shape: drawn again, dashed, so many times taller (its real one stays)
            // (to half the taller curve's height, so the two tops and their wavelengths stay apart)
            const lm = WIEN / TK, most = f * planck(lm, TK), tallest = Math.max(...lines.map(([K, g]) => g * planck(WIEN / K, K)));
            const mag = most < 0.1 * tallest ? [1000, 500, 200, 100, 50, 20, 10, 5, 2].find((m) => most * m <= 0.5 * tallest) || 1 : 1;
            if (mag > 1) {
              gr.save(); gr.setLineDash([5, 4]); curve(gr, pts.map(([l, y]) => [l, y * mag]), px, py, color, null, bottom); gr.restore();
              if (gr.reading) readLine(gr, pts.map(([l, y]) => [l, y * mag]), px, py, (y, say) => say(y / mag), color, [5, 4]);   // (read on the taller copy, by its real value)
              gr.fillStyle = color; gr.textAlign = 'right'; gr.fillText(`점선: ${mag}배로 키움`, right, top + size * 0.2);
            }
            else readLine(gr, pts, px, py, undefined, color);
            if (lm <= L_MAX) peakMark(gr, px(lm), py(most * mag), top, bottom, color, `${fix(lm, 2)} μm`, size);
            gr.fillStyle = color; gr.textAlign = 'left'; gr.fillText(label, nx, size * 2.0); nx += gr.measureText(label).width + size;
          }
        },
      };
      // (advanced) the Sun's and the Earth's spectra: 0.1 to 100 μm (each tenfold the same width), each curve's top set to 1
      ctx.pictures.sunEarth = {
        key: () => 'sun',
        paint(gr, w, h, size) {
          const left = size * 2.4, right = w - size * 0.8, top = size * 4.4, bottom = h - size * 2.6;
          const px = (l) => left + (Math.log10(l) + 1) / 3 * (right - left), py = (y) => bottom - y * (bottom - top);
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left';
          gr.fillText(`같은 넓이가 1초에 내는 에너지는 태양 표면이 약 ${Math.round((SUN_K / EARTH_K) ** 4 / 1e4)}만 배`, 0, size * 3.2);
          axes(gr, left, right, top, bottom, size, '봉우리를 같은 높이로 맞춘 세기', '파장 (μm)', w, h);
          // (read by pressing: the wavelength only, each tenfold the same width — the height has no scale)
          readAxes(gr, { left, right, top, bottom, x0: -1, x1: 2, y0: 0, y1: 1, px, py, xName: '파장', read: { x: (u) => { const l = 10 ** u; return `${fix(l, l < 1 ? 2 : 1)} μm`; } } });   // (as the peaks are written)
          for (const l of [0.1, 1, 10, 100]) { gr.textAlign = 'center'; gr.fillText(String(l), px(l), bottom + size * 0.95); }
          rainbow(gr, px(0.38), px(0.78), bottom, size);
          gr.fillStyle = '#f3eedf'; gr.textAlign = 'left'; gr.fillText('↑ 가시광선', px(0.38), h - size * 0.45);
          let nx = left + size * 0.4;
          for (const [TK, color, label] of [[SUN_K, '#f0b43c', `태양 표면 (${comma(SUN_K)} K)`], [EARTH_K, '#6fa8e8', `지구 표면 (${EARTH_K} K)`]]) {
            const lm = WIEN / TK, most = planck(lm, TK), pts = [];
            for (let k = 0; k <= 300; k++) { const l = 10 ** (-1 + 3 * k / 300); pts.push([l, planck(l, TK) / most]); }
            curve(gr, pts, px, py, color, null, bottom); readLine(gr, pts, px, py, undefined, color);
            peakMark(gr, px(lm), py(1), top, bottom, color, `${fix(lm, lm < 1 ? 2 : 1)} μm`, size);
            gr.fillStyle = color; gr.textAlign = 'left'; gr.fillText(label, nx, size * 2.0); nx += gr.measureText(label).width + size;
          }
        },
      };
      function advance(dt) {
        const real = dt * RAD_PACE, n = 8, h = real / n;
        for (let s = 0; s < n; s++) Tr += flows().net * h / HEAT_CAP;
        tReal += real; [record, recGap] = noteDown(record, recGap, tReal, Tr - 273.15);
        moved = true;
      }
      let scaleW = 1;   // W for 10 cm of arrow (a step of 1, 2, 5)
      function stepWaves(dt) {
        const f = flows(), gap = gapM() * 10, xh = RX - gap - 0.02, xr = RX - 0.02;
        // as many wiggles a second as the energy each way, on the arrows' scale (6 a second for 10 cm of arrow); a wiggle is
        // 3 cm long, shorter where the disks stand close (else it would be gone as soon as it set out)
        const len = Math.min(0.3, gap * 0.4);
        for (const [side, P] of [['h', f.fromHeater], ['r', f.toHeater]]) {
          due[side] += dt * 6 * P / scaleW;
          while (due[side] >= 1) {
            due[side] -= 1;
            const o = waves.find((one) => !one.live); if (!o) break;
            const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * DISK_R * 10 * 0.8;
            o.live = true; o.side = side; o.x = side === 'h' ? xh + 0.02 : xr - 0.02; o.y = RAD_Y + r * Math.sin(a); o.z = r * Math.cos(a);
            o.w.material = waveMats[side]; o.w.rotation.y = side === 'h' ? 0 : Math.PI; o.w.scale.x = len / 0.3;
          }
        }
        for (const o of waves) {
          if (!o.live) continue;
          o.x += (o.side === 'h' ? 1 : -1) * dt * 0.6;
          if ((o.side === 'h' && o.x > xr - len) || (o.side === 'r' && o.x < xh + len)) { o.live = false; o.w.visible = false; continue; }
          o.w.visible = !!ctx.values.waves; o.w.position.set(o.x, o.y, o.z);
        }
      }
      function glowDisk(s, TK, e = 1) {
        const k = glowLevel(TK) * e, { rgb } = glowOf(TK);
        s.userData.mat.emissive.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k, T.SRGBColorSpace);
        return k;
      }
      function draw(dt = 0) {
        const v = ctx.values, gap = gapM() * 10, f = flows();
        heater.position.x = RX - gap - 0.04;
        const e = f.e, mirror = e < 1, rm = receiver.userData.mat;
        rm.color.setHex(mirror ? 0xe4e8ec : 0x222222); rm.roughness = mirror ? 0.3 : 0.9;
        const kh = glowDisk(heater, Th()), kr = glowDisk(receiver, Tr, e);
        waveMats.h.color.setRGB(...(kh > 0.05 ? glowOf(Th()).rgb : [0.62, 0.32, 0.3]), T.SRGBColorSpace);
        waveMats.r.color.setRGB(...(kr > 0.05 ? glowOf(Tr).rgb : [0.62, 0.32, 0.3]), T.SRGBColorSpace);
        // the arrows, over the disks: what each sends the other, and (with air) what the air takes from the receiver
        const most = Math.max(f.fromHeater, f.toHeater, f.air, 1e-6);
        scaleW = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => most / s <= 1.6) || 1000;
        const on = !!v.arrows, yA = RAD_Y + 0.95;
        setArrow(AR.out, new T.Vector3(heater.position.x, yA + 0.12, 0), new T.Vector3(f.fromHeater / scaleW, 0, 0), on);
        setArrow(AR.back, new T.Vector3(RX, yA - 0.12, 0), new T.Vector3(-f.toHeater / scaleW, 0, 0), on);
        setArrow(AR.air, new T.Vector3(RX + 0.25, RAD_Y + 0.2, 0), new T.Vector3(0, f.air / scaleW, 0), on && f.air > 0);
        ctx.key(on ? [{ color: ARCSS.out, name: '열판 → 받는 판' }, { color: ARCSS.back, name: '받는 판 → 열판' }, ...(f.air > 0 ? [{ color: ARCSS.air, name: '공기로 잃는 열' }] : [])] : []);
        name(L.heater, true, new T.Vector3(heater.position.x - 0.1, RAD_Y - 0.55, 0), `열판 ${Number(v.th)} ℃`);
        name(L.receiver, true, new T.Vector3(RX + 0.1, RAD_Y - 0.55, 0), `받는 판 ${fix(Tr - 273.15, 1)} ℃`);
        beside(L.heater, -1); beside(L.receiver, 1);   // (side by side under the disks: the heater's name on the left of its point, the receiver's on the right)
        const state = Math.abs(f.net) < 0.002 * f.absorbed ? `흡수 = 방출${f.air > 0 ? ' + 공기로 잃는 열' : ''} → 온도가 변하지 않음`
          : f.net > 0 ? '흡수한 에너지가 더 많음 → 온도가 올라감' : `${f.air > 0 ? '내보내고 잃는' : '내보내는'} 에너지가 더 많음 → 온도가 내려감`;
        // (advanced) the receiver's giving out as σT⁴ × 2A (its two faces), and the wavelength each disk gives out most at (Wien)
        // (a phone held sideways, or upright in the advanced mode: the parts in brackets and the formula's numbers left out)
        const adv = ctx.advanced, sq = squat() && !tall(), tight = sq || (adv && tall()), TrK = Tr;
        const lines = [sq ? '' : `두 판 사이 ${Number(v.gap)} cm · ${v.air === 'vacuum' ? '진공' : '공기 있음'}${adv ? ` · 받는 판: ${mirror ? '거울 면' : '검은 면'}` : ''}`,
          `받는 판이 1초에 흡수하는 복사 에너지 ${sig(f.absorbed)} W`,
          tight ? '' : mirror ? `(닿는 복사의 ${e * 100} %: 열판에서 ${sig(e * f.fromHeater)} W, 주변에서 ${sig(e * f.fromRoom)} W)` : `(열판에서 ${sig(f.fromHeater)} W, 주변에서 ${sig(f.fromRoom)} W)`,
          adv && !(tight && mirror) ? `받는 판이 1초에 내보내는 복사 에너지 ${mirror ? `${e} × ` : ''}σT⁴ × 2A = ${sig(f.out)} W` : `받는 판이 1초에 내보내는 복사 에너지 ${sig(f.out)} W`,
          adv && tight && mirror ? `(= ${e} × σT⁴ × 2A)` : '',   // (too long for one line on a phone)
          adv && !tight ? `(T = ${fix(TrK, 0)} K, 앞뒤 두 면의 넓이 2A = ${sig(2 * DISK_A * 1e4)} cm²)` : '',
          ...(f.air > 0 ? [`공기로 잃는 열 ${sig(f.air)} W`] : []), `<b>${state}</b>`,
          adv ? `가장 세게 내는 파장${tight ? '' : `(${WIEN} μm·K ÷ T)`}: 열판 ${fix(WIEN / Th(), 2)} μm, 받는 판 ${fix(WIEN / TrK, 2)} μm` : '',
          on ? `화살표 1 cm = ${sig(scaleW / 10)} W` : ''];
        name(L.list, !!v.numbers, new T.Vector3(tall() ? 0 : 4.6, tall() ? 4.4 : 2.6, 0), lines.filter(Boolean).join('<br>'));
        L.list.wantShift = undefined;
        if (sq && v.numbers) pin(L.list, 16, 10, new T.Vector3(RX, RAD_Y, 0));   // (a phone held sideways: on the left under the title)
      }
      return {
        g, labels: Object.values(L), toStart, advance, draw, moving: () => !!ctx.values.waves, stepWaves,
        handles: () => [heater.userData.face],
        grip: () => ({ kind: 'heater' }),
        drag(grip, ray) {
          if (ctx.locked.has('gap')) return;
          const s = along(ray, new T.Vector3(0, RAD_Y, 0), new T.Vector3(1, 0, 0)); if (s === null) return;
          const cm = Math.round(Math.min(20, Math.max(2, (RX - 0.04 - s) * 10)));
          if (cm !== Number(ctx.values.gap)) ctx.set('gap', cm);
        },
        drop() {},
        // an upright screen: the two disks in the middle, farther back as they are set apart
        frame() {
          const c = view.camera, across = Math.tan(c.fov * Math.PI / 360) * c.aspect, half = (gapM() * 10 + 0.04) / 2 + 0.9;
          view.look(tall() ? { target: [RX - (gapM() * 10 + 0.04) / 2 + 0.25, 1.5, 0], r: Math.max(8.5, half / across), theta: 0.3, phi: 0.95 } : { target: [1.0, 1.0, 0], r: 7, theta: 0.3, phi: 0.95 });
        },
        state: () => ({ Tr: Tr - 273.15, tReal, ...flows() }),
      };
    })();

    // ---------- which arrangement is on ----------
    const all = [cond, expand, conv, rad];
    const active = () => (isExpand(ctx.values) ? expand : isConv(ctx.values) ? conv : isRad(ctx.values) ? rad : cond);
    function showOnly() {
      const on = active();
      for (const one of all) { one.g.visible = one === on; if (one !== on) for (const o of one.labels) o.l.show(false); }
      if (on !== rad) ctx.key([]);
      on.frame(); moved = true;
    }
    let tallWas = tall();
    view.onUpdate(() => { if (tall() === tallWas) return false; tallWas = tall(); active().frame(); moved = true; return true; });
    view.onUpdate(() => layOut(active().labels));

    // dragging
    let grab = null;
    view.setTool({
      pick(r) {
        const on = active(); if (!on.handles) return null;
        const found = hitOf(r, on.handles()); if (found) return on.grip(found);
        return on.pickMore ? on.pickMore(r) : null;
      },
      cursor: (grip) => (grip ? (grip.kind === 'dot' ? 'pointer' : 'grab') : ''),
      start(grip) { grab = grip; return true; },
      move(r) { if (grab) active().drag(grab, r); },
      end() { const held = grab; grab = null; if (held) active().drop(held); moved = true; },
    });

    // (the frame turns off the toggles of an arrangement or a mode put away: set again as the student last left them when it
    // comes back. A toggle's choice is kept only while it is on show, so the frame's turning off does not count)
    const shownNow = (id) => { const v = ctx.values, adv = ctx.advanced; return { lens: isCond(v), flow: isCond(v) && adv, hue: isCond(v) || isConv(v), vel: isConv(v) && adv, waves: isRad(v), arrows: isRad(v) }[id]; };
    const pref = { lens: true, flow: true, hue: true, vel: true, waves: true, arrows: true };
    function showAgain() { for (const id of Object.keys(pref)) if (shownNow(id) && !!ctx.values[id] !== pref[id]) ctx.set(id, pref[id]); }
    // a stop that writes no row: the run is ended by a change (of a setting, the arrangement or the mode), and its row would mix
    // the new setting with what was measured under the old
    let quiet = false;
    const halt = () => { quiet = true; ctx.setPlaying(false); quiet = false; };
    // (a choice pressed again sends the same value: nothing is done; was: the values as last seen)
    const was = { ...ctx.values };
    ctx.on('change', (id) => {
      moved = true;
      if (ctx.values[id] === was[id]) return;
      was[id] = ctx.values[id];
      const v = ctx.values;
      if (id in pref && shownNow(id)) pref[id] = !!v[id];
      if (id === 'scene' || id === 'view1') {
        halt(); showOnly(); active().toStart(); showAgain();
        return;
      }
      // the cold source kept colder than the hot one (one of them locked: the other goes no nearer than 10 ℃ to it)
      if (id === 't1' && ctx.locked.has('t2') && Number(v.t1) < Number(v.t2) + 10) ctx.set('t1', Number(v.t2) + 10);
      if (id === 't2' && ctx.locked.has('t1') && Number(v.t2) > Number(v.t1) - 10) ctx.set('t2', Number(v.t1) - 10);
      if (id === 't1' && Number(v.t2) > Number(v.t1) - 10) ctx.set('t2', Math.max(0, Number(v.t1) - 10));
      if (id === 't2' && Number(v.t2) > Number(v.t1) - 10) ctx.set('t1', Math.min(100, Number(v.t2) + 10));
      // a new rod (its pace differs) or new sources: started again
      if (['rod', 'len', 'area', 't1', 't2'].includes(id) && active() === cond) { halt(); cond.toStart(); if (id === 'len') cond.frame(); }
      if (id === 'metal' && active() === expand) { halt(); expand.toStart(); }
      if (id === 'water' && active() === expand) ctx.setPlaying(true);
      if (id === 'gap' && active() === rad && tall()) rad.frame();
      if (['place', 'gel', 'pt'].includes(id) && active() === conv) conv.touched();
      if (id === 'face' && active() === rad) { halt(); rad.toStart(); }   // (another face: a new run, the last kept on the graph)
      if (id === 'place' && active() === conv && v.place !== 'off') ctx.setPlaying(true);
    });
    ctx.on('tick', (t, dt) => { if (dt) active().advance(dt); });
    ctx.on('action', (id) => {
      if (id === 'reset') { ctx.setPlaying(false); active().toStart(); }
      if (id === 'steady' && active() === cond) { halt(); cond.settle(); }   // (stopped there, no row: the count starts from 0 with the next play, so "1분 동안 재생" gives the minute's row)
      if (id === 'minute' && active() === cond) cond.minute();
      if (id === 'run20' && active() === conv) conv.run20();
    });
    ctx.on('view', () => { moved = true; if (tall() && active() === expand) expand.frame(); });   // (an upright screen: a fixed view of the long rod looks at its gauge end)
    // basic ↔ advanced: started again (the record tables are kept); 수업 ↔ 탐구 changes nothing here
    let advWas = ctx.advanced;
    ctx.on('mode', () => { moved = true; Object.assign(was, ctx.values); if (ctx.advanced === advWas) return; advWas = ctx.advanced; halt(); active().toStart(); showAgain(); });
    ctx.on('play', (on) => { if (!on && !quiet && (active() === cond || active() === conv)) active().log(); });

    for (const one of all) one.toStart();
    ctx.seek(0);
    let framed = false, lastNow = performance.now(), camWas = [];
    return {
      state: () => ({ cond: cond.state(), expand: expand.state(), conv: conv.state(), rad: rad.state() }),
      update() {
        const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
        if (!framed) { framed = true; showOnly(); }
        const on = active();
        if (on === rad) rad.stepWaves(dt);
        // (the camera gliding to a fixed view, or the window changing its shape: drawn again, so a list put at a place on the
        // screen (pin) is put there from where the camera is now — 2026-12-08, as in M-08)
        const c = view.camera, camNow = [...c.position.toArray(), ...c.quaternion.toArray(), c.aspect, boxOf('.premise')?.height || 0];   // (and the premise opened or folded — 2026-12-10)
        if (camNow.some((x, i) => !(Math.abs(x - camWas[i]) <= 1e-5))) { camWas = camNow; moved = true; }
        if (!moved && !(on.moving && on.moving())) return false;
        moved = false;
        on.draw(); layOut(on.labels);   // (the drawing puts the names at their points again: kept clear once more)
        return true;
      },
    };
  },
};
