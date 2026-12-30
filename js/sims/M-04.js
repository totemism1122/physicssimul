// M-04 Kepler's laws and gravity (3D).
//
// The Sun and the planets: a model on the bench — a dark board like a patch of night sky, the Sun glowing in its middle
// and a planet floating just above it. The planet is put on the line to the Sun's left and given a speed along the way
// round (at right angles to the line): the basic mode's limits (the plan, 3.6); the advanced mode lets the speed point
// any way within 80° of that, as far as the orbit stays on the board (angleLimit). Let go, it moves under the Sun's pull alone, F = GMm/r², stepped with Runge–Kutta in
// astronomical units and years (GM of the Sun = 4π² AU³/yr², so a circle of 1 AU takes one year). Kepler's three laws
// are then read off the run: the ellipse with the Sun at a focus (the two distances to the foci add up to the same),
// equal areas swept in equal times, and T² against a³.
// The advanced mode's double star: two stars pull each other; the centre of mass stays still in the middle of the board.
// Their separation r obeys r'' = −G(M<sub>A</sub> + M<sub>B</sub>) r̂/r², stepped as one body; each star is on its own ellipse about the centre
// of mass, scaled by the other's share of the mass. T² = a³ ÷ (M<sub>A</sub> + M<sub>B</sub>) in AU, years and Sun masses.
// Scale: 1 AU is 22 cm on the board (not written on the screen — the user, 2026-12-01), one second on the screen is a
// quarter of a year; the bodies are drawn far bigger than to scale, and the first orbit is far more squashed than any
// planet's (said in the premise). The Sun is taken to stay still (far heavier than the planet).

import { createStage } from '../frame/stage.js';

const U = 10;                                   // units of the scene in a metre
const S = 2.2;                                  // units for one AU (22 cm)
const YEAR_PER_S = 0.25;                        // model years for one second of the clock
const GM = 4 * Math.PI ** 2;                    // the Sun: AU³/yr²
const KMS = 149597870.7 / (365.25 * 86400);     // one AU/yr in km/s (4.74)
const AU_M = 1.496e11, G_SI = 6.67e-11, M_SUN = 1.989e30, M_EARTH = 5.97e24;
const BOARD_X = 9.5, BOARD_Z = 3.8, TOP = 0.25; // the board: half length, half depth, height of its top (units)
const YO = TOP + 0.3;                           // the height of the orbit (the Sun's middle, the planet's middle)
const SUN_R = 0.25, PLANET_R = 0.1;            // radii (units)
const LIM_RA = 0.90 * U / S, LIM_B = 0.36 * U / S, LIM_RP = 0.25;   // the board's reach (AU): half length, half width across, nearest to the Sun
const PER_V = 0.03;                             // the speed arrow: 1 km/s is 0.3 cm
const LEAST = 0.27;                             // the shortest force arrow drawn true (2.7 cm: one and a half heads of a 3 mm arrow)
const SNAP = 2.0;                               // km/s: this near the speed of a circle, the arrow snaps onto it (a finger's width on a phone)
const MARK = 0.05;                              // years between the faint marks of where the planet was
const PT = 0.004;                               // years between the points of the path
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const BLUE = 0x2f6fd6, GREEN = 0x2e9d5b, GOLD = '#e3c26b';
const minus = (s) => s.replace('-', '−');
const fix = (x, d) => { const k = 10 ** d, r = Math.sign(x) * Math.round(Math.abs(x) * k + 1e-6) / k; return minus((r === 0 ? 0 : r).toFixed(d)); };
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const sci = (x, d = 2) => { const e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e; return `${m.toFixed(d)} × 10${String(e).split('').map((c) => SUP[c]).join('')}`; };
const forceOf = (r, m) => G_SI * M_SUN * m / (r * AU_M) ** 2;   // N, the Sun on a planet of m kg r AU away
const circ = (r, gm = GM) => Math.sqrt(gm / r) * KMS;              // km/s: the speed of a circle r AU round gm
// the planets the board can hold: a (AU, from the textbook's table on p. 34: 10⁶ km ÷ 149.598), e (NASA), mass (kg)
const PLANETS = {
  mercury: { name: '수성', a: 57.909 / 149.598, e: 0.2056, m: 3.30e23, color: 0xa39a90 },
  venus: { name: '금성', a: 108.21 / 149.598, e: 0.0068, m: 4.87e24, color: 0xdcb36a },
  earth: { name: '지구', a: 1, e: 0.0167, m: 5.97e24, color: 0x4f86d6 },
  mars: { name: '화성', a: 227.956 / 149.598, e: 0.0934, m: 6.42e23, color: 0xc4623e },
};
// the planets' observed orbits (a: 10⁶ km, T: days): Mercury to Mars from the textbook (p. 34), the others NASA's planetary fact sheets (semimajor axis, sidereal orbit period — read 2026-12-02)
const OBSERVED = [['수성', 57.909, 87.97], ['금성', 108.21, 224.701], ['지구', 149.598, 365.256], ['화성', 227.956, 686.98],
  ['목성', 778.479, 4332.589], ['토성', 1432.041, 10755.699], ['천왕성', 2867.043, 30685.4], ['해왕성', 4514.953, 60189.018]];
const SPANS = ['0.02', '0.05', '0.1', '0.2'];   // years: the equal times of the swept areas
const SUN_DEFAULT = { dist: 0.6, speed: 48.6 }, PAIR_DEFAULT = { dist: 1.2, speed: 22 };

// the orbit from a start r0 AU on the line to the left of the middle, speed v km/s at ang (rad) from the way round
// (outwards positive), about gm (AU³/yr²): its size, shape, which way the nearest point lies (ux, uy), its centre; null if unbound
function orbitOf(r0, v, ang = 0, gm = GM) {
  const u = v / KMS, x = -r0, vx = -u * Math.sin(ang), vy = -u * Math.cos(ang);
  const E = u * u / 2 - gm / r0;
  if (E >= 0) return null;
  const a = -gm / (2 * E), rv = x * vx;
  const ex = ((u * u - gm / r0) * x - rv * vx) / gm, ey = -rv * vy / gm;   // (the eccentricity vector, towards the nearest point)
  const e = Math.hypot(ex, ey), ux = e > 1e-12 ? ex / e : -1, uy = e > 1e-12 ? ey / e : 0;
  return { r0, a, e, ux, uy, rp: a * (1 - e), ra: a * (1 + e), b: a * Math.sqrt(1 - e * e), cx: -a * ex, cy: -a * ey, period: TAU * Math.sqrt(a ** 3 / gm) };
}
// whether the ellipse, drawn k times as big about the middle (sign −1: turned through it), keeps on the board
function fits(o, k = 1, sign = 1) {
  const w = Math.atan2(o.uy, o.ux), c = Math.cos(w), s = Math.sin(w);
  const X = k * Math.hypot(o.a * c, o.b * s), Y = k * Math.hypot(o.a * s, o.b * c);
  return Math.abs(sign * k * o.cx) + X <= LIM_RA + 1e-9 && Math.abs(sign * k * o.cy) + Y <= LIM_B + 1e-9;
}
// the bodies round the middle: the Sun alone, or a double star (heavier star A of mA Sun masses, star B of one; B is moved by hand)
const SUN_SYS = { key: 'sun', gm: GM, kv: 1, ks: [[1, 1]], near: LIM_RP };
const pairOf = (mA) => ({ key: `pair${mA}`, mA, mB: 1, gm: GM * (mA + 1), kv: mA / (mA + 1), kA: 1 / (mA + 1), ks: [[mA / (mA + 1), 1], [1 / (mA + 1), -1]], near: 0.45 });
const ranges = new Map();
// the speeds (km/s, to 0.1) of the body moved by hand that keep every orbit on the board, for a start r0 and a direction
function speedRange(r0, ang, sys) {
  const key = `${sys.key}|${r0}|${ang}`;
  if (ranges.has(key)) return ranges.get(key);
  let lo = null, hi = null;
  for (let i = 1; i <= 1500; i++) {
    const v = i / 10, o = orbitOf(r0, v / sys.kv, ang, sys.gm);
    if (o && o.rp >= sys.near - 1e-9 && sys.ks.every(([k, sign]) => fits(o, k, sign))) { if (lo === null) lo = v; hi = v; }
  }
  const one = { lo: lo ?? 0.1, hi: hi ?? 0.1, ok: lo !== null };
  ranges.set(key, one);
  return one;
}
const limits = new Map();
// the largest turn of the start's direction (degrees, either way) for which some speed keeps the orbit on the board
// (beyond it the planet would have no speed left but none: it fell into the Sun and was lost — the user found it at ±44°, 0.60 AU)
function angleLimit(r0, sys) {
  const key = `${sys.key}|${r0}`;
  if (limits.has(key)) return limits.get(key);
  let lo = 0, hi = 80;
  if (speedRange(r0, 80 * RAD, sys).ok) lo = 80;
  else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (speedRange(r0, m * RAD, sys).ok) lo = m; else hi = m; }
  limits.set(key, lo);
  return lo;
}
const perihelionOf = (p) => ({ r: p.a * (1 - p.e), v: Math.sqrt(GM * (1 + p.e) / (p.a * (1 - p.e))) * KMS, ang: 0 });
const lines2 = (q) => [1, 0].map((k) => ({ trace: `${q}${k}`, color: [GOLD, '#9aa7c7'][k], name: ['이번', '앞'][k] }));
const onEarth = (v) => v.scene === 'earth', onSunScene = (v) => v.scene !== 'earth';
// The prediction (the Sun and a planet). answered: its answer is marked (결과), once the planet, with gravity taken away
// after a guess, has reached the edge of the board.
let answered = false;
const isPair = (v) => onSunScene(v) && v.center === 'pair', isSun = (v) => onSunScene(v) && v.center !== 'pair';   // (the double star: advanced only — the frame puts the choice back on leaving)

export default {
  premise: (v) => (onEarth(v)
    ? (v._two ? '두 인공위성이 서로 당기는 힘은 무시하고, ' : '') + '지구의 중력만 생각합니다(공기 저항, 달과 태양의 중력은 무시). 인공위성은 원 궤도로 돈다고 봅니다. 지구는 24시간에 한 바퀴 자전합니다. 인공위성은 실제 비율보다 과장되어있습니다. 화면의 1초는 1시간입니다'
    : isPair(v)
    ? ['두 별은 서로의 중력만 받고, 처음에 질량 중심이 멈춰 있게 놓습니다(별 A는 별 B와 반대 방향으로, 질량에 반비례하는 빠르기로)',
      '별 B의 질량은 태양과 같습니다', '별은 실제 비율보다 과장되어있습니다', '1AU는 태양과 지구 사이의 평균 거리이고, 화면의 1초는 0.25년입니다'].join('. ')
    : ['태양은 움직이지 않는다고 봅니다',
      v._trio ? '행성의 질량은 지구와 같다고 두고, 행성끼리 당기는 힘은 무시합니다'
        : v.planet !== 'free' ? `${PLANETS[v.planet].name}${v.planet === 'earth' ? '는' : '은'} 실제 궤도대로 근일점에 놓고, 실제 질량으로 힘을 구합니다` : '행성의 질량은 지구와 같다고 둡니다',
      '태양과 행성은 실제 비율보다 과장되어있습니다',
      ...(v.planet === 'free' && !v._trio && Number(v.dist) === SUN_DEFAULT.dist && Number(v.speed) === SUN_DEFAULT.speed && !Number(v.dir) ? ['처음 궤도는 실제 행성보다 훨씬 찌그러지게 정했습니다'] : []),   // (said of the first orbit only)
      '1AU는 태양과 지구 사이의 평균 거리이고, 화면의 1초는 0.25년입니다'].join('. ')),
  clock: (t, v) => (onEarth(v) ? `${t.toFixed(2)} 시간` : `${(t * YEAR_PER_S).toFixed(2)} 년`),
  fixedViews: ['top', 'front'],
  camera: { target: [1, 0.5, 0.6], r: 17.5, theta: 0, phi: 0.9, rMax: 40 },
  stepTime: 0.05,
  traces: {
    ...Object.fromEntries([0, 1].flatMap((k) => [[`d${k}`, { window: 20, range: 1, read: (r) => `${fix(r, 2)} AU` }], [`v${k}`, { window: 20, range: 10, read: (u) => `${fix(u, 1)} km/s` }]])),
    swA: { window: 20, range: 0.1, read: (s) => `${fix(s, 3)} AU²` }, swL: { window: 20, range: 0.2, read: (l) => `${fix(l, 3)} AU` },
    swLaw: { window: 20, range: 0.1, read: (s) => `${fix(s, 3)} AU²` },
    k3: { window: 100, range: 1, read: (q) => `${fix(q, 3)} 년²` }, k3obs: { window: 100, range: 1, read: (q) => `${fix(q, 3)} 년²` }, k3law: { window: 100, range: 1, read: (q) => `${fix(q, 3)} 년²` },
    // (the Earth and its satellites) each against what was tried: the orbit's radius (10⁴ km), 1/r², r³
    ev: { window: 1000, range: 5, read: (u) => `${fix(u, 2)} km/s` }, ea: { window: 1000, range: 5, read: (a) => `${fix(a, 3)} m/s²` }, eaObs: { window: 1000, range: 5, read: (a) => (a < 0.01 ? `${sci(a)} m/s²` : `${fix(a, 3)} m/s²`) },
    et: { window: 1000, range: 10, read: (q) => `${fix(q, 2)} 시간²` },
    evLaw: { window: 1000, range: 5, read: (u) => `${fix(u, 2)} km/s` }, eaLaw: { window: 1000, range: 5, read: (a) => `${fix(a, 3)} m/s²` }, etLaw: { window: 1000, range: 10, read: (q) => `${fix(q, 2)} 시간²` },
  },
  menus: {
    vars: [
      { id: 'scene', label: '장면 선택', kind: 'choice', value: 'sun', options: [{ id: 'sun', label: '태양과 행성' }, { id: 'earth', label: '지구와 인공위성' }] },
      { id: 'center', label: '가운데 천체', kind: 'choice', value: 'sun', advanced: true, when: onSunScene, options: [{ id: 'sun', label: '태양' }, { id: 'pair', label: '쌍성 (두 별)', advanced: true }] },
      { id: 'planet', label: '행성 고르기', kind: 'choice', value: 'free', when: isSun, options: [{ id: 'free', label: '직접 놓기' }, ...Object.entries(PLANETS).map(([id, p]) => ({ id, label: p.name }))] },
      { id: 'mass', label: '별 A의 질량', kind: 'choice', value: '1', advanced: true, when: isPair, options: ['1', '2', '4'].map((id) => ({ id, label: `A = ${id} × B` })) },
      { id: 'dist', label: (v) => (isPair(v) ? '두 별 사이의 거리' : '태양까지의 거리'), kind: 'slider', min: 0.3, max: 1.6, step: 0.01, value: SUN_DEFAULT.dist, unit: ' AU', digits: 2, when: onSunScene },
      { id: 'speed', label: (v) => (isPair(v) ? '별 B의 처음 속력' : '처음 속력'), kind: 'slider', min: 10, max: (v, adv) => (adv && isPair(v) ? 110 : 80), step: 0.1, value: SUN_DEFAULT.speed, unit: ' km/s', digits: 1, when: onSunScene },
      { id: 'dir', label: '처음 속도의 방향 (바깥쪽 +)', kind: 'slider', min: -80, max: 80, step: 1, value: 0, unit: '°', advanced: true, when: onSunScene },
      { id: 'sat', label: '궤도 반지름', kind: 'slider', min: 6700, max: 45000, step: 10, value: 7000, unit: ' km', digits: 0, when: onEarth },
      { id: 'satMass', label: '인공위성의 질량', kind: 'choice', value: '1000', when: onEarth, options: ['500', '1000', '2000'].map((id) => ({ id, label: `${Number(id).toLocaleString('en-US')} kg` })) },
      { id: 'span', label: '면적을 재는 시간 간격', kind: 'choice', value: '0.1', when: (v) => v.sweep && isSun(v), options: SPANS.map((id) => ({ id, label: `${id}년` })) },
    ],
    graph: [
      { id: 'gd', label: '태양까지의 거리–시간', kind: 'graph', x: '시간', xUnit: '년', when: isSun, plots: [{ y: '태양까지의 거리', floor: true, lines: lines2('d') }] },
      { id: 'gd2', label: '두 별 사이의 거리–시간', kind: 'graph', x: '시간', xUnit: '년', advanced: true, when: isPair, plots: [{ y: '두 별 사이의 거리', floor: true, lines: lines2('d') }] },
      { id: 'gv', label: '속력–시간', kind: 'graph', x: '시간', xUnit: '년', when: isSun, plots: [{ y: '속력', floor: true, lines: lines2('v') }] },
      { id: 'gv2', label: '별 B의 속력–시간', kind: 'graph', x: '시간', xUnit: '년', advanced: true, when: isPair, plots: [{ y: '별 B의 속력', floor: true, lines: lines2('v') }] },
      { id: 'gs', label: '쓸고 지나간 면적과 이동 거리', kind: 'graph', x: '시간', xUnit: '년', when: isSun,
        plots: [{ y: '면적', floor: true, lines: [{ trace: 'swLaw', color: '#9aa7c7', name: '식', quiet: true }, { trace: 'swA', color: GOLD, dots: true }] },
          { y: '이동 거리', floor: true, lines: [{ trace: 'swL', color: '#8fb4f0', dots: true }] }] },
      { id: 'ev', label: '속력–궤도 반지름', kind: 'graph', x: '궤도 반지름', xUnit: '만 km', span: [0, 5], marks: [[1, '1'], [2, '2'], [4, '4']], when: onEarth,
        plots: [{ y: '속력', floor: true, lines: [{ trace: 'evLaw', color: '#6b7080', name: '식', quiet: true }, { trace: 'ev', color: GOLD, name: '잰 값', dots: true }] }] },
      { id: 'ea', label: '가속도–1/r²', kind: 'graph', x: '1/r²', xUnit: '1/(만 km)²', span: [0, 2.6], marks: [[1, '1'], [2, '2']], when: onEarth,
        plots: [{ y: '가속도', floor: true, lines: [{ trace: 'eaLaw', color: '#6b7080', name: '식', quiet: true }, { trace: 'eaObs', color: '#9aa7c7', name: '달 · 사과', dots: true }, { trace: 'ea', color: GOLD, name: '인공위성', dots: true }] }] },
      { id: 'et', label: 'T²–r³', kind: 'graph', x: 'r³', xUnit: '(만 km)³', span: [0, 95], marks: [[25, '25'], [50, '50'], [75, '75']], when: onEarth,
        plots: [{ y: 'T²', floor: true, lines: [{ trace: 'etLaw', color: '#6b7080', name: '식', quiet: true }, { trace: 'et', color: GOLD, name: '잰 값', dots: true }] }] },
      { id: 'gk', label: 'T²–a³', kind: 'graph', x: 'a³', xUnit: 'AU³', span: [0, 11], marks: [[1, '1'], [5, '5'], [10, '10']], when: isSun,
        plots: [{ y: 'T²', floor: true, lines: [{ trace: 'k3law', color: '#6b7080', name: '식', quiet: true }, { trace: 'k3obs', color: '#9aa7c7', name: '태양계 행성', dots: true }, { trace: 'k3', color: GOLD, name: '잰 값', dots: true }] }] },
    ],
    time: [
      { id: 'reset', label: '처음으로', kind: 'action' },
      { id: 'slow', label: '느리게', kind: 'toggle' },
      { id: 'step', label: '한 단계씩', kind: 'action' },
    ],
    layers: [
      { id: 'velocity', label: '속도 화살표', kind: 'toggle' },
      { id: 'force', label: '힘 화살표', kind: 'toggle' },
      { id: 'path', label: '궤적', kind: 'toggle' },
      { id: 'marks', label: '같은 시간 간격의 위치', kind: 'toggle' },
      { id: 'sweep', label: '같은 시간 동안 쓸고 지나간 면적', kind: 'toggle', when: isSun },
      { id: 'ellipse', label: '타원의 요소', kind: 'toggle', when: isSun },
      { id: 'foci', label: '두 초점까지의 거리', kind: 'toggle', when: isSun },
      { id: 'spin', label: '지구의 자전', kind: 'toggle', when: onEarth },
      { id: 'numbers', label: '값', kind: 'toggle' },
    ],
    inquiry: [
      { id: 'guess', label: '예측: 중력이 없다면 행성은', kind: 'choice', value: '', when: isSun,
        options: [{ id: 'stop', label: '그 자리에 멈춘다' }, { id: 'out', label: '태양 반대쪽으로 곧게 간다' }, { id: 'on', get label() { return answered ? '가던 방향으로 곧게 간다 (결과)' : '가던 방향으로 곧게 간다'; } }] },
      { id: 'table', label: '기록 표', kind: 'table', rows: 8, wide: true, when: isSun, text: '행성이 한 바퀴를 돌면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '처음<br>거리', unit: 'AU' }, { label: '처음<br>속력', unit: 'km/s' }, { label: '근일점<br>거리', unit: 'AU', result: true },
          { label: '원일점<br>거리', unit: 'AU', result: true }, { label: '긴반지름<br>a', unit: 'AU', result: true }, { label: '주기<br>T', unit: '년', result: true },
          { label: 'T² ÷ a³', unit: '년²/AU³', result: true }, { label: '처음<br>방향', unit: '°', advanced: true }] },
      { id: 'table2', label: '기록 표', kind: 'table', rows: 8, wide: true, advanced: true, when: isPair, text: '두 별이 한 바퀴를 돌면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '질량의 합<br>M<sub>A</sub> + M<sub>B</sub>', unit: '태양 질량' }, { label: '가장 가까울 때', unit: 'AU', result: true }, { label: '가장 멀 때', unit: 'AU', result: true },
          { label: '긴반지름<br>a', unit: 'AU', result: true }, { label: '주기<br>T', unit: '년', result: true }, { label: 'T² × (M<sub>A</sub> + M<sub>B</sub>)<br>÷ a³', unit: '', result: true }] },
      { id: 'observed', label: '행성의 관측 자료', kind: 'table', rows: 8, wide: true, text: '', when: isSun,
        columns: [{ label: '행성', result: true }, { label: '긴반지름 a', unit: '10⁶ km', result: true }, { label: '공전 주기 T', unit: '일', result: true },
          { label: 'a', unit: 'AU', result: true }, { label: 'T', unit: '년', result: true }, { label: 'T² ÷ a³', unit: '년²/AU³', result: true }] },
      { id: 'trio', label: '긴반지름이 같은 세 궤도', kind: 'action', when: isSun },
      { id: 'nograv', label: '중력이 없다면', kind: 'action', when: isSun },
      { id: 'table3', label: '기록 표', kind: 'table', rows: 8, wide: true, when: onEarth, text: '인공위성이 한 바퀴를 돌면 한 줄씩 적힙니다(같은 설정은 한 번만).',
        columns: [{ label: '궤도<br>반지름', unit: 'km' }, { label: '높이', unit: 'km' }, { label: '질량', unit: 'kg' }, { label: '속력', unit: 'km/s', result: true },
          { label: '주기', unit: '시간', result: true }, { label: '지구의<br>중력', unit: 'N', result: true }, { label: '가속도', unit: 'm/s²', result: true },
          { label: 'T² ÷ r³', unit: '시간²/(만 km)³', result: true }] },
      { id: 'twoSats', label: '반지름이 r, 2r인 두 위성', kind: 'action', when: onEarth },
      { id: 'sunThink', label: '생각해 볼 것', kind: 'note', when: isSun,
        text: '① "타원의 요소", "두 초점까지의 거리", "값"을 켜고 재생하면 행성에서 두 초점까지의 거리의 합은 달라지나요?<br>② "같은 시간 동안 쓸고 지나간 면적"을 켜고 재생하면 "쓸고 지나간 면적과 이동 거리" 그래프에서 구간마다 같은 것은 면적인가요, 이동 거리인가요?<br>③ "행성 고르기"에서 수성, 금성, 지구, 화성을 골라 한 바퀴씩 돌리면 기록 표의 T² ÷ a³은 행성마다 다른가요?' },
      { id: 'sunThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isSun,
        text: '"처음 속도의 방향 (바깥쪽 +)"을 30°로 바꿔 한 바퀴 돌리면 기록 표에서 처음 거리와 근일점 거리는 같은가요?' },
      { id: 'pairThinkAdv', label: '생각해 볼 것 (심화)', kind: 'note', advanced: true, when: isPair,
        text: '① "별 A의 질량"을 A = 2 × B, A = 4 × B로 키워 재생하면 질량 중심에 더 가까이에서 도는 별은 어느 쪽인가요?<br>② 질량을 바꿀 때마다 한 바퀴씩 돌리면 기록 표의 T² × (M<sub>A</sub> + M<sub>B</sub>) ÷ a³은 달라지나요?' },
      { id: 'earthThink', label: '생각해 볼 것', kind: 'note', when: onEarth,
        text: '① "인공위성의 질량"을 바꿔 가며 한 바퀴씩 돌리면 기록 표의 속력, 주기, 지구의 중력 가운데 달라지는 것은 어느 것인가요?<br>② "반지름이 r, 2r인 두 위성"을 누르면 더 빠르게 도는 것은 반지름이 r인 위성인가요, 2r인 위성인가요?<br>③ "궤도 반지름"을 42,200 km쯤으로 키워 한 바퀴 돌리면 기록 표의 주기는 지구가 한 바퀴 자전하는 24시간과 비교해 어떤가요?' },
    ],
  },

  // writing on the chalkboard (1024 x 400)
  board(g) {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '56px Georgia, serif'; g.fillText('케플러 법칙과 중력', 60, 96);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(270, 260, 190, 110, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(180, 260, 14, 0, Math.PI * 2); g.fill();
    g.font = 'italic 50px Georgia, serif'; g.fillText('F = GMm/r²', 560, 230); g.fillText('T² ∝ a³', 560, 320);
  },

  create({ T, kit, world, view, ctx }) {
    const names = createStage({ T, kit, view, world }).keepClear();   // (the names kept clear of each other and of the frame: js/frame/stage.js)
    const { mat, add, box, cyl } = kit;
    if (world.userData.things) world.userData.things.visible = false;   // (the whole bench is needed)
    const UP = new T.Vector3(0, 1, 0), way = new T.Vector3();
    const tall = () => window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    const tipSpot = new T.Vector3(), tip = names.tip(tipSpot);
    let moved = true, grab = null, framed = false, tipUntil = 0, selfPause = false, stopSoon = false;
    function say(text, at, hold = 0) { tip.write(text); tipSpot.copy(at); tip.show(true); tipUntil = hold ? performance.now() + hold : 0; moved = true; }
    // a point of the orbit (x, y in AU; y towards the back of the bench, so going round anticlockwise seen from above) in the scene
    const sceneAt = (x, y, out = new T.Vector3()) => out.set(x * S, YO, -y * S);

    // ---------- the board: a dark sky with stars, a faint 10 cm grid ----------
    const sky = kit.canvasTexture(2048, 820, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6);
      grd.addColorStop(0, '#1b2452'); grd.addColorStop(0.55, '#10173a'); grd.addColorStop(1, '#080c22');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(-0.28);   // a faint band of the Milky Way across, then the stars
      const band = g.createLinearGradient(0, -h * 0.35, 0, h * 0.35);
      band.addColorStop(0, 'rgba(150,160,230,0)'); band.addColorStop(0.5, 'rgba(150,160,230,0.10)'); band.addColorStop(1, 'rgba(150,160,230,0)');
      g.fillStyle = band; g.fillRect(-w, -h * 0.35, w * 2, h * 0.7); g.restore();
      for (let k = 0; k < 900; k++) {
        const x = rnd() * w, y = rnd() * h, big = rnd() < 0.06, r = big ? 1.6 + rnd() * 1.4 : 0.5 + rnd() * 0.9;
        g.fillStyle = `rgba(${rnd() < 0.2 ? '200,215,255' : rnd() < 0.1 ? '255,225,190' : '255,255,255'},${0.35 + rnd() * 0.6})`;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      g.strokeStyle = 'rgba(150,175,255,0.10)'; g.lineWidth = 1.5;   // (every 10 cm: 2048 px over 1.9 m)
      for (let k = -9; k <= 9; k++) { const x = w / 2 + k * w / 19; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let k = -3; k <= 3; k++) { const y = h / 2 + k * h / 7.6; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    });
    const parts = new T.Group();
    add(parts, box(BOARD_X * 2, 0.1, BOARD_Z * 2), new T.MeshBasicMaterial({ map: sky }), 0, TOP - 0.05, 0);
    const frameMat = mat(0x2a2f40, { roughness: 0.6, metalness: 0.3 });
    for (const z of [-1, 1]) add(parts, box(BOARD_X * 2 + 0.16, 0.14, 0.08), frameMat, 0, TOP - 0.05, z * (BOARD_Z + 0.04));
    for (const x of [-1, 1]) add(parts, box(0.08, 0.14, BOARD_Z * 2), frameMat, x * (BOARD_X + 0.04), TOP - 0.05, 0);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) add(parts, box(0.3, TOP - 0.1, 0.3), frameMat, x * (BOARD_X - 0.4), (TOP - 0.1) / 2, z * (BOARD_Z - 0.4));
    world.add(kit.mergeStatic(parts));

    // ---------- the Sun (and the double star's two stars): glowing, with a soft halo ----------
    const haloTex = kit.canvasTexture(256, 256, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,230,150,0.95)'); grd.addColorStop(0.25, 'rgba(255,200,90,0.55)'); grd.addColorStop(0.6, 'rgba(255,170,60,0.12)'); grd.addColorStop(1, 'rgba(255,160,60,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    });
    function glowing(radius, color, haloSize) {
      const g = new T.Group(); world.add(g);
      add(g, new T.SphereGeometry(radius, 32, 20), new T.MeshBasicMaterial({ color }), 0, 0, 0, false, false);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.set(haloSize, haloSize, 1); g.add(halo);
      g.position.set(0, YO, 0);
      return g;
    }
    const sun = glowing(SUN_R, 0xffd36a, 1.5);
    const pool = add(world, new T.CircleGeometry(0.9, 40), new T.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }), 0, TOP + 0.004, 0, false, false);
    pool.rotation.x = -Math.PI / 2;
    const sunAt = new T.Vector3(), sunTag = names.label(sunAt, false, 0); sunTag.show(true);
    const starA = glowing(1, 0xfff1c8, 6), starB = glowing(0.13, 0xffb46a, 0.8);   // (A is sized by its mass when the pair is set)
    starB.children[0].userData.grip = { kind: 'planet' };

    // ---------- shared marks: dashed lines, faint marks, a gold path ----------
    const piece = new T.Object3D();
    const dashInk = new T.MeshBasicMaterial({ color: 0xc8d2f0, transparent: true, opacity: 0.7, depthWrite: false });
    function dashesOf() { const m = new T.InstancedMesh(cyl(0.012, 0.012, 1, 6), dashInk, 400); m.count = 0; m.frustumCulled = false; m.renderOrder = 7; world.add(m); return m; }
    function dashLines(mesh, pts) {   // pts: pairs of points, each pair one dashed line
      let n = 0;
      for (let k = 0; k + 1 < pts.length; k += 2) {
        const a = pts[k], long = a.distanceTo(pts[k + 1]);
        if (long < 1e-4) continue;
        way.copy(pts[k + 1]).sub(a).divideScalar(long);
        for (let s = 0; s < long && n < 400; s += 0.2) {
          const l = Math.min(0.12, long - s);
          piece.position.copy(a).addScaledVector(way, s + l / 2); piece.quaternion.setFromUnitVectors(UP, way); piece.scale.set(1, l, 1);
          piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
        }
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    function pathOf(color) { const m = new T.InstancedMesh(cyl(0.014, 0.014, 1, 6), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }), 900); m.count = 0; m.frustumCulled = false; m.renderOrder = 8; world.add(m); return m; }
    function setPath(mesh, pts, k = 1) {   // k: the points drawn k times as far from the middle (the double star's stars)
      let n = 0;
      const p = new T.Vector3(), q = new T.Vector3();
      for (let i = Math.max(1, pts.length - 900); i < pts.length && n < 900; i++) {   // (the newest 900 pieces: a slow double star's turn has more)
        p.set(pts[i - 1].x * k, YO, pts[i - 1].z * k); q.set(pts[i].x * k, YO, pts[i].z * k);
        const long = q.distanceTo(p); if (long < 1e-5) continue;
        piece.position.copy(q).add(p).multiplyScalar(0.5); piece.quaternion.setFromUnitVectors(UP, way.copy(q).sub(p).divideScalar(long)); piece.scale.set(1, long, 1);
        piece.updateMatrix(); mesh.setMatrixAt(n++, piece.matrix);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
    function marksOf(color, size = PLANET_R) { const m = new T.InstancedMesh(new T.SphereGeometry(size, 12, 8), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false }), 200); m.count = 0; m.frustumCulled = false; world.add(m); return m; }
    function setMarks(mesh, pts, k = 1) {
      piece.quaternion.identity(); piece.scale.set(1, 1, 1);
      mesh.count = Math.min(200, pts.length);
      for (let i = 0; i < mesh.count; i++) { const p = pts[pts.length - mesh.count + i]; piece.position.set(p.x * k, YO, p.z * k); piece.updateMatrix(); mesh.setMatrixAt(i, piece.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    }
    const arrowOf = (color, thick) => { const a = kit.arrow(color, thick); a.userData.least = thick * 6 * 1.5; world.add(a); return a; };
    function setArrow(a, from, vec, on = true) {   // (shorter than one and a half heads, the whole arrow is made smaller, so its length still matches)
      const n = vec.length();
      a.visible = on && n > 1e-3;
      if (!a.visible) return;
      const least = a.userData.least || 0;
      if (n < least) { a.setLength(least); a.scale.setScalar(n / least); } else { a.setLength(n); a.scale.setScalar(1); }
      a.position.copy(from); a.aim(way.copy(vec).divideScalar(n));
    }
    const labelOf = (lines = false, shift = 0) => { const at = new T.Vector3(); return { at, l: names.label(at, lines, shift) }; };

    // ---------- the planets: one, or three for "the same semi-major axis" (bodies[1] also draws star A of the double star) ----------
    function bodyOf(color, letter) {
      const mesh = add(world, new T.SphereGeometry(PLANET_R, 24, 16), mat(color, { roughness: 0.55 }), 0, YO, 0, true, false);
      return { mesh, color, letter, vArrow: arrowOf(BLUE, 0.035), fArrow: arrowOf(GREEN, 0.03), path: pathOf(0xe3c26b), markMesh: marksOf(color),
        tags: { v: labelOf(), f: labelOf(), name: labelOf(false, 0.18) } };
    }
    const bodies = [bodyOf(0x5d8fd6, 'A'), bodyOf(0xc98b5a, 'B'), bodyOf(0x8fbf7a, 'C')];
    const grip = add(world, new T.SphereGeometry(0.4, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, YO, 0, false, false);
    grip.userData.grip = bodies[0].mesh.userData.grip = { kind: 'planet' };
    // the start: the line to the left of the middle (a faint dashed guide while placing) and the speed arrow's handle
    const guide = dashesOf();
    const handle = add(world, new T.TorusGeometry(0.11, 0.025, 8, 24), kit.glow(0xe3c26b), 0, YO, 0, false, false); handle.rotation.x = Math.PI / 2;
    const handleGrip = add(world, new T.SphereGeometry(0.4, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, YO, 0, false, false);
    handleGrip.userData.grip = handle.userData.grip = { kind: 'speed' };
    const tick = add(world, box(0.3, 0.012, 0.025), kit.glow(0xffffff), 0, YO, 0, false, false);   // (the speed of a circle, across the arrow's way)
    // the swept areas: fans of triangles from the Sun, gold and blue by turns
    const FAN = 4000;
    const fanGeo = new T.BufferGeometry();
    fanGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(FAN * 9), 3));
    fanGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(FAN * 9), 3));
    const fan = new T.Mesh(fanGeo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide }));
    fan.frustumCulled = false; fan.renderOrder = 6; world.add(fan);
    const FAN_COLORS = [new T.Color(0xe3c26b), new T.Color(0x7fa8f0)];
    // the ellipse's parts, the two distances to the foci, the double star's centre of mass
    const axes = dashesOf(), fociLines = dashesOf();
    const crossOf = () => [add(world, box(0.16, 0.01, 0.025), kit.glow(0xffffff), 0, YO, 0, false, false), add(world, box(0.025, 0.01, 0.16), kit.glow(0xffffff), 0, YO, 0, false, false)];
    const centre = crossOf(), cm = crossOf();
    const empty = add(world, new T.TorusGeometry(0.1, 0.015, 8, 24), kit.glow(0xffffff), 0, YO, 0, false, false); empty.rotation.x = Math.PI / 2;
    const L = Object.fromEntries(['dist', 'speed', 'tick', 'centre', 'empty', 'peri', 'aphe', 'major', 'minor', 'foci', 'area', 'state', 'cm'].map((id) => [id, labelOf()]));
    L.list = labelOf(true, -0.01); L.rule = labelOf(true, -0.01);

    // ---------- the run ----------
    const pair = () => isPair(ctx.values) && ctx.advanced;
    const sysNow = () => (pair() ? pairOf(Number(ctx.values.mass)) : SUN_SYS);
    const dist = () => Math.round(ctx.values.dist * 100) / 100;
    const speedSet = () => Math.round(ctx.values.speed * 10) / 10;
    const angle = () => (ctx.advanced ? Math.round(Number(ctx.values.dir) || 0) : 0);   // degrees
    const chosen = () => (!pair() && ctx.values.planet !== 'free' ? PLANETS[ctx.values.planet] : null);
    const circleSpeed = () => { const sys = sysNow(); return sys.kv * circ(dist(), sys.gm); };   // (of the body moved by hand)
    const isCircle = () => !chosen() && angle() === 0 && Math.abs(speedSet() - circleSpeed()) < 0.05 + 1e-9;   // (the slider's 0.1 steps: the nearest stands for the circle)
    function startOf() {   // where and how fast the body moved by hand starts (AU, km/s, degrees): a chosen planet's own perihelion, exactly
      const p = chosen();
      if (p) return perihelionOf(p);
      const { lo, hi } = speedRange(dist(), angle() * RAD, sysNow());   // (never an orbit the board cannot hold, nor an open one)
      return { r: dist(), v: isCircle() ? circleSpeed() : Math.max(lo, Math.min(hi, speedSet())), ang: angle() };
    }
    let want = speedSet(), wantDir = 0, quiet = false;   // want: the speed the student chose (kept when the range at another distance cuts it); quiet: the scene sets a value itself
    // run: the model time (years), gravity on or off, three bodies or one; each body: its state (AU, AU/yr — for the double star the
    // separation of B from A), the orbit set, what was measured
    const run = { t: 0, grav: true, guessed: false, trio: false, n: 1, sys: SUN_SYS, fScale: 1, sweeps: [], sector: null, span: 0.1, nextMark: MARK, nextCut: 0.1, stoppedAt: null };
    const pullAt = (r, b) => (run.sys.mA ? G_SI * run.sys.mA * run.sys.mB * M_SUN * M_SUN / (r * AU_M) ** 2 : forceOf(r, b.m));   // N
    function setBody(b, r0, v0, m, ang = 0) {   // v0: km/s of the body moved by hand; ang: degrees
      const sys = run.sys, u = v0 / sys.kv / KMS, a = ang * RAD;
      Object.assign(b, { s: [-r0, 0, -u * Math.sin(a), -u * Math.cos(a)], r0, v0, ang, m, orbit: orbitOf(r0, v0 / sys.kv, a, sys.gm), pts: [sceneAt(-r0, 0)], dots: [sceneAt(-r0, 0)], lastPt: 0,
        rdot: 0, peri: null, aphe: null, period: null });
      b.circle = ang === 0 && Math.abs(v0 / sys.kv - circ(r0, sys.gm)) < 1e-9;
      if (ang !== 0) return;   // (otherwise the start is a turning point)
      const here = { r: r0, v: v0, F: pullAt(r0, b), x: -r0, y: 0 };
      if (b.circle) { b.peri = here; b.aphe = { ...here }; } else if (v0 / sys.kv > circ(r0, sys.gm)) b.peri = here; else b.aphe = here;
    }
    function toStart() {
      if (ctx.traces.d0.t.length) for (const q of ['d', 'v']) {   // (the run before is kept as "앞")
        const now = ctx.traces[`${q}0`], before = ctx.traces[`${q}1`];
        before.clear(); now.t.forEach((t, i) => before.add(t, now.v[i], now.gap[i])); now.clear();
      }
      run.sys = sysNow();
      const { r, v, ang } = startOf(), p = chosen();
      Object.assign(run, { t: 0, grav: true, guessed: false, trio: false, n: 1, stoppedAt: null });
      setBody(bodies[0], r, v, p ? p.m : M_EARTH, ang);
      bodies[0].mesh.material.color.setHex(p ? p.color : bodies[0].color);
      if (ctx.values._trio) { quiet = true; ctx.set('_trio', false); quiet = false; }
      if (run.sys.mA) { const s = 0.13 * Math.cbrt(run.sys.mA); starA.children[0].scale.setScalar(s); starA.children[1].scale.set(s * 6, s * 6, 1); }
      fitScale(); startSweeps(); if (!onEarth(ctx.values)) ctx.seek(0);
      moved = true;
    }
    // the force arrows' scale for this run: at the nearest point, 0.7 of the way to the Sun's surface (the same for all three);
    // never shorter there than twice the shortest true arrow, so a close perihelion still leaves the arrows to shrink along the orbit
    // (it may then reach into the Sun's ball: the arrows are drawn on top — the user, 2026-12-02)
    function fitScale() {
      if (run.sys.mA) {   // (the double star: each arrow 0.7 of half the gap between the stars at their nearest)
        const o = bodies[0].orbit, gap = o.rp * S - 0.13 * Math.cbrt(run.sys.mA) - 0.13;
        run.fScale = Math.max(0.35 * gap, 2 * LEAST) / pullAt(o.rp);
        return;
      }
      run.fScale = Math.min(...bodies.slice(0, run.n).map((b) => Math.max(0.7 * (b.orbit.rp * S - SUN_R - PLANET_R), 2 * LEAST) / forceOf(b.orbit.rp, b.m)));
    }
    function startTrio() {   // a = 1 AU: a circle and two ellipses, put at their perihelia 1.0, 0.6 and 0.3 AU
      ctx.setPlaying(false); toStart();
      [0, 0.4, 0.7].forEach((e, i) => { setBody(bodies[i], 1 - e, Math.sqrt(GM * (1 + e) / (1 - e)) * KMS, M_EARTH); bodies[i].mesh.material.color.setHex(bodies[i].color); });
      Object.assign(run, { trio: true, n: 3 });
      quiet = true; ctx.set('_trio', true); if (!ctx.values.path) ctx.set('path', true); quiet = false;
      fitScale(); startSweeps(); ctx.setPlaying(true); moved = true;
    }
    function spanNow() {   // the equal time of the swept areas: the one chosen, or shorter when the orbit goes round quickly
      const T0 = bodies[0].orbit.period, chosenSpan = Number(ctx.values.span);
      const ok = SPANS.map(Number).filter((s) => s <= T0 / 6 + 1e-9);
      return ok.includes(chosenSpan) ? chosenSpan : (ok.filter((s) => s < chosenSpan).pop() || 0.02);
    }
    function freshSector() { const b = bodies[0]; return { from: run.t, lastPt: run.t, pts: [sceneAt(b.s[0], b.s[1])], area: 0, len: 0, k: run.sector ? run.sector.k + 1 : 0 }; }
    function startSweeps() {
      run.span = spanNow(); run.sweeps = []; run.nextCut = run.t + run.span; run.nextMark = run.t + MARK;
      run.sector = null; run.sector = freshSector();
      for (const id of ['swA', 'swL', 'swLaw']) ctx.traces[id].clear();
    }
    function fitDir(note) {   // the direction kept inside what the board can hold at this distance (the one chosen is kept)
      if (!ctx.advanced) return;
      const lim = angleLimit(dist(), sysNow()), to = Math.max(-lim, Math.min(lim, wantDir));
      if (to !== angle()) { quiet = true; ctx.set('dir', to); quiet = false; }
      if (note && to !== wantDir) say(`모형판에 담기게 방향은 ±${lim}°까지`, handle.position.clone().add(new T.Vector3(0, 0.5, 0)), 1800);
    }
    function fitSpeed(note) {   // the speed kept inside what the board can hold at this distance and direction
      const { lo, hi } = speedRange(dist(), angle() * RAD, sysNow());
      const to = Math.max(lo, Math.min(hi, want));
      if (to !== speedSet()) { quiet = true; ctx.set('speed', to); quiet = false; }
      if (note && to !== want) say(to < want ? `모형판에 담기게 ${fix(hi, 1)} km/s까지` : `${pair() ? '두 별이' : '태양에'} 너무 가까이 가지 않게 ${fix(lo, 1)} km/s부터`, handle.position.clone().add(new T.Vector3(0, 0.5, 0)), 1800);
    }
    const acc = (x, y, gm) => { const r2 = x * x + y * y, k = -gm / (r2 * Math.sqrt(r2)); return [k * x, k * y]; };
    function rk4(s, h, gm) {
      const f = (q) => { const a = acc(q[0], q[1], gm); return [q[2], q[3], a[0], a[1]]; };
      const k1 = f(s), k2 = f(s.map((v, i) => v + h / 2 * k1[i])), k3 = f(s.map((v, i) => v + h / 2 * k2[i])), k4 = f(s.map((v, i) => v + h * k3[i]));
      return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
    const onBoard = (x, y) => Math.abs(x * S) <= BOARD_X - 0.2 && Math.abs(y * S) <= BOARD_Z - 0.15;
    function stepBody(b, h) {   // one step; then what is measured: the turning points, a whole turn
      const [x0, y0] = b.s;
      b.s = run.grav ? rk4(b.s, h, run.sys.gm) : [x0 + b.s[2] * h, y0 + b.s[3] * h, b.s[2], b.s[3]];   // (no gravity: straight on, as fast)
      const [x, y, vx, vy] = b.s, r = Math.hypot(x, y);
      if (b === bodies[0] && run.sector) {   // the area swept (the triangle from the Sun) and the way gone
        run.sector.area += Math.abs(x0 * y - x * y0) / 2; run.sector.len += Math.hypot(x - x0, y - y0);
        if (run.t - run.sector.lastPt >= PT / 4 - 1e-12) { run.sector.pts.push(sceneAt(x, y)); run.sector.lastPt = run.t; }   // (drawn every 0.001 year at most: a fast screen with "느리게" takes far more steps)
      }
      if (!run.grav) return;
      const rdot = x * vx + y * vy;
      if (!b.circle && b.rdot && Math.sign(rdot) !== Math.sign(b.rdot)) {   // a turning point (the nearer end of the step)
        const r0 = Math.hypot(x0, y0), far = b.rdot > 0, useNow = far ? r >= r0 : r <= r0, near = useNow ? r : r0;
        const end = { r: near, v: Math.abs(x * vy - y * vx) / near * KMS * run.sys.kv, F: pullAt(near, b), x: useNow ? x : x0, y: useNow ? y : y0 };   // (the speed there from r × v across: the rate of sweeping)
        if (far) { if (!b.aphe) b.aphe = end; } else if (!b.peri) b.peri = end;
      }
      b.rdot = rdot;
      if (y0 > 0 && y <= 0 && x < 0 && !b.period) { b.period = run.t - h * y / (y - y0); turned(b); }   // back on the line it started from: a whole turn
    }
    function advance(dt) {
      if (run.stoppedAt !== null) { ctx.seek(run.stoppedAt / YEAR_PER_S); return; }
      const lead = bodies[0], slowBy = Math.sqrt(GM / run.sys.gm);
      let left = dt * YEAR_PER_S;
      while (left > 1e-12) {
        let h = left;
        for (let i = 0; i < run.n; i++) h = Math.min(h, 0.003 * slowBy * Math.hypot(bodies[i].s[0], bodies[i].s[1]) ** 1.5);
        h = Math.max(1e-9, Math.min(h, run.nextCut - run.t, run.nextMark - run.t));
        run.t += h; left -= h;
        for (let i = 0; i < run.n; i++) stepBody(bodies[i], h);
        if (run.t - lead.lastPt >= PT - 1e-12) for (let i = 0; i < run.n; i++) { const b = bodies[i]; b.lastPt = run.t; b.pts.push(sceneAt(b.s[0], b.s[1])); }
        if (run.t >= run.nextMark - 1e-12) { run.nextMark += MARK; for (let i = 0; i < run.n; i++) bodies[i].dots.push(sceneAt(bodies[i].s[0], bodies[i].s[1])); }
        if (run.t >= run.nextCut - 1e-12) cutSector();
        if (!run.grav && !onBoard(lead.s[0], lead.s[1])) {
          run.stoppedAt = run.t; stopSoon = true;
          if (run.guessed && ctx.values.guess && !answered) { answered = true; ctx.set('guess', ctx.values.guess); }   // (the answer of the prediction: its option is written anew)
          break;
        }
      }
      for (let i = 0; i < run.n; i++) {   // the last turn only (the path, the marks)
        const b = bodies[i], keep = run.grav ? b.orbit.period : Infinity;
        while (b.pts.length > 2 && b.pts.length * PT > keep) b.pts.shift();
        while (b.dots.length > 1 && b.dots.length * MARK > keep + 1e-9) b.dots.shift();
      }
      while (run.sweeps.length && run.t - run.sweeps[0].from > lead.orbit.period - 1e-9) run.sweeps.shift();   // (the areas of the last turn only)
      if (!run.trio && run.grav) { ctx.traces.d0.add(run.t, Math.hypot(lead.s[0], lead.s[1])); ctx.traces.v0.add(run.t, Math.hypot(lead.s[2], lead.s[3]) * KMS * run.sys.kv); }
      ctx.seek(run.t / YEAR_PER_S); moved = true;
    }
    function cutSector() {   // the equal time is up: this sector is done, the next begins
      run.nextCut += run.span;
      const sec = run.sector;
      if (!sec) return;
      if (sec.lastPt < run.t) sec.pts.push(sceneAt(bodies[0].s[0], bodies[0].s[1]));   // (the sector ends exactly where the planet is)
      if (run.grav && !run.trio && !run.sys.mA) {
        run.sweeps.push({ ...sec, to: run.t });
        ctx.traces.swA.add(run.t, sec.area); ctx.traces.swL.add(run.t, sec.len);
        if (ctx.advanced) { const [x, y, vx, vy] = bodies[0].s; ctx.traces.swLaw.add(run.t, Math.abs(x * vy - y * vx) / 2 * run.span); }   // (the rule: ½ r v sin θ × the time)
      }
      run.sector = freshSector();
    }
    // ---------- a whole turn: the table, the T²–a³ graph ----------
    const k3Points = new Map();
    // a row is written once for the same settings — looked for among the table's own rows, so that after "지우기" it is written again
    const addOnce = (table, row) => { if (!table.rows.some((one) => one.join('|') === row.join('|'))) table.add(row); };
    function turned(b) {
      const peri = b.peri || b.aphe, aphe = b.aphe || b.peri;
      if (!peri) return;
      const a = (peri.r + aphe.r) / 2, T2 = b.period ** 2;
      const key = [run.sys.key, fix(b.r0, 3), fix(b.v0, 2), b.ang].join('|');
      if (run.sys.mA) {   // (the double star: its own table)
        const mt = run.sys.mA + run.sys.mB;
        addOnce(ctx.tables.table2, [String(mt), fix(peri.r, 2), fix(aphe.r, 2), fix(a, 2), fix(b.period, 3), fix(T2 * mt / a ** 3, 3)]);
        return;
      }
      addOnce(ctx.tables.table, [fix(b.r0, 2), fix(b.v0, 1), fix(peri.r, 2), fix(aphe.r, 2), fix(a, 2), fix(b.period, 3), fix(T2 / a ** 3, 3), String(b.ang)]);
      k3Points.set(key, [a ** 3, T2]);
      const tr = ctx.traces.k3; tr.clear();
      [...k3Points.values()].sort((p, q) => p[0] - q[0]).forEach(([x, y]) => tr.add(x, y));
    }
    { const tr = ctx.traces.k3obs;   // (the observed planets: on the graph Mercury to Mars, the board's; in the table all eight)
      OBSERVED.slice(0, 4).map(([, a6, d]) => [(a6 / 149.598) ** 3, (d / 365.256) ** 2]).sort((p, q) => p[0] - q[0]).forEach(([x, y]) => tr.add(x, y));
      const obs = ctx.tables.observed, wipe = obs.clear;
      const fill = () => { for (const [name, a6, d] of OBSERVED) { const a = a6 / 149.598, Ty = d / 365.256; obs.add([name, String(a6), String(d), fix(a, 3), fix(Ty, 3), fix(Ty * Ty / a ** 3, 3)]); } };
      obs.clear = () => { wipe(); fill(); };   // (the observed data are not the student's records: "지우기" leaves them)
      fill();
    }
    function lawLines() {   // the rule's line on the T²–a³ graph: the advanced mode only
      const tr = ctx.traces.k3law; tr.clear();
      if (ctx.advanced) { tr.add(0, 0); tr.add(11, 11); } else ctx.traces.swLaw.clear();
      lawLines2();
    }

    // ---------- drawing ----------
    const at = new T.Vector3(), vec = new T.Vector3(), tmp = new T.Vector3(), sunPoint = new T.Vector3(0, YO, 0);
    function drawSweeps() {
      const pos = fanGeo.attributes.position.array, col = fanGeo.attributes.color.array, y = YO - 0.004;
      let n = 0;
      const one = (sec, c) => {
        for (let k = 1; k < sec.pts.length && n < FAN; k++, n++) {
          const p = sec.pts[k - 1], q = sec.pts[k];
          pos.set([0, y, 0, p.x, y, p.z, q.x, y, q.z], n * 9);
          for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], n * 9 + j * 3);
        }
      };
      for (const sec of run.sweeps) one(sec, FAN_COLORS[sec.k % 2]);
      if (run.sector) one({ pts: [...run.sector.pts, bodies[0].mesh.position] }, FAN_COLORS[run.sector.k % 2]);   // (up to the planet itself)
      fanGeo.setDrawRange(0, n * 3); fanGeo.attributes.position.needsUpdate = fanGeo.attributes.color.needsUpdate = true;
    }
    // the ellipse, once both turning points are known (AU): its centre, the empty focus, the two ends of the long axis, the long axis's way
    function shapeOf(b) {
      if (b.circle) return { cx: 0, cy: 0, fx: 0, fy: 0, b: b.r0 };
      if (!b.peri || !b.aphe) return null;
      const p = b.peri, q = b.aphe, l = Math.hypot(p.x - q.x, p.y - q.y);
      return { cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, fx: p.x + q.x, fy: p.y + q.y, b: Math.sqrt(p.r * q.r), p, q, ux: (p.x - q.x) / l, uy: (p.y - q.y) / l };
    }
    function draw() {
      const on = ctx.values, placing = run.t === 0 && !run.trio, lead = bodies[0], sys = run.sys, twin = !!sys.mA;
      sun.visible = pool.visible = !twin; starA.visible = starB.visible = twin; sunTag.show(!twin);
      cm.forEach((m) => { m.visible = twin; }); if (!twin) L.cm.l.show(false);
      for (let i = 0; i < 3; i++) {
        const b = bodies[i], use = i < run.n;
        b.mesh.visible = use && !twin;
        if (!use || twin) { b.vArrow.visible = b.fArrow.visible = b.path.visible = b.markMesh.visible = false; for (const one of Object.values(b.tags)) one.l.show(false); }
        if (!use || twin) continue;
        const [x, y, vx, vy] = b.s, r = Math.hypot(x, y);
        sceneAt(x, y, at); b.mesh.position.copy(at);
        if (i === 0) grip.position.copy(at);
        setArrow(b.vArrow, at, vec.set(vx * KMS * PER_V, 0, -vy * KMS * PER_V), (placing && i === 0) || on.velocity);
        if (placing && i === 0) { handle.position.copy(at).add(vec); handleGrip.position.copy(handle.position); }
        const long = forceOf(r, b.m) * run.fScale, short = long < LEAST;
        setArrow(b.fArrow, at, vec.set(-x, 0, y).normalize().multiplyScalar(short ? LEAST : long), on.force && run.grav);
        b.fArrow.material.opacity = short ? 0.4 : 1;
        b.tags.v.l.show(b.vArrow.visible && !placing);
        if (b.vArrow.visible && !placing) { b.tags.v.at.copy(at).add(tmp.set(vx, 0, -vy).normalize().multiplyScalar(Math.hypot(vx, vy) * KMS * PER_V + 0.3)); b.tags.v.l.write('속도'); }
        b.tags.f.l.show(b.fArrow.visible && i === 0);
        if (b.fArrow.visible && i === 0) {
          b.tags.f.at.copy(at).add(tmp.set(-x, 0, y).normalize().multiplyScalar((short ? LEAST : long) * 0.55));
          b.tags.f.l.write(`태양의 중력 (= 알짜힘${b.circle ? ' = 구심력' : ''})`);
        }
        b.tags.name.l.show(run.trio); if (run.trio) { b.tags.name.at.copy(at); b.tags.name.l.write(b.letter); }
        b.path.visible = !!on.path; if (on.path) setPath(b.path, b.pts);
        b.markMesh.visible = !!on.marks; if (on.marks) setMarks(b.markMesh, b.dots);
      }
      if (twin) drawPair(on, placing);
      const circleNow = !run.trio && isCircle();
      // the start: the guide line, the speed arrow's handle, the circle's speed on its way
      guide.visible = placing; handle.visible = handleGrip.visible = placing; tick.visible = placing && !chosen();
      const mover = twin ? starB.position : lead.mesh.position;
      if (placing) {
        dashLines(guide, [new T.Vector3(-(twin ? 0.5 : 0.3) * S * sys.kv, YO, 0), new T.Vector3(-1.6 * S * sys.kv, YO, 0)]);
        tick.position.set(mover.x, YO, mover.z + circleSpeed() * PER_V);
      }
      sunAt.set(0, YO, tall() ? -0.95 : -0.6);   // (beside the Sun, away from where the planet is put)
      sunTag.write(on.ellipse && !run.trio ? '태양 (초점)' : '태양');
      L.dist.l.show(placing && !(tall() && on.numbers));
      if (placing) { L.dist.at.set(mover.x - (tall() ? 1.6 : 1.3), YO, tall() ? -0.6 : 0); L.dist.l.write(twin ? `두 별 사이 ${fix(lead.r0, 2)} AU` : `태양까지 ${fix(lead.r0, 2)} AU`); }
      L.speed.l.show(placing);
      if (placing) {
        const dirText = lead.ang ? ` · 방향 ${lead.ang > 0 ? '+' : ''}${minus(String(lead.ang))}° (${lead.ang > 0 ? '바깥쪽' : '안쪽'})` : '';
        L.speed.at.copy(handle.position).add(tall() ? tmp.set(1.0, 0, 0.5) : tmp.set(1.6, 0, 0));
        L.speed.l.write(`${twin ? '별 B의 ' : ''}처음 속력 ${fix(lead.v0, 1)} km/s${circleNow ? ' (원 궤도)' : chosen() ? ` (${chosen().name})` : ''}${dirText}`);
      }
      L.tick.l.show(placing && !circleNow && !chosen()); if (placing) { L.tick.at.copy(tick.position).add(tall() ? tmp.set(-0.6, 0, 0.3) : tmp.set(-0.75, 0, 0)); L.tick.l.write('원 궤도'); }
      // the swept areas
      fan.visible = !!on.sweep && !run.trio && run.grav && !twin;
      if (fan.visible) drawSweeps();
      const lastSec = run.sweeps[run.sweeps.length - 1];
      L.area.l.show(fan.visible && !!lastSec);
      if (fan.visible && lastSec) {   // (the name inside the sector, clear of the Sun's name)
        const mid = lastSec.pts[Math.floor(lastSec.pts.length / 2)], away = Math.hypot(mid.x, mid.z);
        L.area.at.copy(mid).multiplyScalar(Math.max(0.55, Math.min(1, 1.1 / away))).setY(YO); L.area.l.write(`${fix(lastSec.area, 3)} AU²`);
      }
      // the ellipse's parts
      const shape = !run.trio && run.grav && !twin ? shapeOf(lead) : null;
      const showShape = !!on.ellipse && !!shape && !lead.circle;
      axes.visible = empty.visible = showShape; centre.forEach((m) => { m.visible = showShape; });
      for (const id of ['centre', 'empty', 'peri', 'aphe', 'major', 'minor']) L[id].l.show(showShape);
      if (showShape) {
        const c = sceneAt(shape.cx, shape.cy), f2 = sceneAt(shape.fx, shape.fy), p = sceneAt(shape.p.x, shape.p.y), q = sceneAt(shape.q.x, shape.q.y);
        const top = sceneAt(shape.cx - shape.uy * shape.b, shape.cy + shape.ux * shape.b);   // (the end of the short axis, a quarter turn from the long one)
        const along = tmp.set(shape.ux * S, 0, -shape.uy * S).normalize().clone(), side = new T.Vector3(-along.z, 0, along.x);   // (in the scene: the long axis's way, and across it)
        centre.forEach((m) => m.position.copy(c)); empty.position.copy(f2);
        dashLines(axes, [p, q, c, top]);
        L.centre.at.copy(c).addScaledVector(side, tall() ? -0.55 : 0.3); L.centre.l.write('중심');
        L.empty.at.copy(f2).addScaledVector(side, tall() ? 1.3 : 0.45); L.empty.l.write('초점 (아무것도 없음)');
        L.peri.at.copy(p).addScaledVector(tall() ? side : along, tall() ? 0.75 : 0.55); L.peri.l.write('근일점');   // (upright: beside the end, not past it)
        L.aphe.at.copy(q).addScaledVector(tall() ? side : along, tall() ? 0.75 : -0.55); L.aphe.l.write('원일점');
        L.major.at.copy(c).lerp(q, 0.5).addScaledVector(side, tall() ? -1.2 : -0.45); L.major.l.write('긴반지름');
        L.minor.at.copy(c).lerp(top, 0.5).addScaledVector(along, 0.25); L.minor.l.write('짧은반지름');
      }
      L.state.l.show(!!on.ellipse && lead.circle && !run.trio && run.grav && !twin);
      if (on.ellipse && lead.circle) { L.state.at.set(0, YO, 0.75); L.state.l.write('원: 중심과 두 초점이 모두 태양에'); }
      // the two distances to the foci
      const showFoci = !!on.foci && !!shape;
      fociLines.visible = showFoci; L.foci.l.show(showFoci && !tall());   // (upright: the sum is written in the list instead)
      if (showFoci) {
        const f2 = sceneAt(shape.fx, shape.fy), d1 = Math.hypot(lead.s[0], lead.s[1]), d2 = Math.hypot(lead.s[0] - shape.fx, lead.s[1] - shape.fy);
        dashLines(fociLines, [lead.mesh.position, sunPoint, lead.mesh.position, f2]);
        L.foci.at.copy(lead.mesh.position).add(tmp.set(0, 0, lead.s[1] > shape.cy ? -0.45 : 0.45));
        L.foci.l.write(`${fix(d1, 2)} AU + ${fix(d2, 2)} AU = ${fix(d1 + d2, 2)} AU`);
      }
      // the list of values, and (advanced) the rules
      L.list.l.show(!!on.numbers);
      const rules = on.numbers && ctx.advanced && run.grav && !run.trio ? ruleLines() : [];   // (upright: short, and in the list)
      if (on.numbers) { L.list.at.set(tall() ? -5.6 : -6.2, YO, tall() ? 0 : -2.6); L.list.l.write([...listLines(), ...(tall() ? rules : [])].join('<br>')); }
      L.rule.l.show(rules.length > 0 && !tall());
      if (rules.length) { L.rule.at.set(4.8, YO + 1.8, -3.6); L.rule.l.write(rules.join('<br>')); }   // (wide: above the back of the board on the right, the values' list being on the left)
    }
    // the double star: each star on its own ellipse about the centre of mass (B: kv times the separation; A: kA times, the other way)
    function drawPair(on, placing) {
      const sys = run.sys, [x, y, vx, vy] = bodies[0].s, kB = sys.kv, kA = sys.kA, r = Math.hypot(x, y);
      const pB = sceneAt(kB * x, kB * y), pA = sceneAt(-kA * x, -kA * y);
      starB.position.copy(pB); starA.position.copy(pA); grip.position.copy(pB);
      const vB = new T.Vector3(kB * vx * KMS * PER_V, 0, -kB * vy * KMS * PER_V), vA = new T.Vector3(-kA * vx * KMS * PER_V, 0, kA * vy * KMS * PER_V);
      const [bB, bA] = [bodies[0], bodies[1]];
      setArrow(bB.vArrow, pB, vB, placing || on.velocity); setArrow(bA.vArrow, pA, vA, placing || on.velocity);
      if (placing) { handle.position.copy(pB).add(vB); handleGrip.position.copy(handle.position); }
      const long = pullAt(r) * run.fScale, short = long < LEAST, toA = new T.Vector3(-x, 0, y).normalize();
      setArrow(bB.fArrow, pB, toA.clone().multiplyScalar(short ? LEAST : long), on.force); setArrow(bA.fArrow, pA, toA.clone().multiplyScalar(-(short ? LEAST : long)), on.force);
      for (const b of [bB, bA]) b.fArrow.material.opacity = short ? 0.4 : 1;
      const tagOf = (b, p, v, f, name, pull) => {
        b.tags.v.l.show(b.vArrow.visible && !placing); if (b.vArrow.visible && !placing) { b.tags.v.at.copy(p).add(v).add(v.clone().normalize().multiplyScalar(0.3)); b.tags.v.l.write('속도'); }
        b.tags.f.l.show(b.fArrow.visible); if (b.fArrow.visible) { b.tags.f.at.copy(p).addScaledVector(f, (short ? LEAST : long) * 0.55); b.tags.f.l.write(pull); }
        b.tags.name.l.show(true); b.tags.name.at.copy(p); b.tags.name.l.write(name);
      };
      tagOf(bB, pB, vB, toA, '별 B', 'A가 B를 당기는 중력'); tagOf(bA, pA, vA, toA.clone().negate(), '별 A', 'B가 A를 당기는 중력');
      bB.path.visible = bA.path.visible = !!on.path;
      if (on.path) { setPath(bB.path, bB.pts, kB); setPath(bA.path, bB.pts, -kA); }
      bB.markMesh.visible = bA.markMesh.visible = !!on.marks;
      if (on.marks) { setMarks(bB.markMesh, bB.dots, kB); setMarks(bA.markMesh, bB.dots, -kA); }
      cm.forEach((m) => m.position.set(0, YO, 0));
      L.cm.l.show(true); L.cm.at.set(0, YO, tall() ? -0.6 : 0.4); L.cm.l.write('질량 중심');
    }
    function listLines() {
      const lead = bodies[0];
      if (run.trio) return ['긴반지름이 모두 1.00 AU인 세 궤도', ...bodies.map((b) => `${b.letter}: 근일점 ${fix(b.r0, 2)} AU · ${b.period ? `주기 ${fix(b.period, 3)}년` : '주기: 한 바퀴 돌면 잽니다'}`)];
      const [x, y, vx, vy] = lead.s, r = Math.hypot(x, y), p = chosen(), sys = run.sys;
      const out = [];
      if (sys.mA) {
        const vr = Math.hypot(vx, vy) * KMS;
        out.push(sys.mA === 1 ? '별 A, 별 B: 모두 태양 질량과 같음' : `별 A: 태양 질량의 ${sys.mA}배 · 별 B: 태양 질량과 같음`, `두 별 사이의 거리 ${fix(r, 2)} AU`);
        if (!tall()) out.push(`속력 — 별 A ${fix(vr * sys.kA, 1)} km/s · 별 B ${fix(vr * sys.kv, 1)} km/s`);
        out.push(`서로 당기는 중력 ${sci(pullAt(r))} N씩 (크기가 같고 방향이 반대)`);
        if (lead.peri && lead.aphe) out.push(`가장 가까울 때 ${fix(lead.peri.r, 2)} AU · 가장 멀 때 ${fix(lead.aphe.r, 2)} AU`);
        out.push(lead.period ? `주기 ${fix(lead.period, 3)}년` : '주기: 한 바퀴 돌면 잽니다', '질량 중심은 움직이지 않음');
        return out;
      }
      if (p) out.push(`${p.name} (실제 궤도)`);
      out.push(`태양까지의 거리 ${fix(r, 2)} AU · 속력 ${fix(Math.hypot(vx, vy) * KMS, 1)} km/s`);
      if (!run.grav) { out.push('중력이 없다면: 그 순간의 속도 방향으로 곧게 나아감(속력 그대로)'); return out; }
      if (!tall()) out.push(`태양의 중력 ${sci(forceOf(r, lead.m))} N`);   // (upright: fewer lines, the force is in the turning points' lines)
      if (ctx.advanced) {   // (the angle between the velocity and the pull: under 90°, the planet speeds up)
        const th = Math.acos(Math.max(-1, Math.min(1, -(x * vx + y * vy) / (r * Math.hypot(vx, vy))))) / RAD;
        out.push(`속도와 중력 사이의 각 ${fix(th, 0)}° — ${Math.abs(th - 90) < 0.5 ? '빨라지지도 느려지지도 않음' : th < 90 ? '빨라지는 중' : '느려지는 중'}`);
      }
      const one = (name, q) => (q ? `${name}: ${fix(q.r, 2)} AU · ${fix(q.v, 1)} km/s · 중력 ${sci(q.F)} N` : `${name}: 지나면 잽니다`);
      const brief = tall() && ctx.advanced;   // (upright in the advanced mode: the turning points are in the rules' lines)
      if (brief) { /* (the rules follow) */ } else if (lead.circle) out.push(`원 궤도: 거리 ${fix(lead.r0, 2)} AU, 속력 ${fix(lead.v0, 1)} km/s 그대로`);
      else out.push(one('근일점', lead.peri), one('원일점', lead.aphe));
      if (!brief) out.push(lead.period ? `주기 ${fix(lead.period, 3)}년` : '주기: 한 바퀴 돌면 잽니다');
      if (ctx.values.sweep) {
        const lastSec = run.sweeps[run.sweeps.length - 1], before = run.sweeps[run.sweeps.length - 2];
        const why = run.span !== Number(ctx.values.span) ? ` — ${ctx.values.span}년은 이 궤도에서 너무 길어서` : '';
        if (!tall() || why) out.push(`같은 시간(${run.span}년) 동안${why}`);
        out.push(lastSec ? `${tall() && !why ? `${run.span}년 동안 ` : ''}쓸고 지나간 면적 ${fix(lastSec.area, 3)} AU² · 이동 거리 ${fix(lastSec.len, 3)} AU` : '쓸고 지나간 면적: 한 구간이 지나면 잽니다');
        if (before && !tall()) out.push(`앞 구간: 면적 ${fix(before.area, 3)} AU² · 이동 거리 ${fix(before.len, 3)} AU`);
      }
      if (tall() && ctx.values.foci) { const shape = shapeOf(lead); if (shape) { const d2 = Math.hypot(x - shape.fx, y - shape.fy); out.push(`두 초점까지: ${fix(r, 2)} AU + ${fix(d2, 2)} AU = ${fix(r + d2, 2)} AU`); } }
      out.push('행성에 작용하는 힘: 태양의 중력뿐');
      return out;
    }
    const UNROUNDED = '(반올림하기 전의 값으로 계산)';
    function ruleLines() {   // (advanced) the rules, with the numbers of this run
      const lead = bodies[0], [x, y, vx, vy] = lead.s, r = Math.hypot(x, y), sys = run.sys, out = [];
      const both = lead.peri && lead.aphe, a = both ? (lead.peri.r + lead.aphe.r) / 2 : null;
      if (sys.mA && tall()) {
        const mt = sys.mA + sys.mB;
        out.push(both ? `T² = a³ ÷ (M<sub>A</sub> + M<sub>B</sub>) = ${fix(a, 3)}³ ÷ ${mt} = ${fix(a ** 3 / mt, 3)}${lead.period ? ` (잰 T² ${fix(lead.period ** 2, 3)})` : ''}` : '주기의 제곱(T²) = 긴반지름³(a³) ÷ 두 별의 질량의 합(M<sub>A</sub> + M<sub>B</sub>)');
        return out;
      }
      if (sys.mA) {
        const mt = sys.mA + sys.mB;
        out.push('주기의 제곱(T²) = 긴반지름³(a³) ÷ 두 별의 질량의 합(M<sub>A</sub> + M<sub>B</sub>)', '(AU, 년, 태양 질량으로 잴 때. a는 두 별 사이 거리로 잼)');
        if (both) out.push(`= ${fix(a, 3)}³ ÷ ${mt} = ${fix(a ** 3 / mt, 3)}${lead.period ? ` (잰 T² = ${fix(lead.period ** 2, 3)})` : ''}`, UNROUNDED);
        return out;
      }
      if (tall()) {   // (upright: short forms)
        out.push(`면적 속도 = ½ × r × v × sin(사이각) = ${fix(Math.abs(x * vy - y * vx) / 2, 3)} AU²/년 (늘 같음)`);
        if (both && !lead.circle) {
          out.push(`근일점 ${fix(lead.peri.r, 3)} × ${fix(lead.peri.v, 2)} = 원일점 ${fix(lead.aphe.r, 3)} × ${fix(lead.aphe.v, 2)} (거리 × 속력)`);
          out.push(`이심률(e) = (r원 − r근) ÷ (r원 + r근) = ${fix((lead.aphe.r - lead.peri.r) / (lead.aphe.r + lead.peri.r), 3)}`);
        }
        out.push(both ? `T² = 4π²a³ ÷ GM = a³ = ${fix(a ** 3, 3)}${lead.period ? ` (잰 T² ${fix(lead.period ** 2, 3)})` : ''}` : '주기의 제곱(T²) = 4π² × 긴반지름³(a³) ÷ (G × M)');
        return out;
      }
      out.push('만유인력(F) = 만유인력 상수(G) × 태양의 질량(M) × 행성의 질량(m) ÷ 거리²(r²)');
      out.push(`= 6.67 × 10⁻¹¹ × ${sci(M_SUN)} × ${sci(lead.m)} ÷ (${sci(r * AU_M)} m)² = ${sci(forceOf(r, lead.m))} N`);
      out.push(`면적 속도 = ½ × 거리(r) × 속력(v) × sin(두 방향 사이의 각) = ${fix(Math.abs(x * vy - y * vx) / 2, 3)} AU²/년 (늘 같음)`);
      if (both && !lead.circle) {
        out.push(`근일점과 원일점에서 거리 × 속력: ${fix(lead.peri.r, 3)} × ${fix(lead.peri.v, 2)} = ${fix(lead.aphe.r, 3)} × ${fix(lead.aphe.v, 2)} = ${fix(lead.peri.r * lead.peri.v, 1)} AU·km/s`);
        out.push(`이심률(e) = (원일점 거리 − 근일점 거리) ÷ (원일점 거리 + 근일점 거리) = ${fix((lead.aphe.r - lead.peri.r) / (lead.aphe.r + lead.peri.r), 3)}`);
      }
      out.push('주기의 제곱(T²) = 4π² × 긴반지름³(a³) ÷ (G × M)');
      if (both) out.push(`AU와 년으로 재면 4π² ÷ GM = 1이라 T² = a³ = ${fix(a, 3)}³ = ${fix(a ** 3, 3)}${lead.period ? ` (잰 T² = ${fix(lead.period ** 2, 3)})` : ''}`, UNROUNDED);
      return out;
    }

    // ====================================== the Earth and its satellites ======================================
    // The Earth on the same board, 5 cm in radius — to scale with the orbits (one unit of the scene is 12,742 km); its axis upright, the
    // board its equator's plane; it turns once in 24 hours. A satellite goes round on a circle at v = √(GM/r) (the basic mode: circles
    // only — the textbook's p. 37; falling and escaping are M-05's). Lengths in 10⁴ km, time in hours (a second of the clock is an hour).
    const SE = 0.5 / 0.6371, GME = 3.982e14, GME_H = GME / 1e21 * 3600 * 3600, R_E = 0.6371;   // units per 10⁴ km; GM (m³/s², 10⁴ km³/h² — the textbook's G × 5.97 × 10²⁴ kg); the radius (10⁴ km)
    const KMS_E = 1e4 / 3600, PER_V2 = 0.1, MARK2 = 0.25, A_SURF = GME / (R_E * 1e7) ** 2;   // 10⁴ km/h in km/s; 1 km/s is 1 cm; marks every 0.25 h; g at the surface
    const comma = (n) => Math.round(n).toLocaleString('en-US');
    const at2 = (x, y, out = new T.Vector3()) => out.set(x * SE, YO, -y * SE);
    const G2 = new T.Group(); world.add(G2);
    const earthTex = kit.canvasTexture(512, 256, (g, w, h) => {   // (no continents: the sea, the meridians and parallels every 30°, the equator)
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#5f93c9'); grd.addColorStop(0.5, '#2f6fae'); grd.addColorStop(1, '#5f93c9');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
      for (let k = 0; k < 12; k++) { const x = k * w / 12; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (const lat of [-60, -30, 30, 60]) { const y = h / 2 - lat / 180 * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    });
    const earth = new T.Group(); earth.position.set(0, YO, 0); G2.add(earth);
    add(earth, new T.SphereGeometry(0.5, 48, 32), new T.MeshStandardMaterial({ map: earthTex, roughness: 0.7 }), 0, 0, 0, false, false);
    add(earth, new T.SphereGeometry(0.03, 12, 8), kit.glow(0xd9584a), -0.5 * Math.cos(37 * RAD), 0.5 * Math.sin(37 * RAD), 0, false, false);   // (Korea: 37° N, on the −x side at the start)
    function satOf() {   // a small satellite (1.2 cm across its panels, along its way so they keep outside the Earth however low it flies); hidden behind the Earth like any body
      const g = new T.Group(); G2.add(g);
      const parts = [add(g, box(0.04, 0.03, 0.03), mat(0xd8b25a, { roughness: 0.5, metalness: 0.3 }), 0, 0, 0, false, false),
        add(g, box(0.025, 0.004, 0.04), mat(0x2f4f9a, { roughness: 0.4 }), 0, 0, 0.045, false, false), add(g, box(0.025, 0.004, 0.04), mat(0x2f4f9a, { roughness: 0.4 }), 0, 0, -0.045, false, false)];
      const grip2 = add(g, new T.SphereGeometry(0.35, 10, 8), new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, false, false);
      return { g, parts, grip: grip2, vArrow: arrowOf(BLUE, 0.03), fArrow: arrowOf(GREEN, 0.012), path: pathOf(0xe3c26b), markMesh: marksOf(0xd8b25a, 0.04),
        tags: { v: labelOf(), f: labelOf(), name: labelOf(false, 0.15) } };
    }
    const sats2 = [satOf(), satOf()];
    const lonLine = dashesOf(), guide2 = dashesOf();
    G2.add(lonLine); G2.add(guide2);
    const L2 = Object.fromEntries(['start', 'speed', 'earth', 'korea'].map((id) => [id, labelOf()]));
    L2.list = labelOf(true, -0.01); L2.rule = labelOf(true, -0.01);
    // run2: the time (hours), the satellites on their circles (r: 10⁴ km, m: kg, v: 10⁴ km/h, w: rad/h; the time of a whole turn once seen)
    const satR = () => Math.round(ctx.values.sat / 10) * 10 / 1e4, satM = () => Number(ctx.values.satMass);
    const pullE = (r, m) => GME * m / (r * 1e7) ** 2;   // N
    const satState = (r, m) => { const v = Math.sqrt(GME_H / r); return { r, m, v, w: v / r, period: null }; };
    const run2 = { t: 0, two: false, sats: [], kF: 1 };
    function toStart2() {
      run2.t = 0; run2.two = false; run2.sats = [satState(satR(), satM())];
      if (ctx.values._two) { quiet = true; ctx.set('_two', false); quiet = false; }
      fit2(); if (onEarth(ctx.values)) ctx.seek(0); moved = true;
    }
    // the force arrows' scale, one for every orbit (only circles here: comparing orbits is the point — the user, 2026-12-02):
    // the heaviest satellite (2,000 kg) on the lowest orbit (6,700 km) reaches 0.85 of the way to the Earth's middle
    function fit2() { run2.kF = 0.85 * 0.67 * SE / pullE(0.67, 2000); }
    function startTwo() {   // r and 2r: 7,000 km and 14,000 km, 1,000 kg each, set off together from the left
      ctx.setPlaying(false); toStart2();
      run2.two = true; run2.sats = [satState(0.7, 1000), satState(1.4, 1000)];
      quiet = true; ctx.set('_two', true); if (!ctx.values.path) ctx.set('path', true); quiet = false;
      fit2(); ctx.setPlaying(true); moved = true;
    }
    const pts2 = { ev: new Map(), ea: new Map(), et: new Map() };
    function turned2(s) {   // a whole turn: the table and the three graphs (each a point for each orbit and mass tried)
      const km = s.r * 1e4, vk = s.v * KMS_E, F = pullE(s.r, s.m), a = GME / (s.r * 1e7) ** 2;
      addOnce(ctx.tables.table3, [comma(km), comma(km - R_E * 1e4), comma(s.m), fix(vk, 2), fix(s.period, 2), comma(F), fix(a, 3), fix(s.period ** 2 / s.r ** 3, 2)]);
      pts2.ev.set(comma(km), [s.r, vk]); pts2.ea.set(comma(km), [1 / s.r ** 2, a]); pts2.et.set(comma(km), [s.r ** 3, s.period ** 2]);
      for (const id of ['ev', 'ea', 'et']) { const tr = ctx.traces[id]; tr.clear(); [...pts2[id].values()].sort((p, q) => p[0] - q[0]).forEach(([x, y]) => tr.add(x, y)); }
    }
    { const tr = ctx.traces.eaObs;   // (the Moon, 384,400 km — its pull, the same as its centripetal acceleration; an apple at the surface)
      [[1 / 38.44 ** 2, GME / 3.844e8 ** 2], [1 / R_E ** 2, A_SURF]].forEach(([x, y]) => tr.add(x, y)); }
    function advance2(dt) {
      run2.t += dt;
      for (const s of run2.sats) if (!s.period && s.w * run2.t >= TAU - 1e-12) { s.period = TAU / s.w; turned2(s); }
      ctx.seek(run2.t); moved = true;
    }
    const angleOf = (s, t = run2.t) => Math.PI + s.w * t;   // (from the left, round anticlockwise seen from above — the way the Earth turns)
    function hide1() {
      for (const o of [sun, pool, starA, starB, guide, handle, tick, fan, axes, fociLines, empty, ...centre, ...cm]) o.visible = false;
      for (const b of bodies) { b.mesh.visible = b.vArrow.visible = b.fArrow.visible = b.path.visible = b.markMesh.visible = false; for (const one of Object.values(b.tags)) one.l.show(false); }
      for (const one of Object.values(L)) one.l.show(false);
      sunTag.show(false);
    }
    function hide2() {
      G2.visible = false;
      for (const s of sats2) { s.vArrow.visible = s.fArrow.visible = s.path.visible = s.markMesh.visible = false; for (const one of Object.values(s.tags)) one.l.show(false); }
      for (const one of Object.values(L2)) one.l.show(false);
    }
    function draw2() {
      const on = ctx.values, placing = run2.t === 0 && !run2.two, t = run2.t;
      G2.visible = true;
      earth.rotation.y = TAU * t / 24;   // (once in 24 hours)
      sats2.forEach((one, i) => {
        const s = run2.sats[i], use = !!s;
        one.g.visible = use;
        if (!use) { one.vArrow.visible = one.fArrow.visible = one.path.visible = one.markMesh.visible = false; for (const tg of Object.values(one.tags)) tg.l.show(false); return; }
        const th = angleOf(s), p = at2(s.r * Math.cos(th), s.r * Math.sin(th));
        one.g.position.copy(p); one.g.rotation.y = th;
        const vk = s.v * KMS_E, vv = new T.Vector3(-Math.sin(th), 0, -Math.cos(th)).multiplyScalar(vk * PER_V2);
        setArrow(one.vArrow, p, vv, placing || on.velocity);
        const long = pullE(s.r, s.m) * run2.kF, short = long < one.fArrow.userData.least, inward = new T.Vector3(-Math.cos(th), 0, Math.sin(th));
        setArrow(one.fArrow, p, inward.clone().multiplyScalar(short ? one.fArrow.userData.least : long), on.force);
        one.fArrow.material.opacity = short ? 0.4 : 1;
        one.tags.v.l.show(one.vArrow.visible && !placing); if (one.vArrow.visible && !placing) { one.tags.v.at.copy(p).add(vv).add(vv.clone().normalize().multiplyScalar(0.25)); one.tags.v.l.write('속도'); }
        one.tags.f.l.show(one.fArrow.visible && i === 0);
        if (one.fArrow.visible && i === 0) { one.tags.f.at.copy(p).addScaledVector(inward, (short ? one.fArrow.userData.least : long) * 0.5 + 0.1); one.tags.f.l.write('지구의 중력 (= 알짜힘 = 구심력)'); }
        one.tags.name.l.show(run2.two); if (run2.two) { one.tags.name.at.copy(p); one.tags.name.l.write(i === 0 ? 'r' : '2r'); }
        one.path.visible = !!on.path;
        if (on.path) {   // (the way it has come, at most a whole turn)
          const pts = [], to = Math.min(s.w * t, TAU), n = Math.max(2, Math.ceil(to / (3 * RAD)));
          for (let k = 0; k <= n; k++) { const a = Math.PI + to * k / n; pts.push(at2(s.r * Math.cos(a), s.r * Math.sin(a))); }
          setPath(one.path, pts);
        }
        one.markMesh.visible = !!on.marks;
        if (on.marks) {   // (every 0.25 h, over the last turn)
          const T0 = TAU / s.w, pts = [];
          for (let k = Math.max(0, Math.ceil((t - T0) / MARK2 + 1e-9)); k * MARK2 <= t + 1e-9; k++) { const a = angleOf(s, k * MARK2); pts.push(at2(s.r * Math.cos(a), s.r * Math.sin(a))); }
          setMarks(one.markMesh, pts);
        }
      });
      const s0 = run2.sats[0], first = sats2[0];
      guide2.visible = placing;
      if (placing) dashLines(guide2, [at2(-0.67, 0), at2(-4.5, 0)]);
      L2.start.l.show(placing);
      if (placing) { L2.start.at.copy(first.g.position).add(tall() ? new T.Vector3(-0.9, 0, -0.5) : new T.Vector3(0, 0, -0.45)); L2.start.l.write(`궤도 반지름 ${comma(s0.r * 1e4)} km (높이 ${comma(s0.r * 1e4 - R_E * 1e4)} km)`); }
      L2.speed.l.show(placing);
      if (placing) { L2.speed.at.copy(first.g.position).add(new T.Vector3(0, 0, s0.v * KMS_E * PER_V2 + 0.3)); L2.speed.l.write(`원 궤도 속력 ${fix(s0.v * KMS_E, 2)} km/s`); }
      L2.earth.l.show(true); L2.earth.at.set(0.75, YO, 0.5); L2.earth.l.write('지구');
      // the Earth's turning: the line through Korea's longitude (a satellite going round with it stays above the same place)
      lonLine.visible = !!on.spin; L2.korea.l.show(!!on.spin);
      if (on.spin) {
        const k = Math.PI + TAU * t / 24, u = new T.Vector3(Math.cos(k), 0, -Math.sin(k));
        dashLines(lonLine, [new T.Vector3(0, YO, 0).addScaledVector(u, 0.55), new T.Vector3(0, YO, 0).addScaledVector(u, 4.6 * SE)]);
        L2.korea.at.set(0, YO, 0).addScaledVector(u, 4.75 * SE); L2.korea.l.write('우리나라의 경도');
      }
      L2.list.l.show(!!on.numbers);
      // (upright: the board's long side runs up the screen, as for the Sun; the rules, short, join the list)
      const rules = on.numbers && ctx.advanced ? ruleLines2() : [];
      if (on.numbers) { L2.list.at.set(tall() ? -8.2 : -5.6, YO, tall() ? 0 : -2.4); L2.list.l.write([...listLines2(), ...(tall() ? rules : [])].join('<br>')); }
      L2.rule.l.show(rules.length > 0 && !tall());
      if (rules.length && !tall()) { L2.rule.at.set(3.4, YO + 1.4, -3.4); L2.rule.l.write(rules.join('<br>')); }
    }
    // (advanced) the rules with the numbers of this run, and their lines on the three graphs
    const GEO_R = Math.cbrt(GME * 86400 ** 2 / (4 * Math.PI ** 2)) / 1e7;   // 10⁴ km: the circle that goes round in 24 hours
    function ruleLines2() {
      if (run2.two) {
        const out = ['속력(v) = √(G × M ÷ r): 반지름이 2배면 1 ÷ √2 = 0.707배', '주기(T) = 2πr ÷ v: 반지름이 2배면 2√2 = 2.828배', '만유인력(F) = G × M × m ÷ r²: 반지름이 2배면 0.25배'];
        return tall() ? ['v = √(GM ÷ r): 2r이면 0.707배 · T = 2πr ÷ v: 2r이면 2.828배', 'F = GMm ÷ r²: 2r이면 0.25배'] : out;
      }
      const sat = run2.sats[0], rm = sat.r * 1e7, vk = sat.v * KMS_E, k = TAU ** 2 / GME_H;
      if (tall()) {
        return [`v = √(GM ÷ r) = ${fix(vk, 2)} km/s · 가속도 = GM ÷ r² = ${fix(GME / rm ** 2, 2)} m/s²`, `T² ÷ r³ = 4π² ÷ GM = ${fix(k, 2)} 시간²/(만 km)³`,
          `정지 위성(T = 24시간): r³ = GMT² ÷ 4π² → r = ${comma(GEO_R * 1e4)} km`];
      }
      return ['속력(v) = √(만유인력 상수(G) × 지구의 질량(M) ÷ 궤도 반지름(r))', `= √(6.67 × 10⁻¹¹ × 5.97 × 10²⁴ ÷ ${sci(rm)} m) = ${fix(vk, 2)} km/s`,
        `주기(T) = 2π × 궤도 반지름(r) ÷ 속력(v) = ${fix(TAU / sat.w, 2)}시간`, `중력 가속도 = G × M ÷ r² = ${fix(GME / rm ** 2, 3)} m/s²`,
        `T² ÷ r³ = 4π² ÷ (G × M) = ${fix(k, 2)} 시간²/(만 km)³ — 지구의 질량으로 정해짐`,
        `정지 위성(T = 24시간): r³ = G × M × T² ÷ 4π² → r = ${comma(GEO_R * 1e4)} km (높이 ${comma((GEO_R - R_E) * 1e4)} km)`];
    }
    function lawLines2() {   // (cleared in the basic mode)
      const v = ctx.traces.evLaw, a = ctx.traces.eaLaw, t = ctx.traces.etLaw;
      v.clear(); a.clear(); t.clear();
      if (!ctx.advanced) return;
      for (let r = 0.6; r <= 5.0001; r += 0.05) v.add(r, Math.sqrt(GME_H / r) * KMS_E);
      a.add(0, 0); a.add(2.6, GME / 1e14 * 2.6);
      t.add(0, 0); t.add(95, TAU ** 2 / GME_H * 95);
    }
    function listLines2() {
      const out = [];
      if (run2.two) {
        const [a, b] = run2.sats, va = a.v * KMS_E, vb = b.v * KMS_E, Fa = pullE(a.r, a.m), Fb = pullE(b.r, b.m);
        out.push('반지름이 r, 2r인 두 위성 (질량 1,000 kg씩)', `궤도 반지름 ${comma(a.r * 1e4)} km : ${comma(b.r * 1e4)} km`,
          `속력 ${fix(va, 2)} : ${fix(vb, 2)} km/s = 1 : ${fix(vb / va, 3)}`,
          a.period && b.period ? `주기 ${fix(a.period, 2)} : ${fix(b.period, 2)} 시간 = 1 : ${fix(b.period / a.period, 3)}` : '주기: 두 위성이 한 바퀴 돌면 잽니다',
          `지구의 중력 ${comma(Fa)} : ${comma(Fb)} N = 1 : ${fix(Fb / Fa, 3)}`, '인공위성에 작용하는 힘: 지구의 중력뿐');
        return out;
      }
      const s = run2.sats[0], km = s.r * 1e4, a = GME / (s.r * 1e7) ** 2;
      out.push(`궤도 반지름 ${comma(km)} km · 높이 ${comma(km - R_E * 1e4)} km`, `속력 ${fix(s.v * KMS_E, 2)} km/s (원 궤도)`,
        `지구의 중력 ${comma(pullE(s.r, s.m))} N (인공위성 ${comma(s.m)} kg)`, `이 높이의 중력 가속도 ${fix(a, 2)} m/s² — 지표면의 ${fix(a / A_SURF, 2)}배`,
        s.period ? `주기 ${fix(s.period, 2)}시간` : '주기: 한 바퀴 돌면 잽니다');
      if (ctx.values.spin) out.push('지구의 자전: 24시간에 한 바퀴');
      out.push('인공위성에 작용하는 힘: 지구의 중력뿐');
      return out;
    }
    const tool2 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const one = sats2[0], found = ray.intersectObjects([...one.parts, one.grip], false)[0];
        return found ? { kind: 'sat' } : null;
      },
      cursor: (g) => (g ? 'grab' : ''),
      start(g, r) {
        if (!r.intersectPlane(flat, hit)) return false;
        grab = { kind: 'sat', moved: false, from: hit.clone(), off: -hit.x / SE - satR() };
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(flat, hit)) return;
        if (ctx.locked.has('sat')) { say('잠금', sats2[0].g.position.clone().add(new T.Vector3(0, 0.5, 0))); return; }
        if (!grab.moved && hit.distanceTo(grab.from) < 0.12) return;   // (not yet a drag: a press that does not move is a tap)
        if (!grab.moved) {   // (a satellite going round is caught: back to where it was put)
          grab.moved = true;
          if (run2.t > 0 || run2.two) { ctx.setPlaying(false); toStart2(); }
          grab.off = -grab.from.x / SE - satR();
        }
        const to = Math.max(6700, Math.min(45000, Math.round((-hit.x / SE - grab.off) * 1e3) * 10));
        if (to !== Number(ctx.values.sat)) ctx.set('sat', to);
      },
      end() {
        const tap = grab && !grab.moved;
        grab = null; if (!tipUntil) tip.show(false); moved = true;
        if (tap && run2.t === 0 && !run2.two) ctx.setPlaying(true);   // (the satellite, tapped: it sets off)
      },
    };
    const earthNow = () => onEarth(ctx.values);
    const lookFor = () => (earthNow() ? (tall() ? { target: [-2.4, 0.5, 0], r: 25, theta: Math.PI / 2, phi: 0.3 } : { target: [0, 0.5, 0.4], r: 11, theta: 0, phi: 0.9 })
      : tall() ? { target: [1.5, 0.5, 0], r: 19, theta: Math.PI / 2, phi: 0.35 } : { target: [1, 0.5, 0.6], r: 17.5, theta: 0, phi: 0.9 });

    // ---------- dragging: the planet (or star B) along the line, the handle along the way round (advanced: any way within 80°) ----------
    const ray = new T.Raycaster(), hit = new T.Vector3(), flat = new T.Plane(new T.Vector3(0, 1, 0), -YO);
    const moverPos = () => (run.sys.mA ? starB.position : bodies[0].mesh.position);
    const tool1 = {
      pick(r) {
        ray.ray.copy(r); world.updateMatrixWorld(true);
        const placing = run.t === 0 && !run.trio, body = pair() ? starB.children[0] : bodies[0].mesh;
        const found = ray.intersectObjects(placing ? [handle, handleGrip, body, grip] : [body, grip], false)[0];
        return found ? found.object.userData.grip : null;
      },
      cursor: (g) => (g ? 'grab' : ''),
      start(g, r) {
        if (!r.intersectPlane(flat, hit)) return false;
        grab = { kind: g.kind, moved: false, from: hit.clone() };
        return true;
      },
      move(r) {
        if (!grab || !r.intersectPlane(flat, hit)) return;
        const id = grab.kind === 'planet' ? 'dist' : 'speed';
        const where = moverPos().clone().add(new T.Vector3(0, 0.6, 0));
        if (ctx.locked.has(id)) { say('잠금', where); return; }   // (a locked speed holds the whole handle, its direction too)
        if (!grab.moved && hit.distanceTo(grab.from) < 0.12) return;   // (not yet a drag: a press that does not move is a tap)
        if (!grab.moved) {   // (a planet going round is caught: back to where it was put; a chosen planet becomes one put by hand)
          grab.moved = true;
          if (run.t > 0 || run.trio) { ctx.setPlaying(false); toStart(); }
          if (chosen()) { quiet = true; ctx.set('planet', 'free'); quiet = false; want = speedSet(); toStart(); }
          grab.offX = -grab.from.x / (S * run.sys.kv) - dist();          // (how far from the middle it was held)
          grab.off = handle.position.clone().sub(grab.from);
        }
        if (id === 'dist') {
          const least = run.sys.mA ? 0.5 : 0.3;
          const to = Math.max(least, Math.min(1.6, Math.round((-hit.x / (S * run.sys.kv) - grab.offX) * 100) / 100));
          if (to === least && least > 0.3) say(`두 별이 너무 가까이 가지 않게 ${least.toFixed(1)} AU부터`, where);
          if (to !== dist()) ctx.set('dist', to);
          return;
        }
        const d = hit.clone().add(grab.off).sub(moverPos());   // (from the body to where the handle is held)
        let v = Math.hypot(d.x, d.z) / PER_V, ang = 0;
        if (ctx.advanced && !ctx.locked.has('dir')) {   // (the way round is +z; outwards, away from the middle, is −x)
          ang = Math.round(Math.max(-80, Math.min(80, Math.atan2(-d.x, d.z) / RAD)));
          if (Math.abs(ang) < 4) ang = 0;
          const lim = angleLimit(dist(), run.sys);
          if (Math.abs(ang) > lim) { ang = Math.sign(ang) * lim; say(`모형판에 담기게 방향은 ±${lim}°까지`, handle.position.clone().add(new T.Vector3(0, 0.5, 0)), 1200); }
          wantDir = ang;
        } else { ang = angle(); if (!ctx.advanced) v = d.z / PER_V; }
        const c = circleSpeed(), { lo, hi } = speedRange(dist(), ang * RAD, run.sys);
        if (ang === 0 && Math.abs(v - c) < SNAP) v = c;   // (onto the speed of a circle)
        v = Math.max(lo, Math.min(hi, Math.round(v * 10) / 10));
        if (v === hi || v === lo) say(v === hi ? `모형판에 담기게 ${fix(hi, 1)} km/s까지` : `${run.sys.mA ? '두 별이' : '태양에'} 너무 가까이 가지 않게 ${fix(lo, 1)} km/s부터`, handle.position.clone().add(new T.Vector3(0, 0.5, 0)));
        else tip.show(false);
        want = v;
        if (ctx.advanced && ang !== angle()) { quiet = true; ctx.set('dir', ang); quiet = false; }
        if (v !== speedSet()) ctx.set('speed', v); else if (ctx.advanced) { ctx.setPlaying(false); toStart(); }
      },
      end() {
        const tap = grab && !grab.moved && grab.kind === 'planet';
        grab = null; if (!tipUntil) tip.show(false); moved = true;
        if (tap && run.t === 0 && !run.trio) ctx.setPlaying(true);   // (the planet, tapped: it sets off round the Sun)
      },
    };
    const toolNow = () => (earthNow() ? tool2 : tool1);
    view.setTool({ pick: (r) => toolNow().pick(r), cursor: (g) => toolNow().cursor(g), start: (g, r) => toolNow().start(g, r), move: (r) => toolNow().move(r), end: () => toolNow().end() });

    const last = Object.fromEntries(['scene', 'sat', 'satMass', 'center', 'planet', 'mass', 'dist', 'speed', 'dir', 'span'].map((id) => [id, ctx.values[id]]));
    function useDefaults(d) { quiet = true; ctx.set('planet', 'free'); ctx.set('dist', d.dist); ctx.set('speed', d.speed); if (Number(ctx.values.dir)) ctx.set('dir', 0); quiet = false; want = speedSet(); wantDir = 0; }
    ctx.on('change', (id) => {
      moved = true;
      if (!(id in last) || last[id] === ctx.values[id]) return;   // (the same value again changes nothing)
      last[id] = ctx.values[id];
      if (id === 'scene') { ctx.setPlaying(false); for (const q of ['d0', 'd1', 'v0', 'v1']) ctx.traces[q].clear(); toStart(); toStart2(); view.look(lookFor()); return; }
      if (id === 'sat' || id === 'satMass') { if (!quiet) { ctx.setPlaying(false); toStart2(); } return; }
      if (id === 'span') { if (run.t === 0 || run.trio) startSweeps(); else { run.span = spanNow(); run.nextCut = run.t + run.span; run.sweeps = []; run.sector = freshSector(); ctx.traces.swA.clear(); ctx.traces.swL.clear(); ctx.traces.swLaw.clear(); } return; }
      if (quiet) return;
      if (id === 'center') {   // (also when the frame puts the Sun back on leaving the advanced mode — perhaps while a satellite goes round)
        useDefaults(isPair(ctx.values) ? PAIR_DEFAULT : SUN_DEFAULT); fitSpeed(false);
        for (const q of ['d0', 'd1', 'v0', 'v1']) ctx.traces[q].clear();
        if (!earthNow()) ctx.setPlaying(false);
        toStart(); return;
      }
      if (id === 'mass') { fitDir(true); fitSpeed(true); ctx.setPlaying(false); toStart(); return; }
      if (id === 'planet') {
        const p = chosen();
        if (p && ['dist', 'speed'].some((one) => ctx.locked.has(one))) {   // (a planet's own place and speed would move a locked value)
          quiet = true; ctx.set('planet', 'free'); quiet = false;
          say('거리나 속력이 잠겨 있습니다', handle.position.clone().add(new T.Vector3(0, 0.5, 0)), 1800); return;
        }
        if (p) { const s0 = perihelionOf(p); quiet = true; ctx.set('dist', Math.round(s0.r * 100) / 100); ctx.set('speed', Math.round(s0.v * 10) / 10); if (Number(ctx.values.dir)) ctx.set('dir', 0); quiet = false; want = speedSet(); wantDir = 0; }
        ctx.setPlaying(false); toStart(); return;
      }
      if (chosen()) { quiet = true; ctx.set('planet', 'free'); quiet = false; }   // (a slider moved: the planet is one put by hand from now)
      if (id === 'speed' && !grab) { want = speedSet(); fitSpeed(true); }   // (the slider goes from 10 to 80 km/s: kept inside what the board holds, as by dragging — the user found an open orbit at 59.7 km/s)
      if (id === 'dist' && pair() && dist() < 0.5) { quiet = true; ctx.set('dist', 0.5); quiet = false; say('두 별이 너무 가까이 가지 않게 0.5 AU부터', starB.position.clone().add(new T.Vector3(0, 0.6, 0)), 1800); }   // (the slider goes lower, for the Sun)
      if (id === 'dir' && !grab) wantDir = angle();
      if (id === 'dist' || id === 'dir') { fitDir(true); fitSpeed(true); }
      ctx.setPlaying(false); toStart();
    });
    ctx.on('play', (on) => { if (selfPause) return; if (earthNow()) { moved = true; return; } if (on && run.stoppedAt !== null) toStart(); moved = true; });
    ctx.on('tick', (t, dt) => { if (dt) { if (earthNow()) advance2(dt); else advance(dt); } });
    ctx.on('action', (id) => {
      if (earthNow()) { if (id === 'reset') toStart2(); if (id === 'twoSats') startTwo(); return; }
      if (id === 'reset') toStart();
      if (id === 'trio') startTrio();
      if (id === 'nograv') {   // gravity switched off from this moment (put back by "처음으로" or by touching the planet)
        if (run.trio || run.stoppedAt !== null) toStart();   // (stopped at the edge: from the start again, or "play" below would bring gravity back)
        if (run.grav) run.guessed = Boolean(ctx.values.guess);   // (a guess had been made when gravity went)
        run.grav = false; run.sector = null; ctx.setPlaying(true); moved = true;
      }
    });
    ctx.on('view', () => { moved = true; });
    let wasAdvanced = ctx.advanced;
    ctx.on('mode', () => {
      moved = true; lawLines();
      if (wasAdvanced === ctx.advanced) return;   // (only the use of the lesson changed, or the first opening)
      wasAdvanced = ctx.advanced;
      if (ctx.advanced) return;
      // back to the basic mode: the direction along the way round again, the Sun again (the frame puts the choice of centre back itself)
      // (the double star is already gone: the frame put the Sun back first, through 'change')
      const was = bodies[0].ang;
      quiet = true; if (Number(ctx.values.dir)) ctx.set('dir', 0); quiet = false; wantDir = 0;
      if (was) { fitSpeed(false); if (!earthNow()) ctx.setPlaying(false); toStart(); }
      // the rows measured with the start turned leave the table: its column of directions is hidden in the basic mode (the user, 2026-12-02)
      const table = ctx.tables.table, kept = table.rows.filter((row) => row[7] === '0');
      if (kept.length < table.rows.length) { table.clear(); kept.forEach((row) => table.add(row)); }
    });

    answered = false; fitSpeed(false); toStart(); toStart2(); lawLines();
    return {
      state: () => ({ run, bodies: bodies.slice(0, run.n).map((b) => ({ s: b.s, orbit: b.orbit, peri: b.peri, aphe: b.aphe, period: b.period, m: b.m, circle: b.circle, ang: b.ang, v0: b.v0, r0: b.r0 })) }),
      update: names.wrap(() => {
        if (!framed) { framed = true; if (tall()) view.look(lookFor()); }   // (upright: the board's long side up the screen)
        if (tipUntil && performance.now() > tipUntil) { tipUntil = 0; tip.show(false); }
        if (stopSoon) { stopSoon = false; selfPause = true; ctx.setPlaying(false); selfPause = false; }
        if (!moved) return false;
        moved = false;
        if (earthNow()) { hide1(); draw2(); } else { hide2(); draw(); }
        return true;
      }),
    };
  },
};
